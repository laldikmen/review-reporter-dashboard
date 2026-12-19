/**
 * First thing a keyboard user reaches: jumps past the navigation to the page
 * content. Hidden until it gets focus.
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-pill focus:bg-accent focus:px-4 focus:py-2 focus:font-semibold focus:text-accent-ink"
    >
      Skip to content
    </a>
  );
}
