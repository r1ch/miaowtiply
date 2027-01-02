import test from 'node:test'
import assert from 'node:assert/strict'
import { deviceStore, SCHEMA } from '../js/save.js'
import { newGame } from '../js/game.js'
import { createSync } from '../js/sync.js'
import { createUpdater } from '../js/update.js'
import { createWatch, createUnsent } from '../js/awake.js'
import { record } from '../js/learning.js'
import { earn, finishRace } from '../js/game.js'
import { routes, handler } from '../aws/api/routes.mjs'
import { memory, opened } from '../aws/test/memory.mjs'

const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) } }

// The real server code, joined to the real client by a pretend network
function world() {
  const store = memory(), run = handler(routes(store)), net = { up: true, loseReply: false }
  const fetch = async (url, { method, headers, body }) => {
    if (!net.up) throw new Error('offline')
    if (net.answer) return net.answer()
    const r = await run({ routeKey: `${method} ${url.replace('api', '')}`, headers, body })
    if (net.loseReply) { net.loseReply = false; throw new Error('lost') }
    return { ok: r.statusCode < 300, status: r.statusCode, json: async () => opened(r) }
  }
  let clock = 1000
  const tablet = () => {
    const storage = box(), device = deviceStore(storage), log = []
    const t = { device, storage, log, state: device.load() }
    t.again = more => createSync({ api: 'api', device, fetch, wait: 1e6, getState: () => t.state,
      onFresh: s => { t.state = s; log.push('fresh') }, onClash: () => log.push('clash'), onNewer: () => log.push('newer'), ...more })
    t.unsent = createUnsent({ acked: () => device.sync.acked ?? 0, record, earn, finishRace })
    t.sync = t.again({
      onFresh: s => { t.state = s; t.unsent.none(); log.push('fresh') },
      join: s => t.unsent.addTo(s, t.state),
      onJoined: s => { t.state = s; device.save(s); s.saved = ++clock; device.setSync({ dirty: true }); t.unsent.added(s.saved); log.push('joined') }
    })
    // One right answer worth 10 coins, or the end of a round, as app.js saves them
    const part = p => { device.save(t.state); t.state.saved = ++clock; device.setSync({ dirty: true }); t.unsent.round(p, t.state.saved) }
    t.answer = id => { const p = { id, right: true, ms: 900, today: '2027-01-02', coins: 10 }; record(t.state, id, p); earn(t.state, 10); part(p) }
    t.endRound = () => { t.state.rounds++; part({ ended: true }) }
    t.buy = n => { t.state.coins -= n; device.save(t.state); t.state.saved = ++clock; device.setSync({ dirty: true }); t.unsent.other(t.state.saved) }
    t.earn = n => { t.state.coins += n; device.save(t.state); t.state.saved = ++clock; device.setSync({ dirty: true }) }
    t.join = async id => { const g = await t.sync.look(id); device.take(id, g.state, g.revision); t.state = device.load() }
    return t
  }
  return { net, store, tablet }
}

test('a game carries on from one device to another and back', async () => {
  const { tablet } = world(), a = tablet(), b = tablet()
  a.earn(100); await a.sync.now()
  await b.join(a.device.id)
  assert.equal(b.state.coins, 100)
  b.earn(50); await b.sync.now()
  await a.sync.pull()
  assert.deepEqual([a.state.coins, a.log], [150, ['fresh']])
})

test('tables switched off by hand stay off on every device', async () => {
  const { tablet } = world(), a = tablet(), b = tablet(), tables = [2, 3, 4, 5, 7, 10]
  a.state.settings.tables = tables
  a.earn(100); await a.sync.now()
  await b.join(a.device.id)
  b.earn(50); await b.sync.now()
  await a.sync.pull()
  assert.deepEqual([a.state.settings.tables, b.state.settings.tables, a.device.load().settings.tables], [tables, tables, tables])
})

