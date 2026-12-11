# EventGrid Frontend

React + Vite + Tailwind CSS v4 frontend application for the EventGrid Event Ticket Booking System.

## Tech Stack

- **Framework**: React with Vite (ES Modules)
- **Styling**: Tailwind CSS v4
- **Routing**: React Router
- **HTTP Client**: Axios
- **Testing**: Vitest & React Testing Library
- **Linting & Formatting**: Oxlint & Prettier

## Architecture

```text
Pages -> Components -> Hooks -> Context -> Services -> API
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment configuration:
   ```bash
   cp .env.example .env
   ```
3. Start development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle
- `npm run preview` — Preview production bundle locally
- `npm test` — Run Vitest test suite once
- `npm run test:watch` — Run Vitest in watch mode
- `npm run lint` — Run Oxlint
- `npm run lint:fix` — Run Oxlint with auto-fix
- `npm run format` — Format codebase with Prettier
