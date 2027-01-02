// Plays the game from start to finish, the way a player would
import { test, expect, saved } from './base.mjs'
import { CARE, CATS, HOME_ITEMS, SUPPLIES, TOY_UPKEEP } from '../js/config.js'

const full = { food: [{ of: 5, left: 5 }], litter: [{ of: 6, left: 6 }] }
const notYet = { fed: '2027-01-01', watered: '2027-01-01', cleaned: '2027-01-01', caredFor: '2027-01-01', scoop: null, vetDue: '2027-01-12' }
const care = (change, cat) => saved('schema-7', { goal: null, ...change }, { ...notYet, supplies: full, ...cat })

test('a new player: the letter, a round with a wrong answer, and a first thing for the home', async ({ game }) => {
  await game.open()
  await expect(game.$('.letter h1')).toContainText('from the cat adoption centre')
  await game.tap('home')
  await game.home()

  await game.tap('practise')
  await expect(game.$('#count')).toHaveText('0 / 15')
  await game.answer(false)
  await game.finish()
  await expect(game.$('h1')).toHaveText('Round finished')
  await expect(game.$('.moment')).toContainText('14 of 15 right first time')
  const s = await game.state()
  expect([s.rounds, s.coins, s.earned]).toEqual([1, 145, 145]) // 14 at 10, and 5 for the one that came back

  await game.tap('home')
  await game.tap('practise')
  await game.finish()
  await expect(game.$('h1')).toHaveText('Every one right first time!')
  await game.tap('home')
  const cheapest = [...HOME_ITEMS].sort((a, b) => a.price - b.price)[0]
  await game.tap('buy', cheapest.id)
  await expect(game.button('buy', cheapest.id)).toBeDisabled()
  const now = await game.state()
  expect([now.items, now.coins]).toEqual([[cheapest.id], 295 - cheapest.price])

  // Closing and opening again keeps everything, here and in the saving service
  await game.reload()
  await game.home()
  expect(await game.state()).toEqual(now)
  await expect.poll(() => game.site.store.writes).toBeGreaterThan(0)
})

test('getting the home ready, the visit, and bringing a cat home', async ({ game }) => {
  await game.open(saved('schema-7-home', { coins: 9000, items: [] }))
  for (const item of HOME_ITEMS) await game.tap('buy', item.id)
  await expect(game.$('h1')).toHaveText('Your home is ready!')
  await game.tap('visit')
  await game.tap('visit-go')
  await expect(game.$('#count')).toHaveText('0 / 12')
  await game.answer(false)
  await game.finish()
  await expect(game.$('h1')).toHaveText('11 right. You passed!')

  await game.tap('meet')
  const dear = [...CATS].sort((a, b) => b.price - a.price)[0].id // one to save up for
  await game.tap('cat', dear)
  await game.tap('save-for', dear)
  await game.home()
  expect((await game.state()).goal.id).toBe(dear)
  await game.tap('meet')
  await game.tap('cat', 'black')
  await game.tap('pick', 'black')
  await expect(game.button('adopt')).toBeDisabled()
  await game.$('#name').fill('Pickle')
  const { coins } = await game.state()
  await game.tap('adopt')
  await game.home()
  await game.said('Welcome home, Pickle!')
  await game.reload()
  const s = await game.state()
  expect([s.stage, s.cat.look, s.cat.name, s.coins < coins]).toEqual(['care', 'black', 'Pickle', true])
  await expect(game.$('.today')).toContainText('Jobs for today')
})

test('a visit that does not go well changes nothing, and can be tried again', async ({ game }) => {
  await game.open(saved('schema-7-home', { items: HOME_ITEMS.map(i => i.id) }))
  await game.tap('visit')
  await game.tap('visit-go')
  for (let i = 0; i < 3; i++) await game.answer(false)
  await game.finish()
  await expect(game.$('h1')).toHaveText('9 right. Nearly there!')
  await game.tap('home')
  await expect(game.button('visit')).toBeVisible()
  expect((await game.state()).stage).toBe('home')
})

