// Runs before every test file.
import "@testing-library/jest-dom/vitest"; // adds toHaveFocus(), toBeVisible(), ...
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Remove whatever a component test rendered, so tests don't affect each other.
afterEach(() => {
  cleanup();
});

// jsdom has no layout engine and so no ResizeObserver. Components only use it
// to re-measure themselves, which can't happen in jsdom anyway.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
