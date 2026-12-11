# EventGrid — Event Ticket Booking System

Event Ticket Booking System developed as part of the Incubyte TDD Kata assessment.

## Repository Structure

```text
EventGrid/
├── backend/       # Independent Node.js / Express / MongoDB REST API
├── frontend/      # Independent React / Vite / Tailwind CSS v4 SPA
├── prompts/       # AI conversation history for the assessment
├── .gitignore
└── README.md
```

## Architecture Overview

- **Backend**: `Routes -> Validators & Middleware -> Controllers -> Services -> Repositories -> Models`
- **Frontend**: `Pages -> Components -> Hooks -> Context -> Services -> API`

Both `backend/` and `frontend/` are maintained as independent npm applications without a root `package.json` or workspace manager.

## Getting Started

Refer to the respective setup instructions in:
- [backend/README.md](backend/README.md)
- [frontend/README.md](frontend/README.md)