test('an older device cannot overwrite newer progress, and is asked', async () => {
  for (const [keep, coins] of [['theirs', 150], ['mine', 101]]) {
    const { tablet, store } = world(), a = tablet(), b = tablet()
    a.earn(100); await a.sync.now(); await b.join(a.device.id)
    b.earn(50); await b.sync.now()
    a.earn(1); await a.sync.now()
    assert.deepEqual(a.log, ['clash'])
    await a.sync.now()
    assert.equal(JSON.parse((await store.read(a.device.id)).state).coins, 150)
    await a.sync.settle(keep)
    assert.equal(a.state.coins, coins)
    assert.equal(JSON.parse((await store.read(a.device.id)).state).coins, coins)
  }
})

test('a device that went back to an older copy asks, and never replaces the newer one online', async () => {
  for (const [keep, coins] of [['theirs', 265], ['mine', 115]]) {
    const { tablet, store } = world(), a = tablet()
    const online = async () => JSON.parse((await store.read(a.device.id)).state).coins
    Object.assign(a.state, { earned: 600, rounds: 4 }); a.earn(115); await a.sync.now()
    const older = structuredClone(a.state)
    Object.assign(a.state, { earned: 750, rounds: 5 }); a.earn(150); await a.sync.now()
    a.storage.setItem('miaowtiply-last:' + a.device.id, ''); a.storage.setItem('miaowtiply-game:' + a.device.id, JSON.stringify(older))
    a.state = a.device.load(); a.earn(0) // as an older window saving over it would do
    const next = a.again(); await next.pull(); await next.now()
    assert.deepEqual([a.log, await online()], [['clash'], 265])
    await next.settle(keep)
    assert.deepEqual([a.state.coins, await online()], [coins, coins])
  }
})

test('two windows sharing one revision: the one behind cannot send its old copy', async () => {
  const { tablet, store } = world(), a = tablet()
  Object.assign(a.state, { earned: 600, rounds: 4 }); a.earn(115); await a.sync.now()
  const storage = a.storage, two = deviceStore(storage)
  let held = two.load()
  const other = a.again({ device: two, getState: () => { if (two.changed) held = two.load(); return held } })
  Object.assign(a.state, { coins: 265, earned: 750, rounds: 5 }); assert.ok(a.device.save(a.state))
  assert.equal(two.save({ ...held, coins: 115 }), false)
  await other.now(); await a.sync.now()
  const row = await store.read(a.device.id)
  assert.deepEqual([JSON.parse(row.state).coins, a.log], [265, []])
})

test('a window still on the old version, sending an old copy, is refused by the server and asked', async () => {
  const { tablet, store } = world(), a = tablet(), online = async () => JSON.parse((await store.read(a.device.id)).state).coins
  Object.assign(a.state, { earned: 750, rounds: 5 }); a.earn(265); await a.sync.now()
  a.state = { ...a.state, coins: 115, earned: 600, rounds: 4 }; a.device.setSync({ dirty: true })
  await a.sync.now() // as the old version did: straight to sending, with the latest revision
  assert.deepEqual([a.log, await online(), a.state.coins], [['clash'], 265, 115])
  for (let i = 0; i < 3; i++) await a.sync.now()
  assert.deepEqual(a.log, ['clash']) // asked once, not over and over
  await a.sync.settle('mine')
  assert.deepEqual([await online(), a.device.sync.replace, a.device.sync.dirty], [115, false, false])
})

test('choosing to start again while offline still counts once online, and only once', async () => {
  const { tablet, store, net } = world(), a = tablet(), online = async () => JSON.parse((await store.read(a.device.id)).state)
  Object.assign(a.state, { earned: 750, rounds: 5 }); a.earn(265); await a.sync.now()
  net.up = false
  a.state = newGame(); a.earn(0); a.device.setSync({ replace: true }); await a.sync.now()
  a.state.earned = 10; a.earn(10); await a.sync.now()
  net.up = true; await a.sync.pull()
  assert.deepEqual([a.log, (await online()).earned, a.device.sync.replace], [[], 10, false])
})

