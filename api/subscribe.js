import { planById, trialDays } from '../src/content/catalog/training.js'
import { STRIPE_LOCALE, prefixRoute, safeLang } from '../src/lib/langs.js'
import { EMAIL_RE, clean, limited, readJson, sameOrigin, send, stripe } from './_stripe.js'

/*
  POST /api/subscribe  { plan: 'ignite' | 'elevate' | 'peak', email, lang }
  Opens a Stripe Checkout page in subscription mode with the free week and
  returns { url }. The Stripe price id per plan comes from STRIPE_PRICE_<PLAN>
  (or plan.stripePrice in the catalogue).
*/
export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' })
  if (!sameOrigin(req)) return send(res, 403, { error: 'origin' })
  if (limited(req, { key: 'subscribe', max: 6, minutes: 10 })) return send(res, 429, { error: 'busy' })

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

  // One free week per person: an email that ever had an OKYFIT plan starts paying at once.
  let trial = trialDays
  let customer
  try {
    const found = await stripe('customers', { email, limit: 1 }, { method: 'GET' })
    customer = found.data?.[0]?.id
    if (customer) {
      const subs = await stripe('subscriptions', { customer, status: 'all', limit: 1 }, { method: 'GET' })
      if (subs.data?.length) trial = 0
    }
  } catch (e) {
    return send(res, e.status || 500, { error: e.message })
  }

  const site = process.env.SITE_URL || `https://${req.headers['x-forwarded-host'] || req.headers.host}`
  const lang = safeLang(body.lang)
  try {
    const session = await stripe('checkout/sessions', {
      mode: 'subscription',
      ...(customer ? { customer } : { customer_email: email }),
      locale: STRIPE_LOCALE[lang],
      line_items: [{ price, quantity: 1 }],
      subscription_data: { trial_period_days: trial || undefined, metadata: { plan: plan.id } },
      // Back to the page in the language the visitor bought in (see src/lib/langs.js).
      success_url: `${site}${prefixRoute('/members', lang)}?welcome=${plan.id}`,
      cancel_url: `${site}${prefixRoute(`/checkout/plan/${plan.id}`, lang)}`,
      allow_promotion_codes: 'true',
    })
    return send(res, 200, { url: session.url })
  } catch (e) {
    return send(res, e.status || 500, { error: e.message })
  }
}
