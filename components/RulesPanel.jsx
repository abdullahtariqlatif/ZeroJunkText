import { CATEGORIES, RULES } from "../lib/rules.js";

const MODE_LABELS = { clean: "Clean", highlight: "Highlight", off: "Off" };

/** Per-rule settings: clean (remove/replace), highlight only, or off. */
export default function RulesPanel({ modes, counts, onChange, onReset }) {
  return (
    <details className="rules">
      <summary>
        Detection rules <span className="muted">(choose what gets cleaned, only highlighted, or ignored)</span>
      </summary>
      <div className="rules-body">
        {Object.entries(CATEGORIES).map(([cat, info]) => (
          <section key={cat} className="rule-group">
            <h3>
              <span className={`dot cat-${cat}`} aria-hidden="true" /> {info.label}
            </h3>
            <p className="muted small">{info.description}</p>
            <ul>
              {RULES.filter((r) => r.category === cat).map((rule) => (
                <li key={rule.id} className="rule">
                  <div className="rule-text">
                    <span className="rule-label">
                      {rule.label}
                      {counts[rule.id] ? <span className="count">{counts[rule.id]}</span> : null}
                    </span>
                    <span className="muted small">{rule.description}</span>
                  </div>
                  <div className="segmented" role="radiogroup" aria-label={`${rule.label} mode`}>
                    {Object.entries(MODE_LABELS).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        role="radio"
                        aria-checked={modes[rule.id] === mode}
                        className={modes[rule.id] === mode ? "active" : ""}
                        onClick={() => onChange(rule.id, mode)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <button type="button" className="btn btn-ghost" onClick={onReset}>
          Reset to defaults
        </button>
      </div>
    </details>
  );
}
