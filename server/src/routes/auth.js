import { emails } from '../../../src/content/copy/emails.js'
import { prefixRoute, safeLang } from '../../../src/lib/langs.js'
import { checkPassword, hashPassword, passwordOk, PASSWORD_MAX } from '../lib/password.js'
import { activePlan } from '../lib/plans.js'
import { EMAIL_RE, hashToken, newToken, normEmail } from '../lib/tokens.js'

/*
  Sign in and sign up, like the old okyfit.com: email and password, or Google
  (routes/google.js). An address only gets a password after its owner opened
  a link sent to it, so nobody can sign up with someone else's email and get
  their paid plan.

  POST /auth/signup   { email, password, lang, website }  emails a link that
                      confirms the address. Already has a password: emails a
                      sign-in link instead. Always { ok: true }, so nobody can
                      test which emails are members.
  POST /auth/login    { email, password }  sets the session cookie, or 401.
                      5 wrong passwords lock the account for 15 minutes (429).
  POST /auth/forgot   { email, lang, website }  emails a reset link. Also works
                      for people from the old site who have no account here yet.
  GET  /auth/reset    ?token&lang  the page the reset email opens: new password.
  POST /auth/reset    token, password  saves it, signs out everywhere else,
                      signs in here, back to the site.
  POST /auth/link     { email, lang, website }  a one-time sign-in link.
  GET  /auth/verify   ?token&lang  the page sign-in and sign-up links open: one
                      button. Mail scanners open links on their own; a GET never
                      signs in, so they cannot use up the link.
  POST /auth/verify   token  uses the link once, starts the session.
  GET  /me            { email, plan } or 401.
  POST /auth/logout   ends the session.
  `website` is the honeypot: bots fill it, people never see it.
*/
const LOCK_AFTER = 5
const LOCK_MINUTES = 15

const str = (max) => ({ type: 'string', maxLength: max })
const bodySchema = (required, props) => ({ body: { type: 'object', required, additionalProperties: false, properties: props } })

