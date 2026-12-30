'use strict';
// 처음 열 때 전부 저장해 두고, 이후에는 저장본으로 연다.
// 배포할 때 deploy.sh가 dev를 배포 시각으로 바꿔서 새 버전을 받게 한다.
const VERSION = '20261231000441';
const PREFIX = 'break-', CACHE = PREFIX + VERSION;
const FILES = [
  './', 'style.css', 'manifest.webmanifest', 'icons/180.png', 'icons/192.png', 'icons/512.png', 'js/core.js', 'js/main.js',
  ...['snake', 'bricks', 'runner', 'merge', 'mines', 'sudoku', 'omok', 'memory', 'reaction'].map((g) => `js/games/${g}.js`),
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) ?? fetch(e.request)));
});
