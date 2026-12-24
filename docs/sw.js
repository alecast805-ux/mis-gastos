// Guarda la app en el teléfono para que funcione sin internet.
const P = 'mis-gastos-', V = P + 'cae3061db600';
const LISTA = ["./","./app.js","./manifest.json","./icono.png","./favicon.png","./letras/InterTight_300Light.ttf","./letras/InterTight_400Regular.ttf","./letras/InterTight_500Medium.ttf"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(LISTA)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(P) && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(V).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
