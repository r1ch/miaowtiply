// Made by tools/stamp.mjs from worker/on.js. Opens the game without a connection.
// It keeps one complete, checked set of files for each version, and never touches saved games.
const VERSION = '{{version}}'
const FILES = {{files}} // address: fingerprint
// The page itself, just as it was made: what the site sends can have things added on the way
const PAGE = {{page}}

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
