import { RULES } from "../lib/rules.js";

/** Modes with every rule off except the given ones (set to `mode`). */
export function only(ids, mode = "clean") {
  const list = Array.isArray(ids) ? ids : [ids];
  return Object.fromEntries(RULES.map((r) => [r.id, list.includes(r.id) ? mode : "off"]));
}

/** Every rule set to the same mode. */
export function all(mode) {
  return Object.fromEntries(RULES.map((r) => [r.id, mode]));
}
