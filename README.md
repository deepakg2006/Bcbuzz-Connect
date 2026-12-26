# BCBUZZ Connect — Company Meeting Booking Platform

A complete, end-to-end full-stack **Company Meeting Booking Platform** built with **Next.js (JavaScript/JSX)**, **Tailwind CSS**, **Node.js**, **Express.js**, **PostgreSQL (`pg`)**, and **Valkey (`iovalkey`)** — with **zero Docker**, **zero TypeScript**, and **zero ORMs**.

---

## A. Project Overview

BCBUZZ Connect lets a company offering **three flagship products** schedule live product demonstration meetings seamlessly:

1. **PulseCRM Pro** (default 30 min demo, 10 min buffer)
2. **FlowDesk Analytics** (default 45 min demo, 15 min buffer)
3. **CloudShield Suite** (default 60 min demo, 15 min buffer)

### Main Features
- Product browsing with assigned specialist hosts and live slot availability.
- End-to-end booking engine with **PostgreSQL transactions**, row locking (`FOR UPDATE`), and a **GiST exclusion constraint** to prevent double bookings and overlapping meetings.
- Full **Host Meeting Controls**: Start meeting, End meeting, **Extend meeting** (+minutes with conflict validation), **Reduce duration** (recalculates availability), Reschedule, Cancel, and Audit Activity History.
- Adapter-based video meeting integrations (**Google Meet**, **Zoom**, **Microsoft Teams**) with a clearly labeled **mock provider** for local development.
- Notification system with email provider abstraction (falls back to **development console logging** when SMTP credentials are not configured).
- Role-based dashboards for **Customer**, **Host**, and **Administrator**.
- **Valkey caching** for product catalog and availability slot queries, with automatic invalidation and graceful offline fallback.

### User Roles
- **Customer**: Register/log in, browse products, book demos, view upcoming/previous meetings, join meeting links, reschedule/cancel bookings, manage profile.
- **Host**: View overview & today's meetings, calendar agenda, customer directory, configure weekly availability & block dates, and control meetings (start/end/extend/reduce/reschedule/cancel/history).
- **Administrator**: View platform statistics, edit products, add/deactivate hosts, assign hosts to products, manage customers, inspect all bookings, and update system settings.

### Overall Architecture
```
Browser (http://localhost:3000)
        │  REST API (JSON over HTTP + Bearer JWT)
        ▼
Next.js Frontend (frontend/)
        │  NEXT_PUBLIC_API_URL=http://localhost:5000/api
        ▼
Express.js Backend (backend/)
   ├── PostgreSQL (localhost:5432)  ── Source of truth for all data
   └── Valkey     (localhost:6379)  ── Cache layer (products & availability)
```
The frontend **never** connects directly to PostgreSQL or Valkey.

---

## B. Technology Explanations

| Technology | Role in This Project |
| :--- | :--- |
| **HTML** | Semantic structure of every page. |
| **Tailwind CSS** | Clean, minimalistic, responsive utility-first styling. |
| **Next.js (App Router)** | React frontend framework handling routing, pages, and dashboards. |
| **JavaScript / JSX** | Programming language used across both frontend and backend (no TypeScript). |
| **Node.js** | JavaScript runtime powering the backend server. |
| **Express.js** | REST API framework with modular routes, controllers, and middleware. |
| **PostgreSQL** | Persistent relational database storing users, products, availability, bookings, logs, notifications, and settings. |
| **Valkey** | In-memory caching server speeding up product and availability queries. |
| **`pg`** | Official PostgreSQL client library executing parameterized plain SQL queries. |

---

## C. Project Folder Structure

