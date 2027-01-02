const http = require('http');
const net = require('net');
const crypto = require('crypto');

const HOST = '127.0.0.1';
const HTTP_PORT = Number(process.env.QA_HTTP_PORT || 18080);
const MQTT_PORT = Number(process.env.QA_MQTT_PORT || 18883);
const COMMAND_TIMEOUT_MS = Number(process.env.QA_COMMAND_TIMEOUT_MS || 3000);
const DEVICE_KEY = process.env.QA_DEVICE_KEY || 'key-001';
const DEVICE_SECRET = process.env.QA_DEVICE_SECRET || 'secret-local';
const LOCAL_ADMIN_TOKEN = process.env.QA_LOCAL_ADMIN_TOKEN || 'local-qa-only';

function freshState() {
  return {
    telemetry: [],
    seenTelemetry: new Set(),
    alarms: [],
    alarmRule: null,
    consecutiveBreaches: 0,
    lastAlarmTs: null,
    duplicatesSuppressed: 0,
    duplicateDeliveries: 0,
    invalidJsonRejected: 0,
    auth: {
      validAttempts: 0,
      validAccepted: 0,
      invalidSecretAttempts: 0,
      invalidSecretRejected: 0,
    },
    commands: new Map(),
    nextCommandId: 1,
    alarmAssertions: [],
  };
}

let state = freshState();
const tokens = new Map();

function envelope(code, message, data) {
  return { code, message, data, timestamp: new Date().toISOString() };
}

function json(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(text),
    'cache-control': 'no-store',
  });
  res.end(text);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error('request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function parseJsonBody(text) {
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return null;
  }
}

function bearer(req) {
  const value = req.headers.authorization || '';
  if (!value.startsWith('Bearer ')) return null;
  return tokens.get(value.slice('Bearer '.length)) || null;
}

function requireRole(req, role) {
  const user = bearer(req);
  if (!user || (role && user.role !== role)) return null;
  return user;
}

function localAdmin(req) {
  return req.headers['x-local-admin'] === LOCAL_ADMIN_TOKEN;
}

function metrics() {
  const alarmMatched = state.alarmAssertions.filter((item) => item.expected === item.actual).length;
  const alarmTotal = state.alarmAssertions.length;
  return {
    access: {
      validAcceptedPercent: state.auth.validAttempts === 0 ? null : (state.auth.validAccepted / state.auth.validAttempts) * 100,
      invalidSecretRejectedPercent: state.auth.invalidSecretAttempts === 0 ? null : (state.auth.invalidSecretRejected / state.auth.invalidSecretAttempts) * 100,
      validAttempts: state.auth.validAttempts,
      validAccepted: state.auth.validAccepted,
      invalidSecretAttempts: state.auth.invalidSecretAttempts,
      invalidSecretRejected: state.auth.invalidSecretRejected,
    },
    deduplication: {
      effectivenessPercent: state.duplicateDeliveries === 0 ? null : (state.duplicatesSuppressed / state.duplicateDeliveries) * 100,
      duplicateDeliveries: state.duplicateDeliveries,
      duplicatesSuppressed: state.duplicatesSuppressed,
    },
    alarmPrecision: {
      percent: alarmTotal === 0 ? null : (alarmMatched / alarmTotal) * 100,
      matched: alarmMatched,
      total: alarmTotal,
      assertions: state.alarmAssertions,
    },
  };
}

function reset() {
  state = freshState();
}

function evaluateOperator(value, operator, threshold) {
  switch (operator) {
    case 'GT': return value > threshold;
    case 'GTE': return value >= threshold;
    case 'LT': return value < threshold;
    case 'LTE': return value <= threshold;
    case 'EQ': return value === threshold;
    default: return false;
  }
}

