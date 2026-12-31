// Macht die App offline nutzbar. Große KI-Dateien kommen aus dem Speicher, der Rest zuerst frisch aus dem Netz.
const V = 'basketball-trainer-6';
const FILES = ['./', 'app.js', 'analyse.js', 'lernen.js', 'three.js', 'szene.js', 'training.js', 'stil.css', 'spieler.bin', 'barlow-condensed-latin-700-italic.woff2', 'barlow-condensed-latin-800-italic.woff2', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  ...['pose.js', 'pose_landmark_full.tflite', 'pose_solution_packed_assets.data', 'pose_solution_packed_assets_loader.js', 'pose_solution_simd_wasm_bin.js', 'pose_solution_simd_wasm_bin.wasm', 'pose_web.binarypb'].map(f => 'ki/' + f)];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/version.json')) return;
  const alt = () => caches.match(e.request, { ignoreSearch: true });
  if (u.pathname.includes('/ki/')) return e.respondWith(alt().then(r => r || fetch(e.request)));
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)); } return r; }).catch(alt));
});
