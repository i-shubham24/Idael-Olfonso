import { CalendarPlus } from '@phosphor-icons/react'
import { googleCalendarUrl } from '../lib/ics'

/** A quiet "Add to Google Calendar" link: opens Google in a new tab, nothing is downloaded. */
export default function CalendarLink({ entry, children, className = '' }) {
  return (
    <a
      href={googleCalendarUrl(entry)}
      target="_blank"
      rel="noreferrer"
      className={`t-label relative inline-flex items-center gap-2 after:absolute after:-inset-y-3 after:inset-x-0 after:content-[''] underline-offset-4 transition-colors hover:underline ${className}`}
    >
      <CalendarPlus size={15} aria-hidden="true" /> {children}
    </a>
  )
}
