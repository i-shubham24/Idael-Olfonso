import { bunnyEmbedUrl } from '../lib/bunny.js'
import { activePlan, planHasWorkout, programBySlug } from '../lib/plans.js'

/*
  GET /videos/:slug   { url, expires } of the workout film in Bunny Stream,
                      only for a signed-in member whose plan includes it.
    401  not signed in
    403  the plan does not include this workout (or no active plan)
    404  no such workout
    503  the film is not uploaded yet, or Bunny is not set up
*/
export default async function videoRoutes(app) {
  const { config, session } = app

  app.get('/videos/:slug', { config: { rateLimit: { max: 60, timeWindow: '10 minutes' } } }, async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    const program = programBySlug(String(req.params.slug))
    if (!program) return reply.code(404).send({ error: 'workout' })

    const member = await session.member(req)
    if (!member) return reply.code(401).send({ error: 'signed_out' })
    const plan = activePlan(member)
    if (!plan || !planHasWorkout(plan, program.slug)) return reply.code(403).send({ error: 'not_in_plan' })

    if (!program.bunnyId || !config.bunny.libraryId || !config.bunny.tokenKey) return reply.code(503).send({ error: 'video_not_ready' })
    return bunnyEmbedUrl(config.bunny, program.bunnyId)
  })
}