export default async function authRoutes(app) {
  const { config, db, mailer, session } = app
  const minutes = config.loginLinkMinutes
  const site = (route, lang) => `${config.siteUrl}${prefixRoute(route, lang)}`

  /*
    Store a one-time link for this email and send it. At most three links
    per email in a link's lifetime, whatever the IP. Answers false when the
    mail could not be sent.
  */
  async function sendLink(req, { email, lang, purpose, kind, passwordHash }) {
    const since = new Date(Date.now() - minutes * 60000)
    if ((await db.loginTokens.countDocuments({ email, createdAt: { $gt: since } })) >= 3) return true
    const token = newToken()
    const now = new Date()
    await db.loginTokens.insertOne({
      hash: hashToken(token),
      email,
      lang,
      purpose,
      ...(passwordHash ? { passwordHash } : {}),
      createdAt: now,
      expiresAt: new Date(now.getTime() + minutes * 60000),
    })
    const path = purpose === 'reset' ? '/auth/reset' : '/auth/verify'
    const link = `${config.apiUrl}${path}?token=${encodeURIComponent(token)}&lang=${lang}`
    try {
      await mailer.authLink({ to: email, link, lang, minutes, kind })
      return true
    } catch (err) {
      req.log.error({ err, kind }, 'auth email failed')
      return false
    }
  }

  const tokenQuery = (token, purposes) => ({
    hash: hashToken(String(token || '').slice(0, 100)),
    usedAt: null,
    expiresAt: { $gt: new Date() },
    purpose: { $in: purposes },
  })
  /** Take a link and mark it used in one step: two clicks cannot both use it. */
  const useToken = (token, purposes) => (token ? db.loginTokens.findOneAndUpdate(tokenQuery(token, purposes), { $set: { usedAt: new Date() } }) : null)
  const findToken = (token, purposes) => (token ? db.loginTokens.findOne(tokenQuery(token, purposes)) : null)

  /** The member for a confirmed email, created if new. */
  const upsertMember = (email, lang, set = {}) => {
    const now = new Date()
    return db.members.findOneAndUpdate(
      { email },
      { $setOnInsert: { email, createdAt: now }, $set: { lastLoginAt: now, lang, emailVerifiedAt: now, ...set } },
      { upsert: true, returnDocument: 'after' },
    )
  }

  // Emails are checked here, not in the schema, so a bad one answers { error: 'email' }.
  const readEmail = (body) => {
    const email = normEmail(body.email)
    return EMAIL_RE.test(email) ? email : null
  }

  app.post(
    '/auth/signup',
    {
      config: { rateLimit: { max: 5, timeWindow: '15 minutes' } },
      schema: bodySchema(['email', 'password'], { email: str(254), password: str(PASSWORD_MAX), lang: str(5), website: str(200) }),
    },
    async (req, reply) => {
      const email = readEmail(req.body)
      if (!email) return reply.code(400).send({ error: 'email' })
      if (!passwordOk(req.body.password)) return reply.code(400).send({ error: 'password' })
      if (req.body.website) return { ok: true }
      const lang = safeLang(req.body.lang)

      const existing = await db.members.findOne({ email }, { projection: { passwordHash: 1 } })
      const ok = existing?.passwordHash
        ? await sendLink(req, { email, lang, purpose: 'login', kind: 'exists' })
        : await sendLink(req, { email, lang, purpose: 'signup', kind: 'signup', passwordHash: await hashPassword(req.body.password) })
      return ok ? { ok: true } : reply.code(502).send({ error: 'mail' })
    },
  )

  app.post(
    '/auth/login',
    {
      config: { rateLimit: { max: 10, timeWindow: '15 minutes' } },
      schema: bodySchema(['email', 'password'], { email: str(254), password: str(PASSWORD_MAX), lang: str(5) }),
    },
    async (req, reply) => {
      const email = readEmail(req.body)
      if (!email) return reply.code(400).send({ error: 'email' })
      const member = await db.members.findOne({ email })
      if (member?.lockedUntil > new Date()) return reply.code(429).send({ error: 'locked' })

      // Always runs the hash check, so a wrong email takes as long as a wrong password.
      const right = await checkPassword(req.body.password, member?.passwordHash)
      if (!right) {
        if (member?.passwordHash) {
          const fails = (member.failedLogins || 0) + 1
          const lock = fails >= LOCK_AFTER
          await db.members.updateOne(
            { _id: member._id },
            { $set: lock ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60000) } : { failedLogins: fails } },
          )
          if (lock) return reply.code(429).send({ error: 'locked' })
        }
        return reply.code(401).send({ error: 'wrong' })
      }
      await db.members.updateOne({ _id: member._id }, { $set: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } })
      await session.start(reply, member._id.toString(), req)
      return { ok: true }
    },
  )

  app.post(
    '/auth/forgot',
    {
      config: { rateLimit: { max: 5, timeWindow: '15 minutes' } },
      schema: bodySchema(['email'], { email: str(254), lang: str(5), website: str(200) }),
    },
    async (req, reply) => {
      const email = readEmail(req.body)
      if (!email) return reply.code(400).send({ error: 'email' })
      if (req.body.website) return { ok: true }
      const ok = await sendLink(req, { email, lang: safeLang(req.body.lang), purpose: 'reset', kind: 'reset' })
      return ok ? { ok: true } : reply.code(502).send({ error: 'mail' })
    },
  )

  app.post(
    '/auth/link',
    {
      config: { rateLimit: { max: 5, timeWindow: '15 minutes' } },
      schema: bodySchema(['email'], { email: str(254), lang: str(5), website: str(200) }),
    },
    async (req, reply) => {
      const email = readEmail(req.body)
      if (!email) return reply.code(400).send({ error: 'email' })
      if (req.body.website) return { ok: true }
      const ok = await sendLink(req, { email, lang: safeLang(req.body.lang), purpose: 'login', kind: 'login' })
      return ok ? { ok: true } : reply.code(502).send({ error: 'mail' })
    },
  )

  app.get('/auth/verify', async (req, reply) => {
    const lang = safeLang(req.query.lang)
    const live = await findToken(req.query.token, ['login', 'signup'])
    const v = emails[lang].verify
    return page(reply, config, lang, v.title, live ? confirmForm(req.query.token, lang, v) : expired(lang, config))
  })

  app.post('/auth/verify', { config: { rateLimit: { max: 20, timeWindow: '15 minutes' } } }, async (req, reply) => {
    const lang = safeLang(req.body?.lang)
    const used = await useToken(req.body?.token, ['login', 'signup'])
    if (!used) return page(reply.code(410), config, lang, emails[lang].verify.title, expired(lang, config))
    const set = used.passwordHash ? { passwordHash: used.passwordHash, failedLogins: 0, lockedUntil: null } : {}
    const member = await upsertMember(used.email, used.lang || lang, set)
    await session.start(reply, member._id.toString(), req)
    return reply.redirect(site('/members', used.lang || lang), 303)
  })

  app.get('/auth/reset', async (req, reply) => {
    const lang = safeLang(req.query.lang)
    const live = await findToken(req.query.token, ['reset'])
    const r = emails[lang].resetPage
    return page(reply, config, lang, r.title, live ? resetForm(req.query.token, lang, r) : expired(lang, config))
  })

  app.post('/auth/reset', { config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } }, async (req, reply) => {
    const lang = safeLang(req.body?.lang)
    const r = emails[lang].resetPage
    const password = req.body?.password
    // Too short: the same page again, the link still unused.
    if (!passwordOk(password)) {
      const live = await findToken(req.body?.token, ['reset'])
      return page(reply.code(live ? 400 : 410), config, lang, r.title, live ? resetForm(req.body.token, lang, r, r.short) : expired(lang, config))
    }
    const used = await useToken(req.body?.token, ['reset'])
    if (!used) return page(reply.code(410), config, lang, r.title, expired(lang, config))
    const member = await upsertMember(used.email, used.lang || lang, { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null })
    // A new password signs out every other device.
    await db.sessions.deleteMany({ memberId: member._id.toString() })
    await session.start(reply, member._id.toString(), req)
    return reply.redirect(site('/members', used.lang || lang), 303)
  })

  app.get('/me', async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    const member = await session.member(req)
    if (!member) return reply.code(401).send({ error: 'signed_out' })
    return { email: member.email, plan: activePlan(member) }
  })

  app.post('/auth/logout', async (req, reply) => {
    await session.end(req, reply)
    return { ok: true }
  })
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const confirmForm = (token, lang, v) => `<p>${esc(v.text)}</p>
<form method="post" action="/auth/verify">
<input type="hidden" name="token" value="${esc(token)}"><input type="hidden" name="lang" value="${lang}">
<button type="submit">${esc(v.button)}</button>
</form>`

