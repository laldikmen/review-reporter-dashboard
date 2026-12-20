import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The API routes and the /reviews page read data/*.json at request time.
  // Next.js can't see those reads (the paths are built at runtime), so list
  // the folder here to make sure it is deployed with the server code.
  outputFileTracingIncludes: {
    "/api/**/*": ["./data/**/*"],
    "/reviews": ["./data/**/*"],
    "/apps/[app]": ["./data/**/*"],
  },
};

export default nextConfig;
