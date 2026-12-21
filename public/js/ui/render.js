/**
 * @file Rendering — turns the content file (content/invitation.js) into page markup.
 *
 * Every function writes text with `textContent` / attributes, never `innerHTML`,
 * so content can never inject markup or scripts.
 */
window.WeddingApp = window.WeddingApp || {};

/** Namespace required when creating inline SVG elements from JavaScript. */
const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Fills every `[data-copy]` element with text from the copy object.
 * `data-copy="cover.open"` reads `copy.cover.open`; adding
 * `data-copy-attribute="aria-label"` writes to that attribute instead of the text.
 *
 * @param {ParentNode} root - Element or document to search.
 * @param {object} copy - `WEDDING_CONFIG.copy`.
 * @throws {Error} When a key is missing, so typos surface immediately in tests.
 */
window.WeddingApp.renderCopy = function renderCopy(root, copy) {
  root.querySelectorAll('[data-copy]').forEach((node) => {
    const { copy: key, copyAttribute } = node.dataset;
    const value = key.split('.').reduce((group, part) => group?.[part], copy);
    if (typeof value !== 'string') throw new Error(`Missing invitation copy: ${key}`);
    if (copyAttribute) node.setAttribute(copyAttribute, value);
    else node.textContent = value;
  });
};

/**
 * Creates an HTML element with an optional class and text.
 * @param {string} tag
 * @param {string} [className]
 * @param {string} [text]
 * @returns {HTMLElement}
 */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Creates an SVG element with the given attributes.
 * @param {string} tag
 * @param {Record<string, string | number>} attrs
 * @returns {SVGElement}
 */
