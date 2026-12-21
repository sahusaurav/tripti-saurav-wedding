/**
 * @file Invitation content — the single source of truth for everything guests read.
 *
 * Edit this file to change names, wording, the event schedule, photos, venue, or RSVP.
 * HTML elements reference copy through `data-copy="group.key"` attributes, and the
 * renderer (ui/render.js) builds event cards, the gallery, venue, and RSVP from the
 * data below. No guest-facing text is hard-coded in index.html.
 *
 * Exceptions: the <title> and social-preview <meta> tags stay in index.html because
 * link-preview crawlers (WhatsApp, iMessage, etc.) read them without running JavaScript.
 */
window.WEDDING_CONFIG = {
  /** Empty for same-origin hosting; set to the API origin for static-site hosting. */
  apiBaseUrl: '',
  /** Moment the cover countdown reaches zero (ISO 8601, India Standard Time). */
  countdownTarget: '2027-02-02T12:00:00+05:30',

  /** Visible copy and accessible labels, grouped by page section. */
  copy: {
    /** Phone-width frame shown on desktop/tablet screens (core/device-frame.js). */
    deviceFrame: {
      title: 'Tripti & Saurav wedding invitation'
    },

    /** Locked cover card with names, dates, and countdown. */
    cover: {
      monogram: 'T&S',
      welcome: 'Together with our families',
      bride: 'Tripti',
      groom: 'Saurav',
      date: 'January 31 – February 2, 2027',
      days: 'Days',
      hours: 'Hours',
      minutes: 'Mins',
      venueLabel: 'Main venue:',
      open: 'Open!'
    },

    /** Animated GIF welcome shown after tapping "Open!". */
    intro: {
      label: 'Animated wedding welcome',
      imageAlt: 'Animated anime avatars of Tripti and Saurav',
      explore: 'Explore Events ↓'
    },

    /** Festivities section heading and event-card labels. */
    festivities: {
      eyebrow: 'Celebrate With Us',
      title: 'Wedding Festivities',
      description: 'The Sahu family warmly welcomes you to celebrate Tripti & Saurav. Please bless us with your gracious presence and make these festivities truly special.',
      /** Builds the "Chapter 01" label for cards without poster artwork. */
      chapterLabel: (number) => `Chapter ${number}`,
      dressCodeLabel: 'What to wear',
      venueLabel: 'Venue:'
    },

    /** Photo gallery heading and slideshow controls. */
    gallery: {
      eyebrow: 'Their Special Moments',
      title: 'Meet the Bride & Groom',
      description: 'Tap any photo to browse the slideshow.',
      /** Accessible name for each gallery photo button. */
      photoLabel: (number, caption) => `Open photo ${number}: ${caption}`,
      slideshowLabel: 'Photo slideshow',
      close: 'Close slideshow',
      previous: 'Previous photo',
      next: 'Next photo'
    },

    /** RSVP call to action. */
    rsvp: {
      eyebrow: 'We Hope You Join Us',
      title: 'Kindly RSVP',
      description: 'Please let us know which celebrations you’ll be joining so we can plan everything warmly for you. Your edit code lets you update your response later.'
    },

    /** Venue card and map links. */
    venue: {
      eyebrow: 'Where to Find Us',
      title: 'Main Wedding Venue',
      description: 'Haldi, Sangeet, Baraat & Phere, and Reception take place at Anant Palace. Mehendi is at the bride’s home in Rajnandgaon.',
      pinLabel: 'Open Anant Palace in Google Maps',
      mapsLink: 'Open Anant Palace in Google Maps'
    },

    /** Closing invitation and footer. */
    closing: {
      title: 'Join Us for Our Wedding',
      description: 'We warmly invite you to celebrate our wedding and bless us with your presence as we begin our life together.',
      signature: 'With love, Tripti & Saurav',
      names: 'Tripti & Saurav',
      footer: 'Made with love • Jan 31 – Feb 2, 2027'
    },

    /** Floating background-music toggle. */
    music: {
      label: 'Toggle background music',
      play: 'Play Music',
      pause: 'Pause Music'
    }
  },

  /** Background track; playback starts only after the guest taps "Open!". */
  audio: {
    src: './audio/wedding-song.mp3',
    volume: 0.6
  },

  /** Animated welcome GIF and how long guests watch it before exploring. */
  avatarGif: {
    src: './images/couple-avatar.gif',
    webpSrc: './images/couple-avatar.webp',
    exploreDelayMs: 2700 // 2.7s after the GIF loads before enabling "Explore Events"
  },

  /**
   * Event schedule, in display order.
   * Posters are complete card artwork shown uncropped (3:4). Their printed date, time,
   * and dress code are duplicated here for screen readers — update both together.
   * Set `imageMode: 'photo'` to show a plain image inside a decorated card instead.
   */
  events: [
    {
      id: 'mehendi',
      title: 'Mehendi',
      location: 'Bride’s home, Rajnandgaon',
      date: '2027-01-31',
      time: '6:00 PM onwards',
      dressCode: 'Shades of green',
      image: './images/mehendi-poster.webp',
      imageFallback: './images/mehendi-poster.jpg',
      imageAlt: 'Watercolor illustration of Tripti and Saurav in green outfits at their Mehendi, with henna, greenery, and lanterns',
      description: 'An evening of henna, music, laughter, and vibrant hues of emerald, sage, and mint.'
    },
    {
      id: 'haldi',
      title: 'Haldi Carnival',
      date: '2027-02-01',
      time: '11:00 AM onwards',
      dressCode: 'Anything yellow, the brighter the better',
      image: './images/haldi-poster.webp',
      imageFallback: './images/haldi-poster.jpg',
      imageAlt: 'Watercolor Haldi Carnival poster showing Tripti and Saurav with turmeric, marigolds, and festive drapes',
      description: 'Celebrate Haldi with turmeric, marigolds, and carnival fun.'
    },
    {
      id: 'sangeet',
      title: 'Sangeet',
      date: '2027-02-01',
      time: '7:00 PM onwards',
      dressCode: 'Sparkle & shine',
      image: './images/sangeet-poster.webp',
      imageFallback: './images/sangeet-poster.jpg',
      imageAlt: 'Sangeet Night poster showing Tripti and Saurav dancing under colorful stage lights',
      description: 'A glamorous night of performances, mocktails, and dancing under the lights.'
    },
    {
      id: 'wedding',
      title: 'Baraat & Phere',
      date: '2027-02-02',
      time: '10:00 AM onwards',
      dressCode: 'Wrapped in tradition',
      image: './images/baraat-phere-poster.webp',
      imageFallback: './images/baraat-phere-poster.jpg',
      imageAlt: 'Baraat & Phere poster showing Tripti and Saurav holding hands beside the sacred fire',
      description: 'Join us to celebrate the Baraat and Phere together.'
    },
    {
      id: 'reception',
      title: 'Reception',
      date: '2027-02-02',
      time: '7:00 PM onwards',
      dressCode: 'Indo-Western formal, with a touch of gold',
      image: './images/reception-poster.webp',
      imageFallback: './images/reception-poster.jpg',
      imageAlt: 'Reception poster showing Tripti and Saurav in formal attire',
      description: 'Celebrate the newlyweds with dinner, toasts, and a warm evening together.'
    }
  ],

  /** Main venue used by the cover banner, venue card, and footer map link. */
  venue: {
    name: 'Anant Palace',
    address: 'G.E Road, Rajnandgaon',
    mapsUrl: 'https://maps.app.goo.gl/Lb5ibFzgSbaqkqu16'
  },

  /** Gallery photos in display order (optimized copies; originals stay local). */
  photos: [
    { src: './images/photo-01.webp', fallbackSrc: './images/photo-01.jpg', alt: 'Tripti and Saurav sharing a quiet moment beneath ornate sandstone arches', caption: 'A quiet moment together' },
    { src: './images/photo-02.webp', fallbackSrc: './images/photo-02.jpg', alt: 'Tripti and Saurav holding hands beneath an ornate arch as flower petals fall', caption: 'Under the wedding arch' },
    { src: './images/photo-03.webp', fallbackSrc: './images/photo-03.jpg', alt: 'Portrait of Saurav in a black embroidered sherwani', caption: 'A moment in the spotlight' },
    { src: './images/photo-04.webp', fallbackSrc: './images/photo-04.jpg', alt: 'Tripti seated beside Saurav in a black sherwani, both smiling', caption: 'A golden evening together' },
    { src: './images/photo-05.webp', fallbackSrc: './images/photo-05.jpg', alt: 'Tripti and Saurav reading together outdoors', caption: 'An afternoon together' },
    { src: './images/photo-06.webp', fallbackSrc: './images/photo-06.jpg', alt: 'Close-up portrait of Tripti and Saurav with sunflowers in the foreground', caption: 'Sunflower smiles' },
    { src: './images/photo-07.webp', fallbackSrc: './images/photo-07.jpg', alt: 'Saurav kneeling beside Tripti on a flower-filled stage amid fountains of light', caption: 'A moment to remember' },
    { src: './images/photo-08.webp', fallbackSrc: './images/photo-08.jpg', alt: 'Portrait of Tripti in a shimmering gold lehenga against a dark garden backdrop', caption: 'Radiant in the evening' }
  ],

};
