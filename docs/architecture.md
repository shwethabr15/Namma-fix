# System Architecture – NammaFix

## 1. High-Level MERN Architecture

```text
+-----------------------------------+
|      React 19 + Vite Frontend     |
|  (Tailwind CSS, Recharts, Axios)  |
+-----------------+-----------------+
                  | HTTPS / REST JSON + Multipart FormData
                  | Authorization: Bearer <JWT> + HttpOnly Cookie
                  v
+-----------------------------------+
|      Node.js + Express Server     |
|  Helmet · CORS · Rate Limiter     |
|  Zod Validation · Multer Uploads  |
|  JWT Auth & RBAC Middleware       |
+-----------------+-----------------+
                  | Mongoose ODM
                  v
+-----------------------------------+
|       MongoDB / MongoDB Atlas     |
|  Users · Complaints · Departments |
|  Categories · Notifications · Logs|
+-----------------------------------+
```

## 2. Request & Authorization Flow
1. Client submits credentials or grievance actions via `Axios` (`src/services/api.ts`).
2. Express middleware chain runs `helmet` -> `cors` -> `apiRateLimiter` -> route-specific `authenticate` -> `authorize(...roles)`.
3. Controllers validate inputs with `zod`, enforce resource ownership (e.g., citizens can only read/edit their own complaints; officials can only manage complaints assigned to their department or officer ID), persist mutations to MongoDB, create `Notification` records, and append `ActivityLog` entries.
4. Uploaded evidence images are saved under `server/uploads/` with randomized UUID filenames and served with `X-Content-Type-Options: nosniff`.
