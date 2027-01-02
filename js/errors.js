// Tells us when something breaks, without who it happened to: never a player ID, a name, an answer or a saved game.
// It runs beside the game, not as part of it. The page loads it first, nothing imports it, and if it fails the game never knows.
import { ONLINE } from './config.js'
import { scrub } from './scrub.js'

const EACH_DAY = 5, TRIES = 3, KEEP = 5

export function browserOf(ua = '', touch = 0) {
  const device = /\bKF[A-Z]{2,}|Silk|Kindle/.test(ua) ? 'Fire tablet' : /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || /Macintosh/.test(ua) && touch > 1 ? 'iPad'
    : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Other'
  const [, name, version] = ua.match(/(Silk|Edg|Firefox|FxiOS|CriOS|Chrome)\/(\d+)/) ?? []
  const safari = ua.match(/Version\/(\d+).*Safari/)
  return { device, browser: name ? `${name} ${version}` : safari ? `Safari ${safari[1]}` : 'Other' }
}

// local and session: where to remember what was sent. game(): { screen, hide } from the game, if it has started
export function createReporter({ api, version, local, session, game = () => ({}), online = () => true, ua = '', touch = 0, now = () => new Date(), fetch }) {
  const SEEN = 'miaowtiply-errors-seen', BOX = 'miaowtiply-errors'
  let busy = false
  const seen = new Set()
  const read = () => { try { return { day: '', count: 0, waiting: [], ...JSON.parse(local().getItem(BOX)) } } catch { return { day: '', count: 0, waiting: [] } } }
  const write = box => { try { local().setItem(BOX, JSON.stringify(box)) } catch { /* full or not allowed: then it is not kept */ } }

  function report(error, screen) {
    try {
      const { screen: on, hide = [] } = game() ?? {}
      const message = scrub(`${error?.name && error.name !== 'Error' ? error.name + ': ' : ''}${error?.message ?? error}`, hide) || 'Unknown'
      // Only the lines that say where, as browsers differ on whether the message comes first
      const stack = scrub(String(error?.stack ?? '').split('\n').filter(l => /^\s*at |@/.test(l) && !l.includes(error?.message || '\0')).slice(0, 8).map(l => l.trim()).join('\n'), hide, 1000)
      const key = message + '|' + stack.split('\n')[0]
      try { for (const k of JSON.parse(session().getItem(SEEN)) ?? []) seen.add(k) } catch { /* only this page, then */ }
      if (seen.has(key)) return
      seen.add(key)
      try { session().setItem(SEEN, JSON.stringify([...seen].slice(-30).map(k => k.slice(0, 400)))) } catch { /* as above */ }
      const box = read(), day = now().toISOString().slice(0, 10)
      if (box.day !== day) Object.assign(box, { day, count: 0 })
      if (box.count >= EACH_DAY || box.waiting.length >= KEEP) return
      box.count++
      const where = /^[A-Za-z]{1,30}$/.test(screen ?? on ?? '') ? screen ?? on : 'unknown'
      box.waiting.push({ tries: 0, report: { version: /^[0-9a-f]{8}$/.test(version) ? version : 'unstamped', message, stack, screen: where, ...browserOf(ua, touch), online: online() } })
      write(box)
      return send()
    } catch { /* never a second error */ }
  }

  async function send() {
    if (busy || !api || !online()) return
    busy = true
    try {
      for (let n = read().waiting.length; n > 0; n--) {
        const box = read(), first = box.waiting.shift()
        if (!first) break
        // Written first, so that a page that closes now can't send it for ever
        if (++first.tries < TRIES) box.waiting.push(first)
        write(box)
        const r = await fetch(api + '/error', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(first.report), keepalive: true, credentials: 'omit', signal: AbortSignal.timeout?.(8000) })
        if (r.ok || r.status < 429) { const after = read(); after.waiting = after.waiting.filter(w => JSON.stringify(w.report) !== JSON.stringify(first.report)); write(after) }
        else break // too busy: another time
      }
    } catch { /* offline: it waits */ } finally { busy = false }
  }
  return { report, send }
}

// In a browser, listen. Not in the tests.
if (globalThis.document) {
  const base = new URL('../', import.meta.url).href
  const reporter = createReporter({
    api: ONLINE.api, version: new URL(import.meta.url).searchParams.get('v') ?? '', local: () => localStorage, session: () => sessionStorage,
    game: () => window.miaowtiplyNow?.() ?? { screen: 'starting' }, online: () => navigator.onLine, ua: navigator.userAgent, touch: navigator.maxTouchPoints,
    fetch: (...a) => window.fetch(...a)
  })
  const nothing = m => /ResizeObserver loop|^Script error/.test(m ?? '')
  addEventListener('error', e => {
    const file = e.target !== window && (e.target?.src || e.target?.href)
    if (file) { if (String(file).startsWith(base)) reporter.report({ message: `Could not load ${file}` }) }
    else if (!nothing(e.message) && (!e.filename || e.filename.startsWith(base))) {
      const at = `at ${e.filename}:${e.lineno}:${e.colno}`, { name, message, stack } = e.error ?? { message: e.message }
      reporter.report({ name, message, stack: stack?.includes('/js/') ? stack : at }) // code that can't be read has no stack
    }
  }, true)
  addEventListener('unhandledrejection', e => { const stack = e.reason?.stack ?? ''; if (!/https?:/.test(stack) || stack.includes(base)) reporter.report(e.reason ?? 'Nothing given') })
  navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.miaowtiplyError) reporter.report(e.data.miaowtiplyError, 'worker') })
  addEventListener('online', () => reporter.send())
  // The check in index.html gave up on a stored version
  try { if (sessionStorage.getItem('miaowtiply-rescued') === '1') { sessionStorage.setItem('miaowtiply-rescued', '2'); reporter.report('A stored version would not start', 'starting') } } catch { /* never mind */ }
  setTimeout(() => reporter.send(), 10_000)
}
