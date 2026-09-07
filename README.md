# LifeOS — Premium Productivity & CRM Workspace

A production-ready, full-stack SaaS starter kit: a **CRM pipeline** + **task management** app with
authentication, analytics, notifications, an admin panel, and a premium marketing site.

Built with a modern stack, and intentionally **rebrandable** — every color, font and label is
driven by a small set of design tokens.

---

## ✨ Features

| Area | What's included |
|---|---|
| **Auth** | Register, login, logout, forgot/reset password, email verification, Google OAuth (optional), remember-me, session refresh rotation, httpOnly secure cookies |
| **CRM core** | Contact pipeline with 5 stages, deal values, tags, notes, full CRUD, search, stage-advance dropdown |
| **Tasks** | Full CRUD, priorities, due dates, link to contacts, complete toggle, filters |
| **Analytics** | Pipeline breakdown, activity trends, performance summary (Recharts) |
| **Dashboard** | Overview with real stats, activity feed, notifications bell, theme toggle, profile, settings |
| **Admin panel** | System stats, user management, role assignment, global activity (role-protected) |
| **Marketing site** | Hero, features, showcase, how-it-works, stats, testimonials, pricing with monthly/yearly toggle |
| **Polish** | Framer Motion scroll reveals (respects `prefers-reduced-motion`), skeleton loaders, toasts, empty/loading/error states, 404/500 pages |

---

## 🧰 Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn-style UI components, Lucide icons, Framer Motion, Recharts, sonner, React Router
- **Backend:** Node.js, Express, TypeScript, zod validation, bcrypt, JWT (access + rotating refresh), express-rate-limit, helmet, CORS
- **Database:** PostgreSQL (normalized, 11 tables), parameterized queries, `citext`, triggers for `updated_at`
- **Security:** passwords hashed (bcrypt, cost 12), tokens hashed at rest (sha-256), httpOnly cookies, role-based access, input validation, rate limiting

---

## 📁 Project Structure

```text
lifeos-ai/
├── client/                    # React + Vite frontend
│   ├── public/                # favicon, robots.txt, sitemap.xml
│   └── src/
│       ├── components/
│       │   ├── ui/            # Button, Card, Dialog, Input, Select, Switch, Badge, Avatar, Skeleton, Logo…
│       │   ├── layout/        # SiteNav, Footer, DashboardLayout, Sidebar, Topbar, AuthLayout
│       │   ├── landing/       # Hero, Features, Showcase, HowItWorks, Stats, Testimonials, Pricing, CTA
│       │   └── dashboard/     # NotificationsBell, ContactFormDialog, common helpers
│       ├── pages/             # Landing, Login, Register, ForgotPassword, ResetPassword, VerifyEmail, OAuthCallback, NotFound, ServerError
│       │   └── dashboard/     # Overview, Analytics, Pipeline, Tasks, Activity, Profile, Settings, Admin
│       ├── hooks/             # useAuth (context), useTheme
│       ├── services/          # api client (auto token refresh) + feature services
│       ├── types/             # shared TypeScript models
│       ├── lib/               # cn(), formatters, motion variants
│       └── index.css          # design-system tokens (light + dark)
│
├── server/                    # Express + TypeScript backend
│   └── src/
│       ├── config/            # env schema, pg pool, mailer
│       ├── controllers/       # auth, user, contact, task, analytics, notification, activity, admin
│       ├── middleware/        # authenticate, requireAdmin, validate, rateLimit, error
│       ├── models/            # activity model
│       ├── routes/            # REST routers
│       ├── schemas/           # zod request schemas
│       ├── services/          # auth, token, email
│       ├── utils/             # errors, cookies, asyncHandler
│       ├── types/
│       ├── server.ts
│       └── seed.ts            # demo data seeder
│
├── database/
│   └── schema.sql             # full PostgreSQL schema
│
├── .env.example               # root env reference (server + client)
└── package.json               # workspace helper scripts
```

---

## 🚀 Getting Started

### 1. Prerequisites

- Node.js **18+** (24.x recommended)
- PostgreSQL **14+** running locally

### 2. Create the database

