const net = require('net');
const { spawn } = require('child_process');

const HTTP = 'http://127.0.0.1:18080';
const MQTT_HOST = '127.0.0.1';
const MQTT_PORT = 18883;

function utf(value) {
  const data = Buffer.from(value);
  const result = Buffer.alloc(2 + data.length);
  result.writeUInt16BE(data.length, 0);
  data.copy(result, 2);
  return result;
}

function remaining(length) {
  const out = [];
  do {
    let byte = length % 128;
    length = Math.floor(length / 128);
    if (length) byte |= 128;
    out.push(byte);
  } while (length);
  return Buffer.from(out);
}

function packet(header, body) {
  return Buffer.concat([Buffer.from([header]), remaining(body.length), body]);
}

function connectMqtt(username, password) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: MQTT_HOST, port: MQTT_PORT });
    let buffer = Buffer.alloc(0);
    const clientId = `local-runner-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const body = Buffer.concat([utf('MQTT'), Buffer.from([4, 0xc2, 0, 60]), utf(clientId), utf(username), utf(password)]);
    const timer = setTimeout(() => reject(new Error('MQTT CONNACK timeout')), 3000);
    socket.on('error', reject);
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (buffer.length < 4 || buffer[0] !== 0x20) return;
      const code = buffer[3];
      clearTimeout(timer);
      if (code !== 0) {
        socket.destroy();
        resolve({ socket: null, code });
      } else {
        resolve({ socket, code });
      }
    });
    socket.write(packet(0x10, body));
  });
}

function publish(socket, topic, payload, packetId) {
  return new Promise((resolve, reject) => {
    const topicData = utf(topic);
    const payloadData = Buffer.from(payload);
    const id = Buffer.from([packetId >> 8, packetId & 255]);
    socket.write(packet(0x32, Buffer.concat([topicData, id, payloadData])));
    const timer = setTimeout(() => reject(new Error('MQTT PUBACK timeout')), 3000);
    const onData = (chunk) => {
      if (chunk[0] === 0x40) {
        clearTimeout(timer);
        socket.off('data', onData);
        resolve();
      }
    };
    socket.on('data', onData);
  });
}

async function api(path, options = {}) {
  const response = await fetch(`${HTTP}${path}`, {
    ...options,
    headers: { 'content-type': 'application/json', ...(options.headers || {}) },
  });
  return { status: response.status, body: await response.json() };
}

async function waitForHealth() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const result = await api('/api/health');
      if (result.status === 200) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Local simulator did not start');
}

async function main() {
  const child = spawn(process.execPath, [require.resolve('./server.js')], { stdio: ['ignore', 'pipe', 'inherit'] });
  child.stdout.on('data', (data) => process.stdout.write(data));
  try {
    await waitForHealth();
    await api('/api/test/reset', { method: 'POST', headers: { 'x-local-admin': 'local-qa-only' } });

    const operatorLogin = await api('/api/auth/token', { method: 'POST', body: JSON.stringify({ username: 'operator', password: 'operator-local' }) });
    const viewerLogin = await api('/api/auth/token', { method: 'POST', body: JSON.stringify({ username: 'viewer', password: 'viewer-local' }) });
    const operator = operatorLogin.body.data.accessToken;
    const viewer = viewerLogin.body.data.accessToken;
    const auth = { Authorization: `Bearer ${operator}` };

    const viewerRule = await api('/api/alarm-rules', { method: 'POST', headers: { Authorization: `Bearer ${viewer}` }, body: JSON.stringify({ field: 'temp' }) });
    const operatorRule = await api('/api/alarm-rules', { method: 'POST', headers: auth, body: JSON.stringify({ field: 'temp', operator: 'GTE', threshold: 30, consecutiveCountN: 3, quietPeriodSeconds: 300 }) });

    const wrongSecret = await connectMqtt('key-001', 'wrong-secret');
    const mqtt = await connectMqtt('key-001', 'secret-local');
    if (!mqtt.socket) throw new Error('Valid MQTT connection was rejected');
    const topic = 'iot/prod-001/key-001/telemetry';
    const normal = '{"deviceId":"dev-001","ts":1766505600000,"temp":24.5,"humidity":45.0}';
    await publish(mqtt.socket, topic, normal, 1);
    await publish(mqtt.socket, topic, normal, 2);
    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766505600000,"temp":24.5,"humidity":45.0', 3);

    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766505660000,"temp":35.8,"humidity":42.0}', 4);
    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766505720000,"temp":24.7,"humidity":44.0}', 5);
    const case1 = await api('/api/test/mark-alarm-case', { method: 'POST', headers: { 'x-local-admin': 'local-qa-only' }, body: JSON.stringify({ caseId: 'TC-ALARM-001', expectedAlarmCount: 0 }) });

    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766505780000,"temp":35.8,"humidity":42.0}', 6);
    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766505840000,"temp":36.2,"humidity":41.0}', 7);
    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766505900000,"temp":35.9,"humidity":40.0}', 8);
    const case2 = await api('/api/test/mark-alarm-case', { method: 'POST', headers: { 'x-local-admin': 'local-qa-only' }, body: JSON.stringify({ caseId: 'TC-ALARM-002', expectedAlarmCount: 1 }) });

    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766505960000,"temp":35.8,"humidity":42.0}', 9);
    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766506020000,"temp":36.2,"humidity":41.0}', 10);
    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766506080000,"temp":35.9,"humidity":40.0}', 11);
    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766506140000,"temp":35.7,"humidity":40.0}', 12);
    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766506200000,"temp":36.1,"humidity":39.0}', 13);
    await publish(mqtt.socket, topic, '{"deviceId":"dev-001","ts":1766506260000,"temp":35.6,"humidity":39.0}', 14);
    const case3 = await api('/api/test/mark-alarm-case', { method: 'POST', headers: { 'x-local-admin': 'local-qa-only' }, body: JSON.stringify({ caseId: 'TC-ALARM-003', expectedAlarmCount: 1 }) });
    mqtt.socket.end();

    const telemetry = await api('/api/telemetry/summary', { headers: auth });
    const alarms = await api('/api/alarms', { headers: auth });
    const command = await api('/api/commands', { method: 'POST', headers: auth, body: JSON.stringify({ deviceId: 'dev-001', command: 'RESTART' }) });
    await new Promise((resolve) => setTimeout(resolve, 3200));
    const timeout = await api(`/api/commands/${command.body.data.id}`, { headers: auth });
    const metrics = await api('/api/metrics', { headers: auth });
    console.log(JSON.stringify({
      label: 'LOCAL SIMULATION ONLY',
      cases: {
        wrongDeviceSecretRejected: wrongSecret.code === 4,
        viewer403: viewerRule.status === 403,
        operatorAlarmRuleCreated: operatorRule.status === 201,
        alarmCase1: case1.body.data,
        alarmCase2: case2.body.data,
        alarmCase3: case3.body.data,
        commandTimeout: timeout.body.data.status === 'TIMEOUT',
      },
      telemetry: telemetry.body.data,
      alarms: alarms.body.data,
      metrics: metrics.body.data,
    }, null, 2));
  } finally {
    child.kill();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
