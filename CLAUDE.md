# CLAUDE.md

Guidance for Claude Code in this repository. Start from [README.md](README.md); the documents in [`docs/`](docs/) are the reference and win over this file.

## The project

Hell Let Logged records and analyses a player's Hell Let Loose matches, replacing a large Excel workbook: screenshots of the end-of-match screen are read in the browser, confirmed by the player and saved. Next.js for the interface (`frontend/`), an Express API (`backend/`), code common to both (`shared/`), all in TypeScript; Supabase for Postgres and sign-in; deployed on Vercel as one project.

**Built so far:** the match fields and checks (`shared/`), the screenshot reader (`frontend/src/reader/`), the foundations (database with its permissions, API, sign-in, profile and allowlist pages), the lists of maps, types, parties and roles that the administrator edits, the import from the workbook, the match list, recording, editing and deleting matches, the export, the comparison of a match with similar ones, and the statistics: overview, trends, breakdown, records, opponents, and the player's hours and levels. It is not online, and lacks the pages of the matches shared by other members. The work is split into phases.

| Need | Read |
|---|---|
| What the app does, menu and style, architecture, data rules, limits of the free plans | [Design](docs/design.md) |
| Phases, tasks, and what must be true before moving on | [Plan](docs/plan.md) |
| CI, settings of the GitHub repository, how a branch reaches `main` | [CI and security](docs/ci-and-security.md) |

## Commands

From the repository root. `make help` lists the same commands as `make` targets, with a few more, such as `make setup` for the first run. A new command is a pnpm script first; its target only calls it.

| Command | Does |
|---|---|
| `pnpm dev` | Starts the local Supabase (Docker must be running), writes `.env` the first time, and serves the app on port 3300 |
| `pnpm dev:api` | The backend on its own, on port 3301 |
| `pnpm check` | Type check, lint and the tests that need no database |
| `pnpm test:db` | Permission tests, inside the local database |
| `pnpm test:api` | The API against the local Supabase. Not together with `test:e2e`: both empty the same test user |
| `pnpm test:e2e` | Builds the app and tests it in a browser, on port 3302 |
| `pnpm db:empty` | Deletes the matches and the data beside them, of every user, from the local database. Users, allowlist and lists stay |
| `pnpm db:reset` | Recreates the local database from migrations and test users. It erases its data |
| `pnpm db:types` | Regenerates the backend's database types, after a migration |
| `pnpm db:lint` | Supabase's own checks on the local database: SQL functions, security, performance |
| `pnpm db:stop` | Stops the local Supabase |
| `pnpm lint:fix` | Fixes the style |
| `pnpm test:scripts` | Tests the merge script and the commit hook, on throwaway repositories |
| `pnpm merge:main` | Merges the pushed branch into `main` through a pull request, once CI passes. Only the maintainer runs it |
| `pnpm github:check` | Compares the repository's settings on GitHub with the expected ones |
| `pnpm ocr:measure` | Measures the reader on the screenshots in `private/`, each with its expected values in a JSON file of the same name. Heights such as `1440 1080` try them at lower resolutions |

## Constraints

- **Zero cost:** free plans and free libraries only. A dependency or service that needs payment, or a paid key, is not an option.
- **No AI in the app:** screenshots are read with Tesseract.js, in the browser.
- **Screenshots never leave the browser:** they are not uploaded or stored.
- **Missing is not zero:** older matches lack many fields. They stay empty and are left out of averages.
- **Manual entry always works:** no feature may depend on the screenshot reader succeeding.

## Conventions

- **English** everywhere in the repository: code, comments, docs, UI text, commit messages. The name is written "Hell Let Logged"; the folder is `HellLetLogged`, and `hell-let-logged` is for identifiers.
- **pnpm only**, from the repository root, as one workspace.
- **Style:** TypeScript strict; ESLint with stylistic rules, no Prettier: 2 spaces, no semicolons, single quotes.
- **The frontend never queries the database.** It uses Supabase only to sign in, and the API for everything else. Express code stays in `backend/`; `frontend/` holds only the file that hands it the requests under `/api`.
- **Layered backend:** a route only authenticates, validates and calls a service; rules live in services, tested without HTTP; queries in repositories.
- **The server acts as the user:** never use the Supabase service key. Row Level Security decides what each request can reach.
- **The fields of a match are defined once**, in `shared/`, for the form, the API, the import and the export. `shared/` is pure code: no browser or Node APIs.
- **A new table or column:** migration with RLS policies and explicit grants, database tests, repository, service, route. Applied migrations are never edited.
- **A new endpoint** comes with its tests, the forbidden cases included: signed out, not on the allowlist, another player's private matches.
- **Minimal code:** what the task needs, in its simplest form. Nothing repeated, nothing unused, no option or abstraction for later.
- **Comments are few and short, and explain why** (a constraint, a trade-off, a quirk of the game's screen, an invariant), never what the code already says, how a framework works, a line's history, or a pointer to the docs.
- **Docs follow the code:** a change updates the README and the section of `docs/` it touches in the same commit, describing the current state.
- **A branch per task** from `main` (`feat/…`, `fix/…`, `docs/…`, `chore/…`); commit messages follow Conventional Commits.

## Private data

The workbook and the screenshots hold other players' nicknames.

- Neither is ever committed, whole or in part, nor are real nicknames copied into tests, fixtures, docs or commit messages: test data is invented.
- The player's workbook is read from a copy, never modified.
- `.env` files hold secrets: never read or print them. A new variable goes in `.env.example`.

## Working on a task

- **Tests come first** for calculations, checks, import and permissions.
- **Each phase ends with its check** in the [plan](docs/plan.md). If it fails, stop and report: do not move on or lower the bar.
- **Before handing over**, check the comments and docs the task touched against the conventions above, and run the project's checks.
