3. UI Prototypes and Page Descriptions

Project: SmartIoT
Section: 3. UI Prototypes
Author: Selim
Branch: docs/selim-lld

⸻

3.1 Overall UI Style

The SmartIoT web console uses a clean, modern, responsive web application layout. The interface is designed for efficient IoT device monitoring, alarm management, and user administration.

Layout Structure

* Sidebar: A fixed left-side navigation menu provides access to Dashboard, Devices, Alarms, Commands, and Users.
* Topbar: Displays the current page title, logged-in username or role, and Logout button.
* Main Content: Displays page-specific tables, forms, statistics, charts, and management controls.
* Responsive Layout: The interface should adapt to desktop and tablet screen sizes. On smaller screens, the sidebar can collapse into a navigation menu.

UI Framework and Components

The frontend uses Vue 3 and Element Plus as its primary UI framework.

Common components include:

* el-menu and el-menu-item for sidebar navigation.
* el-table for displaying devices, alarms, and users.
* el-button for actions such as Add, Edit, Delete, ACK, and Resolve.
* el-input and el-select for search fields and filters.
* el-form and el-form-item for login and data entry forms.
* ECharts for device telemetry visualization and dashboard charts.
* Axios for communication with the backend REST API.

Color Scheme

Element	Color	Usage
Primary	#409EFF	Main buttons, links, selected navigation items
Success	#67C23A	Online devices and successful operations
Info	#909399	Offline devices and neutral information
Danger	#F56C6C	Critical alarms and destructive actions
Warning	#E6A23C	Warning alarms and pending operations
Background	#F5F7FA	Main application background
Text	#303133	Primary text
Border	#DCDFE6	Table and component borders

Typography and Spacing

* Page titles: 20–24 px, medium or bold.
* Section headings: 16–18 px, medium weight.
* Body text: 14 px.
* Secondary labels: 12 px.
* Buttons and form labels: 14 px.
* Standard spacing: 8 px, 16 px, and 24 px.
* Cards and content panels use consistent padding and rounded corners.
* Tables use clear headers, readable rows, and consistent column spacing.

The overall design prioritizes readability, consistent navigation, and quick access to important IoT monitoring operations.

⸻

3.2 User Interface List

Code	Page Name	Module	Role	Description
UI1.1	Login	Authentication	All Users	Provides username and password fields, login button, and authentication error messages.
UI1.2	Dashboard	Monitoring	Admin, Operator, Viewer	Displays device statistics, online/offline counts, active alarms, and telemetry charts.
UI1.3	Devices	Device Management	Admin, Operator, Viewer	Displays the device list with search, group and status filters, and device creation controls.
UI1.4	Alarms	Alarm Management	Admin, Operator, Viewer	Displays alarm rules and alarm history with ACK and Resolve actions according to permissions.
UI1.5	Users & Groups	User Management	Admin Only	Allows administrators to add, edit, delete, and assign roles and groups to users.
UI1.6	Alarm Rules	Alarm Management	Admin, Operator	Allows authorized users to create, edit, enable, disable, and delete alarm rules.
UI1.7	Device Detail & Chart	Device Management	Admin, Operator, Viewer	Displays device shadow information, current telemetry values, and historical ECharts graphs.
UI1.8	Commands	Command Management	Admin, Operator	Allows authorized users to send commands to devices and monitor command status.

Note: UI1.6 and UI1.7 are functional subpages or sections of the Alarms and Devices interfaces. UI1.8 represents the dedicated Commands navigation page.

⸻

3.3 Page Descriptions

3.3.1 Login Page (Login.png)

Purpose: Provides secure authentication for SmartIoT users.

Main components and functions:

* A centered login panel containing the SmartIoT Login title, username input, password input, and Login button.
* The username and password fields are implemented using Element Plus form components.
* Axios sends the authentication request to POST /api/auth/login.
* The backend validates credentials and returns an authentication result, such as a JWT token.
* If authentication fails, an error message is displayed below the login form. Successful authentication redirects the user to the Dashboard.

User Actions:

* Enter username and password.
* Click Login.
* View authentication error messages if credentials are invalid.

Data Source: /api/auth/login

⸻

3.3.2 Dashboard Page (Dashboard.png)

Purpose: Provides an overview of the IoT system and its current operational status.

Main components and functions:

