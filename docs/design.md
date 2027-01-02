# Design

What Hell Let Logged does, how it is built, and why.

The name refers to Hell Let Loose. The app is unofficial and says so wherever it is public.

## Goal

Record a Hell Let Loose match much faster than in the Excel workbook the app replaces, without losing the history or the analyses.

In the workbook each match takes 68 values entered by hand. The app reads most of them from a screenshot, and leaves the player a few fields and the confirmation.

### Constraints

- **Zero cost:** free plans and free libraries only.
- **No AI:** screenshots are read with a free OCR library.
- **One project:** one command to start it, one deployment, one address.
- **Several users:** data is separated by user from the start.

### Out of the first version

AI, a phone app, the other players of the scoreboard.

## Data of a match

A match has 74 fields, the columns of the workbook's `Database` table:

| Fields | Source | Which |
|---|---|---|
| 54 | Personal Stats screen | From `Infantry Kills` to `Deploys at Half-Track`, in the order of the screen |
| 5 | The screen's header, in part | `Server`, `Result`, `Map`, `Type`, `Party` |
| 5 | Scoreboard | `Kill Score`, `Attack Score`, `Defence Score`, `Support Score`, `Squad Score` |
| 2 | Experience screen | `Level`, `Role` |
| 2 | Suggested by the app | `Match`, `Date` |
| 6 | Calculated | `Category`, `Total Score`, `Won`, `Lost`, `Efficiency`, `Mach Time` |

Calculated fields are not stored: they always follow from the others.

The header does not show the time of day of the map or who attacks in Offensive. Of the party it shows only the side.

### Lists

Map, type, party and role come from lists kept in the database, the same for every player. Besides its name, each entry has what the app needs to know about it:

| List | Kind of entry | Used for |
|---|---|---|
| Maps, one for each time of day | Landscape | The picture of the map |
| Types | Mode: Warfare, Offensive or Skirmish | Recognising the type in a screenshot |
| Parties | Side: Allies or Axis | Recognising the party in a screenshot |
| Roles | Category | Filters, and the `Category` column |

Every player sees them in the app, and the administrator edits them:

- **A new entry** can be used at once: in the form, by the import, and by the screenshot reader.
- **A new name** also reaches the matches already recorded, of every player. In the workbook it has to be changed by hand.
- **An entry in use cannot be deleted**, only hidden: it is no longer offered, and the matches keep it.
- **Nothing enters the lists on its own:** a name that is not there may be a typo, so the import and the form report it.

### Data beside the matches

The workbook also holds a few values typed by hand that no match contains. Each user keeps their own, and edits them in the app:

| Data | Used by |
|---|---|
| Level of each role, from 1 to 10, and the date it was reached | Progress |
| Date the player started the game, hours played, and the day they were counted | Progress |
| Clan tags to follow | Opponents |

## Adding matches

