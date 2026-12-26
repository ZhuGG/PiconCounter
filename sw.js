const prefix = 'picon-counter-v3-' + self.registration.scope + '-'
const cacheName = prefix + '3'
const files = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icon.svg',
  './src/art.js',
  './src/model.js',
  './src/views.js',
  './src/forms.js',
  './src/fluid.js',
  './src/glass.js',
  './assets/lac.webp',
  './assets/icon-192.png',
  './assets/icon-512.png',
  ...['manrope', 'bricolage-grotesque'].flatMap((font) =>
    [500, 700].map((n) => './assets/fonts/' + font + '-' + n + '.woff2'),
  ),
]
const urls = new Set(files.map((path) => new URL(path, self.registration.scope).href))
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(files.map((path) => new Request(path, { cache: 'reload' })))),
  )
})
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name)
        if (['picon-counter-v11', 'picon-counter-v12-final-ui'].includes(name)) {
          const old = await caches.open(name)
          if (await old.match(self.registration.scope)) await caches.delete(name)
        }
      }
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  const url = new URL(e.request.url)
  url.search = ''
  url.hash = ''
  if (!urls.has(url.href)) return
  e.respondWith(
    caches.open(cacheName).then(async (cache) => (await cache.match(url.href)) ?? fetch(e.request)),
  )
})
