// Writes a version on every script and stylesheet in index.html, so caches never mix old and new.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const root = new URL('../', import.meta.url)
export function stamped() {
  const files = [...readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js')).sort().map(f => 'js/' + f), 'css/style.css']
  const hash = createHash('sha256')
  for (const f of files) hash.update(f).update(readFileSync(new URL(f, root)))
  const v = hash.digest('hex').slice(0, 8)
  const imports = Object.fromEntries(files.filter(f => f.startsWith('js/')).map(f => ['./' + f, `./${f}?v=${v}`]))
  const page = readFileSync(new URL('index.html', root), 'utf8')
  return page.replace(/<!-- stamp -->[\s\S]*<!-- \/stamp -->/, () => `<!-- stamp -->
<link rel="stylesheet" href="css/style.css?v=${v}">
<script type="importmap">${JSON.stringify({ imports })}</script>
<script type="module" src="js/app.js?v=${v}"></script>
<!-- /stamp -->`)
}
if (process.argv[1] === new URL(import.meta.url).pathname) writeFileSync(new URL('index.html', root), stamped())