function processTelemetry(topic, rawPayload) {
  if (topic !== 'iot/prod-001/key-001/telemetry') return { accepted: false, reason: 'topic-not-under-test' };
  let payload;
  try {
    payload = JSON.parse(rawPayload);
  } catch {
    state.invalidJsonRejected += 1;
    return { accepted: false, reason: 'invalid-json' };
  }

  if (!payload.deviceId || typeof payload.ts !== 'number' || typeof payload.temp !== 'number') {
    return { accepted: false, reason: 'invalid-schema' };
  }

  const dedupKey = `${payload.deviceId}|${payload.ts}`;
  if (state.seenTelemetry.has(dedupKey)) {
    state.duplicateDeliveries += 1;
    state.duplicatesSuppressed += 1;
    return { accepted: false, duplicate: true };
  }
  state.seenTelemetry.add(dedupKey);
  state.telemetry.push({ ...payload, topic, receivedAt: new Date().toISOString() });

  if (!state.alarmRule) return { accepted: true, alarmCreated: false };
  const rule = state.alarmRule;
  const breached = evaluateOperator(payload[rule.field], rule.operator, rule.threshold);
  state.consecutiveBreaches = breached ? state.consecutiveBreaches + 1 : 0;
  if (!breached || state.consecutiveBreaches < rule.repeatCount) {
    return { accepted: true, alarmCreated: false };
  }

  const quietMs = rule.quietPeriodSeconds * 1000;
  const quiet = state.lastAlarmTs !== null && payload.ts - state.lastAlarmTs < quietMs;
  if (quiet) {
    return { accepted: true, alarmCreated: false, mutedByQuietPeriod: true };
  }

  state.alarms.push({
    id: `alarm-${state.alarms.length + 1}`,
    deviceId: payload.deviceId,
    field: rule.field,
    threshold: rule.threshold,
    triggeredAt: payload.ts,
    status: 'ACTIVE',
  });
  state.lastAlarmTs = payload.ts;
  return { accepted: true, alarmCreated: true };
}

function readUtf(buffer, offset) {
  if (offset + 2 > buffer.length) throw new Error('invalid MQTT UTF field');
  const length = buffer.readUInt16BE(offset);
  const start = offset + 2;
  const end = start + length;
  if (end > buffer.length) throw new Error('invalid MQTT UTF length');
  return { value: buffer.subarray(start, end).toString('utf8'), next: end };
}

function remainingLength(buffer, offset) {
  let multiplier = 1;
  let value = 0;
  let cursor = offset;
  let encoded;
  do {
    if (cursor >= buffer.length || multiplier > 128 * 128 * 128) throw new Error('invalid MQTT remaining length');
    encoded = buffer[cursor++];
    value += (encoded & 127) * multiplier;
    multiplier *= 128;
  } while ((encoded & 128) !== 0);
  return { value, next: cursor };
}

function encodeRemainingLength(length) {
  const bytes = [];
  do {
    let encoded = length % 128;
    length = Math.floor(length / 128);
    if (length > 0) encoded |= 128;
    bytes.push(encoded);
  } while (length > 0);
  return Buffer.from(bytes);
}

function mqttPacket(header, body) {
  return Buffer.concat([Buffer.from([header]), encodeRemainingLength(body.length), body]);
}

function connack(code) {
  return mqttPacket(0x20, Buffer.from([0, code]));
}

function parseConnect(payload) {
  let cursor = 0;
  const protocol = readUtf(payload, cursor);
  cursor = protocol.next;
  const level = payload[cursor++];
  const flags = payload[cursor++];
  cursor += 2;
  const clientId = readUtf(payload, cursor);
  cursor = clientId.next;
  let username = null;
  let password = null;
  if (flags & 0x04) {
    const willTopic = readUtf(payload, cursor); cursor = willTopic.next;
    const willMessage = readUtf(payload, cursor); cursor = willMessage.next;
  }
  if (flags & 0x80) { const user = readUtf(payload, cursor); cursor = user.next; username = user.value; }
  if (flags & 0x40) { const pass = readUtf(payload, cursor); cursor = pass.next; password = pass.value; }
  return { protocol: protocol.value, level, clientId: clientId.value, username, password };
}

function parseSubscribe(payload) {
  const packetId = payload.readUInt16BE(0);
  let cursor = 2;
  const topics = [];
  while (cursor < payload.length) {
    const topic = readUtf(payload, cursor);
    cursor = topic.next;
    const qos = payload[cursor++];
    topics.push({ topic: topic.value, qos });
  }
  return { packetId, topics };
}

function sendPublish(client, topic, text) {
  const topicBuffer = Buffer.from(topic);
  const body = Buffer.alloc(2 + topicBuffer.length + Buffer.byteLength(text));
  body.writeUInt16BE(topicBuffer.length, 0);
  topicBuffer.copy(body, 2);
  Buffer.from(text).copy(body, 2 + topicBuffer.length);
  client.socket.write(mqttPacket(0x30, body));
}