```text
BCBUZZ Connect/
├── README.md                  # Complete setup and reference documentation
├── DEVELOPMENT.md             # Phase-by-phase progress log
├── frontend/                  # Next.js App Router frontend (port 3000)
│   ├── app/                   # Public pages & role-based dashboards
│   │   ├── page.jsx           # Landing page
│   │   ├── products/          # Products list & product detail pages
│   │   ├── book/              # Interactive multi-step booking engine
│   │   ├── login/ & register/ # Authentication pages
│   │   ├── mock-meeting/      # Clearly labeled dev mock meeting room
│   │   └── dashboard/         # customer/, host/, admin/ dashboards
│   ├── components/            # Reusable UI components (Navbar, Modal, Button, etc.)
│   ├── hooks/                 # React contexts/hooks (useAuth, useToast)
│   ├── services/              # Centralized REST API service layer
│   ├── styles/                # Tailwind CSS global styles
│   └── public/                # Static assets
└── backend/                   # Node.js + Express REST API (port 5000)
    ├── src/
    │   ├── config/            # env.js, database.js (pg), valkey.js (iovalkey)
    │   ├── database/          # migrations/001_initial_schema.sql, migrate.js, seed.js
    │   ├── middleware/        # auth.js, errorHandler.js, rateLimiter.js, validate.js
    │   ├── utils/             # apiError.js, response.js, time.js (slot generator)
    │   ├── validators/        # Zod request validation schemas
    │   ├── services/          # Business logic, cache, email, notifications, meetingProviders/
    │   ├── controllers/       # HTTP request handlers
    │   ├── routes/            # Express route groups under /api
    │   ├── app.js             # Express app configuration
    │   └── server.js          # Server startup & graceful shutdown
    └── tests/                 # Jest unit & Supertest integration tests
```

---

## D. Prerequisites

Install these locally (no Docker):

- **Node.js** >= 18.x (tested on `v24.13.0`)
- **npm** >= 9.x (tested on `11.6.2`)
- **PostgreSQL** >= 14.x (with `pgcrypto` and `btree_gist` extensions included by default)
- **Valkey** >= 7.x or 8.x
- **Git**

Check installed versions:
```powershell
node -v
npm -v
psql --version
valkey-server --version
git --version
```

> **Note:** On the current development machine where this repo was generated, PostgreSQL and Valkey were **not** pre-installed in standard Windows paths. See **Sections F & G** to install and start them locally.

---

## E. Environment Setup

### Backend (`backend/.env`)
Copy the example file and fill in your local PostgreSQL credentials and a strong `JWT_SECRET`:
```powershell
cd backend
Copy-Item .env.example .env
```

Key variables:
| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `5000` | Express server port |
| `FRONTEND_URL` | `http://localhost:3000` | Allowed CORS origin |
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_NAME` | `bcbuzz_connect` | Database name |
| `DB_USER` | `postgres` | Database username |
| `DB_PASSWORD` | *(empty)* | Your PostgreSQL password |
| `VALKEY_HOST` | `localhost` | Valkey host |
| `VALKEY_PORT` | `6379` | Valkey port |
| `JWT_SECRET` | *(change me)* | Secret key used to sign JWT tokens |
| `DEFAULT_MEETING_PROVIDER` | `mock` | `mock`, `google_meet`, `zoom`, or `teams` |
| `EMAIL_MODE` | `log` | `log` (dev console logging) or `smtp` |

### Frontend (`frontend/.env.local`)
Already created from `frontend/.env.example`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Never commit `.env` or `.env.local` with real secrets to Git.

---

## F. Database Setup (PostgreSQL)

1. Install PostgreSQL from https://www.postgresql.org/download/ and ensure the service is running on `localhost:5432`.
2. Create the database:
   ```sql
   CREATE DATABASE bcbuzz_connect;
   ```
   Or via CLI:
   ```powershell
   psql -U postgres -c "CREATE DATABASE bcbuzz_connect;"
   ```
3. Update `DB_USER`, `DB_PASSWORD`, and `DB_NAME` inside `backend/.env`.
4. Run migrations and seed data:
   ```powershell
   cd backend
   npm run migrate
   npm run seed
   ```
   (Or run both at once with `npm run db:setup`.)
5. Verify database connectivity:
   Open `http://localhost:5000/api/health` after starting the backend and confirm `"database": { "ok": true }`.