function svgEl(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

/** Decorative mandala shown until an event illustration is configured. */
function createMotif() {
  const svg = svgEl('svg', { class: 'event-motif', viewBox: '0 0 200 200', fill: 'none', stroke: 'currentColor', 'aria-hidden': 'true' });
  // Three concentric rings that get more opaque toward the center.
  [92, 70, 30].forEach((r, i) => {
    svg.appendChild(svgEl('circle', { cx: 100, cy: 100, r, 'stroke-width': 1.2, opacity: 0.35 + i * 0.15 }));
  });
  // Sixteen petals and dots spaced evenly around the circle (360° / 16 = 22.5°).
  for (let i = 0; i < 16; i += 1) {
    const angle = i * 22.5;
    svg.appendChild(svgEl('ellipse', { cx: 100, cy: 50, rx: 11, ry: 22, 'stroke-width': 1.4, opacity: 0.55, transform: `rotate(${angle} 100 100)` }));
    svg.appendChild(svgEl('circle', { cx: 100, cy: 14, r: 3, fill: 'currentColor', stroke: 'none', opacity: 0.6, transform: `rotate(${angle + 11.25} 100 100)` }));
  }
  svg.appendChild(svgEl('circle', { cx: 100, cy: 100, r: 9, fill: 'currentColor', stroke: 'none', opacity: 0.7 }));
  return svg;
}

/** Small clock icon placed before each event's start time. */
function createClockIcon() {
  const svg = svgEl('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'aria-hidden': 'true' });
  svg.append(svgEl('circle', { cx: 12, cy: 12, r: 9 }), svgEl('path', { d: 'M12 7v5l3 2' }));
  return svg;
}

/**
 * Renders one card per event.
 * Poster events show the full artwork with the schedule kept for screen readers;
 * other events get a decorated card with an awning, chapter label, and date badge.
 *
 * @param {HTMLElement} container - Element that receives the cards.
 * @param {object[]} events - `WEDDING_CONFIG.events`.
 * @param {object} copy - `WEDDING_CONFIG.copy.festivities`.
 * @returns A callback to update copy without replacing cards or artwork.
 */
window.WeddingApp.renderEvents = function renderEvents(container, events, copy) {
  const fragment = document.createDocumentFragment();
  const updateCards = [];
  // Format dates in IST at noon so no guest time zone can shift the displayed day.
  const dateParts = (iso, locale, options) => new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Kolkata', ...options })
    .format(new Date(`${iso}T12:00:00+05:30`));

  events.forEach((event, index) => {
    // Posters already carry the title and decorative frame.
    const hasPhoto = event.imageMode === 'photo';
    const hasPoster = Boolean(event.image && !hasPhoto);
    const card = el('article', `event-page reveal-section ${event.id}${hasPoster ? ' has-poster' : ''}`);
    card.setAttribute('aria-labelledby', `event-title-${event.id}`);

    // Scalloped awning across the top of decorated (non-poster) cards.
    const awning = el('div', 'event-awning');
    awning.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 11; i += 1) awning.appendChild(el('span'));

    const chapter = el('p', 'event-chapter');
    const title = el('h3', 'event-title');
    title.id = `event-title-${event.id}`;

    // Artwork: the configured image, or the mandala motif as a placeholder.
    const art = el('div', 'event-art');
    const img = event.image ? el('img') : null;
    if (img) {
      img.src = event.image;
      // Intrinsic size reserves space before the image loads, avoiding layout shift.
      img.width = event.imageWidth || 1080;
      img.height = event.imageHeight || 1440;
      img.loading = 'lazy';
      img.decoding = 'async';
      art.appendChild(img);
    } else {
      art.appendChild(createMotif());
    }

    // Date badge, start time, and dress code.
    const info = el('div', 'event-info');

    const date = el('time', 'event-date');
    date.dateTime = event.date;
    const month = el('span', 'event-date-month');
    const day = el('span', 'event-date-day');
    const weekday = el('span', 'event-date-weekday');
    date.append(month, day, weekday);

    const time = el('p', 'event-time');
    const startTime = el('span');
    time.append(createClockIcon(), startTime);

    const wear = el('p', 'event-wear');
    const wearLabel = el('span', 'event-wear-label');
    const wearText = el('span', 'event-wear-text');
    wear.append(wearLabel, wearText);

    info.append(date, time, wear);

    const details = el('p', 'event-details');
    const description = el('span');
    details.appendChild(description);
    const location = event.location ? el('span', 'event-location') : null;
    if (location) details.appendChild(location);

    if (hasPoster) card.append(art, title, info, details);
    else card.append(awning, chapter, title, art, info, details);
    fragment.appendChild(card);

    updateCards.push((translated, labels, locale) => {
      chapter.textContent = labels.chapterLabel(String(index + 1).padStart(2, '0'));
      title.textContent = translated.title;
      if (img) img.alt = translated.imageAlt;
      month.textContent = dateParts(event.date, locale, { month: 'short' });
      day.textContent = dateParts(event.date, locale, { day: 'numeric' });
      weekday.textContent = dateParts(event.date, locale, { weekday: 'long' });
      startTime.textContent = translated.time;
      wearLabel.textContent = labels.dressCodeLabel;
      wearText.textContent = translated.dressCode;
      description.textContent = translated.description;
      if (location) location.textContent = `${labels.venueLabel} ${translated.location}`;
    });
  });

  const updateCopy = (translations, labels, locale = 'en-IN') => {
    updateCards.forEach((update, index) => update(translations[index], labels, locale));
  };
  updateCopy(events, copy);
  // Single DOM write keeps rendering fast and avoids repeated layout.
  container.replaceChildren(fragment);
  return updateCopy;
};

/**
 * Fills the cover banner, venue card, and map links from the venue config.
 * @param {{ name: string, address: string, mapsUrl: string }} venue
 * @param {{ bannerEl: HTMLElement, nameEl: HTMLElement, addressEl: HTMLElement,
 *           mapLinkEl: HTMLAnchorElement, iconLinkEl: HTMLAnchorElement }} elements
 */
window.WeddingApp.renderVenue = function renderVenue(venue, elements) {
  elements.bannerEl.textContent = `${venue.name}, ${venue.address}`;
  elements.nameEl.textContent = venue.name;
  elements.addressEl.textContent = venue.address;
  elements.mapLinkEl.href = venue.mapsUrl;
  elements.iconLinkEl.href = venue.mapsUrl;
};

/**
 * Renders the photo grid. Each card is keyboard-focusable and opens the slideshow.
 *
 * @param {HTMLElement} container - Grid element.
 * @param {{ src: string, alt: string, caption: string }[]} photos - `WEDDING_CONFIG.photos`.
 * @param {object} copy - `WEDDING_CONFIG.copy.gallery`.
 * @returns Cards for the lightbox and a callback to update their text in place.
 */
window.WeddingApp.renderGallery = function renderGallery(container, photos, copy) {
  const fragment = document.createDocumentFragment();
  const cards = [];
  const updateCards = [];

  photos.forEach((photo, index) => {
    // The card behaves like a button so keyboard and screen-reader users can open it.
    const card = document.createElement('div');
    card.className = 'photo-card';
    card.setAttribute('role', 'button');
    card.tabIndex = 0;

    // Fixed-ratio frame crops photos consistently without distorting them.
    const frame = document.createElement('div');
    frame.className = 'photo-frame';

    const img = document.createElement('img');
    img.src = photo.src;
    img.loading = 'lazy';
    img.decoding = 'async';

    const caption = document.createElement('div');
    caption.className = 'photo-caption';

    frame.appendChild(img);
    card.append(frame, caption);
    fragment.appendChild(card);
    cards.push(card);
    updateCards.push((translated, labels) => {
      card.setAttribute('aria-label', labels.photoLabel(index + 1, translated.caption));
      img.alt = translated.alt;
      caption.textContent = translated.caption;
    });
  });

  const updateCopy = (translations, labels) => {
    updateCards.forEach((update, index) => update(translations[index], labels));
  };
  updateCopy(photos, copy);
  container.replaceChildren(fragment);
  return { cards, updateCopy };
};

/**
 * Points the RSVP button at the form, and optionally shows an inline embed.
 * @param {{ formUrl: string, buttonLabel: string, showEmbed: boolean, embedUrl: string | null }} rsvp
 * @param {{ linkEl: HTMLAnchorElement, embedEl: HTMLIFrameElement }} elements
 */
window.WeddingApp.renderRsvp = function renderRsvp(rsvp, elements) {
  elements.linkEl.href = rsvp.formUrl;
  elements.linkEl.textContent = rsvp.buttonLabel;

  if (rsvp.showEmbed && rsvp.embedUrl) {
    elements.embedEl.src = rsvp.embedUrl;
    elements.embedEl.hidden = false;
  } else {
    elements.embedEl.hidden = true;
  }
};
