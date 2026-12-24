// Crea la carpeta docs/: la app lista para alojar y añadir a la pantalla de inicio del iPhone.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tmp = mkdtempSync(join(tmpdir(), 'mis-gastos-'));
const r = spawnSync(`npx expo export -p web --output-dir "${tmp}"`, { stdio: 'inherit', shell: true });
if (r.status) process.exit(r.status);

rmSync('docs', { recursive: true, force: true });
mkdirSync('docs/letras', { recursive: true });
const dirJs = join(tmp, '_expo/static/js/web');
let js = readFileSync(join(dirJs, readdirSync(dirJs).find((f) => f.endsWith('.js'))), 'utf8');
// Rutas relativas, para que funcione en cualquier dirección
js = js.replace(/"\/assets\/([^"]+\/([^"/]+?)\.[0-9a-f]{32}\.ttf)"/g, (_, ruta, nombre) => {
  cpSync(join(tmp, 'assets', ruta), `docs/letras/${nombre}.ttf`);
  return `"./letras/${nombre}.ttf"`;
});
if (js.includes('"/assets/')) throw new Error('Queda alguna ruta sin convertir');
writeFileSync('docs/app.js', js);
writeFileSync('docs/.nojekyll', '');
cpSync('assets/icon.png', 'docs/icono.png');
cpSync('assets/favicon.png', 'docs/favicon.png');
rmSync(tmp, { recursive: true });

writeFileSync('docs/index.html', `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Mis gastos</title>
<meta name="theme-color" content="#1a0f1f">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Mis gastos">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<link rel="manifest" href="./manifest.json">
<link rel="apple-touch-icon" href="./icono.png">
<link rel="icon" href="./favicon.png">
<style>html,body{height:100%;margin:0;background:#1a0f1f}body{overflow:hidden}#root{display:flex;height:100%;flex:1}</style>
</head>
<body>
<div id="root"></div>
<script src="./app.js" defer></script>
<script>
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
</script>
</body>
</html>
`);
writeFileSync('docs/manifest.json', JSON.stringify({
  name: 'Mis gastos', short_name: 'Mis gastos', lang: 'es', start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
  background_color: '#1a0f1f', theme_color: '#1a0f1f', icons: [{ src: './icono.png', sizes: '1024x1024', type: 'image/png' }],
}, null, 2));

const letras = readdirSync('docs/letras').map((f) => `letras/${f}`);
const lista = ['index.html', 'app.js', 'manifest.json', 'icono.png', 'favicon.png', ...letras];
const h = createHash('sha256');
for (const f of lista) h.update(readFileSync(join('docs', f)));
writeFileSync('docs/sw.js', `// Guarda la app en el teléfono para que funcione sin internet.
const P = 'mis-gastos-', V = P + '${h.digest('hex').slice(0, 12)}';
const LISTA = ${JSON.stringify(['./', ...lista.slice(1).map((f) => './' + f)])};
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(LISTA)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(P) && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(V).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
`);
console.log('Lista: carpeta docs/');
