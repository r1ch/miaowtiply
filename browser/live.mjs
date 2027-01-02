// After publishing: is this version really live, does it open without errors, and does the saving service answer?
// Only looks. The page's own calls to the saving service get a pretend answer, so nothing is made or reported there.
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import { ONLINE } from '../js/config.js'

const SITE = process.env.SITE ?? 'https://bradi.sh/miaowtiply/', WAIT = 6 * 60_000
const { version } = JSON.parse(readFileSync(new URL('../version.json', import.meta.url), 'utf8'))
const stop = why => { console.error(process.env.GITHUB_ACTIONS ? `::error::${why}` : why); process.exit(1) }

// The page as well as version.json. Nothing with ?v= is asked for until both are there, or a "not found" could be held for hours.
const get = async file => { try { const r = await fetch(`${SITE}${file}?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) }); return r.ok ? await r.text() : `(${r.status})` } catch (e) { return `(${e.message})` } }
const from = Date.now()
let seen, page
do {
  if (seen) await sleep(5000)
  seen = (await get('version.json')).trim().slice(0, 60)
  page = await get('')
} while (!(seen === JSON.stringify({ version }) && page.includes(`js/app.js?v=${version}"`)) && Date.now() - from < WAIT)
if (seen !== JSON.stringify({ version })) stop(`Version ${version} is not live after ${WAIT / 60_000} minutes. The site says ${seen}.`)
if (!page.includes(`js/app.js?v=${version}"`)) stop(`version.json says ${version}, but the page is still another version.`)
console.log(`Version ${version} is live, after ${Math.round((Date.now() - from) / 1000)} seconds.`)

const browser = await chromium.launch(), wrong = []
try {
  const context = await browser.newContext({ viewport: { width: 600, height: 880 }, locale: 'en-GB' })
  await context.route(url => url.href.startsWith(ONLINE.api), route => {
    const q = route.request(), { pathname } = new URL(q.url())
    if (!['GET', 'OPTIONS'].includes(q.method())) wrong.push(`The page sent ${q.method()} ${pathname}: ${pathname === '/error' ? q.postData() : 'not expected from a new player'}`)
    return route.fulfill({ status: pathname === '/error' ? 204 : 404, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: pathname === '/error' ? '' : '{}' })
  })
  const tab = await context.newPage()
  tab.on('pageerror', e => wrong.push('Page error: ' + (e.stack ?? e)))
  tab.on('console', m => { if (m.type() === 'error' && !m.location().url.startsWith(ONLINE.api)) wrong.push(`Console: ${m.text()} ${m.location().url}`) })
  tab.on('response', r => { if (r.status() >= 400 && !r.url().startsWith(ONLINE.api)) wrong.push(`${r.status()} for ${r.url()}`) })
  await tab.goto(SITE)
  await tab.waitForFunction(() => window.miaowtiplyStarted, null, { timeout: 20_000 })
  await tab.locator('.letter').waitFor({ timeout: 10_000 }) // a new player is greeted
  const running = await tab.evaluate(() => document.querySelector('script[src*="app.js"]').src.split('v=')[1])
  if (running !== version) wrong.push(`The browser was given version ${running}`)
  await tab.locator('[data-act="home"]').first().click()
  await tab.locator('.place .scene').waitFor({ timeout: 10_000 })
  // The offline copy is stored, which needs every file to match its fingerprint
  await tab.waitForFunction(async v => { const w = (await navigator.serviceWorker.getRegistration('./'))?.active; return w?.state === 'activated' && w.scriptURL.includes(v) }, version, { timeout: 30_000 })
} catch (e) { wrong.push(e.message) } finally { await browser.close() }

// The same question deploy.sh asks: a player who cannot exist. "No saved game" means the function and its table both work.
try {
  const r = await fetch(ONLINE.api + '/game', { headers: { 'x-player': '00000000-0000-4000-8000-000000000000' }, signal: AbortSignal.timeout(20_000) }), said = await r.text()
  if (r.status !== 404 || !said.includes('No saved game here.')) wrong.push(`The saving service answered ${r.status}: ${said.slice(0, 200)}`)
} catch (e) { wrong.push('The saving service did not answer: ' + e.message) }

if (wrong.length) stop(`Version ${version} is live, but something is wrong. To go back: npm run back -- --publish. ${wrong.join(' | ')}`)
console.log('It opens without errors, can be kept for playing offline, and the saving service answers.')
