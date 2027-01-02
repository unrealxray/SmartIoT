SmartIoT Device Management Platform
SmartIoT is a software-simulated IoT device management platform built for the Software System Design and Development Practice course at Northeastern University (Group 39). It uses MQTTX to simulate virtual sensors, EMQX as the MQTT broker, Spring Boot 3 for the backend, Vue 3 for the web console, and a hybrid storage layer (MySQL 8, TDengine, and Redis).

Key Features
Device Authentication and Shadow: Per-device deviceKey and deviceSecret login, online/offline status tracking, and Device Shadow JSON snapshots.
Telemetry Ingestion and Deduplication: QoS 1 MQTT telemetry parsing on topic iot/{productKey}/{deviceKey}/telemetry with duplicate filtering via (device_id + ts + content_hash).
Alarm Engine: Rule evaluation with N consecutive breach checks and a silence_seconds quiet window to avoid false alerts.
Remote Commands: Asynchronous command dispatch (PENDING to ACKED or TIMEOUT) over MQTT.
RBAC Security: JWT login and role-based access control (ADMIN, OPERATOR, VIEWER) with group isolation and secret masking in logs.
Project Structure
TEXT
复制
SmartIoT/
  frontend/    Vue 3 + Element Plus + ECharts web console
  backend/     Java 17 + Spring Boot 3 + MyBatis-Plus API server
  database/    MySQL 8 DDL, TDengine init scripts, mqttx-test-payloads.json
  docs/        SRS V1.0, HLD V1.0, LLD V1.0, Project Development Report V1.0
Prerequisites
JDK 17 (Temurin 17 recommended)
Maven 3.9+ (or bundled IntelliJ IDEA Maven)
MySQL 8.0 and MySQL Workbench 8
TDengine (time-series database for telemetry history)
Redis (cache for online status, device shadow, and alarm debounce TTL)
EMQX (MQTT broker)
Node.js 18+ and npm
MQTTX Desktop (v1.13.3 or newer)
Step-by-Step Quick Start
1. Start MySQL 8 and Initialize the Database
Ensure the MySQL 8 service is running in the background.
Open MySQL Workbench and connect to your local server.
Run the DDL scripts in the database/ folder to create the smart_iot database and tables (sys_user, device_group, product, device, alarm_rule, alarm_record, command_log).
Verify your database username and password in backend/src/main/resources/application.yml.
2. Start EMQX, TDengine, and Redis
Start Redis on the default port (6379).
Start TDengine so telemetry history and chart queries work properly.
Start the EMQX broker (default MQTT port 1883, dashboard port 18083).
Configure EMQX HTTP authentication to point to the Spring Boot backend auth endpoint if enabled in your local application.yml.
3. Run the Spring Boot Backend
Open the backend/ folder in IntelliJ IDEA (with JDK 17 selected).
Wait for Maven to resolve dependencies from pom.xml.
Update backend/src/main/resources/application.yml with your local MySQL, Redis, TDengine, and EMQX connection settings.
Run the main @SpringBootApplication class (or run mvn spring-boot:run inside backend/).
Verify the API responds on http://localhost:8080.
4. Run the Vue 3 Frontend
Open a terminal inside the frontend/ directory.
Install dependencies:
BASH
复制
npm install
Start the development server:
BASH
复制
npm run dev
Open the local URL shown in the terminal (typically http://localhost:5173) in Chrome or Edge.
5. Simulate Devices with MQTTX
Open MQTTX Desktop and create a new connection:
Host: mqtt://127.0.0.1
Port: 1883
Username: device deviceKey (registered in the web console)
Password: device deviceSecret
Publish telemetry with QoS 1 to:
TEXT
复制
iot/{productKey}/{deviceKey}/telemetry
Use the sample payloads from database/mqttx-test-payloads.json:
Normal telemetry: {"deviceId":"dev-001","ts":1766505600000,"temp":24.5,"humidity":45.0}
Duplicate telemetry: send the exact same JSON twice to verify 0 extra DB rows
Broken JSON: send malformed JSON to verify safe error logging without crashing
High temperature: {"deviceId":"dev-001","ts":1766505660000,"temp":35.8,"humidity":42.0}
Subscribe to iot/{productKey}/{deviceKey}/command to receive remote commands and reply on iot/{productKey}/{deviceKey}/command/ack.
Test Accounts
Replace the placeholder passwords below with the seeded passwords from your local database/ init script before final submission:

Role	Username	Password	Access Scope
ADMIN	admin	[SET_IN_SEED_SQL]	Full access to users, groups, products, devices, and alarms
OPERATOR	operator	[SET_IN_SEED_SQL]	Assigned groups, device commands, alarm rules, and alarm handling
VIEWER	viewer	[SET_IN_SEED_SQL]	Read-only access to assigned devices, charts, and alarm history
Git Workflow
The main branch is protected. Create a feature or docs branch (for example docs/dev-report), commit your changes, push to GitHub, and open a Pull Request for review (1 approval required).

Team (Group 39)
Meret (20258530): Team Lead, architecture, MySQL 8, Spring Boot 3 backend, integration
Akmuhammet (20258531): UI wireframes, architecture/sequence diagrams, Vue 3 frontend
Ahmet (20258536): Data dictionary, NFRs, error codes, QA and MQTTX testing
Hanjar (20258549): SRS/HLD/LLD introductions, risk table, README, Project Development Report V1.0
Selim (20258534): UI prototype descriptions, PPT presentation, and demo video