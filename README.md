# CSC105-hackathon-G19-KraSopSai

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

Frontend listens on `http://localhost:5173`. It calls the backend through `/api`, which the Vite dev server proxies to `http://localhost:3000` (see `frontend/vite.config.js`).

## Deploy (Railway + Vercel)

The backend and MySQL run on Railway; the frontend runs on Vercel. Vercel forwards `/api/*` to the backend (`frontend/vercel.json`), so the browser sees one origin and the `httpOnly` auth cookie works without cross-site cookie settings.

### 1. Backend + MySQL on Railway

1. New project → **Deploy from GitHub repo** → pick this repo.
2. Service settings → **Root Directory** = `backend`, and **Config as code → Railway Config File** = `/backend/railway.json` (Railway does not look for it inside Root Directory). The build runs `prisma generate`; `pnpm start` applies migrations with `prisma migrate deploy`, then starts the server, so the schema is created even if the config file is not picked up.
3. Add a **MySQL** database to the same project.
4. Backend service → **Variables**:
   - `DATABASE_URL` = reference the MySQL service's `MYSQL_URL`
   - `JWT_SECRET` = a new long random string (never reuse the dev one)
   - `NODE_ENV` = `production`
   - `SHADOW_DATABASE_URL` is not needed; only `prisma migrate dev` uses it.
5. **Settings → Networking → Generate Domain**. Copy the URL, e.g. `https://krasopsai-backend.up.railway.app`.

### 2. Point the frontend at it

In `frontend/vercel.json`, replace `https://YOUR-BACKEND.up.railway.app` with the Railway URL from step 1, then commit.

### 3. Frontend on Vercel

1. **Add New → Project** → import this repo.
2. **Root Directory** = `frontend`. Vercel detects Vite (`pnpm build`, output `dist`).
3. No environment variables needed: `VITE_API_URL` defaults to `/api`.
4. Deploy, then run the smoke test below against the `.vercel.app` URL.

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
- **CORS error in browser** → the frontend is calling the backend directly instead of through `/api`. Keep `VITE_API_URL=/api`, or add the frontend origin to the backend's `CORS_ORIGINS` variable (comma-separated; `localhost:3000` and `localhost:5173` are always allowed).
- **Live site: every API call 404s or hits the wrong host** → `frontend/vercel.json` still has the `YOUR-BACKEND` placeholder.
- **Live site: refresh on `/boxingRing` shows 404** → Vercel Root Directory is not `frontend`, so `vercel.json` was not picked up.
