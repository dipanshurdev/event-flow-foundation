# Submission checklist

Statuses reflect repository evidence as inspected for this preparation pass. A status of Pending means the action needs to be done and verified before submission.

| Item | Status | Evidence / next action |
| --- | --- | --- |
| GitHub repository ready | Pending | Local Git will be initialized and committed; no remote is configured. Create or select a GitHub repository and add/push only after review. |
| README complete | Complete | `README.md` documents the current app and setup. |
| `.env.example` present | Complete | Contains only a local PostgreSQL placeholder. |
| Database schema documented | Complete | `docs/database-schema.md` follows the Prisma schema and migrations. |
| Test credentials verified | Pending | No test account credentials are available. Create a disposable account locally and verify signup/login. |
| No secrets committed | Complete | `.env.local` and `.neon` are ignored; neither is tracked. A staged-source credential-pattern scan found no matches outside the documented placeholder URL. |
| TypeScript compilation passed | Complete | `& 'C:\Program Files\nodejs\node.exe' .\node_modules\typescript\bin\tsc --noEmit` passed. |
| Production build passed | Complete | `& 'C:\Program Files\nodejs\node.exe' .\node_modules\next\dist\bin\next build` passed with a placeholder local URL and no database connection. |
| Automated tests passed, where available | Pending | No test suite or test script is configured in this project. |
| pnpm lockfile synchronization verified | Pending | No dependencies changed; the frozen check was blocked by Corepack's pnpm signature verification error. |
| Deployment URL verified, if available | Pending | No deployment URL was provided or verified. |
| Demo video recorded and uploaded | Pending | Record and upload manually if required; no video has been created. |
| Submission form completed | Pending | Complete manually after confirming assignment requirements and repository link. |

## Current feature gaps relevant to the assignment

Dynamic registration forms, ticket category management, visitor registration, confirmation pages, participant management, and CSV export are not implemented. See [demo-script.md](demo-script.md) for a truthful demo path.
