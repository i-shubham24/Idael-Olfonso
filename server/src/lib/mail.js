import nodemailer from 'nodemailer'
import { emails } from '../../../src/content/copy/emails.js'
import { safeLang } from '../../../src/lib/langs.js'

/*
  Sending email with Nodemailer over SMTP (SMTP_URL). Without SMTP_URL the
  message is written to the log instead, for local work only: production
  refuses to start without it (config.js).

  Every email has the same plain layout in the site's look: greeting,
  paragraphs, optional rows (order lines, totals), one volt button, sign-off.
  The words come from src/content/copy (emails.js, notices.js).

  For mail to reach the inbox, okyfit.com needs SPF, DKIM and DMARC records
  for the SMTP provider.
*/
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/**
 * { subject, text, html } for one email.
 * parts: { lang, hello, paragraphs: [], rows: [[label, value, bold?]], button: { label, url }, after: [], sign, footer: { label, url } }
 */
export function compose({ lang, subject, hello, paragraphs = [], rows = [], button, after = [], sign, footer }) {
  const textRows = rows.map(([l, v]) => (v === undefined ? l : `${l}: ${v}`))
  const text = [hello, '', ...paragraphs.flatMap((p) => [p, '']), ...(rows.length ? [...textRows, ''] : []), ...(button ? [`${button.label}: ${button.url}`, ''] : []), ...after.flatMap((p) => [p, '']), sign, ...(footer ? ['', `${footer.label}: ${footer.url}`] : [])]
    .join('\n')
    .trim()
  const p = (s, style = '') => `<p style="margin:0 0 16px;${style}">${esc(s)}</p>`
  const table = rows.length
    ? `<table role="presentation" style="width:100%;border-collapse:collapse;margin:8px 0 24px;font-size:15px">${rows
        .map(
          ([l, v, bold]) =>
            `<tr><td style="padding:8px 0;border-top:1px solid #e6e6e6;${bold ? 'font-weight:bold' : ''}">${esc(l)}</td><td style="padding:8px 0 8px 16px;border-top:1px solid #e6e6e6;text-align:right;white-space:nowrap;${bold ? 'font-weight:bold' : ''}">${esc(v ?? '')}</td></tr>`,
        )
        .join('')}</table>`
    : ''
  const html = `<!doctype html><html lang="${safeLang(lang)}"><body style="margin:0;padding:32px 20px;background:#ffffff;color:#0a0a0b;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5">
<div style="max-width:520px;margin:0 auto">
<p style="font-weight:bold;letter-spacing:0.2em;font-size:13px;margin:0 0 28px">OKYFIT</p>
${p(hello, 'margin-bottom:12px')}
${paragraphs.map((s) => p(s)).join('\n')}
${table}
${button ? `<p style="margin:8px 0 28px"><a href="${esc(button.url)}" style="display:inline-block;background:#baff00;color:#0a0a0b;text-decoration:none;font-weight:bold;letter-spacing:0.12em;text-transform:uppercase;font-size:13px;padding:16px 24px;border-radius:2px">${esc(button.label)}</a></p>` : ''}
${after.map((s) => p(s, 'color:#555;font-size:14px')).join('\n')}
${p(sign, 'color:#555;font-size:14px;margin:0')}
${footer ? `<p style="margin:28px 0 0;font-size:12px;color:#888"><a href="${esc(footer.url)}" style="color:#888">${esc(footer.label)}</a></p>` : ''}
</div></body></html>`
  return { subject, text, html }
}

export function createMailer(config, log) {
  const transport = config.mail.smtpUrl ? nodemailer.createTransport(config.mail.smtpUrl) : nodemailer.createTransport({ jsonTransport: true })
  const outbox = [] // the last messages, for tests and local work

  async function send(message) {
    const info = await transport.sendMail({ from: config.mail.from, ...message })
    if (!config.mail.smtpUrl) {
      outbox.push(message)
      if (outbox.length > 50) outbox.shift()
      log.info({ to: message.to, subject: message.subject, text: message.text }, 'mail (not sent: no SMTP_URL)')
    }
    return info
  }

  return {
    outbox,
    send,

    /** Compose and send one email. `headers` for List-Unsubscribe and the like. */
    deliver({ to, replyTo, headers, ...parts }) {
      return send({ to, replyTo, headers, ...compose(parts) })
    },

    /** The team's inbox (TEAM_EMAIL), in the team's language. Silently skipped when not set. */
    async team({ replyTo, ...parts }) {
      if (!config.team.emails.length) return null
      return send({ to: config.team.emails.join(', '), replyTo, ...compose({ lang: config.team.lang, hello: 'OKYFIT', sign: '', ...parts }) })
    },

    /** The sign-in link email. */
    loginLink(args) {
      return this.authLink({ ...args, kind: 'login' })
    },

    /** An email with one button: kind login, signup (confirm the address), exists or reset. */
    authLink({ to, link, lang, minutes, kind }) {
      const m = emails[safeLang(lang)][kind]
      return send({ to, ...compose({ lang, subject: m.subject, hello: m.hello, paragraphs: [m.text(minutes)], button: { label: m.button, url: link }, after: [m.ignore], sign: m.sign }) })
    },
  }
}
