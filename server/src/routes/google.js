import crypto from 'node:crypto'
import { prefixRoute, safeLang } from '../../../src/lib/langs.js'
import { newToken } from '../lib/tokens.js'

/*
  Sign in with Google (OpenID Connect, authorization code flow with PKCE).

  GET /auth/google?lang         to Google's account picker. A short-lived
                                cookie keeps the state and the PKCE secret.
  GET /auth/google/callback     Google sends the visitor back here: check the
                                state, swap the code for the ID token, sign in
                                (or sign up) by the verified Google email, then
                                back to /members. Anything wrong: back to the
                                login page with ?error=google.

  The ID token comes straight from Google's token endpoint over HTTPS, so its
  claims are checked (issuer, audience, expiry, verified email) without
  fetching Google's signing keys (OpenID Connect Core 3.1.3.7).
*/
const AUTH = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN = 'https://oauth2.googleapis.com/token'
const ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com'])
const COOKIE = 'okyfit_google'

export default async function googleRoutes(app, opts) {
  const { config, db, session } = app
  const fetchImpl = opts.fetch ?? fetch
  const redirectUri = `${config.apiUrl}/auth/google/callback`
  const ready = Boolean(config.google.clientId && config.google.clientSecret)
  const back = (reply, route, lang) => reply.redirect(`${config.siteUrl}${prefixRoute(route, lang)}`, 303)
  const failed = (reply, lang) => reply.redirect(`${config.siteUrl}${prefixRoute('/account', lang)}?error=google`, 303)
  const cookieOpts = { httpOnly: true, sameSite: 'lax', secure: config.cookie.secure, path: '/auth/google' }

  app.get('/auth/google', { config: { rateLimit: { max: 20, timeWindow: '15 minutes' } } }, async (req, reply) => {
    const lang = safeLang(req.query.lang)
    if (!ready) return failed(reply, lang)
    const state = newToken()
    const verifier = newToken()
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url')
    reply.setCookie(COOKIE, [state, verifier, lang].join('.'), { ...cookieOpts, maxAge: 600 })
    const url = new URL(AUTH)
    url.search = new URLSearchParams({
      client_id: config.google.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email',
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      prompt: 'select_account',
    })
    return reply.redirect(url.toString(), 302)
  })

  app.get('/auth/google/callback', { config: { rateLimit: { max: 20, timeWindow: '15 minutes' } } }, async (req, reply) => {
    const [state, verifier, cookieLang] = String(req.cookies[COOKIE] || '').split('.')
    const lang = safeLang(cookieLang)
    reply.clearCookie(COOKIE, cookieOpts)
    const { code } = req.query
    if (!ready || !state || !verifier || typeof code !== 'string' || !safeEqual(String(req.query.state || ''), state)) return failed(reply, lang)

    let claims
    try {
      const res = await fetchImpl(TOKEN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: config.google.clientId,
          client_secret: config.google.clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
          code_verifier: verifier,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.id_token) throw new Error(`google token ${res.status}`)
      claims = JSON.parse(Buffer.from(String(data.id_token).split('.')[1], 'base64url').toString('utf8'))
    } catch (err) {
      req.log.warn({ err }, 'google sign in failed')
      return failed(reply, lang)
    }

    const now = Date.now() / 1000
    const email = String(claims.email || '').trim().toLowerCase()
    const valid = ISSUERS.has(claims.iss) && claims.aud === config.google.clientId && claims.exp > now && claims.email_verified === true && email && claims.sub
    if (!valid) {
      req.log.warn({ iss: claims.iss, aud: claims.aud }, 'google ID token refused')
      return failed(reply, lang)
    }

    const at = new Date()
    const member = await db.members.findOneAndUpdate(
      { email },
      { $setOnInsert: { email, createdAt: at }, $set: { googleSub: String(claims.sub), emailVerifiedAt: at, lastLoginAt: at, lang } },
      { upsert: true, returnDocument: 'after' },
    )
    await session.start(reply, member._id.toString(), req)
    return back(reply, '/members', lang)
  })
}

function safeEqual(a, b) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}
