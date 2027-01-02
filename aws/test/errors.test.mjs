import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { intake, daily, checked, kindOf, A_DAY } from '../api/errors.mjs'
import { group, show } from '../errors.mjs'
import { createReporter, browserOf } from '../../js/errors.js'
import { scrub } from '../../js/scrub.js'
import { newId } from '../../js/save.js'

const body = f => readFileSync(new URL(f, import.meta.url), 'utf8').split('\n').slice(1).join('\n')
const SILK = 'Mozilla/5.0 (Linux; Android 11; KFTRWI) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 like Chrome/120.0.6099.230 Safari/537.36'
const good = { version: '0a1b2c3d', message: 'TypeError: x is undefined', stack: 'at place (js/app.js:10:5)', screen: 'place', browser: 'Silk 120', device: 'Fire tablet', online: true }

function server() {
  const t = { count: 0, rows: new Map(), kinds: new Set(), fresh: [], busy: false, calls: 0 }
  const store = {
    count: async (_, most) => { t.calls++; if (t.busy) throw Object.assign(new Error(), { name: 'ThrottlingException' }); return t.count < most && !!++t.count },
    add: async (day, kind, report) => { const k = day + kind, n = (t.rows.get(k)?.n ?? 0) + 1; t.rows.set(k, { n, report }); return n },
    firstSeen: async (day, kind) => { if (!t.kinds.has(kind)) { t.kinds.add(kind); t.fresh.push(day) } },
    newOn: async day => t.fresh.filter(d => d === day).length
  }
  t.store = store; t.time = new Date('2027-01-02T10:00:00Z')
  const run = intake(store, { origin: 'https://bradi.sh', now: () => t.time })
  t.post = async (b, origin = 'https://bradi.sh') => (await run({ headers: { origin }, body: typeof b === 'string' ? b : JSON.stringify(b) })).statusCode
  return t
}
const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m } }
function device(o = {}) {
  const t = { server: server(), local: box(), session: box(), up: true, sent: [], time: new Date('2027-01-02T10:00:00Z') }
  t.open = () => createReporter({
    api: 'api', version: '0a1b2c3d', local: () => t.local, session: () => t.session, ua: SILK, online: () => t.up, now: () => t.time,
    game: () => ({ screen: 'place', hide: ['Moon Pie'] }),
    fetch: async (url, { body, headers }) => { if (t.fail) throw new Error('no'); t.sent.push({ url, headers, body }); const status = await t.server.post(body); return { ok: status < 300, status } }, ...o
  })
  t.r = t.open()
  return t
}
const error = (message, line = 1) => Object.assign(new Error(message), { stack: `Error: ${message}\n    at place (https://bradi.sh/miaowtiply/js/app.js?v=0a1b2c3d:${line}:5)` })

test('the two copies of the scrubber are the same', () => assert.equal(body('../api/scrub.mjs'), body('../../js/scrub.js')))

test('nothing personal gets through, in the browser or on the server', () => {
  const id = newId()
  for (const [text, want] of [
    [`Bad ${id} here`, 'Bad [id] here'], [`x ${id.replaceAll('-', '')}`, 'x [id]'], [`x ${id.toUpperCase().replaceAll('-', ' ')}`, 'x [id]'],
    [`at https://bradi.sh/miaowtiply/#player=${id}`, 'at [address]'], ['see https://bradi.sh/miaowtiply/?a=b#c', 'see [address]'],
    ['go (https://bradi.sh/miaowtiply/js/app.js?v=0a1b2c3d:12:34)', 'go (js/app.js:12:34)'], ['go@https://bradi.sh/miaowtiply/js/app.js?v=0a1b2c3d:12:34', 'go@js/app.js:12:34'],
    ['mail someone@example.com now', 'mail [address] now'],
    [`Unexpected token 'M', "{"name":"Moon Pie","coins":12}" is not valid JSON`, `Unexpected token 'M', "..." is not valid JSON`],
    ['Moon Pie is not a function', '[name] is not a function'], ["reading 'trust'", "reading 'trust'"], ["bad '7 x 8 = 56'", "bad '...'"],
    ["Unexpected token ';'", "Unexpected token ';'"],
    ['\x1b[31mred\u202e', '?[31mred?']
  ]) assert.equal(scrub(text, ['Moon Pie']), want)
  assert.equal(checked(JSON.stringify({ ...good, message: 'Lost ' + id })).message, 'Lost [id]')
})

test('a report says what broke and on what, and no more', async () => {
  const t = device(), id = newId()
  await t.r.report(error(`No cat for ${id} called Moon Pie`))
  const [{ url, headers, body }] = t.sent
  assert.deepEqual([url, Object.keys(headers)], ['api/error', ['content-type']])
  assert.deepEqual(JSON.parse(body), { version: '0a1b2c3d', message: 'No cat for [id] called [name]', stack: 'at place (js/app.js:1:5)', screen: 'place', browser: 'Silk 120', device: 'Fire tablet', online: true })
  assert.equal(t.server.rows.size, 1)
})

