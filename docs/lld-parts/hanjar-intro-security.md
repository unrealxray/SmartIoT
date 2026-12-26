# 1. Introduction and Security

## 1.1 Purpose

This Low-Level Design (LLD) explains how the system will be built in detail. It describes the main components, data flow, interfaces, and security controls. Developers can use it as a guide during implementation, while testers can use it to prepare test cases and check that the system works as expected.

## 1.2 Target Audience

- **Developers:** use this document to understand the technical design and implement the system.
- **Testers:** use it to prepare test cases and verify normal, error, and security-related behavior.
- **Teacher / Reviewer:** use it to review the design, check that the requirements are covered, and give feedback.

## 1.3 Glossary and Abbreviations

| Term | Explanation |
|---|---|
| MQTT | A lightweight messaging protocol used by devices to send data and receive messages. |
| EMQX | An MQTT broker that receives, routes, and delivers MQTT messages between devices and the system. |
| QoS 1 | MQTT Quality of Service level 1. It provides at-least-once message delivery, so a message may arrive more than once. |
| JWT | JSON Web Token. A signed token used to carry information about an authenticated user or client. |
| RBAC | Role-Based Access Control. A permission system that gives users access according to their roles. |
| TDengine | A time-series database designed to store and query time-stamped data, such as device measurements. |
| Redis | An in-memory data store often used for caching, short-lived data, and fast lookups. |
| DDL | Data Definition Language. SQL commands used to define or change database structures, such as tables. |
| Idempotency | A property in which repeating the same operation has the same final effect as performing it once. |
| Debounce | A technique that waits for a short period of stable input before processing an event, helping prevent repeated actions caused by rapid changes. |
| Device Shadow | A digital representation of a device's latest reported state and desired state, which can be used even when the device is offline. |
| Heartbeat | A periodic message sent by a device or service to show that it is still connected and working. |

## 1.4 Security and Risk Table

| Risk | Mitigation |
|---|---|
| **Wrong deviceSecret:** A device uses an incorrect or invalid secret and cannot authenticate successfully. | Check the device identity and secret during authentication. Reject invalid credentials, return a safe error, and do not accept device data until authentication succeeds. |
| **Secrets exposed in logs:** A device secret, password, or token is accidentally written to application logs. | Mask or remove sensitive values before logging. Never log full secrets or tokens, and restrict access to log files. |
| **Unauthorized VIEWER API call:** A user with the VIEWER role tries to call an API that requires higher permissions. | Enforce RBAC on the server for every protected API. Deny requests that do not have the required permission, even if the client interface hides the action. |
| **False alarm spike:** A faulty sensor or repeated messages create too many alarm events. | Validate incoming data, use thresholds and debounce rules, and group or suppress repeated alarms for a configured time where appropriate. Keep an event record for review. |
| **Missed alarm:** A real abnormal condition is not reported because a message is lost, delayed, or not processed. | Use MQTT QoS 1 where appropriate, validate message processing, monitor device heartbeats, and add retries or timeout checks. Record alarm events and monitor failures. |
| **Broken JSON:** A device or client sends invalid or incomplete JSON data. | Parse and validate the JSON schema before processing. Reject invalid messages safely, record the validation error without exposing sensitive data, and prevent malformed data from reaching the database or business logic. |
