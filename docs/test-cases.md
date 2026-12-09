# Integration & Security Test Cases – NammaFix

| Test ID | Module | Scenario | Expected Result |
| :--- | :--- | :--- | :--- |
| **TC-01** | Auth | Register new citizen with valid details (`POST /api/auth/register`) | HTTP `201`, user persisted in MongoDB with `role: "citizen"`, password hashed via bcrypt, JWT issued. |
| **TC-02** | Auth | Register with `role: "admin"` in request body | Ignored by backend; created account remains strictly `citizen`. |
| **TC-03** | Auth | Login with invalid password (`POST /api/auth/login`) | HTTP `401`, descriptive error message, no JWT returned. |
| **TC-04** | RBAC | Citizen requests `GET /api/users` or `GET /api/analytics/logs` | HTTP `403 Access Denied` enforced by backend `authorize('admin')`. |
| **TC-05** | RBAC | Citizen A requests `GET /api/complaints/:id` belonging to Citizen B | HTTP `403 Access Denied`. |
| **TC-06** | Complaints | Citizen submits complaint with image (`POST /api/complaints`) | HTTP `201`, `NMF-2026-XXXX` generated, file stored in `server/uploads/`, notification created. |
| **TC-07** | Upload Security | Upload `.exe` or `.svg` or file > 5MB | HTTP `400` rejected by Multer fileFilter / size limit. |
| **TC-08** | Official Workflow | Official updates complaint in their department to `In Progress` / `Resolved` with proof photo | HTTP `200`, remark appended to timeline, citizen receives notification. |
| **TC-09** | Official Scope | Official tries updating complaint belonging to a different department | HTTP `403 Access Denied`. |
| **TC-10** | Admin Workflow | Admin assigns complaint (`PATCH /api/complaints/:id/assign`), deactivates official (`PUT /api/users/:id`) | HTTP `200`; deactivated official receives `403` on subsequent API calls. |
| **TC-11** | Analytics | Admin views `Analytics & Reports` | Recharts graphs render real counts aggregated from MongoDB. |
| **TC-12** | Persistence | Refresh browser on dashboard or complaint details page | Saved MongoDB records and authenticated session remain intact. |