* The sidebar provides navigation to Dashboard, Devices, Alarms, Commands, and Users.
* Statistic cards display total devices, online devices, offline devices, and active alarms.
* ECharts displays device telemetry data in a historical line chart.
* Axios retrieves dashboard statistics from GET /api/dashboard/summary.
* Telemetry chart data is retrieved from GET /api/telemetry, with device and time-range filters where supported.

User Actions:

* View total, online, and offline device counts.
* Monitor the number of active alarms.
* Navigate to other system modules.
* View telemetry trends through the ECharts chart.

Data Sources:

* GET /api/dashboard/summary
* GET /api/telemetry

⸻

3.3.3 Devices Page (Devices.png)

Purpose: Allows users to view and manage registered IoT devices.

Main components and functions:

* A search input allows users to search devices by name or device code.
* Group and status dropdown filters help users find specific devices.
* An Element Plus table displays device names, groups, and online/offline status.
* The selected device panel displays Device Shadow information, including current temperature and humidity.
* ECharts displays historical telemetry data. The interface also provides a command input and Send button.

User Actions:

* Search for devices.
* Filter devices by group and status.
* Add a new device if the user’s role permits it.
* Select a device to view its current status and telemetry.
* Send commands to a selected device.
* View historical telemetry charts.

Data Sources:

* GET /api/devices
* POST /api/devices
* GET /api/devices/{id}
* GET /api/devices/{id}/shadow
* GET /api/telemetry?deviceId={id}
* POST /api/commands

⸻

3.3.4 Alarms Page (Alarms.png)

Purpose: Allows users to configure alarm rules and monitor triggered alarms.

Main components and functions:

* The Alarm Rules section displays configured rules, including metric, threshold, count, silence period, and enabled status.
* An Add Rule button opens a form for creating a new alarm rule.
* The Alarm Log displays alarm time, device, message, status, and available actions.
* Element Plus tables and forms are used for alarm management.
* Axios retrieves alarm rules and alarm records from the backend.

User Actions:

* View configured alarm rules.
* Add or edit alarm rules if authorized.
* Enable or disable alarm rules.
* Review triggered alarm records.
* Click ACK to acknowledge an active alarm.
* Click Resolve to mark an alarm as resolved.

Data Sources:

* GET /api/alarm-rules
* POST /api/alarm-rules
* PUT /api/alarm-rules/{id}
* DELETE /api/alarm-rules/{id}
* GET /api/alarms
* POST /api/alarms/{id}/ack
* POST /api/alarms/{id}/resolve

⸻

3.3.5 Users & Groups Page (Users.png)

Purpose: Allows administrators to manage system users, roles, and device group assignments.

Main components and functions:

* The topbar displays the Users & Groups page title, Admin role, and Logout button.
* Tabs provide access to Users and Device Groups sections.
* The Users table displays username, role, group, and available actions.
* Role selection supports ADMIN, OPERATOR, and VIEWER.
* The Add User button opens a user creation form. Edit and Delete buttons are available for existing users.

User Actions:

* View registered users.
* Add new users.
* Edit usernames, roles, and group assignments.
* Delete users when permitted.
* Navigate between Users and Device Groups.
* Manage device group assignments.

Access Control: This page is restricted to administrators. Non-admin users cannot access user administration functions.

Data Sources:

* GET /api/users
* POST /api/users
* PUT /api/users/{id}
* DELETE /api/users/{id}
* GET /api/groups
* POST /api/groups
* PUT /api/groups/{id}
* DELETE /api/groups/{id}

⸻

3.4 API and UI Integration Notes

1. The frontend communicates with the Spring Boot backend using Axios and REST API requests.
2. Authentication is handled through the login API and JWT-based authorization.
3. User interface access is controlled according to ADMIN, OPERATOR, and VIEWER roles.
4. Element Plus provides reusable forms, tables, buttons, filters, and navigation components.
5. ECharts is used to visualize historical telemetry data and dashboard statistics.
6. API errors should be displayed using clear user-friendly messages.
7. Destructive operations such as deleting devices or users should require confirmation.
8. Data displayed in tables and charts should be refreshed after successful operations.

API Verification Note: The endpoint paths in this document represent the proposed frontend-to-backend API mapping based on the wireframes. They must be checked against the actual Spring Boot controller mappings before implementation.

End of Section 3