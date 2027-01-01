// An in-memory stand-in for store.mjs
import { Busy } from '../api/busy.mjs'
import { unpack } from '../api/pack.mjs'

export const memory = () => {
  const rows = new Map(), days = new Map()
  const store = {
    busy: false, writes: 0, // busy: the database is over its limit
    read: async id => {
      if (store.busy) throw new Busy()
      const row = rows.get(id)
      return row ? { ...row, state: unpack(row.state) } : null
    },
    write: async (id, state, follows) => {
      if (store.busy) throw new Busy()
      store.writes++
      if ((rows.get(id)?.revision ?? 0) !== follows) return false
      rows.set(id, { state, revision: follows + 1 })
      return true
    },
    countNew: async (day, most) => {
      const n = days.get(day) ?? 0
      if (n < most) days.set(day, n + 1)
      return n < most
    },
    put: (id, row) => rows.set(id, row) // as an earlier version left it
  }
  return store
}

// What a browser makes of a reply, compressed or not
export const opened = r => JSON.parse(r.isBase64Encoded ? unpack(Buffer.from(r.body, 'base64')) : r.body)
