# CSC105-hackathon-G19-KraSopSai

**Live demo:** https://krasopsai.vercel.app (frontend on Vercel, backend and MySQL on Railway)

A web app for venting frustration: register a Victim (HP, reason), throw hits at them in the boxing ring, watch their HP drop, hold a funeral, or forgive them.

## Tech stack

**Frontend** — React 19, Vite 6, Tailwind v4, react-router v7, react-hook-form, zod, axios.

**Backend** — Hono, Prisma 6 (MySQL), JWT auth (HS256), bcrypt password hashing.

## Prerequisites

- Node.js 20+
- pnpm 10+ (`npm install -g pnpm`)
- MySQL 8 (native install, Docker, or cloud provider)

## Setup

### 1. Clone

```powershell
git clone https://github.com/CSC105-2024/CSC105-hackathon-G19-KraSopSai.git
cd CSC105-hackathon-G19-KraSopSai
```

### 2. Provision MySQL

Pick one:

**Docker (recommended):**
```powershell
docker run -d --name krasopsai-mysql -p 3306:3306 `
  -e MYSQL_ROOT_PASSWORD=rootpass `
  -e MYSQL_DATABASE=krasopsai `
  mysql:8
docker exec -it krasopsai-mysql mysql -uroot -prootpass `
  -e "CREATE DATABASE krasopsai_shadow;"
```

**Native install:** install MySQL 8, then in MySQL Workbench or `mysql` CLI:
```sql
CREATE DATABASE krasopsai;
CREATE DATABASE krasopsai_shadow;
```

**Cloud:** PlanetScale / Railway / Aiven free tier. Note: PlanetScale doesn't allow shadow DB — use `pnpm prisma db push` instead of `migrate deploy`.

### 3. Configure environment variables

```powershell
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Fill `backend/.env`:
- `DATABASE_URL` — `mysql://USER:PASS@localhost:3306/krasopsai` (URL-encode special chars in password)
- `SHADOW_DATABASE_URL` — same, with `krasopsai_shadow`
- `JWT_SECRET` — generate with:
  ```powershell
  -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 48 | % {[char]$_})
  ```

`frontend/.env` ships sensible defaults — usually no edits needed.

### 4. Backend

```powershell
cd backend
pnpm install
pnpm prisma generate
pnpm prisma migrate deploy
pnpm dev
```

Backend listens on `http://localhost:3000`.

### 5. Frontend (in a new terminal)

```powershell
cd frontend
pnpm install
pnpm dev
```

Frontend listens on `http://localhost:5173`.

## Smoke test

1. Open `http://localhost:5173`.
2. Register a user → expect redirect to home.
3. Log out → log back in.
4. Add a Victim (name + reason + starting HP).
5. Open BoxingRing → click to hit → HP decreases.
6. When HP reaches 0 → funeral popup.
7. Forgive flow removes a Victim.

## Project structure

```
.
├── backend/
│   ├── prisma/             # schema + migrations
│   ├── src/
│   │   ├── controllers/    # request handlers
│   │   ├── middlewares/    # auth (JWT)
│   │   ├── models/         # Prisma queries
│   │   ├── routes/         # Hono route definitions
│   │   ├── types/          # shared TS types
│   │   ├── utils/          # helpers
│   │   └── index.ts        # server entrypoint
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/            # axios service wrappers
    │   ├── components/     # reusable UI
    │   ├── pages/          # routed pages
    │   ├── utils/          # axios instance, auth guard
    │   └── main.jsx        # Vite entrypoint
    └── package.json
```

## Troubleshooting

- **`pnpm` not found** → `npm install -g pnpm`
- **Prisma `P1001` (cannot reach DB)** → MySQL service not running. Start it (Services.msc → `MySQL80`), or `docker start krasopsai-mysql`.
- **Prisma `P1000` (auth failed)** → wrong password in `DATABASE_URL`, or special characters not URL-encoded (`@` → `%40`, `:` → `%3A`, etc.).
- **`bcrypt` native build fails on Windows** → install Visual Studio Build Tools, or replace `bcrypt` with `bcryptjs` (pure-JS fallback).
- **CORS error in browser** → frontend dev URL not in `backend/src/index.ts` CORS allowlist (currently `localhost:3000` and `localhost:5173`).

