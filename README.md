# YOUVA ROJGAR — Daily-Wage Employment Platform

> **काम शोधा, रोजगार मिळवा!** — *Find Work. Earn Daily. Build Your Future.*

A production-oriented full-stack **MERN** employment platform connecting daily-wage labourers, skilled tradespeople, farmers, contractors, and employers across urban and rural India.

---

## Architecture (3 Separate Apps)

- **Admin Console (`admin/`, port `5174`)**: Standalone React 19 + Vite + Tailwind CSS enterprise dashboard with dedicated login, live DB overview, Recharts analytics, worker/employer verification, job moderation, payments/refunds, verified payouts, categories, reviews, broadcast alerts, CSV/PDF reports, and settings.
- **User Frontend (`frontend/`, port `5173`)**: React 19, Vite, Tailwind CSS v4, colorful rotating background slideshow (5 images), Black & White theme toggle pill, multilingual (`mr`/`hi`/`en`), public site, auth flows, Worker Portal, and Employer Portal.
- **Backend API (`backend/`, port `5000`)**: Node.js, Express.js (MVC), MongoDB + Mongoose (15 schemas), JWT + HttpOnly cookies, Socket.IO, Razorpay orders + HMAC & webhook verification, Helmet, CORS (pre-configured for both `:5173` and `:5174`).

---

## Folder Structure

```
youvaRojgar/
├── admin/                         # Standalone Admin Console (port 5174)
│   └── src/
│       ├── components/            # UI primitives, Black/White ThemeToggleButton
│       ├── context/               # Theme, Toast, Admin Auth
│       ├── layouts/               # AdminLayout (collapsible sidebar)
│       ├── pages/                 # AdminLogin, AdminOverview, AdminAnalytics, AdminModules
│       ├── services/              # Axios client
│       └── utils/                 # Formatters & status styles
├── frontend/                      # User Website + Worker/Employer Portals (port 5173)
│   └── src/
│       ├── components/common/     # Navbar, Footer, CategoryIcon, UI primitives
│       ├── components/dashboard/  # BookingChatModal, SharedPages
│       ├── context/               # Theme, Language, Toast, Auth, Socket
│       ├── i18n/                  # Marathi / Hindi / English dictionaries
│       ├── layouts/               # PublicLayout, DashboardLayout
│       ├── pages/
│       │   ├── public/            # Home, JobsPage, WorkersPage, WorkerProfilePage, About/Contact
│       │   ├── auth/              # Login, Register, Forgot/Reset Password, OTP Verify
│       │   ├── worker/            # Worker Dashboard & modules
│       │   ├── employer/          # Employer Dashboard, Post Job, Razorpay checkout
│       │   └── admin/             # Admin Console, Recharts Analytics, Reports CSV/PDF
│       ├── routes/                # ProtectedRoute
│       ├── services/              # Axios API client
│       └── utils/                 # Categories, districts, formatters
├── backend/
│   ├── config/                    # env, db, cloudinary, razorpay, socket
│   ├── controllers/               # MVC business logic controllers
│   ├── middleware/                # auth, errorHandler, rateLimiters, upload, validate
│   ├── models/                    # 15 Mongoose models
│   ├── routes/                    # REST API route modules
│   ├── services/                  # notifications, email, sms, upload, audit, settings
│   ├── utils/                     # helpers, seed.js
│   ├── validators/                # express-validator rules
│   ├── webhooks/                  # Razorpay raw-body verified webhook
│   └── server.js
├── .env.example
├── .gitignore
└── package.json
```

---

## Quick Start (Local Development)

### 1. Environment Configuration
Copy `.env.example` values into `backend/.env` and `frontend/.env`.

**Never commit real secrets.** At minimum for local startup, set:
- `backend/.env`:
  - `MONGODB_URI` (MongoDB Atlas or local MongoDB)
  - `JWT_SECRET` (strong random string)
  - `CLIENT_URL=http://localhost:5173`
- `frontend/.env`:
  - `VITE_API_URL=http://localhost:5000/api`
  - `VITE_SOCKET_URL=http://localhost:5000`

