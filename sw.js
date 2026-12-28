const CACHE_NAME = 'lova-static-v101';
const APP_FILES = ['./', './index.html', './entry.html', './styles.css', './redesign.css', './app.js', './specialties.js', './engines/cad-core.js', './engines/cad-project-adapter.js', './engines/chemistry-core.js', './engines/control-systems-core.js', './engines/geotechnical-core.js', './engines/statistics-core.js', './engines/geometry-kernel.js', './engines/mesh-core.js', './engines/materials-core.js', './engines/project-core.js', './engines/vector-core.js', './engines/file-format-core.js', './engines/scene-core.js', './engines/workflow-core.js', './engines/collaboration-core.js', './engines/identity-permissions-core.js', './engines/storage-core.js', './engines/compute-scheduler-core.js', './engines/bim-core.js', './engines/parametric-core.js', './engines/gis-core.js', './engines/structural-model-core.js', './engines/modeling-core.js', './engines/rendering-core.js', './engines/structural-analysis-core.js', './engines/mechanical-sim-core.js', './engines/circuit-core.js', './engines/image-processing-core.js', './engines/audio-processing-core.js', './engines/video-timeline-core.js', './engines/typography-layout-core.js', './engines/units-core.js', './engines/numerical-core.js', './engines/fem-triangle-core.js', './engines/pipe-flow-core.js', './engines/geodesy-core.js', './engines/survey-adjustment-core.js', './engines/terrain-core.js', './engines/road-alignment-core.js', './engines/psychrometrics-core.js', './engines/heat-transfer-core.js', './engines/hvac-loads-core.js', './engines/pv-system-core.js', './engines/chemistry-core.js', './engines/control-systems-core.js', './engines/geotechnical-core.js', './engines/statistics-core.js', './engines/acoustics-core.js', './engines/lighting-core.js', './engines/power-systems-core.js', './engines/cost-estimation-core.js', './engines/hydrology-core.js', './engines/open-channel-core.js', './engines/water-network-core.js', './engines/wastewater-core.js', './engines/beam-analysis-core.js', './engines/concrete-design-core.js', './engines/steel-design-core.js', './engines/foundation-design-core.js', './engines/dataset-core.js', './engines/ml-metrics-core.js', './engines/regression-core.js', './engines/optimization-core.js', './engines/battery-core.js', './engines/wind-energy-core.js', './engines/transformer-core.js', './engines/energy-balance-core.js', './engines/carbon-accounting-core.js', './engines/air-quality-core.js', './engines/water-quality-core.js', './engines/waste-management-core.js', './engines/shaft-design-core.js', './engines/spur-gear-core.js', './engines/bearing-life-core.js', './engines/tolerance-stack-core.js', './engines/machining-core.js', './engines/cnc-toolpath-core.js', './engines/sheet-metal-core.js', './engines/welding-core.js', './engines/pavement-design-core.js', './engines/traffic-flow-core.js', './engines/signal-timing-core.js', './engines/sight-distance-core.js', './engines/seismic-load-core.js', './engines/wind-load-core.js', './engines/response-spectrum-core.js', './engines/newmark-dynamics-core.js', './engines/material-test-core.js', './engines/fatigue-life-core.js', './engines/fracture-mechanics-core.js', './engines/thermal-stress-core.js', './engines/kinetics-core.js', './engines/titration-core.js', './engines/equilibrium-core.js', './engines/electrochemistry-core.js', './engines/cable-sizing-core.js', './engines/short-circuit-core.js', './engines/radial-loadflow-core.js', './engines/grounding-core.js', './engines/capacitor-bank-core.js', './engines/harmonics-core.js', './engines/motor-starting-core.js', './engines/protection-relay-core.js', './engines/rectifier-core.js', './engines/dc-dc-converter-core.js', './engines/pwm-inverter-core.js', './engines/vfd-core.js', './engines/solar-position-core.js', './engines/daylight-core.js', './engines/ventilation-core.js', './engines/thermal-comfort-core.js', './engines/building-envelope-core.js', './engines/condensation-risk-core.js', './engines/solar-shading-core.js', './engines/infiltration-core.js', './engines/room-acoustics-core.js', './engines/sound-insulation-core.js', './engines/room-modes-core.js', './engines/noise-control-core.js', './program-engine-registry.js', './program-engine-panel.js',  './architecture-openscad.js', './architecture-suite.js', './interior-suite.js', './landscape-suite.js', './civil-suite.js', './graphic-suite.js', './branding-suite.js', './programming-suite.js', './webapp-suite.js', './health-suite.js', './science-suite.js', './mechanical-suite.js', './electrical-suite.js', './industrial-suite.js', './environment-suite.js', './product-suite.js', './furniture-suite.js', './fashion-suite.js', './photo-suite.js', './film-suite.js', './education-suite.js', './business-suite.js', './urban-suite.js', './arts-suite.js', './survey-suite.js', './agriculture-suite.js', './manifest.webmanifest', './icons/lova.svg', './icons/lova-symbol.svg'];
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
