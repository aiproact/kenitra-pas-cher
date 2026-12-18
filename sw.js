/* Service worker : hors-ligne + notifications OneSignal. Changer VERSION à chaque grosse mise à jour. */
try { importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js"); } catch (e) {}
const VERSION = "v1", CACHE = "kpc-" + VERSION;
const SHELL = ["./", "index.html", "css/style.css", "js/config.js", "js/sheets.js", "js/app.js", "js/sell.js", "js/pwa.js", "data/seed.json", "manifest.webmanifest"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kpc-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  const img = /\.(png|jpe?g|webp|svg|gif)$/i.test(r.url);
  e.respondWith(img
    ? caches.match(r).then(h => h || fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); return res; }))
    : fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); return res; }).catch(() => caches.match(r).then(h => h || caches.match("index.html"))));
});
