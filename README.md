# 💍 Tripti & Saurav — Digital Wedding Invitation

A mobile-first, interactive wedding invitation built from scratch with **plain HTML, CSS, and JavaScript** — no framework, no build step, no backend. Guests open an illustrated cover with a live countdown, watch an animated welcome, then explore the five wedding celebrations, a photo gallery, RSVP, and venue details.

> **Why it exists:** a printed card can't play music, count down to the big day, or link straight to Google Maps. This invitation does all of that from a single link shared on WhatsApp.

---

## ✨ Highlights

| Feature | What it does |
| --- | --- |
| **Always mobile** | Designed for phones. On desktops and tablets the invitation opens inside a centered phone-width frame, so every guest sees the same layout. |
| **Locked cover + countdown** | The page stays locked on the cover until **Open!** is tapped. A drift-free countdown shows days, hours, and minutes to the wedding. |
| **Guided opening** | **Open!** starts the music and reveals an animated GIF welcome; **Explore Events** unlocks after it plays. |
| **Event posters** | Five full-artwork posters (Mehendi → Reception) shown uncropped, with the schedule duplicated in hidden text for screen readers. |
| **Photo slideshow** | Accessible lightbox with tap, swipe, arrow keys, Escape, focus trapping, and focus return. |
| **Content-driven** | Invitation copy is kept in content files, separate from the HTML. |
| **English / हिन्दी** | Use the top-right switch to change the invitation text. Hindi event descriptions appear below the original posters; photos, music, and external links stay the same. |
| **Accessible & polite** | Semantic landmarks, ARIA labels, keyboard support, reduced-motion support, and music that isn't forcibly paused when the tab is hidden. |
| **Tested & automated** | Node's built-in test runner checks content bindings, asset paths, countdown math, and the phone-frame logic. GitHub Actions runs the tests on every push. |

## 🧭 The guest journey

```text
Cover (locked, countdown) ──Open!──▶ Animated welcome (music starts)
                                       │
                               Explore Events (after 2.7 s)
                                       ▼
   Festivities (5 posters) → Meet the Bride & Groom (gallery) → RSVP → Venue → Closing invitation
```

## 🛠️ Tech stack

- **HTML5** — semantic structure, `data-copy` attributes for text binding.
- **CSS3** — custom properties (design tokens), `clamp()` fluid type, safe-area insets, `svh` units, sticky backdrops.
- **Vanilla JavaScript (ES2020+)** — small feature modules sharing a `window.WeddingApp` namespace, so the site also works when opened straight from disk.
- **Node.js test runner** — zero-dependency automated checks.
- **GitHub Actions + GitHub Pages** — CI on every push; manual, opt-in deployment.
- **Express** *(optional)* — local HTTP preview only.

## 📁 Project structure

```text
tripti-saurav-wedding/
├── public/                       ← The deployable website (everything GitHub Pages serves)
│   ├── index.html                Page structure + social-preview metadata (no guest copy)
│   ├── css/
│   │   ├── tokens.css            Design tokens: colors, fonts, phone-frame width
│   │   ├── base.css              Reset, shared buttons, section layout, reveal animations
│   │   ├── cover.css             Cover card, countdown, animated GIF welcome
│   │   ├── sections.css          Event posters, gallery, RSVP, venue, footer
│   │   ├── overlays.css          Floating music toggle and photo slideshow
│   │   └── device-frame.css      Phone-width frame used on desktop/tablet screens
│   ├── js/
│   │   ├── core/device-frame.js  Decides when to show the phone frame (runs before paint)
│   │   ├── content/invitation.js ★ English copy, schedule, photos, venue, and RSVP settings
│   │   ├── content/hindi.js      Hindi translations and translated accessibility labels
│   │   ├── features/             countdown.js · audio.js · lightbox.js
│   │   ├── ui/render.js          Builds the page from the content file (no innerHTML)
│   │   └── main.js               Entry point: rendering, features, opening sequence
│   ├── images/                   Optimized posters, gallery photos, cover, GIF
│   └── audio/                    Background track
├── test/invitation.test.js       Automated checks (`npm test`)
├── server.js                     Optional local preview server
├── .github/
│   ├── workflows/pages.yml       CI checks + manual GitHub Pages deployment
│   └── vs_code_copilot_project_context_handover_guide.md   Maintenance guide
└── package.json
```

