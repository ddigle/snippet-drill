// Offline cache for the practice page. build.py replaces 25c1bd7d1a0b with a hash of the site files,
// so every rebuild installs a fresh copy and drops the old one.
const PREFIX = 'snippet-drill-';
const CACHE = PREFIX + '25c1bd7d1a0b';
const FONTS = PREFIX + 'fonts';
const CORE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'vendor/mathjax/tex-svg-full.js',
];
const PAGE_TIMEOUT_MS = 3000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE.map((u) => new Request(u, {cache: 'reload'}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  // Other github.io pages share this origin: only touch caches with our own prefix.
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith(PREFIX) && k !== CACHE && k !== FONTS)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// The page itself: network first so a new upload shows up at once; the cached copy when offline or slow.
function pageResponse(request) {
  return caches.open(CACHE).then((cache) => new Promise((resolve) => {
    let settled = false;
    const fallback = () => cache.match('index.html').then((hit) => hit || Response.error());
    const timer = setTimeout(() => {
      cache.match('index.html').then((hit) => { if (hit && !settled) { settled = true; resolve(hit); } });
    }, PAGE_TIMEOUT_MS);
    fetch(request)
      .then((res) => {
        if (res.ok) cache.put('index.html', res.clone());
        clearTimeout(timer);
        if (!settled) { settled = true; resolve(res); }
      })
      .catch(() => {
        clearTimeout(timer);
        if (!settled) { settled = true; resolve(fallback()); }
      });
  }));
}

// Web fonts: cache first; offline before the first visit the page falls back to system fonts.
function fontResponse(request) {
  // ignoreVary: Google Fonts varies on request headers that differ between a stylesheet load and fetch().
  return caches.open(FONTS).then((cache) => cache.match(request, {ignoreVary: true}).then((hit) => {
    if (hit) return hit;
    return fetch(request).then((res) => {
      if (res.ok) cache.put(request, res.clone());
      return res;
    });
  }));
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(fontResponse(request));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(pageResponse(request));
    return;
  }
  event.respondWith(caches.match(request).then((hit) => hit || fetch(request)));
});
