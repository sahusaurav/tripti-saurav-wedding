# 💍 Tripti & Saurav — Digital Wedding Invitation

A mobile-first wedding invitation and logistics application built with **HTML, CSS, vanilla JavaScript, Express, SQLite, and Zod**. Guests open an illustrated cover with a live countdown, explore the celebrations and gallery, and submit or update a validated RSVP without leaving the invitation.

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
| **Content-driven** | Every visible word comes from one content file; the HTML contains no hard-coded guest text. |
| **Accessible & polite** | Semantic landmarks, ARIA labels, keyboard support, reduced-motion support, and music that pauses when the tab is hidden. |
| **Integrated RSVP** | Validated submissions, edit codes, event attendance, headcount, and travel details are stored in SQLite. |
| **Protected logistics** | A token-protected dashboard provides guest filters, event counts, tentative reminders, and CSV export. |
| **Tested & automated** | Node's built-in test runner covers content, the API, RSVP validation, idempotent edits, and CSV safety. GitHub Actions runs the tests on every push. |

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
- **Vanilla JavaScript (ES2020+)** — small feature modules sharing a `window.WeddingApp` namespace; the invitation layout opens from disk, while RSVP needs the API server.
- **Express + SQLite + Zod** — validated REST API, relational data, protected admin routes, and rate-limited RSVP creation.
- **Sharp + Playwright** — optimized WebP assets and mobile/desktop browser E2E coverage.
- **Node.js test runner** — unit and API integration coverage.
- **GitHub Actions + GitHub Pages** — CI on every push; manual, opt-in deployment.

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
│   │   ├── content/invitation.js ★ All text, schedule, photos, venue, and RSVP settings
│   │   ├── features/             countdown.js · audio.js · lightbox.js · rsvp.js
│   │   ├── ui/render.js          Builds the page from the content file (no innerHTML)
│   │   └── main.js               Entry point: rendering, features, opening sequence
│   ├── images/                   Optimized posters, gallery photos, cover, GIF
│   └── audio/                    Background track
├── api/                          Express routes, validation, SQLite access, and RSVP service
├── db/migrations/                Versioned relational schema and sync outbox
├── integrations/google-sheets/   HMAC-verified Apps Script receiver
├── public/admin/                 Protected logistics dashboard UI
├── test/                         Frontend and API checks (`npm test`)
├── server.js                     Full-stack app server
├── .github/
│   ├── workflows/pages.yml       CI checks + manual GitHub Pages deployment
│   └── vs_code_copilot_project_context_handover_guide.md   Maintenance guide
└── package.json
```

## 🚀 Run it locally

**Quickest:** double-click [`public/index.html`](public/index.html).

**Run the full-stack application** (Node.js 22.13+):

```sh
npm ci
cp .env.example .env
# Set ADMIN_API_TOKEN to a long random secret before sharing this app.
npm start       # invitation + API at http://localhost:3000; dashboard at /admin/
```

To load fake local dashboard data, set `DATABASE_PATH=./data/demo.sqlite` and run `npm run seed`; the seed script refuses to add demo records to a non-empty database. Never seed the live guest database.

## ✏️ Customize it

Most invitation copy and schedule edits happen in [`public/js/content/invitation.js`](public/js/content/invitation.js).

| I want to change… | Edit |
| --- | --- |
| Names, headings, button labels, any visible text | `copy` in `invitation.js` |
| Event date, time, dress code, description | `events` in `invitation.js` **and** the poster image |
| Gallery photos and captions | `photos` in `invitation.js` |
| Venue or Google Maps link | `venue` in `invitation.js` |
| RSVP API origin | `apiBaseUrl` in `invitation.js` (blank for same-origin hosting) |
| Countdown target | `countdownTarget` in `invitation.js` |
| Colors, fonts, phone-frame width | [`public/css/tokens.css`](public/css/tokens.css) |
| Link-preview title, description, thumbnail | `<meta>` tags in [`public/index.html`](public/index.html) |

> ⚠️ Event posters are finished artwork and are never cropped. If an event's time or dress code changes, update the poster **and** its entry in `events` so screen-reader users get the same information.

## ✅ Testing

```sh
npm test
npm run check
npm audit --omit=dev
```

`npm run optimize:assets` regenerates WebP images while keeping JPEG/GIF sources as fallbacks. The delivered WebP set is 3.88 MB vs. 14.68 MB of source assets (73.6% smaller); the animated welcome is WebP with the original GIF fallback. CI installs Chromium and runs the same browser journey tests with the API integration suite.

| Check | Why it matters |
| --- | --- |
| Every `data-copy` key resolves to text | No blank labels or buttons |
| Every referenced file exists with exact casing | Windows ignores case, GitHub Pages doesn't |
| Every script parses | Syntax errors are caught before deploy |
| External links use HTTPS | No mixed-content warnings |
| Countdown math and zero clamp | Correct numbers before and after the wedding |
| RSVP API and schema | Tentative date requirements, create/lookup/update, and protected routes |
| CSV export | Formula-injection escaping for spreadsheet applications |
| Playwright browser journeys | Mobile cover/open/gallery/RSVP edit flow, desktop phone frame, and no horizontal overflow |
| Optimized media | WebP decode and byte-size assertions against the retained JPEG/GIF fallbacks |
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
2. The GitHub Pages workflow hosts only static assets; Pages cannot run the Express API. For a live RSVP, deploy the Node app to a host with persistent disk storage (SQLite) and set the repository variable `WEDDING_API_BASE_URL` to that HTTPS API origin. The Pages workflow will not publish if the variable is missing.
3. Configure `ADMIN_API_TOKEN`, `DATABASE_PATH`, and (for a separate API origin) the exact invitation-site origin in `CORS_ORIGINS` on the API host.
4. Keep RSVP functionality private until the API host, durable backups, and administrator token are configured. The API must use HTTPS in production.
5. Update Open Graph URLs if the site is published on a different domain. The invitation defaults to `noindex, nofollow`.

## 📝 Notes

- The photographs, poster artwork, and music belong to their respective owners and are **not** covered by any license in this repository. Confirm you have permission before publishing them.
- The RSVP code is a bearer credential: guests should keep it private. Administrators need the server-side token to view guest contact and travel data.

## Full-stack architecture and operations

```mermaid
flowchart LR
  Guest[Invitation and RSVP form] -->|POST /api/rsvp| API[Express API]
  Guest -->|GET/PATCH lookup code| API
  API --> Validate[Strict Zod validation]
  Validate --> DB[(SQLite)]
  Admin[Admin dashboard] -->|Bearer token| API
  API -->|aggregates and CSV| Admin
  DB --> Outbox[Signed sync outbox]
  Outbox --> AppsScript[Google Apps Script]
  AppsScript --> Sheets[(Private family spreadsheet)]
