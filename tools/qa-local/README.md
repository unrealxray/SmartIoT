# Local QA simulator

This directory contains a dependency-free local simulator for the MQTTX/Postman test cases. It binds only to `127.0.0.1`, so it is not reachable from another computer or from the public internet.

It is a test double, not the production SmartIoT backend. Any screenshots, metrics, or reports generated from it must remain labelled `LOCAL SIMULATION ONLY` and must not be presented as production evidence.

## Start

From the repository root:

```powershell
node tools/qa-local/server.js
```

Endpoints:

- HTTP API: `http://127.0.0.1:18080`
- MQTT broker: `mqtt://127.0.0.1:18883`
- Login: `POST /api/auth/login`
- Device telemetry: `GET /api/devices/{id}/telemetry?range=24h&agg=avg`
- Device commands: `POST` and `GET /api/devices/{id}/commands`
- MQTT username: `key-001`
- MQTT password: `secret-local`
- Operator login: `operator` / `operator-local`
- Viewer login: `viewer` / `viewer-local`
- Local reset header: `x-local-admin: local-qa-only`

The ports and local credentials can be changed with environment variables. Do not use real production secrets in this simulator.

## MQTTX

Create a connection with host `127.0.0.1`, port `18883`, MQTT version `3.1.1`, username `key-001`, password `secret-local`, and QoS `1`. Publish the payloads from [`database/mqttx-test-payloads.json`](../../database/mqttx-test-payloads.json) to `iot/prod-001/key-001/telemetry`.

Reset state between independent cases with the Postman `Reset local test state` request. The wrong-secret case should use any password other than `secret-local` and must be expected to fail.

## Postman

Import [`SmartIoT-QA-Local.postman_collection.json`](SmartIoT-QA-Local.postman_collection.json). Run `Reset local test state`, then the login requests. The viewer request must return `403`; the command request must first return `PENDING`, then return `TIMEOUT` after approximately three seconds.