## 🚀 Run it locally

**Quickest:** double-click [`public/index.html`](public/index.html).

**Closer to real hosting** (recommended for testing music):

```sh
npm install     # one time — installs the optional Express preview server
npm start       # serves /public at http://localhost:3000
```

To see the true phone layout, narrow the browser window below 600 px or use your browser's device toolbar; wider windows show the phone frame.

## ✏️ Customize it

Invitation text and content are maintained in the content files: [`invitation.js`](public/js/content/invitation.js) for English and [`hindi.js`](public/js/content/hindi.js) for Hindi.

| I want to change… | Edit |
| --- | --- |
| Names, headings, button labels, any visible English text | `copy` in `invitation.js` |
| Hindi text and translated accessibility labels | `hindi.js` |
| Event date, time, dress code, English description | `events` in `invitation.js` **and** the poster image |
| Hindi event descriptions | `events` in `hindi.js` |
| Gallery photos and English captions | `photos` in `invitation.js` |
| Hindi photo captions and accessibility labels | `photos` in `hindi.js` |
| Venue or Google Maps link | `venue` in `invitation.js` |
| RSVP form link | `rsvp.formUrl` in `invitation.js` |
| Countdown target | `countdownTarget` in `invitation.js` |
| Colors, fonts, phone-frame width | [`public/css/tokens.css`](public/css/tokens.css) |
| Link-preview title, description, thumbnail | `<meta>` tags in [`public/index.html`](public/index.html) |

> ⚠️ Event posters are finished artwork and are never cropped. If an event's time or dress code changes, update the poster **and** its entry in `events` so screen-reader users get the same information.

## ✅ Testing

```sh
npm test
```

| Check | Why it matters |
| --- | --- |
| Every `data-copy` key resolves to text | No blank labels or buttons |
| Every referenced file exists with exact casing | Windows ignores case, GitHub Pages doesn't |
| Every script parses | Syntax errors are caught before deploy |
| External links use HTTPS | No mixed-content warnings |
| Countdown math and zero clamp | Correct numbers before and after the wedding |
| Phone-frame decision | Desktops get the frame; phones and the framed page don't |

Manual check before sharing: cover → welcome → events flow, music play/pause, slideshow (keyboard and swipe), RSVP and Maps links, on a real phone and a desktop browser.

## 🧠 Design decisions

- **Phone frame via `<iframe>` instead of desktop CSS.** Inside the frame the viewport *is* phone-sized, so all mobile media queries, `vw`/`svh` units, and orientation rules work unchanged — one layout to maintain, no desktop-specific bugs.
- **Namespace scripts instead of ES modules.** ES modules are blocked on `file://`; a shared `WeddingApp` namespace keeps the "double-click to open" workflow.
- **Text from config, written with `textContent`.** Content can't inject markup, and non-developers can edit wording safely.
- **Metadata stays in HTML.** WhatsApp and other link-preview crawlers don't run JavaScript.
- **Deploy is manual.** Pushes run tests but never publish personal photos automatically.

## 🌐 Publish to GitHub Pages

1. Review what will be committed with `git status --short`. Original and superseded uploads are excluded by [`.gitignore`](.gitignore).
2. Set `og:image` in `index.html` to the absolute HTTPS URL of the deployed image.
3. Push to GitHub and choose **GitHub Actions** under **Settings → Pages → Build and deployment**.
4. In **Actions**, run **Check invitation and deploy to Pages** on the default branch.
5. Open the live URL and check images, music, RSVP, Maps, and the WhatsApp preview.

## 📝 Notes

- The photographs, poster artwork, and music belong to their respective owners and are **not** covered by any license in this repository. Confirm you have permission before publishing them.
- The RSVP button links to a live Google Form.

For layout constraints, troubleshooting, and maintenance details, see the [handover guide](.github/vs_code_copilot_project_context_handover_guide.md).

---

Designed and built by **Saurav Sahu**.
