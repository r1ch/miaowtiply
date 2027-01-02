// Measures where everything is, on the sizes of screen the game is played on. No pictures are compared.
// Also that every screen has one main heading, for screen readers.
import { test, expect, saved } from './base.mjs'
import { HOME_ITEMS, TOY_PRICES } from '../js/config.js'
import { OUTFITS } from '../js/coats.js'

// What is left for the page on each device, once the browser has taken its share
const SCREENS = {
  'small Fire': [600, 880], 'small Fire on its side': [962, 500],
  'large Fire': [800, 1130], 'large Fire on its side': [1280, 690],
  iPhone: [390, 664], 'iPhone on its side': [750, 342]
}

// Runs in the page, and returns what is wrong in words
function look({ still }) {
  const W = innerWidth, H = innerHeight, wrong = []
  const shown = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0
  const name = e => `"${(e.textContent.trim() || e.getAttribute('aria-label') || e.id || e.className.baseVal || e.className || e.tagName).replace(/\s+/g, ' ').slice(0, 40)}"`
  const all = selector => [...document.querySelectorAll(selector)].filter(shown)
  const controls = all('#app button, #app input')
  const words = all('#app h1, #app h2, #app h3, #app p, #app li, #app .sum, #app .typed, #app .cheer, #app .dots .dot-row, #app #count, #app .track').filter(e => !e.closest('button') && !e.querySelector('button'))
  const scroller = e => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p; return null }

  const headings = document.querySelectorAll('#app h1')
  if (headings.length !== 1 || !headings[0].textContent.trim()) wrong.push(`there are ${headings.length} main headings, not one with words in it`)
  if (document.documentElement.scrollWidth > W + 1) wrong.push('the page is wider than the screen')
  // On top of each other: anything that scrolls together, before it is scrolled
  const things = [...controls, ...words].map(e => ({ e, r: e.getBoundingClientRect(), s: scroller(e), press: e.matches('button, input') }))
  things.forEach((a, i) => things.slice(i + 1).forEach(b => {
    if (a.s !== b.s || !(a.press || b.press || still) || a.e.contains(b.e) || b.e.contains(a.e)) return
    const wide = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), high = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
    if (wide > 2 && high > 2) wrong.push(`${name(a.e)} is on top of ${name(b.e)}`)
  }))
  for (const { e, press } of things) {
    if (!still) e.scrollIntoView({ block: 'center', behavior: 'instant' })
    const r = e.getBoundingClientRect()
    if (r.left < -1 || r.right > W + 1) { wrong.push(`${name(e)} goes off the side`); continue }
    if (still && (r.top < -1 || r.bottom > H + 1)) { wrong.push(`${name(e)} goes off the screen`); continue }
    if (!press) continue
    if (!e.matches('.sq') && (r.width < 32 || r.height < 32)) // the squares of the grown-ups' progress map are small on a phone
      wrong.push(`${name(e)} is too small to press: ${Math.round(r.width)} by ${Math.round(r.height)}`)
    // Could a finger reach it, in the middle and towards each corner?
    for (const [x, y] of [[.5, .5], [.2, .25], [.8, .25], [.2, .75], [.8, .75]]) {
      const top = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)
      if (top && !e.contains(top)) { wrong.push(`${name(e)} is covered by ${name(top)}`); break }
      if (!top) { wrong.push(`${name(e)} can't be scrolled to`); break }
    }
  }
  // The little drawings in the bar at the top of a round may not reach the question or the other things beside them
  const near = all('.sum, .typed, .key, .gear, #count, .dots .dot-row').map(e => [e, e.getBoundingClientRect()])
  for (const d of all('.track svg [data-k="cat"], .track svg [data-k="mouse"], .track svg [data-k="fly"], .track svg [data-k="ball"], .track svg [data-k="hole"], .track svg [data-k="bed"]')) {
    const a = d.getBoundingClientRect()
    for (const [e, b] of near) if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) wrong.push(`the ${d.dataset.k} in the bar reaches ${name(e)}`)
  }
  return [...new Set(wrong)]
}

// still: everything must fit without scrolling
async function everySize(game, { still = false } = {}) {
  const wrong = {}
  for (const [screen, [width, height]] of Object.entries(SCREENS)) {
    await game.page.setViewportSize({ width, height })
    await game.page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [width, height])
    await game.page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    const found = await game.page.evaluate(look, { still })
    if (found.length) wrong[screen] = found
  }
  expect.soft(wrong, 'nothing covered, overlapping or off the screen').toEqual({})
}

const notYet = { fed: '2027-01-01', watered: '2027-01-01', cleaned: '2027-01-01', caredFor: '2027-01-01', scoop: null }
const care = (change, cat) => saved('schema-7', { goal: null, coins: 5000, ...change }, { ...notYet, name: 'Biscuit Moon X', supplies: { food: [{ of: 5, left: 1 }], litter: [{ of: 6, left: 6 }] }, vetDue: '2027-01-04', trust: 60, rope: 5, ...cat })
const rich = care({ toys: Object.keys(TOY_PRICES), outfits: Object.keys(OUTFITS), boxes: ['toybox', 'dressingbox'], used: { laser: 8, bubbles: 6, fish: 8, feather: 8 } })

