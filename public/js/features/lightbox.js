/**
 * @file Photo slideshow — accessible lightbox for the gallery.
 *
 * Supports tap/click, Enter/Space on a focused photo, arrow keys, Escape, and
 * horizontal swipes. Focus is trapped inside the dialog while it is open and
 * returned to the originating photo when it closes.
 */
window.WeddingApp = window.WeddingApp || {};

/**
 * Connects gallery cards to the lightbox dialog.
 *
 * @param {HTMLElement[]} cards - Gallery cards created by renderGallery().
 * @param {{ root: HTMLElement, imgEl: HTMLImageElement, captionEl: HTMLElement,
 *           closeBtn: HTMLButtonElement, prevBtn: HTMLButtonElement, nextBtn: HTMLButtonElement }} elements
 * @returns {{ show: (index: number, triggerEl?: HTMLElement) => void, close: () => void }}
 */
window.WeddingApp.initLightbox = function initLightbox(cards, elements) {
  const { root, imgEl, captionEl, closeBtn, prevBtn, nextBtn } = elements;

  /** Minimum horizontal travel (px) that counts as a swipe. */
  const SWIPE_MIN_DISTANCE = 45;
  /** How much more horizontal than vertical a gesture must be to count as a swipe. */
  const SWIPE_DIRECTION_RATIO = 1.4;

  let currentIndex = 0;
  let lastTrigger = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchCount = 0;

  /** Prevents the page behind the dialog from scrolling while it is open. */
  function setScrollLock(locked) {
    document.documentElement.classList.toggle('lightbox-open', locked);
    document.body.classList.toggle('lightbox-open', locked);
  }

  /**
   * Opens (or advances) the slideshow at a photo index, wrapping around at either end.
   * @param {number} index - Photo to show; out-of-range values wrap.
   * @param {HTMLElement} [triggerEl] - Card that opened the dialog, for focus return.
   */
  function show(index, triggerEl) {
    if (!cards.length) return;
    if (triggerEl) lastTrigger = triggerEl;
    currentIndex = (index + cards.length) % cards.length;
    const card = cards[currentIndex];
    const img = card.querySelector('img');
    const caption = card.querySelector('.photo-caption');

    imgEl.src = img.currentSrc || img.src;
    imgEl.alt = img.alt;
    captionEl.textContent = `${caption.textContent} (${currentIndex + 1} / ${cards.length})`;
    root.hidden = false;
    setScrollLock(true);
    // Move focus into the dialog only when it first opens, not on every next/previous.
    if (triggerEl) closeBtn.focus({ preventScroll: true });
  }

  /** Hides the dialog and returns focus to the photo that opened it. */
  function close() {
    root.hidden = true;
    setScrollLock(false);
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus({ preventScroll: true });
    }
  }

  // Gallery cards act as buttons: click/tap or Enter/Space opens the slideshow.
  cards.forEach((card, index) => {
    card.addEventListener('click', () => show(index, card));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        show(index, card);
      }
    });
  });

  // Dialog buttons, plus closing when the dark backdrop itself is tapped.
  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => show(currentIndex - 1));
  nextBtn.addEventListener('click', () => show(currentIndex + 1));
  root.addEventListener('click', (e) => {
    if (e.target === root) close();
  });

  // Horizontal touch swipe (ignores pinch-zoom & mostly vertical gestures)
  root.addEventListener('touchstart', (e) => {
    touchCount = e.touches.length;
    if (touchCount === 1) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }
  }, { passive: true });

  root.addEventListener('touchend', (e) => {
    if (touchCount !== 1 || root.hidden) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;

    // Swiping left shows the next photo; swiping right shows the previous one.
    if (Math.abs(dx) >= SWIPE_MIN_DISTANCE && Math.abs(dx) > Math.abs(dy) * SWIPE_DIRECTION_RATIO) {
      show(currentIndex + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  // Keyboard shortcuts while the dialog is open.
  document.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(currentIndex - 1);
    if (e.key === 'ArrowRight') show(currentIndex + 1);
    if (e.key === 'Tab') {
      // Keep keyboard focus in the modal until it closes.
      const first = closeBtn;
      const last = nextBtn;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  return { show, close };
};
