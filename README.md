<p align="center">
  <img src="frontend/src/app/icon.svg" alt="" width="88" height="88">
</p>

<h1 align="center">Hell Let Logged</h1>

<p align="center">
  Records and analyses a player's Hell Let Loose matches, read from screenshots of the end-of-match screen.
</p>

Hell Let Logged replaces a large Excel workbook in which every match took 68 values typed by hand. It runs entirely on free plans, and is private: only invited players can sign in. An unofficial app, not affiliated with the makers of Hell Let Loose.

## Status

In development, and not online yet. Working today: sign-in with local test users, recording matches from screenshots or by hand, correcting and deleting them, the import of the history from Excel and the export to it, the lists of maps, types, parties and roles, the match list with search and filters, the comparison of a match with similar ones, the statistics on every match (overview, trends, breakdown by role, map, party, type or server, what to improve, records and opponents), the hours played and the level of each role, the matches and statistics of the members who share them, profile and allowlist. Next is putting it online. The steps are in the [plan](docs/plan.md).

## Engineering highlights

- **Screenshots never leave the browser.** Tesseract.js reads them there, with no upload and no AI service. Each value is cropped and read from several differently prepared images: the most frequent reading wins, and one that disagrees with the others or with the game's own formulas is flagged for the player to check. ([Reading screenshots](docs/design.md#reading-screenshots))
- **The server acts as the user, never as an admin.** Every query carries the user's own token, so Postgres Row Level Security decides what each request can reach. The Supabase service key is not used anywhere. ([Accounts and permissions](docs/design.md#accounts-and-permissions))
- **The import can be repeated safely.** A preview shows what is new, what differs and what was corrected; the import is one transaction, and never overwrites a match. ([Import and export](docs/design.md#import-and-export))
- **The fields of a match and the rules they must respect are defined once**, in a package shared by the interface, the API, the import and the export. ([Data of a match](docs/design.md#data-of-a-match))
- **Two parts, one deployment.** Express knows nothing of Next.js and runs without it; a single file hands it the requests under `/api`. ([Architecture](docs/design.md#architecture))
- **Tested at every level:** the reader and the API with Vitest, the access rules with pgTAP, and the production build in a browser with Playwright.

## Tech stack

Next.js 16 and React 19 (TypeScript strict) · Tailwind CSS 4 and Radix UI · Express 5 · Supabase (Postgres 17, Auth) · Zod · ExcelJS · Tesseract.js · Vitest, Playwright, pgTAP · pnpm workspace

## Quick start

Requires Node.js 24, pnpm 12 and Docker (running).

```bash
make setup   # dependencies, local Supabase, .env, Git hook
make local   # site and API with hot reload
```

Open http://localhost:3300 and sign in as `player@hellletlogged.local` or `admin@hellletlogged.local`, password `hellletlogged`. `make check` runs types, lint and unit tests; `make stop` stops Supabase and keeps the data; `make help` lists every command.

The Git hook refuses a commit whose email is not the maintainer's GitHub noreply address, set in each clone with `git config user.email`. A branch reaches `main` with `make merge`, once CI passes.

## Documentation

| Document | Contents |
|---|---|
| [Design](docs/design.md) | What the app does, menu and style, data rules, permissions, architecture, limits of the free plans |
| [CI and security](docs/ci-and-security.md) | What runs on every push, the repository's settings, how a branch reaches `main` |
| [Plan](docs/plan.md) | The phases of the work, each with the check that ends it |
