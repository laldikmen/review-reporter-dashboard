# Review Reporter Dashboard

[![CI](https://github.com/laldikmen/review-reporter-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/laldikmen/review-reporter-dashboard/actions/workflows/ci.yml)

> A fast, accessible web dashboard for weekly app review reports. Every quote on it can be traced to
> a real review, and no number is made up by the page.

**[Live site](https://review-reporter-dashboard.vercel.app)** ·
**[Figma design](https://www.figma.com/design/X7JB1SRtiqGOvN9HEk1lXf/Review-Reporter-Dashboard)** ·
**[The agent behind it](https://github.com/laldikmen/review-reporter)**

[![Overview page: a release alert for Duolingo, five colored tiles with this week's numbers, the latest weekly report and verified quotes](docs/screenshots/overview-desktop.png)](https://review-reporter-dashboard.vercel.app)

[Review Reporter](https://github.com/laldikmen/review-reporter) is an LLM agent that classifies app
store reviews of Clash Royale, Revolut and Duolingo and posts a cited weekly report to Slack. Slack is
good for one report, but not for looking back, comparing versions or reading the reviews behind a
claim. This dashboard does that: past reports, release alerts, each app's trends, and a search over
more than 6,000 classified reviews.

<p align="center">
  <img src="docs/screenshots/overview-phone.png" width="24%" alt="Overview on a phone">
  <img src="docs/screenshots/report-phone.png" width="24%" alt="A weekly report on a phone">
  <img src="docs/screenshots/reviews-phone.png" width="24%" alt="Review search on a phone, with one card per review">
  <img src="docs/screenshots/filters-phone.png" width="24%" alt="Filter sheet on a phone, with a button that shows the number of results">
</p>

<details>
<summary>More screenshots: an app page and the review search on desktop</summary>

![Clash Royale page: four numbers, a line chart of problem categories by week and a comparison of the newest and previous version](docs/screenshots/app-desktop.png)

![Reviews page: filters for app, category, rating and week above a table of reviews](docs/screenshots/reviews-desktop.png)

</details>

## How it works

```mermaid
flowchart TB
    DB[("review-reporter<br/>DuckDB database")] -->|"export-dashboard, read-only"| JSON["data/*.json in this repo"]
    JSON --> ZOD{"Zod schemas"}
    ZOD -->|"doesn't match"| FAIL["Build fails"]
    ZOD -->|valid| STATIC["Static and ISR pages,<br/>built ahead of time"]
    ZOD -->|valid| SEARCH["Review search,<br/>on the server"]
    SEARCH --> PAGE["/reviews"]
    SEARCH --> API["/api/reviews"]
    STATIC --> B["Browser"]
    PAGE --> B
    API -->|"load more, filter counts"| B
```

- **Numbers come only from the export.** The site shows, sums or compares them, and past reports appear
  exactly as they were posted. If a file doesn't match its schema, the build fails and names the file and
  the field.
- **Filters live in the URL,** so a search can be shared, bookmarked and undone with the back button.
- **The page and the API share one search function,** so they can't disagree.
- **Little JavaScript:** pages are React Server Components. Only the parts that react to a visitor
  (menu, filters, charts, switches) run in the browser.

### How each page is rendered, and why

| Route                                 | Rendering                         | Why                                                          |
| ------------------------------------- | --------------------------------- | ------------------------------------------------------------ |
| `/`                                   | Static (SSG)                      | The same for everyone, and it changes only with a new export |
| `/reports`                            | Static (SSG)                      | A short list; its filter runs in the browser                 |
| `/reports/[week]`                     | Static (SSG), one page per report | A posted report never changes                                |
| `/apps`                               | Static (SSG)                      | One fixed list                                               |
| `/apps/[app]`                         | ISR, at most once a day           | Ready for live data. Today a deploy rebuilds it anyway       |
| `/reviews`                            | Server-rendered per request (SSR) | Too many filter combinations to build ahead of time          |
| `/api/reviews`, `/api/reports/[week]` | Route Handlers, per request       | They check their input and answer 400 or 404 with a reason   |

Try the API: [`/api/reviews?app=duolingo&category=bug_crash&pageSize=2`](https://review-reporter-dashboard.vercel.app/api/reviews?app=duolingo&category=bug_crash&pageSize=2)

## Design

Designed in [Figma](https://www.figma.com/design/X7JB1SRtiqGOvN9HEk1lXf/Review-Reporter-Dashboard)
before any code: a style guide and 15 screens, with loading, empty, error and 404 states. The exported
frames are in [`docs/figma`](docs/figma).

- **Status is never only a color.** Every severity badge also has an icon and a word.
- **Tables become cards on phones,** and the filters move into a sheet.
- **One highlighted line per chart,** and every chart has a table view.

## Quality

Lighthouse 13.9.1, mobile (simulated slow phone, 4x CPU slowdown), live site, 23 Dec 2026, one run per
page:

| Page                             | Performance | Accessibility | Best practices | SEO |
| -------------------------------- | ----------- | ------------- | -------------- | --- |
| Overview `/`                     | 100         | 100           | 100            | 100 |
| Reports `/reports`               | 100         | 100           | 100            | 100 |
| One report `/reports/2026-12-14` | 100         | 100           | 100            | 100 |
| Apps `/apps`                     | 100         | 100           | 100            | 100 |
| One app `/apps/clash-royale`     | 99          | 100           | 100            | 100 |
| Reviews, filtered `/reviews?...` | 99          | 100           | 100            | 100 |

**Tests**

- **106 unit and component tests** (Vitest, Testing Library): data loading, search, filters, charts,
  menus and tables.
- **49 browser tests in each of Chromium, Firefox and WebKit** (Playwright), on phone and desktop
  sizes: what a visitor does, axe-core accessibility checks, and no sideways scrolling from 320 to
  1440 px.
- **GitHub Actions** runs all of it on every pull request, and `main` accepts only pull requests that
  pass.

Also tried by hand in Safari on a simulated iPhone 17 Pro (iOS 26.3).

## How I built it with Claude Code, and how the output was checked

I built this with Claude Code, one phase at a time from a written plan, with the Figma design first. I
approved every push and merge. Nothing counted as done because the AI said so: each phase ended with
automated checks and a look at the real pages, and the live site was tested again after a release.

Mistakes that were made along the way, and how they were caught:

- **Letters lost while searching.** On a slow connection, a late result for "crash" erased the "es"
  typed since. Found by running the browser checks on the live site; a test with slow responses now
  covers it.
- **A rare React error.** Error #418 appeared in 3 of 384 checks on the live site. Delaying the page's
  script files made it repeatable, and logging inside React showed the cause: a React bug, set off when one
  script arrives a few milliseconds late, that a
  [newer version fixes](https://github.com/facebook/react/pull/35494). With that delay, 27 of 177 loads
  failed before a one-line workaround and 0 of 180 after it.
- **A test that couldn't fail.** The accessibility test passed with an unreadable page number put back
  on purpose. It was scanning the loading placeholder, and axe skips one-character text by default. Both
  are fixed, and it now fails when it should.
- **A page that needed JavaScript for no reason.** The ready-made overview started as gray boxes until a
  script ran. Found by a test with JavaScript turned off.
- **Keyboard focus leaving the menu in Safari.** Safari skips links when you press Tab, so the focus trap
  leaked there and nowhere else.
- **Sideways scrolling at 320 and 1024 px.** The two sizes in the design, 390 and 1440 px, looked fine,
  which is why the tests now cover the widths in between.

## Run it

Needs Node.js 24 and pnpm.

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # unit and component tests
pnpm build      # production build
pnpm test:e2e   # browser tests, in Google Chrome and Firefox
```

The browser tests need Playwright's Firefox once: `pnpm exec playwright install firefox`.

## Weekly data update

Every Monday, after the agent's run, [a GitHub job](.github/workflows/weekly-data.yml) exports the new
report and opens a pull request:

1. It reads the agent's database from Google Cloud Storage. GitHub proves which repo and branch is
   asking and gets read-only access for a few minutes, so there is no stored key.
2. [A script](scripts/check-data-update.ts) compares the export with the current data. It stops if a
   review disappeared, an old report changed, or the agent didn't run.
3. The pull request gets the same checks as any other change. The site updates when I merge it.

The connection is set up once, with
[`scripts/connect-google-cloud.sh`](scripts/connect-google-cloud.sh). To export by hand, from a checkout
of [review-reporter](https://github.com/laldikmen/review-reporter):

```bash
review-reporter export-dashboard --out ../review-reporter-dashboard/data
```

## Limitations

- **The data is up to a week old.** It changes once a week, with the agent's report.
- **Search reads one JSON file** (2.5 MB) into the server's memory. That is fast for about 6,000 reviews; many
  more would need a database.
- **Dark theme only,** as designed.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Zod · Recharts · Vitest · Testing
Library · Playwright · axe-core · GitHub Actions · Vercel
