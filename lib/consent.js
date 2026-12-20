// The visitor's analytics choice.
//
// Only the choice itself ("granted" or "denied") is remembered, in
// localStorage, so the banner doesn't reappear on every visit. Storing a
// consent decision is "strictly necessary" and needs no consent of its own.
// No cookies are used. Pasted text is never stored anywhere.
//
// Browser privacy signals (Global Privacy Control, Do Not Track) count as
// "denied" unless the visitor explicitly opts in.

// v2: earlier "denied" values may have been clicked automatically by
// cookie-banner blocking extensions, so everyone is asked once more.
export const CONSENT_KEY = "zjt-analytics-consent-v2";
const VALUES = new Set(["granted", "denied"]);

export function readConsent(storage) {
  try {
    const value = storage?.getItem(CONSENT_KEY);
    return VALUES.has(value) ? value : null;
  } catch {
    return null; // storage blocked (private mode, sandboxed iframe…)
  }
}

export function writeConsent(storage, value) {
  if (!VALUES.has(value)) throw new Error(`invalid consent value: ${value}`);
  try {
    storage?.setItem(CONSENT_KEY, value);
    return true;
  } catch {
    return false;
  }
}

export function hasPrivacySignal(nav) {
  return nav?.globalPrivacyControl === true || nav?.doNotTrack === "1" || nav?.doNotTrack === "yes";
}

/** "granted" | "denied" | null (null = not decided yet → show the banner). */
export function initialConsent(storage, nav) {
  const saved = readConsent(storage);
  if (saved) return saved;
  return hasPrivacySignal(nav) ? "denied" : null;
}
