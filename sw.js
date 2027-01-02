/* Taifas 2 — service worker
   Pagina vine din rețea întâi (versiunea nouă se vede imediat), cache-ul e doar plasă offline.
   API-urile și orice alt domeniu trec direct la rețea. */
const VER = '17.78.0';                 // scris de tools/sync-version.mjs din version.json — nu edita manual
const CACHE = 'taifas2-' + VER;
// 17.24.1: modelele din vendor/ (~45 MB) au cache propriu, păstrat între versiuni; amprenta se schimbă doar când se schimbă fișierele
const VENDOR = '86760a5c71';                    // scris de tools/sync-version.mjs — nu edita manual
const MODELS = 'taifas-modele-' + VENDOR;
const SHELL = ['./', './index.html', './version.json', './community.html?v=' + VER,
  ...['jurnal.js', 'backup-zip.js', 'living-core.js', 'evenimente-core.js', 'native.js', 'conversation-core.js', 'memory-core.js', 'pregatire.js', 'app.js', 'app-pastrare.js', 'app-modele.js', 'app-poze.js', 'app-intentie.js', 'app-fidelitate.js', 'app-cerere.js', 'app-grupuri.js', 'app-conversatie.js', 'app-studio.js', 'app-mesaje.js', 'app-profil.js', 'app-apel.js', 'app-editor.js', 'app-backup.js', 'app-voce.js', 'app-memorie.js', 'app-pornire.js', 'app-clipuri.js', 'app-scena.js', 'app-logica.js', 'app-legaturi.js', 'app-infatisare.js', 'app-corp.js', 'app-tinuta.js', 'app-context.js', 'app-apropiere.js', 'evenimente.js', 'app-credit.js', 'app-scrise.js', 'app-vorba.js', 'app-android.js', 'app-portrete.js', 'app-import.js', 'app-vizor.js', 'app-setari.js', 'factory-core.js', 'factory-life.js', 'worlds-core.js', 'catalog-core.js', 'catalog.js', 'worlds.js', 'community.js', 'fir-fata.js', 'worlds.css', 'bloc.css', 'fabrica.css'].map(f => './' + f + '?v=' + VER),
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-512-maskable.png', './icon-180.png', './img/fabrica-hale.jpg',
  './fonts/pjs-latin.woff2', './fonts/pjs-latin-ext.woff2', './fonts/pjs-latin-italic.woff2', './fonts/pjs-latin-ext-italic.woff2',
  ...['bsd-latin-800', 'bsd-latin-ext-800', 'bc-latin-600', 'bc-latin-ext-600', 'bc-latin-700', 'bc-latin-ext-700', 'lit-latin-400', 'lit-latin-ext-400', 'lit-latin-400i', 'lit-latin-ext-400i'].map(f => './fonts/' + f + '.woff2')];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keep = await caches.open(MODELS);
    for (const k of await caches.keys()) if (k !== CACHE && k !== MODELS) {
      // modelele deja descărcate de o versiune mai veche se mută, nu se descarcă din nou
      if (/^taifas2-/.test(k)) try {
        const old = await caches.open(k);
        for (const q of await old.keys()) if (new URL(q.url).pathname.includes('/vendor/') && !(await keep.match(q))) { const v = await old.match(q); if (v) await keep.put(q, v); }
      } catch (e) {}
      await caches.delete(k);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // 17.9: fișierele cu versiune (?v=…) și fonturile/pozele aplicației nu se schimbă niciodată sub același nume:
  //       vin direct din telefon (pornire instantă, și pe semnal slab). Pagina și version.json se verifică online,
  //       dar fără să aștepte la nesfârșit: după 3,5 s se folosește copia din telefon, iar rețeaua o actualizează în fundal.
  const fixed = url.searchParams.get('v') === VER || (!url.search && /\.(woff2|png|jpe?g|webp|svg)$/i.test(url.pathname));
  if (url.pathname.includes('/vendor/')) {
    e.respondWith((async () => {
      const c = await caches.open(MODELS), hit = await c.match(req); if (hit) return hit;
      const res = await fetch(req); if (res.status === 200) try { await c.put(req, res.clone()); } catch (er) {}   // fără loc: merge și fără copie
      return res;
    })());
    return;
  }
  const put = async res => { if (res && res.ok) { const c = await caches.open(CACHE); await c.put(req, res.clone()); } return res; };
  if (fixed) {
    e.respondWith((async () => (await caches.match(req)) || put(await fetch(req)))());
    return;
  }
  e.respondWith((async () => {
    const net = fetch(req, {cache: 'no-cache'}).then(put);
    const cached = () => caches.match(req, {ignoreSearch: true}).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : null));
    try {
      // 17.33: pagina deja în telefon nu mai așteaptă 3,5 s după internet; versiunea nouă se descarcă în fundal și apare bara „Actualizează”
      const slow = new Promise(res => setTimeout(res, req.mode === 'navigate' ? 600 : 3500, 'slow'));
      const first = await Promise.race([net, slow]);
      if (first !== 'slow') return first;
      e.waitUntil(net.catch(() => {}));
      return (await cached()) || await net;
    } catch (err) {
      return (await cached()) || Response.error();
    }
  })());
});

/* 17.48: notificări fără niciun server. Când telefonul lasă aplicația să verifice din fundal, se citesc mesajele pregătite (`prew`) și se anunță cele ajunse la oră. */
const kv = () => new Promise((res, rej) => { const r = indexedDB.open('taifas2'); r.onupgradeneeded = () => { r.transaction.abort(); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const kvDo = (db, mode, fn) => new Promise((res, rej) => { const q = fn(db.transaction('kv', mode).objectStore('kv')); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
async function anunta() {
  let db; try { db = await kv(); } catch (e) { return 0; }
  try {
    const S = await kvDo(db, 'readonly', s => s.get('settings')), L = await kvDo(db, 'readonly', s => s.get('prew')) || [], spuse = await kvDo(db, 'readonly', s => s.get('prewSaid')) || [];
    if (!S || !S.pushOn) return 0;
    if ((await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).some(w => w.visibilityState === 'visible')) return 0;
    const now = Date.now(), noi = L.filter(w => w.at <= now && now - w.at < 864e5 && !spuse.includes(w.id + w.at));
    const ascuns = S.lock && S.lock !== 'off';   // cu blocarea pornită, conținutul nu apare pe ecranul blocat
    for (const w of noi) await self.registration.showNotification(w.name, { body: ascuns ? '💬 Ți-a scris un mesaj' : w.body, icon: 'icon-512-maskable.png', badge: 'icon-192.png', tag: w.id, renotify: true, data: { url: './?go=' + encodeURIComponent('c:' + w.cid) } });
    if (noi.length) await kvDo(db, 'readwrite', s => s.put(spuse.concat(noi.map(w => w.id + w.at)).slice(-60), 'prewSaid'));
    return noi.length;
  } finally { db.close(); }
}
self.addEventListener('periodicsync', e => { if (e.tag === 'taifas-mesaje') e.waitUntil(anunta()); });
self.addEventListener('message', e => { if (e.data && e.data.anunta) e.waitUntil(anunta().then(n => e.ports[0] && e.ports[0].postMessage(n))); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
    const go = new URL(url).searchParams.get('go');
    for (const w of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) { if ('focus' in w) { await w.focus(); if (go) w.postMessage({ go }); return } }
    await self.clients.openWindow(url);
  })());
});
