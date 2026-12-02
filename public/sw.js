const APP_CACHE = 'aptimetable-app-v2';
const DATA_CACHE = 'aptimetable-data-v2';
const FONT_CACHE = 'aptimetable-fonts-v1';
const VALID_CACHES = [APP_CACHE, DATA_CACHE, FONT_CACHE];

const APP_SHELL = ['./', './index.html', './favicon.png', './manifest.webmanifest'];
const TIMETABLE_CACHE_KEY = './__cached_weektimetable__.json';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !VALID_CACHES.includes(key)).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

function isTimetableRequest(url) {
  return (
    url.pathname.includes('/api/weektimetable') ||
    (url.hostname.includes('amazonaws.com') && url.pathname.includes('/open-ws/weektimetable'))
  );
}

function isGoogleFontRequest(url) {
  return url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 1. Network-first for navigation requests with cached app-shell fallback (supports ?tab=... shortcuts)
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigate(request));
    return;
  }

  // 2. Network-first with persistent device cache fallback for APU weekly timetable data
  if (isTimetableRequest(url)) {
    event.respondWith(handleTimetableData(request));
    return;
  }

  // 3. Stale-while-revalidate for Google Fonts so typography still works offline
  if (isGoogleFontRequest(url)) {
    event.respondWith(handleStaleWhileRevalidate(request, FONT_CACHE));
    return;
  }

  // 4. Stale-while-revalidate for same-origin static assets (JS/CSS bundles, icons, manifest)
  if (url.origin === self.location.origin) {
    event.respondWith(handleStaleWhileRevalidate(request, APP_CACHE));
  }
});

async function handleNavigate(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(APP_CACHE);
      cache.put('./index.html', response.clone());
    }
    return response;
  } catch {
    const cache = await caches.open(APP_CACHE);
    return (await cache.match('./index.html')) || (await cache.match('./'));
  }
}

async function handleTimetableData(request) {
  const cache = await caches.open(DATA_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(TIMETABLE_CACHE_KEY, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(TIMETABLE_CACHE_KEY);
    if (cached) return cached;
    throw new Error('Offline and no cached timetable response available');
  }
}

async function handleStaleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response && (response.status === 200 || response.type === 'opaque')) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => cached);

  return cached || networkPromise;
}