test('a save refused for being too busy, or one new game too many, goes by itself later with nothing lost', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const settle = async () => { for (let i = 0; i < 30; i++) await new Promise(setImmediate) }
  const { tablet, store, net } = world(), a = tablet()
  let asked = 0
  a.earn(100)
  net.answer = () => { asked++; return { ok: false, status: 429, json: async () => ({ error: 'later' }) } }
  await a.sync.now()
  assert.deepEqual([asked, a.device.sync.dirty, a.log], [1, true, []])
  t.mock.timers.tick(29_000); await settle(); assert.equal(asked, 1)
  t.mock.timers.tick(1_000); await settle(); assert.equal(asked, 2)
  t.mock.timers.tick(59_000); await settle(); assert.equal(asked, 2) // further apart each time
  t.mock.timers.tick(1_000); await settle(); assert.equal(asked, 3)
  for (let hours = 0; hours < 30; hours++) { t.mock.timers.tick(3_600_000); await settle() }
  assert.ok(asked > 24 && asked < 40, String(asked))
  a.earn(50); net.answer = null
  t.mock.timers.tick(3_600_000); await settle()
  assert.deepEqual([JSON.parse((await store.read(a.device.id)).state).coins, a.device.sync.dirty, a.log], [150, false, []])
})

test('starting the whole game again is not mistaken for an older copy', async () => {
  const { tablet, store } = world(), a = tablet()
  Object.assign(a.state, { earned: 600, rounds: 4 }); a.earn(115); await a.sync.now()
  a.state = newGame(); a.earn(0); a.device.setSync({ replace: true }); await a.sync.pull()
  assert.deepEqual([a.log, JSON.parse((await store.read(a.device.id)).state).coins], [[], 0])
})

test('progress made before online saving is uploaded, whatever the server does first', async () => {
  const answers = { // what goes wrong, before things work
    'nothing there': null,
    'an error': () => ({ ok: false, status: 500, json: async () => ({}) }),
    'throttled': () => ({ ok: false, status: 429, json: async () => ({}) }),
    'no connection or a timeout': () => { throw new Error('timeout') },
    'an empty answer': () => ({ ok: true, status: 200, json: async () => ({}) }),
    'null': () => ({ ok: true, status: 200, json: async () => null }),
    'an empty game': () => ({ ok: true, status: 200, json: async () => ({ revision: 0, state: {} }) }),
    'a broken game': () => ({ ok: true, status: 200, json: async () => ({ revision: 9, state: { version: 2 } }) }),
    'half an answer': () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('cut off') } })
  }
  for (const [name, answer] of Object.entries(answers)) {
    const { tablet, store, net } = world(), a = tablet()
    a.earn(640); a.state.items.push('bed'); a.device.save(a.state)
    const before = JSON.stringify(a.device.load())
    net.answer = answer
    await a.sync.pull(); await a.sync.now()
    assert.equal(JSON.stringify(a.device.load()), before, name)
    assert.deepEqual(a.log, [], name)
    net.answer = null
    await a.sync.pull()
    assert.equal((await store.read(a.device.id)).state, before, name)
    assert.equal(JSON.stringify(a.device.load()), before, name)
    assert.equal(a.device.sync.dirty, false, name)
  }
})

test('an empty game is not sent', async () => {
  const { tablet, store } = world(), a = tablet()
  await a.sync.pull(); await a.sync.now()
  assert.equal(await store.read(a.device.id), null)
})

test('playing offline is sent later, and a lost reply is not a clash', async () => {
  const { net, tablet, store } = world(), a = tablet()
  net.up = false
  a.earn(10); await a.sync.now(); await a.sync.pull()
  assert.equal(a.device.sync.dirty, true)
  net.up = net.loseReply = true
  await a.sync.now(); a.earn(5); await a.sync.now(); await a.sync.now()
  assert.equal(JSON.parse((await store.read(a.device.id)).state).coins, 15)
  assert.deepEqual([a.log, a.device.sync.dirty], [[], false])
})