test('today\'s jobs: water, food by hand, and the litter tray', async ({ game }) => {
  await game.open(care())
  const { cat } = await game.state()
  await game.tap('job', 'water')
  await expect(game.$('.job.done')).toHaveCount(1)
  await game.tap('hands', 'feed')
  await game.tap('job', 'feed')
  await expect(game.$('.job.done')).toHaveCount(2)
  await game.tap('hands', 'litter')
  for (let left = 3; left > 0; left--) { await expect(game.$('.clump')).toHaveCount(left); await game.tap('scoop') }
  await game.tap('job', 'litter')
  await game.said('All done!') // says so, and the card is gone at once
  await expect(game.$('.today')).toHaveCount(0)
  expect(await game.$('.panel').evaluate(p => p.scrollTop)).toBe(0)
  const s = await game.state()
  expect([s.cat.trust, s.cat.supplies.food[0].left, s.cat.supplies.litter[0].left]).toEqual([cat.trust + 1, 4, 5])
  await game.reload()
  await game.home()
  await expect(game.$('.today')).toHaveCount(0)
})

const done = { fed: '2027-01-02', watered: '2027-01-02', cleaned: '2027-01-02', caredFor: '2027-01-02' }
test('the card of jobs is back the next day, in a game left open past midnight', async ({ game }) => {
  await game.open(care({}, done))
  await game.home()
  await expect(game.$('.today, .soon-line')).toHaveCount(0)
  await game.pass(13 * 3600_000) // at 23:00 it is still today
  await game.home()
  await expect(game.$('.today')).toHaveCount(0)
  await game.pass(2 * 3600_000)
  await expect(game.$('.job:not(.done)')).toHaveCount(3)
})

