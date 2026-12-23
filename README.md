# Review Reporter Dashboard

**Live site: https://review-reporter-dashboard.vercel.app**

A web dashboard for [Review Reporter](https://github.com/laldikmen/review-reporter), an LLM agent
that classifies app store reviews of Clash Royale, Revolut and Duolingo and writes a cited weekly
report. Browse the reports, the release alerts, each app's trends and the classified reviews.

Built with Next.js, React, TypeScript and Tailwind CSS. The data is a JSON export from the agent,
in `data/`.

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # unit tests
pnpm build      # production build
pnpm test:e2e   # browser tests, in Google Chrome and Firefox
```

The browser tests need Playwright's Firefox once: `pnpm exec playwright install firefox`.

GitHub Actions runs every check on each pull request and push to `main`, and the browser tests also
in WebKit, Safari's engine. Vercel deploys every push to `main`.

## Quality checks

Lighthouse 13.9.1 mobile audit (simulated slow phone, 4x CPU slowdown) of the live site on
22 Dec 2026, one run per page.

| Page                             | Performance | Accessibility | Best practices | SEO |
| -------------------------------- | ----------- | ------------- | -------------- | --- |
| Overview `/`                     | 99          | 100           | 100            | 100 |
| Reports `/reports`               | 100         | 100           | 100            | 100 |
| One report `/reports/2026-12-14` | 98          | 100           | 100            | 100 |
| Apps `/apps`                     | 100         | 100           | 100            | 100 |
| One app `/apps/clash-royale`     | 97          | 100           | 100            | 100 |
| Reviews, filtered `/reviews?...` | 100         | 100           | 100            | 100 |

axe-core finds no WCAG 2.2 AA problems on any page at 320, 390, 768, 1024 and 1440 px.

Checked in Chrome, Firefox and WebKit (Safari's engine, through macOS's own web view): layout and
axe-core at 320, 390, 1024 and 1440 px, plus the menu, filters, search and charts.
Also tried by hand in Safari on a simulated iPhone 17 Pro (iOS 26.3).
