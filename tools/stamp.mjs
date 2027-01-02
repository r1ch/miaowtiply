// Writes a version on every script and stylesheet in index.html, so caches never mix old and new,
// the same version in version.json, which open games check once a minute,
// and sw.js, the worker that keeps those files for playing offline.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { OFFLINE } from '../js/config.js'

const root = new URL('../', import.meta.url)
const MARKED = /<!-- stamp -->[\s\S]*<!-- \/stamp -->/
const read = f => readFileSync(new URL(f, root))
const plain = address => address.split('?')[0]

// Icons and the manifest, as the page and the manifest name them
export function extras() {
  const page = read('index.html').toString().replace(MARKED, '')
  const links = [...page.matchAll(/<link [^>]*href="([^"]+)"/g)].map(m => m[1])
  return [...new Set([...links, ...JSON.parse(read('manifest.webmanifest')).icons.map(i => i.src)])]
}

export function stamped(offline = OFFLINE) {
  const files = [...readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js')).sort().map(f => 'js/' + f), 'css/style.css']
  const worker = read(offline ? 'worker/on.js' : 'worker/off.js').toString()
  const hash = createHash('sha256')
  for (const f of files) hash.update(f).update(read(f))
  const page = read('index.html').toString()
  hash.update(page.replace(MARKED, '')) // so a change to the page itself counts too
  for (const f of extras()) hash.update(f).update(read(plain(f)))
  hash.update(worker)
  const v = hash.digest('hex').slice(0, 8)
  const imports = Object.fromEntries(files.filter(f => f.startsWith('js/')).map(f => ['./' + f, `./${f}?v=${v}`]))
  const html = page.replace(MARKED, () => `<!-- stamp -->
<link rel="stylesheet" href="css/style.css?v=${v}">
<script type="importmap">${JSON.stringify({ imports })}</script>
<script type="module" src="js/errors.js?v=${v}"></script>
<script type="module" src="js/app.js?v=${v}"></script>
<!-- /stamp -->`)
  const list = Object.fromEntries([...files.map(f => `${f}?v=${v}`), ...extras()]
    .map(f => [f, createHash('sha256').update(read(plain(f))).digest('hex').slice(0, 32)]))
  const sw = worker.replace('{{version}}', v).replace('{{files}}', () => JSON.stringify(list, null, 1)).replace('{{page}}', () => JSON.stringify(html))
  return { html, sw, list, version: JSON.stringify({ version: v }) + '\n' }
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { html, sw, version } = stamped()
  writeFileSync(new URL('index.html', root), html)
  writeFileSync(new URL('sw.js', root), sw)
  writeFileSync(new URL('version.json', root), version)
}
