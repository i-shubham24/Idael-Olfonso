/*
  Every setting the server reads, in one place. Values come from the
  environment (the host's settings, or server/.env when running locally).
  Secrets never go into the code or the website bundle.

  In production a missing required setting stops the server at start,
  so a half configured deploy never serves members.
*/

const list = (v) =>
  String(v || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production'
  const siteUrl = (env.SITE_URL || 'http://localhost:5174').replace(/\/$/, '')
  const apiUrl = (env.API_URL || `http://localhost:${env.PORT || 8787}`).replace(/\/$/, '')

  const config = {
    production,
    port: Number(env.PORT || 8787),
    host: env.HOST || '0.0.0.0',
    // Behind a proxy (Railway, Render, Fly): trust its X-Forwarded-For for rate limits.
    trustProxy: env.TRUST_PROXY ? env.TRUST_PROXY === 'true' || Number(env.TRUST_PROXY) || env.TRUST_PROXY : production,

    siteUrl,
    apiUrl,
    // Browsers allowed to call the API with the session cookie.
    origins: list(env.SITE_ORIGINS).length ? list(env.SITE_ORIGINS) : [siteUrl],

    mongoUri: env.MONGODB_URI || 'mongodb://127.0.0.1:27017',
    mongoDb: env.MONGODB_DB || 'okyfit',

    cookie: {
      name: 'okyfit_session',
      // ".okyfit.com" shares the login between www.okyfit.com and api.okyfit.com.
      domain: env.COOKIE_DOMAIN || undefined,
      secure: production || env.COOKIE_SECURE === 'true',
      days: Number(env.SESSION_DAYS || 30),
    },
    loginLinkMinutes: Number(env.LOGIN_LINK_MINUTES || 15),

    mail: {
      // A Nodemailer SMTP URL, e.g. smtps://user:pass@smtp.example.com:465.
      // Empty: emails are printed to the log instead of sent (local work only).
      smtpUrl: env.SMTP_URL || '',
      from: env.MAIL_FROM || 'OKYFIT <hello@okyfit.com>',
    },

    stripe: {
      secretKey: env.STRIPE_SECRET_KEY || '',
      webhookSecret: env.STRIPE_WEBHOOK_SECRET || '',
      prices: {
        ignite: env.STRIPE_PRICE_IGNITE || '',
        elevate: env.STRIPE_PRICE_ELEVATE || '',
        peak: env.STRIPE_PRICE_PEAK || '',
      },
    },

    bunny: {
      libraryId: env.BUNNY_LIBRARY_ID || '',
      // Bunny Stream > Library > Security > Embed view token authentication key.
      tokenKey: env.BUNNY_TOKEN_KEY || '',
      linkMinutes: Number(env.BUNNY_LINK_MINUTES || 240),
    },

    // Who gets the team emails (new orders, plans, sign ups), and in which language.
    team: {
      emails: list(env.TEAM_EMAIL),
      lang: ['de', 'en', 'es'].includes(env.TEAM_LANG) ? env.TEAM_LANG : 'de',
    },
    // Members with these emails see the admin page ({API_URL}/admin): orders, tracking, sign ups.
    adminEmails: list(env.ADMIN_EMAILS).map((e) => e.toLowerCase()),
    // Reminder emails for live sessions and events, checked every few minutes.
    reminders: env.REMINDERS ? env.REMINDERS !== 'off' : production,

    // Sign in with Google (Google Cloud > APIs & Services > Credentials > OAuth client, type Web).
    // Redirect URI to register there: {API_URL}/auth/google/callback
    google: {
      clientId: env.GOOGLE_CLIENT_ID || '',
      clientSecret: env.GOOGLE_CLIENT_SECRET || '',
    },

    // Idael's Webex Personal Room. Only members whose plan includes the open session get it.
    webexRoom: env.WEBEX_ROOM_URL || '',
  }

  if (production) {
    const missing = [
      ['SITE_URL', env.SITE_URL],
      ['API_URL', env.API_URL],
      ['MONGODB_URI', env.MONGODB_URI],
      ['SMTP_URL', env.SMTP_URL],
      ['MAIL_FROM', env.MAIL_FROM],
      ['STRIPE_SECRET_KEY', env.STRIPE_SECRET_KEY],
      ['STRIPE_WEBHOOK_SECRET', env.STRIPE_WEBHOOK_SECRET],
    ]
      .filter(([, v]) => !v)
      .map(([k]) => k)
    if (missing.length) throw new Error(`Missing settings: ${missing.join(', ')}`)
  }
  return config
}
