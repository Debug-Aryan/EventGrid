# EventGrid Backend

Node.js + Express + MongoDB REST API for the EventGrid Event Ticket Booking System.

## Tech Stack

- **Runtime**: Node.js (>= 20) with native ES Modules (`"type": "module"`)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Testing**: Jest & Supertest
- **Code Quality**: ESLint & Prettier

## Architecture

```text
Routes -> Validators & Middleware -> Controllers -> Services -> Repositories -> Models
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

- `npm start` — Start the production server
- `npm run dev` — Start the development server with Nodemon
- `npm test` — Run Jest test suite (ESM + Supertest)
- `npm run test:watch` — Run Jest in watch mode
- `npm run lint` — Run ESLint
- `npm run lint:fix` — Run ESLint with auto-fix
- `npm run format` — Format codebase with Prettier
