const prefix = 'transit-rules-';
const cacheName = prefix + '2';
const shell = ['./index.html', './style.css', './rules.js', './TRANSIT_RULES.md', './app.js', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell.map(url => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName)
    .map(key => caches.delete(key)))));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const scope = self.registration.scope;
  const urls = shell.map(path => new URL(path, scope).href);
  const url = event.request.url;
  if (event.request.mode === 'navigate' && (url === scope || url === urls[0])) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(urls[0])));
  } else if (urls.includes(url)) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(url)) ?? fetch(event.request)));
  }
});
