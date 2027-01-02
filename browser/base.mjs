// What every browser test stands on: the game as it would be published, a pretend saving service, and no way out.
//
// Nothing here can reach the real server. The copy under test has this computer's address in place of the real one,
// and the browser's only way to the internet is a proxy that refuses everything and remembers what was asked for.
import { test as plain, expect } from '@playwright/test'
import http from 'node:http'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { handler, routes } from '../aws/api/routes.mjs'
import { memory } from '../aws/test/memory.mjs'

export { expect }
const REPO = new URL('../', import.meta.url).pathname
const PARTS = ['js', 'css', 'icons', 'worker', 'tools', 'index.html', 'icon.svg', 'manifest.webmanifest', 'package.json']
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg' }
export const NOW = '2027-01-02T10:00:00Z' // it is always this moment when a test starts

const listen = server => new Promise(done => server.listen(0, '127.0.0.1', () => done(server.address().port)))
const git = (...args) => execFileSync('git', args, { cwd: REPO, maxBuffer: 1e8 })

// The commit of the version before the one in this folder
function before() {
  const now = readFileSync(join(REPO, 'version.json'), 'utf8').trim()
  const was = git('log', '--first-parent', '--format=%H', '--', 'version.json').toString().trim().split('\n').find(c => git('show', `${c}:version.json`).toString().trim() !== now)
  if (!was) throw new Error('There is no earlier version here. In a workflow, check out the whole history (fetch-depth: 0).')
  return was
}

async function startSite() {
  const base = mkdtempSync(join(tmpdir(), 'miaowtiply-browser-'))
  const site = { up: true, reports: [], outside: [], store: memory() }

  const server = http.createServer((q, r) => {
    const url = new URL(q.url, 'http://x'), chunks = []
    q.on('data', d => chunks.push(d)).on('end', async () => {
      if (!site.up) return q.socket.destroy()
      const body = Buffer.concat(chunks).toString()
      if (url.pathname === '/api/game') { // the real server's own code, with its table in memory
        const a = await handler(routes(site.store))({ routeKey: q.method + ' /game', headers: q.headers, body: body || undefined })
        r.writeHead(a.statusCode, a.headers)
        return r.end(a.isBase64Encoded ? Buffer.from(a.body, 'base64') : a.body)
      }
      if (url.pathname === '/api/error') { site.reports.push(body); r.writeHead(204); return r.end() }
      if (url.pathname === '/empty') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!DOCTYPE html><link rel="icon" href="data:,">') }
      const file = url.pathname.startsWith('/miaowtiply/') && join(site.folder, url.pathname.slice(12) || 'index.html')
      if (!file || !file.startsWith(site.folder) || !existsSync(file)) { r.writeHead(404); return r.end() }
      // Kept by the browser for as long as on the real site
      r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': `max-age=${/\.(js|css)$/.test(file) ? 14400 : 600}` })
      r.end(readFileSync(file))
    })
  })
  site.origin = `http://127.0.0.1:${await listen(server)}`
  site.url = site.origin + '/miaowtiply/'

  const wall = http.createServer((q, r) => { site.outside.push(q.url.split('?')[0]); r.writeHead(403); r.end() })
  wall.on('connect', (q, socket) => { site.outside.push(q.url); socket.on('error', () => {}); socket.end('HTTP/1.1 403 Forbidden\r\n\r\n') })
  site.proxy = { server: `http://127.0.0.1:${await listen(wall)}`, bypass: '127.0.0.1' }

  const builds = {}
  function build(name) {
    const dir = join(base, name)
    mkdirSync(dir)
    if (name === 'before') execFileSync('tar', ['x', '-C', dir], { input: git('archive', before()) })
    else for (const f of PARTS) cpSync(join(REPO, f), join(dir, f), { recursive: true })
    const config = join(dir, 'js/config.js'), real = /https:\/\/[a-z0-9]+\.execute-api[^'"]*/, text = readFileSync(config, 'utf8')
    if (!real.test(text)) throw new Error('The address of the saving service was not found in js/config.js')
    writeFileSync(config, text.replace(real, site.origin + '/api'))
    execFileSync(process.execPath, ['tools/stamp.mjs'], { cwd: dir })
    return { dir, version: JSON.parse(readFileSync(join(dir, 'version.json'), 'utf8')).version, schema: Number(readFileSync(join(dir, 'js/save.js'), 'utf8').match(/SCHEMA = (\d+)/)[1]) }
  }
  site.use = name => { const b = builds[name] ??= build(name); site.folder = b.dir; site.version = b.version; return b }
  site.reset = () => { Object.assign(site, { up: true, reports: [], outside: [], store: memory() }); site.use('now') }
  site.stop = () => { for (const s of [server, wall]) { s.close(); s.closeAllConnections() } rmSync(base, { recursive: true, force: true }) }
  return site
}

const SAVES = new URL('../test/fixtures/', import.meta.url)
export const saves = readdirSync(SAVES).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5))
// One of the saved games the other tests use, with anything changed that a test needs. All of them are made up.
export const saved = (name, change = {}, cat = {}) => {
  const s = JSON.parse(readFileSync(new URL(name + '.json', SAVES), 'utf8'))
  return { ...s, ...change, ...(s.cat && { cat: { ...s.cat, ...cat } }) }
}

