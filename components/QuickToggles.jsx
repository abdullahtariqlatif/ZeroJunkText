import { QUICK_TOGGLES, isToggleOn } from "../lib/quick-toggles.js";

/** One-click switches for quotes, dashes and emoji. */
export default function QuickToggles({ modes, counts, onToggle }) {
  return (
    <div className="quick" role="group" aria-label="Quick options">
      <span className="quick-title">Quick options</span>
      {QUICK_TOGGLES.map((t) => {
        const on = isToggleOn(modes, t);
        const found = t.rules.reduce((n, id) => n + (counts[id] || 0), 0);
        return (
          <button
            key={t.id}
            type="button"
            className={`toggle${on ? " on" : ""}`}
            aria-pressed={on}
            onClick={() => onToggle(t, !on)}
            title={t.example}
          >
            <span className="switch" aria-hidden="true" />
            <span>
              {t.label}
              <span className="toggle-example">{t.example}</span>
            </span>
            {found > 0 && <span className="count">{found}</span>}
          </button>
        );
      })}
    </div>
  );
}
