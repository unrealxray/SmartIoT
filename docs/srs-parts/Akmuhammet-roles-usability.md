# User Roles and Usability Requirement

**Author:** Akmuhammet (Student ID: 20258531)

## 1. User Roles 

| Role | Responsibilities | Main Goals & Needs |
|---|---|---|
| System Admin | Manages users, groups, products, devices, and alarm rules. | Needs full control, safe permissions, and a clear view of the whole system. |
| Operator | Watches assigned device groups, sends commands, sets alarm rules, and handles alarms. | Needs to see online/offline status fast, check charts quickly, and act on alarms easily. |
| Viewer | Only views assigned devices, charts, and alarm history. Cannot edit or delete anything. | Needs clean, simple charts and pages with no edit or delete buttons. |
| Simulated Device (MQTTX) | Connects with `deviceKey` and `deviceSecret`, sends JSON data, and replies `ACK` to commands. | Needs clear MQTT topics and stable connection feedback. |

## 2. Usability Requirement — NF-USA-01 

- **Scenario:** A new Operator logs in for the first time. They find an offline device, open its temperature chart, and click `Ack` on an active alarm.
- **Metrics:**
  - The menu has 5 clear items: `Dashboard`, `Devices`, `Alarms`, `Commands`, `Users`.
  - A new user finishes the task in **5 minutes or less** without training.
  - Dangerous actions (like delete or send command) show a confirmation pop-up and a result message in **1 second or less**.
- **Verify:** Ask 3 classmates to try the screens and measure how many minutes they need.