test('once a session for each, and a few a day', async () => {
  const t = device()
  for (let i = 0; i < 4; i++) await t.r.report(error('same'))
  t.r = t.open(); await t.r.report(error('same')) // reloaded
  assert.equal(t.sent.length, 1)
  for (let i = 0; i < 20; i++) await t.r.report(error('other', i + 2))
  assert.equal(t.sent.length, 5)
  t.time = new Date('2027-01-03T10:00:00Z'); await t.r.report(error('tomorrow'))
  assert.equal(t.sent.length, 6)
})

test('offline it waits, then goes once; and a server that fails is not asked for ever', async () => {
  const t = device()
  t.up = false
  await t.r.report(error('offline one'))
  assert.equal(t.sent.length, 0)
  t.up = true; t.r = t.open(); await t.r.send(); await t.r.send()
  assert.deepEqual([t.sent.length, JSON.parse(t.sent[0].body).online], [1, false])
  t.server.busy = true; await t.r.report(error('busy'))
  for (let i = 0; i < 10; i++) await t.r.send()
  assert.equal(t.sent.length, 4)
  t.fail = true; await t.r.report(error('no reply')); for (let i = 0; i < 10; i++) await t.r.send()
  assert.equal(JSON.parse(t.local.getItem('miaowtiply-errors')).waiting.length, 0)
})

test('it never throws, whatever it is given and however broken the browser is', async () => {
  const throws = () => { throw new Error('denied') }
  for (const o of [{}, { local: throws, session: throws }, { game: throws }, { fetch: throws }, { ua: undefined }])
    for (const e of [undefined, null, 'text', 5, {}, { message: {} }, new Proxy({}, { get: throws })]) await device(o).r.report(e)
})

test('devices are told apart', () => {
  const of = (ua, touch) => Object.values(browserOf(ua, touch)).join(', ')
  assert.equal(of(SILK), 'Fire tablet, Silk 120')
  assert.equal(of('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'), 'iPhone, Safari 18')
  assert.equal(of('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15', 5), 'iPad, Safari 17')
  assert.equal(of('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'), 'Mac, Chrome 130')
})

test('the server takes only what it expects', async () => {
  const s = server()
  assert.equal(await s.post(good), 204)
  for (const bad of ['', 'no', '[]', 'null', '{}', { ...good, player: newId() }, { ...good, device: 'Toaster' }, { ...good, version: 'x' }, { ...good, screen: '<b>' }, { ...good, browser: 'a'.repeat(50) }, { ...good, online: 'yes' }, { ...good, message: '' }, { ...good, message: 'a'.repeat(301) }, { ...good, stack: 'a'.repeat(1501) }, 'x'.repeat(5000)]) assert.equal(await s.post(bad), 400)
  assert.equal(await s.post(good, 'https://elsewhere.test'), 403)
  assert.equal(s.calls, 1) // refused before any database work
})

test('a flood stops at the daily limit, without asking the database each time', async () => {
  const s = server()
  for (let i = 0; i < A_DAY; i++) assert.equal(await s.post(good), 204)
  for (let i = 0; i < 50; i++) assert.equal(await s.post(good), 429)
  assert.equal(s.calls, A_DAY + 1)
  s.time = new Date('2027-01-03T00:00:01Z'); s.count = 0
  assert.equal(await s.post(good), 204)
  s.busy = true
  assert.equal(await s.post(good), 429)
})

test('one email a day at most, only for new kinds, quoting nothing', async () => {
  const s = server(), mails = [], mail = at => daily(s.store, async (...m) => mails.push(m), () => new Date(at))()
  await s.post(good); await s.post({ ...good, stack: 'at place (js/app.js:99:1)', version: 'ffffffff' }); await s.post({ ...good, message: 'Another <script>' })
  await mail('2027-01-03T07:00:00Z')
  assert.equal(mails.length, 1)
  assert.match(mails[0][1], /^2 new kinds of error on 2027-01-02/)
  assert.ok(!mails[0].join().includes('script>'))
  s.time = new Date('2027-01-03T10:00:00Z'); await s.post(good)
  await mail('2027-01-04T07:00:00Z')
  assert.equal(mails.length, 1)
})

test('the list is grouped, and safe to show in a terminal', () => {
  const row = (day, times, o) => { const r = { ...good, ...o }; return { pk: { S: 'seen#' + day }, sk: { S: kindOf(r) }, times: { N: String(times) }, lastAt: { S: day + 'T10:00:00Z' }, expires: { N: '1801000000' }, report: { M: Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'boolean' ? { BOOL: v } : { S: v }])) } } }
  const Items = [row('2027-01-01', 2), row('2027-01-02', 3, { device: 'iPhone' }), row('2027-01-02', 1, { message: 'evil \x1b]0;title\x07 \x1b[2J' }), { ...row('2026-11-01', 9), expires: { N: '1' } }, { pk: { S: 'day#2027-01-02' }, sk: { S: 'count' } }]
  const text = show(group({ Items }, Date.parse('2027-01-02')))
  assert.match(text, /^5 x {2}TypeError: x is undefined\n +last 2027-01-02 10:00 UTC, on 2 days/)
  assert.match(text, /iPhone, Silk 120/)
  assert.ok(!/[^\x20-\x7e\n]/.test(text))
  assert.equal(show([]), 'No errors reported in the last 30 days.')
})