for (const bar of ['paw', 'wool', 'mouse', 'treats', 'butterfly', 'bed', 'turned']) test(`a round with the ${bar} bar`, async ({ game }) => {
  await game.open(care())
  await game.roundWith(bar)
  await everySize(game, { still: true })
  const heading = await game.$('h1').elementHandle()
  for (let i = 0; i < 2; i++) await game.answer()
  expect(await heading.evaluate(h => h.isConnected), 'the heading stays, so it is not read out again after every question').toBe(true)
  await game.type(await game.sum() + 1) // the answer is shown, with a button to go on
  await expect(game.button('next')).toBeVisible()
  await everySize(game, { still: true })
})

test('a round in young mode, with the most dots there can be', async ({ game }) => {
  const { settings } = saved('schema-7')
  await game.open(care({ settings: { ...settings, young: true, tables: [10] } }))
  await game.roundWith('mouse', '10 × 10|100')
  await everySize(game, { still: true })
  await game.type(1)
  await expect(game.button('next')).toBeVisible()
  await everySize(game, { still: true })
})

test('the end of a round, and a race', async ({ game }) => {
  await game.open(care())
  await game.tap('race')
  await everySize(game, { still: true })
  for (let i = 0; i < 4; i++) await game.answer(false)
  await game.finish()
  await everySize(game)
})

test('before there is a cat: the letter, home, the visit, and choosing', async ({ game }) => {
  await game.open(saved('schema-7-home', { met: false, coins: 9000, items: [] }))
  await everySize(game)
  await game.tap('home')
  await everySize(game)
  for (const item of HOME_ITEMS) await game.tap('buy', item.id)
  await expect(game.$('h1')).toHaveText('Your home is ready!')
  await everySize(game)
  await game.tap('visit')
  await everySize(game)
  await game.tap('visit-go')
  await game.finish()
  await everySize(game)
  await game.tap('meet')
  await everySize(game)
  await game.tap('cat', 'black')
  await everySize(game)
  await game.tap('pick', 'black')
  await everySize(game)
})

test('home with a cat: the jobs, and doing them by hand', async ({ game }) => {
  await game.open(care())
  await everySize(game)
  await game.tap('hands', 'feed')
  await everySize(game)
  await game.tap('put-down')
  await game.tap('hands', 'litter')
  await everySize(game)
  await game.tap('put-down')
  await game.tap('cupboard', 'food')
  await everySize(game)
})

test('home once the jobs are done: no card, no gap, and the vet in reach', async ({ game }) => {
  const done = { fed: '2027-01-02', watered: '2027-01-02', cleaned: '2027-01-02', caredFor: '2027-01-02' }, goal = { id: 'perch', price: 800 }
  await game.open(care({ goal }, { ...done, supplies: { food: [{ of: 5, left: 5 }], litter: [{ of: 6, left: 6 }] }, vetDue: '2027-01-30', rope: 60 }))
  await expect(game.$('.today, .soon-line')).toHaveCount(0)
  await everySize(game)
  const gap = await game.$('.panel').evaluate(p => p.firstElementChild.getBoundingClientRect().top - p.getBoundingClientRect().top)
  expect(gap).toBeLessThanOrEqual(16)
  // Everything coming up at once
  await game.open(care({ goal }, { ...done, supplies: { food: [], litter: [] }, vetDue: '2027-01-02', trust: 90, rope: 5 }))
  await expect(game.$('.soon-line button')).toHaveCount(4)
  await everySize(game)
  for (const [screen, [width, height]] of Object.entries(SCREENS)) {
    await game.page.setViewportSize({ width, height })
    await game.$('.panel').evaluate(p => { p.scrollTop = 0 })
    const { bottom } = await game.button('vet').evaluate(b => b.getBoundingClientRect().toJSON())
    expect.soft(bottom, `the vet can be seen without scrolling on the ${screen}`).toBeLessThanOrEqual(height)
  }
})

test('the shop, and one big thing in it', async ({ game }) => {
  await game.open(care({ toys: ['laser'], outfits: [], boxes: [], used: { laser: 8 } }))
  for (const tab of ['care', 'toys', 'outfits', 'big']) {
    await game.tap('tab', tab)
    await everySize(game)
  }
  await game.tap('big', 'toybox')
  await everySize(game)
})

test('the play room and the dressing room, with everything in them', async ({ game }) => {
  await game.open(rich)
  await game.tap('room', 'toys')
  await game.tap('toy', 'laser')
  await expect(game.$('.mend')).toBeVisible()
  await everySize(game)
  await game.tap('home')
  await game.tap('room', 'outfits')
  await everySize(game)
})

test('the settings and the passport', async ({ game }) => {
  await game.open(care())
  await game.tap('gate')
  await everySize(game)
  const box = await game.$('[data-hold="grownups"]').boundingBox()
  await game.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await game.page.mouse.down()
  await game.pass(2100)
  await game.page.mouse.up()
  await expect(game.$('h1')).toHaveText('Settings')
  await everySize(game)
  // The numbers of tables that are not being asked look different, and can still be read
  const contrast = await game.$('.map > .off').first().evaluate(e => {
    const light = c => c.match(/[\d.]+/g).slice(0, 3).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0)
    let under = e; while (/, 0\)|transparent/.test(getComputedStyle(under).backgroundColor)) under = under.parentElement
    const [a, b] = [light(getComputedStyle(e).color), light(getComputedStyle(under).backgroundColor)].sort((x, y) => y - x)
    return (a + .05) / (b + .05) * getComputedStyle(e).opacity
  })
  expect(contrast).toBeGreaterThanOrEqual(4.5)
  await game.tap('passport')
  await expect(game.$('.passport img')).toBeVisible()
  await expect.poll(() => game.$('.passport img').evaluate(i => i.complete && i.naturalWidth)).toBeGreaterThan(500)
  await everySize(game)
})
