/** The "R" tile and product name, used in the sidebar and the mobile top bar. */
export function Logo() {
  return (
    <span className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="grid size-8 place-items-center rounded-[10px] bg-linear-to-br from-tile-purple to-[#8f63f6] text-body font-bold text-accent-ink"
      >
        R
      </span>
      <span className="text-body font-semibold text-text">Review Reporter</span>
    </span>
  );
}

/** Two-letter app badge ("CR", "Du"). Decorative: the app name is always next to it. */
export function AppAvatar({ initials }: { initials: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-8 shrink-0 place-items-center rounded-[10px] border border-line2 bg-card2 text-ui font-semibold text-text"
    >
      {initials}
    </span>
  );
}
