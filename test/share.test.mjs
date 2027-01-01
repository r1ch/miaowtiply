import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const page = readFileSync(new URL('index.html', root), 'utf8')
const tag = name => page.match(new RegExp(`<meta property="og:${name}" content="([^"]+)">`))?.[1]

test('the page has what WhatsApp and Telegram need for a link preview', () => {
  const home = 'https://bradi.sh/miaowtiply/'
  assert.ok(tag('title'))
  assert.ok(tag('description').length <= 80)
  assert.equal(tag('url'), home)
  assert.ok(tag('image').startsWith(home))
  const picture = readFileSync(new URL(tag('image').slice(home.length).split('?')[0], root))
  assert.equal(picture.readUInt16BE(0), 0xFFD8) // a JPEG
  assert.ok(picture.length < 300_000) // WhatsApp's limit is 600 KB
})