One page, opened by the button beside the menu, takes every way in: screenshots, the Excel workbook, or the form filled in by hand. Files can be dropped anywhere on it, and the app tells them apart: images are read as screenshots, a workbook opens its [preview](#import-and-export). Matches being entered wait for an import to end, and then take the numbers after it.

## Recording a match

The player is on a PC, takes three screenshots after each match, of Personal Stats, scoreboard and experience, and records them all at the end of the session.

1. They drop the session's screenshots into the app, all together or a few at a time, in any order.
2. The app reads them in the browser. The images are never uploaded or stored.
3. For each match, its screenshots appear beside the filled-in fields, with doubtful values highlighted.
4. They choose the time of day and, in Offensive, the attacking side, and complete what could not be read.
5. They review the whole match at a glance, save it, and move on to the next one.

Beside the form, the screenshot that shows the field being filled in opens by itself, enlarged there. The form asks first for the doubtful values, then for what the screens do not show; the values read clearly are at the end, closed.

**The review** comes before saving a new match, entered by hand too. It shows every value in the order of the game's screen, and points out the doubtful ones not looked at yet and those the checks warn about. Pointing at a value opens the screenshot there; clicking it goes back to its field.

**A match is a Personal Stats screenshot.** The scoreboard and the experience go with the one on the same map, with the same score, the nearest in time. Until they are added the form says which one is missing, and their fields can be entered by hand. Any other image stays beside every match of the session, the nearest in time first, to copy from. If no Personal Stats are recognised, the same form is filled in by hand beside the images. It also works without a screenshot.

Only the matches saved outlast the session: the others are lost when the page is left, so the app asks first, as it does for the changes to a match being edited. The browser's back button and Sign out do not ask.

### The page of a match

A match opens on its own page: the landscape of its map as a cover, five large figures, what stood out, then every value in the sections of the game's screen. The matches before and after it are one click away.

**Each value is compared** with the player's average in the other matches on the same map, with the same type, role and party:

- The page says how many they are, and the player chooses what they must have in common.
- When fewer than 10 share everything, the app leaves out the party, then the type, then the map, until there are enough.
- A value is **unusual** when it is above, or below, both the average and at least 85% of those matches. With fewer than 5 nothing is.
- What stood out is the three most unusual values on each side, better and worse, among the important ones. What is neither good nor bad, such as the shots fired, has an arrow without colour.
- The sections are closed at first, each saying what is unusual in it.
- The match is readable before the others are loaded, and when they cannot be.

**Edit** turns the values into fields where they are, and so does clicking one, which starts from it. Cover and figures follow what is typed, the fields changed are outlined, and nothing is saved until the player says so. Deleting is there too, and asks first.

### Suggested values

- **Date:** from the screenshot's file, editable.
- **Level:** from the experience, or the last one recorded.
- **Role:** the first on the experience screen, which is the one played the most. The others come next in the menu.
- **Server:** servers change what follows their name, so one already played on keeps the name it has in the app.
- **Match number:** the next one, counted per user.
- **Result:** as on the screen, which always has the player's side and its score on the left.
- **Party:** the one of the side on the left, when that side has only one. Otherwise the one most played with on the same map, as each front has its own.

### Calculated values

What follows from other values is never typed. It is shown among the fields without a box, and changes with them:

- **accuracy**, shots hit / shots fired;
- **the game's K/D**, (infantry kills + kills in vehicle) / deaths, where no deaths count as one;
- **total score** and **match time**.

The first two are on the screen as well. There they are a check: when they differ from the calculated ones, a value next to them was misread, and the form and the review say what the screen shows. They are stored, unlike the other calculated fields, because in the workbook they can differ or be the only ones left: a match imported from it keeps its own until the values they come from change.

### Checks

**Errors** block saving:

- negative or non-numeric values;
- a party, role, map or type outside its list;
- a malformed result.

**Warnings** only ask for confirmation:

- more shots hit than fired, or more headshots than kills;
- accuracy different from shots hit / shots fired;
- K/D different from the game's formula: (infantry kills + kills in vehicle) / deaths, where no deaths count as one;
- inconsistent lives: shortest ≤ average ≤ longest;
- a possible duplicate: a recorded match with the same day, place, result, kills and deaths.

Form and backend run the same rules. The form shows the errors. The review shows the warnings, or the form itself when a saved match is edited. The backend refuses a match with errors, and saves one with warnings only once the player confirms. A rule that needs a missing value does not apply.

## Reading screenshots

Tesseract.js reads the image in the browser. The app serves its files itself, so nothing is asked of other sites. The screen has a fixed layout, so each field is cropped and read on its own, in proportion to the resolution.

- **The grid of values identifies the screen.** Its rows can be a few pixels higher or lower, all together, so it is located first.
- **The scoreboard** is known by the player's row, the only one lit up, and the squad by the darker header above it: no nickname is read. Scrolled away from the player, it is refused.
- **The experience** is known by its title.
- **Any other image is refused**, such as a photo of a monitor or a format other than 16:9.
- **Each value is read several times**, from differently prepared images, and the most frequent reading wins. No single preparation reads every value, but they rarely make the same mistake.
- **A value is doubtful** when the attempts disagree, when its characters are not as many as those counted in the image, or when it contradicts the others: K/D and accuracy must follow from the values the game calculates them from, and the player's four scores must add up to what their roles earned.
- **A value that cannot be read stays empty**, never zero. Only a missing nemesis or victim is not doubtful: the screen shows none when nobody killed the player, or the player nobody.
- **From the header** come the score, the player's side, the server, the mode and the name of the map. Time of day and attacking side are left to the player. Map and mode are looked up in the lists, a misread letter allowed; when one is not there, the form says what the screen shows.

**Target: at least 98% of numeric values read correctly**, measured on the player's own screenshots. Below it, work stops until the approach is decided again. Manual entry remains available either way.

Nicknames and server names with symbols or non-Latin letters are the hardest to read: they do not count towards the target and are corrected by hand.

## Import and export

The app and the workbook are used side by side for a while. New matches are entered **only in the app**, which prepares the rows to paste into the workbook.

- **Repeatable import:** matches are recognised by number. Missing ones are added, differences are reported, nothing is overwritten on its own.
- **One number, two matches:** a player who records matches before importing their history gives them numbers that the workbook already uses. Two matches are taken for different ones when more than a quarter of the values recorded on both sides differ. The preview shows them, and proposes to move those in the app after every other, or to the number the workbook has them under. The player can leave the workbook's out instead.
- **Data beside the matches:** imported with the same rules. Missing values are added, differences are reported.
- **Preview:** before saving, it shows how many matches will be added and the period they cover. Only a number used by two different matches and a doubtful date ask for an answer. Names that are not in the lists come next, each with how many matches it keeps out; rows with problems, differences and corrections are listed below, closed.
- **All or nothing:** an import that fails halfway leaves nothing behind.
- **The file is not kept:** the backend reads it for the preview, and again to import it.
- **Export:** an Excel file with the same 74 columns in the same order, for every match or from a given one on. The calculated columns hold values, not formulas. The file can also be imported again, notes included.
- **Where to start from:** the browser remembers the last match exported, or found in an imported workbook, and proposes the next one. On another device the player writes the number.

### Irregular history

| Case | Handling |
|---|---|
| Fields not recorded in older matches | Left empty, never zero, and out of averages |
| Lives written as zero, the longest included | Left empty, and reported: no match is without a life |
| K/D different from kills / deaths | The original is kept beside the calculated one |
| Date out of sequence | Reported. If swapping day and month puts it in order, that date is proposed, and the player can keep the written one |
| Malformed result with an obvious reading (`0--5`) | Corrected, and reported |
| Map, type, party or role written differently from the lists (`warfare`) | Written as in the lists, and reported |
| Map, type, party or role that is not in the lists | The match is left out until the name is corrected or added |
| Impossible values, such as hits without shots | Imported as written, and reported |
| Row without a value every match needs, or with an unreadable one | Left out, and reported |
| Cell comments listing the player's deaths | Imported as the match's note |

## Analyses

Every analysis in the workbook has a place in the app. Sheets that show the same figures with different filters become one section, and each section answers one question:

| Section | Shows | Workbook sheets |
|---|---|---|
| **Matches** | The list, with search and filters | `HLL Database` |
| **Match page** | Every value of a match, beside the player's own [average](#the-page-of-a-match) in similar matches, stating how many it covers | `Match Analysis`, `Summary` for one match |
| **Overview:** how is it going? | Totals, averages and wins, by month and year | `Activity Overview`, `Summary` with its filters, the counts and charts in `Stat & Records` |
| **Trends:** am I improving? | Charts of results, scores, kills, deaths, K/D, accuracy, efficiency and lives, by month or match by match, each with its trend line; the share of the score from attack and from defence, and the player's share of the squad's; each role's latest matches beside those before | `Game Trend`, `Skill trend`, `Statistical`, `Activity Analysis`, `Kills per Match Analysis`, `Kills per match and role`, `Kills Trend`, `KD Ratio Trend`, `Life Trend` |
| **Breakdown:** where does it go well or badly? | Averages and wins of each role, map, party, type and server, the times of day of a map together or apart | `Activity Overview`, `Map Overview`, `Presence on Servers`, the counts in `Stat & Records` |
| **Breakdown**, by map and role | Pairs of map and role whose K/D is clearly below the usual one of the role, and those with a K/D of 1 or less, stating how many matches each covers | `Improvement Plan` |
| **Records:** what is my best? | Best values ever, each with the one it beat, and a notice when a new match beats one; longest kills and headshots by role, party and map, and how they spread over distance | `Stat & Records`, `Rankings of Kill Distance` |
| **Opponents:** who do I meet? | Nemeses and victims, by nickname and by clan | `Victim-Nemesis Pivot`, `Victim-Nemesis Analysis` |
| **Progress**, in Overview | Level of each role, and the days it took to reach it; hours played, in all and a day | `Roles Ach`, the pace of play in `Activity Overview` |

The workbook also estimates how many matches were played before the first recorded, as if the pace had always been the same. The app does not: nothing says it was.

The last sheet, `Tabs`, holds the lists of maps, types, roles and parties, which the administrator keeps in the app.

Matches and every section of Stats share the same filters, each with any number of choices:

- **Period:** a year, or the last 30 days, 90 days or 12 months.
- **Map:** the place and the time of day, chosen apart.
- **Role:** single roles, or a whole category at once.
- **Party, type and server.**

Each choice shows how many matches it would leave, given the other filters. What is chosen in a section of Stats holds in the others, and not in Matches.

### Overview

- **It has** five large figures, the matches of each month as bars, won and lost, a table of the years or the months, then every total and average in the sections of the game's screen.
- **When there are pairs of map and role to improve,** it says how many, and leads to them.
- **Choosing a month or a year**, in the chart or in the table, turns the whole page into its figures, and the chart dims the others. On a phone the bars are thin, and the table is the easier way.
- **Hours and levels** do not come from the matches, so they are shown only when those are all there, without filters or a month chosen.

### Hours and levels

- **The card has** the player's level, the hours played, in all and a day, and the day they started. The levels of the roles are closed below it, with the date of each and the days it took from the start.
- **One form changes them all.** A new level takes the day it is chosen, which can be corrected. A role without one yet keeps its date empty, as the level can be an old one.
- **The hours are of the day they were typed,** or of the last match of the workbook they came from, and so are the hours a day. Counted up to today, they would fall on their own.
- **The workbook's share of all the levels** is left out: it adds up 17 roles, and divides by the levels of 14. The card says how many roles are at level 10.

### Breakdown

- **The player chooses by what:** role, map, map and role, party, type or server.
- **The roles, maps and the others** are rows, each with its share of the matches, in order of the figure the player chooses, which stands out. A row opens on its averages beside those of all the roles, or maps, and leads to its matches, already filtered.
- **Fewer than 10 matches** say little: unless the order is by matches, those rows are listed apart, at the end.
- **Older matches have no server.** They are left out of that list and of its shares, and the page says how many they are.
- **By map and role** the page shows only the pairs to improve, as they are too many to list.

### Trends

- **One large chart** of the figure the player chooses, by month or for the latest 50 matches one by one, with its values in a table below. The other figures are small charts: eight at first, those that matter most, and every one on request.
- **The trend is the straight line closest to the values**, each weighing as much as the matches it covers: a month with five matches does not bend it like one with a hundred.
- **A trend is told only when it is clear,** its slope more than twice its margin of error. Otherwise the chart says that the figure is steady, as most changes between months are chance.
- **Months with fewer than 10 matches** are hollow points.
- **Each role** has its latest 10 matches beside all those before: a single month often has one or two. Choosing a role turns the whole page into its charts.

### Records

- **Six records are large**, those that matter most. The others open by section, with the distances of the kills among them.
- **A record belongs to the first match that reached it,** and says how many equalled it since. Beside it is the one it beat, found in the history: the workbook has it typed by hand.
- **Accuracy and efficiency need at least 50 shots.** Otherwise eight shots and eight hits would hold the record for ever.
- **The worst values,** such as the most deaths, are listed apart, and no notice celebrates them.
- **The notice** is on the page of a match as long as it holds a record it took from another, and appears as soon as a new match is saved.
- **Each record opens its match,** which leads back to the records as they were left.
- **With a filter,** they are the records of a role, a map or a year.
- **The game gives one distance for a match,** that of its longest kill. It can be zero in a match with kills: those matches are counted apart.

### The pairs to improve

- **The usual K/D of a role on a map** is the one the player has with the same role on all the other maps. A fixed threshold would hide a weak map in a strong role.
- **A pair is listed only when it is clearly below,** by more than twice its margin of error, as for a trend. Both sides need at least 10 matches, and the times of day of a place count together.
- **The latest 10 matches** beside it tell whether the gap is still there.
- **The pairs with a K/D of 1 or less** are listed apart, each time of day on its own, as in the workbook. They need no minimum, so many cover a single match.
- **Each pair opens its matches,** already filtered. With a map chosen, its usual K/D still comes from the others.

### Opponents

The game names one nemesis and one victim for each match, so these are the only opponents the app knows.

- **Players and clans are in the same order:** by the kills of either side, or by the matches in which they were met. Both sides are on the same row, as the nemesis of a match can be the victim of another.
- **A player is a nickname,** in upper or lower case. Who changes it counts as another player, and two players can have the same one.
- **A player opens on the matches** with them, a clan on its players.
- **A nickname belongs to a clan when it has the clan's tag as a word of its own,** in upper or lower case, also followed by the `r` of the recruits. The workbook looks for the tag anywhere, so its short tags also count unrelated nicknames.
- **Each player follows their own clans,** and adds or removes a tag seeing the nicknames it is in. The app suggests those that at least four nicknames share.
- **The difference of a clan** is the kills a match of the player less those of the clan, as in the workbook. It needs matches of both.

### Rules of calculation

The workbook does not always calculate the same figure in the same way. The app does:

- **Kills are infantry kills**, in K/D and in kills per match. Vehicles destroyed are shown on their own.
- **The game's own K/D is only a check on what was read.** It adds the kills in vehicle to infantry kills that appear to include them already, so it is higher in armor roles. The app keeps it, but does not use it in the analyses.
- **Efficiency** is the exception, as in the workbook: (infantry kills + vehicles destroyed) / shots fired.
- **The ratios of a group of matches come from its totals:** its K/D is total kills / total deaths, not the average of each match's K/D. A match counts only if it has both values. Without deaths the K/D is the kills, and without shots there is no accuracy or efficiency.
- **The share of the score from attack** is out of attack and defence alone, as in the workbook.
- **The average life of a group** is the time played / the lives, so a match with many short lives weighs more than one with a single long life.
- **Every figure says how many matches it covers**, as older ones lack many values.

Some figures therefore differ from the workbook's, where a sheet adds vehicles to the kills, averages the ratios of single matches, or shows zero for a value never recorded.


## Interface

Dark, in the colours of the game. Landscapes drawn for the app stand for the maps: no image comes from the game.

### Menu

| Entry | Sections |
|---|---|
| Matches | Matches, each opening its page |
| Stats | Overview, Trends, Breakdown, Records, Opponents |
| Players | The other members who share, each opening their Matches and Stats |
| Lists | The names the app accepts, apart from the statistics on them |
| Account, under the player's initial | Export, Profile, Allowlist, Sign out |

- **On a PC** the entries are in a bar at the top, beside a button to add matches. A bar rather than a side menu: the entries are few, and tables need the width.
- **On a phone, a tablet or a narrow window** the same entries are at the bottom of the screen, each a drawing above a short name.
- **Stats opens its first section.** The others are tabs beside the title. On a phone they would not fit: the title itself opens a menu of them.
- **A section is a question, not a sheet of the workbook.** Another way to split the same matches is one more choice in Breakdown, not one more page.
- **The choices of Breakdown and Opponents** are below the title, each with its own address, so the browser's back button works between them.
- **A section appears once it exists.** Until somebody shares, Players says how to.
- **The pages of another player are the user's own ones,** without what changes them. Matches and Stats in the menu are always the user's own: those of the player are in the bar below it, beside their name. Search, filters and order are kept apart for each player.

### Colours

| Colour | For |
|---|---|
| `#151a15`, `#1f251e`, `#2a3229` | Page, cards, and what is raised above them |
| `#eee9da`, `#b3b5a4` | Text, and secondary text |
| `#dfd07b` | Main action, current page, records, charts with one series |
| `#4f97d6`, `#dd6547` | Won and lost, better and worse: also distinct to the colour-blind |
| `#f39a80` | Errors |

Won and lost are always written as well: colour alone never carries the meaning. Yellow and red are never side by side in a chart.

### Type and drawings

- **Sofia Sans** for text, **Sofia Sans Extra Condensed** for titles and large figures, **Saira Stencil** for the logo alone. The app serves them itself: the browser asks nothing of Google.
- **A landscape for each kind of terrain**, at each time of day. They are covers for matches, maps and the preview of an import, and fill the pages with one thing to do: signing in, adding matches, a list still empty.
- **The result of a match** is also drawn as its five sectors, won and lost.

### Pages

- Every page keeps its content in the same centred column, aligned to the left. Landscapes fill the whole width, a form beside a screenshot takes more of it, to keep the image readable, and a side panel stays on its left, below the title.
- **The side panel** holds what chooses the content of the page: the filters of the matches and of the analyses, or which of the four lists to show. On a phone the filters open from the bottom of the screen, with a button beside the title, and the lists are tabs below it.
- **A page opened from another** has a bar below the menu, always in sight: on the left the way back, with the name of where it leads, on the right what can be done with the page. Those in a menu have none. Steps within a page, such as editing, are cancelled beside their own button to save.
- **A question before losing something** has the landscape of what it is about, and in yellow the answer that loses nothing.
- **A page starts with its title**, and a line that explains it when it needs one. Matches, list entries and people are rows of the same kind: picture, name, detail, and on the right a result or an action.
- A page opens with what matters most, large. Details come below, or on demand.
- The matches are loaded once, then searched, filtered and sorted in the browser. The list shows a few at a time. Search, filters and order stay as they are when the player opens a match and comes back.
- Filters, and the values of a match, are in sections, all closed at first, that open one at a time. Each closed one says what matters in it.
- **Drop-down menus and the calendar of a date** are the app's own, never the browser's, and work with the keyboard too.
- On a phone a table keeps only the columns that matter most.
- A missing value is a dash, and the page says why.

## Accounts and permissions

- Sign-in with **Google** only: no passwords to manage, no emails to send, and Google vouches for the address, which the allowlist relies on.
- Only people whose email is on the allowlist can enter. The administrator manages it, as well as the lists. Removing an email takes effect at the next request, and keeps that person's matches.
- The administrator is appointed in the database: the app cannot grant the role.
- Matches are **private**. Each user can make theirs visible, read-only, to the other members. The same choice covers the data beside the matches.
- **A note is never shared:** the database gives it to its owner alone, even when the rest of the match is visible.
- **Turning sharing off** takes effect at the next request. The pages ask again each time one opens, so what was already loaded disappears too. Who does not share cannot be told from who does not exist.

## Architecture

```
HellLetLogged/
├── frontend/   Next.js: the interface only
├── backend/    Express: routes, controllers, services, repositories, middleware
├── shared/     match fields and the checks both sides run
├── supabase/   database migrations, permission tests, local test users
└── docs/
```

| Part | Technology |
|---|---|
| Interface | Next.js, Tailwind, shadcn/ui |
| Backend | Express |
| Database and sign-in | Supabase (Postgres and Auth) |
| OCR | Tesseract.js, in the browser |
| Hosting | Vercel |

Everything is in TypeScript, in one pnpm workspace.

- **The frontend never queries the database.** It uses Supabase only to sign in, and the API for everything else.
- **The backend does not depend on Next.js:** it starts and is tested on its own.
- **The fields of a match are defined once**, in `shared/`, for the form, the API, the import and the export.
- **Permissions are checked twice:** by the backend, and by the database's Row Level Security. The backend acts as the signed-in user and never uses the service key.
- **Only a publishable Supabase key is accepted.** It is written into the pages, so with any other the build stops, and the API does not start.
- **Session and allowlist are checked at every request**, by both. Only the health endpoint answers without them.
- **Each address can send 600 requests a minute.** Beyond them the API refuses, until the minute is over. The count is in the memory of the server.

### One deployment

Express stays in `backend/`. A single file in `frontend/` hands it the requests under `/api`, so Vercel deploys one project with the site and the API on the same address.

On Vercel the backend runs per request and is not always on. That fits: the OCR runs in the browser, and no feature needs a permanent process.

### Limits of the free plans

| Service | Limit | Consequence |
|---|---|---|
| Supabase | 2 active projects per person | The app has a project of its own, and takes one of the two |
| Supabase | 500 MB of database per project | Ample for many thousands of matches |
| Supabase | Paused after a week without activity | A daily scheduled request keeps it active |
| Vercel | 4.5 MB per request, and per answer | A larger workbook is refused, with an explanation. All the matches are sent as a table, which names their fields once: under 1 MB for the whole history |
| Vercel | 5 minutes per function | The import must stay well below |
| Vercel | Scheduled jobs once a day at most | Enough for the daily request |

The Supabase project belongs to an organization of its own, as traffic and file storage are counted per organization.

### Local development

One command starts the local Supabase, in Docker, and the app. The ports are not the default ones, to run beside other projects:

| Port | Serves |
|---|---|
| 3300 | The app, site and API |
| 3301 | The backend on its own |
| 3302 | The production build, for the browser tests |
| 55321, 55322, 55323 | Supabase: API, database, Studio |

Only this computer reaches them, as the local database holds the player's real matches behind passwords that anyone can read here. Starting Supabase fails when it is open to the network.

Locally the sign-in page asks for email and password, for the test users: an administrator, a member, and someone not on the allowlist. Two more belong to the automatic tests, which delete all of their data. That form is off unless a setting turns it on.

## The first version is ready when

- the whole workbook is imported, data beside the matches included, and its totals match apart from the corrections listed above;
- importing the same file again adds nothing;
- a user can neither read nor change another user's private matches;
- a match can be recorded from start to finish, both from a screenshot and by hand;
- exported rows paste correctly into a copy of the workbook;
- every sheet of the workbook has its place in the app.

## Before opening the app to others

- Check the terms of Vercel's free plan on commercial use.
- Check that the name is available, and that the app clearly says it is unofficial.
