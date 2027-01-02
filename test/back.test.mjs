import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { goBack } from '../tools/back.mjs'

const here = new URL('../', import.meta.url).pathname

// A pretend GitHub, and a copy of this repo with a few versions in it
function repo() {
  const base = mkdtempSync(join(tmpdir(), 'back-test-')), hub = join(base, 'hub.git'), dir = join(base, 'work')
  const git = (...a) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...a], { cwd: dir, encoding: 'utf8', stdio: 'pipe' }).trim()
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', hub]); execFileSync('git', ['init', '-q', '-b', 'main', dir])
  git('config', 'user.name', 'Test'); git('config', 'user.email', 'test@example.com')
  for (const f of ['js', 'css', 'icons', 'worker', 'test', 'browser', 'tools', 'index.html', 'icon.svg', 'manifest.webmanifest', 'sw.js', 'version.json', 'package.json']) cpSync(join(here, f), join(dir, f), { recursive: true })
  git('remote', 'add', 'origin', hub)
  const edit = (file, change) => writeFileSync(join(dir, file), change(readFileSync(join(dir, file), 'utf8')))
  const release = name => { execFileSync(process.execPath, ['tools/stamp.mjs'], { cwd: dir }); git('add', '-A'); git('commit', '-qm', name); git('push', '-q', 'origin', 'main'); return git('rev-parse', 'HEAD') }
  const live = file => { git('fetch', '-q'); return git('show', 'origin/main:' + file) }
  return { dir, git, edit, release, live, back: o => goBack({ repo: dir, test: () => {}, log: () => {}, ...o }) }
}
const colour = (r, c) => r.edit('css/style.css', s => s + `\n/* ${c} */`)

test('going back publishes the old code as a new version, and keeps history', () => {
  const r = repo(), good = r.release('good')
  const was = r.live('version.json')
  colour(r, 'bad'); writeFileSync(join(r.dir, 'js/new.js'), 'export {}\n'); const bad = r.release('bad')
  writeFileSync(join(r.dir, 'unfinished.txt'), 'mine')
  const rehearsal = r.back({})
  assert.equal(rehearsal.to, good)
  assert.equal(r.git('rev-parse', 'origin/main'), bad) // nothing published
  const { commit } = r.back({ publish: true })
  assert.ok(!r.live('css/style.css').includes('bad'))
  assert.throws(() => r.live('js/new.js'))
  assert.ok(![was, readFileSync(join(r.dir, 'version.json'), 'utf8').trim()].includes(r.live('version.json')))
  assert.equal(r.git('rev-parse', commit + '~1'), bad)
  assert.equal(readFileSync(join(r.dir, 'unfinished.txt'), 'utf8'), 'mine')
  assert.equal(r.git('worktree', 'list').split('\n').length, 1)
})

test('going back twice goes further back, never to the version that was left', () => {
  const r = repo(), one = r.release('one')
  colour(r, 2); const two = r.release('two')
  colour(r, 3); r.release('three')
  assert.equal(r.back({ publish: true }).to, two)
  assert.equal(r.back({ publish: true }).to, one)
  assert.throws(() => r.back({}), /no earlier version/)
})

test('it refuses when saved games would not open, and says why', () => {
  const r = repo(); r.release('old')
  r.edit('js/save.js', s => s.replace(/SCHEMA = (\d+)/, (_, n) => `SCHEMA = ${+n + 1}`)); const now = r.release('new save format')
  assert.throws(() => r.back({ publish: true }), /Saved games are now in format 8, and that version only reads up to 7/)
  assert.equal(r.git('rev-parse', 'origin/main'), now)
})

test('it refuses a version whose tests fail, or that was never published', () => {
  const r = repo(); r.release('one'); colour(r, 2); const now = r.release('two')
  assert.throws(() => r.back({ publish: true, test: () => { throw Object.assign(new Error('x'), { stdout: '✖ opens every save' }) } }), /its tests fail.\n✖ opens every save/)
  r.git('checkout', '-qb', 'idea'); colour(r, 'idea'); r.git('commit', '-qam', 'idea')
  assert.throws(() => r.back({ to: 'idea' }), /never published/)
  assert.equal(r.git('rev-parse', 'origin/main'), now)
})

test('the browser tests go back with the game, and a version from before there were any gets the basic ones', () => {
  const r = repo(), spec = 'browser/journeys.spec.mjs'
  r.git('add', '-A'); r.git('rm', '-rqf', 'browser'); const none = r.release('no browser tests')
  cpSync(join(here, 'browser'), join(r.dir, 'browser'), { recursive: true }); r.edit(spec, s => s + '// one\n'); colour(r, 1); const one = r.release('one')
  r.edit(spec, s => s + '// two\n'); colour(r, 2); r.release('two')
  const there = commit => r.git('ls-tree', '--name-only', commit, 'browser/').split('\n')
  const a = r.back({ to: one }).commit, b = r.back({ to: none }).commit
  assert.match(r.git('show', `${a}:${spec}`), /\/\/ one$/)
  assert.deepEqual(there(b), ['browser/base.mjs', 'browser/live.mjs', 'browser/playwright.config.mjs', 'browser/saves.spec.mjs'])
})
