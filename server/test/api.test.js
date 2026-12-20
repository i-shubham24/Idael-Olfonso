import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { buildApp, logUrl } from '../src/app.js'
import { loadConfig } from '../src/config.js'
import { connectDb } from '../src/db.js'
import { createMailer } from '../src/lib/mail.js'
import { signStripePayload } from '../src/lib/stripe.js'
import { programBySlug } from '../src/lib/plans.js'

/*
  Runs the real app against a real Mongo (TEST_MONGODB_URI, default a local
  Docker one on 27018), with mail kept in an outbox and Stripe faked.
*/
const SITE = 'http://localhost:5174'
const API = 'http://localhost:8787'
const config = loadConfig({
  SITE_URL: SITE,
  API_URL: API,
  MONGODB_URI: process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27018',
  MONGODB_DB: `okyfit_test_${crypto.randomBytes(4).toString('hex')}`,
  STRIPE_SECRET_KEY: 'sk_test_fake',
  STRIPE_WEBHOOK_SECRET: 'whsec_test',
  STRIPE_PRICE_ELEVATE: 'price_elevate',
  STRIPE_PRICE_IGNITE: 'price_ignite',
  BUNNY_LIBRARY_ID: '12345',
  BUNNY_TOKEN_KEY: 'bunny-secret',
  TRUST_PROXY: 'true',
  WEBEX_ROOM_URL: 'https://okyfit.webex.com/meet/idael',
  GOOGLE_CLIENT_ID: 'gid.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'gsecret',
})

// Fake Stripe: only what the webhook and the portal ask for.
const stripeCalls = []
const fakeStripe = async (path, params, opts) => {
  stripeCalls.push(path)
  if (path.startsWith('customers/')) return { id: path.split('/')[1], email: 'Ana@Example.com' }
  if (path === 'billing_portal/sessions') return { url: `https://billing.stripe.com/p/session/${params.customer}` }
  throw new Error(`unexpected stripe call ${path} ${JSON.stringify(opts)}`)
}

// Fake Google token endpoint: answers an ID token with the claims the test sets.
let googleClaims = null
const googleCalls = []
const fakeGoogle = async (url, init) => {
  googleCalls.push({ url, body: Object.fromEntries(new URLSearchParams(String(init.body))) })
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  return { ok: true, status: 200, json: async () => ({ id_token: `${part({ alg: 'RS256' })}.${part(googleClaims)}.sig` }) }
}

let app, db, mailer
// The clock the live room sees; tests move it.
let clock = new Date('2026-12-01T12:00:00Z')
let ip = 0
const nextIp = () => `10.1.${Math.floor(++ip / 250)}.${ip % 250}`
// A fresh client address per call (via the proxy header), so the per-IP login limit does not leak between tests.
const origin = {
  get origin() {
    return SITE
  },
  get 'x-forwarded-for'() {
    return nextIp()
  },
}

before(async () => {
  db = await connectDb(config)
  mailer = createMailer(config, { info() {} })
  app = await buildApp({ config, db, mailer, stripe: fakeStripe, now: () => clock, fetch: fakeGoogle, logger: false })
})
after(async () => {
  await app?.close()
  await db?.db.dropDatabase()
  await db?.client.close()
})

const lastLinkToken = () => new URL(mailer.outbox.at(-1).text.match(/https?:\/\/\S+/)[0]).searchParams.get('token')
const cookieOf = (res) => res.headers['set-cookie'] && String(res.headers['set-cookie']).split(';')[0]

async function signIn(email, lang = 'en') {
  // Tests sign the same person in many times; the 3-links-per-email limit is tested on its own.
  await db.loginTokens.deleteMany({ email })
  await app.inject({ method: 'POST', url: '/auth/link', headers: origin, payload: { email, lang } })
  const token = lastLinkToken()
  const res = await app.inject({ method: 'POST', url: '/auth/verify', headers: { origin: API }, payload: { token, lang } })
  return cookieOf(res)
}

