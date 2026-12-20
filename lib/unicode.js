// Small, dependency-free Unicode helpers: character names, short labels for
// badges, and a way to make whitespace visible.
//
// Browsers have no built-in Unicode name database, so this table only covers
// the characters our detection rules care about. Anything else falls back to
// its code point ("U+XXXX").

const CHAR_INFO = {
  // Control / line-break characters
  0x000b: ["LINE TABULATION (vertical tab)", "VT"],
  0x000c: ["FORM FEED", "FF"],
  0x0085: ["NEXT LINE", "NEL"],
  0x2028: ["LINE SEPARATOR", "LSEP"],
  0x2029: ["PARAGRAPH SEPARATOR", "PSEP"],

  // Unusual spaces
  0x00a0: ["NO-BREAK SPACE", "NBSP"],
  0x1680: ["OGHAM SPACE MARK", "OGSP"],
  0x2000: ["EN QUAD", "NQSP"],
  0x2001: ["EM QUAD", "MQSP"],
  0x2002: ["EN SPACE", "ENSP"],
  0x2003: ["EM SPACE", "EMSP"],
  0x2004: ["THREE-PER-EM SPACE", "3/MSP"],
  0x2005: ["FOUR-PER-EM SPACE", "4/MSP"],
  0x2006: ["SIX-PER-EM SPACE", "6/MSP"],
  0x2007: ["FIGURE SPACE", "FSP"],
  0x2008: ["PUNCTUATION SPACE", "PUNCSP"],
  0x2009: ["THIN SPACE", "THSP"],
  0x200a: ["HAIR SPACE", "HSP"],
  0x202f: ["NARROW NO-BREAK SPACE", "NNBSP"],
  0x205f: ["MEDIUM MATHEMATICAL SPACE", "MMSP"],
  0x3000: ["IDEOGRAPHIC SPACE", "IDSP"],

  // Zero-width and joiners
  0x200b: ["ZERO WIDTH SPACE", "ZWSP"],
  0x200c: ["ZERO WIDTH NON-JOINER", "ZWNJ"],
  0x200d: ["ZERO WIDTH JOINER", "ZWJ"],
  0x2060: ["WORD JOINER", "WJ"],
  0x180e: ["MONGOLIAN VOWEL SEPARATOR", "MVS"],
  0xfeff: ["ZERO WIDTH NO-BREAK SPACE / BYTE ORDER MARK", "BOM"],
  0x00ad: ["SOFT HYPHEN", "SHY"],

  // Bidirectional controls
  0x200e: ["LEFT-TO-RIGHT MARK", "LRM"],
  0x200f: ["RIGHT-TO-LEFT MARK", "RLM"],
  0x061c: ["ARABIC LETTER MARK", "ALM"],
  0x202a: ["LEFT-TO-RIGHT EMBEDDING", "LRE"],
  0x202b: ["RIGHT-TO-LEFT EMBEDDING", "RLE"],
  0x202c: ["POP DIRECTIONAL FORMATTING", "PDF"],
  0x202d: ["LEFT-TO-RIGHT OVERRIDE", "LRO"],
  0x202e: ["RIGHT-TO-LEFT OVERRIDE", "RLO"],
  0x2066: ["LEFT-TO-RIGHT ISOLATE", "LRI"],
  0x2067: ["RIGHT-TO-LEFT ISOLATE", "RLI"],
  0x2068: ["FIRST STRONG ISOLATE", "FSI"],
  0x2069: ["POP DIRECTIONAL ISOLATE", "PDI"],

  // Other invisible / filler characters
  0x034f: ["COMBINING GRAPHEME JOINER", "CGJ"],
  0x115f: ["HANGUL CHOSEONG FILLER", "HCF"],
  0x1160: ["HANGUL JUNGSEONG FILLER", "HJF"],
  0x3164: ["HANGUL FILLER", "HF"],
  0xffa0: ["HALFWIDTH HANGUL FILLER", "HHF"],
  0x2800: ["BRAILLE PATTERN BLANK", "BRBL"],
  0x17b4: ["KHMER VOWEL INHERENT AQ", "KIAQ"],
  0x17b5: ["KHMER VOWEL INHERENT AA", "KIAA"],
  0x2061: ["FUNCTION APPLICATION", "FA"],
  0x2062: ["INVISIBLE TIMES", "IT"],
  0x2063: ["INVISIBLE SEPARATOR", "IS"],
  0x2064: ["INVISIBLE PLUS", "IP"],
  0xfff9: ["INTERLINEAR ANNOTATION ANCHOR", "IAA"],
  0xfffa: ["INTERLINEAR ANNOTATION SEPARATOR", "IAS"],
  0xfffb: ["INTERLINEAR ANNOTATION TERMINATOR", "IAT"],
  0xfffc: ["OBJECT REPLACEMENT CHARACTER", "OBJ"],
  0xfffd: ["REPLACEMENT CHARACTER", "\uFFFD"],

  // Typographic punctuation
  0x2013: ["EN DASH", "\u2013"],
  0x2014: ["EM DASH", "\u2014"],
  0x2015: ["HORIZONTAL BAR", "\u2015"],
  0x2e3a: ["TWO-EM DASH", "\u2e3a"],
  0x2e3b: ["THREE-EM DASH", "\u2e3b"],
  0x2018: ["LEFT SINGLE QUOTATION MARK", "\u2018"],
  0x2019: ["RIGHT SINGLE QUOTATION MARK", "\u2019"],
  0x201a: ["SINGLE LOW-9 QUOTATION MARK", "\u201a"],
  0x201b: ["SINGLE HIGH-REVERSED-9 QUOTATION MARK", "\u201b"],
  0x201c: ["LEFT DOUBLE QUOTATION MARK", "\u201c"],
  0x201d: ["RIGHT DOUBLE QUOTATION MARK", "\u201d"],
  0x201e: ["DOUBLE LOW-9 QUOTATION MARK", "\u201e"],
  0x201f: ["DOUBLE HIGH-REVERSED-9 QUOTATION MARK", "\u201f"],
  0x2026: ["HORIZONTAL ELLIPSIS", "\u2026"],
  0x2022: ["BULLET", "\u2022"],
  0x2023: ["TRIANGULAR BULLET", "\u2023"],
  0x2043: ["HYPHEN BULLET", "\u2043"],
  0x2219: ["BULLET OPERATOR", "\u2219"],
  0x25e6: ["WHITE BULLET", "\u25e6"],
  0x25aa: ["BLACK SMALL SQUARE", "\u25aa"],
  0x25cf: ["BLACK CIRCLE", "\u25cf"],
  0x25cb: ["WHITE CIRCLE", "\u25cb"],
  0x25a0: ["BLACK SQUARE", "\u25a0"],
  0x25ba: ["BLACK RIGHT-POINTING POINTER", "\u25ba"],
  0x25b8: ["BLACK RIGHT-POINTING SMALL TRIANGLE", "\u25b8"],
  0x27a4: ["BLACK RIGHTWARDS ARROWHEAD", "\u27a4"],
  0x27a2: ["THREE-D TOP-LIGHTED RIGHTWARDS ARROWHEAD", "\u27a2"],
  0x2190: ["LEFTWARDS ARROW", "\u2190"],
  0x2192: ["RIGHTWARDS ARROW", "\u2192"],
  0x21d2: ["RIGHTWARDS DOUBLE ARROW", "\u21d2"],
  0x27f5: ["LONG LEFTWARDS ARROW", "\u27f5"],
  0x27f6: ["LONG RIGHTWARDS ARROW", "\u27f6"],
  0x2794: ["HEAVY WIDE-HEADED RIGHTWARDS ARROW", "\u2794"],
  0x279c: ["HEAVY ROUND-TIPPED RIGHTWARDS ARROW", "\u279c"],
  0x2500: ["BOX DRAWINGS LIGHT HORIZONTAL", "\u2500"],
  0x2501: ["BOX DRAWINGS HEAVY HORIZONTAL", "\u2501"],
  0x2550: ["BOX DRAWINGS DOUBLE HORIZONTAL", "\u2550"],
};

