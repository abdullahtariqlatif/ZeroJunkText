// Detection rules.
//
// Every rule is a plain object, so rules are easy to read, test, add, or turn
// off. Classification is based on concrete character properties (code points,
// Unicode categories, position in a line) and never on guessing who or what
// wrote the text.
//
// Rule shape:
//   id           unique key
//   category     "invisible" (hidden / non-printing / unusual whitespace) or
//                "ai" (typographic and formatting artifacts common in AI output)
//   label        short name shown in the UI
//   description  what the rule matches and what cleaning does
//   defaultMode  "clean" (highlight + remove/replace), "highlight" (highlight
//                only, keep in output) or "off" (ignore)
//   display      how a match is drawn: "badge" (label for invisible chars),
//                "space" / "whitespace" (visible whitespace), "glyph" (as is)
//   pattern      global RegExp
//   replace      string, or (match, text, index) => string. Default "".
//   spans        optional (match, text) => [{start, end, replacement}] to
//                emit custom spans, or [] to reject a match.
//
// Order matters: earlier rules win when two rules match the same characters.

import { prevCodePoint, nextCodePoint } from "./unicode.js";

export const CATEGORIES = {
  invisible: {
    label: "Invisible & unusual characters",
    description:
      "Zero-width characters, non-breaking and other unusual spaces, byte order marks, bidirectional controls and other non-printing characters.",
  },
  ai: {
    label: "AI / formatting artifacts",
    description:
      "Typographic punctuation, Markdown leftovers, decorative separators and whitespace patterns that AI tools (and some word processors) commonly produce.",
  },
};

export const MODES = ["clean", "highlight", "off"];

// Letters from scripts that legitimately use ZWJ/ZWNJ/variation selectors
// (Arabic, Persian, Indic scripts, CJK…), emoji and combining marks.
const JOINER_CONTEXT = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Emoji_Component}\p{M}]|(?!\p{Script=Latin})\p{L}/u;
const VS_BASE = /[\p{Emoji}\p{Ideographic}\p{M}]|(?!\p{Script=Latin})\p{L}/u;

function cpMatches(re, cp) {
  return cp !== undefined && re.test(String.fromCodePoint(cp));
}

function isVariationSelector(cp) {
  return (cp >= 0xfe00 && cp <= 0xfe0f) || (cp >= 0xe0100 && cp <= 0xe01ef);
}

const atLineStart = (text, index) => index === 0 || text[index - 1] === "\n";
const atLineEnd = (text, end) => end >= text.length || text[end] === "\n" || text[end] === "\r";

// Emoji: only characters that are *displayed* as emoji, i.e. those with
// default emoji presentation, or any emoji character followed by U+FE0F.
// Text-style symbols such as © ™ → ✓ ★ and a bare ❤ are not matched.
const EMOJI_CHAR = String.raw`(?:\p{Emoji_Modifier_Base}\p{Emoji_Modifier}|\p{Emoji_Presentation}|(?![0-9#*])\p{Emoji}\uFE0F)\p{Emoji_Modifier}?\uFE0F?`;
const EMOJI_SEQ = String.raw`(?:\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F}|${EMOJI_CHAR}(?:\u200D\p{Emoji}\uFE0F?\p{Emoji_Modifier}?)*)`;
const EMOJI_RUN = new RegExp(String.raw`${EMOJI_SEQ}(?:[ \t]*${EMOJI_SEQ})*`, "gu");

