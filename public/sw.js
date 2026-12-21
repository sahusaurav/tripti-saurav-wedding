const CACHE = 'wedding-static-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './css/tokens.css', './css/base.css', './css/cover.css', './css/sections.css', './css/overlays.css', './css/device-frame.css', './js/core/device-frame.js', './js/content/invitation.js', './js/features/countdown.js', './js/features/audio.js', './js/features/lightbox.js', './js/features/rsvp.js', './js/ui/render.js', './js/main.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).pathname.includes('/api/')) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('./index.html')));
    return;
  }
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
    if (response.ok && new URL(request.url).origin === self.location.origin) {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(request, copy));
    }
    return response;
  })));
});
