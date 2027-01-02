# Plan

The phases that lead to the first version described in the [design](design.md).

## Rules

- Each phase starts only once approved, and ends with a concrete check. If the check fails, work stops there.
- Tests are written before the code for calculations, checks, import and permissions.
- The original workbook is never modified: work happens on a copy.
- Workbooks and screenshots hold other players' nicknames, and stay out of the repository.

## Overview

| Phase | Outcome | Needs |
|---|---|---|
| 1. OCR trial | We know whether reading screenshots holds up | Screenshots |
| 2. Foundations | The app starts locally, with sign-in and database | Phase 1 |
| 3. Import | The match history is in the app | Phase 2 |
| 4. Recording and export | A match is recorded quickly and returns to the workbook | Phases 1 and 3 |
| 5. Analyses | Every analysis of the workbook is in the app | Phase 3 |
| 6. Deployment | The player uses the app online | Phases 4 and 5 |

---

## Phase 1. OCR trial

**1.1 Match fields**
- A pnpm workspace with only what the trial needs: `shared/`, and the reader's module in `frontend/`. Next.js, Express and Supabase wait for phase 2.
- In `shared/`: the 74 fields with name, type, source (screen, header, app, manual, calculated) and whether they are required.
- Lists of maps, roles, parties and types, from the workbook's `Tabs` sheet. The administrator edits them in the app.
- *Check:* names and order match the workbook's headers.

**1.2 Trial screenshots**
- Screenshots of the Personal Stats screen, at different resolutions if possible, kept in `private/`.
- For each, a file with the correct values, checked by hand.
- *Check:* every image has all its expected values.

**1.3 Reader**
- In `frontend/`, a module independent of the interface: it takes an image and returns the fields, each with a confidence.
- It recognises whether the image is a Personal Stats screen at all.
- It converts the screen's formats: `3,545`, `242M`, `9.45%`, `19:11`, `Name (9)`.
- *Check:* tests for each format, durations over an hour included.

**1.4 Measurement**
- A command compares the values read with the expected ones, and reports the share that is correct and the errors by field.
- Errors **not flagged** as doubtful are counted separately: they are the dangerous ones, as they can go unnoticed.

**To move on:** results are encouraging on the available screenshots. The 98% target is measured in phase 6, on the player's own.

---

## Phase 2. Foundations

**2.1 Project structure**
- The workspace of phase 1 gains Next.js in `frontend/`, `backend/` and `supabase/`. A single command starts everything, on ports of its own.
- *Check:* the app runs beside other local projects.

**2.2 Database**
- Profiles: name, administrator, sharing on or off.
- Allowlist of emails.
- Matches: every field that is not calculated, with the K/D as the game shows it, and the note. The match number is unique per user.
- Data beside the matches: role levels with their dates, starting date and hours played, clan tags.
- Access rules: users read and change their own data, and read that of users who share theirs.
- *Check:* tests with two users, on every table. Neither sees the other's private data, nor can ever change it.

**2.3 Backend**
- Express with the layers of the design, error handling and a health endpoint.
- Every request checks the session and the allowlist.
- *Check:* it starts without Next.js, and refuses requests that are signed out or not on the allowlist.

**2.4 Basic interface and sign-in**
- Sign-in page, menu, profile page with the sharing choice.
- An administrator's page for the allowlist.
- Local development uses test users; Google is connected in phase 6.
- *Check:* an allowed user gets in, another sees a clear message.

**2.5 Connecting Next.js and Express**
- The single file that hands Express the requests under `/api`.
- *Check:* the production build, run locally, serves site and API on the same address.

**To move on:** sign-in, permissions and the single start command work.

---

## Phase 3. Importing the history

**3.1 Reading the workbook**
- Reads the `Database` table and the cell comments.
- Reads the data beside the matches from `Roles Ach`, `Activity Overview` and `Victim-Nemesis Analysis`.
- Recalculates the calculated fields itself, without relying on the formulas' stored values.
- *Check:* the number of matches, notes, role levels and clan tags read from a copy equals the workbook's.

