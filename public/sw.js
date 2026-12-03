const CACHE = 'playgic-static-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;

  if (prefersNetwork(request, url)) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (isStaticAsset(request, url)) {
    event.respondWith(cacheFirst(request));
  }
});

function prefersNetwork(request, url) {
  if (request.mode === 'navigate' || request.destination === 'document') return true;
  if (request.destination === 'script' || request.destination === 'style') return true;
  return /\.(html|js|mjs|css)$/.test(url.pathname);
}

function isStaticAsset(request, url) {
  if (request.destination === 'image' || request.destination === 'font') return true;
  return /\.(svg|png|webp|ico|woff2?)$/.test(url.pathname) || url.pathname === '/favicon.svg';
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (response.ok && response.type === 'basic' && !response.redirected) {
      try {
        await cache.put(request, response.clone());
      } catch {
        /* 一部の応答は Cache Storage に置けない */
      }
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode !== 'navigate' && request.destination !== 'document') {
      return Response.error();
    }
    const home = await cache.match('/');
    if (home) return home;
    return new Response('オフラインです。接続できるときに、もう一度開いてください。', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === 'basic' && !response.redirected) {
    try {
      await cache.put(request, response.clone());
    } catch {
      /* 置けない応答はそのまま返す */
    }
  }
  return response;
}
