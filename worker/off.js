// Made by tools/stamp.mjs from worker/off.js. Replaces the offline worker, clears up after it and goes. Saved games are not touched.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('miaowtiply-')) await caches.delete(name)
  await self.registration.unregister()
})()))
