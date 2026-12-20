import { useRef, useState } from 'react'
import { m } from 'motion/react'
import { useLocation, useNavigate } from 'react-router'
import { ArrowLeft, ArrowRight, Check, Eye, EyeSlash, GoogleLogo } from '@phosphor-icons/react'
import { useArea, useContent, useLocalize } from '../lib/i18n'
import { TLink } from '../lib/transition'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { useReducedMotion } from '../lib/media'
import { EMAIL_RE } from '../lib/checkout'
import { API, MEMBERS_DEMO, api, refreshMember, setDemoMember, useMember } from '../lib/member'
import { newsletterRateLimiter, sanitizeObject, validateHoneypot, validateSubmissionTiming } from '../lib/security'
import Button from '../components/Button'
import Img from '../components/Img'

/*
  /account: log in and sign up, like the old okyfit.com. Google, or email and
  password; "Forgot password?" sends a link to set a new one.

  With VITE_MEMBERS_API set, talks to the Fastify server (server/src/routes/
  auth.js and google.js). Sign up and forgotten passwords end in "check your
  inbox": the address is confirmed by its link before any password counts.
  Without the API (demo), log in opens the demo members area and the other
  views only show what would happen.
*/
// The same motion as the menu (MobileMenu.jsx): a curtain drawn down, then lines rising one by one.
const ease = [0.16, 1, 0.3, 1]
const curtain = [0.76, 0, 0.24, 1]
const PASSWORD_MIN = 8

/** One line that rises out of its own clipped box, like the menu links. Still when motion is reduced. */
function Rise({ i = 0, delay = 0.35, still, className = '', children }) {
  if (still) return <span className={`block ${className}`}>{children}</span>
  return (
    <span className={`block overflow-hidden pb-[0.08em] ${className}`}>
      <m.span
        className="block"
        initial={{ y: '110%', rotate: 2 }}
        animate={{ y: 0, rotate: 0 }}
        transition={{ duration: 1.1, ease, delay: delay + i * 0.07 }}
        style={{ transformOrigin: '0% 100%' }}
      >
        {children}
      </m.span>
    </span>
  )
}

/** Fades up after the lines, like the menu's footer row. */
function FadeUp({ delay = 0.75, still, className, children }) {
  if (still) return <div className={className}>{children}</div>
  return (
    <m.div className={className} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay }}>
      {children}
    </m.div>
  )
}

// Server answers to the words under the form.
const ERRORS = { 400: 'error', 401: 'wrong', 429: 'locked' }

