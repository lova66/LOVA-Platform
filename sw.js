const CACHE_NAME = 'lova-static-v67';
const APP_FILES = ['./', './index.html', './account.html', './account.css', './account.js', './auth-client.js', './auth-config.js', './styles.css', './app.js', './specialties.js', './project-serialization.js', './project-sync.js', './architecture-openscad.js', './architecture-suite.js', './interior-suite.js', './landscape-suite.js', './civil-suite.js', './graphic-suite.js', './branding-suite.js', './programming-suite.js', './webapp-suite.js', './health-suite.js', './science-suite.js', './mechanical-suite.js', './electrical-suite.js', './industrial-suite.js', './environment-suite.js', './product-suite.js', './furniture-suite.js', './fashion-suite.js', './photo-suite.js', './film-suite.js', './education-suite.js', './business-suite.js', './urban-suite.js', './arts-suite.js', './survey-suite.js', './agriculture-suite.js', './external-tools.js', './manifest.webmanifest', './icons/lova.svg'];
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
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
    }
    return response;
  })));
});
