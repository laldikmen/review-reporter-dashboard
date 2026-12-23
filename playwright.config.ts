import { defineConfig, type PlaywrightTestConfig } from "@playwright/test";

// Browser tests: real browsers open the production build and use it like a
// visitor. Run them with "pnpm test:e2e", which builds the site first.

const CI = !!process.env.CI; // set by GitHub Actions
const PORT = 3100;

const SIZES = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
};

const BROWSERS: Record<string, PlaywrightTestConfig["use"]> = {
  // On your own computer: the installed Google Chrome, so no extra download.
  chromium: { browserName: "chromium", channel: CI ? undefined : "chrome" },
  firefox: { browserName: "firefox" },
  // Safari's engine. Only on GitHub: Playwright 1.66's WebKit crashes on
  // macOS 26.0, even on an empty page.
  ...(CI && { webkit: { browserName: "webkit" } }),
};

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: CI ? 4 : 2,
  // On GitHub, retry once and keep a recording of the retry to look into.
  retries: CI ? 1 : 0,
  // A forgotten test.only would silently skip all other tests.
  forbidOnly: CI,
  reporter: CI ? [["github"], ["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  // One project per browser and size, e.g. "firefox-phone".
  projects: Object.entries(BROWSERS).flatMap(([browser, options]) =>
    Object.entries(SIZES).map(([size, viewport]) => ({
      name: `${browser}-${size}`,
      metadata: { size },
      use: { ...options, viewport },
    })),
  ),
  webServer: {
    command: `pnpm exec next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    // Fail if something else uses the port, instead of testing an old build.
    reuseExistingServer: false,
  },
});
