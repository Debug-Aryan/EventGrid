# EventGrid — Booking, Audit & Hardening Prompts

> Sequential strict TDD (RED / GREEN / REFACTOR) prompts for ticket booking, cancellation, admin audit, security hardening, error consistency, and concurrency fixes. (22 prompts)

## Prompt Index

1. [Prompt 01 — Ticket Booking API — RED Phase](#prompt-01)
2. [Prompt 02 — Ticket Booking API — GREEN Phase](#prompt-02)
3. [Prompt 03 — Ticket Booking API — REFACTOR Phase](#prompt-03)
4. [Prompt 04 — GET /api/bookings/me — RED Phase](#prompt-04)
5. [Prompt 05 — GET /api/bookings/me — GREEN Phase](#prompt-05)
6. [Prompt 06 — GET /api/bookings/me — REFACTOR Phase](#prompt-06)
7. [Prompt 07 — Cancel Booking API — RED Phase](#prompt-07)
8. [Prompt 08 — Cancel Booking API — GREEN Phase](#prompt-08)
9. [Prompt 09 — Booking Cancellation API — REFACTOR Phase](#prompt-09)
10. [Prompt 10 — Admin Event Booking Audit API — RED Phase](#prompt-10)
11. [Prompt 11 — Admin Event Booking Audit API — GREEN Phase](#prompt-11)
12. [Prompt 12 — Admin Event Booking Audit API — REFACTOR Phase](#prompt-12)
13. [Prompt 13 — Complete Backend Integration Audit](#prompt-13)
14. [Prompt 14 — Backend Security Hardening — RED Phase](#prompt-14)
15. [Prompt 15 — Backend Security Hardening — GREEN Phase](#prompt-15)
16. [Prompt 16 — Backend Security Hardening — REFACTOR Phase](#prompt-16)
17. [Prompt 17 — API Error Consistency — RED Phase](#prompt-17)
18. [Prompt 18 — API Error Consistency — GREEN Phase](#prompt-18)
19. [Prompt 19 — API Error Consistency — REFACTOR Phase](#prompt-19)
20. [Prompt 20 — Fix Event Capacity Concurrency Race — RED Phase](#prompt-20)
21. [Prompt 21 — Fix Event Capacity Concurrency Race — GREEN Phase](#prompt-21)
22. [Prompt 22 — Event Capacity Concurrency Fix — REFACTOR Phase](#prompt-22)

---

<!-- ============================================================================ -->
<!-- PROMPT 01 / 22 — Ticket Booking API — RED Phase                              -->
<!-- ============================================================================ -->

<a id="prompt-01"></a>

> **PROMPT 01 / 22 — Ticket Booking API — RED Phase**

## Task: Ticket Booking API — RED Phase Only

Write comprehensive integration tests for the authenticated USER ticket-booking endpoint:

`POST /api/events/:id/book`

### Objective
Define the expected ticket-booking behaviour through failing integration tests, following the finalized Event Design document, official assessment requirements, and existing project architecture.

### Test Scenarios

**1. Authorization**
- A guest cannot book tickets (401).
- An authenticated USER can book tickets successfully.
- An authenticated ADMIN cannot book tickets (403).
- Reuse the existing authentication and authorization middleware.

**2. Successful Booking**
- A USER can book tickets for an eligible upcoming event.
- A booking record is persisted in MongoDB.
- The booking contains:
  - User reference.
  - Event reference.
  - Ticket count.
  - Unit price at booking time.
  - Total price calculated by the backend.
  - Server-generated UTC booking timestamp.
  - Initial booking status `CONFIRMED`.
- Available seats decrease by exactly the booked ticket count.
- The response follows the existing `{ success, message, data }` envelope.
- Sensitive user information is not exposed.

**3. Ticket Count Validation**
- Ticket count must be a whole number greater than or equal to 1.
- Zero is rejected.
- Negative quantities are rejected.
- Decimal quantities are rejected.
- Non-numeric values are rejected.
- Missing ticket count is rejected.
- Quantity greater than available seats is rejected.
- Every rejected request must leave available seats unchanged.

**4. Event Booking Eligibility**
- Booking is allowed only when the event's administrative status is `PUBLISHED`.
- Booking is allowed strictly before `start_time`.
- Booking is rejected at the exact `start_time`.
- Booking is rejected after the event has started.
- Booking is rejected for completed events.
- Booking is rejected for cancelled events.
- Booking is rejected when available seats are zero.
- Use controlled server time for exact timestamp boundary tests.

**5. Price Snapshot**
- Unit price is taken from the event on the server.
- Total price is calculated as `unit_price × ticket_count`.
- Client-supplied price or total-price fields cannot override server calculations.
- Later event price changes must not alter an existing booking's recorded unit price or total price.

**6. Idempotency Protection**

Follow the finalized idempotency contract:

- A unique idempotency key is required for each checkout attempt.
- Same key + same payload: return the original booking result without creating another booking or deducting seats again.
- Same key + different payload: reject with the established conflict/validation response.
- Simultaneous requests using the same key must result in only one booking and one inventory deduction.
- Different keys represent different checkout attempts and follow normal booking rules.

**7. Atomicity and Concurrency**
- Booking creation, seat deduction, and idempotency record creation must execute within one MongoDB transaction.
- If any operation fails, the transaction must roll back.
- Concurrent booking requests must not oversell available seats.
- Available seats must never become negative.
- Event cancellation or other eligibility changes must not allow an invalid booking to succeed.

**8. Error Handling**
- Invalid event IDs follow existing validation conventions.
- Non-existent events return the established not-found response.
- Business-rule violations use existing error conventions.
- Duplicate idempotency keys follow the finalized idempotency rules.
- Unexpected database and transaction errors must not expose internal details.

### Important Instructions

1. Inspect the finalized Event Design document, official assessment, Event and Booking schemas, existing idempotency implementation, and current integration tests before writing tests.
2. Use the exact request field names, idempotency-key header, response structure, status codes, and error conventions already established by the project.
3. The official assessment uses a `tickets` request field. Verify this against the committed API contract before writing tests.
4. Do not invent additional business rules or silently change finalized decisions.
5. Follow the existing integration-testing approach using the real Express app and test database.
6. Use the existing MongoDB replica-set transaction setup.
7. Use realistic event and user fixtures.
8. Do not mock the database or business logic.
9. Do not modify existing tests to make new tests pass.

### Strict TDD Boundary

This is **RED phase only**.

1. Write the Ticket Booking integration tests.
2. Run the relevant test suite.
3. Confirm the new tests fail because the endpoint or expected behaviour is not implemented.
4. Confirm existing Authentication and Event Management tests remain passing.
5. Report failing test names and reasons.

**Do not:**
- Implement production code.
- Begin GREEN or REFACTOR.
- Start another Booking API.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Stop after completing RED and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 02 / 22 — Ticket Booking API — GREEN Phase                            -->
<!-- ============================================================================ -->

<a id="prompt-02"></a>

> **PROMPT 02 / 22 — Ticket Booking API — GREEN Phase**

## Task: Ticket Booking API — GREEN Phase Only

The RED phase for `POST /api/events/:id/book` is complete and committed. Implement the minimum production code required to make the committed tests pass.

### Objective
Implement the authenticated USER ticket-booking API while preserving booking integrity, seat inventory, price snapshots, and idempotency guarantees.

### Implementation Requirements

**1. Authorization**
- Allow only authenticated users with the `USER` role.
- Guests must receive 401.
- Authenticated ADMIN accounts must receive 403.
- Reuse existing `authenticate` and `authorize` middleware.
- Do not duplicate authentication or role-checking logic.

**2. Request Validation**
- Validate the event ID using existing validation conventions.
- Validate the ticket quantity using the exact request field established in the committed tests and API contract.
- Ticket quantity must be an integer greater than or equal to 1.
- Reject missing, zero, negative, decimal, non-numeric, and invalid quantities.
- Reject quantities exceeding currently available seats.
- Ensure invalid requests do not change inventory.

**3. Event Booking Eligibility**
- Retrieve the event and return the established not-found response if it does not exist.
- Allow booking only when administrative status is `PUBLISHED`.
- Allow booking strictly before `start_time`.
- Reject booking at or after `start_time`.
- Reject completed, cancelled, and sold-out events.
- Use server-side UTC time for all eligibility decisions.

**4. Booking Record and Price Snapshot**

Create a booking containing:
- User reference.
- Event reference.
- Ticket count.
- Unit price recorded at booking time.
- Total price calculated by the backend.
- Server-generated UTC booking timestamp.
- Initial status `CONFIRMED`.

Additional requirements:
- Calculate total price as `unit_price × ticket_count`.
- Never trust client-supplied unit price or total price.
- Preserve existing booking price snapshots when event prices change.
- Return the expected booking information using the existing response envelope:
  `{ success, message, data }`
- Never expose sensitive user information.

**5. Idempotency Protection**

Implement the exact idempotency contract defined by the committed tests and finalized architecture:

- Same key + same payload: return the original booking result without creating another booking or deducting seats again.
- Same key + different payload: reject using the established conflict/validation response.
- Simultaneous requests using the same key must create only one booking and perform only one inventory deduction.
- Different keys represent separate checkout attempts.
- Reuse existing idempotency schema, indexes, and utilities wherever available.
- Ensure idempotency-key enforcement is atomic.

**6. Atomicity and Concurrency**

Execute the following operations inside one MongoDB transaction:

1. Validate current event eligibility and inventory.
2. Atomically reserve the requested seats.
3. Create the booking record.
4. Create or persist the idempotency record.

Requirements:
- If any operation fails, roll back the entire transaction.
- Prevent overselling under concurrent booking requests.
- Available seats must never become negative.
- Do not allow bookings to succeed after event cancellation.
- Follow the existing MongoDB replica-set transaction setup.
- Avoid duplicating transaction-management logic.

**7. Architecture**

Follow the existing layered architecture:

- Route: endpoint registration and middleware.
- Controller: HTTP request/response coordination.
- Service: booking business rules and orchestration.
- Repository: database operations.
- Reuse existing validation, transaction, response, and error-handling utilities.

### Validation

- Run all committed Ticket Booking API tests.
- Run Event Cancellation and Event Management tests.
- Run Authentication and Authorization tests.
- Run relevant schema, index, and transaction tests.
- Confirm all previously passing tests remain passing.
- Do not modify or weaken committed tests to make the implementation pass.

### Strict TDD Boundary

This is **GREEN phase only**.

**Do not:**
- Add new test cases.
- Refactor existing implementation.
- Start another Booking API.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Implement only what is necessary to pass the committed tests.

When finished, report:
- Files created or modified.
- Implementation summary.
- Idempotency implementation.
- Transaction and concurrency handling.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval before proceeding to REFACTOR.**

---

<!-- ============================================================================ -->
<!-- PROMPT 03 / 22 — Ticket Booking API — REFACTOR Phase                         -->
<!-- ============================================================================ -->

<a id="prompt-03"></a>

> **PROMPT 03 / 22 — Ticket Booking API — REFACTOR Phase**

### Task: REFACTOR — Ticket Booking API

Refactor the implementation of `POST /api/events/:id/book` while preserving all existing functionality and passing tests.

**Strict scope:**
- Refactor only the ticket-booking API and the directly related code.
- Inspect the existing implementation, tests, schemas, services, middleware, and project conventions before making changes.
- Improve separation of responsibilities across route, controller, service, model, and utility layers according to the existing architecture.
- Remove duplicated logic and unnecessary complexity.
- Improve naming, readability, consistency, and error handling.
- Keep booking, inventory decrement, and idempotency handling transactionally safe.
- Preserve atomic inventory updates and prevent overselling under concurrent requests.
- Preserve price snapshots and idempotency behaviour.
- Keep authentication, authorization, validation, and response formats unchanged.

**TDD phase restriction:**
- This is REFACTOR only.
- Do not add new features or business rules.
- Do not modify or delete existing tests just to make them pass.
- Do not start another API or implementation task.
- Run the relevant existing tests after refactoring and ensure they still pass.
- If you discover a genuine issue requiring behaviour changes, report it instead of silently expanding scope.

**Git restrictions:**
- Do not create commits.
- Do not run `git commit`.
- Do not switch branches.
- Leave all changes for my manual review and commit.

At the end, report:
1. Files changed.
2. Refactoring performed.
3. Tests executed and their results.
4. Any concerns or remaining technical debt.

Stop after completing this REFACTOR phase and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 04 / 22 — GET /api/bookings/me — RED Phase                            -->
<!-- ============================================================================ -->

<a id="prompt-04"></a>

> **PROMPT 04 / 22 — GET /api/bookings/me — RED Phase**

### Task: RED — GET /api/bookings/me

Implement the RED phase for the endpoint:

`GET /api/bookings/me`

**Before starting:**
- Inspect the existing API contract, booking schema, authentication middleware, authorization middleware, test setup, and project conventions.
- Follow existing field names, response envelopes, status codes, and test patterns.
- Do not invent new query parameters or response fields.

**Write integration tests using the existing Jest + Supertest + MongoDB setup.**

Cover these behaviours:

1. **Authentication and authorization**
   - Guest request is rejected with `401`.
   - Authenticated `USER` can access their booking history.
   - `ADMIN` access follows the finalized role policy and existing API contract; do not assume admins can view personal booking history.

2. **Booking history**
   - Return bookings belonging to the authenticated user only.
   - Do not expose another user's bookings.
   - Return an appropriate successful response when the user has no bookings.
   - Include the booking details defined in the existing API contract.
   - Preserve booking status, including `CONFIRMED` and `CANCELLED`.
   - Preserve booking price snapshots; do not use the event's current price as the historical booking price.
   - Ensure cancelled bookings and their refund information are represented according to the existing schema and contract.

3. **Data isolation**
   - Create bookings for multiple users in test setup.
   - Verify that each user receives only their own records.
   - Verify that sensitive information, such as password hashes or unrelated user data, is not exposed.

4. **Query behaviour**
   - Test pagination, sorting, or filtering only if these are already defined in the agreed API contract.
   - Do not introduce new query parameters or behaviour.

**RED phase restrictions:**
- Write or update only the relevant tests and necessary test fixtures.
- Do not implement controllers, services, routes, or production logic.
- Do not modify existing production code to make tests pass.
- Do not weaken or delete existing tests.
- Run the relevant test suite and confirm that the new tests fail for the expected reasons.
- If the existing contract leaves a behaviour unclear, report the ambiguity instead of inventing a rule.

**Git restrictions:**
- Do not commit.
- Do not run `git commit`.
- Do not switch branches.

At the end, report:
1. Test files created or modified.
2. Scenarios covered.
3. Test execution results, distinguishing expected failures from unexpected errors.
4. Any contract ambiguities.

Stop after completing RED. Wait for my approval before implementing GREEN.

---

<!-- ============================================================================ -->
<!-- PROMPT 05 / 22 — GET /api/bookings/me — GREEN Phase                          -->
<!-- ============================================================================ -->

<a id="prompt-05"></a>

> **PROMPT 05 / 22 — GET /api/bookings/me — GREEN Phase**

### Task: GREEN — GET /api/bookings/me

Implement the endpoint:

`GET /api/bookings/me`

**Before implementation:**
- Inspect the committed RED tests and understand every expected behaviour.
- Review the existing booking schema, authentication and authorization middleware, route/controller/service structure, and API response conventions.
- Follow the existing contract exactly. Do not introduce new response fields, query parameters, or business rules.

**Implementation requirements:**

1. **Route and access control**
   - Implement the endpoint using the existing routing conventions.
   - Apply the existing authentication middleware.
   - Apply the role authorization required by the finalized API contract and committed tests.
   - Never accept a user ID from the request to determine whose bookings to return.

2. **Booking retrieval**
   - Retrieve bookings using the authenticated user's identity from `req.user`.
   - Return only that user's bookings.
   - Return a successful response with an appropriate empty result when no bookings exist.
   - Include the booking information required by the existing API contract and tests.
   - Preserve booking statuses such as `CONFIRMED` and `CANCELLED`.
   - Return historical price snapshots from the booking records, not the event's current ticket price.
   - Preserve cancellation and refund information according to the existing schema.

3. **Data protection**
   - Do not expose password hashes or unrelated sensitive user information.
   - Do not allow users to access another user's booking history.
   - Follow existing response serialization and error-handling conventions.

4. **Query behaviour**
   - Implement pagination, sorting, or filtering only if already required by the committed tests and agreed API contract.
   - Do not add speculative functionality.

**GREEN phase restrictions:**
- Implement only the production code needed for this endpoint.
- Do not refactor unrelated modules.
- Do not modify or weaken committed tests to make them pass.
- Do not begin the booking cancellation API or admin booking-audit API.
- Run the relevant tests and fix implementation issues until the committed tests pass.
- If a test conflicts with the established contract, report the conflict rather than silently changing the test.

**Git restrictions:**
- Do not commit.
- Do not run `git commit`.
- Do not switch branches.

At the end, report:
1. Production files created or modified.
2. Implementation summary.
3. Tests executed and their results.
4. Any remaining concerns.

Stop after completing GREEN and wait for my approval before starting REFACTOR.

---

<!-- ============================================================================ -->
<!-- PROMPT 06 / 22 — GET /api/bookings/me — REFACTOR Phase                       -->
<!-- ============================================================================ -->

<a id="prompt-06"></a>

> **PROMPT 06 / 22 — GET /api/bookings/me — REFACTOR Phase**

### Task: REFACTOR — GET /api/bookings/me

Refactor the implementation of:

`GET /api/bookings/me`

**Before starting:**
- Inspect the existing implementation, committed tests, booking schema, middleware, and project architecture.
- Identify the responsibilities of the route, controller, service, and data-access layers.

**Refactoring requirements:**
1. Improve separation of responsibilities according to the existing architecture.
2. Remove duplicated or unnecessary logic.
3. Improve naming, readability, consistency, and maintainability.
4. Keep user-specific booking retrieval based exclusively on the authenticated user's identity.
5. Preserve authorization and data isolation.
6. Preserve historical booking price snapshots, booking statuses, and cancellation/refund information.
7. Preserve the existing API response format and error-handling behaviour.
8. Keep any existing pagination, sorting, or filtering behaviour unchanged.

**TDD phase restrictions:**
- This is REFACTOR only.
- Do not add features or new business rules.
- Do not modify or delete existing tests to make them pass.
- Do not begin another API.
- Run the relevant existing tests after refactoring and ensure they still pass.
- If you discover a genuine behaviour issue, report it instead of silently expanding scope.

**Git restrictions:**
- Do not commit.
- Do not run `git commit`.
- Do not switch branches.

At the end, report:
1. Files changed.
2. Refactoring performed.
3. Tests executed and results.
4. Remaining concerns or technical debt.

Stop after completing this REFACTOR phase and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 07 / 22 — Cancel Booking API — RED Phase                              -->
<!-- ============================================================================ -->

<a id="prompt-07"></a>

> **PROMPT 07 / 22 — Cancel Booking API — RED Phase**

### Task: RED — Cancel Booking API

Implement the RED phase for:

`POST /api/bookings/:id/cancel`

**Before starting:**
- Inspect the finalized event business rules, API contract, booking schema, existing booking tests, authentication and authorization middleware, and MongoDB transaction setup.
- Follow existing field names, response formats, status codes, and project conventions.
- Do not invent request fields or new business rules.

**Write integration tests using the existing Jest + Supertest + MongoDB setup.**

Cover the following scenarios:

**1. Authentication and authorization**
- Guest request is rejected with `401`.
- Authenticated `USER` can cancel their own eligible booking.
- `ADMIN` access follows the finalized role policy and existing contract; do not assume admins can cancel users' bookings.

**2. Booking ownership**
- A user can cancel their own booking.
- A user cannot cancel another user's booking.
- Verify the expected authorization response using the existing contract.

**3. Cancellation eligibility**
- Only a `CONFIRMED` booking can be cancelled.
- An already `CANCELLED` booking cannot be cancelled again.
- Cancellation is allowed only strictly before the event's `start_time`.
- Cancellation at or after the event start time is rejected.
- Missing or invalid booking IDs follow the existing error conventions.

**4. Booking and inventory updates**
- Successful cancellation changes the booking status to `CANCELLED`.
- Restore the exact `ticket_count` from the cancelled booking to the event's `available_seats`.
- Do not change total event capacity.
- Do not restore inventory when cancellation fails.
- Do not allow repeated cancellation to restore seats more than once.

**5. Transactional consistency**
- Booking cancellation and inventory restoration must be atomic.
- If either operation fails, neither change should persist.
- Verify behaviour under concurrent cancellation attempts so inventory is restored only once.

**6. Historical and refund information**
- Preserve the original booking price snapshot and total price.
- Preserve the cancellation/refund fields and simulated refund status according to the finalized schema and business rules.
- Do not implement actual payment or refund processing.

**RED phase restrictions:**
- Write or update only the relevant tests and necessary test fixtures.
- Do not implement or modify production routes, controllers, services, models, or middleware.
- Do not weaken or delete existing tests.
- Run the relevant tests and confirm the new tests fail for the expected reasons.
- If the existing contract does not define a detail, report the ambiguity instead of inventing a rule.

**Git restrictions:**
- Do not commit.
- Do not run `git commit`.
- Do not switch branches.

At the end, report:
1. Test files created or modified.
2. Scenarios covered.
3. Test execution results, distinguishing expected failures from unexpected errors.
4. Any contract ambiguities.

Stop after completing RED. Wait for my approval before implementing GREEN.

---

<!-- ============================================================================ -->
<!-- PROMPT 08 / 22 — Cancel Booking API — GREEN Phase                            -->
<!-- ============================================================================ -->

<a id="prompt-08"></a>

> **PROMPT 08 / 22 — Cancel Booking API — GREEN Phase**

### Task: GREEN — Cancel Booking API

Implement:

`POST /api/bookings/:id/cancel`

**Before implementation:**
- Inspect the committed RED tests, finalized business rules, booking and event schemas, existing services/controllers, authentication and authorization middleware, and MongoDB transaction setup.
- Follow the existing API contract, response envelope, field names, and status codes exactly.
- Do not invent additional business rules.

**Implementation requirements:**

1. **Route and access control**
   - Register the cancellation endpoint using existing route conventions.
   - Require authentication and the appropriate role authorization.
   - Enforce booking ownership using the authenticated user's identity.
   - Never trust a user ID supplied in the request.

2. **Cancellation eligibility**
   - Allow cancellation only for a `CONFIRMED` booking.
   - Allow cancellation strictly before the event's `start_time`.
   - Reject cancellation at or after the event start time.
   - Reject repeated cancellation of an already `CANCELLED` booking.
   - Handle invalid and nonexistent booking IDs using existing error conventions.

3. **Booking and inventory updates**
   - Change the booking status to `CANCELLED`.
   - Restore the exact number of tickets from the booking's `ticket_count` to the event's `available_seats`.
   - Do not change total event capacity.
   - Ensure inventory is restored exactly once, including under concurrent cancellation attempts.

4. **Transactional consistency**
   - Perform the booking status update and inventory restoration atomically using the existing MongoDB transaction approach.
   - If either operation fails, roll back both changes.
   - Do not introduce a non-transactional fallback that could leave booking and inventory inconsistent.

5. **Historical and refund information**
   - Preserve the original unit-price and total-price snapshots.
   - Preserve cancellation and simulated refund fields according to the existing schema and committed tests.
   - Do not implement real payment processing or external refund integration.

**GREEN phase restrictions:**
- Implement only the production code required for this endpoint.
- Do not refactor unrelated modules.
- Do not modify or weaken committed tests to make them pass.
- Do not start the admin booking-audit API.
- Run the relevant tests and fix implementation issues until the committed tests pass.
- If a test conflicts with the finalized business rules, report the conflict instead of silently changing the test.

**Git restrictions:**
- Do not commit.
- Do not run `git commit`.
- Do not switch branches.

At the end, report:
1. Production files created or modified.
2. Implementation summary.
3. Tests executed and results.
4. Any remaining concerns.

Stop after completing GREEN and wait for my approval before starting REFACTOR.

---

<!-- ============================================================================ -->
<!-- PROMPT 09 / 22 — Booking Cancellation API — REFACTOR Phase                   -->
<!-- ============================================================================ -->

<a id="prompt-09"></a>

> **PROMPT 09 / 22 — Booking Cancellation API — REFACTOR Phase**

### Task: REFACTOR — Booking Cancellation API

Refactor:

`POST /api/bookings/:id/cancel`

**Before starting:**
- Inspect the existing implementation, committed tests, booking and event schemas, middleware, services, and transaction handling.
- Follow the established project architecture and coding conventions.

**Refactoring requirements:**

1. Improve separation of responsibilities across routes, controllers, services, and data-access logic.
2. Remove duplicated or unnecessary logic.
3. Improve naming, readability, consistency, and maintainability.
4. Keep authentication, role authorization, and booking ownership checks unchanged.
5. Preserve cancellation eligibility rules:
   - Only `CONFIRMED` bookings can be cancelled.
   - Cancellation is allowed strictly before the event's `start_time`.
   - Repeated cancellation must remain rejected.
6. Preserve atomic booking-status updates and inventory restoration.
7. Ensure concurrent cancellation attempts cannot restore inventory more than once.
8. Preserve historical price snapshots and existing cancellation/refund fields.
9. Keep response formats, status codes, and error-handling behaviour unchanged.

**TDD phase restrictions:**
- This is REFACTOR only.
- Do not add features or new business rules.
- Do not modify or delete existing tests to make them pass.
- Do not begin the admin booking-audit API.
- Run the relevant existing tests after refactoring and ensure they still pass.
- If you discover a genuine behaviour issue, report it rather than silently expanding scope.

**Git restrictions:**
- Do not commit.
- Do not run `git commit`.
- Do not switch branches.

At the end, report:
1. Files changed.
2. Refactoring performed.
3. Tests executed and results.
4. Remaining concerns or technical debt.

Stop after completing this REFACTOR phase and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 10 / 22 — Admin Event Booking Audit API — RED Phase                   -->
<!-- ============================================================================ -->

<a id="prompt-10"></a>

> **PROMPT 10 / 22 — Admin Event Booking Audit API — RED Phase**

### Task: RED — Admin Event Booking Audit API

Implement the RED phase for:

`GET /api/admin/events/:id/bookings`

**Before starting:**
- Inspect the finalized architecture, API contract, booking and event schemas, existing integration tests, authentication and authorization middleware, and test conventions.
- Follow existing response formats, field names, status codes, and project conventions.
- Do not invent new query parameters or response fields.

**Write integration tests using the existing Jest + Supertest + MongoDB setup.**

Cover these scenarios:

**1. Authentication and authorization**
- Guest request is rejected with `401`.
- Authenticated `USER` request is rejected with `403`.
- Authenticated `ADMIN` can access the booking audit endpoint.

**2. Event validation**
- A valid event ID returns its booking records.
- Invalid event ID follows existing validation and error conventions.
- Nonexistent event ID returns the expected not-found response.
- An event with no bookings returns a successful empty result.

**3. Booking records**
- Return bookings associated with the requested event only.
- Include both `CONFIRMED` and `CANCELLED` bookings.
- Preserve historical `unit_price` and `total_price` snapshots.
- Include ticket count, booking status, booking timestamp, and cancellation/refund information where defined by the existing contract.
- Do not substitute the event's current price for historical booking prices.
- Ensure bookings belonging to other events are never included.

**4. Data isolation and privacy**
- Verify that the endpoint returns only records for the requested event.
- Do not expose password hashes or unnecessary sensitive user information.
- Include only the user information explicitly permitted by the existing API contract.

**5. Query behaviour**
- Test pagination, sorting, or filtering only if already defined in the agreed API contract.
- Do not introduce new query parameters or behaviour.

**RED phase restrictions:**
- Write or update only relevant tests and necessary test fixtures.
- Do not implement or modify production routes, controllers, services, models, or middleware.
- Do not weaken or delete existing tests.
- Run the relevant tests and confirm new tests fail for the expected reasons.
- Report any ambiguity in the existing contract instead of inventing a rule.

**Git restrictions:**
- Do not commit.
- Do not run `git commit`.
- Do not switch branches.

At the end, report:
1. Test files created or modified.
2. Scenarios covered.
3. Test execution results, distinguishing expected failures from unexpected errors.
4. Any contract ambiguities.

Stop after completing RED. Wait for my approval before implementing GREEN.

---

<!-- ============================================================================ -->
<!-- PROMPT 11 / 22 — Admin Event Booking Audit API — GREEN Phase                 -->
<!-- ============================================================================ -->

<a id="prompt-11"></a>

> **PROMPT 11 / 22 — Admin Event Booking Audit API — GREEN Phase**

### Task: GREEN — Admin Event Booking Audit API

Implement:

`GET /api/admin/events/:id/bookings`

**Before implementation:**
- Inspect the committed RED tests, API contract, booking and event schemas, existing route/controller/service structure, authentication and authorization middleware, and response conventions.
- Follow the committed tests and existing architecture exactly.
- Do not invent new response fields, query parameters, or business rules.

**Implementation requirements:**

1. **Route and access control**
   - Register the endpoint using existing route conventions.
   - Require authentication.
   - Restrict access to the `ADMIN` role using the existing authorization middleware.
   - Reject guests with `401` and authenticated `USER` accounts with `403`, as defined by the tests.

2. **Event validation**
   - Validate the event ID using existing validation conventions.
   - Return the established not-found response when the event does not exist.
   - Handle events with no bookings as a successful empty result.

3. **Booking retrieval**
   - Retrieve bookings associated exclusively with the requested event.
   - Include both `CONFIRMED` and `CANCELLED` bookings.
   - Include the booking details required by the existing contract and committed tests, such as ticket count, status, booking timestamp, and cancellation/refund information.
   - Preserve historical `unit_price` and `total_price` snapshots.
   - Never substitute the event's current ticket price for the historical booking price.

4. **Data protection**
   - Do not expose password hashes or unnecessary sensitive user information.
   - Return only user information permitted by the existing API contract.
   - Do not include bookings from other events.

5. **Query behaviour**
   - Implement pagination, sorting, or filtering only if explicitly required by the existing contract and committed tests.
   - Do not introduce speculative query parameters.

**GREEN phase restrictions:**
- Implement only the production code needed for this endpoint.
- Do not refactor unrelated modules.
- Do not modify or weaken committed tests to make them pass.
- Do not start unrelated frontend or backend functionality.
- Run the relevant tests and fix implementation issues until the committed tests pass.
- If a test conflicts with the established contract, report the conflict rather than silently changing the test.

**Git restrictions:**
- Do not commit.
- Do not run `git commit`.
- Do not switch branches.

At the end, report:
1. Production files created or modified.
2. Implementation summary.
3. Tests executed and results.
4. Any remaining concerns.

Stop after completing GREEN and wait for my approval before starting REFACTOR.

---

<!-- ============================================================================ -->
<!-- PROMPT 12 / 22 — Admin Event Booking Audit API — REFACTOR Phase              -->
<!-- ============================================================================ -->

<a id="prompt-12"></a>

> **PROMPT 12 / 22 — Admin Event Booking Audit API — REFACTOR Phase**

### Task: REFACTOR — Admin Event Booking Audit API

Refactor:

`GET /api/admin/events/:id/bookings`

**Before starting:**
- Inspect the existing implementation, committed tests, booking and event schemas, authentication and authorization middleware, and project architecture.
- Follow the established route, controller, service, and data-access conventions.

**Refactoring requirements:**

1. Improve separation of responsibilities across routes, controllers, services, and data-access logic.
2. Remove duplicated or unnecessary logic.
3. Improve naming, readability, consistency, and maintainability.
4. Preserve authentication and `ADMIN`-only authorization.
5. Preserve event ID validation and not-found behaviour.
6. Ensure only bookings belonging to the requested event are returned.
7. Preserve both `CONFIRMED` and `CANCELLED` booking records.
8. Preserve historical price snapshots, ticket counts, timestamps, and cancellation/refund information.
9. Preserve existing privacy protections and response serialization.
10. Keep existing pagination, sorting, filtering, status codes, and response format unchanged.

**TDD phase restrictions:**
- This is REFACTOR only.
- Do not add features or new business rules.
- Do not modify or delete existing tests to make them pass.
- Do not refactor unrelated modules.
- Run the relevant existing tests after refactoring and ensure they still pass.
- If you discover a genuine behaviour issue, report it instead of silently expanding scope.

**Git restrictions:**
- Do not commit.
- Do not run `git commit`.
- Do not switch branches.

At the end, report:
1. Files changed.
2. Refactoring performed.
3. Tests executed and results.
4. Remaining concerns or technical debt.

Stop after completing this REFACTOR phase and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 13 / 22 — Complete Backend Integration Audit                          -->
<!-- ============================================================================ -->

<a id="prompt-13"></a>

> **PROMPT 13 / 22 — Complete Backend Integration Audit**

# Task: Complete Backend Integration Audit

Perform a comprehensive integration review of the Event Ticket Booking System backend.

This is an AUDIT ONLY task. Do not implement fixes or modify production code.

## 1. Project architecture

Inspect the complete backend folder structure and verify:

- Routes, controllers, services, models, middleware, utilities, and configuration have clear responsibilities.
- Module boundaries are consistent.
- Imports and exports are correct.
- No circular dependencies or unnecessary duplication exist.
- Naming conventions and error-handling patterns are consistent.

## 2. API integration — all 14 endpoints

Review all implemented endpoints together.

### Authentication — 2 APIs
- POST `/api/auth/register`
- POST `/api/auth/login`

### Event Management — 8 APIs
- GET `/api/events`
- GET `/api/events/search`
- GET `/api/events/:id`
- POST `/api/events`
- PUT `/api/events/:id`
- POST `/api/events/:id/add-seats`
- POST `/api/events/:id/cancel`
- DELETE `/api/events/:id`

### Booking Management — 4 APIs
- POST `/api/events/:id/book`
- GET `/api/bookings/me`
- POST `/api/bookings/:id/cancel`
- GET `/api/admin/events/:id/bookings`

Verify:

- All routes are registered correctly.
- Route ordering does not cause conflicts.
- Middleware is applied consistently.
- Request and response formats follow the agreed API contract.
- HTTP status codes and error responses are consistent.
- No endpoint has been accidentally omitted or duplicated.

## 3. Authentication and security boundaries

Verify the complete security flow:

- Password hashing and login verification.
- JWT generation, expiry, and verification.
- Current-user loading from the database.
- Inactive-account rejection.
- Separation of authentication and authorization.
- USER and ADMIN role enforcement.
- Public registration cannot create ADMIN accounts.
- Admin seeding is environment-based and idempotent.
- No sensitive credentials or password hashes appear in responses or logs.
- Request validation, rate limiting, Helmet, and CORS configuration.
- No user can access another user's bookings.

Check every endpoint against the intended access-control matrix.

## 4. Event and booking business-rule consistency

Review the interaction between event management and booking management.

Pay particular attention to:

- Event lifecycle and visibility.
- Upcoming, LIVE, completed, and cancelled event handling.
- Sold-out event visibility.
- Event capacity and available-seat consistency.
- Capacity reductions versus existing confirmed bookings.
- Adding seats to an event.
- Event cancellation and booking cancellation.
- Prevention of event deletion when lifetime bookings exist.
- Historical booking price snapshots.
- Simulated refund status and cancellation information.

Identify any contradictory rules between modules.

## 5. MongoDB and transaction integrity

Review:

- MongoDB transaction usage.
- Replica-set requirements.
- Booking creation and inventory decrement atomicity.
- Idempotency record consistency.
- Concurrent booking prevention and overselling protection.
- Concurrent booking cancellation protection.
- Event cancellation and booking status consistency.
- Event deletion versus concurrent booking creation.
- Unique indexes and database initialization.
- Transaction rollback behaviour.

Do not assume a transaction is safe merely because a session is passed. Inspect how reads, writes, and conditional updates are actually performed.

## 6. Test suite review

Inspect the complete test suite.

Verify:

- Integration tests use the actual Express application and test database.
- Authentication and authorization boundaries are covered.
- Important business-rule edge cases are covered.
- Tests do not depend on execution order.
- Database cleanup is reliable.
- Tests do not mock away the business logic they are intended to verify.
- Concurrency and transaction tests meaningfully validate the intended behaviour.

Run the complete backend test suite and report the results.

## 7. Final audit report

Prepare a structured report with these sections:

1. Executive summary.
2. Architecture findings.
3. API integration findings — all 14 endpoints.
4. Authentication and authorization findings.
5. Business-rule consistency findings.
6. Database and transaction findings.
7. Test coverage and execution results.
8. Critical issues.
9. High-priority issues.
10. Medium and low-priority improvements.
11. Recommended remediation order.
12. Backend readiness assessment before frontend development.

For every finding, include:
- Severity: Critical / High / Medium / Low.
- Relevant file and function, where applicable.
- What is wrong or potentially wrong.
- Why it matters.
- Recommended correction.

Clearly distinguish verified defects from potential risks and missing test coverage.

## Strict restrictions

- Do not modify production code.
- Do not modify or delete tests.
- Do not install or remove dependencies.
- Do not change environment configuration.
- Do not switch Git branches.
- Do not create commits.
- Do not run `git commit`.

You may run existing tests and non-destructive inspection commands.

Stop after producing the complete audit report. Wait for my approval before implementing any fixes.

---

<!-- ============================================================================ -->
<!-- PROMPT 14 / 22 — Backend Security Hardening — RED Phase                      -->
<!-- ============================================================================ -->

<a id="prompt-14"></a>

> **PROMPT 14 / 22 — Backend Security Hardening — RED Phase**

# Task: RED — Backend Security Hardening

We are addressing the four high-priority security findings identified in the backend integration audit.

This task is strictly the RED phase of TDD. Write failing tests only. Do not implement production code.

## Step 1: Inspect existing implementation

Before writing tests, inspect:

- `src/app.js`
- `src/server.js`
- `src/config/env.js`
- `.env.example`
- `package.json`
- Existing authentication tests.
- Existing application and server startup tests, if available.
- Existing MongoDB connection and health-check implementation.

Understand the existing architecture and test conventions before making changes.

## Step 2: Helmet security headers

Write integration tests verifying:

- Standard Helmet security headers are present in application responses.
- `X-Powered-By` is not exposed.
- Security headers are applied consistently to API responses, including error responses.

Follow the project's existing app testing approach.

## Step 3: Rate limiting

Write tests for the intended rate-limiting behaviour:

- Authentication endpoints have request limits.
- Excessive login attempts receive HTTP `429`.
- Excessive registration requests receive HTTP `429`.
- Rate-limit responses follow the established API error-response format.
- Limits are configurable or clearly defined.
- Tests remain deterministic and isolated from unrelated test suites.

Also consider booking and other write endpoints, but follow a clearly defined security policy rather than applying arbitrary limits.

Ensure test configuration does not create flaky failures.

## Step 4: JWT expiry policy

Write tests verifying:

- The default JWT expiration is `1h`.
- An explicitly configured `JWT_EXPIRES_IN` value is respected.
- The example environment configuration documents the correct one-hour default.
- Existing JWT generation and verification behaviour remains compatible.

## Step 5: Fail-fast startup configuration

Write tests verifying:

- Production startup fails when `MONGODB_URI` is missing.
- Production startup fails when `JWT_SECRET` is missing.
- The server does not begin listening when required configuration is invalid.
- Database connection failures prevent the application from being reported as ready.
- Test environments can still use their existing isolated test configuration.
- Missing optional configuration does not unnecessarily prevent startup.

## Step 6: Health-check readiness

Write tests verifying:

- Health checks distinguish application availability from database readiness.
- An unavailable database is not reported as fully healthy.
- A healthy database produces the expected ready response.
- Response formats follow the existing API conventions.

## RED phase restrictions

- Write or modify tests only.
- Do not implement Helmet or install dependencies.
- Do not add rate-limiting middleware.
- Do not change JWT defaults.
- Do not modify server startup or environment validation.
- Do not change production configuration.
- Do not weaken or delete existing tests.
- Run the relevant tests and demonstrate expected failures.
- If a test requires a dependency that is not installed, report it; do not install it during RED.

## Git restrictions

- Do not commit.
- Do not execute `git commit`.
- Do not switch branches.

## Final report

Provide:

1. Test files created or modified.
2. Test scenarios added under each of the four findings.
3. Test execution results.
4. Expected failures versus unexpected errors.
5. Any design decisions or ambiguities requiring approval.

Stop immediately after completing RED. Wait for my approval before proceeding to GREEN.

---

<!-- ============================================================================ -->
<!-- PROMPT 15 / 22 — Backend Security Hardening — GREEN Phase                    -->
<!-- ============================================================================ -->

<a id="prompt-15"></a>

> **PROMPT 15 / 22 — Backend Security Hardening — GREEN Phase**

# Task: GREEN — Backend Security Hardening

Implement the security and startup improvements identified in the backend audit.

This is strictly the GREEN phase. Make only the changes required to pass the committed RED tests.

## Step 1: Helmet

- Install `helmet` as a production dependency.
- Configure `helmet()` globally in `src/app.js`.
- Ensure security headers are applied consistently to successful and error responses.
- Ensure `X-Powered-By` is not exposed.
- Follow existing application middleware ordering.

## Step 2: Rate limiting

- Install `express-rate-limit` as a production dependency.
- Implement rate limiting for authentication endpoints, especially login and registration.
- Apply appropriate limits to sensitive write operations according to the committed tests.
- Return HTTP `429` using the project's established API error-response format.
- Keep limits configurable where appropriate.
- Ensure test execution remains deterministic without weakening production protections.
- If the application is deployed behind a reverse proxy, configure proxy trust only according to the actual deployment topology. Do not blindly enable `trust proxy`.

## Step 3: JWT expiry

- Change the default JWT expiration in `src/config/env.js` from `1d` to `1h`.
- Update `.env.example` to document `JWT_EXPIRES_IN=1h`.
- Preserve explicitly configured expiration values.
- Do not change JWT signing or verification behaviour unnecessarily.

## Step 4: Fail-fast configuration validation

- Validate required production configuration before starting the HTTP server.
- Fail startup when `MONGODB_URI` is missing.
- Fail startup when `JWT_SECRET` is missing or invalid.
- Do not allow a production server to start listening when its database connection fails.
- Preserve the existing test-environment configuration and test isolation.
- Avoid logging secrets or credential values.

## Step 5: Database readiness and health check

- Update the existing health-check implementation to distinguish application liveness from database readiness, following the committed tests.
- A database connection failure must not be reported as fully ready.
- Preserve existing response conventions wherever possible.
- Ensure readiness reflects the actual MongoDB connection state.

## Implementation restrictions

- Follow the existing architecture and coding conventions.
- Do not modify or weaken committed RED tests.
- Do not refactor unrelated modules.
- Do not introduce additional security features beyond the committed tests and agreed requirements.
- Do not change the business logic of the 14 APIs.
- Run the relevant tests and fix implementation issues until they pass.
- Run lint after implementation.

## Git restrictions

- Do not commit.
- Do not execute `git commit`.
- Do not switch branches.

## Final report

Provide:
1. Dependencies installed.
2. Production files changed.
3. Security improvements implemented.
4. Tests executed and results.
5. Lint results.
6. Remaining concerns.

Stop after completing GREEN. Wait for my approval before starting REFACTOR.

---

<!-- ============================================================================ -->
<!-- PROMPT 16 / 22 — Backend Security Hardening — REFACTOR Phase                 -->
<!-- ============================================================================ -->

<a id="prompt-16"></a>

> **PROMPT 16 / 22 — Backend Security Hardening — REFACTOR Phase**

# Task: REFACTOR — Backend Security Hardening

Refactor the security and startup changes implemented during the GREEN phase.

This is strictly the REFACTOR phase.

## Step 1: Inspect implementation

Review:
- `src/app.js`
- `src/server.js`
- `src/config/env.js`
- Health-check implementation
- Rate-limiting middleware
- JWT configuration
- Relevant tests
- `package.json`

Understand the changes made during GREEN before refactoring.

## Step 2: Refactoring requirements

### Helmet
- Ensure Helmet configuration is centralized and readable.
- Avoid duplicated security-header configuration.
- Preserve all tested security headers.

### Rate limiting
- Keep rate-limit configuration separate from route definitions where appropriate.
- Avoid duplicated limiter configuration.
- Ensure authentication and sensitive write endpoints use the intended limiters.
- Preserve HTTP 429 response format.
- Preserve deterministic test behaviour without weakening production protections.

### JWT configuration
- Keep environment configuration centralized.
- Preserve the `1h` default.
- Preserve explicitly configured expiration values.

### Startup validation
- Keep environment validation separate from server startup logic where appropriate.
- Ensure configuration errors are clear and actionable.
- Preserve fail-fast behaviour for missing required production configuration.
- Never expose secrets in error messages or logs.

### Health and readiness
- Keep liveness and readiness responsibilities clear.
- Avoid unnecessary database checks or duplicated connection-state logic.
- Preserve the tested behaviour when MongoDB is unavailable.

## Step 3: Code quality

- Follow existing architecture and naming conventions.
- Remove unnecessary duplication.
- Improve readability and maintainability.
- Avoid introducing abstractions that do not provide meaningful value.
- Preserve middleware ordering and route behaviour.
- Do not refactor unrelated modules.

## TDD restrictions

- This is REFACTOR only.
- Do not add features or business rules.
- Do not modify or delete committed tests.
- Run the relevant tests and ensure they remain passing.
- Run the complete backend test suite.
- Run ESLint and report results.

## Git restrictions

- Do not commit.
- Do not execute `git commit`.
- Do not switch branches.

## Final report

Provide:
1. Files changed.
2. Refactoring performed.
3. Dependencies and configuration retained.
4. Relevant test results.
5. Complete backend test results.
6. Lint results.
7. Remaining technical debt.

Stop after completing REFACTOR and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 17 / 22 — API Error Consistency — RED Phase                           -->
<!-- ============================================================================ -->

<a id="prompt-17"></a>

> **PROMPT 17 / 22 — API Error Consistency — RED Phase**

# Task: RED — API Error Consistency

Implement the RED phase for three focused API error-handling improvements.

## 1. Inspect existing implementation

Review:
- `src/app.js`
- `src/middleware/errorHandler.js`
- `src/utils/apiResponse.js`
- Existing AppError implementation
- Existing route and validation tests
- Existing MongoDB duplicate-key handling

Follow the existing project conventions.

## 2. Unknown route response

Write integration tests verifying:

- An unknown API route returns HTTP `404`.
- The response follows the established error envelope.
- `success` is `false`.
- The response includes a meaningful message.
- The response does not expose stack traces or internal details.

## 3. Duplicate-key error handling

Write tests verifying:

- Duplicate normalized email produces the established email-conflict response.
- Duplicate event code produces the established event-conflict response.
- Duplicate idempotency key is handled according to the existing booking idempotency contract.
- An unrelated unique-index violation is not incorrectly reported as an email conflict.
- Error responses remain consistent.

Do not invent new error messages or status codes. Follow existing API conventions.

## 4. Invalid MongoDB ObjectId handling

Write integration tests verifying:

- Malformed event IDs return HTTP `400`.
- Malformed booking IDs return HTTP `400`.
- Malformed IDs do not produce HTTP `500`.
- Valid but nonexistent IDs continue returning HTTP `404`.
- Existing endpoint-specific validation behaviour remains unchanged.

## RED restrictions

- Write or modify tests only.
- Do not modify production code.
- Do not change existing business rules.
- Do not weaken or delete existing tests.
- Run the relevant tests and confirm expected failures.
- Do not install dependencies.

## Git restrictions

- Do not commit.
- Do not execute `git commit`.
- Do not switch branches.

## Final report

Provide:
1. Test files changed.
2. Test scenarios added.
3. Expected failures and unexpected errors.
4. Any ambiguities in existing response conventions.

Stop after RED and wait for approval before GREEN.

---

<!-- ============================================================================ -->
<!-- PROMPT 18 / 22 — API Error Consistency — GREEN Phase                         -->
<!-- ============================================================================ -->

<a id="prompt-18"></a>

> **PROMPT 18 / 22 — API Error Consistency — GREEN Phase**

# Task: GREEN — API Error Consistency

Implement the minimum production changes required to pass the committed RED tests.

## 1. Standardize unknown-route responses

In `src/app.js`:

- Update the 404 fallback to use the existing API error-response utility.
- Return HTTP `404`.
- Ensure `success: false` is included.
- Preserve the established response envelope.
- Do not expose internal implementation details.

## 2. Improve duplicate-key error handling

In `src/middleware/errorHandler.js`:

- Inspect MongoDB duplicate-key errors (`11000`).
- Identify the violated unique index using available error metadata.
- Map known violations to their existing endpoint-specific conflict responses:
  - Normalized email → email conflict.
  - Event code → event conflict.
  - Idempotency key → existing idempotency conflict/replay handling.
- Do not assume every duplicate-key error represents a duplicate email.
- Preserve the existing idempotency workflow. Do not interfere with its transaction retry or duplicate-request resolution logic.
- Return a safe, generic conflict response for unknown unique-index violations.

Follow existing response messages and status codes wherever defined by the committed tests and API contract.

## 3. Handle invalid MongoDB ObjectIds

- Add consistent handling for Mongoose `CastError` where appropriate.
- Return HTTP `400` for malformed MongoDB IDs.
- Preserve HTTP `404` for valid but nonexistent IDs.
- Preserve existing endpoint-specific validation behaviour.
- Avoid changing individual controllers unnecessarily if centralized handling solves the problem.

## Implementation restrictions

- Follow the existing architecture.
- Modify only the production files required for these three improvements.
- Do not refactor unrelated code.
- Do not modify or weaken committed RED tests.
- Do not change business rules or API contracts.
- Run all relevant tests and fix implementation issues until they pass.
- Run ESLint.

## Git restrictions

- Do not commit.
- Do not execute `git commit`.
- Do not switch branches.

## Final report

Provide:
1. Production files changed.
2. Changes implemented.
3. Tests executed and results.
4. Lint results.
5. Any remaining concerns.

Stop after completing GREEN. Wait for my approval before starting REFACTOR.

---

<!-- ============================================================================ -->
<!-- PROMPT 19 / 22 — API Error Consistency — REFACTOR Phase                      -->
<!-- ============================================================================ -->

<a id="prompt-19"></a>

> **PROMPT 19 / 22 — API Error Consistency — REFACTOR Phase**

# Task: REFACTOR — API Error Consistency

Refactor the implementation of the three API error-handling improvements.

## 1. Unknown-route handling

Review `src/app.js`.

- Keep the 404 fallback centralized.
- Reuse the existing API response utility.
- Ensure the standard error envelope is preserved.
- Avoid duplicated response-building logic.

## 2. Duplicate-key error handling

Review `src/middleware/errorHandler.js`.

- Keep MongoDB duplicate-key handling centralized.
- Improve readability of unique-index identification.
- Keep known email, event-code, and idempotency violations distinguishable.
- Preserve existing endpoint-specific status codes and messages.
- Ensure unknown duplicate-key errors receive safe generic responses.
- Do not interfere with the booking idempotency replay or transaction retry flow.

## 3. Invalid ObjectId handling

- Keep Mongoose `CastError` handling consistent.
- Preserve HTTP `400` for malformed IDs.
- Preserve HTTP `404` for valid but nonexistent resources.
- Avoid duplicating validation logic across controllers.

## 4. Code quality

- Improve naming and separation of responsibilities.
- Remove unnecessary duplication.
- Follow existing project conventions.
- Avoid introducing unnecessary abstractions.
- Do not refactor unrelated modules.

## TDD restrictions

- This is REFACTOR only.
- Do not add features or business rules.
- Do not modify or delete committed tests.
- Run all relevant tests after refactoring.
- Run the complete backend test suite.
- Run ESLint.
- All existing tests must remain passing.

## Git restrictions

- Do not commit.
- Do not execute `git commit`.
- Do not switch branches.

## Final report

Provide:
1. Files changed.
2. Refactoring performed.
3. Relevant test results.
4. Complete backend test results.
5. ESLint results.
6. Remaining concerns.

Stop after completing REFACTOR and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 20 / 22 — Fix Event Capacity Concurrency Race — RED Phase             -->
<!-- ============================================================================ -->

<a id="prompt-20"></a>

> **PROMPT 20 / 22 — Fix Event Capacity Concurrency Race — RED Phase**

# Task: RED — Fix Event Capacity Concurrency Race

We identified a reproducible three-way concurrency issue involving:

- `PUT /api/events/:id`
- `POST /api/events/:id/book`
- `POST /api/bookings/:id/cancel`

The issue occurs because `updateEvent` reads the event snapshot and confirmed booking count through separate non-transactional queries.

Implement the RED phase only.

## 1. Inspect existing implementation

Review:
- `src/services/eventService.js`
- `src/repositories/eventRepository.js`
- `src/repositories/bookingRepository.js`
- `src/services/bookingService.js`
- `src/models/Event.js`
- Existing `updateEvent`, `bookTickets`, and `cancelBooking` integration tests.

Understand the existing inventory invariants and concurrency conventions.

## 2. Add a regression test for the reproduced race

Create an integration test that verifies this scenario:

Initial state:
- `totalSeats = 100`
- `availableSeats = 90`
- Two confirmed bookings of 5 tickets each.

Execute the following controlled interleaving:

1. Begin an event capacity update targeting `totalSeats = 8`, ensuring it has read the original event snapshot.
2. Cancel one existing booking of 5 tickets.
3. Allow the capacity update to obtain its confirmed-booking calculation.
4. Create a new booking of 5 tickets.
5. Allow the capacity update to complete its conditional write.

The test must prove that the current implementation cannot persist an event where confirmed bookings exceed total capacity.

Use deterministic synchronization barriers or controlled test hooks. Avoid arbitrary sleep-based timing.

## 3. Verify inventory invariants

After concurrent operations complete, verify:

- `availableSeats >= 0`.
- `availableSeats <= totalSeats`.
- Confirmed booked ticket quantity does not exceed `totalSeats`.
- `availableSeats + confirmedBookedSeats === totalSeats`.
- Capacity reduction below confirmed bookings is rejected.
- A concurrent booking cannot be lost from the capacity calculation.
- Historical booking price snapshots remain unchanged.

## 4. Test normal concurrency behaviour

Ensure the existing expected behaviour remains covered:

- Concurrent booking and capacity update.
- Concurrent bookings.
- Concurrent capacity updates.
- Booking cancellation and inventory restoration.

## RED restrictions

- Add or modify tests only.
- Do not modify production code.
- Do not change transaction boundaries.
- Do not introduce MongoDB aggregation-pipeline updates.
- Do not modify existing tests merely to make them pass.
- Use the existing MongoMemoryReplSet and integration-test infrastructure.
- Run the relevant tests and demonstrate the expected regression failure.

## Git restrictions

- Do not commit.
- Do not run `git commit`.
- Do not switch branches.

## Final report

Provide:
1. Test files modified.
2. Regression scenario and synchronization strategy.
3. Test execution results.
4. Expected failures versus unexpected errors.
5. Confirmation that production files were untouched.

Stop after RED and wait for approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 21 / 22 — Fix Event Capacity Concurrency Race — GREEN Phase           -->
<!-- ============================================================================ -->

<a id="prompt-21"></a>

> **PROMPT 21 / 22 — Fix Event Capacity Concurrency Race — GREEN Phase**

# Task: GREEN — Fix Event Capacity Concurrency Race

Implement the minimum production change required to pass the committed RED regression tests.

## 1. Inspect existing implementation

Review:
- `src/services/eventService.js`
- `src/repositories/eventRepository.js`
- `src/repositories/bookingRepository.js`
- `src/services/bookingService.js`
- Existing event-capacity and booking tests.

Understand the existing optimistic concurrency filter and inventory invariants before changing anything.

## 2. Fix the split-read problem

In the `updateEvent` capacity-update flow:

- Stop deriving confirmed booked seats from a separate, non-transactional booking aggregation.
- Derive booked seats from the same `existingEvent` snapshot used to construct the optimistic concurrency filter:

  `bookedSeats = existingEvent.totalSeats - existingEvent.availableSeats`

- Calculate the new available seats using the requested capacity and this derived booked-seat count.
- Preserve the existing conditional update filter that checks the original `totalSeats` and `availableSeats`.
- Preserve existing validation and conflict behaviour.
- Ensure concurrent booking, cancellation, or another capacity update cannot cause a stale capacity calculation to overwrite newer inventory state.

## 3. Preserve business invariants

Ensure:

- `availableSeats >= 0`.
- `availableSeats <= totalSeats`.
- Confirmed booked ticket quantity never exceeds total capacity.
- `availableSeats + confirmedBookedSeats === totalSeats`.
- Capacity cannot be reduced below confirmed booked ticket quantity.
- Existing bookings retain their historical price snapshots.
- Failed updates do not leave partial changes.

Do not change the existing booking or cancellation transaction architecture unless the committed regression tests demonstrate that it is necessary.

## 4. Preserve existing behaviour

- Keep the existing API request and response contracts.
- Preserve existing HTTP status codes and error messages.
- Preserve event lifecycle restrictions.
- Preserve price-update behaviour.
- Do not introduce new API fields or query parameters.

## Implementation restrictions

- Modify only the production code necessary to fix this race.
- Do not modify or weaken committed tests.
- Do not introduce aggregation-pipeline updates or unnecessary transaction changes.
- Do not refactor unrelated modules.
- Run the new regression tests and all relevant existing concurrency tests.
- Fix implementation issues until all relevant tests pass.

## Git restrictions

- Do not commit.
- Do not run `git commit`.
- Do not switch branches.

## Final report

Provide:
1. Production files changed.
2. Exact correction made.
3. Regression test results.
4. Existing concurrency test results.
5. Any remaining risks or concerns.

Stop after completing GREEN. Wait for my approval before starting REFACTOR.

---

<!-- ============================================================================ -->
<!-- PROMPT 22 / 22 — Event Capacity Concurrency Fix — REFACTOR Phase             -->
<!-- ============================================================================ -->

<a id="prompt-22"></a>

> **PROMPT 22 / 22 — Event Capacity Concurrency Fix — REFACTOR Phase**

# Task: REFACTOR — Event Capacity Concurrency Fix

Refactor the implementation of the `PUT /api/events/:id` capacity-update flow.

## 1. Inspect the implementation

Review:
- `src/services/eventService.js`
- `src/repositories/eventRepository.js`
- Relevant event and booking tests.
- The committed concurrency regression tests.

Understand the GREEN implementation before changing anything.

## 2. Refactoring requirements

- Keep the booked-seat calculation derived from the same `existingEvent` snapshot used by the optimistic concurrency filter.
- Preserve the calculation:

  `bookedSeats = existingEvent.totalSeats - existingEvent.availableSeats`

- Keep the optimistic concurrency filter checking the original `totalSeats` and `availableSeats`.
- Improve readability and separation of responsibilities where useful.
- Remove unnecessary or duplicated calculations.
- Preserve existing validation and conflict handling.
- Do not reintroduce a separate, non-transactional booking-count query into the capacity-update flow.

## 3. Preserve all inventory invariants

Verify:

- `availableSeats >= 0`.
- `availableSeats <= totalSeats`.
- Confirmed booked ticket quantity never exceeds total capacity.
- `availableSeats + confirmedBookedSeats === totalSeats`.
- Capacity cannot be reduced below confirmed booked ticket quantity.
- Concurrent booking and cancellation cannot produce stale capacity updates.
- Historical booking price snapshots remain unchanged.

## 4. TDD restrictions

- This is REFACTOR only.
- Do not add features or new business rules.
- Do not modify or delete committed tests.
- Do not refactor unrelated modules.
- Run the concurrency regression tests and existing relevant tests.
- Run the complete backend test suite.
- Run ESLint.
- All tests must remain passing.

## 5. Git restrictions

- Do not commit.
- Do not execute `git commit`.
- Do not switch branches.

## Final report

Provide:
1. Production files changed.
2. Refactoring performed.
3. Confirmation that the concurrency protection remains intact.
4. Regression and concurrency test results.
5. Complete backend test results.
6. ESLint results.
7. Remaining concerns.

Stop after completing REFACTOR and wait for my approval.
