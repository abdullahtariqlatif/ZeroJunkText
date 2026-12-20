"use client";

// The whole app. Text and results live in React memory only: never stored,
// never sent, so a reload starts fresh. The optional analytics calls below
// only ever send allowlisted counters (see lib/analytics.js), never text.

import { useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import { analyze, clean, summarize } from "../lib/analyzer.js";
import { defaultModes } from "../lib/rules.js";
import { copyText } from "../lib/clipboard.js";
import { setToggle } from "../lib/quick-toggles.js";
import { sizeBucket, track } from "../lib/analytics.js";
import QuickToggles from "./QuickToggles.jsx";
import HighlightedText from "./HighlightedText.jsx";
import Legend from "./Legend.jsx";
import RulesPanel from "./RulesPanel.jsx";

const EXAMPLE = [
  "## Quick Summary",
  "",
  "Here\u2019s the **key takeaway**\u2014the results look \u201cpromising\u201d\u2026",
  "",
  "\u2022 First point\u00A0with a non-breaking space",
  "    \u2022 Indented point with a hidden\u200Bzero-width space",
  "\u2022 Range: 2019\u20132024 \u2192 growth   ",
  "",
  "\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500",
  "",
  "Invisible tag text:\u{E0068}\u{E0069}\u{E0064}\u{E0064}\u{E0065}\u{E006E} see? \uFEFF",
  "Emoji are kept unless you pick \u201cRemove emoji\u201d: \u{1F680} \u{1F468}\u200D\u{1F469}\u200D\u{1F467} \u2764\uFE0F",
].join("\n");

export default function TextCleaner() {
  const [text, setText] = useState("");
  const [modes, setModes] = useState(defaultModes);
  const [outputView, setOutputView] = useState("clean");
  const [copyState, setCopyState] = useState("idle");
  const inputRef = useRef(null);
  const copyTimer = useRef(null);

  // Keep typing responsive on long documents: analysis runs on a deferred copy.
  const deferredText = useDeferredValue(text);
  const spans = useMemo(() => analyze(deferredText, modes), [deferredText, modes]);
  const cleaned = useMemo(() => clean(deferredText, spans), [deferredText, spans]);
  const summary = useMemo(() => summarize(spans), [spans]);
  const stale = deferredText !== text;

  const setMode = useCallback((id, mode) => {
    setModes((m) => ({ ...m, [id]: mode }));
    track("rule-change", { rule: id, mode });
  }, []);
  const resetModes = useCallback(() => setModes(defaultModes()), []);
  const handleToggle = useCallback((toggle, on) => {
    setModes((m) => setToggle(m, toggle, on));
    track("quick-toggle", { toggle: toggle.id, on });
  }, []);

  const showOutput = (view) => {
    setOutputView(view);
    track("output-view", { view });
  };

  const handlePaste = (e) => {
    // Only a coarse size bucket is ever reported, never the text.
    track("paste", { size: sizeBucket(e.clipboardData?.getData("text")?.length ?? 0) });
  };

  const handleClear = () => {
    track("clear", {});
    setText("");
    setCopyState("idle");
    inputRef.current?.focus();
  };

  const handleCopy = async () => {
    const ok = await copyText(cleaned);
    track("copy", { size: sizeBucket(cleaned.length), ok });
    setCopyState(ok ? "copied" : "failed");
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyState("idle"), 2500);
  };

  const charCount = (s) => [...s].length.toLocaleString();

  return (
    <>
      <div className="grid">
        {/* 1. Input */}
        <section className="panel" aria-labelledby="input-heading">
          <div className="panel-head">
            <h2 id="input-heading">
              <span className="step">1</span> Paste your text
            </h2>
            <div className="actions">
              {!text && (
                <button type="button" className="btn btn-ghost" onClick={() => {
                    setText(EXAMPLE);
                    track("example", {});
                  }}>
                  Try an example
                </button>
              )}
              <button type="button" className="btn btn-ghost" onClick={handleClear} disabled={!text}>
                Clear
              </button>
            </div>
          </div>
          <textarea
            ref={inputRef}
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onPaste={handlePaste}
            placeholder="Paste text here…"
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            data-gramm="false"
            aria-label="Text to analyze"
          />
          <p className="meta">{charCount(text)} characters</p>
        </section>

        {/* 2. Analysis */}
        <section className="panel" aria-labelledby="analysis-heading">
          <div className="panel-head">
            <h2 id="analysis-heading">
              <span className="step">2</span> What we found
            </h2>
            {text && (
              <p className="summary" aria-live="polite">
                <span className="chip cat-invisible">{summary.byCategory.invisible} invisible</span>
                <span className="chip cat-ai">{summary.byCategory.ai} artifacts</span>
              </p>
            )}
          </div>
          <div className={`view${stale ? " stale" : ""}`}>
            <HighlightedText
              text={deferredText}
              spans={spans}
              variant="analysis"
              emptyMessage="Your text will appear here with hidden characters and artifacts highlighted. Hover a highlight for details."
            />
          </div>
          <p className="meta">
            {text
              ? summary.total === 0
                ? "No unusual characters or artifacts found."
                : `${summary.cleaned} will be cleaned · ${summary.kept} highlighted only (kept)`
              : "\u00A0"}
          </p>
        </section>
      </div>

      <QuickToggles modes={modes} counts={summary.byRule} onToggle={handleToggle} />
      <Legend />
      <RulesPanel modes={modes} counts={summary.byRule} onChange={setMode} onReset={resetModes} />

      {/* 3. Output */}
      <section className="panel" aria-labelledby="output-heading">
        <div className="panel-head">
          <h2 id="output-heading">
            <span className="step">3</span> Cleaned text
          </h2>
          <div className="actions">
            <div className="segmented" role="tablist" aria-label="Output view">
              <button
                type="button"
                role="tab"
                aria-selected={outputView === "clean"}
                className={outputView === "clean" ? "active" : ""}
                onClick={() => showOutput("clean")}
              >
                Clean text
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={outputView === "changes"}
                className={outputView === "changes" ? "active" : ""}
                onClick={() => showOutput("changes")}
              >
                Show changes
              </button>
            </div>
            <button type="button" className="btn btn-primary" onClick={handleCopy} disabled={!cleaned}>
              {copyState === "copied" ? "Copied ✓" : copyState === "failed" ? "Copy failed" : "Copy cleaned text"}
            </button>
          </div>
        </div>

        {outputView === "clean" ? (
          <textarea
            className="input output"
            value={cleaned}
            readOnly
            spellCheck={false}
            placeholder="The cleaned text will appear here."
            aria-label="Cleaned text"
          />
        ) : (
          <div className="view">
            <HighlightedText
              text={deferredText}
              spans={spans}
              variant="diff"
              emptyMessage="Removed characters will be shown struck through, replacements in green."
            />
          </div>
        )}
        <p className="meta" aria-live="polite">
          {copyState === "failed"
            ? "Your browser blocked clipboard access. Select the text above and press Ctrl+C / ⌘C."
            : `${charCount(cleaned)} characters · line breaks, indentation and spacing are preserved`}
        </p>
      </section>
    </>
  );
}
