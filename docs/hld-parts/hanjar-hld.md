# SmartIoT  High-Level Design (Overview)

## 1.1 Design Inputs Table

| No. | SRS Input | Summary | How It Guides the Design |
|---|---|---|---|
| 1 | Functional Requirements (FR-01 to FR-26) | Core platform features including user/role management, device management, real-time telemetry, historical queries, and alarms. | Defines the system modules (M01–M05), REST APIs, and frontend pages. |
| 2 | Business Rules (BR-01 to BR-06) | Operational constraints for access control, device status handling, telemetry validation, and alarm triggering. | Shapes service-layer validation logic, permission checks, and alarm processing flows. |
| 3 | Non-Functional Requirements (Performance & Security) | Fast time-series chart queries, stable message handling, secure login, and strict role-based access control. | Guides database selection (TDengine + MySQL + Redis), caching, and authentication/authorization design. |
| 4 | 9 Core Entities | The nine main domain entities defined in the SRS data model. | Determines the MySQL table schema, Java entity classes, and mapper interfaces. |

---

## 1.2 System Design Goals

1. **Reliable Permission Isolation:** Every protected API and page checks the user's identity and role permissions. Users can only view and operate on data they are authorized to access.
2. **Fast Data Visualization with TDengine:** High-frequency sensor telemetry is stored in TDengine instead of a regular relational table, keeping historical queries and ECharts graphs fast even as data grows.
3. **Protection Against Duplicate MQTT QoS 1 Messages:** Because MQTT QoS 1 guarantees "at least once" delivery, the same message may arrive more than once. The backend checks message identity/timestamps to avoid saving duplicate telemetry records.
4. **Reducing False Alarms:** Alarm evaluation applies threshold rules together with debounce/filtering logic so brief sensor spikes do not spam users with false or repeated alerts.

---

## 1.3 Runtime Environment

### Backend and Middleware

| Layer                   | Software        | Purpose                                                                    |
| ----------------------- | --------------- | -------------------------------------------------------------------------- |
| Operating System        | Windows / Linux | Development and server deployment environment                              |
| Java Runtime            | JDK 17          | Compiles and runs the backend application                                  |
| Backend Framework       | Spring Boot 3   | Provides REST APIs, business services, and middleware integration          |
| Relational Database     | MySQL 8         | Stores structured business data (users, roles, devices, alarm rules, logs) |
| Time-Series Database    | TDengine        | Stores and queries high-volume device telemetry data                       |
| Cache / In-Memory Store | Redis           | Caches sessions/tokens, device status, and frequently used data            |
| MQTT Broker             | EMQX            | Handles device connections and routes MQTT telemetry messages              |
| MQTT Test Client        | MQTTX           | Simulates IoT devices and tests MQTT publishing/subscribing                |

### Frontend

| Layer                | Software                       | Purpose                                                      |
| -------------------- | ------------------------------ | ------------------------------------------------------------ |
| Runtime / Build Tool | Node.js                        | Runs frontend dependencies, dev server, and production build |
| Frontend Framework   | Vue 3                          | Builds the single-page web application                       |
| UI Library           | Element Plus                   | Provides tables, forms, dialogs, and layout components       |
| Charting Library     | ECharts                        | Renders real-time and historical telemetry charts            |
| Web Browser          | Google Chrome / Microsoft Edge | Client browsers for accessing the web platform               |

---

## 2.1 Design Principles

1. **Front-End / Back-End Separation:** The Vue 3 frontend and Spring Boot 3 backend are developed and deployed independently. They communicate through JSON-based REST APIs, making teamwork and testing easier.
2. **Layered Architecture (`Controller → Service → Mapper / DB`):** The backend is split into clear layers:
   - **Controller:** Handles HTTP requests, parameter validation, and responses.
   - **Service:** Implements business logic, permission checks, and business rules.
   - **Mapper / DB:** Executes queries against MySQL and TDengine.
3. **High Cohesion & Low Coupling (Modules M01–M05):** The system is organized into five functional modules (`M01–M05`). Each module keeps its related logic together (high cohesion) and interacts with other modules through clean service interfaces rather than direct internal dependencies (low coupling).

---

## 4. Project Directory Structure

```text
SmartIoT/
├── frontend/                     # Vue 3 + Element Plus + ECharts web app
│   ├── src/
│   │   ├── api/                  # Backend REST API requests
│   │   ├── assets/               # Static images and styles
│   │   ├── components/           # Reusable UI and chart components
│   │   ├── router/               # Page routing configuration
│   │   ├── stores/               # Frontend state management
│   │   └── views/                # Application pages
│   └── package.json
│
├── backend/                      # Spring Boot 3 application
│   ├── src/
│   │   └── main/
│   │       ├── java/
│   │       │   └── com/smartiot/ # Main Java package
│   │       │       ├── controller/   # REST controllers
│   │       │       ├── service/      # Business logic layer
│   │       │       ├── mapper/       # Database mappers
│   │       │       └── entity/       # Domain entity classes
│   │       └── resources/
│   │           └── application.yml   # App, DB, Redis & EMQX config
│   └── pom.xml
│
├── database/                     # SQL init scripts (MySQL & TDengine)
│
└── docs/                         # Project documentation (SRS, HLD, templates)
    └── hld-parts/
        └── hanjar-hld.md   # HLD overview sections (1.1–1.3, 2.1, 4)
```
