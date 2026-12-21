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

  // 1. Prepare content before enabling the cover controls.
  app.renderCopy(document, config.copy);
  const updateEventCopy = app.renderEvents(document.getElementById('events-timeline'), config.events, config.copy.festivities);

  const venueElements = {
    bannerEl: document.getElementById('venue-banner'),
    nameEl: document.getElementById('venue-name'),
    addressEl: document.getElementById('venue-address'),
    mapLinkEl: document.getElementById('venue-map-link'),
    iconLinkEl: document.getElementById('venue-icon-link')
  };
  app.renderVenue(config.venue, venueElements);

  const gallery = app.renderGallery(document.getElementById('gallery-grid'), config.photos, config.copy.gallery);

  const rsvpElements = {
    linkEl: document.getElementById('rsvp-link'),
    embedEl: document.getElementById('rsvp-embed')
  };
  app.renderRsvp(config.rsvp, rsvpElements);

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

  app.initLightbox(gallery.cards, {
    root: document.getElementById('lightbox'),
    imgEl: document.getElementById('lightbox-img'),
    captionEl: document.getElementById('lightbox-caption'),
    closeBtn: document.getElementById('lightbox-close'),
    prevBtn: document.getElementById('lightbox-prev'),
    nextBtn: document.getElementById('lightbox-next')
  });

  const languageToggle = document.getElementById('language-toggle');
  languageToggle.addEventListener('click', () => {
    const useHindi = document.documentElement.lang === 'en';
    const hindi = window.WEDDING_HINDI;
    const copy = useHindi ? hindi.copy : config.copy;
    document.documentElement.lang = useHindi ? 'hi' : 'en';
    languageToggle.lang = useHindi ? 'en' : 'hi';
    document.title = copy.pageTitle;
    app.renderCopy(document, copy);
    updateEventCopy(useHindi ? config.events.map(({ id }) => hindi.events[id]) : config.events,
      copy.festivities, useHindi ? 'hi-IN' : 'en-IN');
    gallery.updateCopy(useHindi ? config.photos.map(({ src }) => hindi.photos[src.split('/').pop()]) : config.photos, copy.gallery);
    app.renderVenue(useHindi ? { ...config.venue, ...hindi.venue } : config.venue, venueElements);
    rsvpElements.linkEl.textContent = useHindi ? hindi.rsvp.buttonLabel : config.rsvp.buttonLabel;
    audio.updateCopy(copy.music);
  });
  languageToggle.hidden = false;

  // 3. Opening sequence: cover → GIF welcome → festivities.
  const avatarIntro = document.getElementById('avatar-intro');
  const avatarFigure = document.getElementById('avatar-figure');
  const avatarGif = document.getElementById('avatar-gif');
  const openBtn = document.getElementById('open-btn');
  const exploreBtn = document.getElementById('explore-btn');
  const invitationContent = document.getElementById('invitation-content');
  const eventsSection = document.getElementById('events');
  const eventsContent = document.getElementById('events-content');
  const musicToggle = document.getElementById('music-toggle');

  const { src: gifSrc, exploreDelayMs } = config.avatarGif;

  /** Extra time allowed for a slow GIF download before "Explore Events" unlocks anyway. */
  const GIF_LOAD_GRACE_MS = 4000;

  let enableTimer = null;
  let fallbackTimer = null;

  // Preload into browser cache so the GIF renders quickly when "Open!" is tapped
  const preloadGif = new Image();
  preloadGif.src = gifSrc;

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
      // If the GIF fails, hide its frame and let guests continue straight away.
      avatarGif.addEventListener('error', () => {
        avatarFigure.hidden = true;
        enableExplore();
      }, { once: true });

      // Cap the wait even if the GIF stalls on a slow connection.
      fallbackTimer = setTimeout(enableExplore, exploreDelayMs + GIF_LOAD_GRACE_MS);
      avatarGif.src = gifSrc;
      // A cached GIF may already be complete, in which case no load event fires.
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
