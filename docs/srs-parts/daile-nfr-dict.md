Data Dictionary and Non-Functional Requirements

5.3 Key Data Dictionary (Part 2)

This section defines the allowed values for important fields in the system.

No.	Field	Allowed Values	Description
1	User.role	ADMIN, OPERATOR, VIEWER	Defines the user’s permission level.
2	User.status	ACTIVE, DISABLED	Defines whether the user account is active.
3	Device.status	ONLINE, OFFLINE, DISABLED	Defines the current device status.
4	AlarmRule.operator	GT (>), LT (<), EQ (==), GTE (>=), LTE (<=)	Defines the comparison operator for alarm rules.
5	AlarmRule.severity / AlarmRecord.severity	INFO, WARN, CRITICAL	Defines the alarm severity level.
6	AlarmRecord.status	ACTIVE, ACKED, RESOLVED	Defines the current alarm status.
7	CommandLog.status	PENDING, ACKED, TIMEOUT	Defines the command execution status.

6. Non-Functional Requirements (Part 2)

This section describes the performance, security, reliability, and alarm accuracy requirements of the system.

No.	Requirement	Scenario and Target	Verification Method
1	Performance	With 20 devices sending data every 2 seconds, the device list and dashboard must load within 1.5 seconds. The 24-hour chart must load within 2.0 seconds. The system must receive at least 50 messages per second.	Test message sending with MQTTX and check loading time using the browser Network tab.
2	Security	100% of unauthorized API requests from VIEWER users must return HTTP 403. 100% of MQTT messages with invalid deviceSecret values must be rejected. Secrets must be hidden in logs and displayed as ***.	Test API permissions using curl or Postman. Test invalid deviceSecret values using MQTTX. Check application logs.
3	Reliability	Duplicate QoS 1 messages must create zero extra database records. Invalid JSON messages must not crash the server. Commands without an ACK response must change their status to TIMEOUT.	Send duplicate messages and invalid JSON using MQTTX. Test commands without ACK responses. Check database records and server status.
4	Alarm Accuracy	A single random data spike occurring fewer than N times must generate zero alarms. Repeated events within the silence window must not generate extra alarms.	Send test data with random spikes and repeated events using MQTTX. Check the generated alarm records.

Notes

* All allowed values must be used consistently throughout the system.
* Performance requirements must be checked under the specified test conditions.
* Security tests must verify that unauthorized users and invalid device credentials are rejected.
* Reliability tests must verify that duplicate and invalid messages do not damage the system.
* Alarm accuracy tests must verify that unnecessary alarms are not generated.