function webhook(event) {
  const raw = JSON.stringify(event)
  return app.inject({
    method: 'POST',
    url: '/stripe/webhook',
    headers: { 'content-type': 'application/json', 'stripe-signature': signStripePayload(raw, 'whsec_test') },
    payload: raw,
  })
}
const subEvent = (id, created, status, price = 'price_elevate', type = 'customer.subscription.updated') => ({
  id,
  type,
  created,
  data: { object: { id: 'sub_1', customer: 'cus_1', status, cancel_at_period_end: false, items: { data: [{ price: { id: price }, current_period_end: created + 86400 * 30 }] } } },
})

describe('health', () => {
  test('answers ok when Mongo answers', async () => {
    const res = await app.inject('/health')
    assert.equal(res.statusCode, 200)
    assert.deepEqual(res.json(), { ok: true })
  })
})

describe('logs and search engines', () => {
  test('secret values in links never reach the logs', () => {
    assert.equal(logUrl('/orders/OKY-1?key=s3cret&lang=es'), '/orders/OKY-1?key=…&lang=…')
    assert.equal(logUrl('/auth/google/callback?code=abc&state=xyz'), '/auth/google/callback?code=…&state=…')
    assert.equal(logUrl('/health'), '/health')
  })

  test('the API asks search engines to stay away', async () => {
    const res = await app.inject('/health')
    assert.equal(res.headers['x-robots-tag'], 'noindex, nofollow')
    const robots = await app.inject('/robots.txt')
    assert.equal(robots.statusCode, 200)
    assert.match(robots.body, /Disallow: \//)
  })
})

describe('login by email link', () => {
  test('refuses a bad email', async () => {
    const res = await app.inject({ method: 'POST', url: '/auth/link', headers: origin, payload: { email: 'nope' } })
    assert.equal(res.statusCode, 400)
  })

  test('refuses requests from other sites', async () => {
    const res = await app.inject({ method: 'POST', url: '/auth/link', headers: { origin: 'https://evil.example' }, payload: { email: 'a@b.ch' } })
    assert.equal(res.statusCode, 403)
    const none = await app.inject({ method: 'POST', url: '/auth/link', payload: { email: 'a@b.ch' } })
    assert.equal(none.statusCode, 403)
  })

  test('honeypot: answers ok, sends nothing', async () => {
    const before = mailer.outbox.length
    const res = await app.inject({ method: 'POST', url: '/auth/link', headers: origin, payload: { email: 'bot@spam.ch', website: 'x' } })
    assert.equal(res.statusCode, 200)
    assert.equal(mailer.outbox.length, before)
  })

  test('rejects unknown fields and Mongo operators', async () => {
    const res = await app.inject({ method: 'POST', url: '/auth/link', headers: origin, payload: { email: { $gt: '' } } })
    assert.equal(res.statusCode, 400)
  })

  test('sends a link in the visitor language, stores only its hash', async () => {
    const res = await app.inject({ method: 'POST', url: '/auth/link', headers: origin, payload: { email: ' Lu@Example.com ', lang: 'es' } })
    assert.equal(res.statusCode, 200)
    const mail = mailer.outbox.at(-1)
    assert.equal(mail.to, 'lu@example.com')
    assert.equal(mail.subject, 'Tu acceso a OKYFIT')
    const token = lastLinkToken()
    assert.ok(token.length >= 40)
    assert.equal(await db.loginTokens.countDocuments({ hash: token }), 0)
    assert.equal(await db.loginTokens.countDocuments({ email: 'lu@example.com' }), 1)
  })

  test('at most three links per email in the link lifetime', async () => {
    const before = mailer.outbox.length
    for (let i = 0; i < 4; i++) await app.inject({ method: 'POST', url: '/auth/link', headers: { origin: SITE, 'x-forwarded-for': `10.0.0.${i}` }, payload: { email: 'many@example.com' } })
    assert.equal(mailer.outbox.length - before, 3)
  })

  test('opening the link does not sign in; pressing the button does, once', async () => {
    await app.inject({ method: 'POST', url: '/auth/link', headers: origin, payload: { email: 'ana@example.com', lang: 'de' } })
    const token = lastLinkToken()

    const page = await app.inject(`/auth/verify?token=${token}&lang=de`)
    assert.equal(page.statusCode, 200)
    assert.match(page.body, /Anmelden/)
    assert.equal(page.headers['set-cookie'], undefined)
    // Browsers apply form-action to the redirect after the form: the site must be allowed, or sign-in stalls.
    assert.match(page.headers['content-security-policy'], new RegExp(`form-action 'self' ${SITE}(;| )`))

    const ok = await app.inject({ method: 'POST', url: '/auth/verify', headers: { origin: API }, payload: { token, lang: 'de' } })
    assert.equal(ok.statusCode, 303)
    assert.equal(ok.headers.location, `${SITE}/de/members`)
    const set = String(ok.headers['set-cookie'])
    assert.match(set, /okyfit_session=/)
    assert.match(set, /HttpOnly/)
    assert.match(set, /SameSite=Lax/)

    const again = await app.inject({ method: 'POST', url: '/auth/verify', headers: { origin: API }, payload: { token, lang: 'de' } })
    assert.equal(again.statusCode, 410)
    const expired = await app.inject(`/auth/verify?token=${token}&lang=de`)
    assert.match(expired.body, /abgelaufen/)
  })

  test('a form posted from another site cannot sign anyone in', async () => {
    await app.inject({ method: 'POST', url: '/auth/link', headers: origin, payload: { email: 'csrf@example.com' } })
    const res = await app.inject({ method: 'POST', url: '/auth/verify', headers: { origin: 'https://evil.example' }, payload: { token: lastLinkToken() } })
    assert.equal(res.statusCode, 403)
  })
})

describe('members', () => {
  test('/me: 401 signed out, email and no plan when signed in', async () => {
    assert.equal((await app.inject('/me')).statusCode, 401)
    const cookie = await signIn('new@example.com')
    const me = await app.inject({ url: '/me', headers: { cookie } })
    assert.deepEqual(me.json(), { email: 'new@example.com', plan: null })
  })

  test('logout ends the session', async () => {
    const cookie = await signIn('bye@example.com')
    const out = await app.inject({ method: 'POST', url: '/auth/logout', headers: { ...origin, cookie } })
    assert.equal(out.statusCode, 200)
    assert.equal((await app.inject({ url: '/me', headers: { cookie } })).statusCode, 401)
  })

  test('the site may call the API with the cookie (CORS)', async () => {
    const res = await app.inject({ method: 'OPTIONS', url: '/me', headers: { origin: SITE, 'access-control-request-method': 'GET' } })
    assert.equal(res.headers['access-control-allow-origin'], SITE)
    assert.equal(res.headers['access-control-allow-credentials'], 'true')
    const evil = await app.inject({ method: 'OPTIONS', url: '/me', headers: { origin: 'https://evil.example', 'access-control-request-method': 'GET' } })
    assert.notEqual(evil.headers['access-control-allow-origin'], 'https://evil.example')
  })
})

describe('plan status from Stripe', () => {
  test('refuses a wrong signature', async () => {
    const res = await app.inject({ method: 'POST', url: '/stripe/webhook', headers: { 'content-type': 'application/json', 'stripe-signature': 't=1,v1=00' }, payload: '{}' })
    assert.equal(res.statusCode, 400)
  })

  test('a new subscription gives the member the plan', async () => {
    const res = await webhook(subEvent('evt_1', 1000, 'trialing', 'price_elevate', 'customer.subscription.created'))
    assert.equal(res.statusCode, 200)
    const cookie = await signIn('ana@example.com')
    const me = await app.inject({ url: '/me', headers: { cookie } })
    assert.deepEqual(me.json(), { email: 'ana@example.com', plan: 'elevate' })
  })

  test('the same event twice is handled once', async () => {
    const res = await webhook(subEvent('evt_1', 1000, 'trialing'))
    assert.equal(res.json().duplicate, true)
  })

  test('an older event never overwrites a newer one', async () => {
    await webhook(subEvent('evt_3', 3000, 'active', 'price_ignite'))
    await webhook(subEvent('evt_2', 2000, 'canceled'))
    const m = await db.members.findOne({ email: 'ana@example.com' })
    assert.equal(m.subscription.status, 'active')
    assert.equal(m.subscription.plan, 'ignite')
    assert.equal(m.stripeCustomerId, 'cus_1')
  })

  test('a cancelled subscription removes access', async () => {
    await webhook(subEvent('evt_4', 4000, 'canceled', 'price_ignite', 'customer.subscription.deleted'))
    const cookie = await signIn('ana@example.com')
    assert.equal((await app.inject({ url: '/me', headers: { cookie } })).json().plan, null)
  })

  test('billing portal for members with a Stripe customer', async () => {
    const cookie = await signIn('ana@example.com')
    const res = await app.inject({ method: 'POST', url: '/billing/portal', headers: { ...origin, cookie } })
    assert.equal(res.json().url, 'https://billing.stripe.com/p/session/cus_1')
    const other = await signIn('new@example.com')
    assert.equal((await app.inject({ method: 'POST', url: '/billing/portal', headers: { ...origin, cookie: other } })).statusCode, 409)
  })
})

describe('workout videos', () => {
  test('signed out 401, unknown workout 404', async () => {
    assert.equal((await app.inject('/videos/abs-core')).statusCode, 401)
    assert.equal((await app.inject('/videos/nope')).statusCode, 404)
  })

  test('a workout outside the plan is refused', async () => {
    await webhook(subEvent('evt_5', 5000, 'active', 'price_ignite'))
    const cookie = await signIn('ana@example.com')
    // Ignite has HIIT Full Body and Latin Dance, not Abs & Core.
    assert.equal((await app.inject({ url: '/videos/abs-core', headers: { cookie } })).statusCode, 403)
    // In the plan, but the film is not uploaded yet.
    assert.equal((await app.inject({ url: '/videos/latin-dance', headers: { cookie } })).statusCode, 503)
  })

  test('a workout in the plan gets a signed Bunny link', async () => {
    const program = programBySlug('latin-dance')
    program.bunnyId = 'vid-latin'
    try {
      const cookie = await signIn('ana@example.com')
      const res = await app.inject({ url: '/videos/latin-dance', headers: { cookie } })
      assert.equal(res.statusCode, 200)
      const url = new URL(res.json().url)
      assert.equal(url.origin + url.pathname, 'https://iframe.mediadelivery.net/embed/12345/vid-latin')
      const expires = url.searchParams.get('expires')
      const expected = crypto.createHash('sha256').update(`bunny-secret${'vid-latin'}${expires}`).digest('hex')
      assert.equal(url.searchParams.get('token'), expected)
      assert.ok(Number(expires) > Date.now() / 1000 + 60 * 60)
      assert.equal(res.headers['cache-control'], 'no-store')
    } finally {
      program.bunnyId = ''
    }
  })
})

describe('live room', () => {
  // 7 Jan 2027, 19:00 Swiss time (18:00Z): team session for Elevate and Peak.
  const during = new Date('2027-01-07T18:10:00Z')

  test('signed out 401; closed 409 even for members', async () => {
    clock = during
    assert.equal((await app.inject('/live/room')).statusCode, 401)
    await webhook(subEvent('evt_6', 6000, 'active', 'price_elevate'))
    const cookie = await signIn('ana@example.com')
    clock = new Date('2027-01-07T17:30:00Z')
    assert.equal((await app.inject({ url: '/live/room', headers: { cookie } })).statusCode, 409)
  })

  test('Elevate gets the room while the team session is open', async () => {
    clock = during
    const cookie = await signIn('ana@example.com')
    const res = await app.inject({ url: '/live/room', headers: { cookie } })
    assert.equal(res.statusCode, 200)
    assert.deepEqual(res.json(), { url: 'https://okyfit.webex.com/meet/idael', session: 'team-2027-01-07', closes: '2027-01-07T18:45:00.000Z' })
  })

  test('Ignite and members without a plan are refused', async () => {
    clock = during
    await webhook(subEvent('evt_7', 7000, 'active', 'price_ignite'))
    const cookie = await signIn('ana@example.com')
    assert.equal((await app.inject({ url: '/live/room', headers: { cookie } })).statusCode, 403)
    const none = await signIn('new@example.com')
    assert.equal((await app.inject({ url: '/live/room', headers: { cookie: none } })).statusCode, 403)
  })
})

const lastLink = () => new URL(mailer.outbox.at(-1).text.match(/https?:\/\/\S+/)[0])
const post = (url, payload, headers = {}) => app.inject({ method: 'POST', url, headers: { ...origin, ...headers }, payload })

describe('email and password', () => {
  test('sign up sends a confirm link; the password only works after confirming', async () => {
    await db.loginTokens.deleteMany({ email: 'pw@example.com' })
    assert.equal((await post('/auth/signup', { email: 'pw@example.com', password: 'short' })).statusCode, 400)
    const res = await post('/auth/signup', { email: 'pw@example.com', password: 'correct horse', lang: 'en' })
    assert.equal(res.statusCode, 200)
    assert.equal(mailer.outbox.at(-1).subject, 'Confirm your email for OKYFIT')
    assert.equal((await post('/auth/login', { email: 'pw@example.com', password: 'correct horse' })).statusCode, 401)

    const link = lastLink()
    assert.equal(link.pathname, '/auth/verify')
    const ok = await app.inject({ method: 'POST', url: '/auth/verify', headers: { origin: API }, payload: { token: link.searchParams.get('token'), lang: 'en' } })
    assert.equal(ok.statusCode, 303)
    const m = await db.members.findOne({ email: 'pw@example.com' })
    assert.match(m.passwordHash, /^scrypt\$/)
    assert.ok(!m.passwordHash.includes('correct horse'))

    const login = await post('/auth/login', { email: 'PW@example.com', password: 'correct horse' })
    assert.equal(login.statusCode, 200)
    const me = await app.inject({ url: '/me', headers: { cookie: cookieOf(login) } })
    assert.equal(me.json().email, 'pw@example.com')
  })

  test('signing up again with a taken email sends a sign-in link, not a new password', async () => {
    await db.loginTokens.deleteMany({ email: 'pw@example.com' })
    await post('/auth/signup', { email: 'pw@example.com', password: 'attacker pass', lang: 'en' })
    assert.equal(mailer.outbox.at(-1).subject, 'You already have an OKYFIT account')
    assert.equal((await post('/auth/login', { email: 'pw@example.com', password: 'attacker pass' })).statusCode, 401)
  })

  test('wrong password 401, the same for an unknown email; five wrong lock it', async () => {
    await db.members.updateOne({ email: 'pw@example.com' }, { $set: { failedLogins: 0, lockedUntil: null } })
    assert.equal((await post('/auth/login', { email: 'nobody@example.com', password: 'whatever1' })).statusCode, 401)
    const codes = []
    for (let i = 0; i < 5; i++) codes.push((await post('/auth/login', { email: 'pw@example.com', password: 'wrong pass' })).statusCode)
    assert.deepEqual(codes, [401, 401, 401, 401, 429])
    assert.equal((await post('/auth/login', { email: 'pw@example.com', password: 'correct horse' })).statusCode, 429)
    await db.members.updateOne({ email: 'pw@example.com' }, { $set: { lockedUntil: null } })
  })

  test('forgot password: new password, other devices signed out', async () => {
    const old = cookieOf(await post('/auth/login', { email: 'pw@example.com', password: 'correct horse' }))
    await db.loginTokens.deleteMany({ email: 'pw@example.com' })
    assert.equal((await post('/auth/forgot', { email: 'pw@example.com', lang: 'es' })).statusCode, 200)
    assert.equal(mailer.outbox.at(-1).subject, 'Nueva contraseña para OKYFIT')
    const link = lastLink()
    assert.equal(link.pathname, '/auth/reset')
    const token = link.searchParams.get('token')

    const form = await app.inject(`/auth/reset?token=${token}&lang=es`)
    assert.match(form.body, /type="password"/)
    const short = await app.inject({ method: 'POST', url: '/auth/reset', headers: { origin: API }, payload: { token, lang: 'es', password: 'short' } })
    assert.equal(short.statusCode, 400)
    assert.match(short.body, /al menos 8/)

    const done = await app.inject({ method: 'POST', url: '/auth/reset', headers: { origin: API }, payload: { token, lang: 'es', password: 'new secret 1' } })
    assert.equal(done.statusCode, 303)
    assert.equal(done.headers.location, `${SITE}/members`)
    assert.equal((await app.inject({ url: '/me', headers: { cookie: old } })).statusCode, 401)
    assert.equal((await post('/auth/login', { email: 'pw@example.com', password: 'new secret 1' })).statusCode, 200)
    const again = await app.inject({ method: 'POST', url: '/auth/reset', headers: { origin: API }, payload: { token, lang: 'es', password: 'another one' } })
    assert.equal(again.statusCode, 410)
  })

  test('forgot password works for someone with no account yet (old site members)', async () => {
    await post('/auth/forgot', { email: 'fromwix@example.com', lang: 'de' })
    const token = lastLink().searchParams.get('token')
    await app.inject({ method: 'POST', url: '/auth/reset', headers: { origin: API }, payload: { token, lang: 'de', password: 'wix member' } })
    assert.equal((await post('/auth/login', { email: 'fromwix@example.com', password: 'wix member' })).statusCode, 200)
  })
})

describe('sign in with Google', () => {
  async function start(lang = 'en') {
    const res = await app.inject(`/auth/google?lang=${lang}`)
    assert.equal(res.statusCode, 302)
    const url = new URL(res.headers.location)
    assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth')
    assert.equal(url.searchParams.get('redirect_uri'), `${API}/auth/google/callback`)
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256')
    return { state: url.searchParams.get('state'), cookie: cookieOf(res) }
  }
  const claims = (o = {}) => ({ iss: 'https://accounts.google.com', aud: 'gid.apps.googleusercontent.com', sub: 'g-123', email: 'Gina@Gmail.com', email_verified: true, exp: Date.now() / 1000 + 600, ...o })

  test('a verified Google account signs in and lands on members', async () => {
    const { state, cookie } = await start('de')
    googleClaims = claims()
    const res = await app.inject({ url: `/auth/google/callback?code=abc&state=${state}`, headers: { cookie } })
    assert.equal(res.statusCode, 303)
    assert.equal(res.headers.location, `${SITE}/de/members`)
    assert.equal(googleCalls.at(-1).body.code, 'abc')
    assert.ok(googleCalls.at(-1).body.code_verifier.length >= 40)
    const session = String(res.headers['set-cookie']).match(/okyfit_session=[^;]+/)[0]
    assert.equal((await app.inject({ url: '/me', headers: { cookie: session } })).json().email, 'gina@gmail.com')
  })

  test('a wrong state, another app or an unverified email is refused', async () => {
    const a = await start()
    googleClaims = claims()
    const bad = await app.inject({ url: `/auth/google/callback?code=abc&state=nope`, headers: { cookie: a.cookie } })
    assert.equal(bad.headers.location, `${SITE}/en/account?error=google`)
    for (const c of [claims({ aud: 'other-app' }), claims({ email_verified: false }), claims({ iss: 'https://evil.example' }), claims({ exp: 1 })]) {
      const s = await start()
      googleClaims = c
      const res = await app.inject({ url: `/auth/google/callback?code=abc&state=${s.state}`, headers: { cookie: s.cookie } })
      assert.equal(res.headers.location, `${SITE}/en/account?error=google`)
      assert.equal(String(res.headers['set-cookie']).includes('okyfit_session='), false)
    }
  })
})
