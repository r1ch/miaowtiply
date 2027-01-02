// Made by tools/stamp.mjs from worker/on.js. Opens the game without a connection.
// It keeps one complete, checked set of files for each version, and never touches saved games.
const VERSION = 'a21acd40'
const FILES = {
 "js/app.js?v=a21acd40": "80467326693cf585b79f1e1a1475bd0a",
 "js/art.js?v=a21acd40": "a6f619fb567f1b3067d8bab7d76e8154",
 "js/awake.js?v=a21acd40": "85342043cb31a89d6c06ca8cd58d3126",
 "js/cat.js?v=a21acd40": "ccc8118f63cd41229e7b54c010d7deaf",
 "js/chase.js?v=a21acd40": "b57fcdda7ffc91e4ff94964774945841",
 "js/coats.js?v=a21acd40": "dc1ab1b16d1a388bc4db0766b68b9030",
 "js/config.js?v=a21acd40": "2e4ad830d1c7037a9eae5866557d4975",
 "js/dots.js?v=a21acd40": "ba8a634cac6f04cab4f114a58c77e2a8",
 "js/errors.js?v=a21acd40": "aea7631c4ca8f128d4e57e48c899d9ff",
 "js/facts.js?v=a21acd40": "5f2bf9bd0ff312a73a8920e4a9694112",
 "js/game.js?v=a21acd40": "89970700a907a32dd95cd7fc8105cdd3",
 "js/learning.js?v=a21acd40": "7c5d89d4039036921fcaebd33fb037f7",
 "js/offline.js?v=a21acd40": "c9fb70f0c88a255921841040e4bdf5a5",
 "js/passport.js?v=a21acd40": "9d58930f62e6e0c259a41a72637cd708",
 "js/progress.js?v=a21acd40": "e091c9e240f6f6469c0f6eb942479622",
 "js/qr.js?v=a21acd40": "80777584a2e483cd20888b0d2cb67dd7",
 "js/round.js?v=a21acd40": "a4ff805926e5ab2be83c2b812c304384",
 "js/save.js?v=a21acd40": "2ef44c5108fdae20f5e97d92c23d06c4",
 "js/scrub.js?v=a21acd40": "88477c22c49915c79c3f75084e4e6acb",
 "js/sync.js?v=a21acd40": "b7773fbce5254a181f9498a456cb1346",
 "js/tracker.js?v=a21acd40": "8ffd94bd6499c8f2040cc57ff899995e",
 "js/update.js?v=a21acd40": "91d524e75c3e8d4ea6afa4e310a73d0c",
 "css/style.css?v=a21acd40": "2a3f624dd8abc473b9595efdeee7dfbf",
 "icon.svg?v=2": "273e8301ff945b4f5bebb7360a7ca0db",
 "icons/touch-180.png?v=2": "54c05d9614c4af1bb8b94ee6169a8abe",
 "manifest.webmanifest?v=2": "6f2a78f9aeca1d63521efb642970e781",
 "icons/icon-192.png?v=2": "966579d027f75bc683ed679173cff90c",
 "icons/icon-512.png?v=2": "b299d22cc130a00666c07c904569c9f3",
 "icons/maskable-192.png?v=2": "60544529f382bdb28db0077654662746",
 "icons/maskable-512.png?v=2": "43ef55cc3deb1f2fefa85956abce7ea5"
} // address: fingerprint
// The page itself, just as it was made: what the site sends can have things added on the way
const PAGE = "<!DOCTYPE html>\n<html lang=\"en-GB\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<title>Miaowtiply</title>\n<meta name=\"description\" content=\"Practise times tables, get your home ready and look after a cat.\">\n<!-- The preview when the link is shared. Full addresses only. When the picture changes, raise its v. -->\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:site_name\" content=\"Miaowtiply\">\n<meta property=\"og:title\" content=\"Miaowtiply\">\n<meta property=\"og:description\" content=\"Practise your times tables, earn coins and adopt a cat!\">\n<meta property=\"og:url\" content=\"https://bradi.sh/miaowtiply/\">\n<meta property=\"og:image\" content=\"https://bradi.sh/miaowtiply/icons/share.jpg?v=1\">\n<meta property=\"og:image:type\" content=\"image/jpeg\">\n<meta property=\"og:image:width\" content=\"1200\">\n<meta property=\"og:image:height\" content=\"630\">\n<meta property=\"og:image:alt\" content=\"A smiling woman holding a ginger kitten, next to a waving midnight blue cat\">\n<meta name=\"twitter:card\" content=\"summary_large_image\">\n<meta name=\"theme-color\" content=\"#2F2A4F\">\n<link rel=\"icon\" href=\"icon.svg?v=2\" type=\"image/svg+xml\">\n<link rel=\"apple-touch-icon\" href=\"icons/touch-180.png?v=2\">\n<link rel=\"manifest\" href=\"manifest.webmanifest?v=2\">\n<script>\n// If a copy kept for playing offline will not start, do without it. Saved games are not touched.\nif (navigator.serviceWorker && navigator.serviceWorker.controller) setTimeout(async function () {\n  if (window.miaowtiplyStarted || !navigator.onLine || sessionStorage.getItem('miaowtiply-rescued')) return\n  try {\n    if (!(await fetch(location.pathname, { cache: 'reload' })).ok) return\n    sessionStorage.setItem('miaowtiply-rescued', '1')\n    const reg = await navigator.serviceWorker.getRegistration('./')\n    if (reg) await reg.unregister()\n    for (const name of await caches.keys()) if (name.startsWith('miaowtiply-')) await caches.delete(name)\n    location.reload()\n  } catch (e) {}\n}, 15000)\n</script>\n<!-- stamp -->\n<link rel=\"stylesheet\" href=\"css/style.css?v=a21acd40\">\n<script type=\"importmap\">{\"imports\":{\"./js/app.js\":\"./js/app.js?v=a21acd40\",\"./js/art.js\":\"./js/art.js?v=a21acd40\",\"./js/awake.js\":\"./js/awake.js?v=a21acd40\",\"./js/cat.js\":\"./js/cat.js?v=a21acd40\",\"./js/chase.js\":\"./js/chase.js?v=a21acd40\",\"./js/coats.js\":\"./js/coats.js?v=a21acd40\",\"./js/config.js\":\"./js/config.js?v=a21acd40\",\"./js/dots.js\":\"./js/dots.js?v=a21acd40\",\"./js/errors.js\":\"./js/errors.js?v=a21acd40\",\"./js/facts.js\":\"./js/facts.js?v=a21acd40\",\"./js/game.js\":\"./js/game.js?v=a21acd40\",\"./js/learning.js\":\"./js/learning.js?v=a21acd40\",\"./js/offline.js\":\"./js/offline.js?v=a21acd40\",\"./js/passport.js\":\"./js/passport.js?v=a21acd40\",\"./js/progress.js\":\"./js/progress.js?v=a21acd40\",\"./js/qr.js\":\"./js/qr.js?v=a21acd40\",\"./js/round.js\":\"./js/round.js?v=a21acd40\",\"./js/save.js\":\"./js/save.js?v=a21acd40\",\"./js/scrub.js\":\"./js/scrub.js?v=a21acd40\",\"./js/sync.js\":\"./js/sync.js?v=a21acd40\",\"./js/tracker.js\":\"./js/tracker.js?v=a21acd40\",\"./js/update.js\":\"./js/update.js?v=a21acd40\"}}</script>\n<script type=\"module\" src=\"js/errors.js?v=a21acd40\"></script>\n<script type=\"module\" src=\"js/app.js?v=a21acd40\"></script>\n<!-- /stamp -->\n</head>\n<body>\n<main id=\"app\"></main>\n<div id=\"say\" role=\"status\" aria-live=\"polite\"></div>\n<noscript>This game needs JavaScript.</noscript>\n</body>\n</html>\n"