---

## Deploy update (added after the hackathon)

Everything above this line is the original README, unchanged apart from the Live demo link at the top. This section explains what was changed after the hackathon to fix bugs and make the app deployable.

### What was fixed

- **Backend `pnpm start` did not work.** `tsconfig.json` uses `emitDeclarationOnly`, so `tsc` never produces JavaScript to run. The server now runs with `tsx`, and `start` applies migrations first (`prisma migrate deploy && tsx src/index.ts`). `prisma` and `tsx` moved to `dependencies` so a production install has them.
- **Editing a hit effect did not save.** The frontend sent `PUT /hitEffect/:id`, but the backend route is `PATCH`, so every edit returned 404. The UI hid this by updating the list locally anyway. The frontend now sends `PATCH`, keeps the saved object from the server, and shows an alert if a save or delete fails. CORS now allows `PATCH`.
- **Migrations failed on Linux MySQL.** `20260530150523_add_victim_stats` altered table `victim`, but the table is `Victim`. Windows MySQL ignores the case, Linux MySQL (Railway) does not, so `migrate deploy` stopped with P3009. The migration now uses `Victim`.
- **Auth cookie** is now `httpOnly`, so page scripts cannot read the token.
- **Logged-out users** are redirected to `/auth` by `ProtectedRoute`.
- Removed `backend/prisma.ts`, which nothing imported and which failed the type check.
- Small UI changes: white background for the damage inputs in the boxing ring, punch icon as favicon, tab title `KRA-SOP-SAI`.

### What was added for deployment

- The frontend calls the API through `/api` (`VITE_API_URL` defaults to `/api`). In development, Vite proxies `/api` to `http://localhost:3000` (`frontend/vite.config.js`). In production, Vercel forwards it to the backend (`frontend/vercel.json`), so the browser sees one origin and the `httpOnly` cookie works without cross-site cookie settings.
- `backend/railway.json`: build and start commands for Railway.
- Extra CORS origins can be set with the `CORS_ORIGINS` variable (comma-separated), on top of `localhost:3000` and `localhost:5173`.

### Deploy (Railway + Vercel)

**1. Backend + MySQL on Railway**

1. New project → **Deploy from GitHub repo** → pick this repo.
2. Service settings → **Root Directory** = `backend`, and **Config as code → Railway Config File** = `/backend/railway.json` (Railway does not look for it inside Root Directory). Migrations also run in `pnpm start`, so the schema is created even if the config file is not picked up.
3. Add a **MySQL** database to the same project.
4. Backend service → **Variables**:
   - `DATABASE_URL` = reference the MySQL service's `MYSQL_URL`
   - `JWT_SECRET` = a new long random string (never reuse the dev one)
   - `NODE_ENV` = `production`
   - `SHADOW_DATABASE_URL` is not needed; only `prisma migrate dev` uses it.
5. **Settings → Networking → Generate Domain**. Opening the URL should show `Hello Hono! Auth API is running.`

**2. Point the frontend at it**

In `frontend/vercel.json`, replace `https://YOUR-BACKEND.up.railway.app` with the Railway URL, then commit.

**3. Frontend on Vercel**

1. **Add New → Project** → import this repo.
2. **Root Directory** = `frontend`. Vercel detects Vite (`pnpm build`, output `dist`).
3. No environment variables needed.
4. Deploy, then run the smoke test above against the `.vercel.app` URL.

### Deploy troubleshooting

- **Every API call 404s or hits the wrong host** → `frontend/vercel.json` still has the `YOUR-BACKEND` placeholder.
- **Refresh on `/boxingRing` shows 404** → Vercel Root Directory is not `frontend`, so `vercel.json` was not picked up.
- **CORS error** → the frontend is calling the backend directly instead of through `/api`. Keep `VITE_API_URL=/api`, or add the frontend origin to `CORS_ORIGINS`.
