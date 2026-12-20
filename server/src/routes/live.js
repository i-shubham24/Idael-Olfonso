import { liveState } from '../../../src/lib/live.js'
import { activePlan } from '../lib/plans.js'

/*
  GET /live/room   { url, session, closes } of the Webex room, only while a
                   session is open and only for members whose plan includes it.
    401  not signed in
    403  no active plan, or the plan does not include this session
    409  no session is open right now
    503  the room is not set up (WEBEX_ROOM_URL)
  The room link never ships in the website, so it cannot be read from its code.
*/
export default async function liveRoutes(app, opts) {
  const { config, session } = app
  const now = opts.now ?? (() => new Date())

  app.get('/live/room', { config: { rateLimit: { max: 30, timeWindow: '10 minutes' } } }, async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    const member = await session.member(req)
    if (!member) return reply.code(401).send({ error: 'signed_out' })
    const plan = activePlan(member)
    const { open } = liveState(now())
    if (!open) return reply.code(409).send({ error: 'not_open' })
    if (!plan || !open.plans.includes(plan)) return reply.code(403).send({ error: 'not_in_plan' })
    if (!config.webexRoom) return reply.code(503).send({ error: 'room_not_set' })
    return { url: config.webexRoom, session: open.id, closes: open.endDate.toISOString() }
  })
}
