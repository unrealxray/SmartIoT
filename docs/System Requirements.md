## 1. Device Access & Management
### Must:
- `FR-01`: **Manage Products**. Admin can add, edit, and list device types (for ex: temperature sensor) and define what fields they send.
- `FR-02`: **Manage Device Groups & Devices** .Admin/Operator can create groups (like "Room 101"), register devices, edit device info, and search/filter the list.
  - `FR-03`: **Device Key & Secret Log in. Every device gets a unique `deviceKey` and `deviceSecret`. If an MQTT client connects with a wrong key/secret, the server rejects it.
  - `FR-04`: **Online / Offline Status**. When a device connects via MQTT, its status changes to `ONLINE`. When it disconnects or times out, status changes to `OFFLINE` and `last_seen_at` is saved.
  - `FR-05`: **Device Shadow**. Platform saves the latest values sent by a device so users can still view the last reading even when the device is offline.
  - `FR-06`: **Send Commands & Receive ACK**. Operator sends a JSON command (like `{"fan": "ON"}`) to an online device. Status starts as `PENDING`, becomes `ACKED` after device replies, or `TIMEOUT` if no reply arrives.
  - **Disable / Enable Device** (Should): Admin can disable a device so it cannot connect or send data until it is enabled again.

  
## 2. Data Collection & Storage
**Receive Telemetry via MQTT**. Platform receives JSON sensor messages sent from MQTTX on topic `iot/{productKey}/{deviceKey}/telemetry`.
**Check & Parse Payload**. Server checks JSON format and required fields (`deviceId`, `timestamp`, values). Broken packets are rejected and logged without crashing the server.
**Remove Duplicate Packets**.  If the same packet arrives twice (same `device_id + ts + content_hash`), only 1 copy is saved.
**Handle Out-of-Order Timestamps**. Packets with bad/missing timestamps are rejected; slightly delayed packets are stored at their real timestamp.
**Save History & Show Charts**. Valid sensor data is saved in time-series storage and can be queried by time range (`1h`, `24h`, `7d`) to draw line charts.
**Data Aggregation / Downsampling .** Long time ranges support `AVG`, `MAX`, `MIN` grouped by `1m` or `5m` so charts load fast.
**Export Telemetry Data**.  Operator can export filtered device records as CSV/JSON for checking or reports.
## 3. Alarm & Scene Linkage
**Alarm Rules Management**. Admin/Operator can create, edit, enable/disable alarm rules (metric, `>` / `<` / =, threshold, severity, rule version).
**Consecutive Breach Check.** Alarm triggers only after `N` readings in a row break the rule (for example, 3 times in a row > 30°C), so one random spike does not cause a false alarm.
**Main Dashboard (`ECharts`)** — Home page shows total/online/offline device counts, active alarms, and recent telemetry charts.
**Auto Linkage & Notice **. When an alarm fires, system can automatically send a command to a device (e.g. turn on fan) or show a platform notice.
**Alarm List & Handling** . Users see active alarms (`ACTIVE`, `ACKED`, `RESOLVED`) and Operators can acknowledge or resolve them with a short note.
- **Silent Debounce Window** : After an alarm triggers, repeat alerts for the same device and rule are muted for a configured number of seconds.
## 4. System & Security
**User Login & Logout**. Users log in with username + password and get a JWT token. Wrong password returns HTTP `401`.
**Role Permissions (RBAC)**.Backend checks user role (`ADMIN`, `OPERATOR`, `VIEWER`). If a `VIEWER` tries to call a create/delete API, backend returns `403 Forbidden`.
**Group Isolation **. Non-admin users only see devices in their assigned groups.
**Hide Secrets in Logs **. Passwords, `deviceSecret`, and tokens must be masked (`***`) in logs and API lists.
**Standard API Response**. Every API returns the same JSON shape `{ code, message, data, timestamp }`.
- **User Management** (Should): Admin can create user accounts, assign roles/groups, and reset passwords.