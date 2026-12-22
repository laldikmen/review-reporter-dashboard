This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Quality checks

Lighthouse 13.9.1 mobile audit (simulated slow phone, 4x CPU slowdown) of the production build,
run locally on 22 Dec 2026. To be measured again on the live site after deploying.

| Page                             | Performance | Accessibility | Best practices | SEO |
| -------------------------------- | ----------- | ------------- | -------------- | --- |
| Overview `/`                     | 100         | 100           | 100            | 100 |
| Reports `/reports`               | 100         | 100           | 100            | 100 |
| One report `/reports/2026-12-14` | 100         | 100           | 100            | 100 |
| Apps `/apps`                     | 100         | 100           | 100            | 100 |
| One app `/apps/clash-royale`     | 100         | 100           | 100            | 100 |
| Reviews, filtered `/reviews?...` | 97          | 100           | 100            | 100 |

axe-core finds no WCAG 2.2 AA problems on any page at 320, 390, 768, 1024 and 1440 px.

Checked in Chrome, Firefox and WebKit (Safari's engine, through macOS's own web view): layout and
axe-core at 320, 390, 1024 and 1440 px, plus the menu, filters, search and charts.
Also tried by hand in Safari on a simulated iPhone 17 Pro (iOS 26.3).

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
