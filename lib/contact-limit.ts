/**
 * How many contact messages one visitor, and everyone together, may send in an hour.
 * Kept in the memory of the running server: a new server starts from zero, so this slows
 * a bot down a lot but is not an exact count.
 */
const HOUR = 60 * 60 * 1000
export const PER_VISITOR = 5
export const ALL_VISITORS = 40

let sent: { ip: string; at: number }[] = []

/** Counts one message. False when a limit is reached; a refused message is not counted. */
export function takeContactSlot(ip: string, now = Date.now()): boolean {
  sent = sent.filter(s => now - s.at < HOUR)
  if (sent.length >= ALL_VISITORS) return false
  if (ip && sent.filter(s => s.ip === ip).length >= PER_VISITOR) return false
  sent.push({ ip, at: now })
  return true
}
