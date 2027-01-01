// Notices when a newer version of the game has been published, and moves to it at a safe moment.
// It never saves first: everything is saved as it happens, and this window's copy may be older than another's.
export function createUpdater({ current, page, isSafe, reload, memory, fetch = globalThis.fetch.bind(globalThis), now = Date.now, retryMs = 600000 }) {
  let ready = null
  const TRIED = 'miaowtiply-update-tried'

  async function check() {
    try {
      const { version } = await (await fetch(`version.json?t=${now()}`, { cache: 'no-store' })).json()
      if (!version || version === current) { ready = null; return }
      // Should a reload ever bring the old version back, wait a while and never loop
      const tried = JSON.parse(memory.getItem(TRIED) ?? 'null')
      if (tried?.version === version && now() - tried.at < retryMs) return
      // Also refreshes the browser's own copy of the page, so the reload gets this one
      const html = await (await fetch(page, { cache: 'reload' })).text()
      if (!html.includes(`js/app.js?v=${version}"`)) return
      ready = version
      moveIfSafe()
    } catch { /* offline, or still being published: try again next time */ }
  }
  function moveIfSafe() {
    if (!ready || !isSafe()) return false
    memory.setItem(TRIED, JSON.stringify({ version: ready, at: now() }))
    ready = null
    reload()
    return true
  }
  return { check, moveIfSafe }
}
