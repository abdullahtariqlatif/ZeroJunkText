import { RULES } from "../lib/rules.js";
import { badgeLabel, describeRun, decodeTagText, visualizeWhitespace } from "../lib/unicode.js";

const RULE_BY_ID = Object.fromEntries(RULES.map((r) => [r.id, r]));

/** What a span looks like on screen (never what gets copied). */
export function spanContent(span) {
  switch (span.display) {
    case "badge":
      return badgeLabel(span.original);
    case "space":
    case "whitespace":
      return visualizeWhitespace(span.original);
    default:
      return span.original;
  }
}

/** Readable version of a replacement string for tooltips and the diff view. */
export function showReplacement(str) {
  return /^\s*$/.test(str) ? visualizeWhitespace(str) : str;
}

export function spanTitle(span) {
  const rule = RULE_BY_ID[span.ruleId];
  const lines = [rule ? rule.label : span.ruleId, describeRun(span.original)];
  const hidden = span.ruleId === "tag-characters" ? decodeTagText(span.original) : "";
  if (hidden) lines.push(`Hidden text: "${hidden}"`);
  if (span.mode === "clean") {
    lines.push(span.replacement === "" ? "→ Will be removed" : `→ Will be replaced with "${showReplacement(span.replacement)}"`);
  } else {
    lines.push("→ Kept (highlighted only)");
  }
  return lines.join("\n");
}

/** One highlighted detection inside the analysis view. */
export default function SpanMark({ span }) {
  return (
    <mark
      className={`hl cat-${span.category} mode-${span.mode} disp-${span.display}`}
      title={spanTitle(span)}
      data-rule={span.ruleId}
    >
      {spanContent(span)}
    </mark>
  );
}
