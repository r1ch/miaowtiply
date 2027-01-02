// Keeps a complete copy of the game on the device, so that it opens without a connection. The worker that does it is sw.js.
// Saved games are not part of it: they are in save.js, and nothing here goes near them.
const PRE = 'miaowtiply-'
const versionOf = worker => worker && new URL(worker.scriptURL).searchParams.get('v')

export function createOffline({ version, wanted, workers = globalThis.navigator?.serviceWorker, caches = globalThis.caches, log = console.warn }) {
  const can = !!workers && !!caches
  const here = () => workers.getRegistration('./')

  // True once every file of that version is on the device, and the next page to open will be that version
  // The second try goes past any old answer held on the way, which the site's cache can keep for hours
  const fetchAll = async v => await attempt(`sw.js?v=${v}`, v) || await attempt(`sw.js?v=${v}&r=${Date.now()}`, v)
  async function attempt(url, v) {
    try {
      const reg = await workers.register(url, { updateViaCache: 'none' })
      const worker = [reg.installing, reg.waiting, reg.active].find(w => versionOf(w) === v)
      if (!worker) return false
      await new Promise(done => {
        const look = () => { if (['activated', 'redundant'].includes(worker.state)) done() }
        worker.addEventListener('statechange', look)
        look()
      })
      return worker.state === 'activated'
    } catch (e) { log('No offline copy this time:', e.message); return false }
  }

  // Back to loading everything from the site
  async function remove() {
    if (!can) return
    try {
      await (await here())?.unregister()
      for (const name of await caches.keys()) if (name.startsWith(PRE)) await caches.delete(name)
    } catch (e) { log(e.message) }
  }

  return {
    fetchAll, remove,
    // Is a worker looking after this device? If not, updates just reload from the site, as they always did.
    async inUse() { try { return can && !!(await here())?.active } catch { return false } },
    async start() {
      if (!can || version === 'unstamped') return false
      if (!wanted) { await remove(); return false }
      if (versionOf((await here().catch(() => null))?.active) !== version && !await fetchAll(version)) return false
      ;(await here())?.active?.postMessage('started ' + version)
      return true
    }
  }
}
