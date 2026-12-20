/* "HH:MM" arithmetic with no browser or React code, so the server (booking slots) can use it too. */

/** "07:30" to 450. */
export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** "07:30" plus 45 gives "08:15". */
export function addMinutes(hhmm, mins) {
  const t = toMinutes(hhmm) + mins
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
