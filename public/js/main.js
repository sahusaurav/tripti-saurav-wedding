/**
 * @file Entry point — renders content, starts features, and runs the opening sequence.
 *
 * Guest journey:
 *   1. Cover (scroll locked) with countdown → tap "Open!".
 *   2. Animated GIF welcome; music starts → "Explore Events" enables after a short delay.
 *   3. Festivities, gallery, RSVP, venue, and closing sections fade in while scrolling.
 *
 * Scripts share the `window.WeddingApp` namespace instead of ES modules so the
 * invitation also works when index.html is opened straight from disk (file://).
 */

// Always start at the cover; browsers would otherwise restore the previous scroll position.
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

document.addEventListener('DOMContentLoaded', () => {
  const config = window.WEDDING_CONFIG;
  const app = window.WeddingApp;

  // 0. Wide screens show the invitation inside a phone-width frame (core/device-frame.js).
  //    The framed copy runs everything below, so the host page stops here.
  if (app.isDeviceFrameHost) {
    app.mountDeviceFrame(document, config.copy.deviceFrame);
    return;
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((error) => console.error('Offline support could not be enabled:', error));
  }

  // 1. Prepare content before enabling the cover controls.
  app.renderCopy(document, config.copy);
  app.renderEvents(document.getElementById('events-timeline'), config.events, config.copy.festivities);

  app.renderVenue(config.venue, {
    bannerEl: document.getElementById('venue-banner'),
    nameEl: document.getElementById('venue-name'),
    addressEl: document.getElementById('venue-address'),
    mapLinkEl: document.getElementById('venue-map-link'),
    iconLinkEl: document.getElementById('venue-icon-link')
  });

  const photoCards = app.renderGallery(document.getElementById('gallery-grid'), config.photos, config.copy.gallery);

  app.initRsvp(document.getElementById('rsvp-form'), {
    feedback: document.getElementById('rsvp-feedback'),
    status: document.getElementById('rsvp-status'),
    tentativeField: document.getElementById('tentative-field'),
    confirmBy: document.getElementById('rsvp-confirm-by'),
    lookupCode: document.getElementById('rsvp-lookup-code'),
    lookupButton: document.getElementById('rsvp-lookup')
  });

  // 2. Initialize interactive modules
  app.initCountdown(config.countdownTarget, {
    days: document.getElementById('days'),
    hours: document.getElementById('hours'),
    minutes: document.getElementById('minutes')
  });

  const audio = app.initAudio(config.audio, config.copy.music, {
    audioEl: document.getElementById('bg-music'),
    toggleBtn: document.getElementById('music-toggle'),
    labelEl: document.getElementById('music-label')
  });

  app.initLightbox(photoCards, {
    root: document.getElementById('lightbox'),
    imgEl: document.getElementById('lightbox-img'),
    captionEl: document.getElementById('lightbox-caption'),
    closeBtn: document.getElementById('lightbox-close'),
    prevBtn: document.getElementById('lightbox-prev'),
    nextBtn: document.getElementById('lightbox-next')
  });

  // 3. Opening sequence: cover → GIF welcome → festivities.
  const avatarIntro = document.getElementById('avatar-intro');
  const avatarFigure = document.getElementById('avatar-figure');
  const avatarGif = document.getElementById('avatar-gif');
  const avatarWebpSource = document.getElementById('avatar-webp-source');
  const openBtn = document.getElementById('open-btn');
  const exploreBtn = document.getElementById('explore-btn');
  const invitationContent = document.getElementById('invitation-content');
  const eventsSection = document.getElementById('events');
  const eventsContent = document.getElementById('events-content');
  const musicToggle = document.getElementById('music-toggle');

  const { src: gifSrc, webpSrc, exploreDelayMs } = config.avatarGif;

  /** Extra time allowed for a slow GIF download before "Explore Events" unlocks anyway. */
  const GIF_LOAD_GRACE_MS = 4000;

  let enableTimer = null;
  let fallbackTimer = null;

  /** Unlocks "Explore Events" and cancels any pending timers. */
  function enableExplore() {
    clearTimeout(enableTimer);
    clearTimeout(fallbackTimer);
    exploreBtn.disabled = false;
  }

  /** Lets the GIF play for `exploreDelayMs` before unlocking (runs at most once). */
  function scheduleEnableExplore() {
    if (enableTimer !== null || !exploreBtn.disabled) return;
    enableTimer = setTimeout(enableExplore, exploreDelayMs);
  }

  /** Fades sections in as they scroll into view (instantly if unsupported). */
  function observeSections() {
    const sections = document.querySelectorAll('.reveal-section');
    if (!('IntersectionObserver' in window)) {
      sections.forEach((sec) => sec.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            // Each section animates once; stop watching it afterwards.
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  /** Moves focus and scrolls to a section, honoring reduced-motion preferences. */
  function goToSection(section) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  // "Open!": unlock scrolling, start music, and reveal the GIF welcome.
  openBtn.addEventListener('click', () => {
    // First tap only; later taps simply scroll back to the welcome.
    if (avatarIntro.hidden) {
      audio.play();
      musicToggle.hidden = false;
      avatarIntro.hidden = false;
      document.documentElement.classList.remove('locked');
      document.body.classList.remove('locked');

      avatarGif.addEventListener('load', scheduleEnableExplore, { once: true });
      let usingWebpAvatar = Boolean(webpSrc);
      avatarGif.addEventListener('error', () => {
        if (usingWebpAvatar) {
          usingWebpAvatar = false;
          avatarWebpSource.removeAttribute('srcset');
          avatarGif.src = gifSrc;
          return;
        }
        avatarFigure.hidden = true;
        enableExplore();
      });

      // Cap the wait even if the animated artwork stalls on a slow connection.
      fallbackTimer = setTimeout(enableExplore, exploreDelayMs + GIF_LOAD_GRACE_MS);
      if (webpSrc) avatarWebpSource.srcset = webpSrc;
      avatarGif.src = gifSrc;
      // A cached image may already be complete, in which case no load event fires.
      if (avatarGif.complete && avatarGif.naturalWidth > 0) {
        scheduleEnableExplore();
      }
    }

    goToSection(avatarIntro);
  });

  // "Explore Events": reveal the main invitation and scroll to the festivities.
  exploreBtn.addEventListener('click', () => {
    if (exploreBtn.disabled) return;

    if (invitationContent.hidden) {
      invitationContent.hidden = false;

      // Wait two frames so the browser paints the hidden state before fading in.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          invitationContent.classList.add('is-open');
          eventsContent.classList.add('is-visible');
          observeSections();
        });
      });
    }

    goToSection(eventsSection);
  });
});