const PRE = 'miaowtiply-', MINE = PRE + VERSION, HOME = new URL('./', self.location).href
const at = path => new URL(path, HOME).href
const ours = async () => (await caches.keys()).filter(name => name.startsWith(PRE))

async function good(path, body) {
  const sum = await crypto.subtle.digest('SHA-256', body)
  return [...new Uint8Array(sum)].map(b => b.toString(16).padStart(2, '0')).join('').startsWith(FILES[path])
}

// Everything or nothing. What did arrive is kept, so the next try carries on from there.
async function store() {
  const cache = await caches.open(MINE), before = (await ours()).filter(name => name !== MINE)
  await cache.put(HOME, new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8' } }))
  await Promise.all(Object.keys(FILES).map(async path => {
    const url = at(path), plain = url.split('?')[0]
    if (await cache.match(url)) return
    const keep = async r => {
      if (!r?.ok) return false
      const type = r.headers.get('content-type'), body = await r.arrayBuffer()
      if (!await good(path, body)) return false
      await cache.put(url, new Response(body, { headers: { 'content-type': type } }))
      return true
    }
    // The same file in the version before, then the site, then past any old copy held on the way
    for (const name of before) if (await keep(await (await caches.open(name)).match(plain, { ignoreSearch: true }))) return
    if (await keep(await fetch(url, { cache: 'reload' }))) return
    if (!await keep(await fetch(`${plain}?v=${VERSION}&t=${Date.now()}`, { cache: 'no-store' }))) throw new Error('Not stored: ' + path)
  }))
}

// Errors here go to an open page, which reports them: see js/errors.js
async function tell(e) {
  for (const page of await self.clients.matchAll({ includeUncontrolled: true })) page.postMessage({ miaowtiplyError: { message: String(e?.message ?? e).slice(0, 300), stack: String(e?.stack ?? '').slice(0, 1500) } })
}
self.addEventListener('error', e => tell(e.error ?? e))
self.addEventListener('unhandledrejection', e => tell(e.reason))

self.addEventListener('install', e => e.waitUntil((async () => {
  // An old copy of this script under a new address, or the other way round, must not count as that version
  if (new URL(self.location).searchParams.get('v') !== VERSION) throw new Error('Not the version asked for')
  try { await store() } catch (e) { if (!(e instanceof TypeError)) await tell(e); throw e } // a TypeError is only the connection
  // Pages already open have all their code, and keep it until they reload
  await self.skipWaiting()
})()))

// A page of this version has started, so the older sets are finished with
self.addEventListener('message', e => {
  if (e.data === 'started ' + VERSION) e.waitUntil((async () => {
    await store()
    for (const name of await ours()) if (name !== MINE) await caches.delete(name)
  })())
})

// Only the page and the files in the list. Everything else, such as version.json and online saving, is left alone.
self.addEventListener('fetch', e => {
  const { request } = e, url = new URL(request.url)
  if (request.method !== 'GET' || !url.href.startsWith(HOME)) return
  const name = url.pathname.slice(new URL(HOME).pathname.length)
  const page = request.mode === 'navigate' && (name === '' || name === 'index.html')
  if (!page && !(url.searchParams.has('v') && !url.searchParams.has('t') && Object.keys(FILES).some(f => f.split('?')[0] === name))) return
  e.respondWith((async () => {
    const kept = await (await caches.open(MINE)).match(page ? HOME : request.url)
    if (kept) return kept
    // A page of the version before, still loading
    if (!page) for (const other of await ours()) { const r = await (await caches.open(other)).match(request.url); if (r) return r }
    return fetch(request)
  })().catch(() => fetch(request)))
})
