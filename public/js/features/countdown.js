/**
 * @file Countdown — keeps the cover's days / hours / minutes boxes up to date.
 */
window.WeddingApp = window.WeddingApp || {};

/**
 * Starts a once-per-second countdown toward the target moment.
 *
 * @param {string} targetIso - Target date-time in ISO 8601 format (with offset).
 * @param {{ days: HTMLElement, hours: HTMLElement, minutes: HTMLElement }} elements
 *   Elements that display each unit.
 * @returns {number} Interval id, so callers can stop the countdown if needed.
 * @throws {Error} When the target date cannot be parsed.
 */
window.WeddingApp.initCountdown = function initCountdown(targetIso, elements) {
  const targetMs = new Date(targetIso).getTime();
  if (!Number.isFinite(targetMs)) {
    throw new Error('Invalid invitation countdown date.');
  }

  // Recalculate from the clock on each tick so background-tab throttling cannot cause drift.
  function tick() {
    // Clamp at zero so the cover shows 00 / 00 / 00 once the wedding has begun.
    const diff = Math.max(0, targetMs - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);

    // Two-digit values keep the three boxes visually balanced.
    elements.days.textContent = String(days).padStart(2, '0');
    elements.hours.textContent = String(hours).padStart(2, '0');
    elements.minutes.textContent = String(minutes).padStart(2, '0');
  }

  // Paint immediately so the cover never shows empty boxes.
  tick();
  return setInterval(tick, 1000);
};