```bash
psql -U postgres -c "CREATE DATABASE lifeos;"
psql -U postgres -d lifeos -f database/schema.sql
```

### 3. Configure environment

```bash
# Server
cp server/.env.example server/.env
# update DATABASE_URL and generate a strong JWT_SECRET:
#   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Client (optional — only needed to override defaults)
cp client/.env.example client/.env.local
```

### 4. Install & run

```bash
npm run setup        # installs root + client + server deps
npm run dev          # runs server (4000) + client (5173) together
```

Open lifeos-client-zept.vercel.app

### 5. Seed demo data (optional)

```bash
npm run seed
# admin@lifeos.app / password123
# demo@lifeos.app  / password123
```

---

## 🔐 Environment Variables

| Variable | Where | Required | Description |
|---|---|---|---|
| `DATABASE_URL` | server/.env | ✅ | PostgreSQL connection string |
| `JWT_SECRET` | server/.env | ✅ | ≥32 char random secret |
| `CLIENT_URL` | server/.env | server prod | Frontend origin for redirects |
| `PORT` | server/.env | dev | API port (default 4000) |
| `ACCESS_TOKEN_TTL` / `REFRESH_TOKEN_TTL` | server/.env | – | Token lifetimes (ms) |
| `SMTP_HOST/PORT/USER/PASS/FROM` | server/.env | email | SMTP provider credentials |
| `MAIL_ENABLED` | server/.env | email | `true` sends real email; `false` logs to console |
| `GOOGLE_CLIENT_ID/SECRET/CALLBACK_URL` | server/.env | Google login | Google OAuth app credentials |
| `CORS_ORIGINS` | server/.env | – | Comma-separated allowed origins |
| `VITE_API_URL` | client/.env.local | prod | API base (`/api` via proxy in dev) |
| `VITE_GOOGLE_CLIENT_ID` | client/.env.local | Google login | Mirrors server client id |

> **Never commit `.env` files.** Only `.env.example` files are committed.

---

## 📡 API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create account + session |
| POST | `/api/auth/login` | – | Sign in + session |
| POST | `/api/auth/logout` | – | Revoke session |
| POST | `/api/auth/refresh` | – | Rotate refresh token |
| GET | `/api/auth/me` | ✅ | Current user + profile + settings |
| POST | `/api/auth/verify-email/:token` | – | Verify email |
| POST | `/api/auth/resend-verification` | ✅ | Resend verification email |
| POST | `/api/auth/forgot-password` | – | Send reset link (no account enumeration) |
| POST | `/api/auth/reset-password` | – | Reset with token |
| POST | `/api/auth/change-password` | ✅ | Change own password |
| GET | `/api/auth/google` & `/api/auth/google/callback` | – | Google OAuth flow |
| GET | `/api/users/profile` | ✅ | Profile |
| PATCH | `/api/users/profile` | ✅ | Update profile |
| PATCH | `/api/users/settings` | ✅ | Update settings |
| GET/POST | `/api/contacts` | ✅ | List / create contacts |
| GET/PATCH/DELETE | `/api/contacts/:id` | ✅ | Read / update / delete contact |
| GET | `/api/contacts/pipeline/summary` | ✅ | Stage aggregates |
| GET/POST | `/api/tasks` | ✅ | List / create tasks |
| GET/PATCH/DELETE | `/api/tasks/:id` | ✅ | Read / update / delete task |
| GET | `/api/analytics?days=30` | ✅ | Charts + summary data |
| GET | `/api/notifications` | ✅ | List notifications + unread count |
| PATCH | `/api/notifications/read-all` | ✅ | Mark all read |
| PATCH | `/api/notifications/:id/read` | ✅ | Mark one read |
| DELETE | `/api/notifications/:id` | ✅ | Delete notification |
| GET | `/api/activity` | ✅ | Recent activity feed |
| GET | `/api/admin/stats` | ✅ admin | System stats |
| GET | `/api/admin/users` | ✅ admin | List/search users |
| PATCH | `/api/admin/users/:id/role` | ✅ admin | Change role |
| DELETE | `/api/admin/users/:id` | ✅ admin | Delete user |
| GET | `/api/admin/activity` | ✅ admin | Global activity feed |
| GET | `/api/health` | – | Health check |

