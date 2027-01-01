// Writes a version on every script and stylesheet in index.html, so caches never mix old and new,
// and the same version in version.json, which open games check once a minute.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const root = new URL('../', import.meta.url)
const MARKED = /<!-- stamp -->[\s\S]*<!-- \/stamp -->/

export function stamped() {
  const files = [...readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js')).sort().map(f => 'js/' + f), 'css/style.css']
  const hash = createHash('sha256')
  for (const f of files) hash.update(f).update(readFileSync(new URL(f, root)))
  const page = readFileSync(new URL('index.html', root), 'utf8')
  hash.update(page.replace(MARKED, '')) // so a change to the page itself counts too
  const v = hash.digest('hex').slice(0, 8)
  const imports = Object.fromEntries(files.filter(f => f.startsWith('js/')).map(f => ['./' + f, `./${f}?v=${v}`]))
  const html = page.replace(MARKED, () => `<!-- stamp -->
<link rel="stylesheet" href="css/style.css?v=${v}">
<script type="importmap">${JSON.stringify({ imports })}</script>
<script type="module" src="js/app.js?v=${v}"></script>
<!-- /stamp -->`)
  return { html, version: JSON.stringify({ version: v }) + '\n' }
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { html, version } = stamped()
  writeFileSync(new URL('index.html', root), html)
  writeFileSync(new URL('version.json', root), version)
}
