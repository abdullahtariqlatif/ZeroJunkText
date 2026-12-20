"use client";

import { useEffect, useState } from "react";
import { initialConsent, writeConsent } from "../lib/consent.js";
import { createEngagementTimer, loadAnalytics, setAnalyticsEnabled, track } from "../lib/analytics.js";

const OPEN_EVENT = "zjt:open-consent";

/**
 * Shows the analytics consent banner and, only after "Allow", loads the
 * cookieless analytics script and reports visible time on the page.
 * Renders nothing at all when analytics isn't configured.
 */
export default function ConsentManager({ config }) {
  // undefined = not read yet (server render), null = undecided.
  const [consent, setConsent] = useState(undefined);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!config) return;
    const initial = initialConsent(window.localStorage, navigator);
    setConsent(initial);
    setOpen(initial === null);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, [config]);

  useEffect(() => {
    const granted = consent === "granted";
    setAnalyticsEnabled(granted);
    if (!granted || !config) return;
    loadAnalytics(config);

    // Time spent: only while the tab is visible. Reported when the visitor
    // leaves or switches tabs; Umami also derives visit duration from it.
    const timer = createEngagementTimer();
    let lastSent = 0;
    if (document.visibilityState === "visible") timer.start();
    const report = () => {
      timer.pause();
      const seconds = timer.seconds();
      if (seconds - lastSent >= 5) {
        lastSent = seconds;
        track("engaged", { seconds });
      }
    };
    const onVisibility = () => (document.visibilityState === "visible" ? timer.start() : report());
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", report);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", report);
    };
  }, [consent, config]);

  if (!config || !open) return null;

  const choose = (value, event) => {
    // Only a real person's click (or key press) counts. Extensions that
    // auto-click "reject" on banners send synthetic clicks; ignoring them
    // keeps the question in front of the visitor so they decide themselves.
    // Nothing is collected unless a person clicks "Allow".
    if (!event?.isTrusted) return;
    writeConsent(window.localStorage, value);
    setConsent(value);
    setOpen(false);
    // Withdrawing consent takes effect immediately: beforeSend() drops every
    // payload once analytics is disabled, even if the script already loaded.
  };

  return (
    <div className="zjt-ask" role="dialog" aria-live="polite" aria-label="Anonymous statistics">
      <p>
        <strong>Help improve ZeroJunkText?</strong> With your OK we count visits anonymously: pages viewed, time spent,
        country, device type and which buttons are used. <strong>No cookies, and your text is never collected.</strong>{" "}
        <a href="/privacy">Details</a>
      </p>
      <div className="actions">
        <button type="button" className="btn btn-ghost" onClick={(e) => choose("denied", e)}>
          No thanks
        </button>
        <button type="button" className="btn btn-primary" onClick={(e) => choose("granted", e)}>
          Allow
        </button>
      </div>
    </div>
  );
}

/** Footer link that reopens the banner so visitors can change their choice. */
export function ConsentSettingsButton() {
  return (
    <button type="button" className="linkish" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Analytics settings
    </button>
  );
}
