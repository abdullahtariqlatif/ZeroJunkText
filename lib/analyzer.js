// The analysis and cleaning engine.
//
// analyze() runs every enabled rule over the ORIGINAL text and produces a
// sorted list of non-overlapping spans. Both the highlighted view and the
// cleaned output are derived from those spans, so what you see highlighted is
// exactly what gets removed or replaced, and everything else is copied through
// untouched (newlines, indentation, tabs, paragraph spacing).

import { RULES, defaultModes } from "./rules.js";

/**
 * @typedef {Object} Span
 * @property {number} start        index in the original text (UTF-16)
 * @property {number} end          exclusive end index
 * @property {string} original     the matched text
 * @property {string} replacement  what cleaning puts in its place
 * @property {string} ruleId
 * @property {"invisible"|"ai"} category
 * @property {"clean"|"highlight"} mode
 * @property {string} display
 */

/**
 * Find all artifacts in `text`.
 * @param {string} text
 * @param {Record<string,string>} [modes]  rule id → "clean" | "highlight" | "off"
 * @param {Array} [rules]
 * @returns {Span[]} spans sorted by start
 */
export function analyze(text, modes = defaultModes(), rules = RULES) {
  if (!text) return [];
  // claimed[i] = 1 once a character belongs to a span; earlier rules win.
  const claimed = new Uint8Array(text.length);
  const spans = [];

  for (const rule of rules) {
    const mode = modes[rule.id] ?? rule.defaultMode;
    if (mode === "off") continue;

    rule.pattern.lastIndex = 0;
    for (const m of text.matchAll(rule.pattern)) {
      if (m[0].length === 0) continue;
      const candidates = rule.spans
        ? rule.spans(m, text)
        : [{ start: m.index, end: m.index + m[0].length, replacement: resolveReplacement(rule, m[0], text, m.index) }];

      // A match is all-or-nothing: if any part overlaps an earlier rule's span,
      // the whole match is dropped so we never produce half-edits.
      if (candidates.some((c) => isClaimed(claimed, c.start, c.end))) continue;

      for (const c of candidates) {
        claimed.fill(1, c.start, c.end);
        spans.push({
          start: c.start,
          end: c.end,
          original: text.slice(c.start, c.end),
          replacement: c.replacement,
          ruleId: rule.id,
          category: rule.category,
          mode,
          display: rule.display,
        });
      }
    }
  }

  return spans.sort((a, b) => a.start - b.start);
}

function resolveReplacement(rule, match, text, index) {
  if (typeof rule.replace === "function") return rule.replace(match, text, index);
  return rule.replace ?? "";
}

function isClaimed(claimed, start, end) {
  for (let i = start; i < end; i++) if (claimed[i]) return true;
  return false;
}

/**
 * Build the cleaned text: spans in "clean" mode are replaced, everything else
 * (including "highlight" spans) is copied verbatim.
 */
export function clean(text, spans) {
  let out = "";
  let pos = 0;
  for (const s of spans) {
    if (s.mode !== "clean") continue;
    out += text.slice(pos, s.start) + s.replacement;
    pos = s.end;
  }
  return out + text.slice(pos);
}

/** Convenience: analyze and clean in one call. */
export function cleanText(text, modes, rules) {
  return clean(text, analyze(text, modes, rules));
}

/**
 * Split text into alternating plain-text and span segments for rendering.
 * @returns {Array<{type:"text", text:string} | {type:"span", span:Span}>}
 */
export function segments(text, spans) {
  const out = [];
  let pos = 0;
  for (const s of spans) {
    if (s.start > pos) out.push({ type: "text", text: text.slice(pos, s.start) });
    out.push({ type: "span", span: s });
    pos = s.end;
  }
  if (pos < text.length) out.push({ type: "text", text: text.slice(pos) });
  return out;
}

/**
 * Counts for the summary bar and the rules panel. Counts are per detection,
 * so a run such as "ZWSP×3" counts once.
 */
export function summarize(spans) {
  const byRule = {};
  const byCategory = { invisible: 0, ai: 0 };
  let cleaned = 0;
  let kept = 0;
  for (const s of spans) {
    byRule[s.ruleId] = (byRule[s.ruleId] || 0) + 1;
    byCategory[s.category] += 1;
    if (s.mode === "clean") cleaned += 1;
    else kept += 1;
  }
  return { total: spans.length, byRule, byCategory, cleaned, kept };
}
