import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Fragment } from "react";

import { MobileHeader } from "@/components/layout/mobile-header";
import { Sidebar } from "@/components/layout/sidebar";
import { SkipLink } from "@/components/layout/skip-link";
import { loadNavModel } from "@/lib/nav-data";

import "./globals.css";

// Inter is the typeface in the Figma style guide. next/font downloads it at
// build time and serves it from our own domain (no request to Google at runtime).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Review Reporter", template: "%s · Review Reporter" },
  description:
    "Weekly app review reports for Clash Royale, Revolut and Duolingo, with verified quotes.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Read once at build time from data/ (meta, apps, weeks).
  const nav = await loadNavModel();

  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased`}>
        <SkipLink />
        <div className="lg:flex">
          <Sidebar nav={nav} />
          <div className="min-w-0 flex-1">
            <MobileHeader nav={nav} />
            {/* tabIndex -1 lets the skip link move focus here. */}
            <main
              id="main"
              tabIndex={-1}
              className="px-4 pt-4 pb-12 outline-none lg:px-6 lg:pt-8"
            >
              {/* The Fragment works around a React bug. If the script for
                  error.tsx arrives while React is taking over the page, React
                  repeats the step for the element that holds the page. For an
                  HTML element like <main> that fails with error #418, and the
                  whole page is built again. The key keeps React from
                  skipping the Fragment. */}
              <Fragment key="page">{children}</Fragment>
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
