import { CATEGORIES } from "../lib/rules.js";

/** Explains the highlight colours and styles. */
export default function Legend() {
  return (
    <ul className="legend" aria-label="Legend">
      <li>
        <span className="swatch swatch-normal">Aa</span>
        <span>
          <strong>Normal text</strong>: letters, punctuation, spaces, tabs and line breaks. Never changed.
        </span>
      </li>
      <li>
        <mark className="hl cat-invisible mode-clean disp-badge">ZWSP</mark>
        <span>
          <strong>{CATEGORIES.invisible.label}</strong>: hidden or non-printing characters, shown as labels.
        </span>
      </li>
      <li>
        <mark className="hl cat-ai mode-clean disp-glyph">—</mark>
        <span>
          <strong>{CATEGORIES.ai.label}</strong>: typographic and Markdown leftovers.
        </span>
      </li>
      <li>
        <span className="legend-pair">
          <mark className="hl cat-invisible mode-highlight disp-badge">LRM</mark>
          <mark className="hl cat-ai mode-highlight disp-glyph">→</mark>
        </span>
        <span>
          <strong>Dashed outline</strong>: detected but <em>kept</em>. Solid fill means it will be removed or replaced.
        </span>
      </li>
    </ul>
  );
}
