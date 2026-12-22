/* Kopfweh-Tagebuch – Service Worker
   index.html/manifest/Navigationen network-first mit no-store, Icons cache-first.
   Bei JEDER Auslieferung CACHE_NAME hochzählen (die App zeigt daraus die Version an). */
const CACHE_NAME = 'kopfweh-v8';
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

/* Schlägt das Laden einer Datei fehl, wird das Update abgebrochen: der alte Service Worker und sein Cache bleiben. */
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME)
    .then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting())
    .catch(err => caches.delete(CACHE_NAME).then(() => { throw err; })));
});
/* Nur eigene alte Caches löschen: andere Apps unter derselben Adresse (github.io) haben eigene. */
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => /^kopfweh-v\d+$/.test(k) && k !== CACHE_NAME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function ausCache(req) { return caches.open(CACHE_NAME).then(c => c.match(req)); }
/* Navigationen per URL holen; Safari verweigert umgeleitete Antworten: neu verpacken. */
function freshFetch(url) {
  return fetch(url, { cache: 'no-store', credentials: 'same-origin' }).then(res =>
    res.redirected ? res.blob().then(b => new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers })) : res);
}
function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\.png$/i.test(url.pathname)) {
    e.respondWith(ausCache(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, cp)); }
      return res;
    })));
    return;
  }
  /* Offline, zu langsam oder Serverfehler (z. B. 503): gespeicherte Fassung; ohne solche die Serverantwort. */
  const gespeichert = () => ausCache(req).then(hit => hit || (req.mode === 'navigate' ? ausCache('./index.html') : undefined));
  e.respondWith(
    Promise.race([freshFetch(url.href), timeout(4000)])
      .then(res => {
        if (!res.ok) return gespeichert().then(hit => hit || res);
        const cp = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, cp));
        return res;
      })
      .catch(() => gespeichert().then(hit => hit || Response.error()))
  );
});
