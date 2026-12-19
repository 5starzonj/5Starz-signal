// 5starz service worker: shows signal alerts even when the app is closed.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('push', e => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { body: e.data && e.data.text() } }
  e.waitUntil(self.registration.showNotification(d.title || '5starz', {
    body: d.body || 'New signal', icon: '/icon-192.png', badge: '/icon-192.png',
    tag: d.tag || '5starz', renotify: true, data: { url: d.url || '/app' },
  }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || '/app'
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if (new URL(c.url).pathname === url && 'focus' in c) return c.focus()
    return self.clients.openWindow(url)
  }))
})