export const RULES = [
  // ── Whitespace patterns (checked first so they see whole runs) ───────────
  {
    id: "trailing-whitespace",
    category: "ai",
    label: "Trailing whitespace",
    description: "Spaces or tabs at the end of a line. Removed; the line break itself is kept.",
    defaultMode: "clean",
    display: "space",
    // Also counts as trailing when only zero-width characters follow
    // (those are removed by their own rules).
    pattern: /[ \t\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+(?=[\u200B-\u200D\u2060\uFEFF]*$)/gm,
    replace: "",
  },
  {
    id: "excess-blank-lines",
    category: "ai",
    label: "Extra blank lines",
    description:
      "Three or more line breaks in a row. Cleaning collapses them to a single blank line. Off by default so paragraph spacing is untouched.",
    defaultMode: "off",
    display: "whitespace",
    pattern: /\n(?:[ \t]*\n){2,}/g,
    replace: "\n\n",
  },

  {
    id: "emoji",
    category: "ai",
    label: "Emoji",
    description:
      "Emoji such as ✅ 🚀 ✨ 🇺🇸 (including flags, skin tones and combined emoji). Off by default, because emoji are ordinary text for most people. Spacing around removed emoji is tidied.",
    defaultMode: "off",
    display: "glyph",
    pattern: EMOJI_RUN,
    spans(m, text) {
      let start = m.index;
      let end = start + m[0].length;
      const after = text.slice(end);
      const spacesAfter = /^[ \t]+/.exec(after)?.[0] ?? "";
      const nextChar = after[spacesAfter.length];
      const lineEndsOrPunct = nextChar === undefined || /[\r\n.,!?;:)\]}]/.test(nextChar);
      if (spacesAfter && !lineEndsOrPunct) {
        // "🚀 Launch" → "Launch", "go 🚀 now" → "go now"
        end += spacesAfter.length;
      } else if (lineEndsOrPunct) {
        // "Done ✅" → "Done", "Done ✅." → "Done." (never eats indentation)
        let s = start;
        while (s > 0 && (text[s - 1] === " " || text[s - 1] === "\t")) s--;
        if (s > 0 && text[s - 1] !== "\n") start = s;
      }
      return [{ start, end, replacement: "" }];
    },
  },

  // ── Invisible & unusual characters ───────────────────────────────────────
  {
    id: "zero-width",
    category: "invisible",
    label: "Zero-width spaces",
    description: "ZERO WIDTH SPACE, WORD JOINER and MONGOLIAN VOWEL SEPARATOR. Removed.",
    defaultMode: "clean",
    display: "badge",
    pattern: /[\u200B\u2060\u180E]+/g,
    replace: "",
  },
  {
    id: "bom",
    category: "invisible",
    label: "Byte order mark",
    description: "U+FEFF (byte order mark / zero width no-break space). Removed.",
    defaultMode: "clean",
    display: "badge",
    pattern: /\uFEFF+/g,
    replace: "",
  },
  {
    id: "joiners",
    category: "invisible",
    label: "Stray ZWJ / ZWNJ",
    description:
      "Zero width joiner / non-joiner that is not next to emoji, combining marks or letters of scripts that need them (e.g. Persian, Hindi). Removed.",
    defaultMode: "clean",
    display: "badge",
    pattern: /[\u200C\u200D]/g,
    spans(m, text) {
      const start = m.index;
      const end = start + m[0].length;
      const legit = cpMatches(JOINER_CONTEXT, prevCodePoint(text, start)) || cpMatches(JOINER_CONTEXT, nextCodePoint(text, end));
      return legit ? [] : [{ start, end, replacement: "" }];
    },
  },
  {
    id: "unusual-spaces",
    category: "invisible",
    label: "Non-breaking & unusual spaces",
    description: "NO-BREAK SPACE, thin/hair/em/en spaces and similar. Replaced with a normal space.",
    defaultMode: "clean",
    display: "space",
    pattern: /[\u00A0\u1680\u2000-\u200A\u202F\u205F]/g,
    replace: " ",
  },
  {
    id: "ideographic-space",
    category: "invisible",
    label: "Ideographic space",
    description: "U+3000, the full-width space. Normal in Chinese/Japanese/Korean text, so only highlighted by default.",
    defaultMode: "highlight",
    display: "space",
    pattern: /\u3000/g,
    replace: " ",
  },
  {
    id: "unusual-line-breaks",
    category: "invisible",
    label: "Unusual line breaks",
    description: "LINE/PARAGRAPH SEPARATOR, NEXT LINE, vertical tab and form feed. Replaced with normal line breaks.",
    defaultMode: "clean",
    display: "badge",
    pattern: /[\u000B\u000C\u0085\u2028\u2029]/g,
    replace: (m) => (m === "\u2029" ? "\n\n" : "\n"),
  },
  {
    id: "control-chars",
    category: "invisible",
    label: "Control characters",
    description: "Non-printing C0/C1 control characters (tab, newline and carriage return are not included). Removed.",
    defaultMode: "clean",
    display: "badge",
    pattern: /[\u0000-\u0008\u000E-\u001F\u007F-\u0084\u0086-\u009F]/g,
    replace: "",
  },
  {
    id: "soft-hyphen",
    category: "invisible",
    label: "Soft hyphens",
    description: "U+00AD, an invisible hyphenation hint. Removed.",
    defaultMode: "clean",
    display: "badge",
    pattern: /\u00AD/g,
    replace: "",
  },
  {
    id: "bidi-controls",
    category: "invisible",
    label: "Bidirectional overrides",
    description:
      "Embedding, override and isolate controls (U+202A–202E, U+2066–2069) that can silently reorder how text is displayed. Removed.",
    defaultMode: "clean",
    display: "badge",
    pattern: /[\u202A-\u202E\u2066-\u2069]/g,
    replace: "",
  },
  {
    id: "direction-marks",
    category: "invisible",
    label: "Direction marks",
    description: "LRM, RLM and ARABIC LETTER MARK. Often meaningful in right-to-left text, so only highlighted by default.",
    defaultMode: "highlight",
    display: "badge",
    pattern: /[\u200E\u200F\u061C]/g,
    replace: "",
  },
  {
    id: "variation-selectors",
    category: "invisible",
    label: "Stray variation selectors",
    description:
      "Variation selectors that do not follow an emoji or a character that uses them. Long runs can hide data. Removed.",
    defaultMode: "clean",
    display: "badge",
    pattern: /[\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+/gu,
    spans(m, text) {
      let start = m.index;
      const end = start + m[0].length;
      const prev = prevCodePoint(text, start);
      if (prev !== undefined && !isVariationSelector(prev) && cpMatches(VS_BASE, prev)) {
        // The first selector legitimately belongs to the preceding character.
        start += m[0].codePointAt(0) > 0xffff ? 2 : 1;
      }
      return start < end ? [{ start, end, replacement: "" }] : [];
    },
  },
  {
    id: "tag-characters",
    category: "invisible",
    label: "Hidden tag characters",
    description:
      "Unicode tag characters (U+E0000–E007F) outside of flag emoji. They are invisible and can carry hidden text. Removed.",
    defaultMode: "clean",
    display: "badge",
    pattern: /[\u{E0000}-\u{E007F}]+/gu,
    spans(m, text) {
      const start = m.index;
      const end = start + m[0].length;
      // Subdivision flags such as 🏴󠁧󠁢󠁳󠁣󠁴󠁿 are U+1F3F4 + tags + CANCEL TAG.
      const isFlag = prevCodePoint(text, start) === 0x1f3f4 && m[0].endsWith("\u{E007F}") && m[0].length <= 16;
      return isFlag ? [] : [{ start, end, replacement: "" }];
    },
  },
  {
    id: "other-invisible",
    category: "invisible",
    label: "Other invisible characters",
    description:
      "Invisible math operators, fillers (Hangul filler, braille blank), object replacement and other invisible formatting characters. Removed.",
    defaultMode: "clean",
    display: "badge",
    // Explicit invisible fillers, plus any remaining format (Cf) character that
    // is not handled above and is not a visible/structural Cf (Arabic number
    // signs, Mongolian free variation selectors, etc.).
    pattern:
      /[\u034F\u115F\u1160\u17B4\u17B5\u2061-\u2064\u206A-\u206F\u3164\uFFA0\uFFF9-\uFFFC\u2800]|(?![\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF\u180E\u0600-\u0605\u06DD\u070F\u0890\u0891\u08E2\u180B-\u180D\u180F\u{110BD}\u{110CD}\u{E0000}-\u{E007F}])\p{Cf}/gu,
    replace: "",
  },
  {
    id: "replacement-char",
    category: "invisible",
    label: "Replacement character",
    description: "U+FFFD, a sign that text was damaged by an encoding error. Highlighted only by default.",
    defaultMode: "highlight",
    display: "glyph",
    pattern: /\uFFFD/g,
    replace: "",
  },

  // ── AI / formatting artifacts ────────────────────────────────────────────
  {
    id: "separator-lines",
    category: "ai",
    label: "Decorative separator lines",
    description:
      "Lines made only of repeated rule characters (---, ***, ═══, ───, ———). The line is emptied; the line break is kept.",
    defaultMode: "clean",
    display: "glyph",
    pattern: /^[ \t]*([-*_=~─━═—―⸺⸻•·◆◇])(?:[ \t]*\1){2,}[ \t]*$/gm,
    replace: "",
  },
  {
    id: "markdown-headings",
    category: "ai",
    label: "Markdown heading markers",
    description: "Leading #, ##, ### … followed by a space. The marker is removed; the heading text stays.",
    defaultMode: "clean",
    display: "glyph",
    pattern: /^[ \t]{0,3}#{1,6}[ \t]+(?=\S)/gm,
    replace: "",
  },
  {
    id: "markdown-bold",
    category: "ai",
    label: "Markdown bold markers",
    description: "The ** or __ around **bold text**. The markers are removed; the text stays.",
    defaultMode: "clean",
    display: "glyph",
    pattern: /\*\*(?=\S)([^\n]*?\S)\*\*|(?<![\p{L}\p{N}_])__(?=\S)([^\n]*?\S)__(?![\p{L}\p{N}_])/gu,
    spans(m) {
      const start = m.index;
      const end = start + m[0].length;
      return [
        { start, end: start + 2, replacement: "" },
        { start: end - 2, end, replacement: "" },
      ];
    },
  },
  {
    id: "bullets",
    category: "ai",
    label: "Bullet symbols",
    description: "•, ◦, ▪, ➤ and similar at the start of a line. Replaced with \"- \"; indentation is kept.",
    defaultMode: "clean",
    display: "glyph",
    pattern: /(?<=^[ \t]*)[•◦‣▪●○■►▸➤➢∙⁃][ \t]*/gm,
    replace: "- ",
  },
  {
    id: "em-dash",
    category: "ai",
    label: "Em dashes",
    description: "— and ―, with any spaces around them. Replaced with \" - \".",
    defaultMode: "clean",
    display: "glyph",
    pattern: /[ \t]*[—―][ \t]*/g,
    replace: (m, text, index) => {
      const left = atLineStart(text, index) ? "" : " ";
      const right = atLineEnd(text, index + m.length) ? "" : " ";
      return `${left}-${right}`;
    },
  },
  {
    id: "en-dash",
    category: "ai",
    label: "En dashes",
    description: "– (as in 2019–2024). Replaced with a hyphen.",
    defaultMode: "clean",
    display: "glyph",
    pattern: /–/g,
    replace: "-",
  },
  {
    id: "double-quotes",
    category: "ai",
    label: "Curly double quotes",
    description: "“ ” „ ‟. Replaced with a straight \". Word processors also produce these, so switch to Highlight to keep them.",
    defaultMode: "clean",
    display: "glyph",
    pattern: /[“”„‟]/g,
    replace: '"',
  },
  {
    id: "single-quotes",
    category: "ai",
    label: "Curly single quotes / apostrophes",
    description: "‘ ’ ‚ ‛. Replaced with a straight '.",
    defaultMode: "clean",
    display: "glyph",
    pattern: /[‘’‚‛]/g,
    replace: "'",
  },
  {
    id: "ellipsis",
    category: "ai",
    label: "Ellipsis character",
    description: "The single-character … ellipsis. Replaced with three periods.",
    defaultMode: "clean",
    display: "glyph",
    pattern: /…/g,
    replace: "...",
  },
  {
    id: "fancy-letters",
    category: "ai",
    label: "Styled math letters",
    description: "Mathematical bold/italic/script letters (𝐀𝐁𝐂, 𝘢𝘣𝘤) used as fake formatting. Replaced with plain letters.",
    defaultMode: "clean",
    display: "glyph",
    pattern: /[\u{1D400}-\u{1D7FF}]+/gu,
    replace: (m) => m.normalize("NFKC"),
  },
  {
    id: "arrows",
    category: "ai",
    label: "Arrows",
    description: "→ ← ⇒ ⟶ ➔ ➜. Highlighted only by default; cleaning turns them into ->, <- and =>.",
    defaultMode: "highlight",
    display: "glyph",
    pattern: /[→←⇒⟶⟵➔➜]/g,
    replace: (m) => (m === "⇒" ? "=>" : m === "←" || m === "⟵" ? "<-" : "->"),
  },
  {
    id: "multiple-spaces",
    category: "ai",
    label: "Multiple spaces between words",
    description:
      "Two or more spaces inside a line (indentation is not affected). Highlighted only by default, since spaces may be used for alignment.",
    defaultMode: "highlight",
    display: "space",
    pattern: /(?<=\S) {2,}(?=\S)/g,
    replace: " ",
  },
];

/** The default mode for every rule, keyed by rule id. */
export function defaultModes(rules = RULES) {
  return Object.fromEntries(rules.map((r) => [r.id, r.defaultMode]));
}