function handleMqttPacket(client, type, flags, payload) {
  if (type === 1) {
    let connect;
    try { connect = parseConnect(payload); } catch { client.socket.end(); return; }
    const validUser = connect.username === DEVICE_KEY;
    const valid = validUser && connect.password === DEVICE_SECRET;
    if (validUser && valid) {
      state.auth.validAttempts += 1;
      state.auth.validAccepted += 1;
    } else if (validUser) {
      state.auth.invalidSecretAttempts += 1;
      state.auth.invalidSecretRejected += 1;
    }
    if (!valid) {
      client.socket.write(connack(4));
      client.socket.end();
      return;
    }
    client.authenticated = true;
    client.socket.write(connack(0));
    return;
  }
  if (!client.authenticated) { client.socket.end(); return; }
  if (type === 3) {
    let cursor = 0;
    const topic = readUtf(payload, cursor);
    cursor = topic.next;
    const qos = (flags >> 1) & 3;
    let packetId = null;
    if (qos === 1) { packetId = payload.readUInt16BE(cursor); cursor += 2; }
    const result = processTelemetry(topic.value, payload.subarray(cursor).toString('utf8'));
    client.lastResult = result;
    if (qos === 1 && packetId !== null) {
      const ack = Buffer.alloc(2); ack.writeUInt16BE(packetId, 0);
      client.socket.write(mqttPacket(0x40, ack));
    }
    if (client.subscriptions?.has('iot/prod-001/key-001/telemetry') && result.accepted) {
      sendPublish(client, topic.value, payload.subarray(cursor).toString('utf8'));
    }
    return;
  }
  if (type === 8) {
    const sub = parseSubscribe(payload);
    for (const item of sub.topics) client.subscriptions.add(item.topic);
    const body = Buffer.concat([Buffer.from([sub.packetId >> 8, sub.packetId & 255]), Buffer.from(sub.topics.map(() => 0))]);
    client.socket.write(mqttPacket(0x90, body));
    return;
  }
  if (type === 12) { client.socket.write(mqttPacket(0xd0, Buffer.alloc(0))); return; }
  if (type === 14) client.socket.end();
}

const mqttServer = net.createServer((socket) => {
  const client = { socket, authenticated: false, subscriptions: new Set(), buffer: Buffer.alloc(0) };
  socket.on('data', (chunk) => {
    client.buffer = Buffer.concat([client.buffer, chunk]);
    try {
      while (client.buffer.length >= 2) {
        const length = remainingLength(client.buffer, 1);
        if (client.buffer.length < length.next + length.value) return;
        const header = client.buffer[0];
        const body = client.buffer.subarray(length.next, length.next + length.value);
        client.buffer = client.buffer.subarray(length.next + length.value);
        handleMqttPacket(client, header >> 4, header & 15, body);
      }
    } catch { socket.end(); }
  });
});

