/* Offline copy of the app. The whole version is saved together under one name, so files of different versions never mix.
   Progress is not here: it lives in localStorage and, with an account, in Firestore.
   Other apps at this web address may clear all saved copies (hunter-system does on update), so the page asks to
   "fill" on every start and missing files are fetched again. Only copies named syswo-* are ever deleted here. */
const V = 'syswo-433763f53f', FONTS = 'syswo-fonts';
const CORE = ["./", "config.js", "cloud.js", "manifest.webmanifest", "icons/favicon-48.png", "icons/icon-192.png", "lang/en.js", "lang/es.js", "lang/fr.js", "lang/hi.js", "lang/zh.js"];
const REST = ["privacy.html", "terms.html", "img/bo-0.webp", "img/bo-1.webp", "img/bo-2.webp", "img/bo-3.webp", "img/bo-4.webp", "img/bo-5.webp", "img/bo-6.webp", "img/gi-a.webp", "img/gi-b.webp", "img/gi-c.webp", "img/gi-d.webp", "img/gi-n.webp", "img/gi-s.webp", "img/im-quest.webp", "img/im-status.webp", "img/pi-azz.webp", "img/pi-bunny.webp", "img/pi-dragon.webp", "img/pi-echo.webp", "img/pi-eclipse.webp", "img/pi-fox.webp", "img/pi-ghost.webp", "img/pi-hedge.webp", "img/pi-ihor.webp", "img/pi-kaira.webp", "img/pi-owl.webp", "img/pi-peng.webp", "img/pi-phoenix.webp", "img/pi-slime.webp", "img/rest.webp", "img/rk-a-s.webp", "img/rk-a.webp", "img/rk-b-s.webp", "img/rk-b.webp", "img/rk-c-s.webp", "img/rk-c.webp", "img/rk-d-s.webp", "img/rk-d.webp", "img/rk-e-s.webp", "img/rk-e.webp", "img/rk-n-s.webp", "img/rk-n.webp", "img/rk-s-s.webp", "img/rk-s.webp", "img/wh-hub.png", "img/wh-ptr.png"];
const abs = p => new URL(p, self.registration.scope).href;
const load = p => fetch(new Request(abs(p), {cache: 'reload'})).then(r => { if (!r.ok) throw Error(p + ' ' + r.status); return r; });
async function fill(list){
  const c = await caches.open(V);
  for (let i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map(async p => { if (!await c.match(abs(p))) await c.put(abs(p), await load(p)); }));
}
self.addEventListener('install', e => e.waitUntil(fill(CORE)));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('syswo-') && k !== V && k !== FONTS) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data === 'update') self.skipWaiting();
  if (e.data === 'fill') e.waitUntil(fill(CORE.concat(REST)).catch(() => {}));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(r.url); if (hit) return hit;
      const n = await fetch(r.url, {mode: 'cors', credentials: 'omit'}); if (n.ok) c.put(r.url, n.clone()); return n;
    }));
    return;
  }
  if (!u.href.startsWith(self.registration.scope)) return;     // Firebase and everything else: untouched
  const key = u.origin + u.pathname;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(key); if (hit) return hit;
    try { const n = await fetch(r); if (n.ok && CORE.concat(REST).some(p => abs(p) === key)) c.put(key, n.clone()); return n; }
    catch (x) { if (r.mode === 'navigate'){ const h = await c.match(abs('./')); if (h) return h; } throw x; }
  }));
});