### Seeded Demo Accounts (Development Only)
| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@bcbuzzconnect.local` | `Admin@123` |
| Host | `arjun.host@bcbuzzconnect.local` | `Host@123` |
| Host | `clara.host@bcbuzzconnect.local` | `Host@123` |
| Host | `david.host@bcbuzzconnect.local` | `Host@123` |
| Customer | `customer@bcbuzzconnect.local` | `Customer@123` |

---

## G. Valkey Setup

1. Install Valkey locally (on Windows, you can use WSL with `sudo apt install valkey-server`, or a native Valkey build).
2. Start Valkey:
   ```bash
   valkey-server
   ```
3. Verify Valkey is running:
   ```bash
   valkey-cli ping
   # Expected output: PONG
   ```
4. How caching works in BCBUZZ Connect:
   - Product list/details are cached under `bcbuzz:products:*` (TTL 300s).
   - Availability slot queries are cached under `bcbuzz:availability:<hostId>:*` (TTL 120s).
   - **Cache invalidation** runs automatically on booking creation, rescheduling, cancellation, meeting duration changes, availability updates, and admin product/settings changes.
   - **Bookings are NEVER confirmed using cached data alone** — every write runs inside a PostgreSQL transaction.
   - If Valkey is temporarily offline, the backend logs a warning and continues serving live data from PostgreSQL.

---

## H. Installation Commands

Install dependencies separately for each application:

```powershell
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

---

## I. How to Run the Entire Application (4 Separate Terminals)

- **Terminal 1 — PostgreSQL**: Ensure PostgreSQL service is running on `localhost:5432`.
- **Terminal 2 — Valkey**: Run `valkey-server` on `localhost:6379`.
- **Terminal 3 — Backend API**:
  ```powershell
  cd backend
  npm run dev
  ```
  URL: `http://localhost:5000` (API base: `http://localhost:5000/api`)
- **Terminal 4 — Frontend App**:
  ```powershell
  cd frontend
  npm run dev
  ```
  URL: `http://localhost:3000`

---

## J. API Documentation

Base URL: `http://localhost:5000/api`
All responses follow `{ success: boolean, message: string, data: any, meta?: object }`.

| Group | Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- | :--- |
| Health | GET | `/health` | Public | API, PostgreSQL & Valkey status |
| Auth | POST | `/auth/register` | Public | Register a new customer |
| Auth | POST | `/auth/login` | Public | Login & receive JWT token |
| Auth | POST | `/auth/logout` | Public | Clear session cookie |
| Auth | GET | `/auth/me` | Authenticated | Current authenticated user |
| Users | GET/PUT | `/users/profile` | Authenticated | View or update own profile |
| Products | GET | `/products` | Public | List active products with hosts |
| Products | GET | `/products/:identifier` | Public | Get product by slug or UUID |
| Products | POST/PUT | `/products`, `/products/:id` | Admin | Create or update product |
| Hosts | GET | `/hosts` | Public | List hosts (filter by `?product_id=`) |
| Hosts | GET | `/hosts/overview` | Host/Admin | Today's meetings & host stats |
| Hosts | GET | `/hosts/customers` | Host/Admin | Customers who booked with host |
| Availability | GET | `/availability/slots` | Public | Query open slots (`host_id`, `product_id`, `date`) |
| Availability | GET/PUT | `/availability/me` | Host/Admin | View or replace weekly availability |
| Availability | POST/DELETE | `/availability/exceptions` | Host/Admin | Block/unblock specific dates |
| Bookings | GET/POST | `/bookings` | Authenticated | List scoped bookings / create booking |
| Bookings | GET | `/bookings/:id` | Owner/Host/Admin | Booking details + meeting link |
| Bookings | PATCH | `/bookings/:id/reschedule` | Owner/Host/Admin | Reschedule with conflict check |
| Bookings | PATCH | `/bookings/:id/cancel` | Owner/Host/Admin | Cancel booking |
| Meetings | GET | `/meetings/providers` | Public | Check meeting provider configuration |
| Meetings | POST | `/meetings/:bookingId/start` | Host/Admin | Start meeting |
| Meetings | POST | `/meetings/:bookingId/end` | Host/Admin | End & complete meeting |
| Meetings | POST | `/meetings/:bookingId/extend` | Host/Admin | Extend duration (`{ additional_minutes, reason }`) |
| Meetings | POST | `/meetings/:bookingId/reduce` | Host/Admin | Reduce duration (`{ new_duration_minutes, reason }`) |
| Meetings | GET | `/meetings/:bookingId/activity` | Owner/Host/Admin | Audit trail of meeting actions |
| Notifications | GET/PATCH | `/notifications`, `/:id/read` | Authenticated | List / mark notifications read |
| Admin | GET | `/admin/stats` | Admin | Platform metrics & integration status |
| Admin | GET | `/admin/customers` | Admin | List all customers |
| Admin | GET/POST | `/admin/hosts` | Admin | List or create hosts |
| Admin | PUT | `/admin/hosts/:hostId/products` | Admin | Assign products to host |
| Admin | PATCH | `/admin/users/:userId/status` | Admin | Activate / deactivate user |
| Admin | GET | `/admin/bookings` | Admin | List all bookings |
| Admin | GET/PUT | `/admin/settings` | Admin | View or update system settings |

