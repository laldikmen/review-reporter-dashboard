// Chart colors. Recharts draws SVG and takes colors as attributes, so these
// repeat the values from globals.css (keep the two in step).
//
// The charts use emphasis, not a categorical palette: one violet for the
// story (problem categories, the focus line) and one gray for context.
// Checked with the dataviz palette validator on the card surface:
// violet vs gray is ΔE 19 for deuteranopia (8 needed) and both clear 3:1.
// Color is never the only cue: legends, end labels and the table say it too.
export const CHART = {
  accent: "#a78bfa",
  context: "#71717f",
  track: "#22222b",
  grid: "#26262f",
  text: "#f4f4f6",
  muted: "#a3a3b2",
  surface: "#16161d",
} as const;

export const TICK = { fill: CHART.muted, fontSize: 13 } as const;
