# EventGrid — Authentication & Project Setup Prompts

> Sequential initialization and strict TDD (RED / GREEN / REFACTOR) prompts for the project setup and authentication module. (16 prompts)

## Prompt Index

1. [Prompt 01 — Task 01: Initialize Project Structure and Development Tooling](#prompt-01)
2. [Prompt 02 — Task 02A: User Registration API — RED Phase](#prompt-02)
3. [Prompt 03 — Task 02B: User Registration API — GREEN Phase](#prompt-03)
4. [Prompt 04 — Task 02C: User Registration Module — REFACTOR Phase](#prompt-04)
5. [Prompt 05 — User Login API — RED Phase](#prompt-05)
6. [Prompt 06 — User Login API — GREEN Phase](#prompt-06)
7. [Prompt 07 — User Login API — REFACTOR Phase](#prompt-07)
8. [Prompt 08 — JWT Authentication Middleware — RED Phase](#prompt-08)
9. [Prompt 09 — JWT Authentication Middleware — GREEN Phase](#prompt-09)
10. [Prompt 10 — JWT Authentication Middleware — REFACTOR Phase](#prompt-10)
11. [Prompt 11 — Role-Based Authorization Middleware (RBAC) — RED Phase](#prompt-11)
12. [Prompt 12 — Role-Based Authorization Middleware (RBAC) — GREEN Phase](#prompt-12)
13. [Prompt 13 — Role-Based Authorization Middleware (RBAC) — REFACTOR Phase](#prompt-13)
14. [Prompt 14 — Environment-Based Admin Account Seeding — RED Phase](#prompt-14)
15. [Prompt 15 — Environment-Based Admin Account Seeding — GREEN Phase](#prompt-15)
16. [Prompt 16 — Environment-Based Admin Account Seeding — REFACTOR Phase](#prompt-16)

---

<!-- ============================================================================ -->
<!-- PROMPT 01 / 16 — Task 01: Initialize Project Structure and Development Tooling -->
<!-- ============================================================================ -->

<a id="prompt-01"></a>

> **PROMPT 01 / 16 — Task 01: Initialize Project Structure and Development Tooling**

# Task 01: Initialize Project Structure and Development Tooling

You are working on the **Event Ticket Booking System**, developed as part of the Incubyte TDD Kata assessment.

Your current responsibility is strictly limited to establishing the project folder structure, initializing the backend and frontend applications, and configuring the development tooling.

## 1. Before Making Changes

Inspect the existing repository.

- Identify the existing root directory and files.
- Check whether Git initialization and initial repository setup have already been completed.
- Do not overwrite existing files unnecessarily.
- Preserve existing Git configuration and history.
- Do not initialize another Git repository.
- Do not create commits or execute Git commit commands.

## 2. Technology Stack

**Backend**
- Node.js (target Node.js 20 or newer).
- Express.js.
- MongoDB.
- Mongoose.
- Native JavaScript ES Modules.

**Frontend**
- React.
- Vite.
- JavaScript ES Modules.
- Tailwind CSS v4.
- React Router.
- Axios.

**Backend Development Tooling**
- Jest.
- Supertest.
- ESLint.
- Prettier.
- Nodemon.
- Cross-env.

**Frontend Development Tooling**
- Oxlint.
- Vite.
- Vitest.
- React Testing Library.

Use compatible, currently maintained package versions.

## 3. Repository Structure

Establish the following architecture:

### Backend

Create:

backend/src/
- config/
- constants/
- controllers/
- middleware/
- models/
- repositories/
- routes/
- scripts/
- services/
- tests/
  - auth/
  - events/
- utils/
- validators/

Create the necessary backend entry points:

- src/app.js
- src/server.js

Responsibilities:

- app.js: Configure and compose the Express application.
- server.js: Load configuration, connect to MongoDB, and start the HTTP server.

Configure the backend as an independent npm application with:
- package.json
- package-lock.json
- .env.example
- .gitignore
- ESLint configuration.
- Prettier configuration.
- Jest configuration.
- Nodemon configuration.
- README.md.

Configure native ES Modules using "type": "module".

Configure useful npm scripts:

- start
- dev
- test
- test:watch
- lint
- lint:fix
- format

Configure Jest to support ES Modules and Supertest integration testing.

Do not implement authentication, event management, booking, or any business logic.

### Frontend

Create:

frontend/src/
- api/
- assets/
- components/
- context/
- hooks/
- layouts/
- pages/
- routes/
- services/
- utils/

Create the necessary frontend entry points:

- src/main.jsx
- src/App.jsx
- src/index.css

Configure:
- React + Vite.
- Tailwind CSS v4.
- React Router.
- Axios.
- Oxlint.
- Prettier.
- Vitest and React Testing Library.

Create the necessary Vite, Tailwind, and lint configuration files.

Configure:
- package.json
- package-lock.json
- .env.example
- .gitignore
- vercel.json
- README.md

Provide a minimal application entry point that can render successfully.

Do not build the actual application UI or any business features.

## 4. Root-Level Configuration

At the repository root, maintain:

- README.md
- .gitignore
- prompts/

Do not introduce a root package.json or npm workspace manager. Backend and frontend must remain independent npm applications.

Configure the root .gitignore to exclude:
- node_modules/
- .env and environment secrets.
- dist/ and build/.
- coverage/.
- logs.
- OS-generated files.
- editor-specific folders.
- temporary files.

Do not ignore the prompts/ directory because it will contain the required AI conversation history for the assessment.

## 5. Environment Configuration

Create appropriate .env.example files.

Backend variables should include:
- PORT
- NODE_ENV
- MONGODB_URI
- JWT_SECRET
- JWT_EXPIRES_IN
- CORS_ORIGIN
- ADMIN_NAME
- ADMIN_EMAIL
- ADMIN_PASSWORD

Frontend variables should include:
- VITE_API_BASE_URL

Never create actual credentials or commit real secrets.

## 6. Architecture Boundaries

Respect these architectural boundaries from the engineering reference:

Backend:

Routes → Validators & Middleware → Controllers → Services → Repositories → Models

Frontend:

Pages → Components → Hooks → Context → Services → API

Keep the backend Express application independent from the HTTP server startup so it can later be tested using Supertest.

Do not put business logic inside controllers, routes, or repositories.

Do not create unnecessary abstractions.

## 7. Verification

After creating the structure:

1. Install backend dependencies.
2. Install frontend dependencies.
3. Verify that both applications can start.
4. Verify that the frontend production build succeeds.
5. Verify that the backend Jest test runner executes successfully.
6. Verify that linting and formatting configurations work.
7. Verify that environment files and node_modules are correctly ignored by Git.
8. Report any configuration issues instead of hiding them.

## 8. Strict Scope Restrictions

This task is ONLY for project initialization.

Do NOT implement:
- User registration or login.
- JWT authentication logic.
- Admin authorization.
- Event CRUD.
- Event search.
- Ticket booking.
- Seat management.
- Booking cancellation.
- MongoDB business schemas.
- Database seed logic.
- Actual frontend pages or business components.

These will be implemented in separate tasks using the Red-Green-Refactor TDD approach.

## 9. Final Report

After completion, provide:

1. Final folder structure.
2. Files created and their responsibilities.
3. Installed dependencies and their purposes.
4. Configured npm scripts.
5. Environment variables required.
6. Verification commands executed and their results.
7. Any known limitations or pending setup.

Do not execute Git commits. I will inspect the changes and commit them manually.

Follow the supplied Engineering Architecture & TDD Reference as the architectural baseline.

---

<!-- ============================================================================ -->
<!-- PROMPT 02 / 16 — Task 02A: User Registration API — RED Phase                 -->
<!-- ============================================================================ -->

<a id="prompt-02"></a>

> **PROMPT 02 / 16 — Task 02A: User Registration API — RED Phase**

# Task 02A: Write Failing Tests for User Registration API (RED Phase ONLY)

We are implementing the Event Ticket Booking System using strict Test-Driven Development.

Current branch: `feature/auth`

Target API: `POST /api/auth/register`

## Your ONLY responsibility

Write comprehensive failing integration tests for the user registration API using Jest and Supertest.

### Test scenarios

1. Valid registration returns HTTP 201.
2. User is persisted in MongoDB.
3. Default role is USER.
4. Account is active by default.
5. Password is hashed using bcrypt.
6. Password is never included in the API response.
7. Missing name returns HTTP 400.
8. Missing email returns HTTP 400.
9. Invalid email returns HTTP 400.
10. Missing password returns HTTP 400.
11. Password below minimum length returns HTTP 400.
12. Invalid input types return HTTP 400.
13. Empty request body returns HTTP 400.
14. Client-supplied ADMIN role is never accepted.
15. Duplicate email returns HTTP 409.
16. Email uniqueness is case-insensitive.

Create:

`backend/src/tests/auth/register.test.js`

Use:
- Real Express application.
- Real MongoDB test database.
- Supertest HTTP integration tests.
- Jest.
- AAA pattern (Arrange, Act, Assert).
- Independent test setup and cleanup.

## Strict TDD restrictions

**YOU MUST STOP AFTER THE RED PHASE.**

- Do not implement the registration API.
- Do not create or modify controllers, services, repositories, models, routes, or validators to make tests pass.
- Do not write production business logic.
- Do not fix failing tests by changing their expectations.
- Do not proceed to GREEN.
- Do not proceed to REFACTOR.
- Do not execute Git commits.

If the required application infrastructure already exists, use it without modifying it.

If the existing infrastructure is insufficient to execute the tests, report the missing prerequisite instead of implementing the registration feature.

## Required execution

1. Inspect existing backend infrastructure.
2. Write registration integration tests only.
3. Run the registration test suite.
4. Confirm tests fail for the expected reasons.
5. Distinguish expected RED failures from test infrastructure errors.

## Final response

Report:
- Test file created.
- Number of test cases.
- Test execution command.
- Actual failing test results.
- Confirmation that no production implementation was added.
- Any infrastructure blockers.

**STOP HERE AND WAIT FOR MY APPROVAL.**

---

<!-- ============================================================================ -->
<!-- PROMPT 03 / 16 — Task 02B: User Registration API — GREEN Phase               -->
<!-- ============================================================================ -->

<a id="prompt-03"></a>

> **PROMPT 03 / 16 — Task 02B: User Registration API — GREEN Phase**

# Task 02B: Implement User Registration API (GREEN Phase ONLY)

We are continuing the Event Ticket Booking System on the `feature/auth` branch.

The RED phase for `POST /api/auth/register` has already been completed and committed.

## Objective

Implement the minimum production code required to make the existing registration integration tests pass.

## 1. First inspect

- Read the existing registration tests.
- Inspect the existing backend architecture.
- Understand the current models, routes, middleware, database configuration and error handling.
- Preserve existing test cases and expectations.

## 2. Implement the registration functionality

Follow the established architecture:

Routes → Validators → Middleware → Controllers → Services → Repositories → Models.

Implement only the required components:

- User Mongoose model.
- User repository.
- Authentication service.
- Authentication controller.
- Authentication routes.
- Registration validators.
- Required shared validation or response utilities, if missing.

## 3. Business and security requirements

- Accept name, email and password.
- Normalize email addresses.
- Validate required fields and input formats.
- Hash passwords using bcryptjs with 10 salt rounds.
- Assign `USER` role server-side.
- Never allow public registration to create an ADMIN.
- Set account active by default.
- Enforce case-insensitive email uniqueness.
- Handle duplicate email with HTTP 409.
- Never expose password hashes in API responses.
- Follow the existing `{ success, message, data }` response convention.
- Use centralized error handling.

## 4. GREEN phase restrictions

- Do not modify or weaken existing RED-phase tests.
- Do not remove failing test cases.
- Do not change expected test outcomes just to make tests pass.
- Do not implement login.
- Do not implement JWT generation or authentication middleware.
- Do not implement authorization middleware.
- Do not implement admin seeding.
- Do not perform unrelated refactoring.
- Do not execute Git commits.

## 5. Verification

1. Run the registration test suite.
2. Fix production implementation issues until all registration tests pass.
3. Run the complete existing backend test suite.
4. Run backend lint checks.
5. Verify MongoDB persistence and password hashing.

If a failure is caused by missing infrastructure rather than registration implementation, report it instead of changing unrelated components.

## 6. Final report

Provide:
- Production files created or modified.
- Registration functionality implemented.
- Previous RED tests and their final results.
- Complete backend test results.
- Lint results.
- Any outstanding issues.

**STOP after GREEN. Do not proceed to REFACTOR. Wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 04 / 16 — Task 02C: User Registration Module — REFACTOR Phase         -->
<!-- ============================================================================ -->

<a id="prompt-04"></a>

> **PROMPT 04 / 16 — Task 02C: User Registration Module — REFACTOR Phase**

# Task 02C: Refactor User Registration Module

Current branch: `feature/auth`

The RED and GREEN phases for `POST /api/auth/register` are complete and committed.

## Objective

Improve the maintainability, readability, and architecture of the existing registration implementation without changing its behavior.

### 1. Inspect existing implementation

Review:
- User model
- User repository
- Auth service
- Auth controller
- Auth routes
- Registration validators
- Shared middleware and utilities
- Registration integration tests

### 2. Refactoring requirements

- Keep controllers thin.
- Keep business logic inside services.
- Keep database operations inside repositories.
- Remove duplicated validation and error-handling logic.
- Ensure consistent response formatting.
- Ensure password sanitization is centralized and reliable.
- Keep email normalization consistent.
- Verify Mongoose schema and unique index configuration.
- Improve naming and readability.
- Remove unused imports and unnecessary code.
- Avoid unnecessary abstractions.

### 3. Strict restrictions

- Do not add new registration features.
- Do not change API contracts or response formats.
- Do not weaken or modify existing tests.
- Do not implement login or JWT functionality.
- Do not implement authentication or authorization middleware.
- Do not modify unrelated modules.
- Do not execute Git commits.

### 4. Verification

Run:
1. Registration integration tests.
2. Complete backend test suite.
3. ESLint.
4. Formatting checks.

All previously passing tests must remain passing.

### 5. Final report

Report:
- Files refactored.
- Improvements made.
- Tests executed and results.
- Any remaining technical debt.

**STOP after REFACTOR. Wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 05 / 16 — User Login API — RED Phase                                  -->
<!-- ============================================================================ -->

<a id="prompt-05"></a>

> **PROMPT 05 / 16 — User Login API — RED Phase**

We are following strict Test-Driven Development (TDD). The User Registration API has completed its implementation and refactoring. Now we are starting the Login API.

## Task: RED Phase — Write failing integration tests for User Login

Implement ONLY the RED phase for:

`POST /api/auth/login`

### 1. First inspect the existing project
- Review the existing backend architecture, test setup, registration tests, User model, and API response conventions.
- Follow the established project structure and existing conventions.
- Reuse the real Express application and MongoDB test database.

### 2. Write integration tests

Create the login test file in the appropriate existing test directory, preferably:

`backend/src/tests/auth/login.test.js`

Cover these scenarios according to the existing project design:

**Successful login**
- Valid registered user credentials return HTTP 200.
- Response follows the established `{ success, message, data }` structure.
- Response contains a valid JWT.
- Token contains the expected user identity and role (`USER`).
- Password is never returned.
- User can log in using the normalized email address.

**Invalid credentials**
- Incorrect password returns HTTP 401.
- Non-existent email returns HTTP 401.
- Missing email or password returns the established validation error response.
- Invalid email format returns the established validation error response.
- Empty request body is handled correctly.
- Inactive account cannot log in.

**Security**
- Password must never appear in the response.
- Authentication errors must not reveal whether the email exists or the password was incorrect.
- Login must not allow a client to choose or override their role.

Use the existing password and validation policies. Do not invent new business rules.

### 3. Strict TDD boundaries

This is the RED phase ONLY.

- Write or update integration tests only.
- Do not implement login functionality.
- Do not modify controllers, services, repositories, models, routes, middleware, or production code to make tests pass.
- Do not modify existing registration tests.
- Do not start JWT middleware, authorization middleware, admin seeding, or other authentication features.
- Do not perform GREEN or REFACTOR.
- Do not execute Git commit commands.

### 4. Verify RED phase
Run the new login tests.

Confirm that:
- Tests fail because the login functionality is not implemented.
- Failures are genuine feature-related failures, not MongoDB, configuration, or test infrastructure errors.
- Existing registration tests remain passing.

Provide a concise report listing the tests written and their failure results.

**STOP after completing RED. Wait for my approval before implementing anything.**

---

<!-- ============================================================================ -->
<!-- PROMPT 06 / 16 — User Login API — GREEN Phase                                -->
<!-- ============================================================================ -->

<a id="prompt-06"></a>

> **PROMPT 06 / 16 — User Login API — GREEN Phase**

We are following strict Test-Driven Development (TDD).

The RED phase for the User Login API has been completed and committed. Now implement ONLY the GREEN phase.

## Task: GREEN Phase — Implement User Login

Endpoint:

`POST /api/auth/login`

### 1. Inspect before implementation
- Review the failing login integration tests.
- Review the existing registration implementation, User model, repository, AuthService, AuthController, routes, validation middleware, and error handling.
- Reuse existing components wherever possible.
- Follow the established layered architecture and response conventions.

### 2. Implement the minimum required functionality

Implement login so that all committed login tests pass.

Expected responsibilities:

**Validation**
- Validate email and password using the existing validation conventions.
- Normalize email consistently with registration.

**Authentication service**
- Find the user using the normalized email.
- Verify the submitted password against the stored bcrypt hash.
- Reject incorrect credentials and non-existent accounts with the same generic authentication error.
- Reject inactive accounts.
- Generate a signed JWT using the project's existing configuration and conventions.
- Include the expected user identity and role in the token.
- Never trust a role supplied by the client.

**Controller and route**
- Keep the controller focused on HTTP request/response handling.
- Delegate authentication logic to the service.
- Follow the existing response envelope: `{ success, message, data }`.
- Never return the password or password hash.

**Security**
- Use the existing JWT secret and configuration.
- Follow the agreed token expiry policy.
- Do not expose internal errors or sensitive account information.

### 3. Strict implementation boundaries

This is the GREEN phase ONLY.

- Implement only what is necessary for the login tests to pass.
- Do not modify the committed login tests to make them pass.
- Do not change registration behavior unless a genuine shared-code defect blocks login; report such a blocker instead of making unrelated changes.
- Do not implement JWT authentication middleware.
- Do not implement role authorization middleware.
- Do not implement admin account seeding.
- Do not start other APIs or features.
- Do not perform REFACTOR.
- Do not execute Git commit commands.

### 4. Verify GREEN
Run:
1. The login integration tests.
2. The registration integration tests.
3. The complete backend test suite.
4. Existing lint and formatting checks.

Report:
- Files created or modified.
- Login tests passing.
- Registration tests still passing.
- Full test-suite and lint results.
- Any unresolved issues.

**STOP after GREEN. Do not refactor or proceed to another feature. Wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 07 / 16 — User Login API — REFACTOR Phase                             -->
<!-- ============================================================================ -->

<a id="prompt-07"></a>

> **PROMPT 07 / 16 — User Login API — REFACTOR Phase**

We are following strict Test-Driven Development (TDD).

The RED and GREEN phases for the User Login API have been completed and committed. Now perform ONLY the REFACTOR phase.

## Task: REFACTOR — Improve Login Implementation

Endpoint:

`POST /api/auth/login`

### 1. Inspect the implementation

Review the login-related code and its integration with the existing registration flow:

- Auth routes
- Auth controller
- Auth service
- User repository
- User model
- Validation schemas and middleware
- JWT utility/configuration
- Centralized error handling
- Login and registration integration tests

### 2. Refactoring objectives

Improve code quality without changing behavior:

- Keep the controller thin and move business logic into the service.
- Keep database access inside the repository.
- Reuse existing validation, error-handling, and response utilities.
- Avoid duplicated authentication logic.
- Ensure email normalization is consistent with registration.
- Keep password verification and JWT generation responsibilities clearly separated where appropriate.
- Ensure JWT configuration is centralized rather than duplicated.
- Ensure sensitive user fields are never exposed in API responses.
- Improve naming, readability, and maintainability.
- Remove unused imports, redundant code, and unnecessary abstractions.
- Maintain consistent error handling for invalid credentials and inactive accounts.

### 3. Strict refactoring boundaries

This is the REFACTOR phase ONLY.

- Do not add new features or endpoints.
- Do not change the API contract, status codes, response structure, or existing business rules.
- Do not modify or weaken committed tests.
- Do not implement authentication middleware, authorization middleware, or admin seeding.
- Do not refactor unrelated modules.
- Do not perform another RED or GREEN cycle.
- Do not execute Git commit commands.

If you discover a genuine defect that requires behavior changes, report it separately instead of silently changing the contract.

### 4. Verify after refactoring

Run:
1. Login integration tests.
2. Registration integration tests.
3. Complete backend test suite.
4. Existing lint and formatting checks.

Report the files changed and verification results.

**STOP after completing REFACTOR. Wait for my approval before starting another feature.**

---

<!-- ============================================================================ -->
<!-- PROMPT 08 / 16 — JWT Authentication Middleware — RED Phase                   -->
<!-- ============================================================================ -->

<a id="prompt-08"></a>

> **PROMPT 08 / 16 — JWT Authentication Middleware — RED Phase**

We are following strict Test-Driven Development (TDD). Registration and Login have completed their RED, GREEN, and REFACTOR cycles.

Now start the next feature.

# Task: RED Phase — JWT Authentication Middleware

Expected middleware:

`backend/src/middleware/authenticate.js`

Test file:

`backend/src/tests/auth/auth.middleware.test.js`

## 1. Inspect the existing project

Before writing tests, inspect:

- Existing Express application setup.
- User model and repository.
- Login implementation and JWT configuration.
- Existing middleware and error-handling conventions.
- Test database setup and integration test patterns.

Follow the existing architecture. Use the finalized security requirements: JWT Bearer authentication, `USER` and `ADMIN` roles, and a one-hour token expiry.

## 2. Write integration tests

Test the authentication middleware using the real Express application infrastructure and MongoDB.

If no existing protected endpoint is available yet, create a test-only Express harness that mounts the authentication middleware on a temporary protected test route. Do not add a production endpoint just for testing.

Cover these scenarios:

### Successful authentication
- A valid Bearer token authenticates an existing active user.
- The authenticated user's current database identity and role are attached to the request.
- The protected test route receives the authenticated user.
- Authentication works for both `USER` and `ADMIN`.

### Missing or malformed token
- Missing Authorization header returns HTTP 401.
- Empty Bearer token returns HTTP 401.
- Incorrect authorization scheme, such as `Token <token>`, returns HTTP 401.
- Malformed JWT returns HTTP 401.

### Invalid or expired token
- Token signed with an incorrect secret returns HTTP 401.
- Expired JWT returns HTTP 401.
- Token with an invalid payload or missing required user identity returns HTTP 401.

### Account validation
- A valid token belonging to a user who no longer exists in the database returns HTTP 401.
- A valid token belonging to an inactive user returns HTTP 401.
- If a user's role changes after token issuance, authentication must attach the current database role rather than blindly trusting a stale role claim.

### Error responses
- Follow the existing `{ success, message, data }` response convention.
- Missing token should use the established authentication error message: `Access token is required`.
- Invalid, malformed, or expired tokens should use: `Invalid or expired token`.
- Do not expose JWT secrets, token internals, stack traces, or sensitive user information.

## 3. Strict TDD boundaries

This is the RED phase ONLY.

- Write integration tests only.
- Do not implement authentication middleware.
- Do not modify production controllers, services, repositories, models, routes, or utilities.
- Do not modify existing registration or login tests.
- Do not implement authorization middleware.
- Do not implement admin seeding.
- Do not start event or booking APIs.
- Do not perform GREEN or REFACTOR.
- Do not execute Git commit commands.

If the expected middleware module does not exist, let the tests expose that missing implementation. Do not create a production placeholder just to make the tests load.

## 4. Verify RED

Run the new middleware test suite.

Confirm:
- The tests fail because the authentication middleware is not implemented or does not meet the expected behavior.
- Failures are not caused by MongoDB, environment configuration, or unrelated test infrastructure issues.
- Existing registration and login tests remain passing.

Report the test cases, failure results, and any infrastructure blockers.

**STOP after RED. Wait for my approval before implementing the middleware.**

---

<!-- ============================================================================ -->
<!-- PROMPT 09 / 16 — JWT Authentication Middleware — GREEN Phase                 -->
<!-- ============================================================================ -->

<a id="prompt-09"></a>

> **PROMPT 09 / 16 — JWT Authentication Middleware — GREEN Phase**

We are following strict Test-Driven Development (TDD).

The RED phase for JWT Authentication Middleware has been completed and committed. Now implement ONLY the GREEN phase.

# Task: GREEN Phase — Implement JWT Authentication Middleware

Target file:

`backend/src/middleware/authenticate.js`

## 1. Inspect before implementation

Review:
- The committed authentication middleware integration tests.
- Existing login implementation and JWT signing configuration.
- User model and repository.
- Existing error classes and centralized error handler.
- Express application and middleware registration conventions.

Reuse existing utilities and follow the established layered architecture. Do not introduce duplicate JWT configuration or error-handling mechanisms.

## 2. Implement authentication middleware

Implement the middleware to satisfy the committed tests.

### Bearer token extraction
- Read the `Authorization` header.
- Require the `Bearer <token>` format.
- Return HTTP 401 with `Access token is required` when the token is missing.
- Reject malformed authorization headers.

### JWT verification
- Verify the token signature using the existing JWT secret/configuration.
- Enforce token expiration.
- Reject malformed, invalid, expired, or incorrectly signed tokens.
- Return HTTP 401 with `Invalid or expired token` for invalid tokens.
- Never expose JWT verification internals or secrets.

### Load the current user
- Extract the user identity using the claim convention established by the existing login implementation.
- Load the user from MongoDB using the existing repository.
- Reject tokens whose user no longer exists.
- Reject inactive accounts.
- Attach the current database user to `req.user`.
- Use the current database role, not a potentially stale role claim from the JWT.
- Do not expose the password or password hash through `req.user` or the test route response.

### Error handling
- Follow the existing centralized error-handling conventions.
- Keep authentication failures consistent with the committed tests.
- Pass unexpected errors to the centralized error handler where appropriate.

## 3. Architecture requirements

- Keep authentication logic inside the middleware.
- Reuse the existing User repository for database access.
- Reuse existing JWT configuration.
- Do not duplicate authentication logic inside controllers.
- Do not add unnecessary abstractions.

## 4. Strict GREEN boundaries

This is the GREEN phase ONLY.

- Implement only JWT authentication middleware.
- Do not modify committed tests to make them pass.
- Do not change registration or login behavior.
- Do not implement role authorization middleware.
- Do not implement admin account seeding.
- Do not add event or booking endpoints.
- Do not perform REFACTOR.
- Do not execute Git commit commands.

If a committed test conflicts with the existing agreed architecture, report the conflict instead of silently changing the test or contract.

## 5. Verify GREEN

Run:
1. JWT authentication middleware integration tests.
2. Registration integration tests.
3. Login integration tests.
4. Complete backend test suite.
5. Existing lint and formatting checks.

Report:
- Files created or modified.
- Middleware behavior implemented.
- Test results for all authentication features.
- Full backend test and lint results.
- Any unresolved issues.

**STOP after GREEN. Do not refactor or begin authorization middleware. Wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 10 / 16 — JWT Authentication Middleware — REFACTOR Phase              -->
<!-- ============================================================================ -->

<a id="prompt-10"></a>

> **PROMPT 10 / 16 — JWT Authentication Middleware — REFACTOR Phase**

We are following strict Test-Driven Development (TDD).

The RED and GREEN phases for JWT Authentication Middleware have been completed and committed. Now perform ONLY the REFACTOR phase.

# Task: REFACTOR — JWT Authentication Middleware

Target file:

`backend/src/middleware/authenticate.js`

## 1. Inspect the implementation

Review:
- Authentication middleware.
- User repository and model.
- JWT configuration and login token generation.
- Centralized error handling.
- Existing registration, login, and middleware integration tests.

## 2. Refactoring objectives

Improve maintainability without changing behavior:

- Keep token extraction and verification logic clear and readable.
- Reuse centralized JWT configuration.
- Reuse the existing User repository.
- Keep database lookup and account-status checks consistent.
- Ensure `req.user` contains the current database user and role.
- Ensure sensitive fields such as password hashes are never exposed.
- Remove duplicated error-handling logic.
- Use consistent error messages and status codes.
- Remove unused imports and redundant code.
- Follow existing naming and formatting conventions.
- Avoid unnecessary abstractions or dependencies.

## 3. Strict REFACTOR boundaries

This is the REFACTOR phase ONLY.

- Do not add new functionality.
- Do not change authentication behavior or API contracts.
- Do not modify or weaken committed tests.
- Do not change registration or login implementation.
- Do not implement authorization middleware.
- Do not implement admin seeding.
- Do not refactor unrelated modules.
- Do not execute Git commit commands.

If you discover a genuine security defect requiring a behavior change, report it separately rather than silently changing the contract.

## 4. Verify after refactoring

Run:
1. JWT authentication middleware integration tests.
2. Registration integration tests.
3. Login integration tests.
4. Complete backend test suite.
5. Existing lint and formatting checks.

Report all modified files and verification results.

**STOP after REFACTOR. Wait for my approval before starting another feature.**

---

<!-- ============================================================================ -->
<!-- PROMPT 11 / 16 — Role-Based Authorization Middleware (RBAC) — RED Phase      -->
<!-- ============================================================================ -->

<a id="prompt-11"></a>

> **PROMPT 11 / 16 — Role-Based Authorization Middleware (RBAC) — RED Phase**

We are following strict Test-Driven Development (TDD).

Registration, Login, and JWT Authentication Middleware have completed their RED, GREEN, and REFACTOR cycles.

Now start the next feature.

# Task: RED Phase — Role-Based Authorization Middleware (RBAC)

Expected middleware:

`backend/src/middleware/authorize.js`

Test file:

`backend/src/tests/auth/authorize.middleware.test.js`

## 1. Inspect the existing project

Before writing tests, inspect:

- Existing `authenticate.js` middleware.
- Existing authentication middleware integration tests.
- User model and role definitions.
- Express application and middleware conventions.
- Centralized error handling.
- Existing test setup and response format.

Follow the established project architecture.

Use exactly these roles:

- `USER`
- `ADMIN`

Do not introduce additional roles.

## 2. Write integration tests

Test authorization using the real Express application infrastructure.

If no suitable production endpoint exists yet, create a test-only Express harness that mounts the existing authentication middleware followed by the authorization middleware. Do not add production endpoints for testing.

### A. Successful authorization

- An authenticated `USER` can access a route that allows `USER`.
- An authenticated `ADMIN` can access a route that allows `ADMIN`.
- An authenticated user can access a route when their role is explicitly included in the allowed roles.
- Authorization uses the current database role attached by `authenticate.js`.

### B. Insufficient permissions

- An authenticated `USER` accessing an `ADMIN`-only route receives HTTP 403.
- An authenticated `ADMIN` accessing a `USER`-only route receives HTTP 403.
- The response follows the existing `{ success, message, data }` convention.
- The response does not expose internal implementation details.

### C. Authentication boundary

- An unauthenticated request must not access a protected route.
- Missing or invalid tokens must be rejected by authentication with HTTP 401 before authorization executes.
- Authorization must not treat a missing `req.user` as an authenticated user.

### D. Middleware configuration

- A route with no permitted role configuration must not accidentally grant access.
- Invalid role configuration must be handled safely according to the project's existing error conventions.
- The middleware must support the allowed-role configuration established by the implementation.

Do not add behavior that conflicts with the existing architecture.

## 3. Strict TDD boundaries

This is the RED phase ONLY.

- Write integration tests only.
- Do not implement `authorize.js`.
- Do not modify `authenticate.js`.
- Do not modify controllers, services, repositories, models, routes, or production configuration.
- Do not modify committed registration, login, or authentication middleware tests.
- Do not implement admin account seeding.
- Do not start event or booking APIs.
- Do not perform GREEN or REFACTOR.
- Do not execute Git commit commands.

If the test harness needs an authorization middleware that does not exist yet, let the tests expose that missing implementation. Do not create a production placeholder.

## 4. Verify RED

Run the new authorization middleware test suite.

Confirm:
- Tests fail because authorization middleware is not implemented.
- Failures are not caused by MongoDB, environment configuration, or unrelated test infrastructure errors.
- Existing registration, login, and authentication middleware tests remain passing.

Report:
- Test cases written.
- Expected and actual results.
- Infrastructure blockers, if any.

**STOP after RED. Wait for my approval before implementing authorization middleware.**

---

<!-- ============================================================================ -->
<!-- PROMPT 12 / 16 — Role-Based Authorization Middleware (RBAC) — GREEN Phase    -->
<!-- ============================================================================ -->

<a id="prompt-12"></a>

> **PROMPT 12 / 16 — Role-Based Authorization Middleware (RBAC) — GREEN Phase**

We are following strict Test-Driven Development (TDD).

The RED phase for Role-Based Authorization Middleware (RBAC) has been completed and committed. Now implement ONLY the GREEN phase.

# Task: GREEN Phase — Implement RBAC Authorization Middleware

Target file:

`backend/src/middleware/authorize.js`

## 1. Inspect before implementation

Review:
- The committed authorization middleware integration tests.
- Existing `authenticate.js` middleware.
- User model and role definitions.
- Centralized error-handling conventions.
- Existing Express application and middleware patterns.

Follow the established architecture and reuse existing utilities.

The system has exactly two roles:

- `USER`
- `ADMIN`

## 2. Implement authorization middleware

Implement a reusable authorization middleware that accepts allowed roles and checks the authenticated user's role.

### A. Authentication boundary
- Authorization must require `req.user` to exist.
- It must not independently verify JWTs or replace `authenticate.js`.
- If no authenticated user exists, reject the request with HTTP 401 using the existing error conventions.

### B. Role validation
- Read the role from `req.user`, which is populated by `authenticate.js`.
- Compare against the allowed roles passed to the middleware.
- Allow access when the authenticated user's role is explicitly included.
- Reject insufficient permissions with HTTP 403.
- Never trust a role supplied through request body, query parameters, or headers.

### C. Middleware configuration
- Support the allowed-role configuration established by the committed tests.
- Reject missing, empty, or invalid role configuration safely.
- Do not accidentally grant access when configuration is invalid.
- Do not introduce roles beyond `USER` and `ADMIN`.

### D. Error handling
- Follow the existing `{ success, message, data }` response convention.
- Use the project's established error-handling mechanism.
- Do not expose internal implementation details.

## 3. Architecture requirements

- Keep authorization logic inside `authorize.js`.
- Keep JWT verification inside `authenticate.js`.
- Do not duplicate database queries or authentication logic.
- Keep the middleware reusable for future Event and Booking routes.
- Avoid unnecessary abstractions and dependencies.

## 4. Strict GREEN boundaries

This is the GREEN phase ONLY.

- Implement only RBAC authorization middleware.
- Do not modify committed authorization tests to make them pass.
- Do not change registration, login, or authentication middleware behavior.
- Do not implement admin account seeding.
- Do not add Event or Booking APIs.
- Do not modify unrelated production files.
- Do not perform REFACTOR.
- Do not execute Git commit commands.

If a committed test conflicts with the finalized architecture, report the conflict rather than silently changing the contract.

## 5. Verify GREEN

Run:
1. Authorization middleware integration tests.
2. JWT authentication middleware integration tests.
3. Registration integration tests.
4. Login integration tests.
5. Complete backend test suite.
6. Existing lint and formatting checks.

Report:
- Files created or modified.
- Authorization behavior implemented.
- All authentication-related test results.
- Full backend test and lint results.
- Any unresolved issues.

**STOP after GREEN. Do not refactor or begin admin seeding. Wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 13 / 16 — Role-Based Authorization Middleware (RBAC) — REFACTOR Phase -->
<!-- ============================================================================ -->

<a id="prompt-13"></a>

> **PROMPT 13 / 16 — Role-Based Authorization Middleware (RBAC) — REFACTOR Phase**

We are following strict Test-Driven Development (TDD).

The RED and GREEN phases for Role-Based Authorization Middleware (RBAC) have been completed and committed. Now perform ONLY the REFACTOR phase.

# Task: REFACTOR — RBAC Authorization Middleware

Target file:

`backend/src/middleware/authorize.js`

## 1. Inspect the implementation

Review:
- `authorize.js`
- `authenticate.js`
- User role definitions/constants
- Centralized error handling
- Authorization middleware integration tests
- Existing authentication integration tests

Ensure the implementation follows the finalized role model:

- `USER`
- `ADMIN`

## 2. Refactoring objectives

Improve maintainability without changing behavior:

- Keep role-checking logic focused and readable.
- Ensure allowed-role configuration is validated consistently.
- Reuse centralized role constants if they already exist.
- Avoid duplicated validation or error-handling logic.
- Keep authentication responsibility inside `authenticate.js`.
- Keep authorization responsibility inside `authorize.js`.
- Ensure authorization reads the authenticated user's current role from `req.user`.
- Ensure missing authentication is rejected with HTTP 401.
- Ensure insufficient permissions are rejected with HTTP 403.
- Prevent invalid or empty role configuration from accidentally granting access.
- Remove unused imports and redundant code.
- Follow existing naming and formatting conventions.
- Avoid unnecessary abstractions or dependencies.

## 3. Strict REFACTOR boundaries

This is the REFACTOR phase ONLY.

- Do not add new features or roles.
- Do not change middleware behavior or error contracts.
- Do not modify or weaken committed tests.
- Do not change registration, login, or authentication middleware behavior.
- Do not implement admin account seeding.
- Do not start Event or Booking APIs.
- Do not refactor unrelated modules.
- Do not perform another RED or GREEN cycle.
- Do not execute Git commit commands.

If you discover a genuine security issue requiring a behavior change, report it separately instead of silently changing the contract.

## 4. Verify after refactoring

Run:
1. Authorization middleware integration tests.
2. JWT authentication middleware integration tests.
3. Registration integration tests.
4. Login integration tests.
5. Complete backend test suite.
6. Existing lint and formatting checks.

Report:
- Files changed.
- Refactoring performed.
- Test results.
- Lint and formatting results.
- Any unresolved issues.

**STOP after REFACTOR. Wait for my approval before starting another feature.**

---

<!-- ============================================================================ -->
<!-- PROMPT 14 / 16 — Environment-Based Admin Account Seeding — RED Phase         -->
<!-- ============================================================================ -->

<a id="prompt-14"></a>

> **PROMPT 14 / 16 — Environment-Based Admin Account Seeding — RED Phase**

We are following strict Test-Driven Development (TDD).

Registration, Login, JWT Authentication Middleware, and RBAC Authorization Middleware have completed their RED, GREEN, and REFACTOR cycles.

Now start the next feature.

# Task: RED Phase — Environment-Based Admin Account Seeding

Expected implementation location:

Follow the existing project structure. Prefer a dedicated seed module under:

`backend/src/scripts/`

Test file:

`backend/src/tests/auth/admin.seed.test.js`

## 1. Inspect the existing project

Before writing tests, inspect:

- User model and schema.
- User repository.
- Auth service and password hashing implementation.
- Existing role constants.
- Database connection and application startup flow.
- Existing environment configuration.
- Registration and login integration tests.
- Test database setup and cleanup conventions.

Follow the existing architecture and reuse established components.

## 2. Write integration tests

Test admin seeding using the real MongoDB test database.

### A. Successful admin creation
- When no admin account exists and valid admin environment variables are configured, the seed creates one admin account.
- The created account has role `ADMIN`.
- The account is active by default.
- The password is hashed using the existing bcrypt implementation.
- The raw password is never stored in MongoDB.
- The seeded admin can successfully log in using the existing login API.

### B. Idempotency
- Running the seed multiple times does not create duplicate admin accounts.
- Restarting or rerunning the seed preserves the existing admin account.
- Existing admin credentials and account data are not unnecessarily overwritten.

### C. Existing account handling
- If the configured admin email already exists, the seed must not create another account.
- Public registration must continue creating only `USER` accounts.

### D. Environment configuration
- Admin credentials must come from environment variables.
- Missing or invalid required configuration must be handled safely.
- Do not hardcode admin credentials.
- Do not expose credentials in logs or error responses.

Use the existing environment-variable naming conventions if already established. If names have not been defined, report that as a design decision instead of silently inventing incompatible configuration.

### E. Security
- Admin creation must not be exposed through a public API endpoint.
- Password hashing must reuse the existing authentication implementation.
- The seed must use the existing User model/repository and role conventions.

## 3. Startup integration tests

Test that the seed is invoked through the appropriate application startup flow without introducing duplicate records.

Keep tests isolated from the development database. Use the dedicated test database configuration.

## 4. Strict TDD boundaries

This is the RED phase ONLY.

- Write tests only.
- Do not implement the admin seed.
- Do not modify production startup code.
- Do not modify User model, repository, auth service, or existing middleware.
- Do not modify committed registration or login tests.
- Do not introduce hardcoded credentials.
- Do not implement other authentication features.
- Do not perform GREEN or REFACTOR.
- Do not execute Git commit commands.

If required environment-variable names or startup behavior are not established, report the ambiguity rather than making assumptions.

## 5. Verify RED

Run the new admin seed test suite.

Confirm:
- Tests fail because the seed functionality is not implemented.
- Failures are not caused by MongoDB, environment configuration, or unrelated test infrastructure.
- Existing registration, login, authentication, and authorization tests remain passing.

Report:
- Test cases written.
- Expected and actual results.
- Any unresolved design decisions or infrastructure blockers.

**STOP after RED. Wait for my approval before implementing admin seeding.**

---

<!-- ============================================================================ -->
<!-- PROMPT 15 / 16 — Environment-Based Admin Account Seeding — GREEN Phase       -->
<!-- ============================================================================ -->

<a id="prompt-15"></a>

> **PROMPT 15 / 16 — Environment-Based Admin Account Seeding — GREEN Phase**

We are following strict Test-Driven Development (TDD).

The RED phase for Environment-Based Admin Account Seeding has been completed and committed. Now implement ONLY the GREEN phase.

# Task: GREEN Phase — Implement Admin Account Seeding

## 1. Inspect before implementation

Review:
- The committed admin seed integration tests.
- Existing User model and repository.
- Auth service and password hashing implementation.
- Existing role constants (`USER`, `ADMIN`).
- Database connection and application startup flow.
- Existing environment configuration.
- Registration and login implementations.

Follow the existing architecture and reuse existing components.

Important: Use the environment-variable names and startup behavior established during RED. If RED identified unresolved configuration decisions, do not invent new names or silently change the tests. Report the ambiguity.

## 2. Implement admin seeding

Create the seed module in the appropriate existing location, preferably:

`backend/src/scripts/seedAdmin.js`

### A. Environment configuration
- Read admin email and password from the agreed environment variables.
- Validate required configuration before attempting account creation.
- Normalize the email consistently with registration.
- Never hardcode credentials.
- Never log passwords or expose them in errors.

### B. Admin account creation
- Create an account with role `ADMIN`.
- Use the existing password hashing implementation.
- Ensure the password is stored as a bcrypt hash.
- Ensure the account is active by default.
- Reuse the existing User model/repository and established conventions.

### C. Idempotency
- Check whether the configured admin account already exists.
- Do not create duplicate accounts when the seed runs repeatedly.
- Do not overwrite existing admin credentials or account data on subsequent runs.
- Handle database uniqueness constraints safely.

### D. Startup integration
- Invoke the seed through the established application startup lifecycle.
- Ensure database connection is ready before seeding.
- Ensure the application does not accept requests before required startup initialization completes.
- Avoid running the seed on every incoming request.
- Ensure startup failures are handled safely without exposing credentials.

### E. Security boundaries
- Admin creation must remain unavailable through public registration.
- Public registration must continue creating only `USER` accounts.
- Do not expose admin credentials in logs, responses, or source code.

## 3. Strict GREEN boundaries

This is the GREEN phase ONLY.

- Implement only admin account seeding and its required startup integration.
- Do not modify committed tests to make them pass.
- Do not change registration or login behavior.
- Do not change authentication or authorization middleware.
- Do not add public admin creation endpoints.
- Do not start Event or Booking APIs.
- Do not perform REFACTOR.
- Do not execute Git commit commands.

If an existing architectural decision conflicts with a committed test, report the conflict instead of silently changing the contract.

## 4. Verify GREEN

Run:
1. Admin seed integration tests.
2. Registration integration tests.
3. Login integration tests.
4. JWT authentication middleware tests.
5. RBAC authorization middleware tests.
6. Complete backend test suite.
7. Existing lint and formatting checks.

Also verify:
- Admin can log in successfully.
- Repeated seed execution does not create duplicates.
- Existing admin credentials are not overwritten.
- Public registration cannot create an ADMIN account.
- No raw password is persisted or logged.

Report:
- Files created or modified.
- Startup integration behavior.
- Test and lint results.
- Any unresolved issues.

**STOP after GREEN. Do not refactor or start another feature. Wait for my approval.**

---

<!-- ============================================================================ -->
<!-- PROMPT 16 / 16 — Environment-Based Admin Account Seeding — REFACTOR Phase    -->
<!-- ============================================================================ -->

<a id="prompt-16"></a>

> **PROMPT 16 / 16 — Environment-Based Admin Account Seeding — REFACTOR Phase**

We are following strict Test-Driven Development (TDD).

The RED and GREEN phases for Environment-Based Admin Account Seeding have been completed and committed. Now perform ONLY the REFACTOR phase.

# Task: REFACTOR — Admin Account Seeding

Review the existing implementation, preferably including:

- `backend/src/scripts/seedAdmin.js`
- Database connection and startup initialization
- User model and repository
- Auth service and password hashing utilities
- Environment configuration
- Admin seed integration tests
- Registration and login integration tests

## 1. Refactoring objectives

Improve maintainability without changing behavior:

### Seed implementation
- Keep admin seed logic isolated from HTTP controllers.
- Reuse the existing User repository and password hashing implementation.
- Reuse centralized role constants.
- Keep email normalization consistent with registration.
- Keep environment configuration validation clear.
- Remove duplicated database lookup or account creation logic.
- Keep idempotency easy to understand and maintain.
- Avoid overwriting existing admin credentials or account data.
- Handle duplicate-key scenarios consistently.

### Startup integration
- Keep database connection and seed execution in the correct startup order.
- Ensure seeding runs once during application initialization, not per request.
- Avoid unnecessary startup abstractions.
- Keep startup failure handling consistent with existing conventions.
- Ensure tests can initialize and clean up the application safely.

### Security
- Never log passwords or sensitive credentials.
- Never hardcode admin credentials.
- Preserve the separation between public USER registration and ADMIN seeding.
- Avoid exposing sensitive account fields.

## 2. Strict REFACTOR boundaries

This is the REFACTOR phase ONLY.

- Do not add new functionality.
- Do not change environment-variable names.
- Do not change seed behavior or idempotency guarantees.
- Do not change registration or login behavior.
- Do not modify or weaken committed tests.
- Do not change authentication or authorization middleware.
- Do not add public admin creation endpoints.
- Do not start Event or Booking APIs.
- Do not refactor unrelated modules.
- Do not execute Git commit commands.

If you discover a genuine security or data-integrity defect requiring behavior changes, report it separately rather than silently changing the contract.

## 3. Verify after refactoring

Run:
1. Admin seed integration tests.
2. Registration integration tests.
3. Login integration tests.
4. JWT authentication middleware tests.
5. RBAC authorization middleware tests.
6. Complete backend test suite.
7. Existing lint and formatting checks.

Additionally verify:
- Repeated seed execution does not create duplicate admins.
- Existing admin credentials remain unchanged.
- Admin can log in successfully.
- Public registration still creates only USER accounts.
- No raw credentials are persisted or logged.

Report:
- Files modified.
- Refactoring performed.
- Test results.
- Lint and formatting results.
- Any unresolved issues.

**STOP after REFACTOR. Wait for my approval before starting another feature.**
