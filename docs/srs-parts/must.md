# Device Access

MUST:Products (Device Types): admin creates/edits device types (for example  “temperature sensor") and defines which fields they can send.
MUST: Groups and Devices: Creating Groups (for ex: Room 101)， login,  edit, search and device filter

# Telemetry And Storage

MUST：Telemetry accepted by MQTT， server takes JSON-data from MQTTX
Check JSON： format checking and necessary fields, corrupted packets are logged and dropped without crashing the server.

Duplicate Protection
Logs and Graphics 

# Alarms and Linkage

MUST:

Alarm rules
N times limit
When to "QUIET"
List and processing alarms
Main Dashboard