test('a save from a newer version online is never overwritten', async () => {
  const { tablet, store } = world(), a = tablet()
  a.earn(10); await a.sync.now()
  const future = JSON.stringify({ ...a.state, version: SCHEMA + 1, coins: 999 })
  await store.write(a.device.id, future, 1)
  a.earn(1); await a.sync.now(); await a.sync.pull(); await a.sync.now()
  assert.equal((await store.read(a.device.id)).state, future)
  assert.ok(a.log.includes('newer') && !a.log.includes('fresh'))
})

test('a game that will not open is never sent, and comes back from online', async () => {
  for (const kind of ['newer', 'unreadable']) {
    const { tablet, store } = world(), a = tablet()
    a.earn(70); await a.sync.now()
    const good = (await store.read(a.device.id)).state
    let problem = kind, fresh = null
    const s = a.again({ problem: () => problem, onFresh: g => { fresh = g; problem = null } })
    a.device.setSync({ dirty: true })
    a.state = { ...a.state, coins: 0, facts: {} }
    await s.now(); await s.pull(); await s.now()
    assert.equal((await store.read(a.device.id)).state, good)
    assert.equal(fresh?.coins, kind === 'newer' ? undefined : 70)
  }
})

test('with no API address nothing is sent', async () => {
  const device = deviceStore(box()), sync = createSync({ api: '', device, getState: () => device.load(), fetch: () => assert.fail('sent') })
  sync.soon(); await sync.now(); await sync.pull()
})

function updater({ published = 'new', html = 'new', safe = true } = {}) {
  const t = { published, html, safe, time: 0, reloads: 0, memory: box() }
  t.u = createUpdater({
    current: 'old', page: '/', memory: t.memory, now: () => t.time, isSafe: () => t.safe, reload: () => t.reloads++,
    fetch: async url => { if (t.down) throw new Error('offline'); return url === '/' ? { text: async () => `<script src="js/app.js?v=${t.html}"></script>` } : { json: async () => ({ version: t.published }) } }
  })
  return t
}

test('an update waits for a safe moment', async () => {
  const t = updater({ safe: false })
  await t.u.check(); await t.u.check()
  assert.equal(t.reloads, 0)
  t.safe = true
  assert.equal(t.u.moveIfSafe(), true)
  assert.equal(t.reloads, 1)
})

test('no reload when nothing is new, offline, or the page is still the old one', async () => {
  for (const t of [updater({ published: 'old' }), updater({ html: 'old' }), Object.assign(updater(), { down: true })]) {
    await t.u.check()
    assert.equal(t.reloads, 0)
  }
})

test('if a reload brings the old version back it does not loop', async () => {
  const t = updater()
  for (let minute = 0; minute < 9; minute++) { t.time = minute * 60000; await t.u.check() }
  assert.equal(t.reloads, 1)
  t.time = 11 * 60000; await t.u.check()
  assert.equal(t.reloads, 2)
})

// Two devices with the same game, both up to date
async function pair() {
  const w = world(), a = w.tablet(), b = w.tablet()
  a.answer('7x8'); a.endRound(); await a.sync.now()
  await b.join(a.device.id)
  return { ...w, a, b, online: async () => JSON.parse((await w.store.read(a.device.id)).state) }
}

test('waking with nothing unsent takes the newer game without asking', async () => {
  const { a, b } = await pair()
  b.answer('6x6'); b.endRound(); b.buy(5); await b.sync.now()
  await a.sync.pull()
  assert.deepEqual([a.state.coins, a.state.rounds, a.log, a.device.sync.dirty], [15, 2, ['fresh'], false])
})

