// Notices when a newer version of the game has been published, and moves to it at a safe moment.
// It never saves first: everything is saved as it happens, and this window's copy may be older than another's.
// offline: where there is an offline copy, all of the new version is stored before moving.
export function createUpdater({ current, page, isSafe, reload, memory, offline = null, online = () => true, fetch = globalThis.fetch.bind(globalThis), now = Date.now, retryMs = 600000, giveUpMs = 1800000 }) {
  let ready = null, stored = false, busy = false
  const TRIED = 'miaowtiply-update-tried', FAILED = 'miaowtiply-update-failed'
  const read = key => JSON.parse(memory.getItem(key) ?? 'null')

  async function check() {
    if (busy) return
    busy = true
    try {
      const { version } = await (await fetch(`version.json?t=${now()}`, { cache: 'no-store' })).json()
      if (!version || version === current) { ready = null; return }
      // Should a reload ever bring the old version back, wait a while and never loop
      const tried = read(TRIED)
      if (tried?.version === version && now() - tried.at < retryMs) return
      // Also refreshes the browser's own copy of the page, so the reload gets this one
      const html = await (await fetch(page, { cache: 'reload' })).text()
      if (!html.includes(`js/app.js?v=${version}"`)) return
      stored = false
      if (await offline?.inUse()) {
        // The worker brought the old version back: do without it, so it can't keep a device there
        if (tried?.version === version) await offline.remove()
        else if (await offline.fetchAll(version, read(FAILED)?.version === version ? read(FAILED).times : 0)) stored = true
        else {
          const failed = read(FAILED), f = failed?.version === version ? failed : { version, since: now(), times: 0 }
          f.times++
          memory.setItem(FAILED, JSON.stringify(f))
          // Half a version is never used. After half an hour of trying, do without the worker.
          if (f.times < 5 || now() - f.since < giveUpMs) return
          await offline.remove()
        }
      }
      ready = version
      moveIfSafe()
    } catch { /* offline, or still being published: try again next time */ } finally { busy = false }
  }
  function moveIfSafe() {
    if (!ready || !isSafe() || !stored && !online()) return false
    memory.setItem(TRIED, JSON.stringify({ version: ready, at: now() }))
    ready = null
    reload()
    return true
  }
  return { check, moveIfSafe }
}
