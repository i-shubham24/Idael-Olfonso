/*
  The server's own small pages (order and invoice, newsletter confirm, admin):
  plain HTML in the site's look, no script, strict CSP.
*/
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#fff;color:#0a0a0b;font:16px/1.5 Arial,Helvetica,sans-serif;padding:32px 20px}
main{max-width:760px;margin:0 auto}
.k{font-weight:bold;letter-spacing:.2em;font-size:13px;margin:0 0 32px}
h1{font:400 clamp(2rem,7vw,3rem)/1.05 Georgia,serif;margin:0 0 12px}
h2{font:400 1.6rem/1.1 Georgia,serif;margin:40px 0 12px}
.muted{color:#666}
.tag{display:inline-block;background:#baff00;padding:4px 10px;border-radius:2px;font-size:13px;font-weight:bold;letter-spacing:.08em;text-transform:uppercase}
table{width:100%;border-collapse:collapse;margin:12px 0;font-size:15px}
th,td{text-align:left;padding:9px 8px 9px 0;border-top:1px solid #e6e6e6;vertical-align:top}
th{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#666;font-weight:normal}
td.r,th.r{text-align:right;white-space:nowrap;padding-right:0}
tr.total td{font-weight:bold;border-top:2px solid #0a0a0b}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px 32px;margin:24px 0}
.cols p{margin:0}
a.btn,button{display:inline-block;margin:8px 8px 0 0;background:#baff00;color:#0a0a0b;border:0;border-radius:2px;padding:14px 20px;font:bold 12px Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;cursor:pointer}
button.quiet{background:#f1f1f1}
input,select{font:15px Arial,sans-serif;padding:9px 10px;border:1px solid #ccc;border-radius:2px;max-width:100%}
form.inline{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0}
form.inline button{margin:0}
.note{background:#f4f9e6;border-left:3px solid #baff00;padding:10px 14px;margin:16px 0}
.wrap{overflow-x:auto}
@media print{.noprint{display:none!important}body{padding:0}a{color:#0a0a0b;text-decoration:none}}
`

export function htmlPage(reply, { lang, title, body, formOrigin = "'self'", robots = 'noindex' }) {
  reply
    .header('Content-Type', 'text/html; charset=utf-8')
    .header('Cache-Control', 'no-store')
    .header('Referrer-Policy', 'no-referrer')
    .header('Content-Security-Policy', `default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; form-action ${formOrigin}; frame-ancestors 'none'; base-uri 'none'`)
  return reply.send(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="${robots}">
<title>${esc(title)} | OKYFIT</title><style>${CSS}</style></head><body><main><p class="k">OKYFIT</p>${body}</main></body></html>`)
}