const resetForm = (token, lang, r, error) => `<p>${esc(r.text)}</p>
<form method="post" action="/auth/reset">
<input type="hidden" name="token" value="${esc(token)}"><input type="hidden" name="lang" value="${lang}">
<label for="pw">${esc(r.label)}</label>
<input id="pw" name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required${error ? ' aria-invalid="true" aria-describedby="err"' : ''}>
${error ? `<p id="err" class="e" role="alert">${esc(error)}</p>` : ''}
<button type="submit">${esc(r.button)}</button>
</form>`

function expired(lang, config) {
  const v = emails[lang].verify
  return `<p>${esc(v.expired)}</p><p><a href="${esc(config.siteUrl + prefixRoute('/account', lang))}">${esc(v.again)}</a></p>`
}

/* The small pages the email links open: plain HTML in the site's look, no script. */
export function page(reply, config, lang, title, body) {
  reply
    .header('Content-Type', 'text/html; charset=utf-8')
    .header('Cache-Control', 'no-store')
    .header('Referrer-Policy', 'no-referrer')
    // form-action also covers where the form's answer redirects: the site, after signing in.
    .header('Content-Security-Policy', `default-src 'none'; style-src 'unsafe-inline'; form-action 'self' ${new URL(config.siteUrl).origin}; frame-ancestors 'none'; base-uri 'none'`)
  return reply.send(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(title)}</title>
<style>
body{margin:0;min-height:100svh;display:grid;place-items:center;background:#fff;color:#0a0a0b;font:16px/1.5 Arial,Helvetica,sans-serif;padding:24px;box-sizing:border-box}
main{width:100%;max-width:420px}
.k{font-weight:bold;letter-spacing:.2em;font-size:13px;margin:0 0 32px}
h1{font:400 clamp(2rem,8vw,2.8rem)/1.05 Georgia,serif;margin:0 0 16px}
label{display:block;margin-top:24px;font-size:13px;color:#555}
input[type=password]{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:12px 0;border:0;border-bottom:1px solid #0a0a0b;font:16px Arial,sans-serif;border-radius:0;outline-offset:4px}
.e{color:#c0392b;font-size:14px;margin:8px 0 0}
button,a{display:inline-block;margin-top:16px;background:#baff00;color:#0a0a0b;border:0;border-radius:2px;padding:16px 24px;font:bold 13px Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;cursor:pointer}
</style></head><body><main><p class="k">OKYFIT</p><h1>${esc(title)}</h1>${body}</main></body></html>`)
}
