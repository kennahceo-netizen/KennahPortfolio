# Miyawa Kennedy Portfolio — Cloudflare Pages + Workers + Supabase

This version keeps the React portfolio/admin UI and Cloudflare Pages Functions API, but replaces Cloudflare D1 with Supabase PostgreSQL.

## Architecture
- Cloudflare Pages: React/Vite frontend.
- Cloudflare Pages Functions (Workers runtime): same-origin API, admin login/session, content CRUD and Cloudinary signing.
- Supabase PostgreSQL: admin accounts and portfolio content.
- Cloudinary: image/PDF uploads.

## 1. Create Supabase project
Create a project at https://supabase.com/dashboard. In Project Settings → API, copy:
- Project URL
- `service_role` secret key (or the current secret key with service-role privileges).

Never put the service-role key in React, `client/.env`, or any browser code. It belongs only in `.dev.vars` locally and Cloudflare Pages secrets in production.

## 2. Create tables
Open Supabase Dashboard → SQL Editor → New query. Paste and run the complete contents of `supabase/schema.sql`.

The schema creates `admins` and `content`. The flexible content fields are stored in a PostgreSQL `jsonb` column called `data`.

## 3. Configure local secrets
From the project root:
```bash
cp .dev.vars.example .dev.vars
nano .dev.vars
```
Fill in `JWT_SECRET` (at least 32 characters), `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 14 characters), `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`. Cloudinary values can be left blank until you need uploads.

## 4. Run locally
```bash
npm install
npm --prefix client install
npm run dev
```
Open the local URL Wrangler prints, usually http://localhost:8788. The first login creates the admin record if the `admins` table is empty. This bootstrap does not reset an existing admin account.

## 5. Deploy
Create a Cloudflare Pages project connected to this repository. Build settings:
- Root directory: `/`
- Build command: `npm install && npm --prefix client install && npm run build`
- Build output directory: `client/dist`

Add these Pages environment variables/secrets in Settings → Variables and Secrets (Production):
- `JWT_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Use the same `SUPABASE_URL` and service-role key from your Supabase project. Keep the service-role key secret. Redeploy after adding variables.

You can deploy with:
```bash
npm run deploy
```

## 6. Verify
- `/api/health` should return status `ok` and identify Supabase.
- `/admin` should load.
- First login creates the admin record if no admin exists.
- Create/publish a content item and verify it appears publicly.

## Notes
- D1 is no longer used by this project. Do not run Wrangler D1 migration commands.
- Existing D1 or MongoDB content is not automatically copied into Supabase. Export/import it separately if you need to preserve it.
- To change an admin account later, use a secure admin-management process; changing `ADMIN_EMAIL`/`ADMIN_PASSWORD` only bootstraps the account when the `admins` table is empty.
- The API calls Supabase's REST interface from the Worker; the service-role key never reaches the frontend.
- `functions/` must remain at repository root so Pages deploys it as Functions.
