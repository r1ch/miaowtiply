// Takes in reports of errors in the game. A function of its own, with a table of its own: it cannot see saved games.
import { createHash } from 'node:crypto'
import { scrub } from './scrub.mjs'

export const A_DAY = 200, KEEP_DAYS = 30, MAX_REPORT = 4000
const DEVICES = ['Fire tablet', 'iPhone', 'iPad', 'Android', 'Mac', 'Windows', 'Other']
const SHAPE = {
  version: v => /^([0-9a-f]{8}|unstamped)$/.test(v),
  message: v => typeof v === 'string' && v.length > 0 && v.length <= 300,
  stack: v => typeof v === 'string' && v.length <= 1500,
  screen: v => /^[A-Za-z]{1,30}$/.test(v),
  browser: v => /^[A-Za-z]{1,20}( \d{1,4})?$/.test(v),
  device: v => DEVICES.includes(v),
  online: v => typeof v === 'boolean'
}

// Exactly these fields and nothing else, or null
export function checked(text) {
  if (typeof text !== 'string' || Buffer.byteLength(text) > MAX_REPORT) return null
  let r
  try { r = JSON.parse(text) } catch { return null }
  if (!r || typeof r !== 'object' || Object.keys(r).length !== Object.keys(SHAPE).length) return null
  if (!Object.entries(SHAPE).every(([k, ok]) => Object.hasOwn(r, k) && ok(r[k]))) return null
  return { ...r, message: scrub(r.message), stack: scrub(r.stack, [], 1500) }
}

// The same mistake in the same place is one kind, whatever the version or the line numbers
export const kindOf = r => createHash('sha256').update(r.message.replace(/\d+/g, '#') + '|' + (r.stack.match(/(?:js\/[\w.-]+|sw\.js)/)?.[0] ?? '')).digest('hex').slice(0, 12)

export function intake(store, { origin, now = () => new Date() } = {}) {
  let full = '' // the day that has had enough, so the rest of it costs no database work
  const reply = statusCode => ({ statusCode, headers: { 'cache-control': 'no-store' }, body: '' })
  return async event => {
    try {
      if (origin && event.headers?.origin !== origin) return reply(403)
      const report = checked(event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body)
      if (!report) return reply(400)
      const at = now(), day = at.toISOString().slice(0, 10), expires = Math.floor(at / 1000) + KEEP_DAYS * 86400
      if (full === day || !await store.count(day, A_DAY, expires)) { full = day; return reply(429) }
      const kind = kindOf(report)
      if (await store.add(day, kind, report, at.toISOString(), expires) === 1) await store.firstSeen(day, kind, expires)
      return reply(204)
    } catch (e) {
      console.error(e.name) // the name only
      return reply(e.name === 'ProvisionedThroughputExceededException' || e.name === 'ThrottlingException' ? 429 : 500)
    }
  }
}

// Once a day: one email if yesterday brought anything new. It says how many, and never quotes a report.
export const daily = (store, send, now = () => new Date()) => async () => {
  const day = new Date(now() - 86400_000).toISOString().slice(0, 10), n = await store.newOn(day)
  if (n) await send('New errors in Miaowtiply', `${n} new ${n === 1 ? 'kind' : 'kinds'} of error on ${day}.\n\nTo see ${n === 1 ? 'it' : 'them'}, in the miaowtiply folder:\n\n    ./aws/errors.sh --profile miaowtiply\n`)
  return n
}
