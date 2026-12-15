import { planById, trialDays } from '../src/content/catalog/training.js'
import { EMAIL_RE, clean, readJson, sameOrigin, send, stripe } from './_stripe.js'

/*
  POST /api/subscribe  { plan: 'ignite' | 'elevate' | 'peak', email, lang }
  Opens a Stripe Checkout page in subscription mode with the free week and
  returns { url }. The Stripe price id per plan comes from STRIPE_PRICE_<PLAN>
  (or plan.stripePrice in the catalogue).
*/
export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' })
  if (!sameOrigin(req)) return send(res, 403, { error: 'origin' })

  let body
  try {
    body = await readJson(req)
  } catch (e) {
    return send(res, e.status || 400, { error: 'body' })
  }

  const plan = planById(body.plan)
  if (!plan) return send(res, 400, { error: 'plan' })
  const price = process.env[`STRIPE_PRICE_${plan.id.toUpperCase()}`] || plan.stripePrice
  if (!price) return send(res, 503, { error: 'not_configured' })
  const email = clean(body.email, 200)
  if (!EMAIL_RE.test(email)) return send(res, 400, { error: 'email' })

  const site = process.env.SITE_URL || `https://${req.headers['x-forwarded-host'] || req.headers.host}`
  try {
    const session = await stripe('checkout/sessions', {
      mode: 'subscription',
      customer_email: email,
      locale: body.lang === 'en' ? 'en' : 'de',
      line_items: [{ price, quantity: 1 }],
      subscription_data: { trial_period_days: trialDays, metadata: { plan: plan.id } },
      success_url: `${site}/team?welcome=${plan.id}`,
      cancel_url: `${site}/checkout/plan/${plan.id}`,
      allow_promotion_codes: 'true',
    })
    return send(res, 200, { url: session.url })
  } catch (e) {
    return send(res, e.status || 500, { error: e.message })
  }
}