const httpServer = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}:${HTTP_PORT}`);
  const path = url.pathname;
  try {
    if (req.method === 'GET' && path === '/api/health') {
      return json(res, 200, envelope(200, 'OK', { service: 'SmartIoT local QA simulator', mode: 'LOCAL SIMULATION ONLY' }));
    }
    if (req.method === 'POST' && path === '/api/test/reset') {
      if (!localAdmin(req)) return json(res, 403, envelope(403, 'Forbidden', null));
      reset();
      return json(res, 200, envelope(200, 'Test state reset', { mode: 'LOCAL SIMULATION ONLY' }));
    }
    if (req.method === 'POST' && path === '/api/auth/login') {
      const body = parseJsonBody(await readBody(req));
      const credentials = {
        operator: { password: 'operator-local', role: 'OPERATOR' },
        viewer: { password: 'viewer-local', role: 'VIEWER' },
      };
      const found = credentials[body?.username];
      if (!found || found.password !== body?.password) return json(res, 401, envelope(401, 'Invalid local credentials', null));
      const token = crypto.randomBytes(18).toString('hex');
      tokens.set(token, { username: body.username, role: found.role });
      return json(res, 200, envelope(200, 'Token issued', { accessToken: token, role: found.role, mode: 'LOCAL SIMULATION ONLY' }));
    }
    const telemetryMatch = path.match(/^\/api\/devices\/([^/]+)\/telemetry$/);
    if (req.method === 'GET' && telemetryMatch) {
      if (!requireRole(req)) return json(res, 401, envelope(401, 'Unauthorized', null));
      const deviceId = telemetryMatch[1];
      const range = url.searchParams.get('range') || '24h';
      const agg = url.searchParams.get('agg') || 'avg';
      const points = state.telemetry.filter((item) => item.deviceId === deviceId);
      return json(res, 200, envelope(200, 'Device telemetry', { deviceId, range, agg, count: points.length, points, duplicatesSuppressed: state.duplicatesSuppressed, invalidJsonRejected: state.invalidJsonRejected }));
    }
    if (req.method === 'GET' && path === '/api/alarms') {
      if (!requireRole(req)) return json(res, 401, envelope(401, 'Unauthorized', null));
      return json(res, 200, envelope(200, 'Alarm list', state.alarms));
    }
    if (req.method === 'POST' && path === '/api/alarm-rules') {
      if (!requireRole(req, 'OPERATOR')) return json(res, 403, envelope(403, 'Forbidden', null));
      const body = parseJsonBody(await readBody(req));
      state.alarmRule = {
        field: body?.field || 'temp',
        operator: body?.operator || 'GTE',
        threshold: Number(body?.threshold ?? 30),
        repeatCount: Number(body?.repeatCount ?? 3),
        quietPeriodSeconds: Number(body?.quietPeriodSeconds ?? 300),
      };
      return json(res, 201, envelope(201, 'Alarm rule created', state.alarmRule));
    }
    const commandsMatch = path.match(/^\/api\/devices\/([^/]+)\/commands$/);
    if (req.method === 'POST' && commandsMatch) {
      if (!requireRole(req, 'OPERATOR')) return json(res, 403, envelope(403, 'Forbidden', null));
      const body = parseJsonBody(await readBody(req));
      const id = `cmd-${state.nextCommandId++}`;
      const command = { id, deviceId: commandsMatch[1], command: body?.command || 'PING', status: 'PENDING', createdAt: new Date().toISOString() };
      state.commands.set(id, command);
      return json(res, 202, envelope(202, 'Command accepted', command));
    }
    if (req.method === 'GET' && commandsMatch) {
      if (!requireRole(req)) return json(res, 401, envelope(401, 'Unauthorized', null));
      const commands = [...state.commands.values()].filter((command) => command.deviceId === commandsMatch[1]);
      for (const command of commands) {
        if (command.status === 'PENDING' && Date.now() - Date.parse(command.createdAt) >= COMMAND_TIMEOUT_MS) command.status = 'TIMEOUT';
      }
      return json(res, 200, envelope(200, 'Device commands', commands));
    }
    if (req.method === 'POST' && path === '/api/test/mark-alarm-case') {
      if (!localAdmin(req)) return json(res, 403, envelope(403, 'Forbidden', null));
      const body = parseJsonBody(await readBody(req));
      const assertion = { caseId: body?.caseId, expected: Number(body?.expectedAlarmCount), actual: state.alarms.length };
      state.alarmAssertions.push(assertion);
      return json(res, 200, envelope(200, 'Alarm case recorded', assertion));
    }
    if (req.method === 'GET' && path === '/api/metrics') {
      if (!requireRole(req)) return json(res, 401, envelope(401, 'Unauthorized', null));
      return json(res, 200, envelope(200, 'Local simulation metrics', metrics()));
    }
    return json(res, 404, envelope(404, 'Not found', null));
  } catch (error) {
    return json(res, 500, envelope(500, error.message, null));
  }
});

mqttServer.listen(MQTT_PORT, HOST, () => {
  console.log(`[LOCAL SIMULATION] MQTT broker listening on mqtt://${HOST}:${MQTT_PORT}`);
  console.log(`[LOCAL SIMULATION] device username=${DEVICE_KEY}, deviceSecret=${DEVICE_SECRET}`);
});

httpServer.listen(HTTP_PORT, HOST, () => {
  console.log(`[LOCAL SIMULATION] HTTP API listening on http://${HOST}:${HTTP_PORT}`);
  console.log('[LOCAL SIMULATION] operator=operator/operator-local, viewer=viewer/viewer-local');
});

function shutdown() {
  mqttServer.close();
  httpServer.close();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
