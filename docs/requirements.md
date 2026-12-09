# Functional & Non-Functional Requirements

## 1. Functional Requirements

### Citizen Module
- Register with name, email, phone, Bengaluru ward area, and securely hashed password.
- Authenticate via JWT and restore session securely.
- Submit civic grievances with title, description, category, priority, area, street address, and up to 5 uploaded photos.
- View personal complaint history, filter by status/search, and track multi-stage timelines.
- Withdraw newly submitted complaints before departmental review begins.
- Receive and manage in-app notifications on status changes and assignments.
- Update profile information and password.

### Government Official Module
- Authenticate securely with role-scoped dashboard access.
- View only complaints assigned to their department or officer ID.
- Filter complaints by category, Bengaluru area, priority, and status.
- Inspect citizen-submitted photographs and location details.
- Update status (`Acknowledged`, `Assigned`, `In Progress`, `Resolved`, `Rejected`), attach progress remarks, upload resolution proof images, and provide mandatory rejection reasons when rejecting.

### Administrator Module
- View citywide KPIs, overdue SLA grievances, and live audit logs.
- Create, activate, deactivate, and delete citizen/official/admin accounts.
- Create, edit, and delete municipal departments and civic categories (including SLA targets).
- Assign complaints to departments and specific officials.
- Inspect interactive analytics (by category, Bengaluru area, monthly trends, resolution rates) and export CSV reports.

## 2. Non-Functional Requirements
- **Security:** `bcryptjs` password hashing, JWT authentication, server-side RBAC middleware, Zod input validation, rate-limited auth endpoints, Helmet HTTP headers, strict CORS allowlist, and MIME/size-validated image uploads.
- **Reliability & Persistence:** All data persisted in MongoDB using Mongoose schemas and indexes.
- **Usability & Responsiveness:** Accessible light-blue/white and navy UI responsive across mobile, tablet, and 1440px desktop viewports.
- **Performance:** Aggregated MongoDB pipelines for dashboard and chart analytics; indexed queries on `complaintId`, `citizenId`, `assignedDepartment`, `status`, and `area`.