All JSON. Errors return `{ error, code, details? }`. Auth uses `Authorization: Bearer <accessToken>`
plus an httpOnly `refresh_token` cookie scoped to `/api/auth`.

---

## 🧪 Scripts

| Command | What it does |
|---|---|
| `npm install` | Install all dependencies (npm workspaces — covers `client/` + `server/`) |
| `npm run dev` | Run server + client concurrently |
| `npm run typecheck` | Typecheck both packages |
| `npm run build` | Build server + client for production |
| `npm run seed` | Seed demo data |
| `npm start` | Start the built API (`server/dist/server.js`) |

---

## ☁️ Deployment

> **Monorepo note:** this repo is an **npm workspace** — one `npm install` at the root
> installs dependencies for `client/` and `server/` as well, so `npm run build` works
> from the repo root on any CI/deploy platform (no `tsc: command not found`).

### Render (API + PostgreSQL) — Blueprint

1. Render Dashboard → **New + → Blueprint** → select this repo → **Apply**.
   `render.yaml` provisions `lifeos-api` and a free `lifeos-db`, auto-wiring
   `DATABASE_URL` and a generated `JWT_SECRET`.
2. Apply the schema from your machine (no psql required):
   `$env:DATABASE_URL = "<lifeos-db External Database URL>"; cd server; node scripts/apply-schema.mjs`
3. Copy the API URL (e.g. `https://lifeos-api.onrender.com`).

### Vercel (frontend)

1. Vercel → **Add New → Project** → import this repo.
2. Set **Root Directory** to `client` (Vite is auto-detected) → **Deploy**.
3. `client/vercel.json` serves the SPA **and** proxies `/api/*` to Render — replace the
   `REPLACE-WITH-YOUR-RENDER-URL` placeholder in `rewrites[0].destination` with your
   Render API URL, then back on Render set `lifeos-api → Environment → CLIENT_URL` and
   `CORS_ORIGINS` to your Vercel URL (it redeploys automatically).

> Free-tier notes: Render web services sleep after 15 min idle (first request takes ~50 s
> to wake); Render's free PostgreSQL expires after 30 days — upgrade the plan or point
> `DATABASE_URL` at a free provider such as Neon.

--- Open : lifeos-client-zept.vercel.app

## 🔒 Security Checklist

- [x] Passwords hashed with bcrypt (cost 12) — never stored in plain text
- [x] JWT access tokens; refresh tokens stored hashed (sha-256) with rotation & revocation
- [x] httpOnly + SameSite cookies; `secure` flag in production
- [x] Rate limiting (global + stricter auth limiter)
- [x] zod validation on every mutating request
- [x] Parameterized SQL everywhere (injection-safe)
- [x] helmet security headers + strict CORS allow-list
- [x] Role-based authorization on admin routes
- [x] No account enumeration on password reset
- [x] `.env` secrets excluded via `.gitignore`
- [x] Graceful shutdown + centralized error handling

---

## 🧩 Feature Checklist

- ✅ Email/password auth with full lifecycle
- ✅ Email verification flow
- ✅ Password reset flow (60-min tokens)
- ✅ Optional Google login
- ✅ Protected routes + session refresh
- ✅ CRM pipeline CRUD + search
- ✅ Task CRUD + filters + complete toggle
- ✅ Real analytics from DB
- ✅ Notifications (unread badge, mark read, dismiss)
- ✅ Profile + settings persistence
- ✅ Admin panel with role guard
- ✅ Responsive from 375px to 1440px+
- ✅ Reduced-motion support
- ✅ Loading / empty / error / success states

---

## 🎨 Rebranding

Edit `client/src/index.css` — the `:root` / `.dark` HSL variables control all colors
(brand primary, accent, backgrounds, surfaces). Update `client/public/favicon.svg`,
the footer, and copy text to match your brand. The name is rendered by
`client/src/components/ui/logo.tsx`.

---

*Built as a premium full-stack starter. Replace placeholder copy, testimonials, and demo
accounts before launching publicly.*
