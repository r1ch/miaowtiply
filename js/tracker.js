// Whether the progress tracker is open or folded to one line. This belongs to the device, not to the game,
// so it stays out of the save. It opens by itself once at each new step, then keeps the player's choice.
const KEY = 'miaowtiply-tracker'

function read(storage) {
  try { const { step, open } = JSON.parse(storage.getItem(KEY)); return Number.isInteger(step) && typeof open === 'boolean' ? { step, open } : null } catch { return null }
}
export function setOpen(storage, step, open) {
  try { storage.setItem(KEY, JSON.stringify({ step, open })) } catch { /* it just starts open next time */ }
}
export function isOpen(storage, step) {
  const was = read(storage), open = !was || step > was.step || was.open
  if (!was || was.step !== step) setOpen(storage, step, open)
  return open
}