test('and in a game that wakes up the next day', async ({ game }) => {
  await game.open(care({}, done))
  await game.page.evaluate(() => { const hidden = on => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')) }; window.hide = hidden; hidden(true) })
  await game.pass(20 * 3600_000)
  await expect(game.$('.today')).toHaveCount(0)
  await game.page.evaluate(() => window.hide(false))
  await expect(game.$('.job:not(.done)')).toHaveCount(3)
})

test('once the jobs are done, what is coming up is one slim line, and the vet is a tap away', async ({ game }) => {
  await game.open(care({ coins: 1000 }, { ...done, vetDue: '2027-01-02', supplies: { ...full, food: [] } }))
  await expect(game.$('.soon-line button')).toHaveCount(2)
  await game.tap('vet')
  await game.said('All healthy!')
  await expect(game.$('.soon-line button')).toHaveCount(1)
  await game.tap('cupboard', 'food')
  await expect(game.$('.shelf.wanted')).toBeVisible()
})

test('the food has run out: to the cupboard for a bag, and back to feeding', async ({ game }) => {
  await game.open(care({ coins: 500 }, { supplies: { ...full, food: [] } }))
  const small = SUPPLIES.food.bags[0]
  await game.tap('cupboard', 'food')
  await game.tap('bag', 'food small')
  await expect(game.$('.shelf.wanted')).toContainText(`${small.uses} meals left`)
  await game.tap('back-to', 'feed')
  await game.tap('job', 'feed')
  await expect(game.$('.job.done')).toHaveCount(1)
  const s = await game.state()
  expect([s.coins, s.cat.supplies.food]).toEqual([500 - small.price, [{ of: small.uses, left: small.uses - 1 }]])
})

test('the vet, grooming, and new rope for the scratching post', async ({ game }) => {
  await game.open(care({ coins: 2000 }, { vetDue: '2027-01-02', trust: 90, rope: 20 }))
  await game.tap('vet')
  await game.said('All healthy!')
  await game.tap('rope')
  await game.said('Lovely new rope')
  await game.tap('groom')
  await game.said('looks wonderful')
  const s = await game.state()
  expect([s.coins, s.cat.rope]).toEqual([2000 - CARE.vet.price - CARE.rope.price - CARE.groom.price, 90])
})

test('a toy runs down by being played with, says what it needs, and is topped up', async ({ game }) => {
  const { price, plays } = TOY_UPKEEP.laser
  await game.open(care({ coins: 500, toys: ['laser', 'ball'], boxes: ['toybox'], used: { laser: plays - 1 } }))
  await game.tap('room', 'toys')
  await expect(game.button('toy', 'laser')).toContainText('1 play left')
  await game.tap('toy', 'laser')
  await game.pass(6000)
  await expect.poll(async () => (await game.state()).used.laser).toBe(plays)
  await game.tap('toy', 'laser') // put away, and out again
  await game.tap('toy', 'laser')
  await expect(game.$('.mend')).toContainText('needs new batteries')
  await game.tap('top-up', 'laser')
  await expect(game.$('.mend')).toHaveCount(0)
  await game.pass(6000)
  await expect.poll(async () => (await game.state()).used.laser).toBe(1)
  await game.tap('toy', 'ball')
  await game.pass(6000)
  const s = await game.state()
  expect([s.coins, s.used]).toEqual([500 - price, { laser: 1 }])
})

test('buying a toy and an outfit, and dressing up', async ({ game }) => {
  await game.open(care({ coins: 9000, toys: [], outfits: [], wearing: [], boxes: [] }))
  await game.tap('tab', 'toys')
  await game.tap('big', 'mouse')
  await game.tap('buy', 'mouse')
  await game.home()
  await game.tap('tab', 'outfits')
  const outfit = await game.$('.shop [data-act="big"]:not([data-id="dressingbox"])').first().getAttribute('data-id')
  await game.tap('big', outfit)
  await game.tap('buy', outfit)
  await game.home()
  expect((await game.state()).wearing).toEqual([outfit])
  await game.tap('tab', 'outfits')
  await game.tap('big', 'dressingbox')
  await game.tap('buy', 'dressingbox')
  await expect(game.$('h1')).toHaveText('Dressing room')
  await game.tap('wear', '')
  await expect(game.button('wear', '')).toHaveAttribute('aria-pressed', 'true')
  await game.tap('wear', outfit)
  await expect(game.button('wear', outfit)).toHaveAttribute('aria-pressed', 'true')
  await game.tap('home')
  await game.reload()
  const s = await game.state()
  expect([s.toys, s.outfits, s.wearing, s.boxes]).toEqual([['mouse'], [outfit], [outfit], ['dressingbox']])
})

test('a race against the best time', async ({ game }) => {
  await game.open(care({ bestRaceMs: 3_000_000 }))
  await game.tap('race')
  await expect(game.$('.track b')).toBeAttached()
  await game.finish()
  await expect(game.$('.moment')).toContainText('New best!')
  const s = await game.state()
  expect(s.bestRaceMs).toBeLessThan(3_000_000)
})

test('the settings, behind a button to hold, are kept', async ({ game }) => {
  await game.open(care())
  await game.tap('gate')
  const box = await game.$('[data-hold="grownups"]').boundingBox()
  await game.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await game.page.mouse.down()
  await expect(game.$('.holding')).toBeVisible()
  await game.pass(2100)
  await game.page.mouse.up()
  await expect(game.$('h1')).toHaveText('Settings')
  const was = (await game.state()).settings.tables
  await game.tap('young', 'on')
  await game.tap('divide', 'off')
  await game.tap('table', '7')
  await game.tap('square', '3,4')
  await expect(game.$('.detail')).toContainText('3 × 4')
  await game.tap('map-view', await game.button('map-view').last().getAttribute('data-id'))
  await game.$('.grown [data-act="home"]').click()
  await game.reload()
  const { settings } = await game.state()
  expect([settings.young, settings.divide, settings.tables]).toEqual([true, false, was.includes(7) ? was.filter(t => t !== 7) : [...was, 7].sort((a, b) => a - b)])
  await game.tap('practise')
  await expect(game.$('.quiz.young .dot-row').first()).toBeVisible()
})
