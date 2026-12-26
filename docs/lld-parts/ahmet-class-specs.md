Low-Level Design: Core Class Specifications



Project: SmartIoT

Module: Core Classes and Error Handling

Author: Ahmet

Branch: docs/ahmet-lld



⸻



1\. SysUser



Class Name: SysUser

Package: com.smartiot.entity



Attributes



Name	Type	Default	Visibility

id	Long	null	private

username	String	null	private

passwordHash	String	null	private

email	String	null	private

role	String	VIEWER	private

status	String	ACTIVE	private

createdAt	LocalDateTime	Current time	private

updatedAt	LocalDateTime	Current time	private



Methods



Name	Params	Return	Exception	Description

getId	None	Long	None	Returns the user ID.

getUsername	None	String	None	Returns the username.

setUsername	String username	void	IllegalArgumentException	Updates the username.

setPasswordHash	String passwordHash	void	IllegalArgumentException	Updates the password hash.

setRole	String role	void	IllegalArgumentException	Changes the user’s role.

setStatus	String status	void	IllegalArgumentException	Changes the user’s status.

isActive	None	boolean	None	Checks whether the user is active.



⸻



2\. Device



Class Name: Device

Package: com.smartiot.entity



Attributes



Name	Type	Default	Visibility

id	Long	null	private

deviceCode	String	null	private

name	String	null	private

location	String	null	private

status	String	OFFLINE	private

lastSeenAt	LocalDateTime	null	private

createdAt	LocalDateTime	Current time	private

updatedAt	LocalDateTime	Current time	private



Methods



Name	Params	Return	Exception	Description

getId	None	Long	None	Returns the device ID.

getDeviceCode	None	String	None	Returns the unique device code.

updateName	String name	void	IllegalArgumentException	Updates the device name.

updateLocation	String location	void	IllegalArgumentException	Updates the device location.

updateStatus	String status	void	IllegalArgumentException	Changes the device status.

updateLastSeen	LocalDateTime time	void	None	Updates the last communication time.

isOnline	None	boolean	None	Checks whether the device is online.



⸻



3\. TelemetryService



Class Name: TelemetryService

Package: com.smartiot.service



Attributes



Name	Type	Default	Visibility

deviceRepository	DeviceRepository	Injected	private

telemetryRepository	TelemetryRepository	Injected	private

alarmService	AlarmService	Injected	private



Methods



Name	Params	Return	Exception	Description

receiveTelemetry	Long deviceId, Map<String, Object> data	Telemetry	DeviceNotFoundException, IllegalArgumentException	Receives and validates telemetry data from a device.

validateTelemetry	Map<String, Object> data	boolean	IllegalArgumentException	Validates telemetry fields and values.

saveTelemetry	Telemetry telemetry	Telemetry	DataAccessException	Saves telemetry data to the database.

getLatestTelemetry	Long deviceId	Telemetry	DeviceNotFoundException	Returns the latest telemetry record for a device.

getTelemetryHistory	Long deviceId, LocalDateTime start, LocalDateTime end	List	DeviceNotFoundException, IllegalArgumentException	Retrieves telemetry records within a time range.

checkAlarmRules	Long deviceId, Telemetry telemetry	void	DeviceNotFoundException	Checks telemetry values against configured alarm rules.



⸻



4\. AlarmRule



Class Name: AlarmRule

Package: com.smartiot.entity



Attributes



Name	Type	Default	Visibility

id	Long	null	private

deviceId	Long	null	private

name	String	null	private

metric	String	null	private

operator	String	GT	private

threshold	Double	0.0	private

severity	String	WARN	private

enabled	Boolean	true	private

createdAt	LocalDateTime	Current time	private



Methods



Name	Params	Return	Exception	Description

getId	None	Long	None	Returns the alarm rule ID.

setThreshold	Double threshold	void	IllegalArgumentException	Updates the threshold value.

setOperator	String operator	void	IllegalArgumentException	Sets the comparison operator (GT, LT, EQ, GTE, LTE).

