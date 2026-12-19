import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter is the typeface in the Figma style guide. next/font downloads it at
// build time and serves it from our own domain (no request to Google at runtime).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Review Reporter",
  description:
    "Weekly app review reports for Clash Royale, Revolut and Duolingo, with verified quotes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
