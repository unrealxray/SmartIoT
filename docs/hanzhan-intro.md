# SmartIoT — Introduction and Requirements (V1.0)

## 1. Introduction

### 1.1 Purpose

SmartIoT is an intelligent IoT device management platform for enterprise users. It helps operators register and manage devices, view telemetry data, receive useful alarms, and control user access from one place. This document describes the main needs, scope, and goals of the first version of SmartIoT.

### 1.2 Scope

**Included in V1.0**

The first version includes four main modules:

1. **Devices** — register devices, view device details and status, and manage device access.
2. **Telemetry** — receive, store, and display device data, including basic history and charts.
3. **Alarms** — create and show alarms when device data breaks configured rules; reduce repeated and false alarms.
4. **RBAC (Role-Based Access Control)** — manage users, roles, and permissions so that each user can only perform allowed actions.

**Not included in V1.0**

- Connection to real ESP32 hardware.
- A mobile application.
- OTA (over-the-air) firmware updates.
- Billing, subscriptions, or payment management.

V1.0 is a course-project platform and can use simulated devices and test messages to demonstrate the main functions.

### 1.3 Glossary

| Term | Definition |
|---|---|
| **IoT** | The Internet of Things: physical devices that connect to a network and exchange data. |
| **MQTT** | A lightweight messaging protocol often used by IoT devices. |
| **Broker** | A server that receives MQTT messages and sends them to the correct subscribers. |
| **MQTTX** | A tool for testing MQTT connections and sending or receiving messages. |
| **QoS** | Quality of Service: the MQTT delivery level that describes how reliably a message is delivered. |
| **Device Shadow** | A digital record of a device's latest known state, which can be read or updated without direct access to the device. |
| **RBAC** | Role-Based Access Control: permissions are assigned to roles, and users receive permissions through their roles. |
| **Debounce** | A method that ignores repeated events within a short time period to prevent duplicate actions or alarms. |

## 2. Requirements Elicitation

### 2.1 Requirements Elicitation Table (Part 1, Section 1)

| Method | Source | Need | Type | Analysis | FR/NF ID |
|---|---|---|---|---|---|
| Document Analysis | Task Book / Course Syllabus | The project must provide an IoT device management platform and meet the course deliverables. | Functional | The system needs clear device-management functions and documented requirements. | FR-01 |
| Document Analysis | Task Book / Course Syllabus | The project must provide design documents and diagrams. | Non-functional | Requirements and system design must be easy to understand and review. | NF-01 |
| Team Discussion | Group 39 discussion | Operators need one place to view devices, telemetry, and alarms. | Functional | Provide Devices, Telemetry, and Alarms modules in one web interface. | FR-02 |
| Team Discussion | Group 39 discussion | Users must only access functions allowed by their roles. | Functional | Add role and permission checks for protected operations. | FR-03 |
| Competitor Check | Aliyun IoT Platform | Enterprise users need centralized device status and telemetry monitoring. | Functional | Include device lists, device details, and telemetry views. | FR-04 |
| Competitor Check | ThingsBoard | Operators need rule-based alarms and visual monitoring. | Functional | Provide configurable alarm rules, alarm records, and clear status views. | FR-05 |

## 3. Background

Many enterprises manage many connected devices and receive data from different sources. Without one central platform, operators may need to use several tools to check device status, understand data, and find problems. This can make device management slow and can cause missed or repeated alarms. SmartIoT aims to give the enterprise team one simple place to manage devices, monitor data, handle alarms, and control access.

## 4. System Goals

The following goals are proposed acceptance targets for V1.0:

1. **Block unauthorized devices:** 100% of device-management requests from users without the required permission must be rejected.
2. **Remove duplicate QoS 1 messages:** when the same QoS 1 message is received more than once, the system must create no more than one telemetry record for that message, using a stable message or event identifier.
3. **Reduce false and repeated alarms:** the debounce and alarm rules must prevent repeated alarms for the same condition during the configured debounce period; in the test set, at least 90% of known duplicate or short-lived false alarm events should be filtered.
4. **Give operators one screen:** an operator must be able to open the main dashboard and reach device status, recent telemetry, and active alarms from the same interface, without switching to another management tool.