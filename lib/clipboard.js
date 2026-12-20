// Copy plain text to the clipboard, preserving every newline, tab and space.
//
// Uses the async Clipboard API when available (HTTPS / localhost) and falls
// back to a hidden <textarea> + execCommand("copy") otherwise. Both paths copy
// the string as text/plain, never the highlighted HTML.
//
// `env` is injectable so the logic can be unit-tested without a browser.

export async function copyText(text, env = globalThis) {
  const nav = env.navigator;
  if (nav?.clipboard?.writeText && env.isSecureContext !== false) {
    try {
      await nav.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied or unfocused document: try the fallback below.
    }
  }
  return legacyCopy(text, env.document);
}

function legacyCopy(text, doc) {
  if (!doc?.createElement || !doc.body) return false;
  const ta = doc.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.top = "0";
  ta.style.left = "0";
  ta.style.opacity = "0";
  doc.body.appendChild(ta);
  try {
    ta.select();
    ta.setSelectionRange?.(0, text.length);
    return doc.execCommand("copy") === true;
  } catch {
    return false;
  } finally {
    doc.body.removeChild(ta);
  }
}
