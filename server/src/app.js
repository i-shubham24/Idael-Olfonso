import Fastify from 'fastify'
import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import formbody from '@fastify/formbody'
import rateLimit from '@fastify/rate-limit'
import { createMailer } from './lib/mail.js'
import { sessions } from './lib/session.js'
import { stripeClient } from './lib/stripe.js'
import authRoutes from './routes/auth.js'
import stripeRoutes from './routes/stripe.js'
import videoRoutes from './routes/videos.js'
import liveRoutes from './routes/live.js'
import googleRoutes from './routes/google.js'
import checkoutRoutes from './routes/checkout.js'
import orderRoutes from './routes/orders.js'
import formRoutes from './routes/forms.js'
import adminRoutes from './routes/admin.js'
import { orderActions } from './lib/orders.js'

/*
  The OKYFIT API. Built from its parts so tests can pass a test database,
  a mail outbox and a fake Stripe.
*/
/**
 * A request URL as it may appear in logs: query values are hidden, because
 * order page keys, sign-in tokens, newsletter keys and Google codes travel
 * there. "/orders/OKY-1?key=abc" becomes "/orders/OKY-1?key=…".
 */
export function logUrl(url) {
  const at = String(url).indexOf('?')
  if (at < 0) return url
  const names = String(url).slice(at + 1).split('&').map((p) => p.split('=')[0]).filter(Boolean)
  return `${String(url).slice(0, at)}?${names.map((n) => `${n}=…`).join('&')}`
}

export async function buildApp({ config, db, mailer, stripe, now, fetch: fetchImpl, logger = true }) {
  const app = Fastify({
    logger: logger && {
      ...(typeof logger === 'object' ? logger : {}),
      serializers: {
        req: (req) => ({ method: req.method, url: logUrl(req.url), host: req.host, remoteAddress: req.ip }),
      },
    },
    trustProxy: config.trustProxy,
    bodyLimit: 64 * 1024,
    // Request bodies may never carry Mongo operators or prototype tricks.
    onProtoPoisoning: 'error',
    onConstructorPoisoning: 'error',
  })

  app.decorate('config', config)
  app.decorate('db', db)
  app.decorate('mailer', mailer || createMailer(config, app.log))
  app.decorate('stripe', stripe || stripeClient(config))
  app.decorate('session', sessions(app))
  app.decorate('orders', orderActions({ config, db, mailer: app.mailer, log: app.log }))

  await app.register(cookie)
  await app.register(formbody, { bodyLimit: 4 * 1024 })
  await app.register(cors, {
    origin: config.origins,
    credentials: true,
    methods: ['GET', 'POST'],
    maxAge: 600,
  })
  await app.register(rateLimit, { max: 120, timeWindow: '1 minute' })

  // Anything that changes state must come from the site or from our own pages.
  // (Browsers always send Origin on cross-site POSTs.) Stripe signs its webhook instead.
  const allowed = new Set([...config.origins, new URL(config.apiUrl).origin])
  app.addHook('onRequest', async (req, reply) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return
    if (req.url.startsWith('/stripe/webhook')) return
    // Mail apps' one-click unsubscribe posts with no Origin; it only ever unsubscribes, and needs the key from the email.
    if (req.url.startsWith('/newsletter/unsubscribe?')) return
    const origin = req.headers.origin
    if (!origin || !allowed.has(origin)) return reply.code(403).send({ error: 'origin' })
  })

  app.addHook('onSend', async (req, reply) => {
    reply.header('X-Content-Type-Options', 'nosniff')
    // Nothing on the API belongs in search results (order pages, admin, sign in).
    reply.header('X-Robots-Tag', 'noindex, nofollow')
    reply.header('X-Frame-Options', 'DENY')
    reply.header('Referrer-Policy', 'strict-origin-when-cross-origin')
    if (config.production) reply.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  })

  app.setErrorHandler((err, req, reply) => {
    const status = err.statusCode && err.statusCode < 600 ? err.statusCode : 500
    if (status >= 500) req.log.error({ err }, 'request failed')
    // Never show internals to the browser.
    reply.code(status).send({ error: status >= 500 ? 'server' : err.code === 'FST_ERR_VALIDATION' ? 'invalid' : err.message })
  })

  app.get('/robots.txt', async (req, reply) => reply.type('text/plain; charset=utf-8').send('User-agent: *\nDisallow: /\n'))

  app.get('/health', async () => {
    await db.db.command({ ping: 1 })
    return { ok: true }
  })

  await app.register(authRoutes)
  await app.register(stripeRoutes)
  await app.register(videoRoutes)
  await app.register(liveRoutes, { now })
  await app.register(googleRoutes, { fetch: fetchImpl })
  await app.register(checkoutRoutes)
  await app.register(orderRoutes)
  await app.register(formRoutes, { now })
  await app.register(adminRoutes)
  return app
}
