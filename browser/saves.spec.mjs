// Every saved game there has been opens in a real browser, and nothing in it is lost
import { test, expect, saves, saved } from './base.mjs'

for (const name of saves) test(`${name} opens at home`, async ({ game }) => {
  const was = saved(name)
  await game.open(was)
  if (was.stage === 'home' && !was.met) await game.tap('home') // the letter comes first
  await game.home()
  await expect(game.$('.purse').first()).toContainText(was.coins.toLocaleString('en-GB'))
  await expect(game.button('practise')).toBeVisible()
  if (was.cat) await expect(game.$('.place')).toContainText(was.cat.name)
  const s = await game.state()
  expect([s.stage, s.coins, s.cat?.name]).toEqual([was.stage, was.coins, was.cat?.name])
})
