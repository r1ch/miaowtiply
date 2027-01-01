// Saved games are kept compressed, about a sixth of the size, as the database charges by size.
// Games saved before that are plain text, and stay so until their next save.
import { gzipSync, gunzipSync } from 'node:zlib'

export const pack = text => gzipSync(text)
export const unpack = kept => typeof kept === 'string' ? kept : gunzipSync(kept).toString()
