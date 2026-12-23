import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Same "@/..." import alias as tsconfig.json.
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  test: {
    // Plain Node by default. Component tests opt in to a browser-like DOM with
    // a "// @vitest-environment jsdom" comment at the top of the file.
    environment: "node",
    include: ["{src,scripts}/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test/setup.ts"],
  },
});