```

- SQLite schema changes live in `db/migrations/`; set `DATABASE_PATH` to a persistent volume for hosted deployments. Back up the database securely.
- `POST /api/rsvp` is rate-limited by client IP in-process; production deployments with multiple instances should use a shared rate-limit store at the edge.
- API requests are same-origin by default. For static hosting with a separate API, set `apiBaseUrl` and allow only the public site origin in `CORS_ORIGINS`.
- Admin access is a server-side bearer token (`ADMIN_API_TOKEN`), never a client-side password. The dashboard does not persist the token in browser storage.
- Lookup codes are 128-bit random edit credentials. Treat them as private; anyone with a code can edit the associated RSVP.
- Reverse-proxy IP forwarding is disabled by default; set `TRUST_PROXY=1` only when the app is behind a trusted single proxy.
- The service worker caches static invitation assets and does not cache API responses or guest data. The RSVP form requires a network connection.
- Optional Sheets mirroring uses a signed SQLite outbox and the included Apps Script adapter. Configure its HTTPS URL and shared secret; RSVP create/update events are queued durably. Dispatch is operator-triggered with `npm run sync:sheets` (there is no automatic scheduler); run it to send/retry pending changes. Set the same secret in Apps Script Properties; the adapter upserts by lookup code and rejects expired or invalid signatures.
- Request observability emits structured, privacy-minimized logs and a token-protected operations metrics endpoint; external Sentry and analytics are not enabled.
- Session-cookie/OAuth auth, a hosted API/provider account, and automated external deployments still need explicit infrastructure configuration; GitHub Pages cannot serve the API.

### Enable the optional Google Sheets mirror

1. Create a Google Sheet and open its bound Apps Script project. Paste `integrations/google-sheets/Code.gs`.
2. In **Project Settings → Script Properties**, add `RSVP_SYNC_WEBHOOK_SECRET` with a randomly generated value of at least 32 characters.
3. Deploy the script as a web app that executes as the sheet owner. The endpoint must accept anonymous requests because the server verifies each request with the shared HMAC secret.
4. Configure `RSVP_SYNC_WEBHOOK_URL` and the same `RSVP_SYNC_WEBHOOK_SECRET` on the API host. The server writes only lookup-code references to its SQLite outbox; guest details are loaded and sent over HTTPS only during delivery.
5. Run `npm run sync:sheets` in the API environment after RSVP changes to dispatch due records. Failed deliveries remain queued with exponential backoff; run the command again when retries are due.

The webhook accepts only a valid HMAC-SHA256 signature with a five-minute timestamp window. Keep the spreadsheet private and rotate the shared secret in both services if it is exposed.

For layout constraints, troubleshooting, and maintenance details, see the [handover guide](.github/vs_code_copilot_project_context_handover_guide.md).

---

Designed and built by **Saurav Sahu**.
