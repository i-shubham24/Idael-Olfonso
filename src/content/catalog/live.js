/*
  OKYFIT LIVE: the dates when Idael trains live on Webex, shown on /live.

  PLACEHOLDER: example dates until Idael sends the real schedule.

  Each session:
    id       short and unique, also used for the calendar file
    start    Swiss wall clock time, "2027-01-07T19:00" (Europe/Zurich, like events)
    minutes  length of the session
    type     'team'      live training with the team (Elevate and Peak)
             'coaching'  personal live coaching (Peak, one a month, booked with Idael)
    plans    which plans it belongs to
    title    optional { de, en, es }; without it the page uses the type's name

  Everyone joins in Idael's Webex Personal Room (contact.webexRoom in site.js).
  Past sessions drop off the page on their own, so old lines can stay or go.
*/
export const liveSessions = [
  { id: 'team-2027-01-07', start: '2027-01-07T19:00', minutes: 45, type: 'team', plans: ['elevate', 'peak'] },
  { id: 'coaching-2027-01-14', start: '2027-01-14T18:00', minutes: 45, type: 'coaching', plans: ['peak'] },
  { id: 'team-2027-01-21', start: '2027-01-21T19:00', minutes: 45, type: 'team', plans: ['elevate', 'peak'] },
]

/** The join button opens this many minutes before a session starts. */
export const joinEarlyMinutes = 15
