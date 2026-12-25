// অফলাইনে চালানোর অংশ। ফাইল বদলালে VERSION-ও বদলাতে হবে, নইলে ফোনে পুরোনোটাই থাকবে।
const VERSION = 'amoler-khata-46ea3b9cdf';
const FILES = ['./', 'index.html', 'app.js', 'calc.js', 'times.js', 'map.js', 'cloud-config.js', 'cloud.js', 'duas.js', 'duas-en.js', 'manifest.webmanifest', 'lib/adhan.js', 'lib/leaflet.js', 'lib/leaflet.css', 'fonts/amiri.woff2', 'fonts/anek-bn.woff2', 'fonts/anek-la.woff2', 'fonts/hind-bn-400.woff2', 'fonts/hind-bn-600.woff2', 'fonts/hind-bn-700.woff2', 'fonts/hind-la-400.woff2', 'fonts/hind-la-600.woff2', 'fonts/hind-la-700.woff2', 'icons/180.png', 'icons/192.png', 'icons/512.png', 'icons/maskable.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('amoler-khata-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
