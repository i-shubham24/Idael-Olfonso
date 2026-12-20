import nodemailer from 'nodemailer'
import { emails } from '../../../src/content/copy/emails.js'
import { safeLang } from '../../../src/lib/langs.js'

/*
  Sending email with Nodemailer over SMTP (SMTP_URL). Without SMTP_URL the
  message is written to the log instead, for local work only: production
  refuses to start without it (config.js).

  For reminders to reach the inbox, okyfit.com needs SPF, DKIM and DMARC
  records for the SMTP provider.
*/
export function createMailer(config, log) {
  const transport = config.mail.smtpUrl ? nodemailer.createTransport(config.mail.smtpUrl) : nodemailer.createTransport({ jsonTransport: true })
  const outbox = [] // the last messages, for tests and local work

  async function send(message) {
    const info = await transport.sendMail({ from: config.mail.from, ...message })
    if (!config.mail.smtpUrl) {
      outbox.push(message)
      if (outbox.length > 20) outbox.shift()
      log.info({ to: message.to, subject: message.subject, text: message.text }, 'mail (not sent: no SMTP_URL)')
    }
    return info
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

  return {
    outbox,
    /** The sign-in link email. */
    async loginLink({ to, link, lang, minutes }) {
      const m = emails[safeLang(lang)].login
      const text = [m.hello, '', m.text(minutes), '', link, '', m.ignore, '', m.sign].join('\n')
      const html = `<!doctype html><html lang="${safeLang(lang)}"><body style="margin:0;padding:32px 20px;background:#ffffff;color:#0a0a0b;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5">
<div style="max-width:480px;margin:0 auto">
<p style="font-weight:bold;letter-spacing:0.2em;font-size:13px;margin:0 0 28px">OKYFIT</p>
<p style="margin:0 0 12px">${esc(m.hello)}</p>
<p style="margin:0 0 24px">${esc(m.text(minutes))}</p>
<p style="margin:0 0 28px"><a href="${esc(link)}" style="display:inline-block;background:#baff00;color:#0a0a0b;text-decoration:none;font-weight:bold;letter-spacing:0.12em;text-transform:uppercase;font-size:13px;padding:16px 24px;border-radius:2px">${esc(m.button)}</a></p>
<p style="margin:0 0 24px;color:#555;font-size:14px">${esc(m.ignore)}</p>
<p style="margin:0;color:#555;font-size:14px">${esc(m.sign)}</p>
</div></body></html>`
      return send({ to, subject: m.subject, text, html })
    },
  }
}