### 2. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Seed Categories, Settings & Initial Admin
```bash
npm run seed
```
This creates all **14 worker categories** (with Marathi, Hindi, and English labels), global settings, and an admin user defined by `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`. Change the admin password immediately after first login.

### 4. Run Backend & Frontend
```bash
# Terminal 1 (API + Socket.IO on http://localhost:5000)
npm run dev:backend

# Terminal 2 (User Website + Worker/Employer portals on http://localhost:5173)
npm run dev:frontend

# Terminal 3 (Standalone Admin Console on http://localhost:5174)
npm run dev:admin
```

---

## Key REST API Endpoints

| Group | Prefix | Access |
|---|---|---|
| Health | `GET /api/health` | Public |
| Public & Homepage | `GET /api/public/homepage`, `/categories`, `/stats`, `POST /contact` | Public |
| Auth | `/api/auth/register`, `/login`, `/logout`, `/me`, `/send-otp`, `/verify-otp`, `/forgot-password`, `/reset-password/:token`, `/change-password`, `/avatar` | Mixed |
| Workers | `GET /api/workers`, `GET /api/workers/:id`, `/api/workers/me/profile`, `/me/dashboard`, `/me/earnings`, `/me/portfolio` | Public / Worker |
| Employers | `/api/employers/me/profile`, `/me/dashboard` | Employer |
| Jobs | `GET /api/jobs`, `GET /api/jobs/:id`, `POST /api/jobs`, `GET /api/jobs/me/list`, `PUT/DELETE /api/jobs/:id` | Public / Employer / Admin |
| Applications | `POST /api/applications`, `/worker`, `/:id/withdraw`, `/employer`, `/:id/status` | Worker / Employer |
| Bookings & Chat | `POST/GET /api/bookings`, `/:id/respond`, `/:id/confirm`, `/:id/complete`, `/:id/cancel`, `/:id/messages` | Authenticated participants |
| Attendance | `GET /api/attendance`, `POST /check-in`, `PUT /:id/check-out`, `/:id/approve`, `/:id/confirm` | Worker / Employer |
| Payments | `GET /api/payments`, `/status`, `/:id/receipt`, `POST /order`, `POST /verify` | Employer / Auth |
| Webhooks | `POST /api/webhooks/razorpay` | Razorpay HMAC signed raw body |
| Reviews | `GET/POST /api/reviews` | Authenticated |
| Notifications | `GET /api/notifications`, `PUT /read-all`, `PUT /:id/read`, `DELETE /:id` | Authenticated |
| Admin | `/api/admin/*` (dashboard, analytics, users, workers, employers, jobs, bookings, payments, refunds, payouts, categories, reviews, reports/export, settings, logs) | `ADMIN` only |

---

## Payment & Payout Security Rules

- Razorpay secret keys and webhook secrets live exclusively in `backend/.env`.
- Every payment signature is verified using `crypto.timingSafeEqual` on HMAC-SHA256.
- Webhooks are mounted with `express.raw({ type: 'application/json' })` before `express.json()` and verified independently.
- Employer payments and worker payouts are tracked in **separate collections** (`Payment` vs `Payout`).
- Admin endpoints refuse to mark a worker payout as `PAID` without a verified `providerReference` (e.g. UTR or RazorpayX payout ID).
- Daily wage totals only count attendance records that are **both** employer-approved and worker-confirmed.
- When third-party credentials (Razorpay, Cloudinary, SMTP, SMS) are missing, endpoints fail explicitly with HTTP `503` rather than faking successful transactions.

---

## Deployment Checklist

1. **MongoDB Atlas**: Create cluster, whitelist Render egress IPs, set `MONGODB_URI`.
2. **Backend (Render)**:
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Set all env vars from `.env.example` (`NODE_ENV=production`, `CLIENT_URL=https://your-vercel-app.vercel.app`, Razorpay, Cloudinary, SMTP).
   - Register Razorpay webhook URL: `https://your-render-api.onrender.com/api/webhooks/razorpay`.
3. **Frontend (Vercel)**:
   - Root Directory: `frontend`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Set `VITE_API_URL`, `VITE_SOCKET_URL`, `VITE_RAZORPAY_KEY_ID`.
