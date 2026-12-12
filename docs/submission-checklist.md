# Submission checklist

Statuses reflect repository evidence as inspected for this preparation pass. A status of Pending means the action needs to be done and verified before submission.

| Item | Status | Evidence / next action |
| --- | --- | --- |
| GitHub repository ready | Complete | `master` is pushed to `origin/master` at `dipanshurdev/event-flow-foundation`. |
| README complete | Complete | `README.md` documents the current app and setup. |
| `.env.example` present | Complete | Contains only a local PostgreSQL placeholder. |
| Database schema documented | Complete | `docs/database-schema.md` follows the Prisma schema and migrations. |
| Test credentials verified | Pending | No test account credentials are available. Create a disposable account locally and verify signup/login. |
| No secrets committed | Complete | `.env.local` and `.neon` are ignored; neither is tracked. A staged-source credential-pattern scan found no matches outside the documented placeholder URL. |
| TypeScript compilation passed | Complete | `& 'C:\Program Files\nodejs\node.exe' .\node_modules\typescript\bin\tsc --noEmit` passed after registration form changes. |
| Production build passed | Complete | `& 'C:\Program Files\nodejs\node.exe' .\node_modules\next\dist\bin\next build` passed with the disposable local database URL. |
| Automated tests passed, where available | Pending | No checked-in test suite is configured. One-off registration-field and ticket-capacity integration runs passed against disposable local PostgreSQL databases. |
| pnpm lockfile synchronization verified | Pending | No dependencies changed; the frozen check was blocked by Corepack's pnpm signature verification error. |
| Deployment URL verified, if available | Pending | No deployment URL was provided or verified. |
| Demo video recorded and uploaded | Pending | Record and upload manually if required; no video has been created. |
| Submission form completed | Pending | Complete manually after confirming assignment requirements and repository link. |

## Current feature gaps relevant to the assignment

Visitor registration submission and answer storage, ticket purchasing, confirmation pages and emails, participant management, and CSV export are not implemented. See [demo-script.md](demo-script.md) for a truthful demo path.
