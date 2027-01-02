# Project Development Report V1.0 (Draft Outline)

> Structured strictly according to the course Stage 4 outline (Template 04). Replace every `[TODO]` marker with verified implementation details, live test outputs, and real screenshots before generating `docs/Project Development Report V1.0.docx`.

## 1. System Implementation

### 1.1 Development Environment and Technology Selection

- **OS and IDE**: Windows, IntelliJ IDEA, VS Code
- **Backend**: Java 17 (Temurin 17), Spring Boot 3.3.6 (`spring-boot-starter-web`), Maven 3.9+ (`backend/pom.xml`)
- **Frontend**: Vue 3 (`^3.5.48`), Vue Router (`^5.7.7`), Element Plus (`^2.14.10`), Axios (`^1.23.0`), ECharts (`^6.1.0`), Vite (`^8.4.5`)
- **Database and Middleware**: MySQL 8.0 (`smart_iot`), MySQL Workbench 8. Planned full stack per HLD V1.0: MyBatis-Plus, Spring Security/JWT, EMQX, TDengine, Redis
- **Simulation and Testing**: MQTTX Desktop v1.13.3, Postman, Node.js dry-run QA simulator (`tools/qa-local/`)

### 1.2 Code Organization Structure

```text
SmartIoT/
  backend/     Spring Boot 3.3.6 API server (com.smartiot)
  frontend/    Vue 3 console (src/api, src/layout, src/router, src/views)
  database/    MQTTX payloads (mqttx-test-payloads.json) and SQL DDL [TODO]
  docs/        SRS V1.0, HLD V1.0, LLD V1.0, testing matrix, dev-report-parts
  tools/       Local QA dry-run simulator (qa-local)
```

### 1.3 Core Module Implementation and Interface Description

- **Access and Presentation Layer**: Implemented in `frontend/src/views/` (`LoginView.vue`, `DashboardView.vue`, `DevicesView.vue`, `AlarmsView.vue`, `UsersView.vue`), `MainLayout.vue`, `router/index.js` (with `beforeEach` auth guard), and `api/request.js`. Currently runs in mock mode (`USE_MOCK = true`).
- **Application Service Layer**: `backend/` currently exposes `GET /api/health` via `HealthController.java` returning `{ code, message, data, timestamp }`. `[TODO: Document implemented auth, device, telemetry, alarm, and command controllers/services after wiring.]`
- **Device Access Layer**: `[TODO: Document MQTTX/EMQX connection, deviceKey/deviceSecret auth, telemetry ingestion, and command/ack topics.]`
- **Data and Infrastructure Layer**: `[TODO: Document final MySQL 8 smart_iot schema (tables and indexes), TDengine telemetry storage, and Redis keys for status/shadow/debounce.]`

### 1.4 Key Code Explanations

- `[TODO: Add short snippets and explanations for JWT/RBAC filter, MQTT telemetry parser with deduplication, alarm consecutive breach + quiet period logic, and async command timeout.]`

### 1.5 System Deployment and Runtime

- Backend runs on `http://localhost:8080` (`server.port: 8080` in `backend/src/main/resources/application.yml`).
- Frontend runs via Vite dev server (`npm run dev`, default `http://localhost:5173`).
- `[TODO: Add MySQL 8, EMQX, TDengine, and Redis startup commands and runtime verification screenshots.]`

### 1.6 Development Process and Engineering Management

- **Requirements Analysis**: Completed in `docs/SRS V1.0.docx` (`FR-01` to `FR-26`, `BR-01` to `BR-06`, NFRs, use cases, conceptual model).
- **High-Level Design (HLD)**: Completed in `docs/HLD V1.0.docx` (layered architecture, module dependencies, M01 to M05 REST/MQTT API contract, hybrid storage plan).
- **Detailed Design (LLD)**: Completed in `docs/LLD V1.0.docx` (design class diagram, auth and dedup sequence diagrams, alarm flowchart, security rules, UI prototype specs).
- **Business Development**: Managed on GitHub with protected `main` branch and Pull Request reviews (1 approval required). `[TODO: Summarize final PRs and commits from Stage 4.]`

## 2. System Testing and Verification

### 2.1 Test Environment and Test Cases

- Test fixtures are defined in `database/mqttx-test-payloads.json` (6 MQTT scenarios).
- Full test matrix (`TC-MQTT-001` to `003`, `TC-ALARM-001` to `003`, `TC-AUTH-001`, `TC-RBAC-001`, `TC-CMD-001`) is tracked in `docs/testing/test-cases.md`.
- `[TODO: Record actual hardware/OS, broker, DB, and backend build versions used for the live run.]`

### 2.2 Test Execution Records

- `[TODO: Replace BLOCKED rows from docs/testing/test-cases.md with real PASS/FAIL results, observed facts, and screenshots saved in docs/testing/screenshots/. Do not paste local simulator output as live evidence.]`

### 2.3 Defect Statistics and Root Cause Analysis

- Real defects caught and fixed during Stage 4 PR reviews (can be expanded after live testing):
  - `frontend/src/api/request.js`: `primaryTimeUnits.reject(error)` typo crashed error handling; fixed to `Promise.reject(error)`.
  - `frontend/src/views/LoginView.vue` and `UsersView.vue`: real demo credentials and personal emails were committed in the initial PR commit; replaced with dummy values and squash-merged to `main`.
  - Role/status enum mismatches (`Admin`/`Operator`/`Viewer` and `ACK` vs `ADMIN`/`OPERATOR`/`VIEWER` and `ACKED`) fixed to match HLD/LLD.
  - `tools/qa-local/server.js`: quiet-period timer reset bug, hardcoded `>=` operator, raw-JSON deduplication key, and mismatched endpoint paths fixed to match HLD.
- `[TODO: Add live integration defects found during end-to-end testing and their root causes.]`

## 3. Results Showcase

### 3.1 Login and Dashboard

- `[TODO: Insert real screenshots of LoginView and DashboardView with live backend data.]`

### 3.2 Product, Device, and Thing Model Management

- `[TODO: Insert real screenshots of device list, add-device dialog, and device shadow panel.]`

### 3.3 Device Data and Command Dispatch

- `[TODO: Insert real screenshots of ECharts telemetry curve, MQTTX publish, and command PENDING -> ACKED/TIMEOUT transition.]`

### 3.4 Permission Management and System Security

- `[TODO: Insert real screenshots of ADMIN user management tab, VIEWER read-only UI / 403 response, and secret masking.]`

### 3.5 Project Summary and Future Plan

- `[TODO: Summarize completed milestones across Stages 1 to 4, known limitations, and planned improvements.]`
