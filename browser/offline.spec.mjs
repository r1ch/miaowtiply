// Opening without a connection, and moving from the version before to this one
import { test, expect, saved } from './base.mjs'

const script = game => game.page.evaluate(() => document.querySelector('script[src*="app.js"]').src.split('v=')[1])
// True once every file of this version is kept on the device
const kept = (game, version) => expect.poll(() => game.page.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration('./')
  return [reg?.active?.state, reg?.active?.scriptURL.match(/v=(\w+)/)?.[1], (await caches.keys()).join()].join(' ')
}), { timeout: 15_000 }).toBe(`activated ${version} miaowtiply-${version}`)

test('opens with no connection, and a round played there is kept', async ({ game, context }) => {
  await game.open(saved('schema-7', { goal: null }))
  await kept(game, game.site.version)
  const was = await game.state()

  game.offline = true
  game.site.up = false
  await context.setOffline(true)
  await game.page.close()
  await game.another()
  await game.page.goto(game.site.url)
  await game.started()
  await game.home()
  await expect(game.$('.offline')).toBeVisible()
  await game.tap('practise')
  await game.finish()
  await game.tap('home')
  const s = await game.state()
  expect([s.rounds, s.coins]).toEqual([was.rounds + 1, was.coins + 150])

  // Back again: it is sent
  game.site.up = true
  await context.setOffline(false)
  await game.pass(61_000)
  await expect.poll(() => game.site.store.writes).toBeGreaterThan(0)
  game.offline = false
})

test('an open game moves from the version before to this one, and loses nothing', async ({ game }) => {
  const { version: old, schema } = game.site.use('before')
  await game.open(saved('schema-' + schema, { goal: null }))
  await kept(game, old)
  expect(await script(game)).toBe(old)
  const was = await game.state()

  const { version } = game.site.use('now')
  expect(version).not.toBe(old)
  await game.pass(61_000) // it looks once a minute
  await game.page.waitForFunction(v => document.querySelector('script[src*="app.js"]')?.src.endsWith(v) && window.miaowtiplyStarted, version)
  await game.home()
  await kept(game, version)
  const { version: _, ...now } = await game.state(), { version: __, ...then } = was
  expect(now).toMatchObject(then)
})
