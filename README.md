# CUI Campus Resource Booking Service: Lab Final

CSC337 Advanced Web Technologies, Lab Final. **Muhammad Abubakar (FA23-BCS-054)**.
Variant 0 (054 → 4 mod 4 = 0): A = **Lab equipment**, B = **Loan**, 409 = **Not enough units left**.

| Folder | What | Deployed on |
|---|---|---|
| [`api/`](api/) | The midterm API (Express 5, SQLite, JWT), extended with the final-term `/api/v1` contract | AWS EC2 (pm2) |
| [`web/`](web/) | The Next.js 16 frontend (App Router, TypeScript, Tailwind, TanStack Query, NextAuth) | Vercel |

- Live site: https://awt-final-xi.vercel.app
- Live health check: https://awt-final-xi.vercel.app/api/health
- API: http://13.214.111.52:4000/api/v1/health

## Where each exam requirement lives

| Requirement | File(s) |
|---|---|
| Q1 routes, shared layout, footer | `web/src/app/{page,resources/page,resources/[id]/page,dashboard/page}.tsx`, `web/src/app/layout.tsx`, `web/src/components/{Navbar,Footer}.tsx` |
| Q1 custom 404 | `web/src/app/resources/[id]/not-found.tsx` |
| Q1 rendering strategies | `web/DECISIONS.md` |
| Q2a TanStack Query, optimistic update, 409 message | `web/src/components/dashboard/{Dashboard,BookingForm}.tsx` |
| Q2b NextAuth Credentials + role in session | `web/src/lib/auth.ts`, `web/src/app/api/auth/[...nextauth]/route.ts` |
| Q2b middleware (Next 16: `proxy.ts`) | `web/src/proxy.ts` |
| Q2b server-side role re-check | `web/src/app/api/staff/bookings/route.ts`, `web/src/app/staff/page.tsx`, `web/src/app/staff/actions.ts` |
| Q3 component tests | `web/src/__tests__/` |
| Q3 Playwright E2E | `web/e2e/booking.spec.ts`, `web/playwright.config.ts` |
| Q3 evidence | `web/evidence/tests.png` |
| Live screenshots | `web/evidence/screenshots/` |
| Q4 health check | `web/src/app/api/health/route.ts` |
| Q4 pino + correlation ID | `web/src/lib/logger.ts`, `web/src/proxy.ts`, `web/evidence/logs.txt` |

## Run locally

```bash
# 1. API on http://localhost:4000
cd api && npm install && cp .env.example .env && npm run seed && npm start

# 2. Web on http://localhost:3000
cd web && npm install && cp .env.example .env.local   # set NEXTAUTH_SECRET
npm run build && npm start

# Tests
cd web && npm test            # Jest + React Testing Library
cd web && npx playwright install chromium && npm run test:e2e   # starts its own API + web
cd api && npm test            # API integration tests (midterm + v1)

# Correlation-ID log evidence
curl -i -H "x-correlation-id: exam-FA23-BCS-054" http://localhost:3000/api/health
```

Test users: `student1 / pass1234` (student), `staff1 / pass1234` (staff).

## Deploy

1. **API → AWS EC2** (Ubuntu, free tier): Node 22 + build-essential, the `api/` folder with a server-only
   `.env` (random `JWT_SECRET`), run with `pm2` (restarts on crash and reboot). Security group allows port 4000.
   The SQLite file lives on the instance disk; demo data and test users are seeded on first start.
   (`render.yaml` is kept as an alternative Render blueprint.)
2. **Web → Vercel**: Import the repo, set **Root Directory = `web`**, and add these in
   Project Settings → Environment Variables (not committed):
   - `API_BASE_URL` = `http://13.214.111.52:4000/api/v1` (called server-side only, so plain HTTP is fine)
   - `NEXTAUTH_SECRET` = output of `openssl rand -base64 32`
   - `NEXTAUTH_URL` = `https://awt-final-xi.vercel.app`
