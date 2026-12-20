import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowLeft, ArrowRight, Check } from '@phosphor-icons/react'
import { useArea, useContent, useLocalize } from '../lib/i18n'
import { TLink } from '../lib/transition'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { EMAIL_RE } from '../lib/checkout'
import { MEMBERS_DEMO, setDemoMember } from '../lib/member'
import { newsletterRateLimiter, sanitizeObject, validateHoneypot, validateSubmissionTiming } from '../lib/security'
import Button from '../components/Button'
import Img from '../components/Img'

/*
  /account: member login by email link, no password.
  PLACEHOLDER until the members platform is chosen: POSTs { email, lang }
  to VITE_LOGIN_API when it is set (for example a magic link endpoint),
  otherwise only shows the "check your inbox" state.
*/
export default function Account() {
  const a = useArea('account')
  const { lang, media, t } = useContent()
  const navigate = useNavigate()
  const localize = useLocalize()
  const back = () => (window.history.length > 1 ? navigate(-1) : navigate(localize('/')))
  useDocumentTitle(a.title)
  const [email, setEmail] = useState('')
  const [hp, setHp] = useState('')
  const [state, setState] = useState('idle')
  const mounted = useRef(Date.now())

  const submit = async (e) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) return setState('error')
    if (!validateHoneypot(hp) || !validateSubmissionTiming(mounted.current) || !newsletterRateLimiter.isAllowed()) return
    setState('sending')
    const api = import.meta.env.VITE_LOGIN_API
    try {
      if (api) {
        await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sanitizeObject({ email: email.trim(), lang })) })
      } else {
        await new Promise((r) => setTimeout(r, 700))
      }
      setState('sent')
    } catch {
      setState('error')
    }
  }

  return (
    <section className="relative grid min-h-svh lg:grid-cols-2" aria-labelledby="account-title">
      <button
        type="button"
        onClick={back}
        className="t-label absolute left-4 top-4 z-10 inline-flex h-11 items-center gap-2.5 rounded-[2px] px-3 text-[#0a0a0b] transition-colors hover:bg-[#0a0a0b]/5 md:left-8 md:top-6 lg:text-white lg:hover:bg-white/10"
      >
        <ArrowLeft size={14} aria-hidden="true" /> {t.common.back}
      </button>
      <div className="on-dark relative hidden overflow-hidden bg-[#0a0a0b] lg:block">
        <Img image={media.classStretch} alt="" eager sizes="50vw" className="absolute inset-0 h-full w-full object-cover object-[40%_50%] opacity-80" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(10_10_11/0.9),transparent_60%)]" />
        <ul className="absolute bottom-12 left-12 right-12 grid gap-3 text-white">
          {a.perks.map((p, i) => (
            <li key={p} className="flex items-baseline gap-4 border-t border-white/15 pt-3">
              <span className="t-label tabular text-[#baff00]">{String(i + 1).padStart(2, '0')}</span>
              <span className="font-serif text-[1.4rem]">{p}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center pb-16 pt-24 lg:py-16">
        <div className="shell max-w-[560px] lg:ml-[8vw] lg:mr-auto">
          {state === 'sent' ? (
            <div>
              <p className="t-label inline-flex items-center gap-2">
                <Check size={14} weight="bold" className="text-gold" aria-hidden="true" /> {a.title}
              </p>
              <h1 id="account-title" className="t-display mt-5 text-[clamp(3rem,6vw,5rem)]">
                {a.sent}
              </h1>
              <p className="t-lead mt-5 text-stone">{a.sentText(email.trim())}</p>
              {!import.meta.env.VITE_LOGIN_API && <p className="mt-6 rounded-[2px] bg-sand p-3 text-sm text-stone">{a.demo}</p>}
              {MEMBERS_DEMO && (
                <Button
                  size="lg"
                  className="mt-6"
                  onClick={() => {
                    setDemoMember('elevate', email.trim())
                    navigate(localize('/members'))
                  }}
                >
                  {a.demoEnter} <ArrowRight size={14} aria-hidden="true" />
                </Button>
              )}
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <h1 id="account-title" className="t-display text-[clamp(3.4rem,7vw,6rem)]">
                {a.title}
              </h1>
              <p className="t-lead mt-4 text-stone">{a.lead}</p>
              <div className="mt-10">
                <div className="relative">
                  <input
                    id="f-login"
                    type="email"
                    autoComplete="email"
                    className="field"
                    placeholder=" "
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (state === 'error') setState('idle')
                    }}
                    aria-invalid={state === 'error' ? 'true' : undefined}
                    aria-describedby="login-hint"
                  />
                  <label htmlFor="f-login" className="field-label">
                    {a.email}
                  </label>
                </div>
                <p id="login-hint" className={`mt-2 text-sm ${state === 'error' ? 'text-[#c0392b]' : 'text-stone'}`}>
                  {state === 'error' ? a.error : a.hint}
                </p>
              </div>
              <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hidden" aria-hidden="true" />
              <Button type="submit" size="xl" full className="mt-6" disabled={state === 'sending'}>
                {a.cta} <ArrowRight size={14} aria-hidden="true" />
              </Button>
              <p className="mt-10 border-t border-ivory/10 pt-6 text-sm text-stone">
                {a.noAccount}{' '}
                <TLink to="/training#plans" className="text-ivory underline underline-offset-4">
                  {a.join}
                </TLink>
              </p>
              <p className="mt-3 text-sm">
                <TLink to="/live" className="inline-flex items-center gap-2 text-ivory underline underline-offset-4">
                  {a.live} <ArrowRight size={13} aria-hidden="true" />
                </TLink>
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
