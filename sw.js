// Membuat Portal BMP bisa dibuka tanpa internet setelah pernah dibuka sekali.
// Naikkan angka VERSION setiap ada perubahan besar agar HP mengambil versi baru.
const VERSION = 'bmp-v7';
const CORE = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './buku-audit-brand.html', './buku-tarif-2.html', './panduan-ppepp.html',
  './buku-foto.html', './buku-video.html', './buku-capcut.html', './buku-canva.html',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Utamakan versi terbaru dari internet; kalau offline, pakai salinan tersimpan.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
