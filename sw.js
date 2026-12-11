const CACHE = 'umbra-produktguide-v1';
const SCOPE = self.registration.scope;
const FILES = ['./', './index.html', './umbra-ikon.png'];
const PAGES = new Set(FILES.slice(0, 2).map(file => new URL(file, SCOPE).pathname));
const ICON = new URL('./umbra-ikon.png', SCOPE);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map(file => new Request(new URL(file, SCOPE), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await caches.delete('umbra-kassett-v1');
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== ICON.origin) return;

  const isPage = request.mode === 'navigate' && PAGES.has(url.pathname);
  const isIcon = url.pathname === ICON.pathname;
  if (!isPage && !isIcon) return;

  const key = isPage ? new URL('./index.html', SCOPE).href : ICON.href;
  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(request, { cache: 'no-cache' });
    } catch {
      const cache = await caches.open(CACHE);
      return (await cache.match(key)) || Response.error();
    }

    if (response.ok) {
      try {
        const cache = await caches.open(CACHE);
        await cache.put(key, response.clone());
      } catch {
        // The network response is still usable if caching fails.
      }
    }
    return response;
  })());
});
