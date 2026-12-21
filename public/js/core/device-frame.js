/**
 * @file Device frame — keeps the invitation in its mobile layout on every screen.
 *
 * The invitation is designed for phones. On wider screens (desktop browsers, tablets,
 * landscape windows) the page becomes a lightweight "host" that renders the same
 * invitation inside a phone-width <iframe>. Inside that iframe the viewport really is
 * phone-sized, so every media query, `vw`/`svh` unit, and orientation rule behaves
 * exactly as it does on a phone — no duplicate desktop styles are needed.
 *
 * This script loads synchronously in <head> (before any styles paint) so the host can
 * hide the full-width page immediately and avoid a flash of the desktop layout.
 */
(function initDeviceFrame(window, document) {
  'use strict';

  // Shared namespace used by every script on the page (see main.js).
  const app = (window.WeddingApp = window.WeddingApp || {});

  /** Widest viewport (in CSS pixels) that still renders the invitation directly. */
  const PHONE_LAYOUT_MAX_WIDTH = 600;

  /** Class added to <html> while the page acts as the phone-frame host. */
  const HOST_CLASS = 'device-frame-host';

  /**
   * Decides whether this window should host the invitation in a phone-width frame.
   * Only a top-level window that is wider than a phone qualifies; the framed copy
   * (or any other embed) always renders the invitation itself, preventing recursion.
   *
   * @param {Window} win - Window to inspect.
   * @returns {boolean} True when the page should mount the phone frame.
   */
  app.shouldUseDeviceFrame = function shouldUseDeviceFrame(win) {
    let isTopLevel;
    try {
      isTopLevel = win.self === win.top;
    } catch {
      // Accessing a cross-origin parent throws, which also means we are embedded.
      isTopLevel = false;
    }
    return isTopLevel && win.matchMedia(`(min-width: ${PHONE_LAYOUT_MAX_WIDTH + 1}px)`).matches;
  };

  /** Evaluated once at load so the decision is stable for the whole visit. */
  app.isDeviceFrameHost = app.shouldUseDeviceFrame(window);

  if (app.isDeviceFrameHost) {
    // CSS (device-frame.css) hides the full-width page until the frame is mounted.
    document.documentElement.classList.add(HOST_CLASS);
  }

  /**
   * Replaces the host page's content with a phone-width iframe of the same invitation.
   *
   * @param {Document} doc - Host document.
   * @param {{ title: string }} copy - Accessible frame label from the content file.
   * @returns {HTMLIFrameElement} The mounted frame.
   */
  app.mountDeviceFrame = function mountDeviceFrame(doc, copy) {
    const frame = doc.createElement('iframe');
    frame.className = 'device-frame';
    frame.title = copy.title;
    // The framed page needs autoplay permission for music started by the "Open!" tap.
    frame.allow = 'autoplay; fullscreen';
    frame.src = doc.location.href;

    // The host never shows the cover, so it should not keep the cover's scroll lock.
    doc.documentElement.classList.remove('locked');
    doc.body.classList.remove('locked');
    doc.body.replaceChildren(frame);
    return frame;
  };
})(window, document);
