# Key Decisions, Business Rules & Core Entities 

## 1. Key Technical Decisions (TBD)

| ID     | Problem                                                | Options & Choice                                                                                                           | Result                                                             |
| ------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| TBD-01 | We have no physical IoT hardware for testing.          | A) Buy real ESP32 sensors vs B) Use **MQTTX** simulator. Chose **B** because it is free and works the same on all laptops. | Excluded hardware from Scope; added MQTTX telemetry.               |
| TBD-02 | How to check that a connecting device is real?         | A) No password vs B) SSL certs vs C) Per-device deviceKey + deviceSecret. Chose **C** because it is safe and simple.       | Added device_key and device_secret to Device.                      |
| TBD-03 | MQTT QoS 1 can send the same packet twice.             | A) Save everything vs B) Check `(device_id + ts + content_hash)`. Chose **B** to block duplicate rows.                     | Added `content_hash` and `BR-02`.                                  |
| TBD-04 | Where to store user/device tables vs fast sensor logs? | A) MySQL only vs B) **MySQL 8 + TDengine + Redis**. Chose **B** so history charts stay fast.                               | Separated `TelemetryRecord` into TSDB and shadow cache into Redis. |
| TBD-05 | One random sensor spike can cause false alarms.        | A) Alert immediately vs B) Require `N` breaches in a row + quiet window. Chose **B** to stop alarm spam.                   | Added `consecutive_count` and `silence_seconds` to `AlarmRule`.    |

## 2. Core Business Rules (BR)

- **BR-01 (Device Login):** A device can connect via MQTT only if its `device_key` and `device_secret` match an enabled `Device` record.
- **BR-02 (No Duplicates):** If incoming telemetry has the same `(device_id, ts, content_hash)` as an existing packet, the server must ignore it.
- **BR-03 (Alarm Trigger & Quiet Window):** An alarm fires only after `consecutive_count` breaches in a row; then repeat alerts for that device and rule are blocked for `silence_seconds`.
- **BR-04 (Role & Group Access):** Only `ADMIN` and authorized `OPERATOR` users can edit devices, rules, or send commands. `VIEWER` is read-only, and non-admins only see their own `DeviceGroup`.
- **BR-05 (Command Flow):** A downlink command starts as `PENDING` and moves only to `ACKED` (device replied) or `TIMEOUT` (no reply before `expires_at`).
- **BR-06 (Mask Secrets):** `password_hash`, `device_secret`, and login tokens must be masked (`***`) in logs and API responses.

## 3. Core Entities (No SQL Types)

| Entity | Description | Key Attributes | Relationships |
|---|---|---|---|
| **User** | Platform account | `user_id`, `username`, `password_hash`, `role`, `status`, `created_at` | Assigned to `DeviceGroup`; sends `CommandLog`; handles `AlarmRecord` |
| **DeviceGroup** | Group/zone of devices | `group_id`, `group_name`, `description`, `created_at` | Contains many `Device`; linked to `User` |
| **Product** | Device model template | `product_id`, `product_key`, `product_name`, `property_schema`, `created_at` | Has many `Device`; links to default `AlarmRule` |
| **Device** | Simulated IoT sensor | `device_id`, `device_key`, `device_secret`, `device_name`, `status`, `last_seen_at`, `created_at` | Belongs to `Product` & `DeviceGroup`; has 1 `DeviceShadow` |
| **DeviceShadow** | Latest device values | `device_id`, `reported_json`, `desired_json`, `version`, `updated_at` | 1-to-1 with `Device` |
| **TelemetryRecord** | One sensor reading | `ts`, `device_id`, `payload_json`, `content_hash` | Belongs to `Device`; checked by `AlarmRule` |
| **AlarmRule** | Threshold + anti-jitter rule | `rule_id`, `rule_name`, `metric_key`, `operator`, `threshold`, `consecutive_count`, `silence_seconds`, `severity`, `linkage_action`, `version`, `enabled` | Belongs to `Product` or `Device`; creates `AlarmRecord` |
| **AlarmRecord** | Triggered alarm event | `alarm_id`, `trigger_value`, `severity`, `status`, `triggered_at`, `acked_at`, `resolved_at`, `ack_note` | Linked to `AlarmRule`, `Device`, and handling `User` |
| **CommandLog** | Remote command history | `command_id`, `command_payload`, `status`, `ack_payload`, `sent_at`, `acked_at`, `expires_at` | Sent by `User` to `Device` |