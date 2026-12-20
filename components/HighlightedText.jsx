import { memo } from "react";
import { segments } from "../lib/analyzer.js";
import SpanMark, { spanContent, showReplacement, spanTitle } from "./SpanMark.jsx";

/**
 * Read-only rendering of the text.
 *   variant="analysis": every detection highlighted by category.
 *   variant="diff": removed text struck through, replacements inserted.
 * Normal text is rendered verbatim with `white-space: pre-wrap`, so line
 * breaks, indentation and paragraph spacing look exactly like the input.
 */
function HighlightedText({ text, spans, variant = "analysis", emptyMessage }) {
  if (!text) return <p className="empty">{emptyMessage}</p>;

  return (
    <div className="textview" aria-label={variant === "diff" ? "Changes" : "Analysis"}>
      {segments(text, spans).map((seg, i) => {
        if (seg.type === "text") return seg.text;
        const s = seg.span;
        if (variant === "analysis") return <SpanMark key={i} span={s} />;
        if (s.mode !== "clean") return s.original;
        return (
          <span key={i} className="change" title={spanTitle(s)}>
            <del className={`disp-${s.display}`}>{spanContent(s)}</del>
            {s.replacement && <ins>{showReplacement(s.replacement)}</ins>}
          </span>
        );
      })}
    </div>
  );
}

export default memo(HighlightedText);