---

## K. Common Issues and Solutions

- **PostgreSQL connection error (`ECONNREFUSED`)**: Start the PostgreSQL service and verify `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `backend/.env`.
- **Valkey connection error**: Ensure `valkey-server` is running on port `6379`. The backend will automatically continue without caching if Valkey is unavailable.
- **Port already in use (`3000` or `5000`)**: Close the process using that port or update `PORT` in `backend/.env`.
- **Frontend API connection failure / CORS error**: Make sure backend is running on `http://localhost:5000`, `FRONTEND_URL=http://localhost:3000` in `backend/.env`, and `NEXT_PUBLIC_API_URL=http://localhost:5000/api` in `frontend/.env.local`.
- **Migration fails on `btree_gist`**: Ensure your PostgreSQL user has permission to create extensions (`CREATE EXTENSION btree_gist;`).
- **401 Authentication errors**: Log in again to refresh your JWT token in `localStorage`.

---

## L. Useful Commands Reference

| Command | Directory | Purpose | Expected Result |
| :--- | :--- | :--- | :--- |
| `npm install` | `backend/` or `frontend/` | Install dependencies | `node_modules/` created |
| `npm run migrate` | `backend/` | Apply SQL migrations | Tables & constraints created |
| `npm run seed` | `backend/` | Insert initial data | 3 products, roles, demo users |
| `npm run db:setup` | `backend/` | Run migrate + seed | Database ready |
| `npm run dev` | `backend/` | Start API with nodemon | Listening on port `5000` |
| `npm run dev` | `frontend/` | Start Next.js dev server | Listening on port `3000` |
| `npm test` | `backend/` | Run Jest test suite | Unit & API tests pass |
| `npm run build` | `frontend/` | Production build check | Optimized build succeeds |

---

## M. Project Limitations

- **Video Integrations**: Google Meet, Zoom, and Microsoft Teams adapters are fully implemented, but without valid OAuth/API credentials in `backend/.env`, bookings automatically use the clearly labeled **development mock meeting provider** (`/mock-meeting/[code]`).
- **Email Notifications**: Uses SMTP via `nodemailer` when `EMAIL_MODE=smtp` and valid SMTP credentials are provided. Otherwise runs in **`log` mode** (prints notifications to the backend console and records `delivery_mode='log'`, `status='logged'` in PostgreSQL without claiming emails were sent).
- **Local Services**: PostgreSQL and Valkey must be installed and started separately on the local machine before end-to-end DB/cache persistence can run.