export default function Account() {
  const a = useArea('account')
  const { lang, media, t } = useContent()
  const navigate = useNavigate()
  const localize = useLocalize()
  const { search } = useLocation()
  const params = new URLSearchParams(search)
  const back = () => (window.history.length > 1 ? navigate(-1) : navigate(localize('/')))
  const [mode, setMode] = useState(params.has('signup') ? 'signup' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [hp, setHp] = useState('')
  // idle | sending | sent | error | password | wrong | locked | failed | google
  const [state, setState] = useState(params.get('error') === 'google' ? 'google' : 'idle')
  const mounted = useRef(Date.now())
  const { status } = useMember()
  const still = useReducedMotion()
  const title = mode === 'signup' ? a.signupTitle : mode === 'forgot' ? a.forgotTitle : a.title
  useDocumentTitle(title)

  const switchTo = (next) => {
    setMode(next)
    setState('idle')
    setPassword('')
    setShowPw(false)
  }
  const enterDemo = () => {
    setDemoMember('elevate', email.trim())
    navigate(localize('/members'))
  }

  const submit = async (e) => {
    e.preventDefault()
    const addr = email.trim()
    if (!EMAIL_RE.test(addr)) return setState('error')
    if (mode === 'signup' && password.length < PASSWORD_MIN) return setState('password')
    if (mode === 'login' && !password) return setState('wrong')
    if (!validateHoneypot(hp) || !validateSubmissionTiming(mounted.current) || !newsletterRateLimiter.isAllowed()) return
    setState('sending')

    if (MEMBERS_DEMO) {
      await new Promise((r) => setTimeout(r, 600))
      return mode === 'login' ? enterDemo() : setState('sent')
    }
    // Passwords go as typed (the server only stores a hash); the rest is cleaned like every form.
    const fields = sanitizeObject({ email: addr, lang, website: hp })
    const body = mode === 'login' ? { email: fields.email, password, lang } : mode === 'signup' ? { ...fields, password } : fields
    const path = mode === 'login' ? '/auth/login' : mode === 'signup' ? '/auth/signup' : '/auth/forgot'
    const res = await api(path, { method: 'POST', body })
    if (res.status === 200) {
      if (mode !== 'login') return setState('sent')
      await refreshMember()
      return navigate(localize('/members'))
    }
    setState(res.data?.error === 'password' ? 'password' : ERRORS[res.status] || 'failed')
  }

  const message =
    { error: a.error, password: a.errorPassword, wrong: a.wrong, locked: a.locked, failed: a.failed, google: a.googleFailed }[state] || null

  return (
    <section className="relative grid min-h-svh lg:h-svh lg:min-h-[540px] lg:grid-cols-2" aria-labelledby="account-title">
      <button
        type="button"
        onClick={back}
        className="t-label absolute left-4 top-4 z-10 inline-flex h-11 items-center gap-2.5 rounded-[2px] px-3 text-[#0a0a0b] transition-colors hover:bg-[#0a0a0b]/5 md:left-8 md:top-6 lg:text-white lg:hover:bg-white/10"
      >
        <ArrowLeft size={14} aria-hidden="true" /> {t.common.back}
      </button>
      <m.div
        className="on-dark relative hidden overflow-hidden bg-[#0a0a0b] lg:block"
        initial={still ? false : { clipPath: 'inset(0% 0% 100% 0%)' }}
        animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        transition={{ duration: 0.9, ease: curtain }}
      >
        <m.div
          className="absolute inset-0"
          initial={still ? false : { opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease, delay: 0.2 }}
        >
          <Img image={media.classStretch} alt="" eager sizes="50vw" className="absolute inset-0 h-full w-full object-cover object-[40%_50%] opacity-80" />
        </m.div>
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(10_10_11/0.9),transparent_60%)]" />
        <ul className="absolute bottom-12 left-12 right-12 grid gap-3 text-white">
          {a.perks.map((p, i) => (
            <li key={p} className="flex items-baseline gap-4 border-t border-white/15 pt-3">
              <Rise i={i} delay={0.55} still={still} className="t-label tabular text-[#baff00]">
                {String(i + 1).padStart(2, '0')}
              </Rise>
              <Rise i={i} delay={0.55} still={still} className="font-serif text-[1.4rem]">
                {p}
              </Rise>
            </li>
          ))}
        </ul>
      </m.div>

      <div className="flex items-center pb-3 pt-[3.75rem] lg:py-[3svh]">
        <div className="shell max-w-[560px] lg:ml-[8vw] lg:mr-auto">
          {!MEMBERS_DEMO && status === 'in' && state === 'idle' ? (
            <div>
              <h1 id="account-title" className="t-display text-[clamp(3rem,6vw,5rem)]">
                {a.signedIn}
              </h1>
              <Button to="/members" size="lg" className="mt-8">
                {a.open} <ArrowRight size={14} aria-hidden="true" />
              </Button>
            </div>
          ) : state === 'sent' ? (
            <div>
              <p className="t-label inline-flex items-center gap-2">
                <Check size={14} weight="bold" className="text-gold" aria-hidden="true" /> {title}
              </p>
              <h1 id="account-title" className="t-display mt-5 text-[clamp(3rem,6vw,5rem)]">
                {a.sent}
              </h1>
              <p className="t-lead mt-5 text-stone">{mode === 'signup' ? a.sentSignup(email.trim()) : a.sentReset(email.trim())}</p>
              {MEMBERS_DEMO && <p className="mt-6 rounded-[2px] bg-sand p-3 text-sm text-stone">{a.demo}</p>}
              {MEMBERS_DEMO && (
                <Button size="lg" className="mt-6" onClick={enterDemo}>
                  {a.demoEnter} <ArrowRight size={14} aria-hidden="true" />
                </Button>
              )}
              <button type="button" onClick={() => switchTo('login')} className="mt-8 block text-sm text-ivory underline underline-offset-4">
                {a.backToLogin}
              </button>
            </div>
          ) : (
            // Keyed by the view, so the heading rises again when switching between log in and sign up.
            <div key={mode}>
              <h1 id="account-title" className="t-display text-[clamp(2.8rem,min(7vw,11svh),6rem)]">
                <Rise delay={mode === 'login' && state !== 'google' ? 0.3 : 0} still={still}>
                  {title}
                </Rise>
              </h1>
              <FadeUp delay={0.45} still={still}>
                <p className="t-lead mt-[1.5svh] text-stone">{mode === 'signup' ? a.signupLead : mode === 'forgot' ? a.forgotLead : a.lead}</p>
              </FadeUp>

              {mode !== 'forgot' && (
                <FadeUp delay={0.55} still={still} className="mt-[3.5svh]">
                  {MEMBERS_DEMO ? (
                    <Button variant="ghost-ink" size="xl" full onClick={enterDemo}>
                      <GoogleLogo size={18} weight="bold" aria-hidden="true" /> {a.google}
                    </Button>
                  ) : (
                    <Button variant="ghost-ink" size="xl" full href={`${API}/auth/google?lang=${lang}`}>
                      <GoogleLogo size={18} weight="bold" aria-hidden="true" /> {a.google}
                    </Button>
                  )}
                  <p className="t-label mt-[2.5svh] flex items-center gap-4 text-[#0a0a0b]/45" aria-hidden="true">
                    <span className="h-px flex-1 bg-[#0a0a0b]/12" />
                    {a.or}
                    <span className="h-px flex-1 bg-[#0a0a0b]/12" />
                  </p>
                </FadeUp>
              )}

              <form onSubmit={submit} noValidate className={mode === 'forgot' ? 'mt-[4svh]' : 'mt-[2svh]'}>
                <FadeUp delay={0.65} still={still}>
                  <div className="relative">
                    <input
                      id="f-login"
                      type="email"
                      autoComplete={mode === 'signup' ? 'email' : 'username'}
                      className="field"
                      placeholder=" "
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (state !== 'sending') setState('idle')
                      }}
                      aria-invalid={state === 'error' ? 'true' : undefined}
                      aria-describedby="login-msg"
                    />
                    <label htmlFor="f-login" className="field-label">
                      {a.email}
                    </label>
                  </div>

                  {mode !== 'forgot' && (
                    <div className="relative mt-[1.8svh]">
                      <input
                        id="f-password"
                        type={showPw ? 'text' : 'password'}
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        className="field pr-12"
                        placeholder=" "
                        maxLength={128}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          if (state !== 'sending') setState('idle')
                        }}
                        aria-invalid={state === 'password' || state === 'wrong' ? 'true' : undefined}
                        aria-describedby="login-msg"
                      />
                      <label htmlFor="f-password" className="field-label">
                        {mode === 'signup' ? a.newPassword : a.password}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        aria-label={showPw ? a.hide : a.show}
                        aria-pressed={showPw}
                        className="absolute bottom-1 right-0 grid h-10 w-10 place-items-center rounded-[2px] text-[#0a0a0b]/60 hover:bg-[#0a0a0b]/5 hover:text-[#0a0a0b]"
                      >
                        {showPw ? <EyeSlash size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                      </button>
                    </div>
                  )}

                  {/* The message and "Forgot password?" share one line, so the page fits one screen. */}
                  <div className="mt-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                    <p id="login-msg" role={message ? 'alert' : undefined} className={`min-h-5 min-w-0 flex-1 text-sm ${message ? 'text-[#c0392b]' : 'text-stone'}`}>
                      {message || (mode === 'signup' ? a.passwordHint : '')}
                    </p>
                    {mode === 'login' && (
                      <button type="button" onClick={() => switchTo('forgot')} className="text-sm text-ivory underline underline-offset-4">
                        {a.forgot}
                      </button>
                    )}
                  </div>
                </FadeUp>
                <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hidden" aria-hidden="true" />
                <FadeUp delay={0.8} still={still}>
                  <Button type="submit" size="xl" full className="mt-[2.5svh]" disabled={state === 'sending'}>
                    {mode === 'signup' ? a.signupCta : mode === 'forgot' ? a.forgotCta : a.cta} <ArrowRight size={14} aria-hidden="true" />
                  </Button>
                </FadeUp>
              </form>

              <FadeUp delay={0.95} still={still}>
                <div className="mt-[3svh] flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-ivory/10 pt-[2.5svh] text-sm">
                <p className="text-stone">
                  {mode === 'login' ? (
                    <>
                      {a.newHere}{' '}
                      <button type="button" onClick={() => switchTo('signup')} className="text-ivory underline underline-offset-4">
                        {a.signUp}
                      </button>
                    </>
                  ) : mode === 'signup' ? (
                    <>
                      {a.haveAccount}{' '}
                      <button type="button" onClick={() => switchTo('login')} className="text-ivory underline underline-offset-4">
                        {a.logIn}
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={() => switchTo('login')} className="text-ivory underline underline-offset-4">
                      {a.backToLogin}
                    </button>
                  )}
                </p>
                <p>
                  <TLink to="/live" className="inline-flex items-center gap-2 text-ivory underline underline-offset-4">
                    {a.live} <ArrowRight size={13} aria-hidden="true" />
                  </TLink>
                </p>
                </div>
              </FadeUp>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