**3.2 Irregular cases**
- Applies the design's rules for missing fields, K/D, suspicious dates and values to normalise.
- *Check:* a test for each row of the "Irregular history" table, on invented data.

**3.3 Preview and confirmation**
- Shows how many matches are new, already present, different or problematic, and the same for the data beside them. Saves only after confirmation.
- Saves everything or nothing: an error halfway leaves no partial data.
- *Check:* importing the same file again adds no matches. A changed match is reported and not overwritten.

**3.4 Match list**
- A table with search, filters and sorting.
- *Check:* it stays smooth with the whole history.

**To move on:** matches, wins, kills, deaths and vehicles destroyed equal the workbook's, in total, by map and by role.

---

## Phase 4. Recording and export

**4.1 Match form**
- Every field, grouped as on the game's screen, usable from the keyboard alone.
- Map, role and party are quick to choose. Date, level and number are suggested.
- *Check:* a match is recorded entirely by hand.

**4.2 Checks**
- The design's errors and warnings, the same in the form and in the backend.
- *Check:* a test for each rule. Run on the history, the rules report the known irregularities without blocking valid matches.

**4.3 Screenshots in the form**
- Several images dropped at once, recognition of the screen, and a queue of matches to confirm.
- Personal Stats, scoreboard and experience of the same match brought together.
- The screenshot beside the fields, with doubtful values highlighted.
- A review of the whole match before saving it.
- The result with the player's own score first, and a warning for possible duplicates.
- If the OCR fails, the manual form remains, with the image beside it.
- *Check:* a session of 5 screenshots is recorded from start to finish, and no image leaves the browser.

**4.4 Editing and deleting**
- A match has its own page, where it can be corrected. Deleting it asks for confirmation.
- What follows from other values is calculated, never typed.
- *Check:* both work on the user's own matches, and are refused on anyone else's.

**4.5 Export**
- An Excel file with the 74 columns in the same order, for every match or only the new ones.
- *Check:* the rows paste into a copy of the workbook, and its formulas and charts update.

**To move on:** a match is recorded from screenshots or by hand, and exported to the workbook, which the player can keep using beside the app.

---

## Phase 5. Analyses

The figures of each point are checked against the workbook's sheets: a difference is accepted only when the design's rules of calculation or the corrections made at import explain it.

**5.1 Calculations**
- The design's rules, in one place, used by every section.
- *Check:* tests for each rule, missing fields and matches without deaths or shots included. On the history, the figures of each month equal those of `Game Trend`.

**5.2 Match page**
- Every value, compared with the average of the other matches with the same map, type, role and party, stating how many they are. When they are few, less has to be in common.
- *Check:* against `Match Analysis`, over the same period, and `Summary` for one match.

**5.3 Overview, roles and maps**
- Totals, averages and wins, by month, party, role and map, with the filters of the design.
- *Check:* against `Activity Overview`, `Map Overview`, `Summary` and the counts in `Stat & Records`.

**5.4 Trends**
- The workbook's charts, by month or match by match, with the same filters and a trend line.
- The import leaves empty the lives the workbook has as zero.
- The share of the score from attack and from defence, and the player's share of the squad's.
- Each role's latest matches beside those before.
- *Check:* monthly totals equal those of `Game Trend`; a role's months are compared with `Skill trend`.

**5.5 Records and kill distance**
- Best values ever, each linked to its match and with the one it beat, and a notice when one is beaten.
- The K/D record uses the calculated value, not the original. Accuracy and efficiency need at least 50 shots.
- Longest kills and headshots by role, party and map, and their spread over distance.
- *Check:* against `Stat & Records` and `Rankings of Kill Distance`.

