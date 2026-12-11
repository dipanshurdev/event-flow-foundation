# EventFlow

EventFlow is an event management platform for organizations that need to create events and publish a public event page. The current application includes organization accounts, a private event dashboard, event creation and editing, and a configurable landing page builder.

## Intended users

- Event organizers and organizations managing their own event information.
- Visitors viewing published event pages. Visitor registration is not implemented yet.

## Technology

- **Next.js App Router and React** provide server-rendered pages, route handlers, and the interactive dashboard.
- **TypeScript** adds static checking across UI, routes, and database calls.
- **PostgreSQL**, hosted on **Neon** for the configured deployment, stores application data.
- **Prisma 7** defines the relational schema, generates the typed client, and tracks migrations.
- **Zod** validates authentication, event, and landing page inputs at runtime.
- **bcryptjs** hashes organization passwords; Node's crypto module creates opaque sessions and token hashes.
- **Tailwind CSS 4**, **Base UI**, **Lucide React**, and small local UI components provide styling, controls, and icons.
- **@neon/config** provides the `neon.ts` configuration helper. The app's Prisma connection uses `DATABASE_URL` through the PostgreSQL adapter.
- **@neon/env** and **Vercel Analytics** are installed but are not imported by the current app code.

## Feature status

### Implemented and tested

- Organization signup and login with bcrypt password hashes, database-backed sessions, logout, and protected dashboard routes.
- Event CRUD scoped to the signed-in organization. Event slugs are generated with collision retries; new events default to draft.
- Landing page sections (About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact), stable section ordering, theme persistence, and live editor preview.
- Public `/events/[slug]` rendering for published events only. Draft or unavailable events return 404. Public queries select only page fields, not organization/session data.
- Landing page API ownership checks, input validation, and integration checks recorded during implementation. The Neon integration checks used a temporary branch, not the production branch.
- Prisma schema validation, Prisma client generation, and TypeScript compilation were run during feature implementation.

### Implemented but not fully verified

- Responsive layouts have responsive classes and markup checks, but a live narrow-screen browser inspection could not be completed because the browser automation timed out.
- Production build has not been verified for this submission-preparation pass yet.
- The current project has no checked-in automated test suite or test credentials. Authentication and event CRUD flows therefore need a fresh end-to-end verification before submission.

### Not implemented / skipped

- Visitor registration, registration forms and answers, confirmation pages, participant management, and CSV export.
- Ticket category management, ticket sales, payment processing, and inventory decrement at registration.
- Registration API and public registration workflow.
- A public JSON event API (the public event detail is a server-rendered page).

### Known limitations and assumptions

- Landing page section and theme documents are versioned JSON stored in `EventSection.content`; see [docs/landing-page-content.md](docs/landing-page-content.md).
- Theme settings are stored in a reserved `EventSection` row to avoid changing the existing schema.
- The Register button is informational and does not create a registration.
- No test account is documented because no account credentials have been created and verified for this repository.
- The example database URL is a local placeholder. Use a disposable development database when applying migrations locally.

## Prerequisites

- Node.js compatible with the installed Next.js 16 release (Node.js 20.9 or later).
- pnpm 10.33.0 (declared in `package.json`).
- A PostgreSQL database. Neon is the configured hosted PostgreSQL provider; a local PostgreSQL instance also works.

## Local setup

Clone the existing repository, then from its root:

```powershell
git clone <repository-url>
cd event-flow-frontend-foundation
pnpm install --frozen-lockfile
```

Create ignored local environment files from the placeholder:

```powershell
Copy-Item .env.example .env
Copy-Item .env.example .env.local
```

Set `DATABASE_URL` in both files to a development database URL. `.env` is read by Prisma's `dotenv/config`; Next.js reads `.env.local`. Never use production credentials for local development or commit either file.

Generate the Prisma client and apply the checked-in migrations to the configured development database:

```powershell
pnpm run db:generate
pnpm run db:deploy
```

`db:deploy` applies existing migrations and is suitable for a fresh local database or an environment whose migration history matches this repository. `pnpm run db:migrate` runs Prisma's development migration workflow; use it only against a disposable development database when intentionally changing the schema. Do not use it against production.

Start the development server:

```powershell
pnpm run dev
```

Open `http://localhost:3000`, create an organization account at `/signup`, then sign in at `/login`.

Create a production build and serve it locally with:

```powershell
pnpm run build
pnpm run start
```

## Scripts

| Script | Purpose |
| --- | --- |
| `pnpm run dev` | Start Next.js development server |
| `pnpm run build` | Create production build |
| `pnpm run start` | Serve production build |
| `pnpm run db:generate` | Generate Prisma client |
| `pnpm run db:migrate` | Prisma development migration workflow |
| `pnpm run db:deploy` | Apply existing migrations |
| `pnpm run db:status` | Check migration status |
| `pnpm run db:studio` | Open Prisma Studio |

There is no configured lint or automated test script in the current `package.json`.

## Environment variables

| Name | Required | Purpose | Example |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma and the Neon PostgreSQL adapter. | `postgresql://USER:PASSWORD@localhost:5432/eventflow?schema=public` |

Next.js provides `NODE_ENV` automatically; the app uses it to select production cookie settings. There are no other application environment variables in the current source.

## Database

The schema includes organizations, organization sessions, events, event sections, configurable registration fields, ticket categories, registrations, and registration answers. The last four registration-related models are database foundations only; their product workflows are not implemented. See [docs/database-schema.md](docs/database-schema.md) for model details, constraints, and a Mermaid ER diagram.

## Authentication and authorization

Passwords are hashed with bcryptjs (12 rounds). Login creates a random opaque token; only its SHA-256 hash is stored in `OrganizationSession`. The browser receives the token in an HttpOnly, SameSite=Lax cookie, marked Secure in production. Logout removes the server-side session. Dashboard routes require a valid session. Event and landing page operations derive the organization ID from that session and scope database queries to it; request bodies cannot set ownership.

## Demo and submission

- See [docs/demo-script.md](docs/demo-script.md) for an honest walkthrough of working and unavailable assignment steps.
- See [docs/submission-checklist.md](docs/submission-checklist.md) for evidence-based submission readiness.

## Screenshots

No screenshots are included. Capture them from the real app after setting up a test database and account; do not use mockups as evidence of running functionality.
