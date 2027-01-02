# SmartIoT Device Management Platform

SmartIoT is a software-simulated IoT device management platform built for the Software System Design and Development Practice course at Northeastern University (Group 39). It uses MQTTX to simulate virtual sensors, EMQX as the MQTT broker, Spring Boot 3 for the backend, Vue 3 for the web console, and a hybrid storage layer (MySQL 8, TDengine, and Redis).

## Current Status

- Stage 1 (`SRS V1.0`), Stage 2 (`HLD V1.0`), and Stage 3 (`LLD V1.0`) documents are completed in `docs/`.
- `frontend/` has all 5 Vue 3 pages (Login, Dashboard, Devices & Commands, Alarms & Rules, Users & Groups). It currently runs in mock mode (`USE_MOCK = true` in `frontend/src/api/request.js`).
- `backend/` currently contains the Spring Boot 3.3.6 starter (`GET /api/health` on port `8080`). MySQL, MyBatis-Plus, JWT/RBAC, EMQX, TDengine, and Redis integration are in progress.
- `database/mqttx-test-payloads.json` and `docs/testing/test-cases.md` define the QA fixtures and test matrix. Live execution against the full backend is still pending (`BLOCKED`).

## Key Features (Design Scope)

- **Device Authentication and Shadow**: Per-device `deviceKey` and `deviceSecret` login, online/offline status tracking, and Device Shadow JSON snapshots.
- **Telemetry Ingestion and Deduplication**: QoS 1 MQTT telemetry parsing on `iot/{productKey}/{deviceKey}/telemetry` with deduplication by `(deviceId, ts)`.
- **Alarm Engine**: Rule evaluation (`GT`, `GTE`, `LT`, `LTE`, `EQ`) with `repeatCount` consecutive breach checks and a `quietPeriodSeconds` silence window.
- **Remote Commands**: Asynchronous command dispatch (`PENDING` to `ACKED` or `TIMEOUT`) over MQTT.
- **RBAC Security**: JWT login and role-based access control (`ADMIN`, `OPERATOR`, `VIEWER`) with group isolation and secret masking in logs.

## Project Structure

```text
SmartIoT/
  frontend/                Vue 3 + Element Plus + Axios + ECharts web console
  backend/                 Java 17 + Spring Boot 3.3.6 API server
  database/                MQTTX test fixtures (SQL DDL scripts in progress)
  docs/
    SRS V1.0.docx          Stage 1 Software Requirements Specification
    HLD V1.0.docx          Stage 2 High-Level Design
    LLD V1.0.docx          Stage 3 Low-Level Design
    srs-parts/             SRS draft sections and diagrams
    hld-parts/             HLD draft sections and architecture diagrams
    lld-parts/             LLD draft sections, sequence diagrams, class diagram
    dev-report-parts/      Stage 4 Project Development Report draft (Template 04)
    testing/               Test-case matrix and real evidence screenshots folder
  tools/
    qa-local/              Local-only MQTT/HTTP simulator for dry-run QA practice
```

## Prerequisites

- JDK 17 (Temurin 17 recommended)
- Maven 3.9+ (or IntelliJ IDEA bundled Maven)
- MySQL 8.0 and MySQL Workbench 8
- Node.js 18+ and npm
- MQTTX Desktop (v1.13.3 or newer)
- Planned for full runtime: EMQX (MQTT broker), TDengine (time-series storage), Redis (cache and debounce)

## Quick Start

### 1. Run the Spring Boot Backend (current starter)

Open `backend/` in IntelliJ IDEA with JDK 17 selected, let Maven load `pom.xml`, and run `SmartIoTApplication` (or run `mvn spring-boot:run` inside `backend/`). Check the health endpoint:

```bash
curl http://localhost:8080/api/health
```

### 2. Run the Vue 3 Frontend (mock mode)

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`). While `USE_MOCK = true` in `frontend/src/api/request.js`, use these demo-only accounts:

| Role | Username | Password | Access Scope |
|---|---|---|---|
| `ADMIN` | `admin` | `123456` | Full access to users, groups, products, devices, and alarms |
| `OPERATOR` | `operator` | `123456` | Device management, commands, alarm rules, and alarm handling |
| `VIEWER` | `viewer` | `123456` | Read-only access to dashboard, devices, charts, and alarm history |

Do not reuse these demo passwords for real deployments.

### 3. Simulate Devices with MQTTX

For MQTT tests against a running broker (EMQX on port `1883`, or the local QA dry-run simulator described in [`tools/qa-local/README.md`](tools/qa-local/README.md)), publish QoS 1 messages to:

```text
iot/{productKey}/{deviceKey}/telemetry
```

Sample payloads are stored in [`database/mqttx-test-payloads.json`](database/mqttx-test-payloads.json), and the full test matrix is in [`docs/testing/test-cases.md`](docs/testing/test-cases.md). Subscribe to `iot/{productKey}/{deviceKey}/command` to receive remote commands and reply on `iot/{productKey}/{deviceKey}/command/ack`.

## Git Workflow

The `main` branch is protected. Create a feature or docs branch (for example `docs/dev-report`), commit your changes, push to GitHub, and open a Pull Request for review (1 approval required).

## Team (Group 39)

| Member | Student ID | Role and Main Contributions |
|---|---|---|
| Meret | 20258530 | Team Lead, architecture, MySQL 8, Spring Boot 3 backend, integration |
| Akmuhammet | 20258531 | UI wireframes, architecture and sequence diagrams, Vue 3 frontend |
| Ahmet | 20258536 | Data dictionary, NFRs, error codes, MQTTX fixtures, QA test matrix |
| Hanjar | 20258549 | SRS/HLD/LLD introductions, risk table, README, Development Report support |
| Selim | 20258534 | UI prototype descriptions, PPT presentation, demo video |
