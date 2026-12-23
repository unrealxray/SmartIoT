HLD Part: Module Overview and API Design

2.3 Module Table

Module ID	Module Name	Core Responsibility	Related FR/UC
M01	Auth & RBAC	Handles user login, creates JWT tokens, checks ADMIN, OPERATOR, and VIEWER roles, and separates data by user group.	FR-01, FR-02; UC-01, UC-02
M02	Device & Shadow	Manages products, groups, and devices. Creates deviceKey and deviceSecret, tracks ONLINE/OFFLINE status, and stores device shadow data.	FR-03, FR-04, FR-05; UC-03
M03	Telemetry & Storage	Receives MQTT messages, validates JSON data, removes duplicate messages, stores data in TDengine, and provides data for charts.	FR-06, FR-07; UC-04
M04	Alarm & Linkage	Manages alarm rules, checks repeated values, supports quiet periods, tracks alarm status, and sends automatic commands.	FR-08, FR-09; UC-05
M05	Command & Dashboard	Sends device commands and tracks PENDING, ACKED, and TIMEOUT states. Provides dashboard cards and charts.	FR-10, FR-11; UC-06, UC-07

3. API Design

M01 — Auth & RBAC

Name	URL	Method	Request JSON	Response JSON
User Login	/api/auth/login	POST	{“username”:“ahmet”,“password”:“example-password”}	{“token”:“jwt-token”,“role”:“OPERATOR”}

M02 — Device & Shadow

Name	URL	Method	Request JSON	Response JSON
List Devices	/api/devices	GET	No request body	{“items”:[{“id”:“dev-001”,“name”:“Room Sensor”,“status”:“ONLINE”}]}
Create Device	/api/devices	POST	{“productId”:“prod-001”,“groupId”:“group-001”,“name”:“Room Sensor”}	{“id”:“dev-001”,“deviceKey”:“key-001”,“deviceSecret”:“device-secret”,“status”:“OFFLINE”}

M03 — Telemetry & Storage

Name	URL	Method	Request JSON	Response JSON
Get Telemetry	/api/devices/{id}/telemetry?range=24h	GET	No request body	{“deviceId”:“dev-001”,“range”:“24h”,“items”:[{“ts”:1766505600000,“temp”:24.5,“humidity”:45.0}]}
MQTT Telemetry	iot/{productKey}/{deviceKey}/telemetry	MQTT PUBLISH	{“deviceId”:“dev-001”,“ts”:1766505600000,“temp”:24.5,“humidity”:45.0}	No HTTP response

M04 — Alarm & Linkage

Name	URL	Method	Request JSON	Response JSON
Create Alarm Rule	/api/alarm-rules	POST	{“name”:“High temperature”,“deviceId”:“dev-001”,“field”:“temp”,“operator”:“GT”,“threshold”:30,“repeatCount”:3,“quietPeriodSeconds”:300}	{“ruleId”:“rule-001”,“enabled”:true}
Acknowledge Alarm	/api/alarms/{id}/ack	POST	{“note”:“Checked by operator”}	{“alarmId”:“alarm-001”,“status”:“ACKED”}

Alarm statuses are ACTIVE, ACKED, and RESOLVED. A rule can trigger after several repeated matches. The quiet period prevents repeated notifications.

M05 — Command & Dashboard

Name	URL	Method	Request JSON	Response JSON
Send Command	/api/devices/{id}/commands	POST	{“payload”:{“action”:“restart”}}	{“commandId”:“cmd-001”,“status”:“PENDING”}
Dashboard Summary	/api/dashboard/summary	GET	No request body	{“deviceCount”:20,“onlineCount”:18,“activeAlarmCount”:2,“recentTelemetry”:[]}

Commands start with PENDING status. They become ACKED when the device confirms them, or TIMEOUT when no confirmation arrives.