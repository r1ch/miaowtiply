// Keeps a game saved online too. Playing never waits for it: changes are kept here and sent when they can be.
// Does nothing at all while there is no API address in config.js.
import { upgrade, isBlank, isOlder, SaveProblem } from './save.js'

export function createSync({ api, device, getState, onFresh, onClash, onNewer, onJoined = () => {}, join = () => null, online = () => globalThis.navigator?.onLine !== false, problem = () => null, fetch = globalThis.fetch.bind(globalThis), wait = 8000 }) {
  let timer = null, busy = null, clash = null, misses = 0
  let cutOff = false // the last try did not reach the server at all
  let unsure = false // the last look did not get through, so there may be something newer

  // A save that did not get through goes again by itself: in half a minute, then less and less often, up to an hour
  const again = () => {
    clearTimeout(timer)
    timer = setTimeout(() => { timer = null; queue(unsure ? pull : push) }, Math.min(30_000 * 2 ** misses++, 3_600_000))
    timer.unref?.() // in Node, never keeps the tests waiting
  }

  // The ID travels in a header, never in an address, so it stays out of web logs
  // A save carries on even if the page is put to sleep while sending it, unless it is over the browser's limit for that
  const call = async (method, id, data) => {
    const body = data && JSON.stringify(data)
    const reply = fetch(api + '/game', {
      method, headers: { 'x-player': id, ...(body && { 'content-type': 'application/json' }) },
      body, keepalive: !!body && body.length < 60_000, cache: 'no-store', signal: AbortSignal.timeout(10000)
    })
    try { const r = await reply; cutOff = false; return r } catch (e) { cutOff = true; throw e }
  }

  // { found: 'yes', revision, state } or { found: 'no' | 'offline' | 'newer' }
  async function look(id) {
    let reply
    try {
      const r = await call('GET', id)
      if (r.status === 404) return { found: 'no' }
      if (!r.ok) return { found: 'offline' }
      reply = await r.json()
      if (!(reply.revision > 0)) return { found: 'offline' } // not an answer we understand
    } catch { return { found: 'offline' } }
    try { return { found: 'yes', revision: reply.revision, state: upgrade(reply.state) } } catch (e) {
      if (e instanceof SaveProblem && e.kind === 'newer') { onNewer(); return { found: 'newer' } }
      return { found: 'offline' }
    }
  }

  // The server has something this device has not seen
  function meet(theirs) {
    const mine = device.sync
    if (theirs.state.saved && mine.sent.includes(theirs.state.saved) && (mine.replace || !isOlder(getState(), theirs.state))) { // our own save, whose reply got lost
      device.setSync({ revision: theirs.revision, sent: [] })
      return push()
    }
    if (!mine.dirty || isBlank(getState())) {
      device.take(device.id, theirs.state, theirs.revision)
      return onFresh(theirs.state)
    }
    // Only rounds are unsent, and none of them can be there already: add them to the newer game, so both are kept
    const joined = !mine.sent.length && !mine.replace && join(theirs.state)
    if (joined) {
      device.take(device.id, theirs.state, theirs.revision)
      onJoined(joined)
      return push()
    }
    clash = theirs
    onClash(theirs)
  }

  async function push() {
    if (clash || problem() || !device.sync.dirty) return // a game that will not open is never sent
    if (!device.sync.revision && isBlank(getState())) return // nothing worth sending yet
    if (!online()) return again()
    const id = device.id, state = structuredClone(getState()), { replace, sent } = device.sync
    const refused = () => device.setSync({ sent }) // this one certainly did not get there
    device.setSync({ sent: [...sent, state.saved].slice(-20) })
    try {
      const r = await call('PUT', id, { revision: device.sync.revision, state, ...replace && { replace } })
      if (id !== device.id) return
      if (r.ok) {
        const { revision } = await r.json()
        misses = 0
        if (revision > 0) device.setSync({ revision, dirty: getState().saved !== state.saved, sent: [], replace: false, acked: state.saved ?? 0 })
      }
      else if (r.status === 409) {
        refused()
        const theirs = await look(id)
        if (theirs.found === 'yes' && id === device.id) await meet(theirs)
        else if (theirs.found === 'offline') again()
      }
      else { if (r.status < 500) refused(); again() } // too busy, or no more new games today
    } catch { again() } // offline: it stays dirty and goes later
  }

  // At the very revision this device follows, the server should never be ahead. If it is, this device has gone back to
  // an older copy, which must not replace the newer one unasked.
  const wentBack = theirs => device.sync.dirty && !device.sync.replace && isOlder(getState(), theirs.state)

  async function pull() {
    if (clash || problem() === 'newer') return
    const id = device.id, theirs = await look(id)
    if (id !== device.id) return
    unsure = theirs.found === 'offline'
    if (!unsure) misses = 0
    if (theirs.found === 'yes' && problem()) { // the copy here is broken, the one online is not
      device.take(id, theirs.state, theirs.revision)
      return onFresh(theirs.state)
    }
    if (theirs.found === 'yes' && theirs.revision > device.sync.revision) return meet(theirs)
    if (theirs.found === 'yes' && theirs.revision === device.sync.revision && wentBack(theirs)) {
      clash = theirs
      return onClash(theirs)
    }
    if (theirs.found === 'yes' && theirs.revision < device.sync.revision) device.setSync({ revision: theirs.revision, dirty: true })
    if (theirs.found === 'no') device.setSync({ revision: 0, dirty: true })
    if (theirs.found === 'yes' || theirs.found === 'no') return push()
    if (unsure) again()
  }

  // One conversation with the server at a time
  const queue = job => busy = (busy ?? Promise.resolve()).then(job)
  const on = !!api
  return {
    on, look,
    soon() { if (on && !timer) timer = setTimeout(() => { timer = null; queue(push) }, wait) },
    now: async () => { if (on) { clearTimeout(timer); timer = null; await queue(push) } },
    pull: async () => { if (on) await queue(pull) },
    get cutOff() { return cutOff },
    get clash() { return clash },
    async settle(keep) { // 'mine' or 'theirs'
      const theirs = clash
      clash = null
      if (keep === 'theirs') { device.take(device.id, theirs.state, theirs.revision); return onFresh(theirs.state) }
      device.setSync({ revision: theirs.revision, dirty: true, replace: true })
      await queue(push)
    }
  }
}