/** Format a code point as "U+XXXX". */
export function toHex(cp) {
  return "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
}

/** Human-readable Unicode name (or a descriptive fallback) for a code point. */
export function charName(cp) {
  const info = CHAR_INFO[cp];
  if (info) return info[0];
  if (cp >= 0xfe00 && cp <= 0xfe0f) return `VARIATION SELECTOR-${cp - 0xfe00 + 1}`;
  if (cp >= 0xe0100 && cp <= 0xe01ef) return `VARIATION SELECTOR-${cp - 0xe0100 + 17}`;
  if (cp >= 0xe0000 && cp <= 0xe007f) return "TAG CHARACTER";
  if (cp >= 0x206a && cp <= 0x206f) return "DEPRECATED FORMAT CHARACTER";
  if (cp >= 0x1d400 && cp <= 0x1d7ff) return "MATHEMATICAL ALPHANUMERIC SYMBOL";
  if (cp < 0x20 || (cp >= 0x7f && cp <= 0x9f)) return "CONTROL CHARACTER";
  if (cp === 0x20) return "SPACE";
  if (cp === 0x09) return "CHARACTER TABULATION (tab)";
  if (cp === 0x0a) return "LINE FEED (newline)";
  if (cp === 0x0d) return "CARRIAGE RETURN";
  return "CHARACTER";
}

