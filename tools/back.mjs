// Goes back to an earlier version of the game, published as a new version, so that open games and offline copies move to it.
// History is never rewritten, and your own folder is not touched: the work is done in a temporary copy.
//   npm run back                       rehearse going back to the version before this one
//   npm run back -- COMMIT             rehearse going back to another
//   npm run back -- [COMMIT] --publish do it
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// The server, the workflow, the documents and this tool stay as they are now
const GAME = ['js', 'css', 'icons', 'worker', 'test', 'browser', 'tools', 'index.html', 'icon.svg', 'manifest.webmanifest', 'sw.js', 'version.json']
const KEPT = ['test/fixtures', 'tools/back.mjs', 'test/back.test.mjs'] // every saved game there has been must still open
// The browser tests go back with the game they were written for. A version from before there were any gets these, which
// open every saved game at home, and check the live site afterwards.
const ALWAYS = ['browser/base.mjs', 'browser/playwright.config.mjs', 'browser/saves.spec.mjs', 'browser/live.mjs']
const schemaOf = source => Number(source.match(/export const SCHEMA = (\d+)/)?.[1])

export function goBack({ repo, to, publish = false, remote = 'origin', branch = 'main', test = dir => execFileSync('npm', ['test'], { cwd: dir, stdio: 'pipe' }), log = console.log }) {
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  const show = (commit, file) => { try { return git('show', `${commit}:${file}`) } catch { return '' } }
  git('fetch', '-q', remote, branch)
  const now = git('rev-parse', `${remote}/${branch}`), version = show(now, 'version.json')
  if (!to) {
    // The last version before this one. After going back once, the next step is from where that landed, not to the bad version.
    const landed = git('log', '-1', '--format=%(trailers:key=Back-to,valueonly)', now)
    const from = landed || now, here = show(from, 'version.json')
    to = git('log', '--first-parent', '--format=%H', from).split('\n').find(c => show(c, 'version.json') !== here)
    if (!to) throw new Error('There is no earlier version.')
  }
  to = git('rev-parse', '--verify', `${to}^{commit}`)
  try { git('merge-base', '--is-ancestor', to, now) } catch { throw new Error('That commit was never published.') }
  const what = `${to.slice(0, 7)} "${git('log', '-1', '--format=%s', to)}"`
  if (show(to, 'version.json') === version) throw new Error(`${what} is the version that is live now.`)

  const then = schemaOf(show(to, 'js/save.js')), today = schemaOf(show(now, 'js/save.js'))
  if (!(then >= today)) throw new Error(`Can't go back to ${what}. Saved games are now in format ${today}, and that version only reads up to ${then}. Players would be locked out of their games. Fix the problem in a new version instead.`)
  if (!show(to, 'worker/on.js')) throw new Error(`Can't go back to ${what}. It is from before the game could open offline, and devices would hold on to their offline copy. Fix the problem in a new version instead.`)

  const dir = mkdtempSync(join(tmpdir(), 'miaowtiply-back-')), inDir = (cmd, ...args) => execFileSync(cmd, args, { cwd: dir, encoding: 'utf8', stdio: 'pipe' }).trim()
  git('worktree', 'add', '-q', '--detach', dir, now)
  try {
    inDir('git', 'rm', '-rq', '--ignore-unmatch', ...GAME)
    inDir('git', 'checkout', to, '--', ...GAME.filter(f => git('ls-tree', '--name-only', to, f)))
    const keep = show(to, 'browser/live.mjs') ? KEPT : [...KEPT, ...ALWAYS]
    inDir('git', 'checkout', now, '--', ...keep.filter(f => git('ls-tree', '--name-only', now, f)))
    // A mark in the page makes it a new version, even though the code is old
    const page = join(dir, 'index.html')
    writeFileSync(page, readFileSync(page, 'utf8').replace(/<!-- back .*? -->\n/g, '').replace('<!-- stamp -->', `<!-- back ${now.slice(0, 7)} to ${to.slice(0, 7)} -->\n<!-- stamp -->`))
    inDir(process.execPath, 'tools/stamp.mjs')
    try { test(dir) } catch (e) { throw new Error(`Can't go back to ${what}: its tests fail.\n${String(e.stdout ?? e.message).split('\n').filter(l => /^✖|Error/.test(l)).slice(0, 10).join('\n')}`) }
    const stamp = JSON.parse(readFileSync(join(dir, 'version.json'), 'utf8')).version
    inDir('git', 'add', '-A')
    inDir('git', 'commit', '-q', '-m', `Go back to ${what}`, '-m', `Back-to: ${to}`)
    if (publish) inDir('git', 'push', '-q', remote, `HEAD:refs/heads/${branch}`) // refused if anyone has pushed since
    log(publish ? `Going back to ${what}. Pushed as version ${stamp}. It is live once the tests on GitHub pass, and open games move to it within about a minute.`
      : `Rehearsal only. This would go back to ${what}, as version ${stamp}. Saved games fit, and its tests pass. GitHub tries it in real browsers too, before it is published.\nTo do it: npm run back -- ${to.slice(0, 7)} --publish`)
    return { to, version: stamp, commit: inDir('git', 'rev-parse', 'HEAD') }
  } finally {
    if (existsSync(dir)) git('worktree', 'remove', '--force', dir)
  }
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const args = process.argv.slice(2), unknown = args.find(a => a.startsWith('-') && a !== '--publish')
  try {
    if (unknown) throw new Error(`Unknown option ${unknown}`)
    goBack({ repo: new URL('../', import.meta.url).pathname, to: args.find(a => !a.startsWith('-')), publish: args.includes('--publish') })
  } catch (e) { console.error(e.message); process.exitCode = 1 }
}