**5.6 To improve**
- Pairs of map and role whose K/D is clearly below the usual one of the role, with that of the latest 10 matches.
- Pairs with a K/D of 1 or less, and the matches each covers.
- *Check:* the pairs with a K/D of 1 or less equal those of `Improvement Plan`.

**5.7 Opponents**
- Rankings of nemeses and victims by nickname, with matches and kills.
- The same by clan, with the nicknames each tag matched. The user adds and removes tags.
- *Check:* against `Victim-Nemesis Pivot` and `Victim-Nemesis Analysis`, whose clans also count nicknames with the tag inside a word.

**5.8 Servers and progress**
- The share of the matches played on each server, in the breakdown by server, as of every other group there.
- In the overview, role levels with the date and the days it took; the user updates them, with the hours played.
- Hours a day, up to the day the hours were updated, which is stored with them: counted up to today, they would fall on their own.
- The day, the hours and the levels come with the import. The day is that of the workbook's last match.
- *Check:* against `Presence on Servers` and `Roles Ach`, whose `Total Achievement` divides the levels of 17 roles by those of 14.

**5.9 Shared matches**
- Users who share appear to the other members, who browse their list and analyses read-only.
- *Check:* turning sharing off hides everything at once.

**To move on:** every sheet of the workbook has its place in the app.

---

## Phase 6. Deployment

**6.1 Online services**
- A new free Supabase organization and project.
- A new Vercel project.
- Sign-in with Google. Email and password, on by default in a new Supabase project, is turned off.

**6.2 Going online**
- Keys go in Vercel's settings, never in the project's files.
- The administrator is set in the database: their email on the allowlist, and the role once they have signed in.
- The daily request that keeps Supabase active.
- The API limits how many requests it accepts from each user and address, before it is reachable from outside. The counter is shared: one in memory would be separate for each of Vercel's instances. The CodeQL alerts dismissed for this (`js/missing-rate-limiting`) are reopened, and closed by the fix.
- An imported file is refused when its content is too large once expanded, before it fills the memory.
- The site sends security headers: no other site can show it inside a page of its own, and the browser loads only what the app needs.
- An unknown address and an unexpected error have a page in the app's style, with a way back.
- A page says what the app stores, the nicknames of other players included, and how to have one's own data deleted. The administrator deletes it on request.
- The README, the security policy and the instructions in `CLAUDE.md` say the app is online.
- *Check:* sign-in works with Google and with nothing else, a full workbook imports within Vercel's limits, too many requests and files that expand too much are refused, deleting a user leaves none of their data, the headers are there without blocking sign-in or the screenshot reader, and the permission tests pass online.

**6.3 Automatic deployment**
- Every merge into `main` updates what is online, in this order: the checks pass, the new migrations reach the online database, the new version of the site goes live. When a step fails, the ones after it do not run.
- The old version still runs while the database changes, so a migration must suit both: what is no longer needed is removed by a later one.
- The address of the online database is a secret of the repository on GitHub, which only `main` can read. The test users never reach it.
- *Check:* a merge with a migration puts both online by itself, and one whose migration fails leaves the site as it was.

**6.4 Backups**
- The free plan is not to be relied on for backups: the app reminds users to export their data now and then.

**6.5 The player's trial**
- The matches that only the local app has are first exported to the workbook.
- They import their workbook and record the matches of a few sessions.
- The 98% target is measured on about 10 of their screenshots.
- Errors and annoyances are collected, and corrected.

**Done when:** the 98% target is met on the player's screenshots, they use the app unaided, and can decide whether to retire the workbook.

---

## Risks

| Risk | Response |
|---|---|
| The free OCR makes too many mistakes | Phase 1 finds out. Manual entry remains |
| A game update changes the screen | Field positions are defined in one place, and the app says when it does not recognise the screen |
| The workbook outgrows Vercel's limit | The app warns. After the first import, only new matches are needed |
| The free plans change | Data can always be exported, and Postgres can move elsewhere |
