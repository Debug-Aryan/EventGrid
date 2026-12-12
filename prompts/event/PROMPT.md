# EventGrid — Event Management Prompts

> Sequential strict TDD (RED / GREEN / REFACTOR) prompts for all public and admin Event Management APIs. (24 prompts)

## Prompt Index

1. [Prompt 01 — Public Event Listing API — RED Phase](#prompt-01)
2. [Prompt 02 — Public Event Listing API — GREEN Phase](#prompt-02)
3. [Prompt 03 — Public Event Listing API — REFACTOR Phase](#prompt-03)
4. [Prompt 04 — Event Search and Filtering API — RED Phase](#prompt-04)
5. [Prompt 05 — Event Search and Filtering API — GREEN Phase](#prompt-05)
6. [Prompt 06 — Event Search API — REFACTOR Phase](#prompt-06)
7. [Prompt 07 — Event Details API — RED Phase](#prompt-07)
8. [Prompt 08 — Event Details API — GREEN Phase](#prompt-08)
9. [Prompt 09 — Event Details API — REFACTOR Phase](#prompt-09)
10. [Prompt 10 — Event Creation API — RED Phase](#prompt-10)
11. [Prompt 11 — Event Creation API — GREEN Phase](#prompt-11)
12. [Prompt 12 — Event Creation API — REFACTOR Phase](#prompt-12)
13. [Prompt 13 — Event Update API — RED Phase](#prompt-13)
14. [Prompt 14 — Event Update API — GREEN Phase](#prompt-14)
15. [Prompt 15 — Event Update API — REFACTOR Phase](#prompt-15)
16. [Prompt 16 — Add Seats API — RED Phase](#prompt-16)
17. [Prompt 17 — Add Seats API — GREEN Phase](#prompt-17)
18. [Prompt 18 — Add Seats API — REFACTOR Phase](#prompt-18)
19. [Prompt 19 — Admin Event Cancellation API — RED Phase](#prompt-19)
20. [Prompt 20 — Admin Event Cancellation API — GREEN Phase](#prompt-20)
21. [Prompt 21 — Admin Event Cancellation API — REFACTOR Phase](#prompt-21)
22. [Prompt 22 — Admin Event Deletion API — RED Phase](#prompt-22)
23. [Prompt 23 — Admin Event Deletion API — GREEN Phase](#prompt-23)
24. [Prompt 24 — Admin Event Deletion API — REFACTOR Phase](#prompt-24)

---

<!-- ============================================================================ -->
<!-- PROMPT 01 / 24 — Public Event Listing API — RED Phase                        -->
<!-- ============================================================================ -->

<a id="prompt-01"></a>

> **PROMPT 01 / 24 — Public Event Listing API — RED Phase**

We are following strict Test-Driven Development (TDD).

Module 1 — Authentication has completed its RED, GREEN, and REFACTOR cycles.

Now start Module 2 — Event Management.

# Task: RED Phase — Public Event Listing API

Endpoint:

`GET /api/events`

Test file:

`backend/src/tests/events/listEvents.test.js`

## 1. Inspect the existing project

Before writing tests, inspect:

- Existing Event model and schema.
- Event repository, if already created.
- Existing event constants and lifecycle states.
- Express application and route registration.
- Response and error-handling conventions.
- MongoDB test setup and fixture conventions.
- Finalized Event Ticket Design document.

Follow the existing architecture. Do not assume or invent fields that conflict with the established Event schema.

## 2. Write integration tests

Use Jest and Supertest with the real Express application and MongoDB test database.

### A. Public access
- Guest can retrieve the event listing without an Authorization header.
- Authenticated `USER` can retrieve the listing.
- Authenticated `ADMIN` can retrieve the listing.
- Invalid or missing authentication must not be required for this public endpoint.

### B. Event visibility and lifecycle

Test the public listing against these lifecycle conditions:

- Upcoming events are visible.
- Live events are visible.
- Completed events are excluded from the default listing.
- Admin-cancelled events are excluded from the default listing.
- Events with no remaining seats remain visible, but their availability must be represented correctly.
- Historical events must not accidentally appear in the default feed.

Use controlled timestamps and the project's established lifecycle rules. Avoid fragile tests that depend on the actual current time.

### C. Event data
- Returned events contain the appropriate public event information based on the existing Event schema.
- Event identifiers are returned consistently.
- Ticket price and available seat information are represented correctly.
- Internal or sensitive database fields are not exposed.
- The response follows the existing `{ success, message, data }` structure.

### D. Empty listing
- When no eligible events exist, return a successful response with an empty collection.
- Do not return an error simply because the listing is empty.

### E. Database verification
- Seed events directly through the existing model/repository.
- Verify that the endpoint returns the correct persisted records.
- Ensure test data is isolated and cleaned up according to existing test conventions.

Do not invent pagination, sorting, or filtering requirements unless they are already established in the architecture or API contract. If the design does not define them, leave them out of this RED phase.

## 3. Strict TDD boundaries

This is the RED phase ONLY.

- Write integration tests only.
- Do not implement the listing endpoint.
- Do not modify production controllers, services, repositories, models, routes, or validators.
- Do not modify authentication implementation.
- Do not implement event creation, search, details, update, cancellation, or deletion.
- Do not modify committed authentication tests.
- Do not perform GREEN or REFACTOR.
- Do not execute Git commit commands.

If an expected Event model or test fixture does not yet exist, report the dependency instead of creating production implementation during RED.

## 4. Verify RED

Run the new event listing test suite.

Confirm:
- Tests fail because the listing functionality is not implemented.
- Failures are not caused by MongoDB, configuration, or unrelated test infrastructure.
- All existing authentication tests remain passing.

Report:
- Test cases written.
- Expected and actual failure results.
- Any missing prerequisites or infrastructure blockers.

**STOP after RED. Wait for my approval before implementing the endpoint.**

---

<!-- ============================================================================ -->
<!-- PROMPT 02 / 24 — Public Event Listing API — GREEN Phase                      -->
<!-- ============================================================================ -->

<a id="prompt-02"></a>

> **PROMPT 02 / 24 — Public Event Listing API — GREEN Phase**

We are following strict Test-Driven Development (TDD).

The RED phase for the Public Event Listing API has been completed and committed.

Now implement ONLY the GREEN phase.

# Task: GREEN Phase — Public Event Listing API

Endpoint:

`GET /api/events`

## 1. Inspect before implementation

Review:
- The committed event listing integration tests.
- Existing Event model and schema.
- Event repository, if available.
- Existing controllers, services, routes, and validators.
- Event lifecycle states and constants.
- Centralized response and error-handling conventions.
- Existing authentication and application setup.

Follow the established layered architecture:

Routes → Validators/Middleware → Controllers → Services → Repositories → Models.

Reuse existing components wherever possible.

## 2. Implement event listing

Implement the minimum production code required to satisfy the committed tests.

### A. Public route
- Register `GET /api/events`.
- Keep the endpoint publicly accessible.
- Do not apply authentication or authorization middleware.
- Ensure the route does not conflict with other event routes.

### B. Event retrieval
- Retrieve events using the existing Event repository.
- Return upcoming and live events.
- Exclude completed events.
- Exclude admin-cancelled events.
- Keep sold-out events visible.
- Apply lifecycle conditions using server-side UTC time.
- Follow the exact event lifecycle rules established in the finalized design.

### C. Response handling
- Follow the existing response envelope: `{ success, message, data }`.
- Return an empty collection when no eligible events exist.
- Return only the public event fields established by the existing schema and tests.
- Do not expose internal or sensitive database fields.
- Maintain consistent event identifiers and availability information.

### D. Architecture
- Keep the controller focused on HTTP request and response handling.
- Put event listing business logic in the service.
- Keep database queries inside the repository.
- Reuse existing constants and utilities.
- Avoid unnecessary abstractions.

## 3. Strict GREEN boundaries

This is the GREEN phase ONLY.

- Implement only `GET /api/events`.
- Do not modify committed tests to make them pass.
- Do not add pagination, sorting, or filtering unless required by the committed tests and established API contract.
- Do not implement event search.
- Do not implement event details.
- Do not implement event creation, update, seat addition, cancellation, or deletion.
- Do not modify authentication or authorization behavior.
- Do not perform REFACTOR.
- Do not execute Git commit commands.

If the committed tests conflict with the finalized event design, report the conflict instead of silently changing the contract.

## 4. Verify GREEN

Run:
1. Event listing integration tests.
2. Existing authentication integration tests.
3. Complete backend test suite.
4. Existing lint and formatting checks.

Additionally verify:
- Guests can access the endpoint.
- USER and ADMIN can access the endpoint.
- Upcoming and live events are visible.
- Completed and cancelled events are excluded.
- Sold-out events remain visible.
- Empty results return a successful response.

Report:
- Files created or modified.
- Implementation details.
- Test results.
- Lint and formatting results.
- Any unresolved issues.

**STOP after GREEN. Do not refactor or start another Event API. Wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 03 / 24 — Public Event Listing API — REFACTOR Phase                   -->
<!-- ============================================================================ -->

<a id="prompt-03"></a>

> **PROMPT 03 / 24 — Public Event Listing API — REFACTOR Phase**

We are following strict Test-Driven Development (TDD).

The RED and GREEN phases for the Public Event Listing API (`GET /api/events`) have been completed and committed.

Now perform ONLY the REFACTOR phase.

# Task: REFACTOR — Public Event Listing API

Endpoint:

`GET /api/events`

## 1. Inspect the implementation

Review:
- Event listing route.
- Event controller.
- Event service.
- Event repository.
- Event model and schema.
- Event lifecycle constants.
- Response formatting and error handling.
- Event listing integration tests.

Follow the established layered architecture.

## 2. Refactoring objectives

Improve maintainability without changing behavior.

### Controller
- Keep the controller thin.
- Avoid placing database queries or business rules inside the controller.
- Reuse existing response utilities.

### Service
- Keep event visibility and lifecycle business rules inside the service.
- Ensure upcoming and live events remain eligible.
- Ensure completed and cancelled events remain excluded.
- Keep sold-out events visible.
- Reuse existing lifecycle constants and utilities.

### Repository
- Keep database queries inside the repository.
- Avoid unnecessary database queries.
- Ensure queries retrieve only the required event records and public fields.
- Avoid loading unnecessary documents or sensitive fields.

### Code quality
- Remove duplicated logic and unused imports.
- Improve naming and readability.
- Avoid unnecessary abstractions.
- Maintain consistent error handling.
- Ensure server-side UTC time handling remains consistent.
- Follow existing project formatting and conventions.

## 3. Strict REFACTOR boundaries

This is the REFACTOR phase ONLY.

- Do not add new features.
- Do not change the API contract or response structure.
- Do not change event visibility or lifecycle rules.
- Do not modify or weaken committed tests.
- Do not add pagination, sorting, or filtering.
- Do not implement event search or event details.
- Do not implement event creation, update, seat addition, cancellation, or deletion.
- Do not refactor unrelated modules.
- Do not perform another RED or GREEN cycle.
- Do not execute Git commit commands.

If you discover a genuine defect requiring behavior changes, report it separately instead of silently changing the contract.

## 4. Verify after refactoring

Run:
1. Event listing integration tests.
2. Authentication integration tests.
3. Complete backend test suite.
4. Existing lint and formatting checks.

Verify that:
- Guest access remains public.
- USER and ADMIN access remains functional.
- Upcoming and live events remain visible.
- Completed and cancelled events remain excluded.
- Sold-out events remain visible.
- Empty results return a successful response.
- No internal or sensitive fields are exposed.

Report:
- Files modified.
- Refactoring performed.
- Test results.
- Lint and formatting results.
- Any unresolved issues.

**STOP after REFACTOR. Wait for my approval before starting another Event API.**

---

<!-- ============================================================================ -->
<!-- PROMPT 04 / 24 — Event Search and Filtering API — RED Phase                  -->
<!-- ============================================================================ -->

<a id="prompt-04"></a>

> **PROMPT 04 / 24 — Event Search and Filtering API — RED Phase**

We are following strict Test-Driven Development (TDD).

The Public Event Listing API (`GET /api/events`) has completed its RED, GREEN, and REFACTOR cycles.

Now start the next Event Management API.

# Task: RED Phase — Event Search and Filtering API

Endpoint:

`GET /api/events/search`

Test file:

`backend/src/tests/events/searchEvents.test.js`

## 1. Inspect the existing project

Before writing tests, inspect:

- Existing Event model and schema.
- Event repository, service, and controller.
- Existing `GET /api/events` implementation.
- Event category and lifecycle constants.
- Existing validation middleware and response conventions.
- Finalized Event Ticket Design document.
- Official assessment requirements.

Follow the existing architecture and reuse established conventions.

The official assessment specifies five search criteria:
- Event name
- Venue
- Category
- Date range
- Price range

Important: Inspect the existing API contract for exact query parameter names and formats. Do not invent incompatible parameter names. If the contract has not defined them, report the proposed naming decisions separately rather than silently assuming them.

## 2. Write integration tests

Use Jest and Supertest with the real Express application and MongoDB test database.

### A. Public access
- Guest can search events without an Authorization header.
- Authenticated USER can search events.
- Authenticated ADMIN can search events.
- The endpoint does not require authentication.

### B. Search by event name
- Search returns events matching the supplied name.
- Search follows the case-sensitivity convention established by the project.
- Partial matching is tested only if supported by the agreed search contract.
- Non-matching names return an empty result.

### C. Search by venue
- Search returns events matching the supplied venue.
- Verify the established matching behavior.
- Non-matching venues return an empty result.

### D. Filter by category
- Search returns events belonging to the requested category.
- Events from other categories are excluded.
- Invalid category values are handled using existing validation conventions.

### E. Filter by date range
- Search returns events within the requested date range.
- Events outside the range are excluded.
- Test the exact start and end boundaries according to the agreed date-range semantics.
- Test invalid date formats and invalid ranges.

### F. Filter by price range
- Search returns events within the requested minimum and maximum price.
- Events outside the price range are excluded.
- Test exact minimum and maximum boundaries.
- Test invalid numeric values and minimum price greater than maximum price.

### G. Combined filters
- Multiple filters work together using AND semantics.
- Results satisfy every supplied filter.
- An empty search result returns a successful response with an empty collection.

### H. Event lifecycle
Follow the finalized public visibility rules:
- Upcoming events can appear in search results.
- Live events can appear in search results.
- Completed events must not appear in normal public search results.
- Admin-cancelled events must not appear in normal public search results.
- Sold-out events remain visible.

### I. Response and persistence
- Response follows `{ success, message, data }`.
- Returned records contain the established public event fields.
- Internal or sensitive fields are not exposed.
- Results correspond to persisted MongoDB records.

## 3. Important contract boundaries

Do not invent:
- Pagination.
- Sorting.
- Fuzzy search.
- Search ranking.
- Additional filter fields.
- New event lifecycle states.

Only test behavior supported by the assessment and finalized architecture. If a behavior is not specified, identify it as an unresolved contract decision.

## 4. Strict TDD boundaries

This is the RED phase ONLY.

- Write integration tests only.
- Do not implement event search functionality.
- Do not modify production controllers, services, repositories, models, routes, or validators.
- Do not modify the existing event listing implementation.
- Do not implement event details or event management APIs.
- Do not modify authentication behavior.
- Do not perform GREEN or REFACTOR.
- Do not execute Git commit commands.

If the existing Event model or test infrastructure is incomplete, report the dependency instead of implementing production functionality during RED.

## 5. Verify RED

Run the new event search test suite.

Confirm:
- Tests fail because search functionality is not implemented.
- Failures are not caused by MongoDB, configuration, or unrelated infrastructure issues.
- Existing event listing tests remain passing.
- All authentication tests remain passing.

Report:
- Test cases written.
- Search parameters used.
- Expected and actual failure results.
- Any unresolved API contract decisions.
- Infrastructure blockers, if any.

**STOP after RED. Wait for my approval before implementing event search.**

---

<!-- ============================================================================ -->
<!-- PROMPT 05 / 24 — Event Search and Filtering API — GREEN Phase                -->
<!-- ============================================================================ -->

<a id="prompt-05"></a>

> **PROMPT 05 / 24 — Event Search and Filtering API — GREEN Phase**

We are following strict Test-Driven Development (TDD).

The RED phase for Event Search and Filtering (`GET /api/events/search`) has been completed and committed.

Now implement ONLY the GREEN phase.

# Task: GREEN Phase — Event Search and Filtering API

Endpoint:

`GET /api/events/search`

## 1. Inspect before implementation

Review:
- The committed event search integration tests.
- Existing Event model and schema.
- Event repository, service, and controller.
- Existing `GET /api/events` implementation.
- Event category and lifecycle constants.
- Existing validation middleware.
- Centralized error handling and response utilities.

Use the exact query parameter names, formats, and expected behavior established by the committed tests and agreed API contract.

Do not invent or silently change API parameters.

## 2. Implement event search

### A. Public route
- Register `GET /api/events/search`.
- Keep the endpoint publicly accessible.
- Do not apply authentication or authorization middleware.
- Register the search route before any dynamic `/:id` route to prevent route conflicts.

### B. Search by event name
- Implement the matching behavior established by the committed tests.
- Support partial or case-insensitive matching only where specified by the tests and contract.
- Handle empty or non-matching search results correctly.

### C. Search by venue
- Implement venue matching according to the established contract.
- Do not return unrelated venue results.

### D. Filter by category
- Filter using the existing event category definitions.
- Reject invalid categories using existing validation conventions.

### E. Filter by date range
- Apply the agreed start and end date semantics.
- Use server-side UTC date handling.
- Handle exact date boundaries consistently.
- Reject malformed dates and invalid ranges.

### F. Filter by price range
- Apply minimum and maximum price filters.
- Handle exact minimum and maximum boundaries correctly.
- Reject invalid numeric values and minimum prices greater than maximum prices.

### G. Combined filters
- Apply multiple supplied filters together using AND semantics.
- Ensure every returned event satisfies all supplied criteria.
- Return an empty collection when no records match.

### H. Event lifecycle visibility
Follow the finalized public visibility rules:
- Include upcoming events.
- Include live events.
- Exclude completed events.
- Exclude admin-cancelled events.
- Keep sold-out events visible.

### I. Response handling
- Follow `{ success, message, data }`.
- Return only established public event fields.
- Do not expose internal or sensitive database fields.
- Follow the existing error-handling conventions.

## 3. Architecture requirements

Follow the established architecture:

Routes → Validators/Middleware → Controllers → Services → Repositories → Models.

- Keep the controller focused on HTTP handling.
- Put search and filtering business logic in the service.
- Keep MongoDB queries inside the repository.
- Reuse existing event lifecycle constants and utilities.
- Avoid duplicating logic already implemented for event listing.
- Avoid unnecessary abstractions.

## 4. Strict GREEN boundaries

This is the GREEN phase ONLY.

- Implement only `GET /api/events/search`.
- Do not modify committed tests to make them pass.
- Do not change the existing event listing behavior.
- Do not implement event details.
- Do not implement event creation, update, seat addition, cancellation, or deletion.
- Do not add pagination, sorting, fuzzy matching, or ranking unless explicitly required by the committed tests and established contract.
- Do not modify authentication or authorization.
- Do not perform REFACTOR.
- Do not execute Git commit commands.

If a committed test conflicts with the finalized architecture, report the conflict instead of silently changing the contract.

## 5. Verify GREEN

Run:
1. Event search integration tests.
2. Event listing integration tests.
3. Authentication integration tests.
4. Complete backend test suite.
5. Existing lint and formatting checks.

Verify:
- Public access works.
- Each individual filter works.
- Combined filters use AND semantics.
- Date and price boundaries work correctly.
- Invalid inputs are rejected.
- Upcoming and live events are included.
- Completed and cancelled events are excluded.
- Sold-out events remain visible.
- Empty results return a successful response.

Report:
- Files created or modified.
- Query parameters implemented.
- Test results.
- Lint and formatting results.
- Any unresolved issues.

**STOP after GREEN. Do not refactor or start another Event API. Wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 06 / 24 — Event Search API — REFACTOR Phase                           -->
<!-- ============================================================================ -->

<a id="prompt-06"></a>

> **PROMPT 06 / 24 — Event Search API — REFACTOR Phase**

## Task: Refactor Event Search API — REFACTOR Phase Only

The RED and GREEN phases for `GET /api/events/search` are complete and committed. Now perform **only the REFACTOR phase**.

### Objective
Improve the internal structure, readability, maintainability, and consistency of the existing event search implementation without changing its externally observable behaviour.

### Instructions

1. First inspect the current implementation, related tests, and existing project architecture.
2. Identify opportunities to improve code structure, naming, separation of concerns, and duplication.
3. Refactor only the code related to `GET /api/events/search`.
4. Preserve the existing layered architecture and project conventions.
5. Keep route handling, validation, search logic, and database access in their appropriate layers.
6. Preserve all existing API contracts, query parameter names, response structures, status codes, and error behaviour.
7. Do not introduce new features, filters, pagination, sorting, or search behaviour.
8. Do not modify or weaken existing tests to make the implementation pass.
9. Avoid unrelated changes to the event listing API, event details API, authentication, or other modules.

### Validation

- Run the event search test suite.
- Run the existing event listing tests.
- Run the relevant authentication and authorization tests.
- Confirm that all previously passing tests still pass.
- Review the final diff to ensure changes are limited to this refactoring task.

### Strict TDD Boundary

This is **REFACTOR only**. Do not add new test cases or implement new functionality.

**Do not:**
- Start another API.
- Begin the event details endpoint.
- Perform another RED or GREEN phase.
- Commit changes or execute any Git commit command.
- Modify unrelated files.

When finished, provide a concise summary of the refactoring, files changed, test results, and any remaining concerns.

**Stop and wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 07 / 24 — Event Details API — RED Phase                               -->
<!-- ============================================================================ -->

<a id="prompt-07"></a>

> **PROMPT 07 / 24 — Event Details API — RED Phase**

## Task: Event Details API — RED Phase Only

Implement the failing test cases for the public Event Details API:

`GET /api/events/:id`

### Objective
Write comprehensive integration tests that define the expected behaviour of retrieving a single event by its ID.

### Test Scenarios

Cover the following cases, following the existing architecture, API contract, and project conventions:

1. A guest can retrieve an existing event successfully.
2. An authenticated USER can retrieve an existing event.
3. An authenticated ADMIN can retrieve an existing event.
4. The response contains the expected public event details.
5. Internal fields and sensitive information are not exposed.
6. A valid but non-existent event ID returns the expected not-found response.
7. An invalid event ID format returns the expected validation/error response.
8. A completed event can still be retrieved directly if the established business rules permit it.
9. A cancelled event can still be retrieved directly if the established business rules permit it.
10. A sold-out event can be retrieved successfully.
11. The response follows the existing standard response envelope.
12. Database and unexpected errors follow the existing centralized error-handling conventions.

### Important Constraints

- Inspect the existing event schema, finalized business rules, API conventions, and current test structure before writing tests.
- Use the exact response structure, status codes, field names, and error conventions established by the project.
- Do not invent new business rules.
- Do not change existing tests.
- Do not implement the controller, service, repository, or route logic.
- Do not mock the database or business logic; follow the existing integration-testing approach.
- Keep tests isolated and deterministic.

### Strict TDD Boundary

This is **RED phase only**.

1. Write the tests.
2. Run the relevant test suite.
3. Confirm that the new tests fail because the endpoint is not yet implemented, while existing unrelated tests remain passing.
4. Report which tests fail and why.

**Do not:**
- Implement any production code.
- Begin the GREEN or REFACTOR phase.
- Start another API.
- Commit changes or execute any Git commit command.

Stop after completing the RED phase and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 08 / 24 — Event Details API — GREEN Phase                             -->
<!-- ============================================================================ -->

<a id="prompt-08"></a>

> **PROMPT 08 / 24 — Event Details API — GREEN Phase**

## Task: Event Details API — GREEN Phase Only

The RED phase for `GET /api/events/:id` is complete and committed. Now implement the minimum production code required to make the committed tests pass.

### Objective

Implement the public Event Details API using the existing project architecture and finalized business rules.

### Implementation Requirements

1. Implement the route, controller, service, and repository logic wherever required by the existing architecture.
2. Allow public access without authentication.
3. Retrieve the event using the provided event ID.
4. Return the event details using the existing standard response envelope:
   `{ success, message, data }`
5. Return the established not-found response when the event does not exist.
6. Handle invalid event ID formats using the existing validation and centralized error-handling conventions.
7. Return only the fields intended for public event details. Never expose internal or sensitive fields.
8. Preserve the established behaviour for completed, cancelled, and sold-out events. Follow the committed tests and finalized business rules.
9. Keep database access in the repository layer and business logic in the service layer.
10. Reuse existing validation, error-handling, and response utilities rather than duplicating them.

### Validation

- Run the committed Event Details API tests.
- Run the Event Listing and Event Search tests.
- Run relevant authentication and authorization tests.
- Ensure all previously passing tests remain passing.
- Do not change or weaken committed tests to make the implementation pass.

### Strict TDD Boundary

This is **GREEN phase only**.

**Do not:**
- Add new test cases.
- Refactor existing implementation.
- Start another endpoint.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Implement only what is necessary to pass the existing tests.

When finished, report:
- Files created or modified.
- Implementation summary.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval before proceeding to REFACTOR.**

---

<!-- ============================================================================ -->
<!-- PROMPT 09 / 24 — Event Details API — REFACTOR Phase                          -->
<!-- ============================================================================ -->

<a id="prompt-09"></a>

> **PROMPT 09 / 24 — Event Details API — REFACTOR Phase**

## Task: Event Details API — REFACTOR Phase Only

The RED and GREEN phases for `GET /api/events/:id` are complete and committed. Now perform only the REFACTOR phase.

### Objective
Improve the internal code structure, readability, maintainability, and consistency without changing the API's existing behaviour.

### Instructions

1. Inspect the current Event Details implementation, its tests, and the surrounding event module architecture.
2. Identify unnecessary duplication, unclear naming, overly complex logic, and opportunities to improve separation of concerns.
3. Refactor only the code related to the Event Details API.
4. Preserve the existing layered architecture:
   - Route
   - Controller
   - Service
   - Repository
5. Reuse existing validation, response utilities, and centralized error handling.
6. Keep database access inside the repository layer.
7. Preserve all existing API contracts, response fields, status codes, validation rules, and error behaviour.
8. Do not introduce new functionality or change business rules.
9. Do not modify or weaken existing tests.
10. Avoid unrelated changes to Event Listing, Event Search, Authentication, or other modules.

### Validation

- Run all Event Details API tests.
- Run Event Listing and Event Search tests.
- Run relevant authentication and authorization tests.
- Confirm all previously passing tests still pass.
- Review the final diff and ensure changes are limited to this refactoring task.

### Strict TDD Boundary

This is **REFACTOR phase only**.

**Do not:**
- Add new test cases.
- Implement new functionality.
- Start another endpoint.
- Perform another RED or GREEN phase.
- Commit changes or execute any Git commit command.

When finished, report:
- Files changed.
- Refactoring improvements.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 10 / 24 — Event Creation API — RED Phase                              -->
<!-- ============================================================================ -->

<a id="prompt-10"></a>

> **PROMPT 10 / 24 — Event Creation API — RED Phase**

## Task: Event Creation API — RED Phase Only

Write comprehensive integration tests for the admin-only Event Creation API:

`POST /api/events`

### Objective
Define the expected behaviour of creating an event through failing tests, following the finalized event business rules and existing project architecture.

### Test Scenarios

**1. Authorization**
- A guest cannot create an event (401).
- An authenticated USER cannot create an event (403).
- An authenticated ADMIN can create an event successfully.

**2. Successful Creation**
- A valid event is persisted in MongoDB.
- The response contains the created event's expected public fields.
- Server-managed fields, such as identifiers and timestamps, are generated correctly.
- The event is created with the correct initial lifecycle and inventory state.
- The response follows the existing `{ success, message, data }` envelope.

**3. Input Validation**
- Required fields are validated.
- Event name, description, venue, category, date/time, ticket price, and seat capacity follow the existing schema and finalized business rules.
- Invalid field types are rejected.
- Invalid or malformed date/time values are rejected.
- An event with a start time that is not in the future is rejected.
- Invalid price or capacity values are rejected.
- Unknown or protected server-managed fields cannot override system-generated values.

**4. Business Rules**
- Event end time must follow the established start/end time rules.
- Initial available seats and total capacity follow the finalized inventory rules.
- Event creation must not allow a client to create an event directly in a cancelled or completed state.
- Event-specific uniqueness constraints, if defined in the finalized architecture, are enforced.

**5. Error Handling**
- Validation errors follow the existing centralized error format.
- Duplicate-key errors follow existing error-handling conventions.
- Unexpected database errors are handled without exposing internal details.

### Important Instructions

1. Inspect the existing Event schema, finalized business rules, architecture, and current integration tests before writing tests.
2. Use the exact field names, validation limits, status codes, and response conventions already established by the project.
3. Do not invent additional fields or business rules.
4. Follow the existing integration-testing approach with the real Express app and test database.
5. Keep tests isolated and deterministic.
6. Do not change existing tests.

### Strict TDD Boundary

This is **RED phase only**.

- Write the Event Creation integration tests.
- Run the relevant test suite.
- Confirm that the new tests fail because the endpoint is not implemented, while unrelated existing tests remain passing.
- Report the failing tests and reasons.

**Do not:**
- Implement production code.
- Begin GREEN or REFACTOR.
- Start another endpoint.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Stop after completing RED and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 11 / 24 — Event Creation API — GREEN Phase                            -->
<!-- ============================================================================ -->

<a id="prompt-11"></a>

> **PROMPT 11 / 24 — Event Creation API — GREEN Phase**

## Task: Event Creation API — GREEN Phase Only

The RED phase for `POST /api/events` is complete and committed. Implement the minimum production code required to make the committed tests pass.

### Objective
Implement the admin-only Event Creation API using the existing project architecture and finalized business rules.

### Implementation Requirements

**1. Authorization**
- Allow only authenticated users with the `ADMIN` role.
- Guests must receive 401.
- Authenticated USER accounts must receive 403.
- Reuse the existing `authenticate` and `authorize` middleware. Do not duplicate authorization logic.

**2. Request Validation**
- Validate all required event fields using the existing validation conventions.
- Enforce the established rules for event name, description, venue, category, start/end date and time, ticket price, and seat capacity.
- Reject invalid data types and malformed dates.
- Ensure the event start time is in the future, using server-side UTC time.
- Reject invalid prices and capacities.
- Prevent clients from overriding server-managed fields or initial lifecycle/inventory state.

**3. Event Creation**
- Implement the route, controller, service, and repository logic according to the existing layered architecture.
- Generate server-managed identifiers and timestamps according to the existing schema.
- Initialize event lifecycle and inventory fields according to the finalized business rules.
- Ensure initial available seats and total capacity are consistent.
- Enforce any established event-specific uniqueness constraints.
- Return the created event using the existing public response structure.

**4. Error Handling**
- Reuse centralized validation and error-handling utilities.
- Handle duplicate-key errors according to existing conventions.
- Do not expose database internals, stack traces, or sensitive information.

### Architecture Boundaries

- Routes handle endpoint registration and middleware.
- Controllers handle HTTP request/response coordination.
- Services contain business rules.
- Repositories handle database operations.
- Reuse existing utilities and avoid unnecessary duplication.

### Validation

- Run all committed Event Creation API tests.
- Run Event Listing, Event Search, and Event Details tests.
- Run relevant authentication and authorization tests.
- Confirm all previously passing tests remain passing.
- Do not modify or weaken committed tests to make the implementation pass.

### Strict TDD Boundary

This is **GREEN phase only**.

**Do not:**
- Add new test cases.
- Refactor existing implementation.
- Start another endpoint.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Implement only what is necessary to pass the committed tests.

When finished, report:
- Files created or modified.
- Implementation summary.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval before proceeding to REFACTOR.**

---

<!-- ============================================================================ -->
<!-- PROMPT 12 / 24 — Event Creation API — REFACTOR Phase                         -->
<!-- ============================================================================ -->

<a id="prompt-12"></a>

> **PROMPT 12 / 24 — Event Creation API — REFACTOR Phase**

## Task: Event Creation API — REFACTOR Phase Only

The RED and GREEN phases for `POST /api/events` are complete and committed. Now perform only the REFACTOR phase.

### Objective
Improve the internal code structure, readability, maintainability, and consistency of the Event Creation implementation without changing its existing behaviour.

### Instructions

1. Inspect the current Event Creation implementation, its committed tests, and the existing Event module architecture.
2. Identify opportunities to improve naming, separation of concerns, duplication, and unnecessary complexity.
3. Refactor only the code related to Event Creation.
4. Preserve the existing layered architecture:
   - Route
   - Controller
   - Service
   - Repository
5. Keep business rules in the service layer and database operations in the repository layer.
6. Reuse existing validation, response utilities, and centralized error handling.
7. Preserve all existing validation rules, API contracts, response structures, status codes, and error behaviour.
8. Preserve event lifecycle initialization, inventory initialization, and server-managed fields.
9. Do not introduce new functionality or change finalized business rules.
10. Do not modify or weaken committed tests.
11. Avoid unrelated changes to Event Listing, Event Search, Event Details, Authentication, or other modules.

### Validation

- Run all Event Creation API tests.
- Run Event Listing, Event Search, and Event Details tests.
- Run relevant authentication and authorization tests.
- Confirm all previously passing tests remain passing.
- Review the final diff and ensure changes are limited to this refactoring task.

### Strict TDD Boundary

This is **REFACTOR phase only**.

**Do not:**
- Add new test cases.
- Implement new functionality.
- Start another endpoint.
- Perform another RED or GREEN phase.
- Commit changes or execute any Git commit command.

When finished, report:
- Files changed.
- Refactoring improvements.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 13 / 24 — Event Update API — RED Phase                                -->
<!-- ============================================================================ -->

<a id="prompt-13"></a>

> **PROMPT 13 / 24 — Event Update API — RED Phase**

## Task: Event Update API — RED Phase Only

Write comprehensive integration tests for the admin-only Event Update API:

`PUT /api/events/:id`

### Objective
Define the expected behaviour of updating an existing event through failing integration tests, following the finalized event business rules and existing project architecture.

### Test Scenarios

**1. Authorization**
- A guest cannot update an event (401).
- An authenticated USER cannot update an event (403).
- An authenticated ADMIN can update an event successfully.

**2. Successful Updates**
- An admin can update permitted event fields.
- Updated values are persisted correctly in MongoDB.
- The response contains the updated public event details.
- The response follows the existing `{ success, message, data }` envelope.
- Fields not included in the request remain unchanged.
- Server-managed fields cannot be overridden by the client.

**3. Input Validation**
- Invalid event ID format is rejected.
- A valid but non-existent event ID returns the established not-found response.
- Invalid field types and values are rejected.
- Required-field and partial-update behaviour follows the existing API contract.
- Invalid date/time values are rejected.
- A rescheduled event must satisfy the established future-start-time and start/end-time rules.
- Invalid ticket prices are rejected.
- Invalid capacity values are rejected.

**4. Business Rules and Edge Cases**
- An event's ticket price can be updated without changing existing booking price snapshots.
- Capacity cannot be reduced below the number of already confirmed bookings.
- Capacity updates preserve inventory consistency.
- An event's lifecycle state cannot be arbitrarily overridden through the update request.
- Updates to cancelled or completed events follow the finalized business rules.
- Existing booking and inventory data must not be unintentionally modified by unrelated event updates.

**5. Error Handling**
- Validation errors follow the existing centralized error format.
- Not-found errors follow existing conventions.
- Database and unexpected errors do not expose internal details.

### Important Instructions

1. Inspect the finalized event design, Event schema, booking-related rules, existing API contract, and current integration tests before writing tests.
2. Use the exact field names, validation rules, status codes, and error conventions established by the project.
3. Do not invent new business rules or silently change existing decisions.
4. Follow the existing integration-testing approach with the real Express app and test database.
5. Use realistic booking fixtures when testing capacity and price-snapshot behaviour.
6. Keep tests isolated and deterministic.
7. Do not change existing tests to make new tests pass.

### Strict TDD Boundary

This is **RED phase only**.

1. Write the Event Update integration tests.
2. Run the relevant test suite.
3. Confirm that the new tests fail because the endpoint is not implemented or the expected behaviour is missing.
4. Confirm that existing unrelated tests remain passing.
5. Report failing test names and reasons.

**Do not:**
- Implement production code.
- Begin GREEN or REFACTOR.
- Start another endpoint.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Stop after completing RED and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 14 / 24 — Event Update API — GREEN Phase                              -->
<!-- ============================================================================ -->

<a id="prompt-14"></a>

> **PROMPT 14 / 24 — Event Update API — GREEN Phase**

## Task: Event Update API — GREEN Phase Only

The RED phase for `PUT /api/events/:id` is complete and committed. Implement the minimum production code required to make the committed tests pass.

### Objective
Implement the admin-only Event Update API using the existing architecture, committed tests, and finalized event business rules.

### Implementation Requirements

**1. Authorization**
- Allow only authenticated users with the `ADMIN` role.
- Guests must receive 401.
- Authenticated USER accounts must receive 403.
- Reuse the existing `authenticate` and `authorize` middleware.

**2. Request Validation**
- Validate the event ID using existing validation conventions.
- Follow the existing API contract for required fields and partial updates.
- Validate permitted event fields and reject invalid types or values.
- Validate date/time changes against the established future-start-time and start/end-time rules.
- Validate ticket prices and capacity values.
- Prevent clients from overriding server-managed fields and lifecycle state.

**3. Update Behaviour**
- Retrieve the existing event and return the established not-found response if it does not exist.
- Update only the permitted fields supplied in the request.
- Preserve fields omitted from the request.
- Persist the updated event and return its public details using the existing response envelope:
  `{ success, message, data }`.
- Preserve the existing event lifecycle rules.

**4. Booking and Inventory Integrity**
- Do not modify existing booking price snapshots when an event's ticket price changes.
- Prevent capacity from being reduced below the number of confirmed bookings.
- Maintain consistency between total capacity and available inventory.
- Ensure unrelated event updates do not modify booking or inventory data.
- Follow the existing architecture's transaction and concurrency conventions wherever inventory consistency requires them.

**5. Architecture**
- Keep HTTP handling in the controller.
- Keep business rules in the service.
- Keep database operations in the repository.
- Reuse existing validation, response utilities, and centralized error handling.
- Avoid duplicating existing logic.

**6. Error Handling**
- Handle invalid IDs, missing events, validation failures, and database errors using existing conventions.
- Do not expose internal database details or stack traces.

### Validation

- Run all committed Event Update API tests.
- Run Event Creation, Event Details, Event Search, and Event Listing tests.
- Run relevant authentication and authorization tests.
- Confirm all previously passing tests remain passing.
- Do not modify or weaken committed tests to make the implementation pass.

### Strict TDD Boundary

This is **GREEN phase only**.

**Do not:**
- Add new test cases.
- Refactor existing implementation.
- Start another endpoint.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Implement only what is necessary to pass the committed tests.

When finished, report:
- Files created or modified.
- Implementation summary.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval before proceeding to REFACTOR.**

---

<!-- ============================================================================ -->
<!-- PROMPT 15 / 24 — Event Update API — REFACTOR Phase                           -->
<!-- ============================================================================ -->

<a id="prompt-15"></a>

> **PROMPT 15 / 24 — Event Update API — REFACTOR Phase**

## Task: Event Update API — REFACTOR Phase Only

The RED and GREEN phases for `PUT /api/events/:id` are complete and committed. Now perform only the REFACTOR phase.

### Objective
Improve the internal structure, readability, maintainability, and consistency of the Event Update implementation without changing its existing behaviour.

### Instructions

1. Inspect the current Event Update implementation, its committed integration tests, and the existing Event module architecture.
2. Identify opportunities to improve naming, separation of concerns, duplication, and unnecessary complexity.
3. Refactor only the code related to Event Update.
4. Preserve the existing layered architecture:
   - Route
   - Controller
   - Service
   - Repository
5. Keep business rules in the service layer and database operations in the repository layer.
6. Reuse existing validation, response utilities, and centralized error handling.
7. Preserve all existing API contracts, response structures, status codes, validation rules, and error behaviour.
8. Preserve booking price snapshots and inventory consistency guarantees.
9. Preserve the existing capacity-reduction rules and transaction/concurrency behaviour.
10. Do not introduce new functionality or change finalized business rules.
11. Do not modify or weaken committed tests.
12. Avoid unrelated changes to Event Creation, Event Details, Event Search, Event Listing, Authentication, or other modules.

### Validation

- Run all Event Update API tests.
- Run Event Creation, Event Details, Event Search, and Event Listing tests.
- Run relevant authentication and authorization tests.
- Confirm all previously passing tests remain passing.
- Review the final diff and ensure changes are limited to this refactoring task.

### Strict TDD Boundary

This is **REFACTOR phase only**.

**Do not:**
- Add new test cases.
- Implement new functionality.
- Start another endpoint.
- Perform another RED or GREEN phase.
- Commit changes or execute any Git commit command.

When finished, report:
- Files changed.
- Refactoring improvements.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 16 / 24 — Add Seats API — RED Phase                                   -->
<!-- ============================================================================ -->

<a id="prompt-16"></a>

> **PROMPT 16 / 24 — Add Seats API — RED Phase**

## Task: Add Seats API — RED Phase Only

Write comprehensive integration tests for the admin-only Add Seats API:

`POST /api/events/:id/add-seats`

### Objective
Define the expected behaviour of adding seats to an existing event through failing integration tests, following the finalized event business rules and existing project architecture.

### Test Scenarios

**1. Authorization**
- A guest cannot add seats (401).
- An authenticated USER cannot add seats (403).
- An authenticated ADMIN can add seats successfully.

**2. Successful Seat Addition**
- An admin can add a valid number of seats to an existing event.
- The event's total capacity increases by the requested quantity.
- Available seats increase by the same quantity.
- Existing confirmed bookings remain unchanged.
- Existing booking records and price snapshots remain unchanged.
- The response contains the updated public event details.
- The response follows the existing `{ success, message, data }` envelope.

**3. Input Validation**
- Invalid event ID format is rejected.
- A valid but non-existent event ID returns the established not-found response.
- Missing seat quantity is rejected.
- Zero or negative quantities are rejected.
- Non-integer quantities are rejected.
- Invalid data types are rejected.
- Unknown or protected fields cannot override event inventory or lifecycle state.

**4. Business Rules and Edge Cases**
- Adding seats to a sold-out event increases available inventory correctly.
- Adding seats to an event with existing bookings preserves the confirmed booking count.
- Adding seats must not reduce existing capacity or available inventory.
- Behaviour for completed or cancelled events must follow the finalized business rules.
- Concurrent seat additions must not cause lost updates or inventory inconsistency.
- Inventory changes must follow the project's established atomicity and transaction conventions.

**5. Error Handling**
- Validation errors follow the existing centralized error format.
- Not-found errors follow existing conventions.
- Database and unexpected errors do not expose internal details.

### Important Instructions

1. Inspect the finalized event design, Event schema, existing inventory implementation, API contract, and current integration tests before writing tests.
2. Use the exact request field names, validation rules, status codes, and response conventions already established by the project.
3. Do not invent new business rules or silently change existing decisions.
4. Follow the existing integration-testing approach using the real Express app and test database.
5. Use realistic event and booking fixtures.
6. Keep tests isolated and deterministic.
7. Do not modify existing tests to make new tests pass.

### Strict TDD Boundary

This is **RED phase only**.

1. Write the Add Seats integration tests.
2. Run the relevant test suite.
3. Confirm that the new tests fail because the endpoint is not implemented or the expected behaviour is missing.
4. Confirm that existing unrelated tests remain passing.
5. Report failing test names and reasons.

**Do not:**
- Implement production code.
- Begin GREEN or REFACTOR.
- Start another endpoint.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Stop after completing RED and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 17 / 24 — Add Seats API — GREEN Phase                                 -->
<!-- ============================================================================ -->

<a id="prompt-17"></a>

> **PROMPT 17 / 24 — Add Seats API — GREEN Phase**

## Task: Add Seats API — GREEN Phase Only

The RED phase for `POST /api/events/:id/add-seats` is complete and committed. Implement the minimum production code required to make the committed tests pass.

### Objective
Implement the admin-only Add Seats API while preserving event inventory integrity and the finalized business rules.

### Implementation Requirements

**1. Authorization**
- Allow only authenticated users with the `ADMIN` role.
- Guests must receive 401.
- Authenticated USER accounts must receive 403.
- Reuse the existing `authenticate` and `authorize` middleware.

**2. Request Validation**
- Validate the event ID using existing validation conventions.
- Validate the requested seat quantity using the exact request field established in the committed tests.
- Reject missing, zero, negative, non-integer, or invalid quantities.
- Prevent clients from directly overriding total capacity, available seats, booking counts, or lifecycle state.

**3. Seat Addition Logic**
- Retrieve the target event and return the established not-found response if it does not exist.
- Increase total capacity by the requested quantity.
- Increase available seats by exactly the same quantity.
- Preserve existing confirmed bookings and booking records.
- Do not modify existing booking price snapshots.
- Allow a sold-out event to receive additional seats, making the new seats available.
- Preserve all unrelated event fields.
- Follow the finalized business rules for completed and cancelled events.

**4. Atomicity and Concurrency**
- Ensure concurrent seat additions cannot overwrite one another.
- Use an atomic database update or the project's established transaction approach.
- Prevent lost updates and inventory inconsistency.
- Keep database operations in the repository layer and business rules in the service layer.

**5. Response and Error Handling**
- Return the updated public event details.
- Follow the existing response envelope:
  `{ success, message, data }`
- Reuse centralized validation and error-handling utilities.
- Do not expose database internals or stack traces.

### Architecture Boundaries

- Route: endpoint registration and middleware.
- Controller: HTTP request/response coordination.
- Service: seat addition business rules.
- Repository: database operations.
- Reuse existing utilities instead of duplicating logic.

### Validation

- Run all committed Add Seats API tests.
- Run Event Creation, Event Update, Event Details, Event Search, and Event Listing tests.
- Run relevant authentication and authorization tests.
- Confirm all previously passing tests remain passing.
- Do not modify or weaken committed tests to make the implementation pass.

### Strict TDD Boundary

This is **GREEN phase only**.

**Do not:**
- Add new test cases.
- Refactor existing implementation.
- Start another endpoint.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Implement only what is necessary to pass the committed tests.

When finished, report:
- Files created or modified.
- Implementation summary.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval before proceeding to REFACTOR.**

---

<!-- ============================================================================ -->
<!-- PROMPT 18 / 24 — Add Seats API — REFACTOR Phase                              -->
<!-- ============================================================================ -->

<a id="prompt-18"></a>

> **PROMPT 18 / 24 — Add Seats API — REFACTOR Phase**

## Task: Add Seats API — REFACTOR Phase Only

The RED and GREEN phases for `POST /api/events/:id/add-seats` are complete and committed. Now perform only the REFACTOR phase.

### Objective
Improve the internal structure, readability, maintainability, and consistency of the Add Seats implementation without changing its existing behaviour.

### Instructions

1. Inspect the current Add Seats implementation, committed integration tests, and existing Event module architecture.
2. Identify opportunities to improve naming, separation of concerns, duplication, and unnecessary complexity.
3. Refactor only the code related to the Add Seats API.
4. Preserve the existing layered architecture:
   - Route
   - Controller
   - Service
   - Repository
5. Keep business rules in the service layer and database operations in the repository layer.
6. Reuse existing validation, response utilities, and centralized error handling.
7. Preserve all existing API contracts, request fields, response structures, status codes, and error behaviour.
8. Preserve atomic inventory updates and concurrency guarantees.
9. Preserve confirmed bookings, booking records, and booking price snapshots.
10. Do not introduce new functionality or change finalized business rules.
11. Do not modify or weaken committed tests.
12. Avoid unrelated changes to other Event APIs, Authentication, or Booking modules.

### Validation

- Run all Add Seats API tests.
- Run Event Creation, Event Update, Event Details, Event Search, and Event Listing tests.
- Run relevant authentication and authorization tests.
- Confirm all previously passing tests remain passing.
- Review the final diff and ensure changes are limited to this refactoring task.

### Strict TDD Boundary

This is **REFACTOR phase only**.

**Do not:**
- Add new test cases.
- Implement new functionality.
- Start another endpoint.
- Perform another RED or GREEN phase.
- Commit changes or execute any Git commit command.

When finished, report:
- Files changed.
- Refactoring improvements.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 19 / 24 — Admin Event Cancellation API — RED Phase                    -->
<!-- ============================================================================ -->

<a id="prompt-19"></a>

> **PROMPT 19 / 24 — Admin Event Cancellation API — RED Phase**

## Task: Admin Event Cancellation API — RED Phase Only

Write comprehensive integration tests for the admin-only endpoint:

`POST /api/events/:id/cancel`

### Objective
Define the expected event cancellation behaviour through failing integration tests, following the finalized Event Design document and existing project architecture.

### Test Scenarios

**1. Authorization**
- A guest cannot cancel an event (401).
- An authenticated USER cannot cancel an event (403).
- An authenticated ADMIN can cancel an eligible event successfully.

**2. Successful Event Cancellation**
- The event's administrative status changes to `CANCELLED`.
- The cancellation reason is recorded.
- The cancellation timestamp is recorded using server-side UTC time.
- The event becomes non-bookable immediately.
- The response contains the updated event's expected public details.
- The response follows the existing `{ success, message, data }` envelope.

**3. Confirmed Booking Cancellation and Simulated Refunds**
- All active `CONFIRMED` bookings associated with the event transition to `CANCELLED`.
- Their simulated refund status transitions to `REFUNDED`.
- Existing booking records and historical ticket information are preserved.
- Already cancelled bookings remain unchanged.
- No actual payment or money transfer is performed.

**4. Cancellation Eligibility and Time Boundaries**
- An upcoming event can be cancelled.
- A LIVE event can also be cancelled while `now < end_time`.
- An event cannot be cancelled at or after its `end_time`.
- An already cancelled event cannot be cancelled again.
- Test exact time boundaries using controlled server time rather than timing-dependent sleeps.

**5. Request Validation**
- Invalid event ID format is rejected.
- A valid but non-existent event ID returns the established not-found response.
- Missing or invalid cancellation reason is handled according to the finalized request contract.
- Invalid field types are rejected.
- Client-supplied status, cancellation timestamp, or other server-managed fields cannot override system values.

**6. Transaction and Data Integrity**
- Event status update and confirmed booking cancellation/refund updates execute atomically.
- If any operation fails, the entire transaction rolls back.
- No booking is left in an inconsistent intermediate state.
- Concurrent booking attempts cannot successfully book an event after its cancellation.
- Existing historical booking records remain accessible.

**7. Error Handling**
- Validation errors follow the existing centralized error format.
- Not-found and business-rule errors follow existing conventions.
- Unexpected database or transaction errors do not expose internal details.

### Important Instructions

1. Inspect the finalized Event Design document, Booking schema, Event schema, existing API contract, and current integration tests before writing tests.
2. Use the exact request field names, refund-status representation, validation rules, status codes, and response conventions established by the project.
3. The finalized design specifies simulated refund bookkeeping only; do not introduce payment gateway behaviour.
4. Follow the existing integration-testing approach using the real Express app and test database.
5. Use realistic fixtures containing multiple confirmed and already-cancelled bookings.
6. The project uses MongoDB transactions; ensure the tests follow the existing replica-set test setup.
7. Do not invent new business rules or modify existing tests to make new tests pass.

### Strict TDD Boundary

This is **RED phase only**.

1. Write the Event Cancellation integration tests.
2. Run the relevant test suite.
3. Confirm that the new tests fail because the endpoint or expected behaviour is not implemented.
4. Confirm existing unrelated tests remain passing.
5. Report the failing test names and reasons.

**Do not:**
- Implement production code.
- Begin GREEN or REFACTOR.
- Start another endpoint.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Stop after completing RED and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 20 / 24 — Admin Event Cancellation API — GREEN Phase                  -->
<!-- ============================================================================ -->

<a id="prompt-20"></a>

> **PROMPT 20 / 24 — Admin Event Cancellation API — GREEN Phase**

## Task: Admin Event Cancellation API — GREEN Phase Only

The RED phase for `POST /api/events/:id/cancel` is complete and committed. Implement the minimum production code required to make the committed tests pass.

### Objective
Implement the admin-only Event Cancellation API according to the finalized Event Design document, committed tests, and existing project architecture.

### Implementation Requirements

**1. Authorization**
- Allow only authenticated users with the `ADMIN` role.
- Guests must receive 401.
- Authenticated USER accounts must receive 403.
- Reuse existing `authenticate` and `authorize` middleware.

**2. Request Validation**
- Validate the event ID using existing validation conventions.
- Validate the cancellation reason according to the committed request contract.
- Reject invalid field types.
- Prevent clients from overriding server-managed fields, including administrative status and cancellation timestamp.

**3. Event Cancellation Logic**
- Retrieve the event and return the established not-found response if it does not exist.
- Allow cancellation when the current server time is strictly before `end_time`, including while the event is LIVE.
- Reject cancellation at or after `end_time`.
- Reject attempts to cancel an already cancelled event.
- Change the event's administrative status to `CANCELLED`.
- Record the cancellation reason and server-generated UTC cancellation timestamp.
- Ensure the event immediately becomes non-bookable.

**4. Confirmed Booking Cancellation**
- Find all `CONFIRMED` bookings associated with the event.
- Transition them to `CANCELLED`.
- Update their simulated refund status to `REFUNDED`.
- Preserve existing booking records, ticket information, and historical data.
- Leave already-cancelled bookings unchanged.
- Do not implement actual payment processing or money transfers.

**5. Transaction and Inventory Integrity**
- Execute the event cancellation and associated booking updates inside one MongoDB transaction.
- If any operation fails, roll back the entire transaction.
- Prevent booking operations from successfully reserving tickets after event cancellation.
- Follow the existing transaction and concurrency conventions.
- Do not unnecessarily modify inventory or historical booking data beyond the finalized cancellation rules.

**6. Architecture**
- Route: endpoint registration and middleware.
- Controller: HTTP request/response coordination.
- Service: cancellation eligibility and business rules.
- Repository: database operations.
- Reuse existing transaction utilities, validation, response utilities, and centralized error handling.
- Avoid duplicating existing logic.

**7. Response and Error Handling**
- Return the updated event's expected public details.
- Follow the existing response envelope:
  `{ success, message, data }`
- Handle validation, not-found, and business-rule errors consistently.
- Do not expose database internals or stack traces.

### Validation

- Run all committed Event Cancellation API tests.
- Run Event Creation, Event Update, Add Seats, Event Details, Event Search, and Event Listing tests.
- Run relevant authentication and authorization tests.
- Run relevant Booking tests if they already exist.
- Confirm all previously passing tests remain passing.
- Do not modify or weaken committed tests to make the implementation pass.

### Strict TDD Boundary

This is **GREEN phase only**.

**Do not:**
- Add new test cases.
- Refactor existing implementation.
- Start another endpoint.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Implement only what is necessary to pass the committed tests.

When finished, report:
- Files created or modified.
- Implementation summary.
- Transaction and concurrency handling.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval before proceeding to REFACTOR.**

---

<!-- ============================================================================ -->
<!-- PROMPT 21 / 24 — Admin Event Cancellation API — REFACTOR Phase               -->
<!-- ============================================================================ -->

<a id="prompt-21"></a>

> **PROMPT 21 / 24 — Admin Event Cancellation API — REFACTOR Phase**

## Task: Admin Event Cancellation API — REFACTOR Phase Only

The RED and GREEN phases for `POST /api/events/:id/cancel` are complete and committed. Now perform only the REFACTOR phase.

### Objective
Improve the internal code structure, readability, maintainability, and consistency of the Event Cancellation implementation without changing its existing behaviour.

### Instructions

1. Inspect the current Event Cancellation implementation, committed integration tests, and existing Event and Booking module architecture.
2. Identify opportunities to improve naming, separation of concerns, duplication, and unnecessary complexity.
3. Refactor only the code related to the Event Cancellation API.
4. Preserve the existing layered architecture:
   - Route
   - Controller
   - Service
   - Repository
5. Keep cancellation eligibility and business rules in the service layer.
6. Keep database operations in the repository layer.
7. Reuse existing transaction utilities, validation, response utilities, and centralized error handling.
8. Preserve the exact cancellation eligibility rules:
   - Upcoming and LIVE events can be cancelled strictly before `end_time`.
   - Events cannot be cancelled at or after `end_time`.
   - Already-cancelled events cannot be cancelled again.
9. Preserve cancellation reason and server-generated UTC cancellation timestamp.
10. Preserve atomic event and booking updates within the MongoDB transaction.
11. Preserve the transition of all `CONFIRMED` bookings to `CANCELLED` with simulated refund status `REFUNDED`.
12. Preserve already-cancelled bookings and historical booking records.
13. Do not introduce actual payment processing or money transfers.
14. Do not modify or weaken committed tests.
15. Avoid unrelated changes to other Event APIs, Booking APIs, or Authentication.

### Validation

- Run all Event Cancellation API tests.
- Run all existing Event Management API tests.
- Run relevant Authentication and Authorization tests.
- Run relevant Booking tests.
- Confirm all previously passing tests remain passing.
- Review the final diff and ensure changes are limited to this refactoring task.

### Strict TDD Boundary

This is **REFACTOR phase only**.

**Do not:**
- Add new test cases.
- Implement new functionality.
- Start another endpoint.
- Perform another RED or GREEN phase.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

When finished, report:
- Files changed.
- Refactoring improvements.
- Transaction and concurrency behaviour preserved.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 22 / 24 — Admin Event Deletion API — RED Phase                        -->
<!-- ============================================================================ -->

<a id="prompt-22"></a>

> **PROMPT 22 / 24 — Admin Event Deletion API — RED Phase**

## Task: Admin Event Deletion API — RED Phase Only

Write comprehensive integration tests for the admin-only endpoint:

`DELETE /api/events/:id`

### Objective
Define the expected event deletion behaviour through failing integration tests, following the finalized Event Design document and existing project architecture.

### Test Scenarios

**1. Authorization**
- A guest cannot delete an event (401).
- An authenticated USER cannot delete an event (403).
- An authenticated ADMIN can delete an eligible event successfully.

**2. Successful Deletion**
- An admin can delete an existing event that has zero lifetime bookings.
- The event is permanently removed from MongoDB.
- The response follows the existing standard `{ success, message, data }` envelope or established deletion response convention.
- A subsequent lookup confirms that the event no longer exists.

**3. Historical Booking Protection**
- Deletion is rejected if the event has at least one `CONFIRMED` booking.
- Deletion is rejected if the event has at least one `CANCELLED` booking.
- Deletion is rejected if all bookings are historical or already cancelled.
- The lifetime-booking check includes both current and past bookings.
- Rejected deletion must preserve the event and all its booking records.
- Historical booking and audit records must never be deleted as a side effect.

**4. Event State and Eligibility**
- An event with no lifetime bookings can be deleted according to the finalized deletion policy.
- Completed events with bookings cannot be deleted.
- Cancelled events with bookings cannot be deleted.
- Do not assume that an event's lifecycle state alone makes it deletable; lifetime booking history is the primary deletion safeguard.

**5. Request Validation**
- Invalid event ID format is rejected using existing validation conventions.
- A valid but non-existent event ID returns the established not-found response.
- Unexpected request fields must not affect deletion behaviour.

**6. Data Integrity and Concurrency**
- The lifetime-booking check and deletion must not allow an event with bookings to be deleted.
- A concurrent booking operation must not result in a booking referencing an event that has been deleted.
- Follow the project's existing MongoDB transaction and concurrency conventions.
- If deletion fails, the event and related records remain intact.

**7. Error Handling**
- Business-rule violations use the established error response and status conventions.
- Not-found and validation errors follow existing conventions.
- Database and unexpected errors do not expose internal details.

### Important Instructions

1. Inspect the finalized Event Design document, Event and Booking schemas, existing API contract, and current integration tests before writing tests.
2. The finalized rule is strict: hard deletion is permitted only when the event has **zero lifetime bookings**. Even one `CONFIRMED` or `CANCELLED` booking blocks deletion.
3. Use the exact response structure, status codes, validation rules, and error conventions already established by the project.
4. Follow the existing integration-testing approach using the real Express app and test database.
5. Use realistic event and booking fixtures to test both eligible and ineligible deletion cases.
6. Do not invent additional deletion policies or modify existing tests to make new tests pass.

### Strict TDD Boundary

This is **RED phase only**.

1. Write the Event Deletion integration tests.
2. Run the relevant test suite.
3. Confirm that the new tests fail because the endpoint or expected behaviour is not implemented.
4. Confirm existing unrelated tests remain passing.
5. Report the failing test names and reasons.

**Do not:**
- Implement production code.
- Begin GREEN or REFACTOR.
- Start another endpoint.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Stop after completing RED and wait for my approval.

---

<!-- ============================================================================ -->
<!-- PROMPT 23 / 24 — Admin Event Deletion API — GREEN Phase                      -->
<!-- ============================================================================ -->

<a id="prompt-23"></a>

> **PROMPT 23 / 24 — Admin Event Deletion API — GREEN Phase**

## Task: Admin Event Deletion API — GREEN Phase Only

The RED phase for `DELETE /api/events/:id` is complete and committed. Implement the minimum production code required to make the committed tests pass.

### Objective
Implement the admin-only Event Deletion API while strictly preserving historical booking records and the finalized deletion policy.

### Implementation Requirements

**1. Authorization**
- Allow only authenticated users with the `ADMIN` role.
- Guests must receive 401.
- Authenticated USER accounts must receive 403.
- Reuse existing `authenticate` and `authorize` middleware.

**2. Request Validation**
- Validate the event ID using existing validation conventions.
- Return the established not-found response when the event does not exist.
- Follow the existing centralized validation and error-handling conventions.

**3. Lifetime Booking Protection**

Before deleting an event, verify whether any booking record exists for it.

- If the event has zero lifetime bookings, deletion is permitted.
- If even one `CONFIRMED` booking exists, reject deletion.
- If even one `CANCELLED` booking exists, reject deletion.
- The check must include historical bookings, not just currently confirmed bookings.
- Do not rely only on available seats or current booking status to determine eligibility.

**4. Deletion Behaviour**
- Permanently delete the eligible event from MongoDB.
- Preserve the event if deletion is rejected.
- Never delete or modify booking records as a side effect.
- Ensure subsequent event lookup confirms successful deletion.
- Follow the existing deletion response convention and standard response envelope.

**5. Data Integrity and Concurrency**
- Ensure the lifetime-booking check and deletion are protected against concurrent booking operations.
- Follow the existing MongoDB transaction and concurrency conventions.
- Prevent a booking from being created against an event while it is being deleted.
- If any operation fails, avoid leaving inconsistent event or booking data.
- Reuse existing transaction utilities where appropriate.

**6. Architecture**
- Route: endpoint registration and authorization middleware.
- Controller: HTTP request/response coordination.
- Service: deletion eligibility and business rules.
- Repository: database operations.
- Reuse existing validation, response utilities, and centralized error handling.
- Avoid duplicating existing logic.

**7. Error Handling**
- Handle invalid IDs, missing events, and deletion restrictions consistently.
- Do not expose database internals or stack traces.

### Validation

- Run all committed Event Deletion API tests.
- Run Event Cancellation, Event Creation, Event Update, Add Seats, Event Details, Event Search, and Event Listing tests.
- Run relevant Authentication and Authorization tests.
- Run relevant Booking tests if already implemented.
- Confirm all previously passing tests remain passing.
- Do not modify or weaken committed tests to make the implementation pass.

### Strict TDD Boundary

This is **GREEN phase only**.

**Do not:**
- Add new test cases.
- Refactor existing implementation.
- Start another endpoint.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

Implement only what is necessary to pass the committed tests.

When finished, report:
- Files created or modified.
- Implementation summary.
- Lifetime-booking protection and concurrency handling.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval before proceeding to REFACTOR.**

---

<!-- ============================================================================ -->
<!-- PROMPT 24 / 24 — Admin Event Deletion API — REFACTOR Phase                   -->
<!-- ============================================================================ -->

<a id="prompt-24"></a>

> **PROMPT 24 / 24 — Admin Event Deletion API — REFACTOR Phase**

## Task: Admin Event Deletion API — REFACTOR Phase Only

The RED and GREEN phases for `DELETE /api/events/:id` are complete and committed. Now perform only the REFACTOR phase.

### Objective
Improve the internal code structure, readability, maintainability, and consistency of the Event Deletion implementation without changing its existing behaviour.

### Instructions

1. Inspect the current Event Deletion implementation, committed integration tests, and existing Event and Booking module architecture.
2. Identify opportunities to improve naming, separation of concerns, duplication, and unnecessary complexity.
3. Refactor only the code related to the Event Deletion API.
4. Preserve the existing layered architecture:
   - Route
   - Controller
   - Service
   - Repository
5. Keep deletion eligibility and business rules in the service layer.
6. Keep database operations in the repository layer.
7. Reuse existing transaction utilities, validation, response utilities, and centralized error handling.
8. Preserve the strict lifetime-booking deletion rule:
   - Deletion is permitted only when the event has zero lifetime bookings.
   - Even one CONFIRMED or CANCELLED booking must block deletion.
9. Preserve historical booking records and never delete or modify bookings as a side effect.
10. Preserve concurrency protections against a booking being created while the event is being deleted.
11. Preserve existing transaction and rollback behaviour.
12. Preserve all existing API contracts, response structures, status codes, and error behaviour.
13. Do not introduce new functionality or change finalized business rules.
14. Do not modify or weaken committed tests.
15. Avoid unrelated changes to other Event APIs, Booking APIs, or Authentication.

### Validation

- Run all Event Deletion API tests.
- Run all Event Management API tests, including Event Cancellation.
- Run relevant Authentication and Authorization tests.
- Run relevant Booking tests.
- Confirm all previously passing tests remain passing.
- Review the final diff and ensure changes are limited to this refactoring task.

### Strict TDD Boundary

This is **REFACTOR phase only**.

**Do not:**
- Add new test cases.
- Implement new functionality.
- Start another endpoint.
- Perform another RED or GREEN phase.
- Modify unrelated modules.
- Commit changes or execute any Git commit command.

When finished, report:
- Files changed.
- Refactoring improvements.
- Lifetime-booking protection and concurrency behaviour preserved.
- Test results.
- Any remaining concerns.

**Stop and wait for my approval.**
