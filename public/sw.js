// Offline: pages from the network first, built files from the phone first. Never stores other sites, the admin page or booking data.
const C = 'udupi-v1'
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./', './manifest.webmanifest', './icon-192.png'])).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('admin')) return
  const page = /\.html$/.test(u.pathname) && !u.pathname.endsWith('/index.html')
  const keep = r => { if (r.ok) { const x = r.clone(); caches.open(C).then(c => c.put(e.request.mode === 'navigate' && !page ? './' : e.request, x)) } return r }
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).then(keep).catch(async () => (page && await caches.match(e.request)) || caches.match('./')))
  else if (u.pathname.includes('/assets/')) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(keep)))
})
