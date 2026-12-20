import { joinEarlyMinutes, liveSessions } from '../content/catalog/live.js'
import { clubTimeToDate } from './ics.js'

/*
  Timing for /live. Plain functions of "now", so the page can be checked at
  any moment: in development, /live?now=2027-01-07T19:10 pretends it is that
  Swiss time.
*/

/** Swiss wall clock ISO ("2027-01-07T19:00") to a real Date. */
export function wallClock(iso) {
  const [date, time = '00:00'] = iso.split('T')
  const [y, m, d] = date.split('-').map(Number)
  return clubTimeToDate({ y, m, d }, time.slice(0, 5))
}

/** Sessions with real start, end and join times, soonest first. */
export function sessionTimes(list = liveSessions) {
  return list
    .map((s) => {
      const start = wallClock(s.start)
      const end = new Date(start.getTime() + s.minutes * 60000)
      const opens = new Date(start.getTime() - joinEarlyMinutes * 60000)
      return { ...s, startDate: start, endDate: end, opensDate: opens }
    })
    .sort((a, b) => a.startDate - b.startDate)
}

/**
 * Where we are right now:
 *   open      the session whose room is open (from joinEarlyMinutes before until the end), or null
 *   next      the next session that has not opened yet, or null
 *   upcoming  every session that has not ended, soonest first
 */
export function liveState(now = new Date(), list = liveSessions) {
  const all = sessionTimes(list)
  const upcoming = all.filter((s) => s.endDate > now)
  const open = upcoming.find((s) => s.opensDate <= now) ?? null
  const next = upcoming.find((s) => s.opensDate > now) ?? null
  return { open, next, upcoming }
}

/** Time left until a date, split for a countdown. Never negative. */
export function countdown(to, now = new Date()) {
  const ms = Math.max(0, to - now)
  const mins = Math.floor(ms / 60000)
  return { days: Math.floor(mins / 1440), hours: Math.floor((mins % 1440) / 60), minutes: mins % 60 }
}

/** The pretend time from ?now=… in development, otherwise the real time. */
export function mockNow(search) {
  if (!import.meta.env?.DEV) return null
  const raw = new URLSearchParams(search).get('now')
  return raw ? wallClock(raw) : null
}
