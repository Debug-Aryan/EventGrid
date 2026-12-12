# 🎟️ Event Ticket Booking System

<p align="center">
  <strong>EventGrid</strong> — A full-stack, transaction-safe Event Ticket Booking &amp; Management platform built with Test-Driven Development (TDD), layered backend architecture, idempotent checkout, and role-based access control.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-%3E%3D20.0.0-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express.js-4.21.2-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" />
  <img src="https://img.shields.io/badge/React-19.0.0-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-7.3.8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.0.0-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/MongoDB-Replica_Set-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Mongoose-8.9.5-880000?style=for-the-badge&logo=mongoose&logoColor=white" alt="Mongoose" />
  <img src="https://img.shields.io/badge/JWT-9.0.3-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT" />
  <img src="https://img.shields.io/badge/Jest-29.7.0-C21325?style=for-the-badge&logo=jest&logoColor=white" alt="Jest" />
  <img src="https://img.shields.io/badge/Supertest-7.0.0-4B5563?style=for-the-badge" alt="Supertest" />
  <img src="https://img.shields.io/badge/Vitest-3.0.5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Vercel-SPA_Config-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>

---

## 📋 Table of Contents

- [Quick Links & Live Demo](#-quick-links--live-demo)
- [Project Description & Core Features](#-project-description--core-features)
- [System Architecture](#-system-architecture)
- [Technology Stack & Architecture](#-technology-stack--architecture)
- [Screenshots of the System](#-screenshots-of-the-system)
- [Test-Driven Development (TDD) & Test Suite Report](#-test-driven-development-tdd--test-suite-report)
- [Local Setup & Installation Guide](#-local-setup--installation-guide)
- [API Endpoints Reference](#-api-endpoints-reference)
- [My AI Usage](#-my-ai-usage)
- [Project Context](#-project-context)

---

## 🔗 Quick Links & Live Demo

| Resource | Link |
|---|---|
| **GitHub Repository** | [https://github.com/Debug-Aryan/EventGrid](https://github.com/Debug-Aryan/EventGrid) |
| **Live Frontend URL** | [https://eventgrid-ticket.vercel.app/](https://eventgrid-ticket.vercel.app/) |
| **Live Backend API URL** | [https://api-eventgrid.onrender.com](https://api-eventgrid.onrender.com) *(Health Ready: [`/api/health/ready`](https://api-eventgrid.onrender.com/api/health/ready))* |

> **Note:** The frontend is deployed on **Vercel** (`frontend/vercel.json` handles SPA fallback rewrites) and the backend API is hosted on **Render** (configured with `trust proxy`, `CORS_ORIGIN`, and `/api/health/ready` readiness checks).

### Demo Credentials

The backend includes idempotent seed scripts (`npm run seed` in `backend/`) that populate 5 user accounts, 12 events across 4 categories, sample bookings with idempotency records, and 1 environment-configured administrator account.

| Role | Email | Password | Permissions |
|---|---|---|---|
| **USER** (Aarav Sharma) | `aarav@gmail.com` | `UserPass@123` | Browse/search events, book tickets, view booking history, cancel eligible bookings |
| **USER** (Priya Nair) | `priya@gmail.com` | `UserPass@123` | Browse/search events, book tickets, view booking history, cancel eligible bookings |
| **USER** (Rohan Verma) | `rohan@gmail.com` | `UserPass@123` | Browse/search events, book tickets, view booking history, cancel eligible bookings |
| **USER** (Ananya Iyer) | `ananya@gmail.com` | `UserPass@123` | Browse/search events, book tickets, view booking history, cancel eligible bookings |
| **USER** (Vikram Joshi) | `vikram@gmail.com` | `UserPass@123` | Browse/search events, book tickets, view booking history, cancel eligible bookings |
| **ADMIN** | `aman@gmail.com` | `password123` | Full admin console, create/update/cancel/delete events, add seats, audit event bookings |

> **Security Note:** Never commit `backend/.env` or expose production JWT secrets. For custom deployments, the Admin account is seeded automatically at startup from `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` and cannot be registered through any public endpoint.

---

## 🎯 Project Description & Core Features

**EventGrid** solves the reliability and concurrency challenges common in online ticket reservation platforms: overselling seats under simultaneous checkouts, duplicate charges on network retries, stale pricing after ticket-price updates, and inconsistent inventory during mid-flight cancellations or capacity edits.

- **Intended Users:**
  - **Guests & Registered Users (`USER`)** looking to discover upcoming concerts, conferences, sports fixtures, and theatre productions, reserve tickets atomically, and manage upcoming bookings.
  - **Event Administrators (`ADMIN`)** managing event inventory, schedule/price updates, seat additions, event cancellations with automated booking refunds, and read-only booking audits.
- **Booking & Admin Workflow:** Users browse published upcoming/live events, inspect schedule and live seat availability on the event details page, and confirm bookings using a client-generated UUID v4 `Idempotency-Key`. Administrators manage the full event lifecycle from a dedicated Admin Console, with strict server-side invariants protecting confirmed ticket counts and historical booking records.
- **Scope Limitations (Verified Implementation):** Payment processing and refunds are **simulated** (bookings record immutable `unitPrice`/`totalPrice` snapshots and transition `refundStatus` to `REFUNDED` on cancellation without an external payment gateway), and downloadable QR/PDF tickets are not implemented.

### User Capabilities

- **Registration & Login:** Account creation (`USER` role enforced server-side) and JWT sign-in via a split-screen authentication UI, with email normalization and minimum 8-character password validation.
- **Event Discovery & Multi-Criteria Search:** Public browsing of `PUBLISHED` non-completed events (`endTime > now`) with filtering by category (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`), case-insensitive partial name/venue search, date range, and ticket price range using `AND` semantics.
- **Event Details & Lifecycle Awareness:** Detailed schedule, venue, pricing, live seat counter, and derived lifecycle badges (`OPEN`, `SOLD_OUT`, `ONGOING`, `COMPLETED`, `CANCELLED`). Direct lookups by ID also allow viewing completed or cancelled events.
- **Idempotent Ticket Booking:** Quantity selector with real-time total calculation, client-generated `crypto.randomUUID()` `Idempotency-Key` header, atomic seat reservation, and automatic conflict refresh on inventory changes.
- **Booking History & Self-Service Cancellation:** Dedicated **My Bookings** view ordered newest first with status tabs (`All`, `Confirmed`, `Cancelled`, `Upcoming`, `Past`), preserved historical price snapshots (`unitPrice`, `totalPrice`), and atomic cancellation strictly before `event.startTime` with instant seat restoration and simulated `REFUNDED` status.

### Admin Capabilities

- **Environment-Seeded Admin Access:** Automatically seeds the initial `ADMIN` account on startup (idempotently via `seedAdmin`) with no public admin signup path.
- **Admin Events Dashboard:** Summary KPIs (Active Events, Total Capacity, Booked Seats, Remaining Seats) and a management table spanning all lifecycle states (including completed and cancelled events) with search, category, and status filters.
- **Event Creation:** Form-validated creation with unique uppercase `eventCode`, future `startTime`, `endTime > startTime`, non-negative `ticketPrice`, and integer `totalSeats` (`availableSeats` initialized equal to `totalSeats`, status set to `PUBLISHED`; there is no separate draft/unpublish toggle).
- **Partial Event Updates:** Differential `PUT` updates transmitting only modified fields; enforces that `totalSeats` cannot be reduced below confirmed booked tickets and blocks edits on cancelled or completed events.
- **Atomic Seat Expansion:** Dedicated `POST /api/events/:id/add-seats` action to atomically increment `totalSeats` and `availableSeats`, capable of reopening sold-out active events.
- **Transactional Event Cancellation:** Cancels an active event (`now < endTime`) with a mandatory `cancellationReason` and atomically transitions all `CONFIRMED` bookings to `CANCELLED` with `refundStatus: 'REFUNDED'`.
- **Protected Event Deletion:** Permanently deletes an event inside a transaction **only when it has zero lifetime bookings** (`CONFIRMED` or `CANCELLED`), preserving historical audit integrity.
- **Event Bookings Audit Ledger:** Read-only audit view listing all `CONFIRMED` and `CANCELLED` bookings for an event with attendee summary (`name`, `email`), ticket counts, historical price snapshots, timestamps, refund status, and net confirmed revenue.

### Engineering & Security Capabilities

- **Database-Verified Authentication:** Every authenticated request verifies the JWT signature and queries MongoDB (`userRepository.findById`) to ensure the account still exists and `isActive === true`, attaching the live database role rather than trusting stale JWT claims.
- **Role-Based Access Control (RBAC):** Explicit `authorize(ROLES.USER)` and `authorize(ROLES.ADMIN)` middleware boundaries preventing privilege escalation or cross-role route execution (e.g., admins cannot invoke user booking endpoints).
- **Atomic Seat & Transaction Integrity:** Multi-document MongoDB transactions (`runInTransaction` using `session.withTransaction`) wrap ticket booking, user cancellation, admin event cancellation, and event deletion. Conditional `findOneAndUpdate` filters (`adminStatus: 'PUBLISHED'`, `startTime: { $gt: now }`, `availableSeats: { $gte: tickets }`) prevent overselling under concurrent requests.
- **Three-Way Concurrency Protection:** Capacity reductions in `updateEvent` compute booked seats from the event snapshot and apply an optimistic concurrency filter (`totalSeats` and `availableSeats` equality guard), preventing ABA lost-update races against concurrent bookings and cancellations.
- **Checkout Idempotency:** `IdempotencyRecord` enforces a unique `(userId, key)` compound index and SHA-256 `requestHash` check—replaying the original `201` response on identical retries while rejecting payload mismatches with `409 Conflict`.
- **Input Validation & Protected Field Isolation:** `express-validator` chains enforce strict types, ISO 8601 dates, MongoDB ObjectId formats, and reject client-supplied protected fields (`role`, `adminStatus`, `availableSeats`, `unitPrice`, `totalPrice`, `status`, `userId`, etc.).
- **Security Hardening & Centralized Errors:** Uses `helmet` security headers, configured `cors`, configurable `express-rate-limit` on `/api/auth` (`10` req / 15 min) and write routes on `/api/events` & `/api/bookings` (`60` req / 15 min), `bcryptjs` password hashing (`10` rounds), fail-fast production env checks (`MONGODB_URI`, `JWT_SECRET`), and centralized `errorHandler` normalizing MongoDB duplicate keys (`11000`), `CastError`, and `ValidationError` without leaking internals.

---

## 🏗️ System Architecture

EventGrid is structured as two independent applications (`frontend/` and `backend/`) communicating over a RESTful JSON API.

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (React 19 + Vite + Tailwind CSS v4)"]
        Pages["Pages & Layouts<br/>(Public / Auth / User / Admin)"]
        Components["UI Components & Hooks<br/>(EventCard, BookingPanel, EventForm)"]
        Context["AuthContext & ToastContext"]
        Services["Frontend Services<br/>(auth / event / booking / admin)"]
        Axios["Axios Client<br/>(Bearer Token & 401 Interceptor)"]
        Pages --> Components --> Context --> Services --> Axios
    end

    subgraph Server["Backend REST API (Node.js + Express.js)"]
        Security["Security & Rate Limiting<br/>(Helmet, CORS, express-rate-limit)"]
        Routes["Express Routes<br/>(/auth, /events, /bookings, /admin, /health)"]
        AuthZ["Auth & Validation Middleware<br/>(authenticate, authorize, express-validator)"]
        Controllers["Controllers<br/>(HTTP Request/Response Mapping)"]
        ServicesBE["Services<br/>(Business Rules, Transactions, Idempotency)"]
        Repos["Repositories<br/>(Atomic Queries & Projections)"]
        Models["Mongoose Models<br/>(User, Event, Booking, IdempotencyRecord)"]
        Errors["Centralized Error Handler<br/>(AppError, 11000/CastError Normalizer)"]

        Security --> Routes --> AuthZ --> Controllers --> ServicesBE --> Repos --> Models
        Controllers -.-> Errors
        AuthZ -.-> Errors
    end

    DB[("MongoDB<br/>(Replica Set for Transactions)")]

    Axios <-->|"HTTPS / JSON + JWT + Idempotency-Key"| Security
    Models <-->|"Mongoose ODM + Sessions"| DB
```

### Layer Responsibilities

- **Frontend Layers (`frontend/src/`):**
  - `routes/` & `layouts/`: Role-aware route guards (`GuestOnlyRoute`, `ProtectedRoute`) and layout shells (`PublicLayout`, `AuthLayout`, `AdminLayout`).
  - `pages/` & `components/`: Route views and reusable UI primitives (`EventCard`, `BookingPanel`, `BookingCard`, `EventForm`, `CustomSelect`, admin modals).
  - `context/` & `hooks/`: `AuthContext` persists `{ token, user }` in `localStorage` and synchronizes the Axios in-memory token; `ToastContext` manages animated status notifications.
  - `services/` & `api/`: Domain service wrappers calling `axiosClient`, which injects `Authorization: Bearer <token>` and handles global `401` session expiry redirects.
- **Backend Layers (`backend/src/`):**
  - `routes/` & `validators/`: Declares endpoints, applies `authenticate` / `authorize` RBAC guards, and validates params, queries, headers, and payloads via `express-validator` + `validateRequest`.
  - `controllers/`: Extracts validated inputs, delegates to services, and formats standard `{ success, message, data }` envelopes via `apiResponse.js`.
  - `services/`: Owns domain invariants, schedule/capacity validation, SHA-256 idempotency verification, and MongoDB transaction orchestration (`runInTransaction`).
  - `repositories/`: Encapsulates Mongoose queries, `.lean()` public projections, atomic `$inc` / `$set` updates, and aggregations.
  - `models/`: Enforces schema constraints, pre-validate invariants (`endTime > startTime`, `totalPrice === ticketCount * unitPrice`), and database indexes.

---

## 🛠️ Technology Stack & Architecture

### Frontend

| Category | Technology | Version | Purpose |
|---|---|---|---|
| **Framework** | React | `^19.0.0` | Component-based SPA UI |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | `7.3.8` (`^4.3.4` plugin) | Fast HMR dev server & production bundling |
| **Styling** | Tailwind CSS (`@tailwindcss/vite`) | `^4.0.0` | Utility-first styling & custom theme tokens |
| **Routing** | React Router (`react-router-dom`) | `^7.1.5` | Declarative routing & role-protected route guards |
| **State Management** | React Context API | Built-in | `AuthContext` (session/RBAC) & `ToastContext` |
| **HTTP Client** | Axios | `^1.7.9` | Centralized API client with auth & 401 interceptors |
| **Deployment Config** | Vercel (`vercel.json`) | — | SPA fallback rewrite rules |

### Backend

| Category | Technology | Version | Purpose |
|---|---|---|---|
| **Runtime** | Node.js (Native ESM) | `>=20.0.0` | JavaScript runtime with ES modules (`"type": "module"`) |
| **Framework** | Express.js | `^4.21.2` | REST API routing & middleware pipeline |
| **Database** | MongoDB | Replica Set | Document store supporting ACID transactions |
| **ODM** | Mongoose | `^8.9.5` | Schema validation, indexes, lean queries, sessions |
| **Authentication** | `jsonwebtoken` & `bcryptjs` | `^9.0.3` / `^3.0.3` | Stateless JWT tokens (`1h` default) & password hashing |
| **Validation** | `express-validator` | `^7.3.2` | Request payload, query, param, and header validation |
| **Security** | `helmet`, `cors`, `express-rate-limit` | `^9.0.0` / `^2.8.5` / `^8.7.6` | Security headers, origin control, auth/write throttling |
| **Environment** | `dotenv` | `^16.4.7` | Environment variable loading |

### Testing & Development Tools

| Category | Tool | Version | Scope |
|---|---|---|---|
| **Backend Test Runner** | Jest (ESM) | `^29.7.0` | 21 integration & security test suites |
| **API Assertions** | Supertest | `^7.0.0` | In-process HTTP assertions against Express app |
| **In-Memory MongoDB** | `mongodb-memory-server` | `^12.0.0` | Ephemeral `MongoMemoryReplSet` for ACID tests |
| **Frontend Test Runner** | Vitest + `jsdom` | `^3.0.5` / `^26.0.0` | Frontend component & UI unit tests |
| **DOM Testing** | React Testing Library (`@testing-library/react`, `jest-dom`, `user-event`) | `^16.2.0` / `^6.6.3` / `^14.6.0` | Accessible DOM queries & interaction assertions |
| **Linting & Formatting** | ESLint (`backend`), Oxlint (`frontend`), Prettier | `^10.16.0` / `^1.97.0` / `^3.4.2` | Static analysis & consistent code formatting |

---

## 📸 Screenshots of the System

### A. Explore & Authentication

<table>
  <tr>
    <td colspan="2" align="center">
      <img src="./screenshots/explore_page.png" alt="EventGrid Explore Upcoming Events Page" width="100%" />
      <br />
      <sub><strong>1. Explore Events (<code>/</code>):</strong> Public catalog displaying upcoming published events, category filter pills, live seat progress bars, and ticket pricing.</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="./screenshots/login_register_page.png" alt="EventGrid Split-Screen Authentication and Registration Page" width="80%" />
      <br />
      <sub><strong>2. Login &amp; Registration (<code>/login</code>, <code>/register</code>):</strong> Split-screen authentication view with real-time field validation and password-length feedback.</sub>
    </td>
  </tr>
</table>

### B. Event Experience

<p align="center">
  <img src="./screenshots/event_page.png" alt="EventGrid Event Details and Ticket Checkout Sidebar" width="100%" />
  <br />
  <sub><strong>3. Event Details &amp; Checkout Sidebar (<code>/events/:id</code>):</strong> Displays event description, start/end schedule, venue, live remaining seats, and an interactive ticket booking panel backed by UUID idempotency keys.</sub>
</p>

### C. User Booking

<p align="center">
  <img src="./screenshots/user_booking_page.png" alt="EventGrid My Bookings History and Cancellation Page" width="100%" />
  <br />
  <sub><strong>4. User Booking History (<code>/my-bookings</code>):</strong> Authenticated user booking ledger with status filter tabs (All, Confirmed, Cancelled, Upcoming, Past), immutable price snapshots, and pre-start cancellation controls.</sub>
</p>

### D. Admin Experience

<table>
  <tr>
    <td colspan="2" align="center">
      <img src="./screenshots/admin_console_page.png" alt="EventGrid Admin Console Events Management Dashboard" width="100%" />
      <br />
      <sub><strong>5. Admin Console (<code>/admin/events</code>):</strong> Administrative overview with live KPI cards (Active Events, Total Capacity, Booked Seats, Remaining Seats), search/category/status filters, and quick actions.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./screenshots/manage_event_page.png" alt="EventGrid Admin Manage Event Page" width="100%" />
      <br />
      <sub><strong>6. Manage Event (<code>/admin/events/:id</code>):</strong> Partial-update editor, atomic seat expansion card, and guarded Cancel / Delete danger-zone actions.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./screenshots/event_booking_audit_page.png" alt="EventGrid Admin Event Bookings Audit Ledger" width="100%" />
      <br />
      <sub><strong>7. Event Bookings Audit (<code>/admin/events/:id/bookings</code>):</strong> Read-only audit ledger showing confirmed/cancelled bookings, refund badges, and confirmed net revenue.</sub>
    </td>
  </tr>
</table>

---

## 🧪 Test-Driven Development (TDD) & Test Suite Report

The backend was built using a disciplined **Red → Green → Refactor** TDD workflow, observable directly in the repository's commit progression (`test(...)` → `feat(...)` → `refactor(...)` across authentication, events, bookings, concurrency, error normalization, and security hardening):

1. **Red Phase:** Write failing Supertest + Jest integration tests against an ephemeral `MongoMemoryReplSet` specifying RBAC boundaries, validation rules, error envelopes, and concurrency invariants before implementing the feature.
2. **Green Phase:** Implement the minimal route, validator, controller, service, and repository code required for all suite assertions to pass.
3. **Refactor Phase:** Extract pure domain helpers (such as snapshot-based capacity calculations, query filter builders, and error normalizers) while keeping controllers thin and re-verifying the full suite.

### 📊 Automated Test Suite Output

Representative Jest + Supertest output from executing the backend test suite (`npm test` in `backend/`) against `MongoMemoryReplSet` (showing selected passing scenarios per suite across all 21 suites and 290 tests):

```text
PASS src/tests/auth/admin.seed.test.js (17.433 s)
  ✓ 1. Creates an active ADMIN user from environment variables with bcrypt-hashed password (559 ms)
  ✓ 3. Running seed multiple times does not create duplicate admin accounts or overwrite existing data (203 ms)
  ✓ 8. Admin creation is not exposed through any public API endpoint (17 ms)

PASS src/tests/auth/auth.middleware.test.js (13.035 s)
  ✓ 1. Authenticates an existing active USER with a valid Bearer token and attaches current user to req.user (952 ms)
  ✓ 3. Returns HTTP 401 when Authorization header is missing (16 ms)
  ✓ 7. Returns HTTP 401 when token is signed with an incorrect secret (272 ms)
  ✓ 13. Attaches current database role when user role changes after token issuance (243 ms)

PASS src/tests/auth/authorize.middleware.test.js (12.54 s)
  ✓ 1. Allows an authenticated USER to access a USER-only route (466 ms)
  ✓ 5. Returns HTTP 403 when an authenticated USER accesses an ADMIN-only route (249 ms)
  ✓ 7. Returns HTTP 403 when a previously ADMIN user is demoted to USER in MongoDB (291 ms)

PASS src/tests/auth/login.test.js (13.544 s)
  ✓ 1. Valid registered user credentials return HTTP 200 with { success, message, data } (723 ms)
  ✓ 4. Incorrect password returns HTTP 401 (213 ms)
  ✓ 12. Authentication errors do not reveal whether email exists or password was incorrect (216 ms)

PASS src/tests/auth/register.test.js (13.194 s)
  ✓ 1. Valid registration returns HTTP 201 (570 ms)
  ✓ 14. Client-supplied ADMIN role is never accepted (19 ms)
  ✓ 15. Duplicate email returns HTTP 409 (119 ms)

PASS src/tests/events/createEvent.test.js (20.098 s)
  ✓ 3. Allows authenticated ADMIN to create an event and returns HTTP 201 (383 ms)
  ✓ 11. Rejects invalid ticketPrice (< 0) and invalid totalSeats (< 1 or non-integer) with HTTP 400 (248 ms)
  ✓ 15. Enforces unique eventCode case-insensitively and returns HTTP 409 (241 ms)

PASS src/tests/events/listEvents.test.js (16.932 s)
  ✓ 1. Allows a guest to retrieve events without an Authorization header (1057 ms)
  ✓ 5. Includes upcoming published events (31 ms)
  ✓ 7. Excludes completed events from the default listing (20 ms)
  ✓ 8. Excludes admin-cancelled events from the default listing (24 ms)

PASS src/tests/events/getEventDetails.test.js (12.275 s)
  ✓ 1. Allows a guest to retrieve an existing event without an Authorization header (121 ms)
  ✓ 9. Returns HTTP 404 when a valid ObjectId does not correspond to any event (13 ms)
  ✓ 10. Returns HTTP 400 when event ID format is invalid (13 ms)

PASS src/tests/events/searchEvents.test.js (12.434 s)
  ✓ 4. Returns events matching name case-insensitively with partial match (35 ms)
  ✓ 8. Filters events by valid category and excludes other categories (22 ms)
  ✓ 18. Combines all five criteria using AND semantics (20 ms)

PASS src/tests/events/updateEvent.test.js (21.811 s)
  ✓ 14. Updating ticketPrice preserves existing booking price snapshots in MongoDB (231 ms)
  ✓ 15. Rejects reducing totalSeats below the count of confirmed booked tickets (217 ms)
  ✓ 19. Rejects updating an already cancelled event (225 ms)

PASS src/tests/events/addSeats.test.js (20.058 s)
  ✓ 4. Increases totalSeats and availableSeats in MongoDB and returns { success, message, data } public event fields (306 ms)
  ✓ 12. Adding seats to a sold-out event reopens availability and preserves confirmed bookings (235 ms)
  ✓ 15. Handles concurrent seat additions atomically without lost updates (252 ms)

PASS src/tests/events/cancelEvent.test.js (22.271 s)
  ✓ 6. Transitions all CONFIRMED bookings to CANCELLED with refundStatus REFUNDED while preserving ticket history (284 ms)
  ✓ 15. Rolls back event cancellation and booking updates atomically when a transaction step fails (291 ms)
  ✓ 16. Handles concurrent cancellation requests safely so only one succeeds and bookings stay consistent (375 ms)

PASS src/tests/events/deleteEvent.test.js (21.515 s)
  ✓ 4. Permanently removes event with zero bookings, returns { success, message, data }, and subsequent lookup returns 404 (278 ms)
  ✓ 6. Rejects deleting an event that has at least one CONFIRMED booking and preserves event and booking records (259 ms)
  ✓ 13. Concurrent booking transaction and deletion never leave a booking referencing a deleted event (295 ms)

PASS src/tests/events/adminListEvents.test.js (10.836 s)
  ✓ rejects unauthenticated and non-admin requests (617 ms)
  ✓ returns active, past/completed, and cancelled events for ADMIN (297 ms)

PASS src/tests/events/eventCapacityConcurrency.test.js (22.199 s)
  ✓ 1. Rejects capacity reduction below confirmed bookings across interleaved cancel + rebook + update (1427 ms)
  ✓ 3. Preserves inventory invariants under concurrent bookings and capacity/price updates (1871 ms)
  ✓ 5. Maintains exact inventory balance across concurrent booking and booking cancellation (771 ms)

PASS src/tests/bookings/bookTickets.test.js (24.55 s)
  ✓ 13. Replays original booking result for same Idempotency-Key and payload without duplicating booking or deducting seats twice (268 ms)
  ✓ 14. Rejects reusing an existing Idempotency-Key with a different payload (345 ms)
  ✓ 18. Concurrent booking attempts never oversell availableSeats or make inventory negative (756 ms)

PASS src/tests/bookings/getMyBookings.test.js (14.064 s)
  ✓ 6. Returns CONFIRMED and CANCELLED bookings with refund details and populated event summary (445 ms)
  ✓ 8. Preserves historical booking price snapshots even after event ticketPrice increases (329 ms)
  ✓ 9. Returns only bookings owned by the authenticated user and isolates other users records (600 ms)

PASS src/tests/bookings/cancelBooking.test.js (21.27 s)
  ✓ 4. Rejects authenticated USER attempting to cancel another user booking with HTTP 403 (473 ms)
  ✓ 6. Rejects cancellation at exact event startTime and after event startTime using controlled server time (294 ms)
  ✓ 8. Marks booking CANCELLED with server UTC cancelledAt and REFUNDED, restores exact ticketCount, and preserves totalSeats and price snapshots (259 ms)
  ✓ 11. Handles concurrent cancellation attempts safely so inventory is restored only once (270 ms)

PASS src/tests/bookings/adminEventBookings.test.js (21.762 s)
  ✓ 7. Returns CONFIRMED and CANCELLED bookings with ticketCount, timestamps, refundStatus, and user summary (756 ms)
  ✓ 8. Preserves historical booking unitPrice and totalPrice snapshots even after event ticketPrice changes (499 ms)
  ✓ 12. Excludes passwordHash, internal fields, and unnecessary sensitive user fields (453 ms)

PASS src/tests/errors/apiErrorConsistency.test.js (16.042 s)
  ✓ 1. Returns HTTP 404 with standard { success: false, message } envelope and no internal details (171 ms)
  ✓ 2. Returns HTTP 409 email-conflict response for duplicate normalized email on registration (255 ms)
  ✓ 10. Converts unhandled Mongoose ObjectId CastErrors in errorHandler to HTTP 400 instead of HTTP 500 (99 ms)

PASS src/tests/security/securityHardening.test.js (15.964 s)
  ✓ 1. Includes standard Helmet security headers and hides X-Powered-By on API responses (200 ms)
  ✓ 3. Enforces configurable rate limit on POST /api/auth/login returning HTTP 429 in API error format (418 ms)
  ✓ 10. Rejects production startup without listening when MONGODB_URI is missing (134 ms)
  ✓ 14. GET /api/health/ready distinguishes healthy database (200) from unavailable database (503) (30 ms)

Test Suites: 21 passed, 21 total
Tests:       290 passed, 290 total
Snapshots:   0 total
Time:        36.974 s
Ran all test suites.
```

### Detailed Test Report

[View Complete Test Report (All 290 Backend Test Cases)](./TEST.md)

---

## 💻 Local Setup & Installation Guide

### Prerequisites

- **Node.js** `>= 20.0.0` and **npm**
- **MongoDB** configured as a **Replica Set** (e.g., MongoDB Atlas or a local `mongod --replSet rs0`), required because booking creation, booking cancellation, event cancellation, and event deletion execute inside MongoDB ACID transactions (`session.withTransaction`).

### 1. Clone the Repository

```bash
git clone https://github.com/Debug-Aryan/EventGrid.git
cd EventGrid
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example` and replace placeholder values safely:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/eventgrid?replicaSet=rs0
JWT_SECRET=replace_with_a_strong_secret_key
JWT_EXPIRES_IN=1h
RATE_LIMIT_WINDOW_MS=900000
AUTH_RATE_LIMIT_MAX=10
WRITE_RATE_LIMIT_MAX=60
CORS_ORIGIN=http://localhost:5173
ADMIN_NAME=Admin User
ADMIN_EMAIL=admin@eventgrid.local
ADMIN_PASSWORD=replace_with_admin_password
```

> **Note:** `ADMIN_PASSWORD` must be at least 8 characters long for `seedAdmin` to create the initial admin account. In `NODE_ENV=production`, startup fails fast if `MONGODB_URI` or `JWT_SECRET` is missing.

### 3. Seed Sample Data (Optional)

Run the full dependency-ordered seed pipeline (Admin → 12 Events → 5 Users → Bookings + Idempotency records):

```bash
npm run seed
```

Additional verified database scripts in `backend/package.json`:

- `npm run seed:users` — Seed the 5 demo user accounts
- `npm run seed:events` — Seed 12 sample events across all 4 categories (requires seeded admin)
- `npm run seed:bookings` — Seed sample bookings and idempotency records
- `npm run seed:verify` — Verify seeded collections and seat/booking invariants
- `npm run seed:clear` — Clear all documents from `idempotency_records`, `bookings`, `events`, and `users`

### 4. Run the Backend Server

```bash
# Development (with Nodemon)
npm run dev

# Production
npm start
```

The API listens on `http://localhost:5000` by default.

### 5. Frontend Setup & Run

Open a new terminal from the repository root:

```bash
cd frontend
npm install
```

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the Vite development server:

```bash
npm run dev
```

The frontend runs on `http://localhost:5173` by default. To create or preview a production build:

```bash
npm run build
npm run preview
```

### 6. Running Automated Tests & Linters

```bash
# Backend Jest + Supertest suite (uses mongodb-memory-server Replica Set)
cd backend
npm test
npm run lint

# Frontend Vitest suite & Oxlint
cd ../frontend
npm test
npm run lint
```

---

## 📡 API Endpoints Reference

All backend routes are mounted under `/api` and return a standardized JSON envelope (`{ success, message, data }` or `{ success: false, message, errors? }`).

### Health & Readiness

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Application liveness probe (`200 OK`) |
| `GET` | `/api/health/ready` | Public | Database readiness probe (`200` when MongoDB connected, `503` otherwise) |

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public (Rate-limited) | Register a new `USER` account with bcrypt-hashed password |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticate credentials and issue a signed JWT (`1h` default) |

### Events

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/events` | Public | List all `PUBLISHED`, non-completed (`endTime > now`) events |
| `GET` | `/api/events/search` | Public | Search public events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Public | Retrieve full public details for a single event by MongoDB ID |
| `POST` | `/api/events` | Authenticated (`ADMIN`) | Create a new `PUBLISHED` event with unique `eventCode` |
| `PUT` | `/api/events/:id` | Authenticated (`ADMIN`) | Partially update an active event with capacity & schedule invariant guards |
| `POST` | `/api/events/:id/add-seats` | Authenticated (`ADMIN`) | Atomically increment `totalSeats` and `availableSeats` |
| `POST` | `/api/events/:id/cancel` | Authenticated (`ADMIN`) | Cancel an active event and atomically refund all `CONFIRMED` bookings |
| `DELETE` | `/api/events/:id` | Authenticated (`ADMIN`) | Permanently delete an event only if it has zero lifetime bookings |

### Bookings

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/events/:id/book` | Authenticated (`USER`, Rate-limited) | Atomically book tickets with mandatory `Idempotency-Key` header and price snapshot |
| `GET` | `/api/bookings/me` | Authenticated (`USER`) | Retrieve authenticated user's booking history ordered newest first |
| `POST` | `/api/bookings/:id/cancel` | Authenticated (`USER`) | Cancel own `CONFIRMED` booking before `startTime`, restore seats, and mark `REFUNDED` |

### Admin

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/admin/events` | Authenticated (`ADMIN`) | List all events across all lifecycle states (upcoming, live, completed, cancelled) |
| `GET` | `/api/admin/events/:id/bookings` | Authenticated (`ADMIN`) | Retrieve read-only booking audit records and attendee summaries for an event |

---

## 🤖 My AI Usage

### AI Model Usage & Prompt Verification

<p align="center">
  <img src="./screenshots/ai_usage.png" alt="Antigravity IDE Models and Usage Quota Verification" width="65%" />
  <br />
  <sub><strong>AI Model Usage &amp; Quota Verification:</strong> Antigravity IDE <em>Models &amp; Usage</em> panel showing active Gemini Models quota usage during development.</sub>
</p>

Based on repository artifacts (`prompts/README.md` and commit metadata across `git log`), AI tooling was used transparently throughout development:

- **Tools Used:** **ChatGPT** (for logic guidance, edge-case analysis, and architectural reasoning) and **Antigravity IDE** powered by the **Gemini 4 Hydrogen** model (for assisting with code generation, refactoring, and documentation).
- **Verified Assistance Areas:**
  1. **Architecture & Layered Separation:** Structuring the backend into `Routes → Validators & Middleware → Controllers → Services → Repositories → Models` and the frontend into `Pages → Components → Hooks → Context → Services → API`.
  2. **Test-Driven Development (TDD) & Concurrency Edge Cases:** Authoring Red-Green-Refactor integration suites, including deterministic barrier-synchronized tests for the three-way ABA capacity update race condition (`eventCapacityConcurrency.test.js`) and idempotent checkout handling.
  3. **Frontend Implementation & UI/UX Polish:** Building role-protected layouts, split-screen authentication views, `CustomSelect` keyboard/mouse accessibility, toast notifications, and the Admin Console / Audit views.
  4. **Technical Documentation:** Generating structured repository documentation grounded in verified source files and test output.

### Workflow Reflection & Transparency

AI served strictly as an engineering assistant—accelerating test scaffolding, edge-case brainstorming, and boilerplate implementation—while all architectural trade-offs, security boundaries, TDD verification runs, and final code ownership remained under developer review and supervision.

---

## 📌 Project Context

**EventGrid** was developed as part of the **Incubyte TDD Kata** assessment to demonstrate disciplined Test-Driven Development, clean layered backend/frontend separation, transaction-safe concurrency handling, and role-based security boundaries.

<p align="center">
  Built with ❤️ for reliable, concurrency-safe event ticketing · <a href="https://github.com/Debug-Aryan/EventGrid">Debug-Aryan/EventGrid</a>
</p>
