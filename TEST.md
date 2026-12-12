# 🧪 EventGrid Backend Automated Test Report

Complete execution report of all **290 automated backend test cases** across **21 Jest test suites**, executed with **Supertest** against an ephemeral **MongoDB Replica Set (`mongodb-memory-server`)**.

## 📊 Execution Summary

| Metric | Result |
|---|---|
| **Command** | `npm test` (in `backend/`) |
| **Test Suites** | **21 passed**, 21 total |
| **Test Cases** | **290 passed**, 290 total |
| **Failed Tests** | 0 |
| **Snapshots** | 0 total |

## 📁 Test Suite Index

| # | Suite File | Module | Passed / Total | Duration |
|---|---|---|---|---|
| 1 | [`src/tests/auth/admin.seed.test.js`](#srctestsauthadminseedtestjs) | Authentication & Authorization | 9 / 9 | 19.97 s |
| 2 | [`src/tests/auth/auth.middleware.test.js`](#srctestsauthauthmiddlewaretestjs) | Authentication & Authorization | 14 / 14 | 13.30 s |
| 3 | [`src/tests/auth/authorize.middleware.test.js`](#srctestsauthauthorizemiddlewaretestjs) | Authentication & Authorization | 12 / 12 | 12.77 s |
| 4 | [`src/tests/auth/login.test.js`](#srctestsauthlogintestjs) | Authentication & Authorization | 13 / 13 | 13.26 s |
| 5 | [`src/tests/auth/register.test.js`](#srctestsauthregistertestjs) | Authentication & Authorization | 16 / 16 | 12.61 s |
| 6 | [`src/tests/events/addSeats.test.js`](#srctestseventsaddseatstestjs) | Events & Capacity Concurrency | 17 / 17 | 22.79 s |
| 7 | [`src/tests/events/adminListEvents.test.js`](#srctestseventsadminlisteventstestjs) | Events & Capacity Concurrency | 2 / 2 | 11.17 s |
| 8 | [`src/tests/events/cancelEvent.test.js`](#srctestseventscanceleventtestjs) | Events & Capacity Concurrency | 18 / 18 | 24.32 s |
| 9 | [`src/tests/events/createEvent.test.js`](#srctestseventscreateeventtestjs) | Events & Capacity Concurrency | 17 / 17 | 22.98 s |
| 10 | [`src/tests/events/deleteEvent.test.js`](#srctestseventsdeleteeventtestjs) | Events & Capacity Concurrency | 15 / 15 | 23.63 s |
| 11 | [`src/tests/events/eventCapacityConcurrency.test.js`](#srctestseventseventcapacityconcurrencytestjs) | Events & Capacity Concurrency | 5 / 5 | 24.35 s |
| 12 | [`src/tests/events/getEventDetails.test.js`](#srctestseventsgeteventdetailstestjs) | Events & Capacity Concurrency | 11 / 11 | 11.57 s |
| 13 | [`src/tests/events/listEvents.test.js`](#srctestseventslisteventstestjs) | Events & Capacity Concurrency | 13 / 13 | 19.53 s |
| 14 | [`src/tests/events/searchEvents.test.js`](#srctestseventssearcheventstestjs) | Events & Capacity Concurrency | 23 / 23 | 12.26 s |
| 15 | [`src/tests/events/updateEvent.test.js`](#srctestseventsupdateeventtestjs) | Events & Capacity Concurrency | 22 / 22 | 23.93 s |
| 16 | [`src/tests/bookings/adminEventBookings.test.js`](#srctestsbookingsadmineventbookingstestjs) | Bookings & Idempotency | 13 / 13 | 22.76 s |
| 17 | [`src/tests/bookings/bookTickets.test.js`](#srctestsbookingsbookticketstestjs) | Bookings & Idempotency | 22 / 22 | 26.52 s |
| 18 | [`src/tests/bookings/cancelBooking.test.js`](#srctestsbookingscancelbookingtestjs) | Bookings & Idempotency | 13 / 13 | 23.15 s |
| 19 | [`src/tests/bookings/getMyBookings.test.js`](#srctestsbookingsgetmybookingstestjs) | Bookings & Idempotency | 11 / 11 | 13.98 s |
| 20 | [`src/tests/errors/apiErrorConsistency.test.js`](#srctestserrorsapierrorconsistencytestjs) | API Error Consistency | 10 / 10 | 17.06 s |
| 21 | [`src/tests/security/securityHardening.test.js`](#srctestssecuritysecurityhardeningtestjs) | Security Hardening & Readiness | 14 / 14 | 17.41 s |

---

## 📋 All 290 Test Cases

## Authentication & Authorization (64 tests)

### `src/tests/auth/admin.seed.test.js`

**Passed:** 9/9 · **Duration:** 19.97 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 1 | Admin Account Seeding › Successful admin creation | 1. Creates an active ADMIN user from environment variables with bcrypt-hashed password | ✅ PASS | 1207 ms |
| 2 | Admin Account Seeding › Successful admin creation | 2. Seeded admin can log in using POST /api/auth/login and receives ADMIN role | ✅ PASS | 447 ms |
| 3 | Admin Account Seeding › Idempotency and existing account handling | 3. Running seed multiple times does not create duplicate admin accounts or overwrite existing data | ✅ PASS | 147 ms |
| 4 | Admin Account Seeding › Idempotency and existing account handling | 4. Does not create a duplicate account if the configured email already exists | ✅ PASS | 188 ms |
| 5 | Admin Account Seeding › Idempotency and existing account handling | 5. Public registration continues creating only USER accounts | ✅ PASS | 476 ms |
| 6 | Admin Account Seeding › Environment configuration and security | 6. Safely handles missing admin environment variables without creating an account or leaking credentials | ✅ PASS | 375 ms |
| 7 | Admin Account Seeding › Environment configuration and security | 7. Safely handles invalid admin email or weak password without creating an account or exposing secrets | ✅ PASS | 13 ms |
| 8 | Admin Account Seeding › Environment configuration and security | 8. Admin creation is not exposed through any public API endpoint | ✅ PASS | 20 ms |
| 9 | Admin Account Seeding › Startup integration | 9. Application startup seeds the admin once and remains idempotent across restarts | ✅ PASS | 490 ms |

### `src/tests/auth/auth.middleware.test.js`

**Passed:** 14/14 · **Duration:** 13.30 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 10 | JWT Authentication Middleware (authenticate) › Successful authentication | 1. Authenticates an existing active USER with a valid Bearer token and attaches current user to req.user | ✅ PASS | 583 ms |
| 11 | JWT Authentication Middleware (authenticate) › Successful authentication | 2. Authenticates an existing active ADMIN with a valid Bearer token | ✅ PASS | 331 ms |
| 12 | JWT Authentication Middleware (authenticate) › Missing or malformed token | 3. Returns HTTP 401 when Authorization header is missing | ✅ PASS | 15 ms |
| 13 | JWT Authentication Middleware (authenticate) › Missing or malformed token | 4. Returns HTTP 401 when Bearer token is empty | ✅ PASS | 22 ms |
| 14 | JWT Authentication Middleware (authenticate) › Missing or malformed token | 5. Returns HTTP 401 when authorization scheme is incorrect | ✅ PASS | 282 ms |
| 15 | JWT Authentication Middleware (authenticate) › Missing or malformed token | 6. Returns HTTP 401 when JWT is malformed | ✅ PASS | 15 ms |
| 16 | JWT Authentication Middleware (authenticate) › Invalid or expired token | 7. Returns HTTP 401 when token is signed with an incorrect secret | ✅ PASS | 257 ms |
| 17 | JWT Authentication Middleware (authenticate) › Invalid or expired token | 8. Returns HTTP 401 when JWT is expired | ✅ PASS | 293 ms |
| 18 | JWT Authentication Middleware (authenticate) › Invalid or expired token | 9. Returns HTTP 401 when token payload is missing required user identity | ✅ PASS | 17 ms |
| 19 | JWT Authentication Middleware (authenticate) › Invalid or expired token | 10. Returns HTTP 401 when token payload has an invalid user identity format | ✅ PASS | 21 ms |
| 20 | JWT Authentication Middleware (authenticate) › Account validation and error response security | 11. Returns HTTP 401 when valid token belongs to a user deleted from database | ✅ PASS | 321 ms |
| 21 | JWT Authentication Middleware (authenticate) › Account validation and error response security | 12. Returns HTTP 401 when valid token belongs to an inactive user | ✅ PASS | 237 ms |
| 22 | JWT Authentication Middleware (authenticate) › Account validation and error response security | 13. Attaches current database role when user role changes after token issuance | ✅ PASS | 210 ms |
| 23 | JWT Authentication Middleware (authenticate) › Account validation and error response security | 14. Does not expose JWT secrets, token internals, stack traces, or sensitive user information in error responses | ✅ PASS | 191 ms |

### `src/tests/auth/authorize.middleware.test.js`

**Passed:** 12/12 · **Duration:** 12.77 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 24 | Role-Based Authorization Middleware (authorize) › Successful authorization | 1. Allows an authenticated USER to access a USER-only route | ✅ PASS | 1177 ms |
| 25 | Role-Based Authorization Middleware (authorize) › Successful authorization | 2. Allows an authenticated ADMIN to access an ADMIN-only route | ✅ PASS | 267 ms |
| 26 | Role-Based Authorization Middleware (authorize) › Successful authorization | 3. Allows authenticated USER and ADMIN when route permits multiple roles | ✅ PASS | 598 ms |
| 27 | Role-Based Authorization Middleware (authorize) › Successful authorization | 4. Uses current database role attached by authenticate rather than stale JWT role claim | ✅ PASS | 291 ms |
| 28 | Role-Based Authorization Middleware (authorize) › Insufficient permissions | 5. Returns HTTP 403 when an authenticated USER accesses an ADMIN-only route | ✅ PASS | 296 ms |
| 29 | Role-Based Authorization Middleware (authorize) › Insufficient permissions | 6. Returns HTTP 403 when an authenticated ADMIN accesses a USER-only route | ✅ PASS | 359 ms |
| 30 | Role-Based Authorization Middleware (authorize) › Insufficient permissions | 7. Returns HTTP 403 when a previously ADMIN user is demoted to USER in MongoDB | ✅ PASS | 359 ms |
| 31 | Role-Based Authorization Middleware (authorize) › Authentication boundary | 8. Rejects unauthenticated request with HTTP 401 before authorization runs | ✅ PASS | 14 ms |
| 32 | Role-Based Authorization Middleware (authorize) › Authentication boundary | 9. Rejects invalid token with HTTP 401 before authorization runs | ✅ PASS | 20 ms |
| 33 | Role-Based Authorization Middleware (authorize) › Authentication boundary | 10. Rejects request when req.user is missing even if authorize is mounted directly | ✅ PASS | 13 ms |
| 34 | Role-Based Authorization Middleware (authorize) › Middleware configuration | 11. Does not grant access when authorize is configured with no permitted roles | ✅ PASS | 227 ms |
| 35 | Role-Based Authorization Middleware (authorize) › Middleware configuration | 12. Handles invalid role configuration safely according to centralized error conventions | ✅ PASS | 203 ms |

### `src/tests/auth/login.test.js`

**Passed:** 13/13 · **Duration:** 13.26 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 36 | POST /api/auth/login › Successful login | 1. Valid registered user credentials return HTTP 200 with { success, message, data } | ✅ PASS | 972 ms |
| 37 | POST /api/auth/login › Successful login | 2. Response contains a valid JWT with user identity and USER role | ✅ PASS | 260 ms |
| 38 | POST /api/auth/login › Successful login | 3. User can log in using normalized email address regardless of input casing or whitespace | ✅ PASS | 298 ms |
| 39 | POST /api/auth/login › Invalid credentials and validation failures | 4. Incorrect password returns HTTP 401 | ✅ PASS | 316 ms |
| 40 | POST /api/auth/login › Invalid credentials and validation failures | 5. Non-existent email returns HTTP 401 | ✅ PASS | 30 ms |
| 41 | POST /api/auth/login › Invalid credentials and validation failures | 6. Missing email returns HTTP 400 validation error response | ✅ PASS | 15 ms |
| 42 | POST /api/auth/login › Invalid credentials and validation failures | 7. Missing password returns HTTP 400 validation error response | ✅ PASS | 13 ms |
| 43 | POST /api/auth/login › Invalid credentials and validation failures | 8. Invalid email format returns HTTP 400 validation error response | ✅ PASS | 16 ms |
| 44 | POST /api/auth/login › Invalid credentials and validation failures | 9. Empty request body returns HTTP 400 validation error response | ✅ PASS | 29 ms |
| 45 | POST /api/auth/login › Invalid credentials and validation failures | 10. Inactive account cannot log in | ✅ PASS | 298 ms |
| 46 | POST /api/auth/login › Security | 11. Password and passwordHash are never included in the response | ✅ PASS | 350 ms |
| 47 | POST /api/auth/login › Security | 12. Authentication errors do not reveal whether email exists or password was incorrect | ✅ PASS | 337 ms |
| 48 | POST /api/auth/login › Security | 13. Login does not allow client to choose or override their role | ✅ PASS | 131 ms |

### `src/tests/auth/register.test.js`

**Passed:** 16/16 · **Duration:** 12.61 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 49 | POST /api/auth/register | 1. Valid registration returns HTTP 201 | ✅ PASS | 787 ms |
| 50 | POST /api/auth/register | 2. User is persisted in MongoDB | ✅ PASS | 147 ms |
| 51 | POST /api/auth/register | 3. Default role is USER | ✅ PASS | 129 ms |
| 52 | POST /api/auth/register | 4. Account is active by default | ✅ PASS | 187 ms |
| 53 | POST /api/auth/register | 5. Password is hashed using bcrypt | ✅ PASS | 321 ms |
| 54 | POST /api/auth/register | 6. Password is never included in the API response | ✅ PASS | 157 ms |
| 55 | POST /api/auth/register | 7. Missing name returns HTTP 400 | ✅ PASS | 51 ms |
| 56 | POST /api/auth/register | 8. Missing email returns HTTP 400 | ✅ PASS | 19 ms |
| 57 | POST /api/auth/register | 9. Invalid email returns HTTP 400 | ✅ PASS | 17 ms |
| 58 | POST /api/auth/register | 10. Missing password returns HTTP 400 | ✅ PASS | 19 ms |
| 59 | POST /api/auth/register | 11. Password below minimum length returns HTTP 400 | ✅ PASS | 20 ms |
| 60 | POST /api/auth/register | 12. Invalid input types return HTTP 400 | ✅ PASS | 17 ms |
| 61 | POST /api/auth/register | 13. Empty request body returns HTTP 400 | ✅ PASS | 21 ms |
| 62 | POST /api/auth/register | 14. Client-supplied ADMIN role is never accepted | ✅ PASS | 15 ms |
| 63 | POST /api/auth/register | 15. Duplicate email returns HTTP 409 | ✅ PASS | 150 ms |
| 64 | POST /api/auth/register | 16. Email uniqueness is case-insensitive | ✅ PASS | 185 ms |

## Events & Capacity Concurrency (143 tests)

### `src/tests/events/addSeats.test.js`

**Passed:** 17/17 · **Duration:** 22.79 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 65 | POST /api/events/:id/add-seats › Authorization | 1. Rejects guest seat addition request with HTTP 401 | ✅ PASS | 1127 ms |
| 66 | POST /api/events/:id/add-seats › Authorization | 2. Rejects authenticated USER seat addition request with HTTP 403 | ✅ PASS | 633 ms |
| 67 | POST /api/events/:id/add-seats › Authorization | 3. Allows authenticated ADMIN to add seats and returns HTTP 200 | ✅ PASS | 442 ms |
| 68 | POST /api/events/:id/add-seats › Successful seat addition | 4. Increases totalSeats and availableSeats in MongoDB and returns { success, message, data } public event fields | ✅ PASS | 566 ms |
| 69 | POST /api/events/:id/add-seats › Successful seat addition | 5. Preserves existing confirmed bookings and price snapshots unchanged | ✅ PASS | 522 ms |
| 70 | POST /api/events/:id/add-seats › Input validation | 6. Rejects invalid event ID format with HTTP 400 | ✅ PASS | 279 ms |
| 71 | POST /api/events/:id/add-seats › Input validation | 7. Returns HTTP 404 when valid ObjectId does not correspond to any event | ✅ PASS | 272 ms |
| 72 | POST /api/events/:id/add-seats › Input validation | 8. Rejects missing seat quantity and empty request body with HTTP 400 | ✅ PASS | 285 ms |
| 73 | POST /api/events/:id/add-seats › Input validation | 9. Rejects zero and negative additionalSeats values with HTTP 400 | ✅ PASS | 232 ms |
| 74 | POST /api/events/:id/add-seats › Input validation | 10. Rejects non-integer and invalid data types for additionalSeats with HTTP 400 | ✅ PASS | 283 ms |
| 75 | POST /api/events/:id/add-seats › Input validation | 11. Prevents unknown or protected fields from overriding inventory or lifecycle state | ✅ PASS | 248 ms |
| 76 | POST /api/events/:id/add-seats › Business rules and edge cases | 12. Adding seats to a sold-out event reopens availability and preserves confirmed bookings | ✅ PASS | 227 ms |
| 77 | POST /api/events/:id/add-seats › Business rules and edge cases | 13. Rejects adding seats to an already cancelled event | ✅ PASS | 246 ms |
| 78 | POST /api/events/:id/add-seats › Business rules and edge cases | 14. Rejects adding seats to an already completed event | ✅ PASS | 218 ms |
| 79 | POST /api/events/:id/add-seats › Business rules and edge cases | 15. Handles concurrent seat additions atomically without lost updates | ✅ PASS | 237 ms |
| 80 | POST /api/events/:id/add-seats › Error handling | 16. Formats validation errors using the centralized { success, message, errors } structure | ✅ PASS | 207 ms |
| 81 | POST /api/events/:id/add-seats › Error handling | 17. Handles unexpected database errors via centralized error handling without exposing internals | ✅ PASS | 331 ms |

### `src/tests/events/adminListEvents.test.js`

**Passed:** 2/2 · **Duration:** 11.17 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 82 | GET /api/admin/events | rejects unauthenticated and non-admin requests | ✅ PASS | 659 ms |
| 83 | GET /api/admin/events | returns active, past/completed, and cancelled events for ADMIN | ✅ PASS | 290 ms |

### `src/tests/events/cancelEvent.test.js`

**Passed:** 18/18 · **Duration:** 24.32 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 84 | POST /api/events/:id/cancel › Authorization | 1. Rejects guest cancellation request with HTTP 401 | ✅ PASS | 363 ms |
| 85 | POST /api/events/:id/cancel › Authorization | 2. Rejects authenticated USER cancellation request with HTTP 403 | ✅ PASS | 540 ms |
| 86 | POST /api/events/:id/cancel › Authorization | 3. Allows authenticated ADMIN to cancel an eligible event and returns HTTP 200 | ✅ PASS | 477 ms |
| 87 | POST /api/events/:id/cancel › Successful event cancellation | 4. Sets adminStatus to CANCELLED, records reason and server UTC cancelledAt, and returns public { success, message, data } envelope | ✅ PASS | 319 ms |
| 88 | POST /api/events/:id/cancel › Successful event cancellation | 5. Cancelled event immediately becomes non-bookable and is excluded from public listings and searches | ✅ PASS | 403 ms |
| 89 | POST /api/events/:id/cancel › Confirmed booking cancellation and simulated refunds | 6. Transitions all CONFIRMED bookings to CANCELLED with refundStatus REFUNDED while preserving ticket history | ✅ PASS | 370 ms |
| 90 | POST /api/events/:id/cancel › Confirmed booking cancellation and simulated refunds | 7. Leaves already CANCELLED bookings unchanged while refunding active CONFIRMED bookings | ✅ PASS | 283 ms |
| 91 | POST /api/events/:id/cancel › Cancellation eligibility and time boundaries | 8. Allows cancelling both an upcoming event and a currently LIVE event while now < endTime | ✅ PASS | 322 ms |
| 92 | POST /api/events/:id/cancel › Cancellation eligibility and time boundaries | 9. Rejects cancelling an event at exact endTime and after endTime using controlled server time | ✅ PASS | 268 ms |
| 93 | POST /api/events/:id/cancel › Cancellation eligibility and time boundaries | 10. Rejects cancelling an already CANCELLED event and preserves original metadata | ✅ PASS | 245 ms |
| 94 | POST /api/events/:id/cancel › Request validation | 11. Rejects invalid event ID format with HTTP 400 | ✅ PASS | 222 ms |
| 95 | POST /api/events/:id/cancel › Request validation | 12. Returns HTTP 404 when valid ObjectId does not correspond to any event | ✅ PASS | 216 ms |
| 96 | POST /api/events/:id/cancel › Request validation | 13. Rejects missing, blank, or non-string cancellationReason with HTTP 400 | ✅ PASS | 261 ms |
| 97 | POST /api/events/:id/cancel › Request validation | 14. Prevents client-supplied status, cancelledAt, or other server-managed fields from overriding system values | ✅ PASS | 234 ms |
| 98 | POST /api/events/:id/cancel › Transaction and data integrity | 15. Rolls back event cancellation and booking updates atomically when a transaction step fails | ✅ PASS | 275 ms |
| 99 | POST /api/events/:id/cancel › Transaction and data integrity | 16. Handles concurrent cancellation requests safely so only one succeeds and bookings stay consistent | ✅ PASS | 337 ms |
| 100 | POST /api/events/:id/cancel › Error handling | 17. Formats validation errors using the centralized { success, message, errors } structure | ✅ PASS | 240 ms |
| 101 | POST /api/events/:id/cancel › Error handling | 18. Handles unexpected database errors via centralized error handling without exposing internals | ✅ PASS | 325 ms |

### `src/tests/events/createEvent.test.js`

**Passed:** 17/17 · **Duration:** 22.98 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 102 | POST /api/events › Authorization | 1. Rejects guest request with HTTP 401 | ✅ PASS | 1938 ms |
| 103 | POST /api/events › Authorization | 2. Rejects authenticated USER with HTTP 403 | ✅ PASS | 836 ms |
| 104 | POST /api/events › Authorization | 3. Allows authenticated ADMIN to create an event and returns HTTP 201 | ✅ PASS | 302 ms |
| 105 | POST /api/events › Successful creation | 4. Persists valid event in MongoDB with normalized eventCode, PUBLISHED status, full inventory, and timestamps | ✅ PASS | 324 ms |
| 106 | POST /api/events › Successful creation | 5. Returns { success, message, data } envelope with public event fields and omits internal fields | ✅ PASS | 336 ms |
| 107 | POST /api/events › Input validation | 6. Rejects empty request body and missing required fields with HTTP 400 | ✅ PASS | 256 ms |
| 108 | POST /api/events › Input validation | 7. Rejects invalid field types with HTTP 400 | ✅ PASS | 279 ms |
| 109 | POST /api/events › Input validation | 8. Rejects invalid event category with HTTP 400 | ✅ PASS | 271 ms |
| 110 | POST /api/events › Input validation | 9. Rejects malformed date/time values with HTTP 400 | ✅ PASS | 232 ms |
| 111 | POST /api/events › Input validation | 10. Rejects event whose startTime is not in the future with HTTP 400 | ✅ PASS | 235 ms |
| 112 | POST /api/events › Input validation | 11. Rejects invalid ticketPrice (< 0) and invalid totalSeats (< 1 or non-integer) with HTTP 400 | ✅ PASS | 253 ms |
| 113 | POST /api/events › Input validation | 12. Prevents protected server-managed fields from overriding system-generated values | ✅ PASS | 217 ms |
| 114 | POST /api/events › Business rules and error handling | 13. Rejects event when endTime is before or equal to startTime with HTTP 400 | ✅ PASS | 233 ms |
| 115 | POST /api/events › Business rules and error handling | 14. Rejects creating an event directly in CANCELLED state with HTTP 400 | ✅ PASS | 224 ms |
| 116 | POST /api/events › Business rules and error handling | 15. Enforces unique eventCode case-insensitively and returns HTTP 409 | ✅ PASS | 242 ms |
| 117 | POST /api/events › Business rules and error handling | 16. Formats validation errors using the centralized { success, message, errors } structure | ✅ PASS | 222 ms |
| 118 | POST /api/events › Business rules and error handling | 17. Handles unexpected database errors via centralized error handling without exposing internals | ✅ PASS | 372 ms |

### `src/tests/events/deleteEvent.test.js`

**Passed:** 15/15 · **Duration:** 23.63 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 119 | DELETE /api/events/:id › Authorization | 1. Rejects guest deletion request with HTTP 401 | ✅ PASS | 125 ms |
| 120 | DELETE /api/events/:id › Authorization | 2. Rejects authenticated USER deletion request with HTTP 403 | ✅ PASS | 488 ms |
| 121 | DELETE /api/events/:id › Authorization | 3. Allows authenticated ADMIN to delete an eligible event with zero lifetime bookings and returns HTTP 200 | ✅ PASS | 308 ms |
| 122 | DELETE /api/events/:id › Successful deletion | 4. Permanently removes event with zero bookings, returns { success, message, data }, and subsequent lookup returns 404 | ✅ PASS | 312 ms |
| 123 | DELETE /api/events/:id › Successful deletion | 5. Allows deleting cancelled or completed events when they have zero lifetime bookings | ✅ PASS | 280 ms |
| 124 | DELETE /api/events/:id › Historical booking protection and event state | 6. Rejects deleting an event that has at least one CONFIRMED booking and preserves event and booking records | ✅ PASS | 276 ms |
| 125 | DELETE /api/events/:id › Historical booking protection and event state | 7. Rejects deleting an event that has only CANCELLED historical bookings and preserves all records | ✅ PASS | 264 ms |
| 126 | DELETE /api/events/:id › Historical booking protection and event state | 8. Rejects deleting completed or cancelled events when they have lifetime bookings | ✅ PASS | 279 ms |
| 127 | DELETE /api/events/:id › Request validation | 9. Rejects invalid event ID format with HTTP 400 | ✅ PASS | 234 ms |
| 128 | DELETE /api/events/:id › Request validation | 10. Returns HTTP 404 when valid ObjectId does not correspond to any event | ✅ PASS | 218 ms |
| 129 | DELETE /api/events/:id › Request validation | 11. Unexpected request fields cannot bypass lifetime booking protection or alter deletion behaviour | ✅ PASS | 244 ms |
| 130 | DELETE /api/events/:id › Data integrity and concurrency | 12. Handles concurrent DELETE requests safely without errors or duplicate deletion | ✅ PASS | 285 ms |
| 131 | DELETE /api/events/:id › Data integrity and concurrency | 13. Concurrent booking transaction and deletion never leave a booking referencing a deleted event | ✅ PASS | 257 ms |
| 132 | DELETE /api/events/:id › Error handling | 14. Formats validation errors using the centralized { success, message, errors } structure | ✅ PASS | 262 ms |
| 133 | DELETE /api/events/:id › Error handling | 15. Handles unexpected database errors via centralized error handling without exposing internals or losing records | ✅ PASS | 316 ms |

### `src/tests/events/eventCapacityConcurrency.test.js`

**Passed:** 5/5 · **Duration:** 24.35 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 134 | Event Capacity Concurrency & Inventory Invariants › Three-way ABA concurrency regression | 1. Rejects capacity reduction below confirmed bookings across interleaved cancel + rebook + update | ✅ PASS | 1956 ms |
| 135 | Event Capacity Concurrency & Inventory Invariants › Three-way ABA concurrency regression | 2. Does not lose a concurrent booking from capacity calculation during seat reduction | ✅ PASS | 599 ms |
| 136 | Event Capacity Concurrency & Inventory Invariants › Normal concurrency behaviour | 3. Preserves inventory invariants under concurrent bookings and capacity/price updates | ✅ PASS | 1838 ms |
| 137 | Event Capacity Concurrency & Inventory Invariants › Normal concurrency behaviour | 4. Rejects conflicting concurrent admin capacity updates without corrupting seats | ✅ PASS | 547 ms |
| 138 | Event Capacity Concurrency & Inventory Invariants › Normal concurrency behaviour | 5. Maintains exact inventory balance across concurrent booking and booking cancellation | ✅ PASS | 563 ms |

### `src/tests/events/getEventDetails.test.js`

**Passed:** 11/11 · **Duration:** 11.57 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 139 | GET /api/events/:id › Public access and standard response | 1. Allows a guest to retrieve an existing event without an Authorization header | ✅ PASS | 203 ms |
| 140 | GET /api/events/:id › Public access and standard response | 2. Allows an authenticated USER to retrieve an existing event | ✅ PASS | 409 ms |
| 141 | GET /api/events/:id › Public access and standard response | 3. Allows an authenticated ADMIN to retrieve an existing event | ✅ PASS | 298 ms |
| 142 | GET /api/events/:id › Public access and standard response | 4. Returns the standard { success, message, data } envelope with expected public event details | ✅ PASS | 25 ms |
| 143 | GET /api/events/:id › Public access and standard response | 5. Does not expose internal database or sensitive fields | ✅ PASS | 147 ms |
| 144 | GET /api/events/:id › Event lifecycle states | 6. Allows retrieving a completed event directly by ID | ✅ PASS | 29 ms |
| 145 | GET /api/events/:id › Event lifecycle states | 7. Allows retrieving an admin-cancelled event directly by ID | ✅ PASS | 75 ms |
| 146 | GET /api/events/:id › Event lifecycle states | 8. Allows retrieving a sold-out event with zero available seats | ✅ PASS | 106 ms |
| 147 | GET /api/events/:id › Not found, validation, and centralized error handling | 9. Returns HTTP 404 when a valid ObjectId does not correspond to any event | ✅ PASS | 17 ms |
| 148 | GET /api/events/:id › Not found, validation, and centralized error handling | 10. Returns HTTP 400 when event ID format is invalid | ✅ PASS | 12 ms |
| 149 | GET /api/events/:id › Not found, validation, and centralized error handling | 11. Handles database/unexpected errors via centralized error handling without exposing internals | ✅ PASS | 121 ms |

### `src/tests/events/listEvents.test.js`

**Passed:** 13/13 · **Duration:** 19.53 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 150 | GET /api/events › Public access | 1. Allows a guest to retrieve events without an Authorization header | ✅ PASS | 1834 ms |
| 151 | GET /api/events › Public access | 2. Allows an authenticated USER to retrieve events | ✅ PASS | 698 ms |
| 152 | GET /api/events › Public access | 3. Allows an authenticated ADMIN to retrieve events | ✅ PASS | 389 ms |
| 153 | GET /api/events › Public access | 4. Does not require valid authentication when an invalid Authorization header is sent | ✅ PASS | 21 ms |
| 154 | GET /api/events › Event visibility and lifecycle | 5. Includes upcoming published events | ✅ PASS | 27 ms |
| 155 | GET /api/events › Event visibility and lifecycle | 6. Includes currently live published events | ✅ PASS | 26 ms |
| 156 | GET /api/events › Event visibility and lifecycle | 7. Excludes completed events from the default listing | ✅ PASS | 18 ms |
| 157 | GET /api/events › Event visibility and lifecycle | 8. Excludes admin-cancelled events from the default listing | ✅ PASS | 61 ms |
| 158 | GET /api/events › Event visibility and lifecycle | 9. Keeps sold-out published events visible with zero available seats | ✅ PASS | 72 ms |
| 159 | GET /api/events › Event visibility and lifecycle | 10. Excludes historical events from the default listing | ✅ PASS | 51 ms |
| 160 | GET /api/events › Event data and response format | 11. Returns { success, message, data } with consistent public event fields | ✅ PASS | 31 ms |
| 161 | GET /api/events › Event data and response format | 12. Does not expose internal database or cancellation fields on public event items | ✅ PASS | 15 ms |
| 162 | GET /api/events › Empty listing | 13. Returns HTTP 200 with an empty events array when no eligible events exist | ✅ PASS | 13 ms |

### `src/tests/events/searchEvents.test.js`

**Passed:** 23/23 · **Duration:** 12.26 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 163 | GET /api/events/search › Public access | 1. Allows a guest to search events without an Authorization header | ✅ PASS | 209 ms |
| 164 | GET /api/events/search › Public access | 2. Allows an authenticated USER to search events | ✅ PASS | 445 ms |
| 165 | GET /api/events/search › Public access | 3. Allows an authenticated ADMIN to search events | ✅ PASS | 322 ms |
| 166 | GET /api/events/search › Search by event name | 4. Returns events matching name case-insensitively with partial match | ✅ PASS | 75 ms |
| 167 | GET /api/events/search › Search by event name | 5. Returns an empty list when no event name matches | ✅ PASS | 42 ms |
| 168 | GET /api/events/search › Search by venue | 6. Returns events matching venue case-insensitively | ✅ PASS | 49 ms |
| 169 | GET /api/events/search › Search by venue | 7. Returns an empty list when no venue matches | ✅ PASS | 46 ms |
| 170 | GET /api/events/search › Filter by category | 8. Filters events by valid category and excludes other categories | ✅ PASS | 53 ms |
| 171 | GET /api/events/search › Filter by category | 9. Returns HTTP 400 when category is invalid | ✅ PASS | 55 ms |
| 172 | GET /api/events/search › Filter by date range | 10. Filters events within startDate and endDate including exact boundaries | ✅ PASS | 35 ms |
| 173 | GET /api/events/search › Filter by date range | 11. Supports single-sided startDate or endDate filters | ✅ PASS | 26 ms |
| 174 | GET /api/events/search › Filter by date range | 12. Returns HTTP 400 for invalid date formats | ✅ PASS | 24 ms |
| 175 | GET /api/events/search › Filter by date range | 13. Returns HTTP 400 when startDate is after endDate | ✅ PASS | 20 ms |
| 176 | GET /api/events/search › Filter by price range | 14. Filters events within minPrice and maxPrice including exact boundaries | ✅ PASS | 28 ms |
| 177 | GET /api/events/search › Filter by price range | 15. Supports single-sided minPrice or maxPrice filters | ✅ PASS | 19 ms |
| 178 | GET /api/events/search › Filter by price range | 16. Returns HTTP 400 for invalid or negative numeric price parameters | ✅ PASS | 24 ms |
| 179 | GET /api/events/search › Filter by price range | 17. Returns HTTP 400 when minPrice is greater than maxPrice | ✅ PASS | 33 ms |
| 180 | GET /api/events/search › Combined filters and empty results | 18. Combines all five criteria using AND semantics | ✅ PASS | 48 ms |
| 181 | GET /api/events/search › Combined filters and empty results | 19. Returns HTTP 200 with an empty events array when combined filters match nothing | ✅ PASS | 30 ms |
| 182 | GET /api/events/search › Event lifecycle visibility | 20. Includes matching upcoming, live, and sold-out published events | ✅ PASS | 41 ms |
| 183 | GET /api/events/search › Event lifecycle visibility | 21. Excludes completed matching events from public search results | ✅ PASS | 18 ms |
| 184 | GET /api/events/search › Event lifecycle visibility | 22. Excludes admin-cancelled matching events from public search results | ✅ PASS | 18 ms |
| 185 | GET /api/events/search › Response format and data sanitization | 23. Returns { success, message, data } with public fields and omits internal fields | ✅ PASS | 19 ms |

### `src/tests/events/updateEvent.test.js`

**Passed:** 22/22 · **Duration:** 23.93 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 186 | PUT /api/events/:id › Authorization | 1. Rejects guest update request with HTTP 401 | ✅ PASS | 1028 ms |
| 187 | PUT /api/events/:id › Authorization | 2. Rejects authenticated USER update request with HTTP 403 | ✅ PASS | 446 ms |
| 188 | PUT /api/events/:id › Authorization | 3. Allows authenticated ADMIN to update an event and returns HTTP 200 | ✅ PASS | 344 ms |
| 189 | PUT /api/events/:id › Successful updates | 4. Updates permitted fields and persists changes in MongoDB | ✅ PASS | 469 ms |
| 190 | PUT /api/events/:id › Successful updates | 5. Keeps fields not included in the request unchanged (partial update) | ✅ PASS | 307 ms |
| 191 | PUT /api/events/:id › Successful updates | 6. Returns { success, message, data } envelope with public fields and omits internal fields | ✅ PASS | 389 ms |
| 192 | PUT /api/events/:id › Successful updates | 7. Prevents server-managed fields from being overridden by the client | ✅ PASS | 272 ms |
| 193 | PUT /api/events/:id › Input validation | 8. Rejects invalid event ID format with HTTP 400 | ✅ PASS | 254 ms |
| 194 | PUT /api/events/:id › Input validation | 9. Returns HTTP 404 when valid ObjectId does not correspond to any event | ✅ PASS | 249 ms |
| 195 | PUT /api/events/:id › Input validation | 10. Rejects empty request body and invalid field types with HTTP 400 | ✅ PASS | 229 ms |
| 196 | PUT /api/events/:id › Input validation | 11. Rejects invalid category and malformed date/time values with HTTP 400 | ✅ PASS | 236 ms |
| 197 | PUT /api/events/:id › Input validation | 12. Rejects rescheduling startTime to the past or endTime <= startTime with HTTP 400 | ✅ PASS | 262 ms |
| 198 | PUT /api/events/:id › Input validation | 13. Rejects invalid ticketPrice and invalid totalSeats values with HTTP 400 | ✅ PASS | 238 ms |
| 199 | PUT /api/events/:id › Business rules and booking integrity | 14. Updating ticketPrice preserves existing booking price snapshots in MongoDB | ✅ PASS | 233 ms |
| 200 | PUT /api/events/:id › Business rules and booking integrity | 15. Rejects reducing totalSeats below the count of confirmed booked tickets | ✅ PASS | 216 ms |
| 201 | PUT /api/events/:id › Business rules and booking integrity | 16. Recalculates availableSeats consistently when increasing or decreasing totalSeats above confirmed bookings | ✅ PASS | 231 ms |
| 202 | PUT /api/events/:id › Business rules and booking integrity | 17. Does not modify existing bookings or availableSeats during unrelated event updates | ✅ PASS | 217 ms |
| 203 | PUT /api/events/:id › Business rules and booking integrity | 18. Rejects arbitrary lifecycle state override via update request with HTTP 400 | ✅ PASS | 221 ms |
| 204 | PUT /api/events/:id › Business rules and booking integrity | 19. Rejects updating an already cancelled event | ✅ PASS | 280 ms |
| 205 | PUT /api/events/:id › Business rules and booking integrity | 20. Rejects updating an already completed event | ✅ PASS | 260 ms |
| 206 | PUT /api/events/:id › Error handling | 21. Formats validation errors using the centralized { success, message, errors } structure | ✅ PASS | 213 ms |
| 207 | PUT /api/events/:id › Error handling | 22. Handles unexpected database errors via centralized error handling without exposing internals | ✅ PASS | 389 ms |

## Bookings & Idempotency (59 tests)

### `src/tests/bookings/adminEventBookings.test.js`

**Passed:** 13/13 · **Duration:** 22.76 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 208 | GET /api/admin/events/:id/bookings › Authentication and authorization | 1. Rejects guest request without Authorization header with HTTP 401 | ✅ PASS | 674 ms |
| 209 | GET /api/admin/events/:id/bookings › Authentication and authorization | 2. Rejects authenticated USER request with HTTP 403 | ✅ PASS | 1295 ms |
| 210 | GET /api/admin/events/:id/bookings › Authentication and authorization | 3. Allows authenticated ADMIN to retrieve event bookings with HTTP 200 | ✅ PASS | 384 ms |
| 211 | GET /api/admin/events/:id/bookings › Event validation | 4. Rejects invalid event ID format with HTTP 400 using centralized { success, message, errors } structure | ✅ PASS | 353 ms |
| 212 | GET /api/admin/events/:id/bookings › Event validation | 5. Returns HTTP 404 when valid ObjectId does not correspond to any event | ✅ PASS | 317 ms |
| 213 | GET /api/admin/events/:id/bookings › Event validation | 6. Returns HTTP 200 with empty bookings array when event exists and has zero bookings | ✅ PASS | 297 ms |
| 214 | GET /api/admin/events/:id/bookings › Booking audit records and snapshots | 7. Returns CONFIRMED and CANCELLED bookings with ticketCount, timestamps, refundStatus, and user summary | ✅ PASS | 764 ms |
| 215 | GET /api/admin/events/:id/bookings › Booking audit records and snapshots | 8. Preserves historical booking unitPrice and totalPrice snapshots even after event ticketPrice changes | ✅ PASS | 492 ms |
| 216 | GET /api/admin/events/:id/bookings › Booking audit records and snapshots | 9. Retrieves audit history for cancelled and completed events | ✅ PASS | 463 ms |
| 217 | GET /api/admin/events/:id/bookings › Booking audit records and snapshots | 10. Returns event bookings ordered newest first by bookedAt | ✅ PASS | 442 ms |
| 218 | GET /api/admin/events/:id/bookings › Data isolation and privacy | 11. Returns only bookings for the requested event and excludes other events bookings | ✅ PASS | 432 ms |
| 219 | GET /api/admin/events/:id/bookings › Data isolation and privacy | 12. Excludes passwordHash, internal fields, and unnecessary sensitive user fields | ✅ PASS | 404 ms |
| 220 | GET /api/admin/events/:id/bookings › Error handling | 13. Handles unexpected database errors via centralized error handling without exposing internals | ✅ PASS | 364 ms |

### `src/tests/bookings/bookTickets.test.js`

**Passed:** 22/22 · **Duration:** 26.52 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 221 | POST /api/events/:id/book › Authorization | 1. Rejects guest booking request with HTTP 401 | ✅ PASS | 616 ms |
| 222 | POST /api/events/:id/book › Authorization | 2. Rejects authenticated ADMIN booking request with HTTP 403 | ✅ PASS | 348 ms |
| 223 | POST /api/events/:id/book › Authorization | 3. Allows authenticated USER to book tickets and returns HTTP 201 | ✅ PASS | 351 ms |
| 224 | POST /api/events/:id/book › Successful booking | 4. Persists CONFIRMED booking with server UTC bookedAt, deducts seats, and omits sensitive user fields | ✅ PASS | 348 ms |
| 225 | POST /api/events/:id/book › Ticket count validation | 5. Rejects missing, zero, negative, decimal, and non-numeric ticket quantities with HTTP 400 | ✅ PASS | 333 ms |
| 226 | POST /api/events/:id/book › Ticket count validation | 6. Rejects booking when requested tickets exceed availableSeats and preserves inventory | ✅ PASS | 271 ms |
| 227 | POST /api/events/:id/book › Event booking eligibility | 7. Rejects booking for a CANCELLED event and leaves seats unchanged | ✅ PASS | 241 ms |
| 228 | POST /api/events/:id/book › Event booking eligibility | 8. Rejects booking at exact startTime, while live, and after completion using controlled server time | ✅ PASS | 311 ms |
| 229 | POST /api/events/:id/book › Event booking eligibility | 9. Rejects booking when availableSeats is zero (sold out) | ✅ PASS | 274 ms |
| 230 | POST /api/events/:id/book › Price snapshot | 10. Rejects client-supplied unitPrice, totalPrice, status, or userId overrides with HTTP 400 | ✅ PASS | 235 ms |
| 231 | POST /api/events/:id/book › Price snapshot | 11. Preserves existing booking unitPrice and totalPrice snapshot after subsequent event price updates | ✅ PASS | 477 ms |
| 232 | POST /api/events/:id/book › Idempotency protection | 12. Rejects booking request when Idempotency-Key header is missing or blank with HTTP 400 | ✅ PASS | 250 ms |
| 233 | POST /api/events/:id/book › Idempotency protection | 13. Replays original booking result for same Idempotency-Key and payload without duplicating booking or deducting seats twice | ✅ PASS | 259 ms |
| 234 | POST /api/events/:id/book › Idempotency protection | 14. Rejects reusing an existing Idempotency-Key with a different payload | ✅ PASS | 325 ms |
| 235 | POST /api/events/:id/book › Idempotency protection | 15. Handles simultaneous requests with the same Idempotency-Key resulting in only one booking and one seat deduction | ✅ PASS | 344 ms |
| 236 | POST /api/events/:id/book › Idempotency protection | 16. Different Idempotency-Keys create distinct bookings and keys are scoped per user | ✅ PASS | 584 ms |
| 237 | POST /api/events/:id/book › Atomicity and concurrency | 17. Rolls back seat deduction, booking, and idempotency record atomically when transaction persistence fails | ✅ PASS | 279 ms |
| 238 | POST /api/events/:id/book › Atomicity and concurrency | 18. Concurrent booking attempts never oversell availableSeats or make inventory negative | ✅ PASS | 860 ms |
| 239 | POST /api/events/:id/book › Atomicity and concurrency | 19. Concurrent event cancellation and booking maintain consistent state without orphaned active bookings | ✅ PASS | 500 ms |
| 240 | POST /api/events/:id/book › Error handling | 20. Rejects invalid event ID format with HTTP 400 using centralized { success, message, errors } structure | ✅ PASS | 234 ms |
| 241 | POST /api/events/:id/book › Error handling | 21. Returns HTTP 404 when valid ObjectId does not correspond to any event | ✅ PASS | 234 ms |
| 242 | POST /api/events/:id/book › Error handling | 22. Handles unexpected database errors via centralized error handling without exposing internals | ✅ PASS | 317 ms |

### `src/tests/bookings/cancelBooking.test.js`

**Passed:** 13/13 · **Duration:** 23.15 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 243 | POST /api/bookings/:id/cancel › Authentication and authorization | 1. Rejects guest cancellation request with HTTP 401 | ✅ PASS | 365 ms |
| 244 | POST /api/bookings/:id/cancel › Authentication and authorization | 2. Rejects authenticated ADMIN cancellation request with HTTP 403 | ✅ PASS | 734 ms |
| 245 | POST /api/bookings/:id/cancel › Authentication and authorization | 3. Allows authenticated owning USER to cancel their eligible booking and returns HTTP 200 | ✅ PASS | 304 ms |
| 246 | POST /api/bookings/:id/cancel › Booking ownership | 4. Rejects authenticated USER attempting to cancel another user booking with HTTP 403 | ✅ PASS | 510 ms |
| 247 | POST /api/bookings/:id/cancel › Cancellation eligibility and boundaries | 5. Rejects cancelling an already CANCELLED booking without restoring seats again | ✅ PASS | 353 ms |
| 248 | POST /api/bookings/:id/cancel › Cancellation eligibility and boundaries | 6. Rejects cancellation at exact event startTime and after event startTime using controlled server time | ✅ PASS | 339 ms |
| 249 | POST /api/bookings/:id/cancel › Cancellation eligibility and boundaries | 7. Rejects invalid booking ID format with HTTP 400 and returns HTTP 404 for non-existent booking | ✅ PASS | 258 ms |
| 250 | POST /api/bookings/:id/cancel › Booking updates, inventory restoration, and price snapshots | 8. Marks booking CANCELLED with server UTC cancelledAt and REFUNDED, restores exact ticketCount, and preserves totalSeats and price snapshots | ✅ PASS | 300 ms |
| 251 | POST /api/bookings/:id/cancel › Booking updates, inventory restoration, and price snapshots | 9. Restores seats for a sold-out event without affecting other users bookings | ✅ PASS | 482 ms |
| 252 | POST /api/bookings/:id/cancel › Transactional consistency and concurrency | 10. Rolls back booking cancellation and seat restoration atomically when a transaction step fails | ✅ PASS | 251 ms |
| 253 | POST /api/bookings/:id/cancel › Transactional consistency and concurrency | 11. Handles concurrent cancellation attempts safely so inventory is restored only once | ✅ PASS | 310 ms |
| 254 | POST /api/bookings/:id/cancel › Error handling | 12. Formats validation errors using the centralized { success, message, errors } structure | ✅ PASS | 251 ms |
| 255 | POST /api/bookings/:id/cancel › Error handling | 13. Handles unexpected database errors via centralized error handling without exposing internals | ✅ PASS | 304 ms |

### `src/tests/bookings/getMyBookings.test.js`

**Passed:** 11/11 · **Duration:** 13.98 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 256 | GET /api/bookings/me › Authentication and authorization | 1. Rejects guest request without Authorization header with HTTP 401 | ✅ PASS | 166 ms |
| 257 | GET /api/bookings/me › Authentication and authorization | 2. Rejects request with invalid Bearer token with HTTP 401 | ✅ PASS | 32 ms |
| 258 | GET /api/bookings/me › Authentication and authorization | 3. Rejects authenticated ADMIN request with HTTP 403 | ✅ PASS | 460 ms |
| 259 | GET /api/bookings/me › Authentication and authorization | 4. Allows authenticated USER to access their booking history with HTTP 200 | ✅ PASS | 331 ms |
| 260 | GET /api/bookings/me › Booking history and contract | 5. Returns empty bookings array when authenticated USER has no bookings | ✅ PASS | 348 ms |
| 261 | GET /api/bookings/me › Booking history and contract | 6. Returns CONFIRMED and CANCELLED bookings with refund details and populated event summary | ✅ PASS | 353 ms |
| 262 | GET /api/bookings/me › Booking history and contract | 7. Returns user bookings ordered newest first by bookedAt | ✅ PASS | 354 ms |
| 263 | GET /api/bookings/me › Booking history and contract | 8. Preserves historical booking price snapshots even after event ticketPrice increases | ✅ PASS | 359 ms |
| 264 | GET /api/bookings/me › Data isolation and sanitization | 9. Returns only bookings owned by the authenticated user and isolates other users records | ✅ PASS | 471 ms |
| 265 | GET /api/bookings/me › Data isolation and sanitization | 10. Omits internal fields and never exposes password hashes or sensitive user data | ✅ PASS | 222 ms |
| 266 | GET /api/bookings/me › Error handling | 11. Handles unexpected database errors via centralized error handling without exposing internals | ✅ PASS | 293 ms |

## API Error Consistency (10 tests)

### `src/tests/errors/apiErrorConsistency.test.js`

**Passed:** 10/10 · **Duration:** 17.06 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 267 | API Error Consistency › Unknown route response | 1. Returns HTTP 404 with standard { success: false, message } envelope and no internal details | ✅ PASS | 411 ms |
| 268 | API Error Consistency › Duplicate-key error handling | 2. Returns HTTP 409 email-conflict response for duplicate normalized email on registration | ✅ PASS | 1018 ms |
| 269 | API Error Consistency › Duplicate-key error handling | 3. Returns HTTP 409 event-conflict response for duplicate eventCode on event creation | ✅ PASS | 514 ms |
| 270 | API Error Consistency › Duplicate-key error handling | 4. Handles duplicate Idempotency-Key according to the existing booking idempotency contract | ✅ PASS | 465 ms |
| 271 | API Error Consistency › Duplicate-key error handling | 5. Does not report an unrelated MongoDB unique-index violation as an email conflict | ✅ PASS | 124 ms |
| 272 | API Error Consistency › Invalid MongoDB ObjectId handling | 6. Returns HTTP 400 and never HTTP 500 for malformed event IDs across event endpoints | ✅ PASS | 709 ms |
| 273 | API Error Consistency › Invalid MongoDB ObjectId handling | 7. Returns HTTP 400 and never HTTP 500 for malformed booking IDs | ✅ PASS | 323 ms |
| 274 | API Error Consistency › Invalid MongoDB ObjectId handling | 8. Continues returning HTTP 404 for valid but nonexistent event and booking IDs | ✅ PASS | 656 ms |
| 275 | API Error Consistency › Invalid MongoDB ObjectId handling | 9. Preserves existing endpoint-specific validation error structure for invalid IDs | ✅ PASS | 246 ms |
| 276 | API Error Consistency › Invalid MongoDB ObjectId handling | 10. Converts unhandled Mongoose ObjectId CastErrors in errorHandler to HTTP 400 instead of HTTP 500 | ✅ PASS | 26 ms |

## Security Hardening & Readiness (14 tests)

### `src/tests/security/securityHardening.test.js`

**Passed:** 14/14 · **Duration:** 17.41 s

| # | Describe Group | Test Case | Status | Duration |
|---|---|---|---|---|
| 277 | Backend Security Hardening › Helmet security headers | 1. Includes standard Helmet security headers and hides X-Powered-By on API responses | ✅ PASS | 484 ms |
| 278 | Backend Security Hardening › Helmet security headers | 2. Applies Helmet security headers consistently on error responses (400, 401, 404) | ✅ PASS | 114 ms |
| 279 | Backend Security Hardening › Rate limiting | 3. Enforces configurable rate limit on POST /api/auth/login returning HTTP 429 in API error format | ✅ PASS | 734 ms |
| 280 | Backend Security Hardening › Rate limiting | 4. Enforces configurable rate limit on POST /api/auth/register returning HTTP 429 in API error format | ✅ PASS | 538 ms |
| 281 | Backend Security Hardening › Rate limiting | 5. Enforces write rate limit on booking endpoint POST /api/events/:id/book returning HTTP 429 | ✅ PASS | 555 ms |
| 282 | Backend Security Hardening › Rate limiting | 6. Exposes configurable rate-limit defaults in env config while keeping default test app isolated | ✅ PASS | 1308 ms |
| 283 | Backend Security Hardening › JWT expiry policy | 7. Defaults JWT_EXPIRES_IN to 1h (3600s) when unset | ✅ PASS | 632 ms |
| 284 | Backend Security Hardening › JWT expiry policy | 8. Respects an explicitly configured JWT_EXPIRES_IN value | ✅ PASS | 379 ms |
| 285 | Backend Security Hardening › JWT expiry policy | 9. Documents JWT_EXPIRES_IN=1h in .env.example | ✅ PASS | 8 ms |
| 286 | Backend Security Hardening › Fail-fast startup configuration | 10. Rejects production startup without listening when MONGODB_URI is missing | ✅ PASS | 27 ms |
| 287 | Backend Security Hardening › Fail-fast startup configuration | 11. Rejects production startup without listening when JWT_SECRET is missing | ✅ PASS | 11 ms |
| 288 | Backend Security Hardening › Fail-fast startup configuration | 12. Fails startup on unreachable MongoDB URI while allowing valid production and isolated test startup without optional config | ✅ PASS | 639 ms |
| 289 | Backend Security Hardening › Health-check readiness | 13. GET /api/health reports application liveness in standard API envelope even when database is disconnected | ✅ PASS | 36 ms |
| 290 | Backend Security Hardening › Health-check readiness | 14. GET /api/health/ready distinguishes healthy database (200) from unavailable database (503) | ✅ PASS | 33 ms |

---

[← Back to README.md](./README.md)