export const test = plain.extend({
  site: [async ({}, use) => { const s = await startSite(); await use(s); s.stop() }, { scope: 'worker' }],
  launchOptions: [async ({ launchOptions, site }, use) => use({ ...launchOptions, proxy: site.proxy }), { scope: 'worker' }],

  // The game in a page, and the hands to play it with
  game: async ({ context, site }, use) => {
    site.reset()
    const problems = []
    const game = { site, problems, offline: false }
    const watch = page => {
      page.on('pageerror', e => problems.push('Page error: ' + (e.stack ?? e)))
      page.on('console', m => {
        if (m.type() !== 'error') return
        const from = m.location().url
        if (from === site.origin + '/api/game' && /404/.test(m.text())) return // how the service says: no such player yet
        if (game.offline && /^Failed to load resource|ERR_|access control|network/i.test(m.text())) return
        problems.push(`Console: ${m.text()} ${from}`)
      })
      page.on('response', r => { if (r.status() >= 400 && !(r.url() === site.origin + '/api/game' && r.status() === 404)) problems.push(`${r.status()} for ${r.url()}`) })
    }
    context.on('page', watch)
    context.on('request', r => { if (!/^(data|blob|about):/.test(r.url()) && !r.url().startsWith(site.origin + '/')) problems.push('Asked for something outside the test: ' + r.url().split('?')[0]) })
    await context.clock.install({ time: new Date(NOW) })
    // The same "random" numbers every time
    await context.addInitScript(() => { let n = 20270102; Math.random = () => (n = n * 16807 % 2147483647) / 2147483647 })

    let page = game.page = await context.newPage()
    Object.assign(game, {
      // Opens the game, as a new player or with a save
      async open(save) {
        await page.goto(site.origin + '/empty')
        if (save) await page.evaluate(s => {
          const id = crypto.randomUUID()
          localStorage.setItem('miaowtiply-player', id)
          localStorage.setItem('miaowtiply-game:' + id, JSON.stringify(s))
        }, save)
        await page.goto(site.url)
        await game.started()
      },
      started: () => page.waitForFunction(() => window.miaowtiplyStarted),
      async reload() { await page.reload(); await game.started() },
      async another() { page = game.page = await context.newPage(); return page }, // a new window on the same device
      // The saved game on this device
      state: () => page.evaluate(() => JSON.parse(localStorage.getItem('miaowtiply-game:' + localStorage.getItem('miaowtiply-player')))),
      pass: ms => page.clock.fastForward(ms),
      $: selector => page.locator(selector),
      button: (act, id) => page.locator(`[data-act="${act}"]${id === undefined ? '' : `[data-id="${id}"]`}`).first(),
      tap: (act, id) => game.button(act, id).click(),
      said: words => expect(page.locator('#say')).toContainText(words),
      home: () => expect(page.locator('.place .scene')).toBeVisible(),

      // ---- Rounds ----
      async type(number) { for (const n of String(number)) await page.locator(`[data-key="${n}"]`).click(); await page.locator('[data-key="ok"]').click() },
      async sum() {
        const [a, sign, b] = (await page.locator('.sum').textContent()).split(' ')
        return sign === '×' ? a * b : a / b
      },
      // Answers the question on screen, and goes on to the next one
      async answer(right = true) {
        const answer = await game.sum()
        await game.type(right ? answer : answer + 1)
        if (right) { await expect(page.locator('.typed')).toHaveClass(/right/); await game.pass(2000) }
        else { await expect(page.locator('.cheer')).toContainText('Good try'); await game.tap('next') }
      },
      async finish() { while (await page.locator('.quiz').count()) await game.answer() },

      // Starts rounds until one has this bar at the top, and a question like this
      async roundWith(bar, question = '.') {
        const found = await page.evaluate(([bar, question]) => {
          const marks = { wool: 'thread', mouse: 'hole', treats: 'fish', butterfly: 'fly', bed: 'bed', turned: 'heart' }
          for (let i = 0; i < 2000; i++) {
            document.querySelector('[data-act="practise"]').click()
            const track = document.querySelector('.track')
            if ((bar === 'paw' ? !track.matches('.chase') : track.querySelector(`[data-k="${marks[bar]}"]`)) && new RegExp(question).test(document.querySelector('.sum').textContent)) return true
            document.querySelector('[data-act="leave"]').click()
          }
        }, [bar, question])
        expect(found, `a round with the ${bar} bar`).toBe(true)
      }
    })
    await use(game)

    problems.push(...site.outside.map(u => 'Tried to reach ' + u), ...site.reports.map(r => 'Reported an error: ' + r))
    expect(problems, 'no errors, missing files, or anything sent outside').toEqual([])
  }
})
