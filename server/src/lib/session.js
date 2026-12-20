import { ObjectId } from 'mongodb'
import { hashToken, newToken } from './tokens.js'

/*
  Sessions: the browser holds a random token in an httpOnly cookie, the
  database holds only its hash and the member it belongs to.
*/
export function sessions(app) {
  const { config, db } = app
  const c = config.cookie
  const cookieOpts = (maxAge) => ({
    path: '/',
    httpOnly: true,
    secure: c.secure,
    sameSite: 'lax',
    domain: c.domain,
    maxAge,
  })

  return {
    async start(reply, memberId, req) {
      const token = newToken()
      const now = new Date()
      await db.sessions.insertOne({
        hash: hashToken(token),
        memberId,
        createdAt: now,
        expiresAt: new Date(now.getTime() + c.days * 864e5),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
      })
      reply.setCookie(c.name, token, cookieOpts(c.days * 86400))
    },

    /** The signed-in member for this request, or null. */
    async member(req) {
      const token = req.cookies?.[c.name]
      if (!token || token.length > 100) return null
      const s = await db.sessions.findOne({ hash: hashToken(token), expiresAt: { $gt: new Date() } })
      if (!s) return null
      return db.members.findOne({ _id: new ObjectId(s.memberId) })
    },

    async end(req, reply) {
      const token = req.cookies?.[c.name]
      if (token && token.length <= 100) await db.sessions.deleteOne({ hash: hashToken(token) })
      reply.clearCookie(c.name, cookieOpts(0))
    },
  }
}
