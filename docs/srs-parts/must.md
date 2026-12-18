# Device Access

Products (Device Types): admin creates/edits device types (for example  “temperature sensor") and defines which fields they can send.
Groups and Devices: Creating Groups (for ex: Room 101)， login,  edit, search and device filter
Unique secret per device
Online/offline status
Device shadow: saving last taken values，to be seen on the dashboard， even if sensor offline
Commands and Acknowledgments (ACK): The operator sends a JSON command to a device that is currently online. The command is assigned the status `PENDING`, which means it has been sent but has not yet received a response.


# Telemetry And Storage


Telemetry accepted by MQTT， server takes JSON-data from MQTTX
Check JSON： format checking and necessary fields, corrupted packets are logged and dropped without crashing the server.

Duplicate Protection
Logs and Graphics 

# Alarms and Linkage

Alarm rules
N times limit
When to "QUIET"
List and processing alarms
Main Dashboard
# System and Security 

Login and log out 
RBAC 
Group isolation
Hiding secrets (in .env？)
One unique answer from API: all endpoints returning same structure


