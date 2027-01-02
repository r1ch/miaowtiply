// Turns a scan of the error reports into a short list, the most common first. Used by errors.sh.
// Anyone can send a report, so treat what they say as untrusted: only plain characters are ever shown.
const plain = (v, most = 300) => String(v ?? '').replace(/[^\x20-\x7e]/g, ' ').slice(0, most)

export function group({ Items }, now = Date.now()) {
  const kinds = new Map()
  for (const { pk, sk, times, report, lastAt, expires } of Items) {
    if (!pk.S.startsWith('seen#') || Number(expires.N) * 1000 < now) continue
    const r = report.M, k = kinds.get(sk.S) ?? kinds.set(sk.S, { times: 0, last: '', versions: new Set(), on: new Set(), days: 0 }).get(sk.S)
    k.times += Number(times.N); k.days++
    k.versions.add(plain(r.version.S, 9)); k.on.add(plain(`${r.device.S}, ${r.browser.S}`, 60))
    if (lastAt.S > k.last) Object.assign(k, { last: lastAt.S, message: plain(r.message.S), screen: plain(r.screen.S, 30), online: r.online.BOOL, stack: r.stack.S.split('\n').slice(0, 4).map(l => plain(l, 120).trim()).filter(Boolean) })
  }
  return [...kinds.values()].sort((a, b) => b.times - a.times || b.last.localeCompare(a.last))
}

export const show = kinds => kinds.length ? kinds.map(k => `${k.times} x  ${k.message}
     last ${plain(k.last, 16).replace('T', ' ')} UTC, on ${k.days} ${k.days === 1 ? 'day' : 'days'}, screen: ${k.screen}, ${k.online ? 'online' : 'offline'}
     on: ${[...k.on].slice(0, 5).join('; ')}   versions: ${[...k.versions].slice(-5).join(', ')}
${k.stack.map(l => '       ' + l).join('\n')}`).join('\n\n') : 'No errors reported in the last 30 days.'

if (process.argv[1]?.endsWith('aws/errors.mjs') || process.argv[1]?.endsWith('./errors.mjs')) {
  let text = ''
  for await (const part of process.stdin) text += part
  console.log(show(group(JSON.parse(text))))
}
