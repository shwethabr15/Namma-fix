# Deployment Guide – MongoDB Atlas, Render & Vercel

## 1. Database: MongoDB Atlas
1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write permissions on `nammafix`.
3. Under **Network Access**, allow Render outbound IPs (or `0.0.0.0/0` for dynamic PaaS hosting).
4. Copy the SRV connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster-url>/nammafix?retryWrites=true&w=majority
   ```
5. Seed baseline departments & categories (never demo users in production):
   ```bash
   NODE_ENV=production MONGODB_URI="<atlas-uri>" npx tsx server/seed.ts
   ```
6. Open `/login` on the deployed frontend and click **First-time setup: Initialize Primary Administrator Account** to claim your production Admin account.

## 2. Backend API: Render
1. Create a new **Web Service** on [Render](https://render.com) connected to your GitHub repository.
2. Configure build and start commands:
   - **Build Command:** `npm install`
   - **Start Command:** `npx tsx server/server.ts`
   - **Health Check Path:** `/api/health`
3. Set Environment Variables in Render Dashboard:
   - `NODE_ENV=production`
   - `PORT=10000` (Render injects `PORT` automatically)
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<generate-64-char-random-hex>`
   - `CLIENT_ORIGIN=https://<your-vercel-app>.vercel.app`
   - `ENABLE_DEV_DEMO_SEED=false`

## 3. Frontend: Vercel
1. Import the same GitHub repository into [Vercel](https://vercel.com).
2. Framework Preset: **Vite**.
3. Build Command: `npm run build` · Output Directory: `dist`.
4. Set Environment Variable:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`
5. `vercel.json` handles client-side React Router SPA rewrites automatically.
6. Confirm CORS matches the exact Vercel URL in Render's `CLIENT_ORIGIN`.
