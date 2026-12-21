/**
 * @file Background music — floating play/pause control for the invitation's song.
 */
window.WeddingApp = window.WeddingApp || {};

/**
 * Wires the <audio> element to the floating music toggle.
 *
 * @param {{ src: string, volume?: number }} audioConfig - Track location and volume (0–1).
 * @param {{ play: string, pause: string }} copy - Button labels from the content file.
 * @param {{ audioEl: HTMLAudioElement, toggleBtn: HTMLButtonElement, labelEl: HTMLElement }} elements
 * @returns {{ play: () => Promise<void> }} Lets the opening flow start music from a user tap.
 */
window.WeddingApp.initAudio = function initAudio(audioConfig, copy, elements) {
  const { audioEl, toggleBtn, labelEl } = elements;
  audioEl.src = audioConfig.src;
  audioEl.volume = audioConfig.volume ?? 0.6;

  /** Reflects the real playback state in the button's style, ARIA state, and label. */
  function syncUI() {
    const playing = !audioEl.paused;
    toggleBtn.classList.toggle('is-playing', playing);
    toggleBtn.setAttribute('aria-pressed', String(playing));
    labelEl.textContent = playing ? copy.pause : copy.play;
  }

  /** Attempts playback; browsers may refuse until the guest interacts with the page. */
  function play() {
    return audioEl.play().catch((error) => {
      // A blocked or unsupported track should not prevent opening the invitation.
      console.warn('Background music could not start:', error);
      syncUI();
    });
  }

  /** Switches between playing and paused when the floating button is tapped. */
  function toggle() {
    if (audioEl.paused) {
      play();
    } else {
      audioEl.pause();
    }
  }

  // Media events are the source of truth, so the UI stays correct however playback changes.
  audioEl.addEventListener('play', syncUI);
  audioEl.addEventListener('pause', syncUI);
  toggleBtn.addEventListener('click', toggle);

  // Stop background music politely when guest leaves the tab/browser or locks phone
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !audioEl.paused) {
      audioEl.pause();
    }
  });

  syncUI();
  return { play };
};