test('a round played on each device is kept from both', async () => {
  const { a, b, online } = await pair()
  b.answer('6x6'); b.answer('7x8'); b.endRound(); b.buy(5); await b.sync.now()
  a.answer('3x4'); a.answer('7x8'); await a.sync.pull() // woken half way through a round
  assert.deepEqual([a.log, a.state.coins], [['joined'], 45])
  a.answer('9x9'); a.endRound(); await a.sync.now()
  const s = await online()
  assert.deepEqual([s.coins, s.earned, s.rounds, s.facts['7x8'].seen, s.facts['3x4'].seen, s.facts['6x6'].seen, s.facts['9x9'].seen], [55, 60, 3, 3, 1, 1, 1])
  await b.sync.pull()
  assert.deepEqual([b.state.coins, b.log], [55, ['fresh']])
})

test('rounds are added once only, however often both devices take turns', async () => {
  const { a, b, online } = await pair()
  for (let i = 0; i < 5; i++) {
    b.answer('6x6'); b.endRound(); await b.sync.now()
    a.answer('3x4'); a.endRound(); await a.sync.now()
  }
  await b.sync.now(); await b.sync.pull()
  const s = await online()
  assert.deepEqual([s.coins, s.rounds, s.facts['6x6'].seen, s.facts['3x4'].seen], [110, 11, 5, 5])
  assert.ok(![...a.log, ...b.log].includes('clash'))
})

test('a round played offline is added when the connection is back', async () => {
  const { a, b, net, online } = await pair()
  b.answer('6x6'); await b.sync.now()
  net.up = false
  const off = a.again({ online: () => false, join: s => a.unsent.addTo(s, a.state) })
  a.answer('3x4'); a.endRound(); await off.now()
  assert.deepEqual(a.device.sync.sent, []) // never left, so it is certain it is not there
  net.up = true; await a.sync.pull()
  const s = await online()
  assert.deepEqual([s.coins, s.rounds, a.log], [30, 2, ['joined']])
})

test('the player is asked when it cannot be added safely', async () => {
  const cases = {
    'something was bought here': ({ a }) => { a.answer('3x4'); a.buy(5) },
    'a save may have got there, as its reply was lost': async ({ a, b, net }) => { net.loseReply = true; a.answer('3x4'); await a.sync.now(); a.answer('3x4'); await b.sync.pull() },
    'the other game was started again': ({ a, b }) => { b.state = newGame(); b.device.setSync({ replace: true }); a.answer('3x4') },
    'the page was opened afresh since': ({ a }) => { a.answer('3x4'); a.unsent.none(); a.unsent.other(a.state.saved) }
  }
  for (const [name, set] of Object.entries(cases)) {
    const p = await pair()
    await set(p)
    p.b.earn(1); await p.b.sync.now()
    const before = p.a.state.coins, there = (await p.online()).coins
    await p.a.sync.pull()
    assert.deepEqual([p.a.log, p.a.state.coins, (await p.online()).coins], [['clash'], before, there], name)
  }
})

test('a look that does not get through is tried again, even with nothing to send', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { a, b, net } = await pair()
  b.answer('6x6'); await b.sync.now()
  net.up = false; await a.sync.pull()
  assert.equal(a.state.coins, 10)
  net.up = true; t.mock.timers.tick(30_000)
  for (let i = 0; i < 30; i++) await new Promise(setImmediate)
  assert.equal(a.state.coins, 20)
})

test('sleep is noticed once, by the first sign of life, and not while hidden', () => {
  let time = 0, hidden = false, woke = 0
  const w = createWatch({ onWake: () => woke++, hidden: () => hidden, now: () => time })
  for (let i = 0; i < 20; i++) { time += 5000; w.tick() }
  assert.equal(woke, 0)
  time += 3_600_000
  assert.deepEqual([w.stir(), w.stir(), w.tick(), woke], [true, false, false, 1]) // asleep without ever being hidden
  hidden = true
  for (let i = 0; i < 8; i++) { time += 5000; w.tick() }
  assert.equal(woke, 1)
  hidden = false
  assert.deepEqual([w.stir(), woke], [true, 2])
  time += 20_000
  assert.equal(w.stir(), false) // a quick look away
})
