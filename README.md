# Bus Reservation and Real-Time Seat Allocation System

An academic engineering MERN-stack web application (**Milestone 1: Core Foundation & Management**).

---

## Scope (Milestone 1)

- Project scaffolding (`backend/` ES Modules + Express 5 + Mongoose + Socket.IO, `frontend/` React 19 + Vite + Tailwind CSS v4)
- Passenger & Administrator authentication with HTTP-only JWT cookies and RBAC
- Real-time Socket.IO connection & live event broadcasting (`buses:updated`, `routes:updated`, `schedules:updated`)
- Full CRUD management for **Buses**, **Routes**, and **Schedules** (Admin write access, Passenger read-only access)
- Responsive UI shell (`Navbar`, `Sidebar`, `Footer`, `ErrorBoundary`) with client-side Zod validation
- Idempotent admin seed script

> **Out of Scope in Milestone 1:** Booking checkout, temporary seat locking, ticket generation, cancellations, notifications feed, analytics reports, payment gateways, and live GPS hardware tracking.

---

## Tech Stack

- **Backend (`backend/`):** Node.js (ESM), Express v5, Mongoose, Socket.IO, dotenv, cors, helmet, cookie-parser, jsonwebtoken, bcrypt, multer, cloudinary, zod, sanitize-html, winston, express-rate-limit, `@google/genai`, nodemon
- **Frontend (`frontend/`):** React v19, React Router v7, Vite, Axios, Socket.IO Client, React Hook Form, Zod, `@hookform/resolvers`, Lucide React, Tailwind CSS v4, `@tailwindcss/vite`, `tw-animate-css`, `@base-ui/react`, `class-variance-authority`, `cn`, `@fontsource-variable/geist`

---

## Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and configure:

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Express/Socket.IO port | `5000` |
| `NODE_ENV` | `development` or `production` | `development` |
| `MONGO_URI` | MongoDB local or Atlas URI | `mongodb://127.0.0.1:27017/bus_reservation_db` |
| `JWT_SECRET` | Secret key for signing JWT cookies | `replace_with_a_strong_random_secret` |
| `CLIENT_URL` | Frontend origin for CORS & Socket.IO | `http://localhost:5173` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name (optional unless uploading images) | `your_cloud_name` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | `your_api_key` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | `your_api_secret` |
| `GEMINI_API_KEY` | Gemini API key for AI Assistant | `your_gemini_api_key` |
| `GEMINI_MODEL` | Gemini model name | `gemini-3.5-flash-lite` |
| `ADMIN_NAME` | Seeded admin display name | `System Admin` |
| `ADMIN_EMAIL` | Seeded admin login email | `admin@busreserve.local` |
| `ADMIN_PASSWORD` | Required unique admin password (at least 12 characters) | Set a private value |
| `ADMIN_PHONE` | Seeded admin phone number | `9999999999` |

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env` and configure:

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend REST API base URL | `http://localhost:5000` |
| `VITE_SOCKET_URL` | Backend Socket.IO server URL | `http://localhost:5000` |

---

## Local Setup & Seed Script

1. **Install dependencies:**
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. **Create `.env` files** from `.env.example` in both `backend/` and `frontend/`.
3. **Seed the initial admin user** (idempotent — safe to re-run):
   ```bash
   cd backend && npm run seed
   ```
4. **Run development servers:**
   ```bash
   # Terminal 1 (Backend)
   cd backend && npm run dev

   # Terminal 2 (Frontend)
   cd frontend && npm run dev
   ```

The seed command requires `ADMIN_PASSWORD` to be configured. An optional demo passenger is created only when `PASSENGER_PASSWORD` is explicitly set; both seeded passwords must be at least 12 characters. Do not use a real account password as a demo credential.

---

## Roles & RBAC Rules

- **`passenger`** (assigned automatically on public `POST /api/auth/register`):
  - Can register, sign in, view/update own profile, and read Buses, Routes, and Schedules.
  - Cannot create, update, or delete Buses, Routes, or Schedules (`403 Forbidden`).
- **`admin`** (created via `backend/utils/seedAdmin.js`):
  - Full read/write access to Buses, Routes, and Schedules plus profile management.

---

## Backend API Routes

- `GET /api/health` — Health check (`200 { status: "ok" }`)
- **Auth (`/api/auth`):**
  - `POST /register` — Public passenger registration
  - `POST /login` — Email/password login setting `httpOnly` cookie `token`
  - `POST /logout` — Clears `token` cookie
  - `GET /profile` — Authenticated user profile
  - `PUT /profile` — Update `name`, `phone`, and optional photo (`file`)
- **Buses (`/api/buses`):**
  - `GET /`, `GET /:id` — Authenticated (`admin`, `passenger`)
  - `POST /`, `PUT /:id`, `DELETE /:id` — Authenticated (`admin` only, optional `file` image upload)
- **Routes (`/api/routes`):**
  - `GET /`, `GET /:id` — Authenticated (`admin`, `passenger`)
  - `POST /`, `PUT /:id`, `DELETE /:id` — Authenticated (`admin` only)
- **Schedules (`/api/schedules`):**
  - `GET /`, `GET /:id` — Authenticated (`admin`, `passenger`), populates `bus` and `route`
  - `POST /`, `PUT /:id`, `DELETE /:id` — Authenticated (`admin` only), enforces active Bus, active Route, and `arrivalTime > departureTime`
- **AI Assistant (`/api/ai`):**
  - `POST /ask` — Authenticated (`admin`, `passenger`), rate-limited (`5/min`), powered by `@google/genai`

---

## Frontend Routes

- `/login` — Sign in form (default entry when signed out)
- `/register` — Passenger registration form
- `/` — Real-time Socket.IO connection dashboard (authenticated)
- `/profile` — Account details & profile update
- `/buses` — Bus fleet table & Admin CRUD form
- `/routes` — Transit routes table & Admin CRUD form
- `/schedules` — Trip schedules table & Admin CRUD form
- `/ai-chat` — Gemini AI Assistant chat page
- `/about` — Project overview
- `/settings` — Endpoint & session status
- `/help` — Usage guide
- `/crash` — ErrorBoundary fallback verification route
- `*` — 404 Not Found page
