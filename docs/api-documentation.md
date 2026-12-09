# REST API Documentation – NammaFix

Base URL: `/api`

## Health Check
- `GET /api/health` — Returns API status, MongoDB connectivity state, and timestamp.

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Public citizen registration (`name`, `email`, `password`, `phone`, `wardArea`). Rate-limited.
- `POST /api/auth/login` — Authenticates email & password via bcrypt, returns JWT & user object, sets `HttpOnly` session cookie. Rate-limited.
- `POST /api/auth/logout` — Clears session cookie.
- `GET /api/auth/me` — Protected. Returns current authenticated user and refreshes token.
- `PUT /api/auth/profile` — Protected. Updates own profile or password.
- `GET /api/auth/bootstrap-status` — Checks whether an admin account exists.
- `POST /api/auth/bootstrap-admin` — Initializes the first admin account only if zero admins exist.

## Users (`/api/users`)
- `GET /api/users` — Admin only. List users with `?role=`, `?isActive=`, `?search=`.
- `POST /api/users` — Admin only. Create official, citizen, or admin account.
- `GET /api/users/:id` — Admin or owner.
- `PUT /api/users/:id` — Admin (role/department/active/details) or owner (profile fields).
- `DELETE /api/users/:id` — Admin only (cannot delete self).

## Complaints (`/api/complaints`)
- `POST /api/complaints` — Citizen/Admin. Multipart form (`images` up to 5 files).
- `GET /api/complaints` — Role-scoped list with `?status=`, `?category=`, `?area=`, `?priority=`, `?overdue=true`, `?search=`.
- `GET /api/complaints/:id` — Role & ownership checked. Accepts `_id` or `NMF-2026-XXXX`.
- `PUT /api/complaints/:id` — Citizen (only in `Submitted` status) or Admin.
- `DELETE /api/complaints/:id` — Citizen (only in `Submitted` status) or Admin.
- `PATCH /api/complaints/:id/assign` — Admin only. Assigns `departmentId` and optional `officialId`.
- `PATCH /api/complaints/:id/status` — Authorized Official or Admin. Multipart form (`evidence` up to 5 files), updates status, remarks, rejection reason, and notifies citizen.

## Notifications (`/api/notifications`)
- `GET /api/notifications` — Protected. Returns user notifications + `unreadCount`.
- `PATCH /api/notifications/:id/read` — Protected, owner verified.
- `PATCH /api/notifications/read-all` — Protected.

## Departments & Categories (`/api/departments`, `/api/categories`)
- `GET /api/departments` / `POST` / `PUT /:id` / `DELETE /:id` (mutations Admin only)
- `GET /api/categories` / `POST` / `PUT /:id` / `DELETE /:id` (mutations Admin only)

## Analytics & Audit Logs (`/api/analytics`)
- `GET /api/analytics/public-summary` — Public summary counters.
- `GET /api/analytics/dashboard` — Protected, role-scoped KPIs, status distribution, area breakdown, and department scorecard.
- `GET /api/analytics/categories` — Protected MongoDB category aggregation.
- `GET /api/analytics/monthly` — Protected MongoDB monthly Submitted vs. Resolved aggregation.
- `GET /api/analytics/logs` — Admin only system activity logs.
