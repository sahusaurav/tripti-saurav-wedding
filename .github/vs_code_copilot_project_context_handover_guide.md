# Wedding invitation: maintenance and handover

Start with the [README](../README.md) for local setup and publishing. This guide explains why the design and implementation work the way they do.

## Architecture at a glance

```text
public/
  index.html            Semantic page shell and social metadata
  css/
    tokens.css          Color, font, and phone-frame width tokens
    base.css            Shared controls, section layout, and reveal states
    cover.css           Cover photo, countdown, and GIF welcome
    sections.css        Event posters, sticky backdrop, gallery, RSVP, and venue
    overlays.css        Floating music control and photo modal
    device-frame.css    Phone-width frame shown on desktop/tablet screens
  js/
    core/               Phone-frame decision (loads synchronously in <head>)
    content/            English invitation configuration and Hindi translations
    features/           Countdown, background audio, and slideshow behavior
    ui/                 DOM rendering and data-copy bindings
    main.js             Initialization and invitation transitions
  images/               Cover, GIF, event posters, and gallery images
  audio/                Background track
server.js               Optional Express preview
test/                   Node checks for copy, assets, countdown, and phone frame
.github/workflows/      CI and manual GitHub Pages deployment
```

The browser first runs [the device-frame script](../public/js/core/device-frame.js) in `<head>`, then loads deferred scripts in dependency order: [English content](../public/js/content/invitation.js), [Hindi translations](../public/js/content/hindi.js), feature scripts, [renderer](../public/js/ui/render.js), then [initialization](../public/js/main.js). They share a small `WeddingApp` namespace so the page can also be opened from disk. `data-copy` binds text and `data-copy-attribute` binds accessibility labels. Bindings write plain text rather than HTML. The document title and social metadata are deliberate exceptions because preview crawlers may not execute scripts.

## The guest journey

The language switch updates the invitation in place. Keep [Hindi copy](../public/js/content/hindi.js) in sync with the English configuration; event translations are keyed by event ID and photo translations by filename. Hindi event descriptions appear beneath the unchanged English posters, while poster dates, times, and dress codes are omitted. External Google Forms and Maps pages are not translated by this switch.

0. **Always mobile.** On viewports wider than 600px, the top-level page becomes a host: it hides its own content and shows the same URL in a 430px-wide `<iframe>` (`--device-frame-width`). The framed copy detects it is embedded and runs normally, so phone media queries and units apply. Phones render directly with no frame.
1. **Cover.** Scrolling is locked until **Open!**. The countdown shows days, hours, and minutes until noon IST on February 2, 2027.
2. **Animated welcome.** **Open!** unlocks scrolling, requests music playback, and scrolls to the GIF. **Explore Events** enables 2.7 seconds after the GIF loads, with a timeout or error path. Audio failure doesn't block the invite.
3. **Festivities.** Exploring reveals the main page and starts the scroll observer. Reduced-motion preferences disable smooth scroll and reveal transitions.
4. **Gallery and RSVP.** Guests can browse eight photos using buttons, arrow keys, or horizontal swipes. Opening the slideshow moves focus inside; closing restores focus to the original photo. The RSVP button opens Google Forms in a separate tab.
5. **Venue and closing.** The venue pin and footer link open Anant Palace in Google Maps. The closing invitation is the last section before the footer.

## Design and content constraints

- Design only for phones. Don't add desktop-specific layouts; wide screens always use the phone frame. Change the frame width with `--device-frame-width` and the switch point with `PHONE_LAYOUT_MAX_WIDTH` in `core/device-frame.js`.
- Use ivory, sage green, and champagne gold for the interface; avoid maroon UI accents. Prefer existing design tokens and shared controls to one-off values.
- Keep the cover's hands visible above the monogram. Portrait and landscape use separate background sizing and positioning; changing `hero.jpg` requires checking both. Preserve the photo's fade into the card rather than adding blurred edges.
- The running photo is a viewport-height sticky backdrop behind festivities, gallery, and RSVP. End it before the venue. The cover and venue use their own treatments.
- Display full event posters at their natural 3:4 ratio. Their printed title, date, time, and dress code have HTML equivalents for assistive technology. If an event changes, update its configuration **and** the printed artwork. Plain illustrations can opt out of poster rendering with `imageMode: 'photo'`.
- Keep the two-column gallery on phones and preserve safe-area spacing for the floating music control. Restrict hover effects to devices with hover and a fine pointer.
- Use lowercase file names and exact casing in references. Windows can hide mismatches that break on GitHub Pages. Original and superseded uploads stay local; use optimized assets in the site.

## Current schedule (IST)

Mehendi takes place at the bride's home in Rajnandgaon; show that venue with the event details beneath its poster, without a street address or map link. All other events take place at Anant Palace.

| Event | Date | Start | Dress code |
| --- | --- | --- | --- |
| Mehendi | Jan 31, 2027 | 6:00 PM | Shades of green |
| Haldi Carnival | Feb 1, 2027 | 11:00 AM | Bright yellow |
| Sangeet | Feb 1, 2027 | 7:00 PM | Sparkle & shine |
| Baraat & Phere | Feb 2, 2027 | 10:00 AM onwards | Wrapped in tradition |
| Reception | Feb 2, 2027 | 7:00 PM | Indo-Western formal, with a touch of gold |

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Blank text or controls | Open the browser console for missing `data-copy` keys or script errors; run `npm test`. |
| Image works locally but not on Pages | Check exact path casing and confirm the image was committed, not ignored. |
| Music does not start | Use HTTP preview. Check whether the browser supports the format and allows playback after a tap; inspect the media request and console. |
| Wrong time appears in a poster | The artwork is not generated from config. Update the poster and its accessible schedule together. |
| WhatsApp shows the wrong thumbnail | Check the absolute `og:image` URL and the crawler's cached preview. |
| Desktop shows a stretched layout instead of the phone frame | Confirm `core/device-frame.js` loads in `<head>` without `defer` and `device-frame.css` is linked. |

Before publishing, review media permissions and confirm the live RSVP form is appropriate for a public portfolio. No workflow deploys on push.
