# MQTTX and Postman Test Cases

## Scope

This test set covers MQTT telemetry validation, QoS 1 deduplication, alarm accuracy, device authentication, RBAC, and command timeout behavior for SmartIoT.

The MQTT fixtures are stored in [`database/mqttx-test-payloads.json`](../../database/mqttx-test-payloads.json). The alarm fixtures use `threshold=30.0`, `operator=GTE`, `N=3`, and a `quietPeriodSeconds=300` silence window unless a case states otherwise.

## Preconditions and test data

| Item | Value |
|---|---|
| MQTT telemetry topic | `iot/prod-001/key-001/telemetry` |
| Device | `dev-001` |
| Valid device credentials | Use the provisioned `deviceKey` and `deviceSecret`; do not commit real secrets here |
| Alarm rule | `temp GTE 30.0`, consecutive count `N=3`, silence window `300s` |
| MQTT client | MQTTX, QoS 1 |
| HTTP client | Postman |
| Expected API envelope | `{ "code": ..., "message": ..., "data": ..., "timestamp": ... }` |

## Test-case matrix

`Fact (observed)` and `Result` must be filled from the running server. Use `PASS` or `FAIL` only for an executed case; use `BLOCKED` when the required server capability, broker, credentials, or environment is unavailable. Do not replace `BLOCKED` with a simulated result.

| ID | Input | Expected | Fact (observed) | Result (PASS/FAIL/BLOCKED) |
|---|---|---|---|---|
| TC-MQTT-001 | MQTTX publishes one valid telemetry payload at QoS 1. | One telemetry row is stored; no alarm is created; server stays healthy. | No live fact recorded: MQTTX has no saved broker connection and the repository has no telemetry consumer. | BLOCKED |
| TC-MQTT-002 | MQTTX publishes the exact same payload twice at QoS 1. | One row is stored; the duplicate delivery creates zero extra rows. | No live fact recorded: no broker or deduplication implementation is available in the current environment. | BLOCKED |
| TC-MQTT-003 | MQTTX publishes the malformed JSON fixture. | Message is rejected safely; zero rows are stored; server does not crash. | No live fact recorded: no MQTT consumer is available in the current environment. | BLOCKED |
| TC-ALARM-001 | Publish one `temp=35.8` spike, followed by a normal reading; rule has `N=3`. | Zero alarms are created because the breach count is below N. | No live fact recorded: alarm rule and telemetry processing endpoints are not implemented. | BLOCKED |
| TC-ALARM-002 | Publish three consecutive readings with `temp >= 30.0`. | Exactly one alarm is created after the third breach. | No live fact recorded: alarm rule and telemetry processing endpoints are not implemented. | BLOCKED |
| TC-ALARM-003 | Trigger the rule, then repeat three breaches inside the 300-second silence window. | One alarm total; the repeat is muted. | No live fact recorded: alarm rule and telemetry processing endpoints are not implemented. | BLOCKED |
| TC-AUTH-001 | MQTTX connects with a valid device key and a wrong `deviceSecret`. | Connection or publish is rejected; no telemetry is accepted; the secret is not exposed in logs. | No live fact recorded: MQTT authentication is not implemented. | BLOCKED |
| TC-RBAC-001 | Postman sends the implemented create-alarm-rule request with a `VIEWER` JWT. | HTTP `403 Forbidden`; no rule is created. | No live fact recorded: authentication and RBAC endpoints are not implemented. | BLOCKED |
| TC-CMD-001 | Postman sends the implemented operator command; MQTTX does not send an ACK. | Command starts as `PENDING` and changes to `TIMEOUT` after the configured timeout. | No live fact recorded: command endpoints and timeout worker are not implemented. | BLOCKED |

## Execution procedure

### MQTTX

1. Create a connection to the provisioned EMQX broker using the real test credentials outside this repository. MQTTX must show a successful connection before any case is marked `PASS`.
2. Set the client QoS to `1` and subscribe to the telemetry response or server log topic if one is provided.
3. Publish the messages for each MQTT fixture in order, preserving the `ts` values.
4. Capture the connection, publish result, broker response, and relevant server-log evidence.
5. Query telemetry and alarm records after each case and enter the observed values in the matrix.

### Postman

1. Set the base URL to the running server and keep tokens in a local Postman environment, not in this repository. Use the routes implemented by the server; this branch currently exposes only `/api/health`.
2. Obtain an operator token and a viewer token through the supported login endpoint.
3. Execute the `VIEWER -> 403` request and record status, response envelope, and the unchanged resource list.
4. Execute the command request without returning an MQTT ACK; poll the command until it becomes `TIMEOUT`.
5. Record response times and the final state in the matrix.

