/*
  Plans and workouts come from the same catalogue the website uses
  (src/content/catalog/training.js), so prices, plan contents and workout
  slugs can never drift apart between the site and the server.
*/
import { planById, programBySlug } from '../../../src/content/catalog/training.js'

export { planById, programBySlug }

// Stripe subscription states that count as "has the plan". past_due is left
// out on purpose: Stripe retries the card, and access comes back once it pays.
const ACTIVE = new Set(['trialing', 'active'])

/** The member's active plan id, or null. */
export function activePlan(member) {
  const sub = member?.subscription
  if (!sub || !ACTIVE.has(sub.status)) return null
  return planById(sub.plan) ? sub.plan : null
}

/** The plan id for a Stripe price id, from the price settings or the catalogue. */
export function planForPrice(config, priceId, metaPlan) {
  if (metaPlan && planById(metaPlan)) return metaPlan
  const hit = Object.entries(config.stripe.prices).find(([, id]) => id && id === priceId)
  if (hit) return hit[0]
  return ['ignite', 'elevate', 'peak'].find((id) => planById(id)?.stripePrice === priceId) || null
}

/** True when the plan includes the workout. */
export function planHasWorkout(planId, slug) {
  return Boolean(planById(planId)?.programs.includes(slug))
}
