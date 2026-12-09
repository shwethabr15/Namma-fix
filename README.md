# NammaFix – Bangalore Civic Issue Management System

**Tagline:** *Your City. Your Voice. Our Responsibility.*

NammaFix is a full-stack MERN (MongoDB, Express.js, React, Node.js) civic grievance platform built for Bengaluru residents, municipal department officials, and city administrators.

---

## Core Capabilities

- **Citizen Portal:** Register, submit civic grievances across Bengaluru wards with up to 5 uploaded photos, track 6-stage resolution timelines, withdraw newly submitted complaints, and receive live notifications.
- **Government Official Workspace:** Department-scoped complaint queue, multi-filter search (category, Bengaluru area, priority, status), progress remark logging, rejection reasoning, and resolution evidence uploads.
- **Administrator Command Center:** System-wide KPIs, overdue SLA monitoring, user/official provisioning & deactivation, department & category SLA configuration, manual grievance routing, audit logs, and Recharts analytics with CSV export.

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router DOM, Tailwind CSS, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `zod`, `multer`, `helmet`, `cors`, `express-rate-limit`
- **Database:** MongoDB (MongoDB Atlas in production; `mongodb-memory-server` fallback in local development when `MONGO_URI` is unset)

---

## Local Setup & Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in values as needed:
   ```bash
   cp .env.example .env
   ```
   - `MONGODB_URI`: Optional in local development (automatically starts a local MongoDB instance via `mongodb-memory-server` if left blank; required in production).
   - `JWT_SECRET`: Secret key for signing JWT tokens.
   - `DEMO_USER_PASSWORD`: Optional password override for development demo accounts.

3. **Run full-stack application**
   ```bash
   npm run dev
   ```
   The Express API + Vite frontend server runs at `http://localhost:3000`.

4. **Standalone database seed (optional)**
   ```bash
   npm run seed
   ```

---

## Development Demo Accounts

> **Security Note:** Development demo accounts are seeded **only** when `NODE_ENV !== "production"` and `ENABLE_DEV_DEMO_SEED !== "false"`. Never seed default credentials in production.

- **Citizen:** `citizen@nammafix.in` (and `divya.k@nammafix.in`)
- **BBMP Roads Official:** `roads.official@nammafix.in`
- **BWSSB Water & Drainage Official:** `water.official@nammafix.in`
- **BBMP Solid Waste Official:** `sanitation.official@nammafix.in`
- **BESCOM Streetlighting Official:** `bescom.official@nammafix.in`
- **Lake Authority Official:** `lakes.official@nammafix.in`
- **Administrator:** `admin@nammafix.in`
- **Default Dev Password** (unless overridden via `DEMO_USER_PASSWORD`): `NammaFixDev#2026`

---

## Team GitHub Collaboration Workflow

### Recommended Branching Strategy
- `main` — Production-ready protected branch
- `develop` — Integration branch for sprint merges
- `feature/<module-name>` — Individual feature branches (e.g., `feature/auth-rbac`, `feature/citizen-dashboard`, `feature/admin-analytics`)

### Meaningful Commit Guidelines
Use clear, atomic commit messages following Conventional Commits:
- `feat(auth): add bcrypt registration and JWT role middleware`
- `feat(complaints): implement multipart image upload and NMF ID generator`
- `fix(analytics): correct monthly aggregation timezone grouping`
- `docs(sprint): update sprint 3 task status`

### Pull Request Checklist
1. Pull latest `develop` and rebase your feature branch.
2. Run `npm run lint` and `npm run build` with zero errors.
3. Verify protected endpoints return `401`/`403` for unauthorized roles.
4. Request peer review from at least one team member before merging.

---

## Project Documentation (`docs/`)
- `docs/project-overview.md`
- `docs/requirements.md`
- `docs/architecture.md`
- `docs/database-design.md`
- `docs/api-documentation.md`
- `docs/sprint-planning.md`
- `docs/daily-worklog.md`
- `docs/test-cases.md`
- `docs/test-report.md`
- `docs/deployment-guide.md`