/** Short label shown inside badges for invisible characters. */
export function charAbbr(cp) {
  const info = CHAR_INFO[cp];
  if (info) return info[1];
  if (cp >= 0xfe00 && cp <= 0xfe0f) return `VS${cp - 0xfe00 + 1}`;
  if (cp >= 0xe0100 && cp <= 0xe01ef) return `VS${cp - 0xe0100 + 17}`;
  if (cp >= 0xe0000 && cp <= 0xe007f) return "TAG";
  return toHex(cp);
}

/** Split a string into an array of code points (numbers). */
export function codePoints(str) {
  const out = [];
  for (const ch of str) out.push(ch.codePointAt(0));
  return out;
}

/** The code point that ends just before `index` (surrogate-pair aware). */
export function prevCodePoint(text, index) {
  if (index <= 0) return undefined;
  const low = text.charCodeAt(index - 1);
  if (low >= 0xdc00 && low <= 0xdfff && index >= 2) {
    const high = text.charCodeAt(index - 2);
    if (high >= 0xd800 && high <= 0xdbff) return text.codePointAt(index - 2);
  }
  return low;
}

/** The code point starting at `index`, or undefined at the end. */
export function nextCodePoint(text, index) {
  return index < text.length ? text.codePointAt(index) : undefined;
}

/**
 * Compact badge label for a run of characters: "ZWSP", "ZWSP×3",
 * or "ZWSP ZWJ" for mixed runs.
 */
export function badgeLabel(str) {
  const cps = codePoints(str);
  if (cps.length === 0) return "";
  const first = cps[0];
  if (cps.every((cp) => cp === first)) {
    return cps.length === 1 ? charAbbr(first) : `${charAbbr(first)}×${cps.length}`;
  }
  // Variation selectors and tag characters are usually long mixed runs.
  if (cps.every((cp) => (cp >= 0xfe00 && cp <= 0xfe0f) || (cp >= 0xe0100 && cp <= 0xe01ef))) {
    return `VS×${cps.length}`;
  }
  if (cps.every((cp) => cp >= 0xe0000 && cp <= 0xe007f)) return `TAG×${cps.length}`;
  const parts = cps.slice(0, 4).map(charAbbr);
  return cps.length > 4 ? `${parts.join(" ")} …+${cps.length - 4}` : parts.join(" ");
}

/** Multi-line description of a run of characters, for tooltips. */
export function describeRun(str, maxLines = 6) {
  const cps = codePoints(str);
  const lines = [];
  const seen = new Map();
  for (const cp of cps) seen.set(cp, (seen.get(cp) || 0) + 1);
  for (const [cp, count] of seen) {
    if (lines.length >= maxLines) {
      lines.push(`…and ${seen.size - maxLines} more distinct characters`);
      break;
    }
    lines.push(`${toHex(cp)} ${charName(cp)}${count > 1 ? ` ×${count}` : ""}`);
  }
  return lines.join("\n");
}

/**
 * Text hidden in Unicode tag characters (U+E0020–U+E007E map onto printable
 * ASCII). This is a known way to smuggle invisible instructions into text.
 */
export function decodeTagText(str) {
  let out = "";
  for (const cp of codePoints(str)) {
    if (cp >= 0xe0020 && cp <= 0xe007e) out += String.fromCharCode(cp - 0xe0000);
  }
  return out;
}

/**
 * Make whitespace visible: space → "·", tab → "→", newline → "↵" followed by a
 * real newline (so line structure survives), other spaces → "°".
 */
export function visualizeWhitespace(str) {
  let out = "";
  for (const ch of str) {
    if (ch === " ") out += "·";
    else if (ch === "\t") out += "→";
    else if (ch === "\n") out += "↵\n";
    else if (ch === "\r") out += "";
    else if (/\s/u.test(ch)) out += "°";
    else out += ch;
  }
  return out;
}
