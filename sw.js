const CACHE_NAME = 'lova-static-v85';
const APP_FILES = ['./', './index.html', './entry.html', './styles.css', './redesign.css', './app.js', './specialties.js', './engines/cad-core.js', './engines/cad-project-adapter.js', './engines/chemistry-core.js', './engines/control-systems-core.js', './engines/geotechnical-core.js', './engines/statistics-core.js', './architecture-openscad.js', './architecture-suite.js', './interior-suite.js', './landscape-suite.js', './civil-suite.js', './graphic-suite.js', './branding-suite.js', './programming-suite.js', './webapp-suite.js', './health-suite.js', './science-suite.js', './mechanical-suite.js', './electrical-suite.js', './industrial-suite.js', './environment-suite.js', './product-suite.js', './furniture-suite.js', './fashion-suite.js', './photo-suite.js', './film-suite.js', './education-suite.js', './business-suite.js', './urban-suite.js', './arts-suite.js', './survey-suite.js', './agriculture-suite.js', './manifest.webmanifest', './icons/lova.svg', './icons/lova-symbol.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const isPage = event.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
    if (isPage) {
      try {
        const fresh = await fetch(event.request, {cache: 'no-store'});
        if (fresh.ok && fresh.type === 'basic') {
          const copy = fresh.clone();
          await caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return fresh;
      } catch {
        return (await caches.match(event.request)) || caches.match('./index.html');
      }
    }
    const cached = await caches.match(event.request);
    if (cached) return cached;
    const response = await fetch(event.request);
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
    }
    return response;
  })());
});
