import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash, webcrypto } from 'node:crypto'
import vm from 'node:vm'
import { stamped } from '../tools/stamp.mjs'
import { createOffline } from '../js/offline.js'
import { createUpdater } from '../js/update.js'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const SITE = 'https://site.test/miaowtiply/'

test('sw.js is up to date, and its list has every file the game uses', () => {
  const { sw, list, version } = stamped(), v = JSON.parse(version).version
  assert.equal(read('sw.js'), sw)
  const used = new Set([`css/style.css?v=${v}`])
  for (const f of readdirSync(new URL('../js/', import.meta.url))) {
    used.add(`js/${f}?v=${v}`)
    for (const [, from] of read('js/' + f).matchAll(/(?:from|import) ?\(?'\.\/([^']+)'/g)) used.add(`js/${from}?v=${v}`)
  }
  const page = read('index.html'), manifest = read('manifest.webmanifest')
  for (const [, tag, url] of page.matchAll(/<(link|script|img)[^>]*(?:href|src)="([^"]+)"/g)) used.add(url)
  for (const { src } of JSON.parse(manifest).icons) used.add(src)
  for (const [, url] of read('css/style.css').matchAll(/url\(['"]?(?!data:)([^'")]+)/g)) used.add('css/' + url)
  assert.deepEqual(Object.keys(list).sort(), [...used].sort())
  assert.ok(!Object.keys(list).some(f => /version\.json|share/.test(f)))
})

// A site, a browser's caches and worker registration, and the real worker code
function browser() {
  const stores = new Map(), t = { site: {}, up: true, asked: [], reg: null, broken: new Set() }
  const res = (body, type = 'text/plain') => new Response(body, { headers: { 'content-type': type } })
  const href = r => typeof r === 'string' ? r : r.url
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async n => stores.delete(n),
    open: async n => {
      if (!stores.has(n)) stores.set(n, new Map())
      const m = stores.get(n)
      return {
        put: async (u, r) => void m.set(href(u), { body: Buffer.from(await r.arrayBuffer()), type: r.headers.get('content-type') }),
        match: async (u, { ignoreSearch } = {}) => {
          const hit = [...m].find(([k]) => ignoreSearch ? k.split('?')[0] === href(u).split('?')[0] : k === href(u))?.[1]
          return hit && res(hit.body, hit.type)
        }
      }
    }
  }
  const fetch = async r => {
    const u = new URL(href(r), SITE), name = u.pathname.replace('/miaowtiply/', '') || './'
    t.asked.push(name)
    if (!t.up || t.broken.has(name)) throw new Error('offline')
    return name in t.site ? res(t.site[name]) : new Response('', { status: 404 })
  }
  // Publishes a version made from some files
  t.publish = (v, files = {}, kind = 'on') => {
    const all = { 'js/app.js': 'app ' + v, 'js/same.js': 'never changes', ...files }
    const list = Object.fromEntries(Object.entries(all).map(([f, b]) => [`${f}?v=${v}`, createHash('sha256').update(b).digest('hex').slice(0, 32)]))
    const t0 = `<script src="js/app.js?v=${v}"></script>`
    t.site = { ...all, './': t0, 'version.json': JSON.stringify({ version: v }), 'sw.js': read(`worker/${kind}.js`).replace('{{version}}', v).replace('{{files}}', JSON.stringify(list)).replace('{{page}}', () => JSON.stringify(t0)) }
  }
  const make = url => {
    const on = {}, w = { scriptURL: url, state: 'installing', addEventListener: (_, f) => w.look = f, postMessage: data => w.last = fire('message', { data }) }
    const set = s => { w.state = s; w.look?.() }
    const fire = async (type, e = {}) => { const waits = []; on[type]?.({ ...e, waitUntil: p => waits.push(p) }); await Promise.all(waits) }
    const self = { location: url, addEventListener: (type, f) => on[type] = f, skipWaiting: async () => {}, registration: { unregister: async () => { t.reg = null; return true } } }
    vm.runInNewContext(t.site['sw.js'], { self, caches, fetch, URL, Response, TextDecoder, Uint8Array, Date, Promise, Object, crypto: webcrypto })
    w.start = async () => {
      const last = t.reg
      try { await fire('install') } catch { set('redundant'); t.reg.installing = null; if (!t.reg.active) t.reg = null; return }
      if (!t.reg) t.reg = last
      t.reg.active = w; t.reg.installing = null
      await fire('activate'); set('activated')
    }
    // What a page or file request gets: text, or null when the worker leaves it to the browser
    w.get = async (path, mode = 'no-cors') => {
      let answer = null
      on.fetch?.({ request: { url: new URL(path, SITE).href, method: 'GET', mode }, respondWith: p => answer = p })
      return answer && (await answer).text()
    }
    return w
  }
  const workers = {
    getRegistration: async () => t.reg ?? undefined,
    register: async url => {
      if (!t.up) throw new Error('offline')
      const full = new URL(url, SITE).href
      if (t.stale && !/&r=/.test(url)) throw new Error('404')
      t.reg ??= { active: null, installing: null, unregister: async () => { t.reg = null } }
      if (t.reg.active?.scriptURL === full) return t.reg
      const w = t.reg.installing = make(full), reg = t.reg
      setImmediate(w.start)
      return { get installing() { return reg.installing }, get active() { return reg.active } }
    }
  }
  t.stores = stores
  t.offline = (version, wanted = true) => createOffline({ version, wanted, workers, caches, log: () => {} })
  t.fetch = fetch
  return t
}
const installed = async v => { const t = browser(); t.publish(v); assert.ok(await t.offline(v).start()); await t.reg.active.last; return t }

test('after one visit the whole game opens with no connection', async () => {
  const t = await installed('a')
  t.up = false
  const w = t.reg.active
  for (const page of ['./', 'index.html', './?from=home', './index.html?x=1']) assert.match(await w.get(page, 'navigate'), /app\.js\?v=a/)
  assert.equal(await w.get('js/app.js?v=a'), 'app a')
})

test('the version, online saving, other pages and other projects are left alone', async () => {
  const w = (await installed('a')).reg.active
  for (const u of ['version.json?t=1', './', 'README.md', 'js/app.js', 'https://api.test/game', 'https://site.test/other/js/app.js?v=a']) assert.equal(await w.get(u), null, u)
  for (const u of ['README.md', 'https://site.test/', 'https://site.test/other/']) assert.equal(await w.get(u, 'navigate'), null, u)
})

test('a new version is stored whole, unchanged files are not fetched again, and the old one goes only once the new one has started', async () => {
  const t = await installed('a')
  t.publish('b'); t.asked.length = 0
  assert.ok(await t.offline('a').fetchAll('b'))
  assert.ok(!t.asked.includes('js/same.js'))
  assert.deepEqual([...t.stores.keys()], ['miaowtiply-a', 'miaowtiply-b'])
  assert.equal(await t.reg.active.get('js/app.js?v=a'), 'app a') // for a page still loading
  t.stores.set('another-project', new Map())
  await t.offline('b').start(); await t.reg.active.last
  assert.deepEqual([...t.stores.keys()], ['miaowtiply-b', 'another-project'])
})

test('a half-stored or altered version is never used, and the next try carries on', async () => {
  const t = await installed('a')
  t.publish('b', { 'js/new.js': 'new', 'js/other.js': 'other' })
  t.broken.add('js/new.js')
  assert.equal(await t.offline('a').fetchAll('b'), false)
  assert.match(await t.reg.active.get('./', 'navigate'), /v=a/)
  t.broken.clear(); t.site['js/new.js'] = 'an old copy from somewhere on the way'
  assert.equal(await t.offline('a').fetchAll('b'), false)
  t.site['js/new.js'] = 'new'; t.asked.length = 0
  assert.ok(await t.offline('a').fetchAll('b'))
  assert.deepEqual(t.asked, ['js/new.js'])
})

test('a "not found" held by the site\'s cache does not stop the game being stored', async () => {
  const t = browser()
  t.publish('a'); t.stale = true
  assert.ok(await t.offline('a').start())
  assert.match(t.reg.active.scriptURL, /v=a&r=\d+$/)
  t.up = false
  assert.match(await t.reg.active.get('./', 'navigate'), /v=a/)
})

test('an old script under a new address does not count as the new version', async () => {
  const t = await installed('a')
  assert.equal(await t.offline('a').fetchAll('b'), false)
  assert.equal(t.reg.active.scriptURL, SITE + 'sw.js?v=a')
})

test('switched off: the replacement clears up and goes, and a page clears up by itself too', async () => {
  const t = await installed('a')
  t.stores.set('another-project', new Map())
  t.publish('b', {}, 'off')
  await t.offline('a').fetchAll('b')
  assert.deepEqual([t.reg, [...t.stores.keys()]], [null, ['another-project']])
  const u = await installed('a')
  assert.equal(await u.offline('b', false).start(), false)
  assert.deepEqual([u.reg, u.stores.size], [null, 0])
})

// The updater with a worker that does what it is told
function moving(offline) {
  const memory = new Map(), t = { time: 1e9, reloads: 0, removed: 0, online: true, used: true }
  t.u = createUpdater({
    current: 'a', page: '/', now: () => t.time, isSafe: () => t.safe !== false, reload: () => t.reloads++, online: () => t.online,
    memory: { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) },
    offline: { inUse: async () => t.used, remove: async () => { t.removed++; t.used = false }, fetchAll: async () => t.stored },
    fetch: async url => url === '/' ? { text: async () => '<script src="js/app.js?v=b">' } : { json: async () => ({ version: 'b' }) }
  })
  return t
}

test('moves only when the new version is stored, and can then do so without a connection', async () => {
  const t = moving()
  t.stored = false; await t.u.check()
  assert.equal(t.reloads, 0)
  t.stored = true; t.safe = false; await t.u.check()
  assert.equal(t.reloads, 0)
  t.safe = true; t.online = false
  assert.ok(t.u.moveIfSafe())
  assert.deepEqual([t.reloads, t.removed], [1, 0])
})

test('no device is left on an old version by a worker that is stuck', async () => {
  const broken = moving() // never manages to store the new version
  broken.stored = false
  for (let i = 0; i < 29; i++) { await broken.u.check(); broken.time += 60_000 }
  assert.deepEqual([broken.reloads, broken.removed], [0, 0])
  broken.time += 120_000; await broken.u.check()
  assert.deepEqual([broken.reloads, broken.removed], [1, 1])
  const stuck = moving() // says it has, but the old version comes back
  stuck.stored = true
  await stuck.u.check(); await stuck.u.check()
  assert.deepEqual([stuck.reloads, stuck.removed], [1, 0])
  stuck.time += 660_000; await stuck.u.check()
  assert.deepEqual([stuck.reloads, stuck.removed], [2, 1])
})

test('without a worker it never reloads while offline, as the site could not be reached', async () => {
  const t = moving()
  t.used = false; t.online = false
  await t.u.check()
  assert.equal(t.reloads, 0)
  t.online = true
  assert.ok(t.u.moveIfSafe())
})
