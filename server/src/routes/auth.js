import { emails } from '../../../src/content/copy/emails.js'
import { prefixRoute, safeLang } from '../../../src/lib/langs.js'
import { activePlan } from '../lib/plans.js'
import { EMAIL_RE, hashToken, newToken, normEmail } from '../lib/tokens.js'

/*
  Login by email link, no passwords.

  POST /auth/link    { email, lang, website }   always answers { ok: true }, so
                     nobody can test which emails are members. `website` is the
                     honeypot: bots fill it, people never see it.
  GET  /auth/verify  ?token&lang   the page the email opens: one button. Mail
                     scanners open links on their own; a GET never signs in, so
                     they cannot use up the link.
  POST /auth/verify  token   uses the link once, starts the session, back to the site.
  GET  /me           { email, plan } or 401. The website's members area reads this.
  POST /auth/logout  ends the session.
*/
export default async function authRoutes(app) {
  const { config, db, mailer, session } = app

  app.post(
    '/auth/link',
    {
      config: { rateLimit: { max: 5, timeWindow: '15 minutes' } },
      schema: {
        body: {
          type: 'object',
          required: ['email'],
          additionalProperties: false,
          properties: {
            email: { type: 'string', maxLength: 254 },
            lang: { type: 'string', maxLength: 5 },
            website: { type: 'string', maxLength: 200 },
          },
        },
      },
    },
    async (req, reply) => {
      const email = normEmail(req.body.email)
      if (!EMAIL_RE.test(email)) return reply.code(400).send({ error: 'email' })
      if (req.body.website) return { ok: true } // honeypot: pretend all went well
      const lang = safeLang(req.body.lang)

      // At most three links per email in the link's lifetime, whatever the IP.
      const since = new Date(Date.now() - config.loginLinkMinutes * 60000)
      const recent = await db.loginTokens.countDocuments({ email, createdAt: { $gt: since } })
      if (recent >= 3) return { ok: true }

      const token = newToken()
      const now = new Date()
      await db.loginTokens.insertOne({
        hash: hashToken(token),
        email,
        lang,
        createdAt: now,
        expiresAt: new Date(now.getTime() + config.loginLinkMinutes * 60000),
      })
      const link = `${config.apiUrl}/auth/verify?token=${encodeURIComponent(token)}&lang=${lang}`
      try {
        await mailer.loginLink({ to: email, link, lang, minutes: config.loginLinkMinutes })
      } catch (err) {
        req.log.error({ err }, 'login email failed')
        return reply.code(502).send({ error: 'mail' })
      }
      return { ok: true }
    },
  )

  app.get('/auth/verify', async (req, reply) => {
    const lang = safeLang(req.query.lang)
    const token = String(req.query.token || '').slice(0, 100)
    const live = token && (await db.loginTokens.findOne({ hash: hashToken(token), usedAt: null, expiresAt: { $gt: new Date() } }))
    return page(reply, lang, live ? token : null, config)
  })

  app.post(
    '/auth/verify',
    { config: { rateLimit: { max: 20, timeWindow: '15 minutes' } } },
    async (req, reply) => {
      const lang = safeLang(req.body?.lang)
      const token = String(req.body?.token || '').slice(0, 100)
      // Take the link and mark it used in one step: two clicks cannot both sign in.
      const used = await db.loginTokens.findOneAndUpdate(
        { hash: hashToken(token), usedAt: null, expiresAt: { $gt: new Date() } },
        { $set: { usedAt: new Date() } },
      )
      if (!used) return page(reply.code(410), lang, null, config)

      const now = new Date()
      const member = await db.members.findOneAndUpdate(
        { email: used.email },
        { $setOnInsert: { email: used.email, createdAt: now }, $set: { lastLoginAt: now, lang: used.lang || lang } },
        { upsert: true, returnDocument: 'after' },
      )
      await session.start(reply, member._id.toString(), req)
      return reply.redirect(`${config.siteUrl}${prefixRoute('/members', used.lang || lang)}`, 303)
    },
  )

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

/* The confirm page: plain HTML in the site's look, no script. */
function page(reply, lang, token, config) {
  const v = emails[lang].verify
  const body = token
    ? `<p>${esc(v.text)}</p>
<form method="post" action="/auth/verify">
<input type="hidden" name="token" value="${esc(token)}"><input type="hidden" name="lang" value="${lang}">
<button type="submit">${esc(v.button)}</button>
</form>`
    : `<p>${esc(v.expired)}</p><p><a href="${esc(config.siteUrl + prefixRoute('/account', lang))}">${esc(v.again)}</a></p>`
  reply
    .header('Content-Type', 'text/html; charset=utf-8')
    .header('Cache-Control', 'no-store')
    .header('Referrer-Policy', 'no-referrer')
    .header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
  return reply.send(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(v.title)}</title>
<style>
body{margin:0;min-height:100svh;display:grid;place-items:center;background:#fff;color:#0a0a0b;font:16px/1.5 Arial,Helvetica,sans-serif;padding:24px;box-sizing:border-box}
main{width:100%;max-width:420px}
.k{font-weight:bold;letter-spacing:.2em;font-size:13px;margin:0 0 32px}
h1{font:400 clamp(2rem,8vw,2.8rem)/1.05 Georgia,serif;margin:0 0 16px}
button,a{display:inline-block;margin-top:16px;background:#baff00;color:#0a0a0b;border:0;border-radius:2px;padding:16px 24px;font:bold 13px Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;cursor:pointer}
</style></head><body><main><p class="k">OKYFIT</p><h1>${esc(v.title)}</h1>${body}</main></body></html>`)
}
