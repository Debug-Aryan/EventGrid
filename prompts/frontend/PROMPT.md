# EventGrid — Frontend Implementation & Verification Prompts

> Sequential phase prompts covering core foundation, audits, authentication, event discovery, booking checkout, admin management, and final E2E integration. (9 prompts)

## Prompt Index

1. [Prompt 01 — Phase 1 — Core Foundation, API Layer, Auth Context & Route Guards](#prompt-01)
2. [Prompt 02 — Phase 1 — Final Code Audit](#prompt-02)
3. [Prompt 03 — Phase 1 — Targeted Audit of axiosClient.js (Cross-Session 401 Race)](#prompt-03)
4. [Prompt 04 — Phase 2 — Implementation: Authentication Pages (Login & Registration)](#prompt-04)
5. [Prompt 05 — Phase 2 — Final Integration Verification](#prompt-05)
6. [Prompt 06 — Phase 3 — Implementation: Public Events Discovery & Event Details](#prompt-06)
7. [Prompt 07 — Phase 4 — Implementation: Ticket Booking Checkout & My Bookings (USER Flow)](#prompt-07)
8. [Prompt 08 — Phase 5 — Admin Event Management & Bookings Audit (ADMIN Flow)](#prompt-08)
9. [Prompt 09 — Phase 6 — Error Pages, Responsive Polish & Final E2E Integration](#prompt-09)

---

<!-- ============================================================================ -->
<!-- PROMPT 01 / 09 — Phase 1 — Core Foundation, API Layer, Auth Context & Route Guards -->
<!-- ============================================================================ -->

<a id="prompt-01"></a>

> **PROMPT 01 / 09 — Phase 1 — Core Foundation, API Layer, Auth Context & Route Guards**

# PHASE 1 — CORE FOUNDATION, API LAYER, AUTH CONTEXT & ROUTE GUARDS

## 1. Project Context

We are building the frontend for **EventGrid**, an event discovery and ticket booking application.

The backend and database implementation are already completed. The frontend must integrate with the existing backend without changing its business logic or API contracts.

Frontend technology stack:
- React
- Vite
- JavaScript (JSX, not TypeScript)
- Tailwind CSS v4
- React Router
- Axios
- lucide-react (if required by the UI design)

The frontend follows this architectural direction:

Pages → Components → Hooks → Context → Services → API

The project already has its frontend folder structure initialized, and Phase 0 (environment and seed preparation) is completed.

Your task is to implement Phase 1 only.

---

## 2. Important Working Rules

Follow these rules throughout implementation.

1. Before writing code, inspect the existing frontend project, package.json, installed dependencies, current source files and existing configuration.
2. Inspect the backend source code wherever necessary to understand actual authentication, authorization, response envelopes, error formats and API behavior.
3. Do not assume backend contracts from documentation alone when the implementation is available.
4. Do not modify backend files.
5. Do not introduce TypeScript.
6. Do not create frontend test suites or test files.
7. Do not implement functionality belonging to Phase 2, Phase 3, Phase 4, Phase 5 or Phase 6.
8. Do not introduce unnecessary dependencies.
9. Reuse existing components and utilities where appropriate.
10. Do not overwrite working configurations without understanding their purpose.
11. Do not introduce mock authentication, mock API responses or hardcoded users.
12. Do not leave incomplete implementations, unnecessary TODOs or placeholder business logic.
13. Keep the implementation maintainable and production-oriented.
14. Do not perform Git operations, create branches, commit changes or merge branches. All Git operations are handled manually by the project owner.

If an architectural decision in this prompt conflicts with an existing verified backend contract, inspect the actual implementation and report the discrepancy before choosing a solution.

---

## 3. Step 1 — Inspect the Existing Project

Before implementation, inspect:

### Frontend
- package.json
- vite.config.js
- index.html
- src/main.jsx
- src/index.css
- Existing frontend directory structure
- Existing dependencies
- Tailwind configuration and integration
- React Router configuration
- Existing lint and formatting scripts
- .env.example

### Backend
Inspect relevant files for:
- Authentication routes
- Login controller/service
- Registration controller/service
- JWT authentication middleware
- Authorization/role middleware
- User model and role definitions
- API response envelope
- Global error handling
- CORS configuration

Pay particular attention to:
- JWT payload and expiration behavior.
- Actual user object returned by login.
- Actual login and registration response structures.
- Backend error response structures.
- Role values (`USER` and `ADMIN`).
- HTTP status codes.

### Existing Assets

Verify that the following static assets exist:

frontend/src/assets/events/
- concert.jpeg
- conference.jpeg
- sports.jpeg
- theatre.jpeg

Use the actual filenames and extensions present in the project. Do not create duplicate assets, rename existing assets unnecessarily or reference files that do not exist.

After inspection, provide a brief implementation assessment and proceed with Phase 1.

---

## 4. Step 2 — Design System and Global Styling

Files:
- src/index.css
- index.html

Implement the global styling foundation using Tailwind CSS v4.

Requirements:

### Typography
- Use typography consistent with the supplied UI references.
- Establish a consistent font hierarchy.
- Ensure headings, body text, labels and buttons have appropriate typography.

### Color System
Establish reusable design tokens for:
- Primary indigo/violet color.
- Primary hover state.
- Background and off-white surfaces.
- Card backgrounds.
- Primary and secondary text.
- Muted text.
- Borders.
- Success.
- Warning.
- Error.
- Information.

### Global UI Behavior
- Consistent border radius.
- Consistent spacing conventions.
- Smooth but restrained transitions.
- Visible keyboard focus states.
- Accessible color contrast.
- Reusable button and input styling where appropriate.
- Consistent selection and disabled states.

### index.html
- Set the application title to EventGrid.
- Configure the appropriate metadata.
- Ensure the application has the correct font loading strategy.
- Avoid unnecessary external dependencies.

Do not create individual page designs in this phase.

---

## 5. Step 3 — Category Asset Utility

File:
src/utils/categoryAssets.js

Implement:

EVENT_CATEGORIES:
- CONCERT
- CONFERENCE
- SPORTS
- THEATRE

Implement:

getCategoryMeta(category)

Expected return structure:

{
  label,
  image,
  badgeColor
}

Requirements:
- Map each category to its corresponding imported static image.
- Provide a readable category label.
- Provide consistent category badge styling.
- Handle unknown or missing categories safely.
- Use static imports rather than dynamically constructing asset paths.

Important:
These illustrations are intended for card-shaped presentation.

Do not stretch or treat them as dedicated event banner artwork. The actual event details page will handle its presentation separately in Phase 3.

---

## 6. Step 4 — Event Status Utility

File:
src/utils/eventStatus.js

Implement the following functions:

1. getDerivedEventState(event, now = new Date())
2. canUserBook(event)
3. canUserCancelBooking(booking, event)
4. canAdminModifyEvent(event)

### getDerivedEventState()

Derive event state according to these rules and precedence:

1. CANCELLED:
   event.adminStatus === 'CANCELLED'

2. COMPLETED:
   event.endTime <= now

3. ONGOING:
   event.startTime <= now AND event.endTime > now

4. SOLD_OUT:
   event.availableSeats === 0

5. OPEN:
   event is published, event.startTime > now and event.availableSeats > 0.

Inspect the actual event model and backend status fields before implementation.

Return a consistent state identifier that other components can consume.

### canUserBook(event)

Booking is allowed only when:
- Event is published.
- Event is not cancelled.
- Event has not started.
- Event has not ended.
- Available seats are greater than zero.

### canUserCancelBooking(booking, event)

Cancellation is allowed only when:
- Booking status is CONFIRMED.
- Current time is before event.startTime.

### canAdminModifyEvent(event)

Follow the backend's actual event modification restrictions.

In particular:
- Cancelled events cannot be modified.
- Completed events cannot be modified.

All functions must be pure, predictable and safe against missing or malformed input.

Do not duplicate backend authorization logic as a security mechanism. These are frontend presentation and interaction helpers only.

---

## 7. Step 5 — Formatting Utilities

File:
src/utils/formatters.js

Implement reusable formatting functions for:

### Date and Time
- Human-readable date.
- Human-readable time.
- Combined date and time.
- Local datetime input conversion.
- Local datetime input to ISO 8601 UTC conversion.

### Currency
- Format monetary values consistently using INR.
- Handle zero ticket price appropriately as "Free".
- Handle invalid or missing values safely.

### Seat Availability
- Calculate seat availability percentage.
- Handle zero total seats without division errors.
- Return a predictable numeric result.

Requirements:
- Avoid modifying original date objects.
- Avoid timezone inconsistencies.
- Use browser locale formatting appropriately.
- Do not silently convert invalid dates into misleading output.

---

## 8. Step 6 — Centralized Error Parser

File:
src/utils/errorParser.js

Implement a centralized Axios error normalization utility.

Expected normalized structure:

{
  message,
  fieldErrors,
  statusCode,
  isRateLimited
}

Backend error envelope:

{
  success: false,
  message: "...",
  errors: [
    {
      field: "...",
      message: "..."
    }
  ]
}

Requirements:

1. Extract the backend message.
2. Normalize field-level validation errors.
3. Extract HTTP status code.
4. Identify HTTP 429 rate-limit responses.
5. Handle network errors.
6. Handle unexpected server errors.
7. Handle malformed or missing response bodies.
8. Never expose raw stack traces or internal server information to the UI.

The utility must accept Axios errors and return a predictable structure.

Avoid creating separate error-handling implementations across components.

---

## 9. Step 7 — Axios API Client

File:
src/api/axiosClient.js

Create one centralized Axios instance.

### Configuration
- Base URL: import.meta.env.VITE_API_BASE_URL
- Appropriate JSON headers.
- Consistent timeout strategy.
- Centralized request and response interceptors.

### Request Interceptor

Requirements:
- Read the current authentication token through a clean, centralized token-access mechanism.
- Attach:

Authorization: Bearer <token>

- Do not attach an authorization header when no token exists.
- Avoid introducing a circular dependency between Axios and AuthContext.

### Response Interceptor

Requirements:
- Return successful responses consistently.
- Preserve Axios error information for centralized error handling.
- Handle HTTP 401 when an existing authenticated session becomes invalid or expires.
- Clear the invalid session and notify the authentication layer through a clean callback mechanism.
- Redirect to the login page when appropriate.

Important edge cases:

1. A wrong password during login must not trigger an unnecessary global session-expiration redirect.
2. A registration error must not clear an unrelated session.
3. Avoid multiple logout callbacks when several requests return 401 simultaneously.
4. Prevent redirect loops.
5. Do not treat HTTP 403 as an expired authentication session.
6. Do not silently swallow Axios errors.

Design the token and session-expiration integration so that Axios remains independent of React components.

---

## 10. Step 8 — Authentication Context

Files:
- src/context/AuthContext.jsx
- src/hooks/useAuth.js

Implement a centralized authentication provider.

### Authentication State

Expose:

- user
- token
- isAuthenticated
- isUser
- isAdmin
- loginSession(data)
- logout()

### Persistence

Persist the following information in localStorage:

{
  token,
  user
}

Requirements:

1. Hydrate authentication state safely when the application initializes.
2. Validate the presence and structure of persisted data.
3. Handle malformed localStorage data safely.
4. Synchronize token access with the Axios client.
5. Ensure logout clears authentication state and persisted session data.
6. Ensure loginSession updates React state and persisted session data consistently.
7. Do not assume that locally persisted authentication data is sufficient proof of authorization.
8. Do not implement a new authentication API or refresh-token mechanism.

The backend remains the authority for authentication and authorization.

### Role Helpers

isUser:
user?.role === 'USER'

isAdmin:
user?.role === 'ADMIN'

isAuthenticated:
Valid application session state with a token and user.

Follow the actual backend user response structure.

### useAuth()

Provide a clean custom hook for accessing AuthContext.

If the hook is used outside AuthProvider, throw a meaningful development error.

---

## 11. Step 9 — Toast Context and Common Components

Files:

src/context/ToastContext.jsx

src/components/common/

Implement the following reusable components:

### A. Spinner
- Reusable loading indicator.
- Support appropriate sizes.
- Accessible loading indication.
- Optional loading message.

### B. StatusBadge
- Display status labels.
- Support success, warning, error, information and neutral variants.
- Consistent styling.

### C. ConfirmModal
- Reusable confirmation modal.
- Title and description.
- Confirm and cancel actions.
- Loading/disabled state.
- Accessible keyboard and focus behavior.
- Appropriate backdrop behavior.

### D. AlertBanner
- Support success, error, warning and information.
- Optional dismiss action.
- Consistent visual hierarchy.

### E. ToastContext and ToastContainer

Implement a reusable toast notification system.

Requirements:
- Success toast.
- Error toast.
- Warning toast.
- Information toast.
- Automatic dismissal.
- Manual dismissal.
- Support multiple notifications.
- Avoid unnecessary state updates.
- Accessible notification announcements.

Expose a clean API through a custom hook if appropriate.

Do not implement feature-specific notifications yet.

---

## 12. Step 10 — Application Layouts

Files:
- src/layouts/PublicLayout.jsx
- src/layouts/AuthLayout.jsx
- src/layouts/AdminLayout.jsx
- src/components/Navbar.jsx

Use the supplied UI reference images to establish the visual direction.

### A. PublicLayout

Requirements:
- Shared top navigation.
- Main content area.
- Footer.
- Responsive layout.
- Role-aware navigation.

Navigation behavior:

GUEST:
- Home / Explore Events
- Sign In
- Register

USER:
- Home / Explore Events
- My Bookings
- Account/user information
- Logout

ADMIN:
- Public Events
- Admin Dashboard
- Account/user information
- Logout

Use React Router navigation rather than full-page reloads.

The navbar must adapt correctly to the current authentication state.

### B. AuthLayout

Requirements:
- Clean authentication wrapper.
- Support split-screen authentication page layouts.
- Reusable visual structure.
- Responsive behavior.
- Consistent typography and design tokens.

Do not implement login or registration forms in this phase.

### C. AdminLayout

Requirements:
- Admin header.
- Sidebar navigation.
- Main content region.
- Navigation items:

1. Events Dashboard
2. Create Event
3. Back to Public Site
4. Logout

Use role-aware access and consistent styling.

Ensure the layout remains usable on smaller screens.

### D. Navbar

Implement a reusable navigation component.

Requirements:
- Responsive navigation.
- Correct guest/user/admin links.
- Active navigation state.
- Mobile navigation menu.
- Logout integration with AuthContext.
- Appropriate loading/transition behavior where needed.

Follow the supplied global navigation design reference.

Do not implement any admin dashboard functionality yet.

---

## 13. Step 11 — Route Guards

Files:
- src/routes/ProtectedRoute.jsx
- src/routes/GuestOnlyRoute.jsx
- src/routes/AppRoutes.jsx

Use React Router.

### A. GuestOnlyRoute

Requirements:

- Guests can access guest-only pages.
- Authenticated ADMIN users redirect to /admin/events.
- Authenticated USER users redirect to /.

### B. ProtectedRoute

Support:

<ProtectedRoute allowedRoles={['USER']} />

and:

<ProtectedRoute allowedRoles={['ADMIN']} />

Requirements:

1. Unauthenticated users redirect to:

/login?redirect=<original-path>

2. Authenticated users with an unauthorized role redirect to:

/forbidden

3. Users with the correct role can access protected routes.

4. Preserve the requested destination safely.

5. Avoid redirect loops.

6. Ensure authorization decisions are based on AuthContext state.

### C. AppRoutes

Set up the centralized route configuration.

Integrate:
- PublicLayout
- AuthLayout
- AdminLayout
- GuestOnlyRoute
- ProtectedRoute

Prepare the routing structure for upcoming phases without implementing their actual feature pages.

Expected future route structure:

Public:
- /
- /events/:id

Authentication:
- /login
- /register

USER:
- /my-bookings

ADMIN:
- /admin/events
- /admin/events/new
- /admin/events/:id
- /admin/events/:id/bookings

Do not prematurely implement these pages.

Do not create Phase 6 error pages. The /forbidden route should be prepared for later integration without inventing a complete forbidden page implementation in Phase 1.

Use minimal temporary route placeholders only where necessary to verify the route configuration.

---

## 14. Step 12 — Application Integration

Update:

src/main.jsx

Requirements:

1. Configure React application entry point.
2. Wrap the application with the required providers.
3. Ensure AuthProvider is available wherever authentication is required.
4. Ensure ToastProvider is available globally.
5. Ensure React Router is configured correctly.
6. Ensure Axios session-expiration integration works without circular imports.
7. Ensure the application starts without runtime errors.

Provider ordering must be intentional and documented where necessary.

---

## 15. Explicitly Out of Scope

Do not implement any of the following:

- Login page UI.
- Registration page UI.
- Authentication service API methods.
- Event listing API integration.
- Event discovery page.
- Event details page.
- Search and filtering.
- Ticket booking.
- Booking cancellation.
- My Bookings.
- Admin dashboard.
- Event creation or editing.
- Seat management.
- Admin booking audit.
- 403/404 final page designs.
- Responsive QA across all completed application pages.

These belong to subsequent phases.

---

## 16. Step 13 — Verification and Quality Checks

After implementation:

Run the following commands from the frontend directory:

1. npm run lint
2. npm run format
3. npm run build

First inspect package.json and use the actual available scripts. Do not invent missing commands or modify scripts unnecessarily.

If formatting is a check-only script, use its intended behavior rather than rewriting files unexpectedly.

### Manual Verification

Verify:

- Application starts successfully.
- Global styling loads correctly.
- Category assets resolve correctly.
- Event status utility handles all defined states.
- Date and currency formatters behave correctly.
- Error parser handles backend error envelopes.
- Axios attaches authorization headers when a token exists.
- Authentication state survives a page refresh.
- Logout clears persisted session information.
- Invalid authentication sessions are handled correctly.
- Login and registration 401 errors are not incorrectly treated as expired sessions.
- Guest navigation renders correctly.
- USER navigation renders correctly.
- ADMIN navigation renders correctly.
- Protected routes enforce role restrictions.
- Guest-only routes redirect authenticated users correctly.
- Toast notifications render and dismiss correctly.
- Layouts render without runtime errors.
- Mobile navigation is usable.

Do not create frontend tests.

Do not claim that a manual verification passed unless it was actually performed.

---

## 17. Final Implementation Report

After completing the work, provide a detailed report with:

### 1. Implementation Summary
Explain what was implemented.

### 2. Files Created
List every newly created file and its responsibility.

### 3. Files Modified
List every modified file and explain why.

### 4. Architecture Decisions
Explain:
- Axios and AuthContext integration.
- Token persistence strategy.
- Session-expiration handling.
- Provider ordering.
- Route guard implementation.
- Component reuse strategy.

### 5. Backend Compatibility
List the backend contracts inspected and confirm whether the frontend matches them.

### 6. Verification Results
Provide actual results for:
- Lint
- Format
- Build
- Manual verification

### 7. Outstanding Issues
List any unresolved issues, assumptions or discrepancies.

### 8. Phase Completion Assessment
Explicitly state whether Phase 1 is complete or incomplete.

Do not claim completion if any required implementation or verification remains outstanding.

---

## FINAL INSTRUCTION

Implement Phase 1 as a cohesive frontend foundation.

Prioritize correctness, maintainability, backend compatibility, security boundaries and consistency with the supplied UI references.

Do not move into Phase 2 or implement unrelated features.

Inspect first, implement carefully, verify honestly and provide the complete final implementation report.

---

<!-- ============================================================================ -->
<!-- PROMPT 02 / 09 — Phase 1 — Final Code Audit                                  -->
<!-- ============================================================================ -->

<a id="prompt-02"></a>

> **PROMPT 02 / 09 — Phase 1 — Final Code Audit**

# EVENTGRID — PHASE 1 FINAL CODE AUDIT

Phase 1 implementation has been completed. Before proceeding to Phase 2, perform a focused engineering audit of the existing implementation.

IMPORTANT:
- This is an audit, not a new implementation task.
- Do not rewrite working code.
- Do not refactor unrelated files.
- Do not modify backend files.
- Do not perform Git operations.
- Do not create frontend test suites.
- Do not introduce new dependencies.
- Only fix an issue if it is a genuine correctness, security, integration or requirement-compliance defect.
- Report every modification made.

## 1. Authentication and Session Lifecycle

Inspect:
- src/api/axiosClient.js
- src/context/AuthContext.jsx
- src/hooks/useAuth.js

Verify:
1. Token synchronization between AuthContext and Axios.
2. localStorage hydration and malformed-data recovery.
3. Login and registration 401 exclusion.
4. Concurrent 401 handling.
5. Logout clearing React state, localStorage and Axios token.
6. Session expiration redirect behavior.
7. No redirect loops.
8. No accidental session clearing on HTTP 403.
9. Inactive users are handled consistently with backend behavior.
10. No stale authentication state after logout or session expiration.

## 2. Event Utility Audit

Inspect:
- src/utils/eventStatus.js
- src/utils/categoryAssets.js
- src/utils/formatters.js

Verify all event lifecycle combinations against the original implementation plan and backend rules.

Pay particular attention to:
- CANCELLED precedence.
- COMPLETED precedence.
- ONGOING precedence.
- SOLD_OUT handling.
- OPEN conditions.
- Invalid and missing dates.
- Zero seats.
- Unknown categories.
- Date and timezone conversion.
- INR formatting.

Confirm that canAdminModifyEvent matches the backend's actual modification restrictions.

## 3. API and Error Handling Audit

Inspect:
- src/api/axiosClient.js
- src/utils/errorParser.js

Verify:
- Base URL configuration.
- Bearer token attachment.
- Correct response interceptor behavior.
- Backend error envelope compatibility.
- Validation field-error extraction.
- Network error handling.
- HTTP 429 identification.
- No swallowed errors.

## 4. Routing and Authorization Audit

Inspect:
- src/routes/AppRoutes.jsx
- src/routes/ProtectedRoute.jsx
- src/routes/GuestOnlyRoute.jsx
- All three layouts.

Verify:
- Guest access.
- USER access.
- ADMIN access.
- Unauthorized role redirects.
- Original destination preservation.
- Correct login redirects.
- No redirect loops.
- No accidental access to future protected pages.

## 5. React and Component Quality

Inspect:
- Navbar
- ConfirmModal
- ToastContext
- ToastContainer
- Spinner
- StatusBadge
- AlertBanner
- PublicLayout
- AuthLayout
- AdminLayout

Check:
- React lifecycle correctness.
- StrictMode compatibility.
- Timer cleanup.
- Event listener cleanup.
- Modal focus management.
- Keyboard accessibility.
- Mobile menu behavior.
- Unnecessary rerenders.
- Missing keys.
- Console errors and warnings.

## 6. Tailwind and UI Verification

Inspect:
- index.css
- index.html
- vite.config.js
- package.json

Verify Tailwind CSS v4 integration and ensure all intended design tokens and utility classes are actually available.

Start the frontend and inspect it in a real browser if browser access is available.

If browser access is unavailable, explicitly report that visual verification remains pending. Do not claim visual verification based on JSDOM.

Check:
- Navbar desktop layout.
- Navbar mobile layout.
- PublicLayout.
- AuthLayout.
- AdminLayout.
- Modal appearance.
- Toast appearance.
- Typography and spacing.

## 7. Environment Verification

Inspect:
- .env.example
- .env
- axiosClient.js

Confirm the actual VITE_API_BASE_URL configuration and fallback behavior.

Do not expose environment secrets in the report.

## 8. Final Report

Provide a table with:

| Audit Area | Status | Findings |
| Authentication | PASS / FAIL | Details |
| Event Utilities | PASS / FAIL | Details |
| API Layer | PASS / FAIL | Details |
| Routing | PASS / FAIL | Details |
| Components | PASS / FAIL | Details |
| Tailwind/UI | PASS / FAIL | Details |
| Environment | PASS / FAIL | Details |
| Browser Verification | PASS / NOT VERIFIED | Details |

For every identified issue:
- Explain its impact.
- Identify the affected file.
- Explain whether it was fixed.
- Report any remaining risk.

Finish with one of these conclusions:

1. APPROVED — Phase 1 is ready for integration.
2. APPROVED WITH LIMITATIONS — Phase 1 is usable, but specified non-blocking verification remains.
3. NOT APPROVED — Critical issues must be fixed before proceeding.

Do not claim approval if a critical requirement is not satisfied.

---

<!-- ============================================================================ -->
<!-- PROMPT 03 / 09 — Phase 1 — Targeted Audit of axiosClient.js (Cross-Session 401 Race) -->
<!-- ============================================================================ -->

<a id="prompt-03"></a>

> **PROMPT 03 / 09 — Phase 1 — Targeted Audit of axiosClient.js (Cross-Session 401 Race)**

Perform one final targeted audit of axiosClient.js.

Investigate this scenario:

1. User A sends an authenticated API request.
2. User A logs out before the request completes.
3. User B logs in using the same browser.
4. User A's previous request returns HTTP 401.
5. Verify whether the old request can accidentally invalidate User B's session.

The current implementation checks Boolean(currentAccessToken) before triggering the unauthorized handler.

Determine whether this is sufficient.

If necessary, compare the authorization token associated with the failed request against the currently active token before invoking the unauthorized handler.

Requirements:
- Do not invalidate a newer session because of an older request.
- Preserve concurrent 401 deduplication.
- Preserve manual logout behavior.
- Preserve login/register 401 exclusions.
- Do not break normal expired-token handling.
- Do not refactor unrelated code.

If the existing implementation already handles this correctly, explain why.

Provide a concise audit report and any changes made.

---

<!-- ============================================================================ -->
<!-- PROMPT 04 / 09 — Phase 2 — Implementation: Authentication Pages (Login & Registration) -->
<!-- ============================================================================ -->

<a id="prompt-04"></a>

> **PROMPT 04 / 09 — Phase 2 — Implementation: Authentication Pages (Login & Registration)**

# EVENTGRID — PHASE 2 IMPLEMENTATION
## Authentication Pages: Login & Registration

### 1. Project Context

We are developing EventGrid, an event discovery and ticket booking application.

Phase 1 has been implemented and approved. The existing frontend foundation includes:

- React + Vite + JavaScript (JSX)
- Tailwind CSS v4
- React Router
- Axios
- AuthContext
- ToastContext
- useAuth()
- useToast()
- axiosClient.js
- errorParser.js
- AuthLayout
- GuestOnlyRoute
- Spinner
- AlertBanner
- Existing design tokens and reusable styling classes

The backend authentication functionality is already implemented.

Your task is to implement Phase 2 only:

1. Login Page (`/login`)
2. Registration Page (`/register`)
3. Authentication API service integration
4. Form validation and error handling
5. Successful authentication and navigation
6. Registration success experience

### 2. Mandatory Implementation Rules

1. Inspect the current implementation before modifying files.
2. Reuse Phase 1 architecture and components.
3. Do not recreate AuthContext, Axios client, ToastContext or existing common components.
4. Do not modify backend files.
5. Do not use TypeScript.
6. Do not create frontend test suites.
7. Do not perform Git operations.
8. Do not introduce unnecessary dependencies.
9. Do not implement Phase 3, 4, 5 or 6 functionality.
10. Do not use mocked authentication or hardcoded users.
11. Follow the supplied UI reference images closely.
12. Maintain accessibility and responsive behavior.
13. Do not expose passwords, JWTs or sensitive information in logs.
14. Do not silently change existing Phase 1 behavior.

If an existing component or API contract differs from assumptions in this prompt, inspect the actual implementation and resolve the discrepancy without breaking existing functionality.

---

### 3. Step 1 — Inspect Existing Architecture

Inspect the following files:

Frontend:
- src/api/axiosClient.js
- src/context/AuthContext.jsx
- src/hooks/useAuth.js
- src/hooks/useToast.js
- src/utils/errorParser.js
- src/layouts/AuthLayout.jsx
- src/routes/AppRoutes.jsx
- src/routes/GuestOnlyRoute.jsx
- src/components/common/Spinner.jsx
- src/components/common/AlertBanner.jsx
- src/index.css
- package.json

Backend:
- authRoutes.js
- authController.js
- authService.js
- User.js
- validateRequest.js
- errorHandler.js
- Relevant authentication validators and rate limiter configuration.

Verify:
- Actual request and response structures.
- Password validation requirements.
- Name validation requirements.
- Email normalization behavior.
- Duplicate-email response.
- Login error status codes.
- Registration error status codes.
- Rate limiting behavior.

Do not guess validation rules.

---

### 4. Step 2 — Authentication Service

Create:

`src/services/authService.js`

Implement:

#### login({ email, password })

- Send POST `/auth/login`.
- Use the existing centralized axiosClient.
- Return the backend response in a consistent manner.
- Preserve Axios errors for centralized parsing.

#### register({ name, email, password })

- Send POST `/auth/register`.
- Never include `confirmPassword`.
- Never send `role`.
- Use the existing centralized axiosClient.

Important:
The configured Axios base URL already contains `/api`, so do not manually prepend `/api` again.

Inspect the actual response envelope and ensure the service methods and their consumers agree on the response structure.

Do not implement authentication state management inside this service.

---

### 5. Step 3 — Login Page

Create:

`src/pages/auth/LoginPage.jsx`

UI Reference:
`ui_page_03_login`

Design requirements:

Implement a polished split-screen authentication page matching the supplied reference.

#### Left Visual Panel

- Use the existing AuthLayout visual structure.
- Follow the supplied design reference.
- Use suitable event-related imagery.
- Include the EventGrid branding.
- Maintain appropriate visual hierarchy.
- Avoid unnecessary decorative elements.

#### Right Form Panel

Implement:

- Welcome heading.
- Short supporting description.
- Email input.
- Password input.
- Password visibility toggle.
- Submit button.
- Registration navigation link.
- Appropriate form feedback.

#### Email Field

Requirements:
- Required.
- Validate email format.
- Trim surrounding whitespace.
- Display field-level validation errors.
- Use appropriate autocomplete attributes.

#### Password Field

Requirements:
- Required.
- Mask password by default.
- Provide accessible show/hide control.
- Use appropriate autocomplete attributes.
- Do not impose registration-only password rules on login unless required by backend contract.

#### Form Submission

On submit:

1. Validate inputs.
2. Prevent duplicate submissions.
3. Show loading state.
4. Call authService.login().
5. Parse errors through parseApiError().
6. On success, call loginSession() from useAuth().
7. Redirect according to the authenticated user's role.

#### Successful Login Redirects

ADMIN:
`/admin/events`

USER:
- Redirect to the original requested destination from `?redirect=`.
- Otherwise redirect to `/`.

GuestOnlyRoute must continue to work correctly.

#### Safe Redirect Handling

Inspect the redirect query parameter.

Only permit valid internal application paths.

Reject external URLs, protocol-relative URLs and malformed redirect values.

Do not allow an authenticated user to be redirected to an unsafe external destination.

#### Login Error Handling

Handle:

HTTP 401:
Display a friendly invalid email or password message.

HTTP 403:
Display the backend account-inactive message.

HTTP 429:
Display a friendly rate-limit notice consistent with the backend's actual limit.

HTTP 400:
Display field-level validation errors wherever available.

Network/server errors:
Display a user-friendly error message.

Do not expose internal server errors.

Important:
Login 401 errors must not accidentally trigger the global expired-session flow. Phase 1's Axios interceptor already contains exclusions. Preserve them.

---

### 6. Step 4 — Registration Page

Create:

`src/pages/auth/RegisterPage.jsx`

UI Reference:
`ui_page_04_register`

Follow the supplied registration design.

#### Left Visual Panel

- Use appropriate event category imagery.
- Maintain EventGrid branding.
- Follow the reference layout and visual hierarchy.
- Reuse AuthLayout where appropriate.

#### Right Registration Form

Implement:

1. Full Name.
2. Email Address.
3. Password.
4. Confirm Password.
5. Submit button.
6. Link to Sign In.

#### Name Validation

- Required.
- Trim surrounding whitespace.
- Follow actual backend length and character constraints.
- Display clear field-level errors.

#### Email Validation

- Required.
- Validate email format.
- Trim surrounding whitespace.
- Follow backend normalization rules.
- Display validation errors.

#### Password Validation

- Required.
- Follow the actual backend password requirements.
- Implement a live minimum 8-character indicator as specified in the implementation plan.
- Provide an accessible password visibility toggle.
- Use appropriate autocomplete attributes.

#### Confirm Password

- Required.
- Must match the password.
- Validate on input and submission.
- Never send this field to the backend.

#### Registration Submission

1. Validate the complete form.
2. Prevent duplicate submissions.
3. Display loading state.
4. Call authService.register().
5. Handle the backend response.
6. On success, show a dedicated account-created success state.

#### Registration Success State

Display:

"Account Created Successfully!"

Include:
- A clear success visual.
- Confirmation message.
- Go to Sign In button.
- Appropriate success styling.

The button navigates to `/login`.

Optionally pass the registered email using React Router navigation state so the login form can prefill it.

Do not automatically log the user in.

Do not store the user's password in navigation state, localStorage or sessionStorage.

#### Registration Error Handling

HTTP 409:
Display "Email is already registered" and highlight the email field.

HTTP 400:
Map backend `errors[]` into appropriate form fields.

HTTP 429:
Display a friendly rate-limit notice.

Other errors:
Display a friendly error message.

---

### 7. Step 5 — Authentication UI and Interaction Quality

Both pages must have consistent design language.

Requirements:

#### Password Visibility
- Separate visibility control for each password field.
- Accessible button labels.
- Correct icon states.
- No accidental form submission when toggling visibility.

#### Loading States
- Disable submit while request is running.
- Prevent duplicate submissions.
- Display a loading spinner.
- Use clear loading text.
- Restore the form appropriately after failure.

#### Field Errors
- Clearly distinguish invalid fields.
- Associate error text with the relevant input.
- Use `aria-invalid` and `aria-describedby` where appropriate.
- Clear or update errors appropriately when users correct inputs.

#### Keyboard Accessibility
- Logical tab order.
- Visible focus indicators.
- Proper labels.
- Enter key submits the form.
- Password visibility controls are keyboard accessible.

#### Responsive Behavior
- Desktop split-screen layout.
- Tablet adaptation.
- Mobile single-column layout.
- No horizontal overflow.
- Readable input sizes.
- Appropriate spacing on smaller screens.

#### Visual Consistency
- Follow existing Tailwind design tokens.
- Reuse AuthLayout.
- Reuse common components where appropriate.
- Maintain the supplied UI reference's proportions, colors, typography and spacing.

Do not introduce a completely different visual design.

---

### 8. Step 6 — Routing Integration

Update:

`src/routes/AppRoutes.jsx`

Requirements:

Connect:

`/login`
`/register`

Both routes must:
- Use GuestOnlyRoute.
- Render inside AuthLayout.
- Redirect authenticated ADMIN users to `/admin/events`.
- Redirect authenticated USER users to `/`.

Preserve the existing routing structure and future route placeholders.

Ensure login redirect parameters continue to work when navigating through ProtectedRoute.

Do not modify unrelated routing behavior.

---

### 9. Step 7 — Integration and Error Handling Audit

Verify the complete authentication lifecycle.

#### Journey A — USER Registration

1. Open `/register`.
2. Submit an invalid empty form.
3. Verify field-level errors.
4. Enter invalid email.
5. Enter a password shorter than the required minimum.
6. Enter mismatching confirmation password.
7. Correct the form.
8. Submit successfully.
9. Verify the account-created success state.
10. Click Go to Sign In.
11. Verify the registered email is optionally prefilled.
12. Verify the user is not automatically authenticated.

#### Journey B — USER Login

1. Open `/login`.
2. Submit invalid credentials.
3. Verify friendly error handling.
4. Enter correct USER credentials.
5. Verify AuthContext updates.
6. Verify navigation to `/`.

#### Journey C — ADMIN Login

1. Sign in with seeded ADMIN credentials.
2. Verify AuthContext updates.
3. Verify navigation to `/admin/events`.

#### Journey D — Protected Route Redirect

1. As a guest, navigate to a protected USER route.
2. Verify redirect to `/login?redirect=...`.
3. Log in as USER.
4. Verify return to the original destination.

#### Journey E — Guest-Only Protection

1. Log in as USER.
2. Attempt to open `/login`.
3. Verify redirect to `/`.
4. Log in as ADMIN.
5. Attempt to open `/register`.
6. Verify redirect to `/admin/events`.

#### Journey F — Error Scenarios

Verify:
- Duplicate email.
- Wrong password.
- Inactive account.
- Backend validation errors.
- Rate limiting.
- Network failure.
- Multiple submissions.
- Invalid redirect parameter.

Do not create frontend test suites.

Use the available existing verification approach where appropriate, and distinguish automated checks from manual verification.

---

### 10. Step 8 — Code Quality Verification

Inspect package.json and run the actual available commands:

1. npm run lint
2. npm run format
3. npm run build

Resolve any genuine issues introduced by Phase 2.

Ensure:
- No unnecessary dependencies.
- No unused imports.
- No console errors caused by implementation.
- No broken routes.
- No broken image references.
- No accessibility regressions.
- No backend modifications.

---

### 11. Explicitly Out of Scope

Do not implement:

- Events discovery.
- Event listing API.
- Event details page.
- Event search and filtering.
- Booking checkout.
- Booking cancellation.
- My Bookings.
- Admin event management.
- Admin dashboard.
- 403/404 final error page designs.

These belong to later phases.

---

### 12. Final Implementation Report

Provide a detailed report containing:

1. Implementation summary.
2. Files created.
3. Files modified.
4. Authentication service implementation.
5. Login behavior and redirect logic.
6. Registration behavior and validation.
7. Backend contract compatibility.
8. Security and accessibility considerations.
9. Verification results.
10. Outstanding issues.

Include actual lint, format and build results.

Report whether real-browser visual inspection was performed.

Do not claim a manual verification passed unless it was actually performed.

### Final Completion Assessment

Choose one:

- COMPLETE — All Phase 2 requirements implemented and verified.
- COMPLETE WITH LIMITATIONS — Implementation is functional, with explicitly documented non-blocking limitations.
- INCOMPLETE — Required implementation or verification remains outstanding.

## FINAL INSTRUCTION

Implement Phase 2 only.

Reuse the approved Phase 1 foundation.

Follow both supplied UI references closely.

Prioritize correct backend integration, secure authentication flow, accessible forms, robust validation and maintainable code.

Inspect first, implement carefully, verify honestly and provide the complete implementation report.

---

<!-- ============================================================================ -->
<!-- PROMPT 05 / 09 — Phase 2 — Final Integration Verification                    -->
<!-- ============================================================================ -->

<a id="prompt-05"></a>

> **PROMPT 05 / 09 — Phase 2 — Final Integration Verification**

# EVENTGRID — PHASE 2 FINAL INTEGRATION VERIFICATION

Phase 2 implementation has been completed and its automated JSDOM verification passed.

Perform a final integration verification of the Login and Registration pages.

## Rules

- Do not rewrite working code.
- Do not refactor unrelated files.
- Do not modify backend files.
- Do not perform Git operations.
- Do not create frontend test suites.
- Fix only genuine integration defects.

## 1. Live Backend Integration

Run the existing frontend and backend against the configured development environment.

Verify:

1. Register a new USER account.
2. Confirm the user is created in MongoDB.
3. Register the same email again and verify HTTP 409.
4. Login with incorrect credentials and verify HTTP 401.
5. Login with correct USER credentials.
6. Verify JWT persistence and AuthContext synchronization.
7. Verify ADMIN login redirects to `/admin/events`.
8. Verify USER login redirects to `/`.
9. Verify inactive account handling if an inactive test account is available.
10. Verify actual backend rate-limit behavior where practical.

Do not expose passwords or JWTs in logs or the final report.

Do not modify production data.

## 2. Real Browser Visual Verification

Open `/login` and `/register` in a real browser.

Check:
- Desktop 1280px.
- Tablet 768px.
- Mobile 375px.

Verify:
- Split-screen layout.
- Typography.
- Image positioning and cropping.
- Form alignment.
- Input sizing.
- Button states.
- Password visibility.
- Validation errors.
- Registration success screen.
- Mobile responsiveness.
- Horizontal overflow.
- Browser console errors.

If browser access is unavailable, explicitly report NOT VERIFIED.

## 3. Final Regression

Confirm:
- Phase 1 functionality remains intact.
- Authentication routes remain guest-only.
- Safe redirect behavior remains intact.
- Registration does not automatically log in.
- Passwords are never persisted.
- No backend files were modified.

## 4. Final Report

Provide:
- Live backend verification results.
- Browser visual verification results.
- Any defects discovered and fixes applied.
- Final lint, format and build results.
- Outstanding limitations.

Final conclusion must be one of:

APPROVED — Phase 2 is ready for integration.

APPROVED WITH LIMITATIONS — Phase 2 works, but specified verification remains outstanding.

NOT APPROVED — Critical issues remain.

Do not claim a successful live integration or visual inspection without actually performing it.

---

<!-- ============================================================================ -->
<!-- PROMPT 06 / 09 — Phase 3 — Implementation: Public Events Discovery & Event Details -->
<!-- ============================================================================ -->

<a id="prompt-06"></a>

> **PROMPT 06 / 09 — Phase 3 — Implementation: Public Events Discovery & Event Details**

# EventGrid — Phase 3 Implementation
## Public Events Discovery & Event Details

You are implementing **Phase 3** of EventGrid, a full-stack event discovery and ticket booking application.

Your task is to implement the public events discovery page and public event details page in the existing React frontend, integrating with the existing Express/MongoDB backend.

This is an incremental implementation. Phase 1 (frontend foundation, API client, authentication context, layouts, route guards, utilities and common components) and Phase 2 (login and registration) are already completed and approved.

Follow the existing architecture and preserve all completed functionality.

---

# 1. Mandatory Rules

Before writing or modifying code, follow these rules:

1. Inspect the existing frontend folder structure and relevant source files.
2. Inspect the backend event routes, controllers, services, validators, models and response structures before implementing API integration.
3. Use the actual backend contracts. Do not invent response properties, query parameter names, lifecycle rules or API behavior.
4. Reuse existing utilities, contexts, layouts, common components, CSS tokens and Axios configuration.
5. Use React with JavaScript JSX only. Do not introduce TypeScript.
6. Do not modify any backend files.
7. Do not modify authentication behavior unless a genuine Phase 3 integration defect requires it.
8. Do not implement ticket booking or booking APIs. Those belong to Phase 4.
9. Do not implement admin event creation, editing, cancellation, deletion or booking management. Those belong to Phase 5.
10. Do not create frontend test files or test suites.
11. Do not perform Git operations, commits, merges or branch creation. I handle Git myself.
12. Do not install unnecessary dependencies. Reuse the installed packages.
13. Do not rewrite completed Phase 1 or Phase 2 components unnecessarily.
14. Do not silently hide API errors or replace real backend data with hardcoded event data.
15. Do not introduce maps. Display the event venue and location as text only.

**Important:** If the backend response structure differs from the assumptions in this prompt, follow the backend implementation and document the discrepancy. Do not modify the backend to match the frontend.

---

# 2. UI References

Use these two supplied UI reference images:

- `ui_page_01_events_home`: Events discovery page, header, filters and event cards.
- `ui_page_02_event_details`: Event details page, event information and role-aware sidebar.

Use them as visual references for spacing, hierarchy, typography, colors, alignment, card design and responsive behavior.

The existing Phase 1 design system must remain the source of truth for shared design tokens.

Do not redesign the entire application or change the existing global visual identity.

### Static category images

The existing category assets are located in:

`src/assets/events/`

The actual assets discovered during Phase 1 use `.jpg` extensions:

- `concert.jpg`
- `conference.jpg`
- `sports.jpg`
- `theatre.jpg`

Phase 1's `getCategoryMeta(category)` utility already maps event categories to the available assets.

Reuse this utility instead of importing category assets independently in every component.

**Important image constraint:** These illustrations are suitable for event-card presentation, not large event-detail hero banners. Do not stretch or enlarge them into a full-width event banner. For the event details page, create an attractive information-focused header using the existing design system, category label, typography and neutral visual styling. A small contained category illustration is acceptable only if it looks appropriate.

---

# 3. Existing Architecture

Follow the existing project architecture:

Pages → Components → Hooks → Context → Services → API

Expected existing structure:

- `src/api/`
- `src/assets/`
- `src/components/`
- `src/context/`
- `src/hooks/`
- `src/layouts/`
- `src/pages/`
- `src/routes/`
- `src/services/`
- `src/utils/`

Inspect the actual structure first. Do not create duplicate files or folders if equivalent functionality already exists.

Existing utilities and functionality to inspect and reuse:

- `axiosClient.js`
- `AuthContext.jsx`
- `useAuth.js`
- `ToastContext.jsx`
- `useToast.js`
- `PublicLayout.jsx`
- `Navbar.jsx`
- `Spinner.jsx`
- `StatusBadge.jsx`
- `AlertBanner.jsx`
- `formatters.js`
- `eventStatus.js`
- `categoryAssets.js`
- `errorParser.js`
- `AppRoutes.jsx`

Also inspect whether a reusable `useDebounce` hook or similar functionality already exists.

---

# 4. Backend API Contracts

The following endpoints are intended for this phase:

### A. List published events

`GET /api/events`

Expected backend behavior:

- Returns events with `PUBLISHED` status.
- Excludes events whose `endTime` is not greater than the current time.

### B. Search events

`GET /api/events/search`

Supported query parameters:

- `name`
- `venue`
- `category`
- `startDate`
- `endDate`
- `minPrice`
- `maxPrice`

Inspect the actual backend validators and search implementation to understand the exact filtering semantics.

Important:

- Do not send empty strings or undefined values.
- Remove empty optional query parameters before sending the request.
- Send date values in ISO format as required by the backend.
- Do not send client-side sorting options to the backend unless the backend explicitly supports them.
- Do not invent pagination parameters.

### C. Get event details

`GET /api/events/:id`

Expected behavior:

- Retrieves an event by its ID.
- Can return an event regardless of lifecycle status.

This is important because the details page must be able to explain why an event is unavailable, cancelled or completed.

### Backend inspection checklist

Before implementing the service, inspect:

- Event routes.
- Event controller.
- Event service.
- Event repository.
- Event model/schema.
- Search validators.
- Response envelope and error handling.
- Event lifecycle and availability rules.

Identify the actual field names for:

- `_id` / event ID
- `eventCode`
- `name`
- `description`
- `category`
- `venue`
- `startTime`
- `endTime`
- `ticketPrice`
- `totalSeats`
- `availableSeats`
- `adminStatus`
- Any additional lifecycle or publication fields returned by the API.

Do not assume every field above is present in every response. Handle optional fields safely.

---

# 5. Implementation Tasks

## Task 1 — Event Service

Create:

`src/services/eventService.js`

Implement:

### `listEvents()`

- Calls `GET /events` through the existing `axiosClient`.
- Returns the actual event collection from the backend response.
- Handles the existing API response envelope consistently with Phase 2 services.

### `searchEvents(filters)`

- Calls `GET /events/search`.
- Accepts an object containing supported search filters.
- Removes empty strings, null, undefined and other invalid optional values before sending.
- Preserves valid zero values for price filters.
- Converts date values to ISO strings where necessary.
- Does not mutate the original filters object.
- Does not include client-side sort options in the request.
- Does not silently fall back to unfiltered results when the search fails.

### `getEventById(id)`

- Calls `GET /events/:id`.
- Uses the existing Axios client.
- Returns the normalized event object.
- Propagates errors through the existing error handling pattern.

Do not create another Axios instance.

---

## Task 2 — Event Card Component

Create:

`src/components/events/EventCard.jsx`

This component represents one event on the public discovery page.

### Required information

Display the available fields:

- Category illustration using `getCategoryMeta(category)`.
- Category badge.
- Event code.
- Event name.
- Venue.
- Formatted start date.
- Formatted start time.
- Ticket price.
- Available seats and total seats.
- Seat availability indicator.
- Derived lifecycle/status badge.

Use existing formatting utilities.

### Status behavior

Reuse `getDerivedEventState(event)` from Phase 1.

Map the derived states into user-friendly labels:

| Derived state | Display label |
|---|---|
| OPEN | Upcoming |
| ONGOING | Ongoing |
| SOLD_OUT | Sold Out |
| CANCELLED | Cancelled |
| COMPLETED | Completed |

If the existing utility returns a different state or the backend has additional lifecycle states, inspect its implementation and follow the established rules. Do not duplicate or contradict the lifecycle logic.

### Seat availability

Display a visual availability indicator using:

- `availableSeats`
- `totalSeats`

Reuse `calculateSeatAvailabilityPercentage()` from the existing formatter if suitable.

Handle edge cases:

- `totalSeats` is zero or missing.
- `availableSeats` is zero.
- Values are missing.
- Values are inconsistent.

Never display `NaN`, `Infinity` or misleading percentages.

### Card interaction

- The entire card or a clear CTA should navigate to `/events/:id`.
- Use React Router navigation.
- Provide a visible hover state and keyboard-accessible interaction.
- Do not put nested clickable elements inside another clickable element.
- Ensure the card has a consistent height in the responsive grid.

### Design

Follow `ui_page_01_events_home`.

Use the existing Tailwind v4 design tokens and shared CSS classes.

---

## Task 3 — Event Filter Bar

Create:

`src/components/events/EventFilterBar.jsx`

This component controls event search and sorting.

### Search fields

Implement:

1. Event name input.
2. Venue input.
3. Category dropdown.
4. Start date picker.
5. End date picker.
6. Minimum price input.
7. Maximum price input.
8. Sort By dropdown.
9. Clear Filters button.

### Category options

Use the existing `EVENT_CATEGORIES` export from `categoryAssets.js`.

Do not hardcode a second category definition.

### Sort options

Implement client-side sorting:

- Soonest
- Price: Low–High
- Price: High–Low
- Most Seats

Sorting must not trigger an unnecessary backend request.

Sorting must not mutate the original event array. Use a copied array before sorting.

Use sensible handling for missing values.

### Filter validation

Prevent invalid searches:

- Start date must not be later than end date.
- Minimum price must not exceed maximum price.
- Price values must be valid non-negative numbers.
- Empty optional values should be ignored.

Show clear inline validation messages.

Do not issue a search request while the current filter values are invalid.

### Search behavior

- Name and venue inputs should not trigger an API request on every keystroke if a reusable debounce approach is available.
- Prefer a debounce of approximately 300–400 ms for text inputs.
- Date, category and price filters should update the search using a predictable interaction pattern.
- Avoid unnecessary duplicate requests.
- Clear Filters must reset all filter values and sorting.
- Clear Filters must reload the default published event listing.

The component should receive its state and callbacks through props. Keep API calls and event-list state management in the appropriate page or hook layer.

---

## Task 4 — Events Discovery Page

Create:

`src/pages/public/EventsPage.jsx`

This page is rendered at:

`/`

Use `PublicLayout` and the existing shared Navbar.

### Page sections

Follow `ui_page_01_events_home`.

Implement:

1. Main page hero/header section.
2. Event discovery heading and supporting text.
3. EventFilterBar.
4. Event result count, if it can be derived accurately.
5. Responsive event card grid.
6. Loading state.
7. Empty state.
8. Error state with Retry action.

### Initial loading

When the page mounts:

- Fetch the default published events using `listEvents()`.
- Show a loading skeleton or appropriate loading indicator.
- Avoid displaying a misleading empty state before the request finishes.

### Applying filters

When filters are applied:

- If no server-side search filters are active, use `listEvents()`.
- If one or more supported server-side filters are active, use `searchEvents(filters)`.
- Apply the selected client-side sort to the returned collection.
- Do not mix old results with new results in a way that misleads the user.
- Keep the active filter values visible.

### Request race conditions

Handle overlapping requests safely.

For example:

1. User searches for "Music".
2. Before the response arrives, user changes the search to "Sports".
3. The older "Music" response arrives after the newer response.

The older response must not overwrite the newer result.

Use request cancellation with Axios `signal` if supported by the installed Axios version, or use a request sequence/ref approach.

Clean up pending work on unmount.

### Empty state

When the backend successfully returns an empty array:

- Show a friendly message such as "No events found".
- Explain that the user can change or clear filters.
- Provide a Clear Filters action.

Do not show an error state for an empty successful response.

### Error state

When the API fails:

- Use `parseApiError()` from Phase 1.
- Show a readable error message.
- Provide a Retry action.
- Do not silently display an empty list as though the request succeeded.

### Responsive behavior

- Desktop: multiple columns matching the reference design.
- Tablet: reduce the number of columns appropriately.
- Mobile: single-column cards and usable filters.
- No horizontal overflow.
- Filter controls must remain usable on narrow screens.

---

## Task 5 — Event Details Page

Create:

`src/pages/public/EventDetailsPage.jsx`

Route:

`/events/:id`

Use `useParams()` to retrieve the event ID.

Use the `getEventById(id)` service method.

Follow `ui_page_02_event_details` for the public event information layout.

### Event information section

Display available fields:

- Event category.
- Event code.
- Event name.
- Event description.
- Venue/location as text.
- Start date.
- Start time.
- End date/time.
- Ticket price.
- Total seats.
- Available seats.
- Seat availability progress.
- Lifecycle/status information.

Use existing formatters and status utilities.

Handle missing or optional fields gracefully.

### Event details loading

On initial page load:

- Show a loading state.
- Fetch the event by route ID.
- Render the details when the request succeeds.

When the ID changes:

- Fetch the newly selected event.
- Do not display stale event information while a different event is loading.
- Prevent stale requests from overwriting the latest event.

### Invalid or unavailable event

Handle:

- Invalid event ID.
- Event not found (404).
- Network failure.
- Server error.

Use the existing error parser and a clear user-facing message.

Do not create the full Phase 6 error-page system here.

Provide a navigation action back to event discovery.

### Lifecycle banners

Use `getDerivedEventState(event)`.

Display an appropriate information banner for:

- CANCELLED
- COMPLETED
- ONGOING
- SOLD_OUT

An open/upcoming event should have a suitable availability presentation.

Do not infer event lifecycle from labels or duplicate the lifecycle calculation in this page.

### Role-aware sidebar

Use the existing `useAuth()` hook.

The sidebar must change according to the current user role.

#### Guest

Display:

"Sign in to Book Tickets"

CTA:

`/login?redirect=/events/:id`

Requirements:

- The redirect must point to the current event details path.
- Use safe URL construction.
- Preserve existing GuestOnlyRoute and login redirect behavior.
- Do not implement booking logic.

#### USER

Display an appropriate booking panel placeholder.

For example:

"Ticket booking will be available here."

This is only a Phase 3 placeholder.

Do not:

- Add ticket quantity selection.
- Calculate checkout totals.
- Call booking APIs.
- Generate idempotency keys.
- Create booking records.
- Implement payment or booking confirmation.

Those features belong to Phase 4.

The placeholder should be visually consistent with the event details reference and clearly leave room for Phase 4 integration.

#### ADMIN

Display:

"Admin Preview — Ticket booking is for User accounts."

The admin should be able to inspect event details without being offered the USER booking flow.

Provide quick-link destinations for:

- `/admin/events/:id`
- `/admin/events/:id/bookings`

Important: Phase 5 owns those admin pages. Do not implement admin pages or admin APIs here. Before rendering a link, inspect the current route tree. Do not create fake functionality or clickable controls that have no valid destination. If the destination is not yet implemented, present the admin preview message without a misleading active action.

---

# 6. Route Integration

Update:

`src/routes/AppRoutes.jsx`

Connect:

- `/` → `EventsPage`
- `/events/:id` → `EventDetailsPage`

Requirements:

- Both pages must use the existing `PublicLayout`.
- Both pages must be accessible to Guest, USER and ADMIN.
- Do not wrap public event routes in `ProtectedRoute`.
- Preserve `/login` and `/register` behavior.
- Preserve all existing route guards.
- Do not disturb existing placeholder routes for future phases.
- Do not duplicate layout wrappers.

---

# 7. Error Handling and Security

Use the existing Phase 1 `parseApiError()` and `axiosClient`.

Requirements:

- Do not expose raw stack traces to users.
- Do not log authentication tokens.
- Do not create a new Axios client.
- Do not manually attach JWT headers.
- Allow the existing Axios interceptor to manage authentication.
- Do not treat a search 401/403/404 as an empty result.
- Do not clear the user session for ordinary search errors.
- Do not expose backend internal error messages if the existing error parser already sanitizes them.
- Ensure route parameters are handled safely.
- Do not construct unsafe redirect URLs.

---

# 8. Performance and Code Quality

- Avoid unnecessary API requests.
- Debounce text search where appropriate.
- Avoid unnecessary rerenders.
- Use stable callbacks where they genuinely improve behavior.
- Keep components focused and reusable.
- Avoid excessive prop drilling.
- Keep business logic out of JSX where practical.
- Do not add a state-management library.
- Do not add a UI component library.
- Do not add hardcoded mock event data.
- Do not create unused hooks or utility functions.
- Do not duplicate existing formatter/status/category logic.

If a new custom hook is genuinely useful, place it under `src/hooks/` and keep it focused.

---

# 9. Verification Requirements

Do not create frontend test suites.

Run the following existing commands from the frontend directory:

1. `npm run lint`
2. `npm run format`
3. `npm run build`

Resolve all errors introduced by your changes.

### Manual verification against the running backend

Verify the following scenarios using the actual backend:

#### Events discovery

- Guest opens `/`.
- Published upcoming events appear.
- Events that should not be returned by the list endpoint are not fabricated by the frontend.
- Event cards show correct names, categories, dates, prices and seat availability.
- Opening an event card navigates to `/events/:id`.

#### Filters

Test each supported filter:

- Name.
- Venue.
- Category.
- Start date.
- End date.
- Minimum price.
- Maximum price.
- Combined filters.
- Invalid date range.
- Invalid price range.
- Clear Filters.

Confirm that zero price is treated as a valid filter value rather than an empty value.

#### Sorting

Verify:

- Soonest.
- Price: Low–High.
- Price: High–Low.
- Most Seats.

Confirm that sorting does not modify the original state array and does not generate unnecessary backend requests.

#### Event details

Open events representing:

- Upcoming/open.
- Ongoing.
- Sold out.
- Cancelled.
- Completed.

Confirm that the information and lifecycle banners are correct.

#### Role behavior

Verify the details page as:

- Guest.
- USER.
- ADMIN.

Confirm:

- Guest sees the sign-in CTA with the correct redirect.
- USER sees only the Phase 3 booking placeholder.
- ADMIN sees the admin preview message.
- No booking API is called.
- No admin management API is called.

#### Regression checks

Verify that:

- Login still works.
- Registration still works.
- GuestOnlyRoute still works.
- ProtectedRoute still works.
- Existing authentication persistence remains intact.
- Existing toast and error handling still work.

#### Responsive inspection

Inspect the pages at:

- Desktop: 1280px.
- Tablet: 768px.
- Mobile: 375px.

Check:

- No horizontal overflow.
- Cards fit their containers.
- Filter inputs are usable.
- Text is readable.
- Event details sidebar adapts appropriately.
- No broken or stretched category illustrations.
- Navigation remains functional.

If real-browser inspection is unavailable, report that honestly. Do not claim that visual inspection passed based only on JSDOM or build output.

---

# 10. Scope Protection

The following work is explicitly excluded:

- Booking checkout.
- Ticket quantity selector.
- Booking confirmation.
- My Bookings page.
- Booking cancellation.
- Idempotency implementation.
- Admin dashboard.
- Admin event creation/editing.
- Admin event cancellation/deletion.
- Admin bookings audit.
- Payment integration.
- Maps.
- Backend modifications.
- Frontend tests.
- Git operations.

Do not begin Phase 4 or Phase 5 functionality even if it appears convenient to implement now.

---

# 11. Final Implementation Report

After implementation and verification, provide a detailed report using this structure:

## 1. Implementation Summary
Explain what was implemented.

## 2. Files Created
List each new file and its responsibility.

## 3. Files Modified
List each modified file and explain why.

## 4. Backend Contract Verification
List the backend files inspected and the actual API response/query structures used.

## 5. API Integration Results
Report the actual behavior of:

- `GET /api/events`
- `GET /api/events/search`
- `GET /api/events/:id`

## 6. Feature Verification
Report event listing, every filter, sorting, event details, lifecycle banners and role-aware sidebar behavior.

## 7. Responsive Verification
Report results for 1280px, 768px and 375px. Clearly distinguish real-browser inspection from automated or simulated verification.

## 8. Regression Verification
Confirm Phase 1 and Phase 2 behavior remains intact.

## 9. Quality Checks
Report lint, format and build results.

## 10. Scope Confirmation
Explicitly confirm:

- No backend files modified.
- No frontend test suites created.
- No booking implementation added.
- No admin management implementation added.
- No Git operations performed.

## 11. Outstanding Issues
List any unresolved defects or verification limitations.

## 12. Final Conclusion

Choose exactly one:

- **APPROVED** — All required implementation and verification checks pass.
- **APPROVED WITH LIMITATIONS** — Implementation is sound, but clearly identified non-blocking verification limitations remain.
- **NOT APPROVED** — Functional defects, regressions, contract mismatches or scope violations remain.

Do not mark the phase approved merely because the application builds.

---

# Final Instruction

Work incrementally.

First inspect the existing codebase and backend contracts. Then implement the event service, event components, discovery page, details page and route integration.

Preserve Phase 1 and Phase 2 functionality.

Do not proceed to Phase 4.

I will review your implementation report before approving the next phase.

---

<!-- ============================================================================ -->
<!-- PROMPT 07 / 09 — Phase 4 — Implementation: Ticket Booking Checkout & My Bookings (USER Flow) -->
<!-- ============================================================================ -->

<a id="prompt-07"></a>

> **PROMPT 07 / 09 — Phase 4 — Implementation: Ticket Booking Checkout & My Bookings (USER Flow)**

# EventGrid — Phase 4 Implementation
## Ticket Booking Checkout & My Bookings (USER Flow)

You are implementing **Phase 4** of EventGrid, a full-stack event discovery and ticket booking application.

Your task is to implement the complete USER ticket-booking workflow in the existing React frontend:

1. Booking tickets from the event details page.
2. Handling booking confirmation and errors.
3. Displaying the user's booking history.
4. Cancelling eligible bookings.
5. Keeping event availability and booking status consistent with the backend.

Phase 1, Phase 2 and Phase 3 have already been implemented and approved with the previously documented visual-verification limitations.

This phase is particularly important because it interacts with transactional backend operations, seat availability, idempotency and cancellation/refund behavior.

Implement carefully. Do not compromise backend business rules.

---

# 1. Mandatory Rules

Follow these rules throughout implementation:

1. Inspect the existing frontend and backend code before making changes.
2. Inspect the actual booking API contracts, validators, controllers, services, repositories, models and idempotency implementation.
3. Follow actual backend behavior rather than assumptions in this prompt.
4. Reuse the existing Axios client, authentication context, toast context, error parser, formatters, layouts, components and utilities.
5. Use JavaScript JSX only. No TypeScript.
6. Do not modify any backend files.
7. Do not modify existing backend transaction or booking logic.
8. Do not implement admin dashboard or admin booking audit functionality. That belongs to Phase 5.
9. Do not create frontend test suites.
10. Do not perform Git operations, commits, merges or branch creation. I handle Git.
11. Do not install unnecessary dependencies.
12. Do not rewrite completed Phase 1–3 functionality unnecessarily.
13. Do not use hardcoded or mock booking data.
14. Do not claim a booking or cancellation succeeded until the backend confirms it.
15. Never allow an ADMIN or Guest to use the USER booking workflow.
16. Never trust client-side seat availability or price calculations as authoritative. The backend remains the source of truth.

If an actual backend contract differs from the expected contract below, follow the backend and document the difference.

---

# 2. UI References

Use these supplied design references:

- `ui_page_02_event_details`: Booking checkout panel, quantity selection, price summary and confirmation state.
- `ui_page_05_my_bookings`: My Bookings page, booking cards, tabs and cancellation presentation.

Preserve the visual language established in Phase 1 and Phase 3:

- Existing typography.
- Existing Tailwind CSS v4 theme tokens.
- Existing button and input styles.
- Existing shared components.
- Existing Navbar and PublicLayout conventions.

Do not redesign the entire application.

The category illustrations are located under:

`src/assets/events/`

Reuse:

- `getCategoryMeta(category)`
- Existing image mappings.
- Existing date/time/currency formatting utilities.

Do not introduce new event images or backend image URLs.

---

# 3. Mandatory Backend Inspection

Before writing frontend code, inspect the following backend areas.

### Booking endpoints

Expected endpoints:

**A. Create booking**

`POST /api/events/:id/book`

- USER only.
- Requires `Idempotency-Key` header.
- Request body: `{ tickets }`.

**B. Get my bookings**

`GET /api/bookings/me`

- USER only.
- Returns the authenticated user's bookings.
- Expected newest-first ordering.
- Includes a populated event summary.

**C. Cancel booking**

`POST /api/bookings/:id/cancel`

- USER only.
- Cancellation allowed only when the booking is confirmed and the current time is before the event's `startTime`.

### Inspect these backend files

Find the actual equivalents of:

- Booking routes.
- Booking controller.
- Booking service.
- Booking repository.
- Booking model/schema.
- Event booking controller/service.
- Idempotency middleware or helper.
- Booking validators.
- Transaction/session implementation.
- Event seat-availability update logic.
- Cancellation and refund logic.
- Authentication/authorization middleware.

### Record actual response structures

Identify the exact fields returned by:

#### Booking creation

- Booking ID.
- Booking identifier, if separate.
- Event ID.
- Ticket count.
- Unit price.
- Total price.
- Booking date/time.
- Booking status.
- Refund status, if present.
- Any other confirmation details.

#### My bookings

- Booking ID.
- Booking date.
- Ticket count.
- Unit price.
- Total price.
- Booking status.
- Refund status.
- Cancellation date.
- Populated event structure.
- Populated event ID, code, name, category, venue and start time.

#### Booking cancellation

Identify exactly which fields are returned after successful cancellation.

Also inspect:

- Error status codes.
- Error messages.
- Duplicate idempotency-key behavior.
- Same-key retry behavior.
- Seat restoration behavior.
- Transaction rollback behavior.
- Rate-limiting behavior, if applicable.

**Do not invent field names.** Map the actual backend response into the UI.

---

# 4. Implementation Files

Create or update the following files, following the existing structure.

## Task 1 — Idempotency Utility

Create:

`src/utils/idempotency.js`

Implement a UUID generation utility using:

`crypto.randomUUID()`

Requirements:

- Generate a unique idempotency key for a new booking attempt.
- Do not generate a new key on every render.
- Do not generate a new key on every retry of the same booking attempt.
- Do not reuse an old key for a different event or ticket quantity.
- Handle unavailable UUID functionality safely, without silently generating weak identifiers.

Inspect the existing backend idempotency implementation before deciding how the frontend manages an attempt.

The frontend must preserve the same key when retrying an ambiguous request where the backend may already have processed the booking.

Do not use timestamps or simple random numbers as idempotency keys.

---

## Task 2 — Booking Service

Create:

`src/services/bookingService.js`

Implement:

### `bookTickets(eventId, tickets, idempotencyKey)`

- Calls `POST /events/:id/book`.
- Sends the request body in the exact backend format.
- Sends the required header:

`Idempotency-Key: <idempotencyKey>`

- Uses the existing `axiosClient`.
- Returns the normalized booking response.
- Propagates backend errors without hiding their status codes.

### `getMyBookings()`

- Calls `GET /bookings/me`.
- Returns the actual booking collection.
- Handles the existing backend response envelope consistently with previous services.

### `cancelBooking(bookingId)`

- Calls `POST /bookings/:id/cancel`.
- Uses the exact backend request format.
- Returns the normalized cancellation response.

Do not create another Axios instance or manually attach JWT headers.

---

## Task 3 — Booking Panel

Create:

`src/components/bookings/BookingPanel.jsx`

Mount this component inside the existing:

`src/pages/public/EventDetailsPage.jsx`

The booking panel must be rendered only for authenticated USER accounts.

Use the existing `useAuth()` hook and existing event information.

### A. Ticket quantity selection

Implement a quantity stepper:

- Minimum: 1.
- Maximum: current `event.availableSeats`.
- Default: 1.

Requirements:

- Provide increment and decrement controls.
- Disable decrement at 1.
- Disable increment at the current maximum.
- Prevent non-integer values.
- Prevent zero or negative ticket counts.
- Handle sold-out events.
- Handle missing or invalid seat counts.
- Revalidate quantity when event availability changes.

Never allow the frontend to submit more tickets than the currently displayed available-seat count.

The backend must still enforce capacity because other users may book concurrently.

### B. Live price calculation

Display:

- Ticket quantity.
- Unit price.
- Total price.

Calculation:

`totalPrice = tickets × ticketPrice`

Requirements:

- Use the event's actual ticket price.
- Use existing currency formatting.
- Preserve free events correctly.
- Avoid floating-point display inconsistencies.
- Do not treat frontend price calculations as authoritative.

The backend's returned total price is the final confirmation value.

### C. Booking attempt lifecycle

This is a critical requirement.

Maintain a stable idempotency key for each logical booking attempt.

The attempt is identified by:

- Event ID.
- Selected ticket quantity.

Expected behavior:

1. User selects an event and quantity.
2. A key is generated for that attempt.
3. User clicks Book Tickets.
4. The same key is sent for retries of that attempt.
5. A different ticket quantity starts a new logical attempt and receives a new key.
6. A different event receives a new key.
7. After confirmed success, the attempt is completed and a new booking attempt must use a new key.

**Important retry rule:**

If a request times out or a network failure occurs, the booking may already have reached the backend. Do not blindly generate a new idempotency key when the user retries.

Preserve the original key for the same event and quantity until the result is resolved or the attempt is explicitly abandoned.

Inspect backend idempotency semantics to determine how definitive errors should affect the attempt.

Do not persist passwords, tokens or sensitive user information as part of booking-attempt state.

### D. Prevent duplicate submissions

Prevent accidental duplicate booking submissions.

Use both:

- A visible loading/disabled state.
- A synchronous ref or equivalent submission lock to prevent two rapid clicks before React state updates.

During submission:

- Disable quantity controls.
- Disable the booking button.
- Show a clear loading label such as `"Booking tickets..."`.

Do not permit multiple simultaneous booking requests from the same panel for the same attempt.

### E. Booking errors

Use `parseApiError()` and the actual backend responses.

At minimum, handle the following expected situations, if supported by the backend:

**409 — Insufficient seats**

- Show a clear message.
- Refresh the event details using the existing `getEventById()` service.
- Update available-seat information.
- Revalidate the selected quantity.
- Do not claim a booking was created.

**409 — Booking window closed**

- Show the appropriate message.
- Refresh event information if useful.
- Do not keep offering a bookable state when the event is no longer eligible.

**401 / 403**

- Respect the existing authentication and authorization handling.
- Do not create a second global logout mechanism.
- Do not treat a role restriction as an ordinary booking failure.

**429 — Rate limited**

- Show a user-friendly rate-limit message.
- Prevent repeated rapid submissions while the request is blocked.

**Network error / timeout / 5xx**

- Show a recoverable error.
- Preserve the idempotency key for an ambiguous attempt.
- Allow retry using the same key and payload.

Do not map every failure to "Booking failed" if the backend gives a more specific, safe message.

### F. Successful booking state

After the backend confirms success:

Display a confirmation card based on the actual response.

Include available fields such as:

- Booking ID.
- Event name.
- Ticket count.
- Unit price.
- Total price.
- Booking date/time.
- Booking status.
- Confirmation message.

Provide a CTA:

`View My Bookings`

Navigate to:

`/my-bookings`

Requirements:

- Do not fabricate a booking ID.
- Do not calculate the displayed final amount instead of using the backend response.
- Do not automatically send another booking request.
- Refresh the event details so the updated available-seat count is displayed.
- Make sure the success state cannot accidentally submit the same booking again.

Follow `ui_page_02_event_details`.

---

# 5. Task 4 — Booking Card

Create:

`src/components/bookings/BookingCard.jsx`

Render one booking from the actual `GET /bookings/me` response.

### Required information

Display the available fields:

- Booking identifier.
- Booking date/time.
- Booking status.
- Refund status, when provided.
- Cancellation date/time, when provided.
- Event category illustration.
- Event code.
- Event name.
- Venue.
- Event start date/time.
- Ticket count.
- Unit price.
- Total price.

Use:

- `getCategoryMeta()`.
- Existing date/time formatters.
- Existing currency formatter.
- Existing `StatusBadge`.

### Event navigation

The event name or a clear CTA should navigate to:

`/events/:eventId`

Use the actual populated event identifier from the response.

Handle missing or deleted event summaries gracefully.

### Cancellation eligibility

Display the Cancel Booking action only when both conditions are true:

1. `booking.status === 'CONFIRMED'`
2. Current time is earlier than `booking.event.startTime`

If the booking is confirmed but the event has already started, show a disabled informational label:

`Cancellation closed (event started)`

For cancelled bookings, do not show an active cancellation button.

Recheck eligibility immediately before submitting cancellation.

Do not rely only on the status calculated during initial page load.

The backend remains authoritative.

---

# 6. Task 5 — My Bookings Page

Create:

`src/pages/user/MyBookingsPage.jsx`

Route:

`/my-bookings`

Use the existing PublicLayout and shared navigation conventions.

This page is available to authenticated USER accounts only.

### A. Initial loading

When the page mounts:

- Fetch bookings through `getMyBookings()`.
- Display loading skeletons or the existing Spinner.
- Do not show an empty state before the request completes.

### B. Page layout

Follow `ui_page_05_my_bookings`.

Display:

- Page heading.
- Supporting text.
- Booking count, if accurately derived.
- Booking filter tabs.
- Responsive booking card list.
- Loading state.
- Empty state.
- Error state with Retry action.

### C. Filter tabs

Implement the following client-side tabs:

1. All
2. Confirmed
3. Cancelled
4. Upcoming
5. Past

Use the actual booking and populated event data.

Expected filtering:

- **All:** all bookings.
- **Confirmed:** `status === 'CONFIRMED'`.
- **Cancelled:** `status === 'CANCELLED'`.
- **Upcoming:** event `startTime` is later than the current time.
- **Past:** event `startTime` is earlier than or equal to the current time.

For Upcoming and Past, use the actual event start time. Do not use booking creation date.

Keep this filtering client-side unless the backend explicitly supports these query parameters.

Use a single consistent reference time for deriving filters during a render. Avoid inconsistent classification within the same displayed list.

If a populated event is missing, handle the booking safely rather than crashing the page.

### D. Empty states

Differentiate:

- User has no bookings.
- Current filter has no matching bookings.
- API request failed.

Examples:

No bookings:

`You haven't booked any events yet.`

No matching bookings:

`No bookings found in this category.`

Provide an Explore Events CTA navigating to `/`.

Do not display a successful empty state when the API request failed.

---

# 7. Task 6 — Cancellation Confirmation

Use the existing:

`ConfirmModal`

Do not build another modal if the existing one supports the required interaction.

When the user selects Cancel Booking:

Display a confirmation dialog explaining:

- Which event is being cancelled.
- How many tickets are being cancelled.
- Cancellation is irreversible.
- The backend will apply the cancellation/refund behavior.

Use clear wording and do not promise a refund beyond what the backend actually guarantees.

### Confirmation behavior

When the user confirms:

1. Recheck booking eligibility.
2. Prevent duplicate cancellation requests.
3. Show a loading state in the modal.
4. Call `cancelBooking(bookingId)`.
5. Wait for backend confirmation.
6. Update the booking list from the returned response or refresh `getMyBookings()`.
7. Close the modal only after success.
8. Show a success toast.
9. Display the updated cancellation and refund statuses.

### Cancellation errors

Handle:

- `404`: booking not found.
- `409`: cancellation no longer permitted or booking state changed.
- `401` / `403`: authentication or authorization errors.
- `429`: rate limiting.
- Network/server errors.

Use the actual backend error contract.

If cancellation fails:

- Keep the booking in its existing state.
- Do not display a false success message.
- Do not optimistically mark it as cancelled.
- Allow a safe retry where appropriate.

### Seat restoration

The backend is responsible for restoring available seats and updating refund state.

The frontend must not manually increment or decrement the event's seat count.

After a successful cancellation, the UI should reflect the backend's confirmed result.

---

# 8. Task 7 — Route Integration and Authorization

Update:

`src/routes/AppRoutes.jsx`

Add:

`/my-bookings`

Requirements:

- Wrap it in the existing `ProtectedRoute`.
- Restrict it to `allowedRoles: ['USER']`.
- Preserve the existing public event routes.
- Preserve login and registration routes.
- Preserve the existing admin route boundaries.
- Do not create a new authentication or role system.

Verify:

| Role | `/my-bookings` | Booking panel |
|---|---|---|
| Guest | Redirect to login through existing route guard | Sign-in CTA |
| USER | Allowed | Booking checkout |
| ADMIN | Denied by role guard | Admin preview |

For ADMIN, do not render the USER checkout panel.

For Guest, preserve the event-specific redirect behavior.

Do not implement a new 403 page if that is reserved for Phase 6. Use the existing route-guard behavior and document any temporary fallback.

---

# 9. State Management and Reliability

Follow these requirements carefully.

### Booking state

Keep booking state local to the appropriate component/page unless an existing shared context genuinely requires otherwise.

Do not introduce Redux, Zustand or another global state library.

### Duplicate requests

Use a synchronous lock for booking and cancellation submissions.

A React state flag alone is insufficient to prevent two rapid submissions before the next render.

### Stale requests

If the user navigates away while a request is pending:

- Clean up or ignore stale UI updates.
- Do not update an unmounted component.
- Do not cancel a booking request in a way that creates a misleading impression that the backend transaction was rolled back.

A client-side abort does not guarantee that a backend booking transaction was cancelled.

### Availability refresh

After successful booking:

- Refresh event details.
- Display the latest available seats.

After successful cancellation:

- Display the confirmed booking cancellation state.
- Ensure event details show backend-updated availability when next fetched.

### Time handling

Use the existing date/time formatting utilities.

Cancellation eligibility must compare actual timestamps, not formatted display strings.

Do not compare localized display strings to determine whether cancellation is permitted.

---

# 10. Verification Requirements

Do not create frontend test suites.

Use existing quality commands:

1. `npm run lint`
2. `npm run format`
3. `npm run build`

Resolve all errors introduced by the implementation.

Scratch verification scripts outside `frontend/` are permitted for temporary verification, but must not become committed frontend test suites.

## A. Live backend and MongoDB verification

Run against a safe development/test database.

Do not perform destructive tests against production or real user records.

Use disposable test users/events/bookings and clean them up safely.

Verify:

### Booking creation

1. Sign in as USER.
2. Open an eligible upcoming event.
3. Select one ticket.
4. Confirm the price calculation.
5. Submit booking.
6. Confirm the backend response.
7. Confirm the booking exists in MongoDB.
8. Confirm available seats decreased by the correct quantity.
9. Confirm the confirmation card uses the actual response.

### Idempotency and duplicate protection

Test:

1. Double-click or rapidly trigger the booking action.
2. Confirm only one logical booking is created.
3. Send the same idempotency key and same payload twice.
4. Confirm the backend's actual same-key behavior.
5. Retry after a simulated ambiguous network failure using the same key.
6. Change the ticket quantity and verify a new attempt uses a new key.
7. Confirm the frontend does not accidentally create a second booking after a confirmed success.

Inspect the backend idempotency implementation to verify whether repeated requests return the original booking response or another documented result.

Do not assume idempotency works simply because the header exists.

### Capacity and concurrency

Verify:

- Booking more tickets than available seats is rejected.
- A sold-out event cannot be booked.
- Two concurrent booking attempts cannot oversell event capacity.
- The frontend handles a `409` capacity response.
- Available seats refresh correctly after the error.

The backend is authoritative for all these rules.

### My Bookings

Verify:

- Only the current authenticated USER's bookings are returned.
- The latest booking appears in the expected order.
- Populated event details render correctly.
- Tabs filter correctly.
- Empty and error states are distinct.

### Cancellation

Verify:

1. A confirmed booking before event start can be cancelled.
2. The cancellation confirmation modal appears.
3. Successful cancellation updates the booking to the actual backend status.
4. Refund status reflects the backend response.
5. Cancellation timestamp is displayed.
6. Event availability reflects backend seat restoration.
7. The same booking cannot be cancelled twice.
8. A booking for an event that has already started cannot be cancelled.
9. A cancelled booking cannot be cancelled again.

### Authorization

Verify:

- Guest cannot access `/my-bookings`.
- ADMIN cannot access `/my-bookings`.
- ADMIN cannot invoke USER booking endpoints through the frontend.
- USER can access their own booking history.
- Backend authorization remains authoritative.

### Error scenarios

Where practical, verify:

- Invalid event ID.
- Missing event.
- Insufficient seats.
- Booking window closed.
- Duplicate idempotency key.
- Rate limiting.
- Network interruption.
- Server failure.
- Cancellation conflict.

## B. Regression verification

Re-run previous Phase 1–3 verification where available.

At minimum, confirm:

- Login works.
- Registration works.
- AuthContext persistence works.
- Axios interceptors still work.
- Public events discovery still works.
- Event search and sorting still work.
- Event details still work.
- Guest sign-in redirect still works.
- ADMIN preview still works.
- Booking panel appears only for USER.

## C. Responsive browser verification

Inspect the actual UI in a real browser at:

- Desktop: 1280px.
- Tablet: 768px.
- Mobile: 375px.

Check:

- Booking panel alignment.
- Quantity stepper usability.
- Price summary layout.
- Confirmation card.
- Booking card layout.
- Filter tab wrapping.
- Cancellation modal.
- Mobile button widths.
- No horizontal overflow.
- No stretched category illustrations.
- No browser console errors.

If Chrome inspection is unavailable, clearly report that limitation. Do not claim a visual pass based only on JSDOM or build results.

---

# 11. Scope Protection

Explicitly exclude:

- Admin dashboard.
- Admin event creation/editing.
- Admin event cancellation/deletion.
- Admin bookings audit page.
- Payment gateway integration.
- Guest booking.
- ADMIN booking.
- New backend endpoints.
- Backend schema changes.
- Backend business-logic changes.
- Frontend test suites.
- Git operations.

Do not implement Phase 5 functionality.

---

# 12. Final Implementation Report

After completing implementation and verification, provide a detailed report using this structure:

## 1. Implementation Summary
Describe the booking workflow and My Bookings functionality.

## 2. Files Created
List each created file and its responsibility.

## 3. Files Modified
List every modified file and why it was changed.

## 4. Backend Contract Verification
List the backend files inspected and the actual request/response structures.

## 5. Booking Service Verification
Report the behavior of:

- `POST /api/events/:id/book`
- `GET /api/bookings/me`
- `POST /api/bookings/:id/cancel`

## 6. Idempotency Verification
Explain:

- Key generation.
- Key lifecycle.
- Retry behavior.
- Same-key behavior.
- Quantity-change behavior.
- Duplicate-submit protection.
- Ambiguous network failure handling.

## 7. Booking Verification
Report booking success, seat decrement, capacity rejection, sold-out handling and confirmation display.

## 8. My Bookings Verification
Report booking history, populated event details, sorting, tabs, empty state and error handling.

## 9. Cancellation Verification
Report eligibility checks, confirmation modal, backend cancellation result, refund status and seat restoration.

## 10. Authorization Verification
Report Guest, USER and ADMIN behavior.

## 11. Regression Verification
Report Phase 1–3 checks.

## 12. Responsive Verification
Report 1280px, 768px and 375px results. Distinguish real-browser inspection from simulated verification.

## 13. Quality Checks
Report lint, format and build.

## 14. Scope Confirmation
Explicitly confirm:

- No backend files modified.
- No frontend test suites created.
- No admin functionality implemented.
- No payment integration added.
- No Git operations performed.

## 15. Outstanding Issues
List any unresolved defects and verification limitations.

## 16. Final Conclusion

Choose exactly one:

- **APPROVED** — All implementation and verification checks pass.
- **APPROVED WITH LIMITATIONS** — Implementation is sound, but documented non-blocking limitations remain.
- **NOT APPROVED** — Functional defects, transactional risks, authorization issues, contract mismatches or scope violations remain.

Do not mark this phase approved just because the frontend builds.

---

# Final Instruction

Implement Phase 4 incrementally.

First inspect the real backend booking and idempotency contracts.

Then implement:

1. Idempotency utility.
2. Booking service.
3. Booking panel.
4. Booking card.
5. My Bookings page.
6. Cancellation confirmation flow.
7. Protected route integration.

Preserve all completed Phase 1–3 functionality.

**The most important priorities are duplicate-booking prevention, correct idempotency-key reuse, backend-authoritative seat availability, cancellation eligibility and accurate booking/refund state.**

Do not proceed to Phase 5.

I will review your implementation report before approving the next phase.

---

<!-- ============================================================================ -->
<!-- PROMPT 08 / 09 — Phase 5 — Admin Event Management & Bookings Audit (ADMIN Flow) -->
<!-- ============================================================================ -->

<a id="prompt-08"></a>

> **PROMPT 08 / 09 — Phase 5 — Admin Event Management & Bookings Audit (ADMIN Flow)**

# Phase 5 — Admin Event Management & Bookings Audit (ADMIN Flow)

## Project Context

We are building EventGrid, an event discovery and ticket-booking application.

The frontend already has completed and approved Phases 1–4:

- Phase 1: Core foundation, Axios API client, authentication context, toast context, layouts, common components, and route guards.
- Phase 2: Login and registration.
- Phase 3: Public event discovery and event details.
- Phase 4: USER ticket booking, idempotency, My Bookings, and booking cancellation.

Now implement **Phase 5 only: Admin Event Management & Bookings Audit**.

The frontend uses:

- React + Vite
- JavaScript JSX only
- Tailwind CSS v4
- React Router
- Axios
- Existing AuthContext and ToastContext
- Existing common components and utilities

## 1. Strict Development Rules

Follow these rules throughout implementation:

1. Use JavaScript and JSX. Do not introduce TypeScript.
2. Do not modify any backend file.
3. Do not create frontend test suites or test files.
4. Do not perform Git operations:
   - No branch creation.
   - No commits.
   - No merges.
   - No checkout or reset.
5. Do not implement Phase 6.
6. Do not introduce unnecessary dependencies.
7. Do not duplicate existing utilities, contexts, API clients, layouts, or common components.
8. Preserve all functionality from Phases 1–4.
9. Follow the existing architecture:

   Pages → Components → Hooks → Context → Services → API

10. Inspect the actual backend implementation before deciding request payloads, response structures, validation behavior, or error handling.
11. Never invent backend fields or API behavior.
12. Do not implement maps. Display event venue/location as ordinary text.
13. Preserve the existing category asset implementation. The actual image files are `.jpg`, not `.jpeg`. Reuse `getCategoryMeta(category)`.

**Important:** The user handles all Git operations. Never execute or recommend Git commands as part of this implementation task.

## 2. Mandatory Backend Contract Audit — Before Coding

Before writing code, inspect the actual backend implementation.

Inspect at minimum:

- `eventRoutes.js`
- `eventController.js`
- `eventService.js`
- `eventRepository.js`
- `Event.js`
- Event validators and middleware
- `bookingRoutes.js`
- `bookingController.js`
- `bookingService.js`
- `bookingRepository.js`
- `Booking.js`
- `transaction.js`
- Any admin event-booking route/controller/service/repository files

Confirm the actual contracts for these endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/events` | Retrieve events returned by the public listing endpoint |
| GET | `/api/events/:id` | Retrieve an event by ID, including lifecycle states |
| POST | `/api/events` | Create event |
| PUT | `/api/events/:id` | Update event |
| POST | `/api/events/:id/add-seats` | Add seats |
| POST | `/api/events/:id/cancel` | Cancel event |
| DELETE | `/api/events/:id` | Delete event |
| GET | `/api/admin/events/:id/bookings` | Retrieve event booking audit |

For every endpoint, establish:

- Exact request body and parameter names.
- Required and optional fields.
- Authentication and role restrictions.
- Success status codes and response envelopes.
- Validation errors and their status codes.
- Business-rule conflicts and their status codes.
- Whether update operations support partial payloads.
- Whether cancellation modifies existing bookings.
- Whether cancellation refunds confirmed bookings and restores seats.
- Whether deletion is prohibited when booking history exists.
- Exact booking audit response structure and populated attendee fields.

Do not begin implementation until this audit is complete.

### Critical backend questions

Pay special attention to these:

1. Does `PUT /api/events/:id` accept partial updates, and which fields are validated when omitted?
2. Does changing `totalSeats` affect `availableSeats` automatically?
3. Does `add-seats` accept `additionalSeats` or another field name?
4. Does event cancellation require a nonempty `cancellationReason`?
5. Does event cancellation automatically transition confirmed bookings to `CANCELLED` and `REFUNDED`?
6. Does cancellation restore available seats, or are seats handled differently for a cancelled event?
7. Does event deletion return `409` when any booking history exists?
8. Does the admin booking endpoint return populated `user.name` and `user.email`?
9. What are the exact fields for booking status, refund status, ticket count, unit price, total price, booking date, and cancellation date?
10. Does `GET /api/events` exclude completed and cancelled events?

Record the findings in your final implementation report.

## 3. Files to Create

### A. Service Layer

Create:

`src/services/adminService.js`

Implement these functions:

- `createEvent(payload)`
- `updateEvent(id, payload)`
- `addSeats(id, additionalSeats)`
- `cancelEvent(id, cancellationReason)`
- `deleteEvent(id)`
- `getEventBookings(id)`

Requirements:

- Use the existing Axios client from `src/api/axiosClient.js`.
- Follow existing service conventions.
- Do not create another Axios instance.
- Preserve the actual backend response structure.
- Do not silently transform or invent response fields.
- Handle backend errors through the existing error-parsing utilities and established component conventions.

### B. Admin Components

Create the following inside `src/components/admin/`.

#### 1. EventForm.jsx

One reusable form for both event creation and editing.

Fields should match the actual backend Event model and validators.

The form should support:

- Create mode.
- Edit mode.
- Existing event values populated in edit mode.
- Client-side validation.
- Field-level backend validation errors where possible.
- Loading and disabled states.
- Success/error feedback through existing toast conventions.

Important rules:

**Create mode**
- `eventCode` is editable.
- Show an uppercase preview or normalize it consistently.
- Validate required fields.
- Validate event dates.
- Validate nonnegative ticket price.
- Validate positive integer seat capacity.

**Edit mode**
- `eventCode` must be read-only.
- Populate the form using the fetched event.
- Submit only fields that have actually changed.
- Do not submit unchanged fields unnecessarily.

The last rule is particularly important.

For example, an event may already have started. An admin should still be able to update its venue or ticket price if the backend permits it. Sending an unchanged historical `startTime` may trigger a validation error.

Use a reliable dirty-field comparison.

Date handling:

- Convert backend UTC ISO timestamps to local `datetime-local` values for display.
- Convert modified local datetime values back to valid ISO UTC strings before submission.
- Do not append `Z` manually to local datetime values.
- Avoid timezone double conversion.

Do not assume all fields are editable. Follow backend validation and business rules.

#### 2. AddSeatsModal.jsx

Purpose: Allow an admin to increase event capacity.

Requirements:

- Accept an additional seat quantity.
- Minimum value: 1.
- Validate integer input.
- Display a live preview of:
  - Current total seats.
  - Current available seats.
  - Additional seats.
  - New total capacity.
  - New available capacity, using the actual backend business rule.
- Disable submission while processing.
- Display backend errors.
- On success, close the modal and refresh the event data.

Do not update seat counts optimistically unless the response contract supports a reliable update.

#### 3. CancelEventModal.jsx

Purpose: Cancel an event.

Requirements:

- Require a cancellation reason.
- Trim whitespace before submission.
- Reject an empty reason.
- Explain clearly that cancellation may affect all confirmed bookings.
- Warn that confirmed bookings may be cancelled/refunded, based on the actual backend behavior.
- Require explicit admin confirmation.
- Show loading state.
- Display backend errors.
- Refresh event and dashboard information after success.

Do not simulate booking refunds in the frontend. The backend is authoritative.

#### 4. DeleteEventModal.jsx

Purpose: Delete an event.

Requirements:

- Require explicit confirmation.
- Clearly identify the event being deleted.
- Explain that deletion is permanent.
- Handle the backend `409` response for events with booking history.
- Display a useful message explaining why deletion was rejected.
- Prevent repeated submission while the request is in progress.

Do not hide or misrepresent booking-history restrictions.

## 4. Admin Dashboard

Create:

`src/pages/admin/AdminEventsPage.jsx`

Route:

`/admin/events`

UI reference:

`ui_page_06_admin_dashboard`

### Dashboard requirements

Build an admin dashboard containing:

#### A. KPI summary cards

Display:

1. Active Events
2. Total Capacity
3. Booked Seats
4. Remaining Seats

Calculate values from the event data actually returned by the backend.

Important:

- Inspect the actual fields used for total capacity, booked seats, and available seats.
- Do not assume a field exists without verifying the Event model and API response.
- Do not count cancelled/completed events as active unless the backend lifecycle rules explicitly define them as active.
- Clearly document any limitation caused by the public listing endpoint returning only active published events.

#### B. Event search and filters

Provide:

- Search by event name or event code.
- Category filter.
- Relevant status filter where supported by the available data.

Follow existing frontend styling and component conventions.

#### C. Lookup Event by ID

This is an important feature.

The public `GET /api/events` endpoint may hide cancelled or completed events.

Provide a separate event-ID lookup field so an admin can directly navigate to:

- `/admin/events/:id`
- `/admin/events/:id/bookings`

Validate empty input and malformed IDs appropriately.

Do not assume an invalid ID without checking backend behavior.

#### D. Events table

Display useful event information, including:

- Event code.
- Event name.
- Category.
- Venue.
- Start date.
- Ticket price.
- Booked seats.
- Total seats.
- Available seats.
- Lifecycle status.

Include a capacity progress indicator using actual seat counts.

Row actions:

- Edit
- Add Seats
- Bookings
- Cancel
- Delete

Apply appropriate disabled/hidden states based on the event lifecycle and actual backend rules.

Use the existing common components where possible.

Provide:

- Loading state.
- Empty state.
- Error state with retry.
- Responsive behavior.

## 5. Admin Create Event Page

Create:

`src/pages/admin/AdminCreateEventPage.jsx`

Route:

`/admin/events/new`

UI reference:

`ui_page_07_admin_create_event`

Use the shared `EventForm.jsx`.

### Validation

Implement frontend validation consistent with the backend:

- `eventCode`: required and normalized consistently; show uppercase preview.
- `name`: required.
- `description`: required.
- `venue`: required.
- `category`: one of the backend-supported categories.
- `startTime`: must be later than the current time when creating an event.
- `endTime`: must be later than `startTime`.
- `ticketPrice`: must be a valid number greater than or equal to zero.
- `totalSeats`: positive integer, at least 1.

Verify all exact constraints against backend validators before implementing them.

### Error handling

Handle:

- Duplicate event code (`409`) inline against the eventCode field.
- Validation errors.
- Authentication/authorization errors.
- Rate-limit responses where relevant.
- Network/server errors.

On successful creation:

- Show success feedback.
- Navigate to the newly created event's admin management page if the response provides its ID.
- Otherwise follow an appropriate route based on the actual response contract.

Do not invent a response ID field.

## 6. Admin Manage Event Page

Create:

`src/pages/admin/AdminManageEventPage.jsx`

Route:

`/admin/events/:id`

UI reference:

`ui_page_08_admin_manage_event`

### A. Fetch event

Use the actual `GET /api/events/:id` endpoint.

Requirements:

- Loading state.
- Not-found handling.
- Invalid ID handling.
- Server error handling.
- Retry capability.

This page must be able to retrieve an event even if it is completed or cancelled, provided the backend endpoint permits it.

### B. Lifecycle lock

Show a clear read-only lock banner when:

- `adminStatus === 'CANCELLED'`, or
- The event has ended according to the backend lifecycle rules.

Verify the actual field names and status logic.

Do not invent `adminStatus` if the model uses another field.

A locked event must not expose edit or seat-add actions that the backend prohibits.

### C. Edit details

Use the shared `EventForm.jsx`.

Important:

- Only submit modified fields.
- Keep event code read-only.
- Display the current booked-seat count.
- Do not allow total capacity to be reduced below the actual booked-seat count.
- Follow backend rules for editing events that have already started.
- Refresh event information after a successful update.

Do not assume that all event fields can be updated at every lifecycle stage.

### D. Add Seats section

Integrate `AddSeatsModal.jsx`.

Show current capacity and available seats.

Refresh the event after successful seat addition.

### E. Danger Zone

Integrate:

- `CancelEventModal.jsx`
- `DeleteEventModal.jsx`

Apply lifecycle restrictions based on backend rules.

After cancellation:

- Refresh the event.
- Display its updated status.
- Ensure the page does not continue presenting it as an active event.
- Make sure the admin can still inspect its booking audit if supported.

After deletion:

- Navigate back to `/admin/events`.
- Refresh dashboard data.
- Handle `409` booking-history restrictions without losing the current page.

## 7. Admin Event Bookings Audit Page

Create:

`src/pages/admin/AdminEventBookingsPage.jsx`

Route:

`/admin/events/:id/bookings`

UI reference:

`ui_page_09_admin_event_bookings`

### A. Fetch data

Use:

`GET /api/admin/events/:id/bookings`

Use the exact response structure discovered during the backend audit.

Do not assume the bookings array is at a particular nesting level without checking.

### B. Event summary header

Display the event's:

- Event name.
- Event code.
- Category.
- Venue.
- Start date.
- Lifecycle status.

Use actual returned data.

If the endpoint does not provide event summary information, use the appropriate existing event endpoint without duplicating unnecessary requests.

### C. Audit KPI cards

Display:

1. Total Bookings
2. Confirmed Tickets
3. Cancelled Tickets
4. Net Confirmed Revenue

Calculate metrics carefully.

Definitions:

- Total Bookings: number of booking records returned.
- Confirmed Tickets: sum of ticket counts for bookings whose status is `CONFIRMED`.
- Cancelled Tickets: sum of ticket counts for bookings whose status is `CANCELLED`.
- Net Confirmed Revenue: sum of `totalPrice` for confirmed bookings only.

Do not count cancelled/refunded bookings as confirmed revenue.

Do not multiply `totalPrice` by ticket count again.

Use the actual monetary fields and backend semantics.

### D. Search and filters

Provide:

- All
- CONFIRMED
- CANCELLED

Search by attendee:

- Name
- Email

Search and filters should be client-side if the endpoint returns the complete booking audit dataset.

Handle missing attendee data safely.

### E. Audit table

Display these fields when returned by the backend:

- Booking ID
- Attendee name
- Attendee email
- Ticket count
- Unit price
- Total price
- Booked date
- Booking status
- Cancelled date
- Refund status

Requirements:

- Format currency with the existing formatter.
- Format dates using existing date utilities.
- Use semantic status badges.
- Handle missing `cancelledAt` and `refundStatus` appropriately.
- Do not display fabricated attendee information.
- Provide loading, empty, error, and retry states.
- Keep the table usable on mobile using an appropriate responsive layout or horizontal scrolling.

## 8. Route Integration

Update:

`src/routes/AppRoutes.jsx`

Integrate these routes under the existing ADMIN role guard and `AdminLayout`:

- `/admin/events`
- `/admin/events/new`
- `/admin/events/:id`
- `/admin/events/:id/bookings`

Use:

`ProtectedRoute` with `allowedRoles: ['ADMIN']`.

Requirements:

- Guest users must be redirected through the existing authentication flow.
- USER accounts must not access admin pages.
- ADMIN accounts must reach the admin pages.
- Preserve all existing USER and public routes.
- Do not weaken or bypass existing authorization logic.
- Do not create a second authentication context or route guard.

Inspect existing route nesting before modifying it.

## 9. Important Edge Cases

Explicitly consider and verify these cases:

### Event creation
- Duplicate event code.
- Event code containing lowercase characters.
- Start time in the past.
- End time before start time.
- Zero ticket price.
- Invalid or fractional seat count.
- Missing required fields.
- Network failure during creation.

### Event editing
- Event has already started.
- Event is completed.
- Event is cancelled.
- Updating only venue.
- Updating only ticket price.
- Updating total seats to a value below booked seats.
- Editing an event with existing bookings.
- Backend rejects one modified field.
- Refreshing after successful update.

### Seat addition
- Additional seats equal to 1.
- Zero seats.
- Negative seats.
- Fractional seats.
- Large valid seat addition.
- Repeated submission.
- Backend conflict or validation error.

### Event cancellation
- Empty cancellation reason.
- Whitespace-only reason.
- Valid cancellation reason.
- Event with confirmed bookings.
- Event without bookings.
- Repeated cancellation request.
- Backend rejects cancellation due to lifecycle rules.
- Confirmed bookings transition to the backend's actual cancelled/refunded state.

### Event deletion
- Event with no booking history.
- Event with booking history.
- Backend returns 409.
- Network failure.
- Repeated submission.

### Booking audit
- No bookings.
- All bookings confirmed.
- All bookings cancelled.
- Mixed confirmed and cancelled bookings.
- Missing attendee information.
- Missing cancellation date.
- Missing refund status.
- Search with uppercase/lowercase names and emails.
- Search combined with status filter.
- Accurate KPI calculations.

## 10. Live Integration Verification

Do not treat mocked responses, static fixtures, JSDOM checks, or isolated component simulations as proof of backend integration.

Use the actual running Express backend and MongoDB with disposable test data.

Do not modify backend source code.

Perform real HTTP integration checks where practical.

### Required verification journey

1. Sign in as ADMIN.
2. Open `/admin/events`.
3. Verify dashboard event information and KPI calculations.
4. Create a new event.
5. Verify it appears in the admin listing.
6. Verify it appears on the public event discovery page if its lifecycle makes it publicly visible.
7. Edit an event.
8. Verify only modified fields are sent.
9. Add seats and verify the actual capacity fields.
10. Sign in as USER and create a booking for that event.
11. Sign in as ADMIN and inspect `/admin/events/:id/bookings`.
12. Verify attendee details and booking totals.
13. Verify audit KPI calculations.
14. Attempt to delete an event with booking history and verify the backend 409 is handled.
15. Create or identify an event without booking history and verify deletion.
16. Cancel an event with confirmed bookings.
17. Verify backend booking records transition to the actual cancelled/refunded state.
18. Verify the event and booking audit pages reflect the backend state.

Use disposable data and clean it up safely after verification.

Never delete existing user data or existing production-like records.

If a test cannot be performed, explain exactly why. Do not claim it passed.

## 11. Quality Checks

Run from the frontend directory:

- `npm run lint`
- `npm run format`
- `npm run build`

Resolve all newly introduced lint errors, formatting problems, and build errors.

Also verify:

- Existing Phase 1–4 functionality still works.
- No backend files changed.
- No frontend test suite was created.
- No unnecessary dependencies were installed.
- No TypeScript files were introduced.
- No Git operations were performed.

### Browser verification

Where a real browser is available, inspect:

- Desktop: 1280px or wider.
- Tablet: 768px.
- Mobile: 375px.

Check all four admin pages against their corresponding UI references.

Inspect:
- Layout and spacing.
- Sidebar behavior.
- Tables and horizontal overflow.
- Modals.
- Form usability.
- Loading and error states.
- Mobile navigation.
- Text clipping and responsive behavior.

If Chrome/DevTools or a real browser is unavailable, explicitly mark visual inspection as NOT VERIFIED. Do not substitute JSDOM or build success for real browser inspection.

## 12. Final Implementation Report

When finished, provide a detailed report with these sections:

1. Backend contract audit findings.
2. Files created.
3. Files modified.
4. Service implementation details.
5. Admin dashboard implementation.
6. Create event implementation.
7. Manage event implementation.
8. Seat addition, cancellation, and deletion behavior.
9. Booking audit implementation and KPI calculations.
10. Authorization and route verification.
11. Live Express/MongoDB integration results.
12. Edge cases verified and not verified.
13. Lint, format, and build results.
14. Browser and responsive verification results.
15. Confirmation that no backend files, frontend test suites, or Git operations were changed/performed.
16. Remaining limitations or blockers.

Use exact results and evidence. Clearly distinguish:

- Verified through live backend integration.
- Verified through static/component-level checks.
- Not verified.

At the end, give one of these conclusions:

- APPROVED
- APPROVED WITH LIMITATIONS
- NOT APPROVED

Do not begin Phase 6.

**Implementation must remain strictly within Phase 5.**

---

<!-- ============================================================================ -->
<!-- PROMPT 09 / 09 — Phase 6 — Error Pages, Responsive Polish & Final E2E Integration -->
<!-- ============================================================================ -->

<a id="prompt-09"></a>

> **PROMPT 09 / 09 — Phase 6 — Error Pages, Responsive Polish & Final E2E Integration**

# EventGrid — Phase 6: Error Pages, Responsive Polish & Final E2E Integration

## 1. Project Context

We are completing the EventGrid frontend.

Previously completed and approved phases:

- Phase 1: Core Foundation, API Layer, Auth Context, Route Guards.
- Phase 2: Login and Registration.
- Phase 3: Public Event Discovery and Event Details.
- Phase 4: Ticket Booking, Idempotency, My Bookings and Cancellation.
- Phase 5: Admin Event Management and Booking Audit.

Now implement Phase 6 only.

### Existing technology stack

- React + Vite
- JavaScript JSX
- Tailwind CSS v4
- React Router
- Axios
- MongoDB backend through existing Express APIs
- Existing AuthContext
- Existing ToastContext
- Existing Axios client and error utilities

## 2. Strict Rules

These requirements are mandatory.

1. Use JavaScript JSX only. Do not introduce TypeScript.
2. Do not modify backend source code.
3. Do not create frontend test suites.
4. Do not perform Git operations.
5. Do not create commits, branches, merges, or switch branches.
6. Do not implement new business features.
7. Do not introduce unnecessary dependencies.
8. Preserve the architecture:

   Pages → Components → Hooks → Context → Services → API

9. Reuse existing components and utilities.
10. Preserve every working feature from Phases 1–5.
11. Do not replace existing authentication or authorization logic with a new implementation.
12. Do not fabricate successful API responses or claim an integration test passed without actual evidence.

The user handles all Git operations.

## 3. First Step: Full Frontend Architecture Audit

Before changing anything, inspect the current frontend.

Inspect:

- `src/routes/AppRoutes.jsx`
- `src/routes/ProtectedRoute.jsx`
- `src/routes/GuestOnlyRoute.jsx`
- `src/api/axiosClient.js`
- `src/context/AuthContext.jsx`
- `src/context/ToastContext.jsx`
- `src/utils/errorParser.js`
- `src/utils/formatters.js`
- `src/utils/redirect.js`
- `src/pages/auth/LoginPage.jsx`
- `src/pages/auth/RegisterPage.jsx`
- `src/pages/public/EventsPage.jsx`
- `src/pages/public/EventDetailsPage.jsx`
- `src/pages/user/MyBookingsPage.jsx`
- `src/pages/admin/AdminEventsPage.jsx`
- `src/pages/admin/AdminCreateEventPage.jsx`
- `src/pages/admin/AdminManageEventPage.jsx`
- `src/pages/admin/AdminEventBookingsPage.jsx`
- `src/components/common/`
- `src/components/admin/`
- All existing `datetime-local` inputs and date conversion utilities.

Identify existing behavior before changing it.

Do not rewrite files simply because a cleaner implementation is possible.

Prefer small, targeted changes.

## 4. Error Pages

Create:

### A. `src/pages/errors/NotFoundPage.jsx`

Route:

`*`

Purpose: Handle unknown frontend routes.

Requirements:

- Clear 404 heading.
- Friendly explanation that the requested page does not exist.
- Button to return to Events (`/`).
- If authenticated ADMIN, provide a suitable link to `/admin/events`.
- Maintain the existing EventGrid design system.
- Use responsive styling.
- Avoid exposing internal routes, stack traces, or technical details.

### B. `src/pages/errors/ForbiddenPage.jsx`

Route:

`/forbidden`

Purpose: Handle authenticated users who do not have permission to access a resource.

Requirements:

- Clear 403 heading.
- Explain that the current account does not have permission.
- Provide navigation based on the authenticated user's role:
  - ADMIN → `/admin/events`
  - USER → `/`
  - Guest → `/login` or `/`
- Provide a clear return action.
- Preserve existing authorization logic.
- Do not automatically grant access or change the user's role.
- Do not log the user out merely because they receive a 403.

### Important routing requirement

Inspect the existing `AppRoutes.jsx` structure before adding routes.

Ensure:

- `/forbidden` is reachable.
- `*` catches unknown routes.
- The wildcard route does not interfere with protected routes.
- ADMIN and USER protected route behavior remains unchanged.
- Guest redirects preserve safe original destinations.

## 5. Global JWT and Session Resilience Audit

This is one of the most important parts of Phase 6.

Inspect:

- Axios request interceptor.
- Axios response interceptor.
- `AuthContext`.
- `logout()`.
- `setAccessToken()`.
- `setUnauthorizedHandler()`.
- Existing toast handling.

### A. Expired or invalid JWT

Required behavior:

When the backend returns an actual authentication-related `401`:

1. Invalidate the current session.
2. Clear the persisted authentication state.
3. Remove the current access token from the Axios client.
4. Redirect to `/login`.
5. Show the toast:

   `Session expired, please sign in again`

6. Preserve an appropriate safe redirect destination when possible.

Do not show an expired-session toast for ordinary incorrect login credentials.

Login endpoint `401` means invalid credentials. It must remain on the login page and display its existing invalid-credentials message.

### B. Critical cross-session race condition

Phase 1 already included a cross-session race audit.

Preserve this behavior.

Test this exact scenario:

1. User A logs in with token A.
2. User A starts an API request.
3. User A logs out.
4. User B logs in with token B.
5. The old request from User A returns `401`.
6. The old response must not invalidate User B's session.

Also verify:

- User B's own `401` invalidates User B's session.
- Repeated simultaneous `401` responses do not generate multiple logout operations or multiple expired-session notifications.
- A stale response cannot clear a newer token.
- No infinite redirect loop occurs.

Do not simplify the existing token comparison mechanism if it is necessary to preserve this protection.

### C. Avoid redirect loops

Verify:

- Login page can load without authentication.
- Register page can load without authentication.
- Forbidden page remains accessible.
- A failed login does not repeatedly redirect.
- A successful login follows existing safe redirect behavior.
- An expired session does not repeatedly redirect between protected routes.

## 6. Rate-Limit (`429`) Resilience

The existing error parser exposes rate-limit information.

Audit all write operations.

Relevant pages and actions include:

### Authentication
- Login.
- Registration.

### USER actions
- Create booking.
- Cancel booking.

### ADMIN actions
- Create event.
- Update event.
- Add seats.
- Cancel event.
- Delete event.

Requirements:

1. Display a friendly cooldown message when the backend returns `429`.
2. Use the backend-provided message or retry information if available.
3. Do not display raw Axios error objects.
4. Do not treat `429` as an authentication failure.
5. Do not log the user out after `429`.
6. Do not automatically retry non-idempotent operations.
7. Preserve existing idempotency behavior for booking requests.
8. Prevent repeated submissions while a request is processing.
9. Re-enable the action appropriately after the request finishes.

If the backend supplies a retry duration or `Retry-After` header, use it only when actually available.

Do not invent a cooldown duration.

A friendly fallback message may be:

`Too many requests. Please wait a moment before trying again.`

Use existing AlertBanner and toast conventions where appropriate.

Do not add a complicated global retry system.

## 7. Date and Timezone Consistency Audit

Inspect every `datetime-local` input in the frontend.

At minimum inspect:

- Event creation form.
- Event editing form.
- Any other date/time inputs that allow local datetime entry.

Use the existing functions in `src/utils/formatters.js` where suitable:

- `toLocalDateTimeInput()`
- `fromLocalDateTimeInputToISO()`

Required behavior:

### Display

Backend UTC ISO timestamps must be converted to the user's local datetime before populating `datetime-local` inputs.

### Submission

Local `datetime-local` values must be converted to valid ISO UTC timestamps.

### Important rules

- Never append `Z` manually to a local datetime string.
- Do not perform double timezone conversion.
- Preserve seconds and milliseconds where appropriate.
- Handle invalid or empty values.
- Avoid changing event dates simply because an edit form was opened and submitted without modifications.
- Preserve dirty-field-only event updates.
- Do not submit unchanged historical `startTime` values unnecessarily.

### Verification

Use a known UTC timestamp and confirm that:

1. It renders as the correct local time.
2. Submitting the unchanged value preserves the same UTC instant.
3. Changing the local value results in the expected UTC timestamp.

Verify behavior using actual date conversion functions and browser timezone settings where possible.

## 8. Responsive Design and Visual Polish

This is a full-application responsive audit.

Reference all nine UI designs:

- `ui_page_01_events_home`
- `ui_page_02_event_details`
- `ui_page_03_login`
- `ui_page_04_register`
- `ui_page_05_my_bookings`
- `ui_page_06_admin_dashboard`
- `ui_page_07_admin_create_event`
- `ui_page_08_admin_manage_event`
- `ui_page_09_admin_event_bookings`

Do not introduce maps. Event locations remain text-only.

### Required viewports

| Device | Width |
|---|---:|
| Mobile | 375px |
| Tablet | 768px |
| Desktop | 1280px or wider |

### A. Shared layout and navigation

Inspect:

- Public Navbar.
- Mobile menu.
- Footer.
- AuthLayout.
- AdminLayout.
- Admin sidebar.
- Main content width and spacing.

Check:

- No horizontal page overflow.
- No clipped navigation.
- Buttons remain usable.
- Menus open and close correctly.
- Sidebar does not cover content unexpectedly.
- Keyboard focus remains visible.

### B. Public events page

Inspect:

- Hero section.
- Search/filter controls.
- Category filters.
- Event card grid.
- Event images.
- Sorting controls.
- Empty and error states.

Mobile requirements:

- Event cards should use an appropriate single-column or compact layout.
- Search controls should fit the screen.
- No clipped category pills.
- Buttons should remain accessible.
- No horizontal document overflow.

### C. Event details page

Inspect:

- Event header.
- Category artwork.
- Event schedule.
- Venue information.
- Seat availability.
- Role-specific sidebar.
- Booking panel for USER.
- Guest sign-in CTA.
- ADMIN management links.

Ensure the booking panel remains usable at 375px.

### D. Login and registration

Inspect:

- AuthLayout split-screen behavior.
- Form width.
- Inputs.
- Password visibility controls.
- Validation errors.
- Submit buttons.
- Registration success state.

Mobile requirements:

- No squeezed form.
- No hidden submit buttons.
- No overflowing labels.
- Appropriate image behavior.

### E. My Bookings

Inspect:

- Booking cards.
- Tabs.
- Cancellation confirmation modal.
- Refund/status badges.
- Empty state.
- Responsive spacing.

Ensure booking information remains readable without forcing the entire page to overflow horizontally.

### F. Admin screens

Inspect all four admin pages:

- Dashboard.
- Create Event.
- Manage Event.
- Event Bookings Audit.

Pay special attention to:

- Sidebar behavior.
- KPI card layout.
- Table horizontal scrolling.
- Form columns.
- Modal positioning.
- Danger Zone.
- Booking audit table.
- Action button accessibility.

Tables may scroll horizontally within their own containers, but the entire page must not become horizontally scrollable.

### G. Visual consistency

Across all pages, check:

- Consistent typography.
- Consistent button sizing.
- Consistent border radius.
- Consistent card spacing.
- Consistent colors.
- Consistent loading states.
- Consistent alert styling.
- Consistent empty states.
- Consistent focus states.

Avoid a complete redesign.

Only fix actual visual or usability problems.

## 9. Full Application E2E Verification

Use the actual running Express backend and MongoDB.

Use disposable test accounts and disposable event data where necessary.

Do not modify backend source code.

Do not use existing user data for destructive testing.

Do not create frontend test suites. Temporary verification scripts outside the frontend source/test structure are permitted.

### Journey 1: Guest

1. Open `/`.
2. Verify published events load.
3. Search by name.
4. Search by venue.
5. Filter by category.
6. Filter by date.
7. Filter by price.
8. Open `/events/:id`.
9. Click `Sign in to Book Tickets`.
10. Verify navigation to `/login` with the appropriate safe redirect.
11. Verify unknown route displays the 404 page.

### Journey 2: USER registration and login

1. Open `/register`.
2. Register a new disposable USER.
3. Verify successful registration.
4. Verify duplicate email handling.
5. Verify minimum eight-character password validation.
6. Open `/login`.
7. Sign in with the new account.
8. Verify the intended redirect.
9. Verify authenticated navigation.
10. Verify the session survives page refresh.

### Journey 3: USER booking and cancellation

1. Browse an upcoming event.
2. Open its details page.
3. Book tickets.
4. Verify price calculation.
5. Verify available seats decrease in MongoDB.
6. Verify booking confirmation.
7. Open `/my-bookings`.
8. Verify the booking appears.
9. Cancel the booking before event start.
10. Verify booking becomes `CANCELLED`.
11. Verify refund status becomes `REFUNDED`.
12. Verify available seats are restored.
13. Verify cancellation is no longer available for that booking.

Also verify idempotent retry behavior and that duplicate submissions cannot create duplicate bookings.

### Journey 4: ADMIN lifecycle

1. Sign in using the seeded ADMIN account.
2. Open `/admin/events`.
3. Create a disposable event.
4. Verify it appears in the admin listing.
5. Verify it appears publicly when eligible.
6. Edit event details.
7. Add seats.
8. Create a USER booking for that event.
9. Open `/admin/events/:id/bookings`.
10. Verify attendee details and audit KPIs.
11. Attempt deletion of an event with booking history.
12. Verify backend `409` handling.
13. Cancel the event with a reason.
14. Verify the USER booking transitions to `CANCELLED` + `REFUNDED`.
15. Delete an unused disposable event.

### Journey 5: Security boundaries

Verify:

- Guest accessing `/my-bookings` is redirected to login.
- ADMIN cannot access USER-only booking pages.
- USER cannot access `/admin/events`.
- USER cannot access admin management or audit routes.
- Guest cannot access admin routes.
- ADMIN can access admin routes.
- Direct URL navigation does not bypass authorization.
- Expired or cleared authentication tokens trigger the correct logout flow.
- Stale `401` responses do not invalidate a newer session.

### Journey 6: Error and resilience states

Verify:

- 400 validation error.
- 401 expired session.
- 401 invalid login credentials.
- 403 authorization error.
- 404 missing event or page.
- 409 booking/capacity/business conflict.
- 429 rate-limit response.
- 500 server error.
- Network unavailable.
- Loading state.
- Retry after failure.

Distinguish backend integration verification from controlled UI-level simulations.

If a specific error cannot be safely reproduced through the live backend, explain the limitation and use a clearly identified isolated UI verification instead.

## 10. Important Verification Rules

Do not claim that a test passed merely because:

- The application builds.
- JSDOM renders the component.
- A mocked API returns the expected response.
- A static source inspection looks correct.

Separate results into:

1. Live Express/MongoDB verification.
2. Browser UI verification.
3. Static/component-level verification.
4. Not verified.

Use actual evidence.

Clean up disposable data after testing.

Do not perform destructive cleanup against existing records.

## 11. Final Quality Checks

Run from the frontend directory:

- `npm run lint`
- `npm run format`
- `npm run build`

Resolve all newly introduced issues.

Check:

- No backend source files modified.
- No frontend test suites created.
- No TypeScript introduced.
- No unnecessary dependencies.
- No regression in Phases 1–5.
- No accidental changes to API contracts.
- No weakening of authorization.
- No removal of existing security protections.

## 12. Final Implementation Report

Provide a detailed final report with:

1. Initial architecture audit.
2. Files created.
3. Files modified.
4. 403 and 404 implementation.
5. JWT/session resilience audit.
6. Cross-session race-condition verification.
7. Rate-limit handling.
8. Timezone audit.
9. Responsive fixes by page.
10. Live E2E verification results.
11. Security-boundary verification.
12. Error-state verification.
13. Lint, format, and build results.
14. Browser verification at 375px, 768px, and 1280px.
15. Remaining limitations.
16. Scope confirmation.

For each verification, clearly label whether it was:

- LIVE BACKEND VERIFIED
- REAL BROWSER VERIFIED
- STATIC/COMPONENT VERIFIED
- NOT VERIFIED

Do not claim visual verification without a real browser.

End with one conclusion:

- APPROVED
- APPROVED WITH LIMITATIONS
- NOT APPROVED

Do not perform Git operations.

Do not start any new phase after Phase 6.

This is the final frontend development phase of EventGrid.