## Metrics

Record one value for each metric after the complete run. Until the required server and broker are available, the values remain `N/A` and must not be presented as test results.

| Metric | Definition | Evidence | Value |
|---|---|---|---|
| Access acceptance/rejection | `accepted valid device attempts / total valid device attempts` and `rejected invalid-secret attempts / total invalid-secret attempts`; report both percentages. | MQTTX connection/publish result and server log. | N/A — blocked: no broker or MQTT authentication |
| Deduplication effectiveness | `suppressed duplicate deliveries / duplicate deliveries sent * 100`; for the fixture, the expected value is `100%` when the second QoS 1 delivery creates zero extra rows. | Telemetry row count before/after TC-MQTT-002. | N/A — blocked: no telemetry consumer or database |
| Alarm precision | `expected alarm decisions matched / total alarm decisions`; include no-alarm spike, three-breach alarm, and quiet-window suppression cases. | Alarm list/count before and after TC-ALARM-001..003. | N/A — blocked: no alarm rule implementation |

## Evidence files

Save screenshots under `docs/testing/screenshots/` using these names:

| File | Source |
|---|---|
| `01-mqttx-valid-telemetry.png` | MQTTX connection and normal publish |
| `02-mqttx-qos1-dedup.png` | Two identical QoS 1 publishes and resulting count |
| `03-mqttx-alarm-sequence.png` | Single spike and three-consecutive-breach sequence |
| `04-postman-viewer-403.png` | Postman response for the VIEWER request |
| `05-postman-command-timeout.png` | Postman command state changing to TIMEOUT |
| `06-metrics-summary.png` | Final three-metric summary |

No screenshots are included yet because the required MQTT broker and application endpoints are not running in the current environment.

## Practice-only simulated run

The following is a synthetic walkthrough for demonstration with classmates. It is not evidence from a running SmartIoT server. The mock screenshots under `docs/testing/screenshots/mock/` are marked `SIMULATION ONLY` for the same reason.

| ID | Simulated actual | Simulated result |
|---|---|---|
| TC-MQTT-001 | One valid telemetry row accepted; alarm count unchanged. | SIMULATED PASS |
| TC-MQTT-002 | Two QoS 1 deliveries produced one stored row; one duplicate suppressed. | SIMULATED PASS |
| TC-MQTT-003 | Broken JSON rejected; health check remained `200 OK`. | SIMULATED PASS |
| TC-ALARM-001 | One breach below `N=3` produced zero alarms. | SIMULATED PASS |
| TC-ALARM-002 | Third consecutive breach created exactly one alarm. | SIMULATED PASS |
| TC-ALARM-003 | Repeated breach inside `300s` silence window produced no extra alarm. | SIMULATED PASS |
| TC-AUTH-001 | Wrong `deviceSecret` rejected; no telemetry row accepted. | SIMULATED PASS |
| TC-RBAC-001 | VIEWER create-rule request returned HTTP `403 Forbidden`. | SIMULATED PASS |
| TC-CMD-001 | Command changed from `PENDING` to `TIMEOUT` without an ACK. | SIMULATED PASS |

### Simulated metrics

| Metric | Simulated value | Interpretation |
|---|---:|---|
| Access acceptance/rejection | 100% valid accepted / 100% invalid-secret rejected | Synthetic values only |
| Deduplication effectiveness | 100% | One duplicate delivery suppressed in the fixture |
| Alarm precision | 100% | All three alarm fixtures matched their expected decisions |

These values must be replaced with live measurements before the branch is used for a real QA report or pull request approval.

## Local-only simulator

For a reproducible private run, start [`tools/qa-local/server.js`](../../tools/qa-local/server.js). It binds only to `127.0.0.1`, provides an MQTT broker at `mqtt://127.0.0.1:18883`, and provides an HTTP API at `http://127.0.0.1:18080`. Import [`tools/qa-local/SmartIoT-QA-Local.postman_collection.json`](../../tools/qa-local/SmartIoT-QA-Local.postman_collection.json) into Postman.

The simulator is a test double for this repository's missing backend capabilities. Its generated report is stored in [`local-simulation-report.json`](local-simulation-report.json) and is explicitly labelled `LOCAL SIMULATION ONLY`; it is not live SmartIoT evidence.