setSeverity	String severity	void	IllegalArgumentException	Sets the alarm severity (INFO, WARN, CRITICAL).

setEnabled	Boolean enabled	void	None	Enables or disables the alarm rule.

matches	Double value	boolean	IllegalArgumentException	Checks whether a value matches the configured condition.



⸻



5\. AlarmRecord



Class Name: AlarmRecord

Package: com.smartiot.entity



Attributes



Name	Type	Default	Visibility

id	Long	null	private

deviceId	Long	null	private

alarmRuleId	Long	null	private

message	String	null	private

severity	String	WARN	private

status	String	ACTIVE	private

triggeredValue	Double	null	private

triggeredAt	LocalDateTime	Current time	private

acknowledgedAt	LocalDateTime	null	private

resolvedAt	LocalDateTime	null	private



Methods



Name	Params	Return	Exception	Description

getId	None	Long	None	Returns the alarm record ID.

acknowledge	None	void	IllegalStateException	Changes the alarm status from ACTIVE to ACKED.

resolve	None	void	IllegalStateException	Changes the alarm status to RESOLVED.

updateSeverity	String severity	void	IllegalArgumentException	Updates the alarm severity.

isActive	None	boolean	None	Checks whether the alarm is active.

getDuration	None	Duration	IllegalStateException	Calculates the alarm duration when it is resolved.



⸻



6\. DeviceCommand



Class Name: DeviceCommand

Package: com.smartiot.entity



Attributes



Name	Type	Default	Visibility

id	Long	null	private

deviceId	Long	null	private

commandType	String	null	private

payload	String	null	private

status	String	PENDING	private

createdAt	LocalDateTime	Current time	private

sentAt	LocalDateTime	null	private

completedAt	LocalDateTime	null	private

responseMessage	String	null	private



Methods



Name	Params	Return	Exception	Description

getId	None	Long	None	Returns the command ID.

setPayload	String payload	void	IllegalArgumentException	Sets the command payload.

markAsSent	None	void	IllegalStateException	Records that the command has been sent.

acknowledge	String response	void	IllegalStateException	Marks the command as ACKED after device confirmation.

markAsTimeout	None	void	IllegalStateException	Marks the command as TIMEOUT.

isPending	None	boolean	None	Checks whether the command is still pending.



⸻



7\. Error Codes



The SmartIoT API uses standard HTTP status codes to communicate errors.



HTTP Code	Error Name	Description

400	Bad Request	The request contains invalid syntax or parameters.

401	Unauthorized	Authentication is required or the token is invalid.

403	Forbidden	The user does not have permission to perform this operation.

404	Not Found	The requested resource does not exist.

409	Conflict	The request conflicts with the current resource state or a duplicate resource.

422	Unprocessable Entity	The request is valid in format but fails business validation.

500	Internal Server Error	An unexpected server-side error occurred.



Standard Error Response JSON



All API errors should follow a consistent JSON response structure.



{

&#x20; "code": 400,

&#x20; "message": "Invalid request parameters",

&#x20; "data": null

}



Error Response Fields



Field	Type	Description

code	Integer	HTTP status code.

message	String	Human-readable error description.

data	Object or null	Additional error details, if available.



Example: Validation Error



{

&#x20; "code": 422,

&#x20; "message": "The threshold value must be greater than zero",

&#x20; "data": {

&#x20;   "field": "threshold",

&#x20;   "rejectedValue": -5

&#x20; }

}



⸻



8\. Design Notes



1\. All entity attributes use private visibility to support encapsulation.

2\. Entity classes represent the core SmartIoT database objects.

3\. TelemetryService contains business logic for receiving, validating, and processing telemetry data.

4\. Repository dependencies are injected into service classes.

5\. Alarm statuses follow the defined values: ACTIVE, ACKED, and RESOLVED.

6\. Device statuses follow the defined values: ONLINE, OFFLINE, and DISABLED.

7\. Command statuses follow the defined values: PENDING, ACKED, and TIMEOUT.

8\. User roles follow the defined values: ADMIN, OPERATOR, and VIEWER.

9\. API error responses use a consistent JSON structure.

