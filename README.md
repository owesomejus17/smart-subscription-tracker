# Smart Subscription Tracker

A production-minded **MERN** application for managing recurring subscriptions, visualising spend, surfacing savings on unused services, and sending renewal-reminder emails via a scheduled background worker.

> Track Netflix, Spotify, gym memberships, cloud bills and more — see exactly where your money goes each month and never get surprised by a renewal again.

---

## ✨ Features

- **Secure auth** — JWT access/refresh tokens in **HTTP-only cookies**, `bcryptjs` hashing, `express-validator` input validation, rate limiting, and silent token refresh on the client.
- **Subscriptions CRUD++** — cost, currency (default **₹ INR**), billing cycle (weekly/monthly/quarterly/yearly), category, renewal date, payment method, notes, an **Unused** flag, plus **archive (soft delete)** and hard delete.
- **Analytics dashboard** — monthly + yearly spend, active count, renewals in the next 7 days, **category donut** and a **6-month cost projection** (real per-month billing, not a flat average) — all powered by a single MongoDB **`$facet` aggregation**.
- **Smart insights** — unused subscriptions are highlighted with an explicit cancellation suggestion and the exact monthly/yearly savings.
- **Automated reminders** — a **node-cron** worker scans daily for subscriptions renewing in `REMINDER_LEAD_DAYS` (default 3) days and emails a clean, responsive HTML reminder via **Nodemailer**.
- **Modern UI** — React + Vite, Tailwind, Recharts, Lucide icons. Dark, scannable, fully mobile-responsive.

---

## 🏗️ Architecture

```
smart-subscription-tracker/
├── backend/
│   ├── src/
│   │   ├── config/        env validation, Mongo connection
│   │   ├── controllers/   auth + subscription (with aggregation analytics)
│   │   ├── middleware/    requireAuth, validate, errors, rate limit
│   │   ├── models/        User, Subscription (indexes + validation)
│   │   ├── routes/        /api/auth, /api/subscriptions
│   │   ├── services/      email.service (Nodemailer + HTML template)
│   │   ├── jobs/          renewalReminder.job + scheduler (node-cron)
│   │   ├── validators/    express-validator rule chains
│   │   ├── utils/         ApiError, asyncHandler, tokens, billing, logger
│   │   ├── app.js         Express app factory
│   │   └── server.js      web process entry point
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/    layout, ui, dashboard/*, subscriptions/*
    │   ├── context/       AuthContext, ToastContext
    │   ├── hooks/         useSubscriptions
    │   ├── lib/           api (axios), format, constants
    │   ├── pages/         Login, Register, Dashboard, Subscriptions
    │   ├── App.jsx        routes + guards
    │   └── main.jsx
    ├── vite.config.js     dev proxy + vendor code-splitting
    └── package.json
```

The frontend and backend are fully decoupled and can be deployed independently.

---

## 🚀 Getting started

### Prerequisites
- Node.js ≥ 18
- A MongoDB instance (local `mongod` or MongoDB Atlas)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # then edit values (see below)
npm run dev                 # API on http://localhost:5000
```

Generate strong JWT secrets:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Key `.env` values:

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | token signing secrets |
| `CLIENT_URL` | frontend origin (CORS + cookies) |
| `SMTP_*`, `MAIL_FROM` | email transport (Gmail app password, Mailtrap, etc.) |
| `REMINDER_LEAD_DAYS` | days before renewal to email (default `3`) |
| `REMINDER_CRON` | schedule, default `0 8 * * *` (daily 08:00) |

> If SMTP is left unconfigured, reminder emails are **logged to the console** instead of sent — handy for local dev.

### 2. Reminder worker (separate process)

```bash
cd backend
npm run worker              # runs on the REMINDER_CRON schedule
node src/jobs/scheduler.js --once   # trigger a single run (testing / external cron)
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                 # app on http://localhost:5173 (proxies /api → :5000)
```

---

## 🔌 API reference

All responses share the envelope `{ success, data?, message?, details? }`. Auth is cookie-based; protected routes require a valid `access_token` cookie.

### Auth — `/api/auth`
| Method | Path | Description |
| --- | --- | --- |
| POST | `/register` | Create account, sets session cookies |
| POST | `/login` | Authenticate, sets session cookies |
| POST | `/refresh` | Rotate access token using refresh cookie |
| POST | `/logout` | Revoke session (bumps token version) |
| GET | `/me` | Current authenticated user |

### Subscriptions — `/api/subscriptions` (auth required)
| Method | Path | Description |
| --- | --- | --- |
| GET | `/` | List (filters: `category`, `isUnused`, `includeArchived`, `sort`) |
| POST | `/` | Create |
| GET | `/:id` | Fetch one |
| PATCH | `/:id` | Update |
| DELETE | `/:id` | Hard delete |
| PATCH | `/:id/archive` | Soft delete / archive |
| GET | `/analytics/dashboard` | All dashboard metrics in one aggregation |

---

## 🧠 Notable engineering decisions

- **Monthly normalisation in one place** — the aggregation `$switch` and the model `monthlyCost` virtual share the same factors (`billing.js`), so totals never drift between list and analytics.
- **Single round-trip dashboard** — `$facet` computes summary, category breakdown, upcoming renewals and unused list together; the 6-month projection is derived in JS from minimal projected fields returned by the same pipeline.
- **Targeted indexes** — `{ user, isArchived, nextRenewalDate }` serves list/dashboard queries; `{ isArchived, nextRenewalDate }` serves the cron scan.
- **Idempotent reminders** — `lastReminderSentAt` prevents duplicate emails within a day; elapsed renewal dates are rolled forward by whole billing cycles automatically.
- **Resilient by default** — central error middleware normalises Mongoose/JWT/duplicate-key errors; `asyncHandler` removes try/catch boilerplate; the worker guards against overlapping runs and never lets one failed email abort the batch.

---

## 📦 Production notes

- Set `NODE_ENV=production` to enable `Secure` + `SameSite=None` cookies (serve over HTTPS).
- Build the frontend with `npm run build` and serve `dist/` from any static host/CDN; point it at the API origin.
- Run the web process (`npm start`) and the worker (`npm run worker`) as **separate services** so they scale and restart independently.

## License

MIT
