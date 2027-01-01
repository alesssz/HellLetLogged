# CI and repository security

What GitHub checks on every push, the settings that protect the repository, and how a branch reaches `main`. The app's own permissions are in the [design](design.md#accounts-and-permissions).

## What runs, and when

| What | Runs | Does |
|---|---|---|
| [`ci.yml`](../.github/workflows/ci.yml), *Types, lint and unit tests* | every push, to any branch | `pnpm check`, and the tests of the merge script and of the commit hook |
| [`ci.yml`](../.github/workflows/ci.yml), *Database and browser tests* | every push, to any branch | On a fresh local Supabase: its own checks (`pnpm db:lint`), the generated types against the migrations, the permission tests, the API tests, and the production build in a browser |
| [`ci.yml`](../.github/workflows/ci.yml), *Already tested before the merge* | every push to `main` | Skips the two jobs above when the merge carries the same files its branch was tested with. They run again when `main` had moved on meanwhile |
| [`audit.yml`](../.github/workflows/audit.yml) | Mondays, and when the dependencies change | `pnpm audit`: any advisory fails the run. The job summary lists the outdated packages |
| [`dependabot.yml`](../.github/dependabot.yml) | Mondays | One pull request updating the pinned GitHub Actions. npm packages are updated by hand |
| CodeQL, default setup (no file) | on `main`, and weekly | Static analysis; findings open alerts under **Security** |

The browser tests run four files at a time. A file that saves matches has a test user of its own, so that none finds the data of another.

The screenshots in `private/` are not in the repository, so the reader's accuracy on them (`pnpm ocr:measure`) is measured only by hand.

An advisory is fixed by updating the package that brings it in or, when that package still asks for the old version, by forcing a newer one in `pnpm-workspace.yaml` (`overrides`), with the reason beside it.

## Rules for workflows

- **Only actions made by GitHub**, pinned to a commit hash with the release in a comment: a tag can be moved, a commit cannot. pnpm is installed with npm for this reason.
- **Read-only token:** `permissions: contents: read`, and checkouts that do not keep the credentials.
- **No secrets.** The local Supabase needs none.
- A time limit on every job.

## Repository settings

`pnpm github:check` compares them with the ones below, and lists open alerts and the last runs on `main`. It only reads, through [GitHub CLI](https://cli.github.com) signed in as the owner.

| Where | Setting |
|---|---|
| General | Wiki, projects and discussions off. Merge commits and auto-merge allowed; merged branches deleted |
| Actions | Only actions made by GitHub. Read-only token, which cannot approve pull requests. Approval required for the workflows of every external contributor |
| Advanced Security | Private vulnerability reporting, Dependabot alerts and security updates, secret scanning with push protection, CodeQL default setup |
| Rules, ruleset `main` | On the default branch, with no one allowed to bypass it: no deletion, no force push, changes only through a pull request, and both CI jobs passed |

## Merging

`pnpm merge:main`, or `make merge`, from the pushed branch:

1. It stops if the branch is not ready: uncommitted or unpushed work, nothing new, a conflict with `main`, or a commit identity the hook refuses.
2. It runs `pnpm check`, shows the commits and asks for confirmation.
3. It opens the pull request, or reuses the open one, and turns on auto-merge: GitHub merges once CI passes, even with the terminal closed. If a check fails, nothing is merged.
4. It updates `main` and deletes the branch, on GitHub and locally.

## Local safeguards

- The hook in `.githooks/` refuses a commit whose author or committer is not the GitHub noreply address, so that no real email reaches the public history. `make setup` turns it on.
- `.gitignore` keeps out `.env` files, workbooks and screenshots.
- pnpm runs only the install scripts allowed in `pnpm-workspace.yaml`, and installs no release younger than a day.

If a secret is committed by mistake, it is revoked first and then removed from the code: it is public from the moment it is pushed.
