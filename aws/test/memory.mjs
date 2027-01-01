// An in-memory stand-in for store.mjs
export const memory = () => {
  const rows = new Map()
  return {
    read: async id => rows.get(id) ?? null,
    write: async (id, state, follows) => {
      if ((rows.get(id)?.revision ?? 0) !== follows) return false
      rows.set(id, { state, revision: follows + 1 })
      return true
    }
  }
}
