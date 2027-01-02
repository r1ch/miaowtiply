// Takes anything personal out of an error report, in case a browser did not. A copy of js/scrub.js: a test keeps them the same.
export function scrub(text, hide = [], most = 300) {
  let t = String(text ?? '')
  for (const word of hide) if (word) t = t.split(word).join('[name]')
  return t
    // Our own files keep their name and line. Any other address goes, with whatever is in it
    .replace(/https?:\/\/[^\s)'"]*?\/miaowtiply\/((?:js|css)\/[\w.-]+|sw\.js)(?:\?[^\s:)'"]*)?(:\d+(?::\d+)?)?/g, '$1$2')
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/[^\s)'"]+/gi, '[address]')
    .replace(/[?#][\w.~%-]+=[^\s)'"]*/g, '')
    // Player IDs, whole, in groups or without dashes, and email addresses
    .replace(/[0-9a-f]{8}[-\s]?[0-9a-f]{4}[-\s]?[0-9a-f]{4}[-\s]?[0-9a-f]{4}[-\s]?[0-9a-f]{12}/gi, '[id]')
    .replace(/[^\s@'"]+@[^\s@'"]+/g, m => /\.\w+:\d+/.test(m) || /\bjs\//.test(m) ? m : '[address]')
    // Browsers quote pieces of what they could not read, which could be a saved game
    .replace(/"[^]*"/g, '"..."').replace(/`[^`]*`/g, '`...`').replace(/'(?!(?:[A-Za-z_$][\w$.]{0,30}|[^'])')[^'\n]*'/g, "'...'")
    .replace(/[{[](?=\s*")[^]*/g, '...')
    .replace(/[^\x20-\x7e\n]/g, '?')
    .slice(0, most)
}
