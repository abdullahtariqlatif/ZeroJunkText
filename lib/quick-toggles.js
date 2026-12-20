// One-click shortcuts for the rules people change most often. Each toggle
// flips a group of rules between "clean" and an "off state", so a toggle and
// the detailed rules panel always agree.

export const QUICK_TOGGLES = [
  {
    id: "quotes",
    label: "Straighten curly quotes",
    example: "“ ” ‘ ’ → \" '",
    rules: ["double-quotes", "single-quotes"],
    offMode: "highlight", // still shown when kept
  },
  {
    id: "dashes",
    label: "Replace em/en dashes with -",
    example: "— – → -",
    rules: ["em-dash", "en-dash"],
    offMode: "highlight",
  },
  {
    id: "emoji",
    label: "Remove emoji",
    example: "🚀 ✅ ✨ → removed",
    rules: ["emoji"],
    offMode: "off", // highlighting every kept emoji would be noise
  },
];

/** A toggle is on when every rule in its group is set to "clean". */
export function isToggleOn(modes, toggle) {
  return toggle.rules.every((id) => modes[id] === "clean");
}

/** Return new modes with the toggle's rules switched on or off. */
export function setToggle(modes, toggle, on) {
  const next = { ...modes };
  for (const id of toggle.rules) next[id] = on ? "clean" : toggle.offMode;
  return next;
}
