import { useState } from 'react'
import { useParams } from 'react-router'
import { Check, Lock } from '@phosphor-icons/react'
import { planById, plans, programs, trialDays } from '../../content/catalog/training'
import { useArea, useContent, useL } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { checkoutRateLimiter, sanitizeObject, validateHoneypot } from '../../lib/security'
import { EMAIL_RE, LIVE, createSubscription } from '../../lib/checkout'
import { TLink } from '../../lib/transition'
import { Mark } from '../../components/Logo'
import Button from '../../components/Button'
import { PayMarks, Price } from '../../components/shop/parts'
import NotFound from '../NotFound'

/*
  /checkout/plan/:id. Starting a monthly plan with the free week.
  Live: the server opens a Stripe Checkout page in subscription mode with
  the trial (api/subscribe.js) and Stripe handles the card or TWINT mandate.
  Demo: shows the started state.
  The plan is shown as a membership card next to a one field form.
*/
export default function PlanCheckout() {
  const { id } = useParams()
  const plan = planById(id)
  if (!plan) return <NotFound />
  return <PlanView key={plan.id} plan={plan} />
}

function PlanView({ plan }) {
  const c = useArea('checkout')
  const p = c.plan
  const { lang, t } = useContent()
  const L = useL()
  useDocumentTitle(`${plan.name} · ${p.title}`)
  const [email, setEmail] = useState('')
  const [terms, setTerms] = useState(false)
  const [hp, setHp] = useState('')
  const [errors, setErrors] = useState({})
  const [state, setState] = useState('idle')

  const startDate = new Date(Date.now() + trialDays * 864e5)
  const fmt = new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(startDate)
  const included = programs.filter((pr) => plan.programs.includes(pr.slug))

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!EMAIL_RE.test(email.trim())) er.email = c.errors.email
    if (!terms) er.terms = c.errors.terms
    setErrors(er)
    if (Object.keys(er).length || !validateHoneypot(hp)) return
    if (!checkoutRateLimiter.isAllowed()) return setErrors({ form: c.errors.busy })
    setState('sending')
    try {
      if (LIVE) {
        const { url } = await createSubscription(sanitizeObject({ plan: plan.id, email: email.trim(), lang }))
        window.location.assign(url)
        return
      }
      await new Promise((r) => setTimeout(r, 1100))
      setState('done')
    } catch {
      setErrors({ form: c.errors.failed })
      setState('idle')
    }
  }

  return (
    <section className="min-h-svh bg-sand pb-16 pt-24 md:pt-28" aria-labelledby="plan-title">
      <div className="shell grid gap-12 lg:grid-cols-12 lg:gap-16">
        {/* The plan as a membership card. */}
        <div className="lg:col-span-6">
          <div className="on-dark relative aspect-[1.586] w-full max-w-[560px] overflow-hidden rounded-[2px] bg-[#0a0a0b] p-6 text-white shadow-[0_40px_80px_-40px_rgb(0_0_0/0.6)] md:p-8">
            <div className="absolute -right-10 -top-10 h-52 w-52 bg-[#baff00] opacity-90 [clip-path:polygon(100%_0,0_0,100%_100%)]" aria-hidden="true" />
            <div className="relative flex h-full flex-col justify-between">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <Mark className="h-8 w-auto" />
                  <span className="font-sans text-[0.85rem] font-semibold uppercase tracking-[0.14em] [font-stretch:125%]">Okyfit</span>
                </div>
                <span className="t-label text-[#0a0a0b]">{t.common.perMonth}</span>
              </div>
              <div>
                <p className="t-label text-white/55">Member · {plan.id}</p>
                <p id="plan-title" className="t-display mt-2 text-[clamp(3.2rem,7vw,5.2rem)] leading-none">
                  {plan.name}
                </p>
                <div className="mt-4 flex items-end justify-between gap-4">
                  <p className="max-w-[30ch] text-sm text-white/70">{L(plan.tagline)}</p>
                  <Price value={plan.price} className="font-serif text-[2rem] leading-none text-white" />
                </div>
              </div>
            </div>
          </div>

          <ul className="mt-10 grid max-w-[560px] gap-2.5">
            {included.map((pr) => (
              <li key={pr.slug} className="flex items-center justify-between gap-4 border-b border-ivory/10 pb-2.5">
                <span className="flex items-center gap-3">
                  <Check size={14} weight="bold" className="text-gold" aria-hidden="true" /> {pr.name}
                </span>
                <span className="tabular text-sm text-stone">
                  {pr.minutes} {t.common.min}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm">
            {plans.filter((x) => x.id !== plan.id).map((x, i) => (
              <span key={x.id}>
                {i > 0 && ' · '}
                <TLink to={`/checkout/plan/${x.id}`} className="text-stone underline-offset-4 hover:text-ivory hover:underline">
                  {x.name} <Price value={x.price} />
                </TLink>
              </span>
            ))}
          </p>
        </div>

        <div className="lg:col-span-5 lg:col-start-8">
          <div className="rounded-[2px] bg-white p-6 text-[#0a0a0b] md:p-9">
            {state === 'done' ? (
              <div>
                <p className="t-label inline-flex items-center gap-2">
                  <span className="h-2 w-2 bg-[#baff00]" aria-hidden="true" /> {plan.name}
                </p>
                <h1 className="t-display mt-5 text-[clamp(2.4rem,4vw,3.6rem)]">{p.started}</h1>
                <p className="mt-4 text-[#0a0a0b]/70">{p.startedText}</p>
                <p className="mt-6 rounded-[2px] bg-sand p-3 text-[0.8rem] text-[#0a0a0b]/60">{p.demo}</p>
                <Button to="/team" size="lg" className="mt-8">
                  {t.nav.team}
                </Button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <h1 className="t-display text-[clamp(2.4rem,4vw,3.6rem)]">{p.title}</h1>
                <p className="mt-2 text-[#0a0a0b]/65">{p.trial(trialDays)}</p>

                <dl className="mt-7 grid gap-2 text-sm">
                  <div className="flex justify-between">
                    <dt>{p.today}</dt>
                    <dd>
                      <Price value={0} className="font-serif text-2xl" />
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#0a0a0b]/60">
                    <dt>{p.then(fmt)}</dt>
                    <dd>
                      <Price value={plan.price} /> / {t.common.perMonth}
                    </dd>
                  </div>
                </dl>

                <div className="mt-7">
                  <div className="relative">
                    <input
                      id="f-email"
                      type="email"
                      autoComplete="email"
                      className="field"
                      placeholder=" "
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-invalid={errors.email ? 'true' : undefined}
                      aria-describedby={errors.email ? 'e-email' : undefined}
                    />
                    <label htmlFor="f-email" className="field-label">
                      {c.contact.email}
                    </label>
                  </div>
                  {errors.email && (
                    <p id="e-email" className="mt-1.5 text-[0.8rem] text-[#c0392b]">
                      {errors.email}
                    </p>
                  )}
                </div>
                <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hidden" aria-hidden="true" />

                <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm">
                  <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="peer sr-only" />
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-[2px] border border-[#0a0a0b]/30 peer-checked:border-[#0a0a0b] peer-checked:bg-[#0a0a0b] peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2" aria-hidden="true">
                    {terms && <Check size={12} weight="bold" className="text-white" />}
                  </span>
                  <span className="text-[#0a0a0b]/80">
                    {c.payment.terms('', '')[0]}
                    <TLink to="/terms" target="_blank" className="underline underline-offset-2">
                      {c.payment.termsLink}
                    </TLink>
                    {c.payment.terms('', '')[2]}
                    <TLink to="/privacy" target="_blank" className="underline underline-offset-2">
                      {c.payment.privacyLink}
                    </TLink>
                    {c.payment.terms('', '')[4]}
                  </span>
                </label>
                {errors.terms && <p className="mt-1.5 pl-8 text-[0.8rem] text-[#c0392b]">{errors.terms}</p>}

                <Button type="submit" size="xl" full className="mt-7" disabled={state === 'sending'}>
                  <Lock size={14} weight="bold" aria-hidden="true" /> {state === 'sending' ? c.payment.paying : p.cta}
                </Button>
                {errors.form && (
                  <p className="mt-3 text-sm text-[#c0392b]" role="alert">
                    {errors.form}
                  </p>
                )}
                {!LIVE && <p className="mt-4 text-[0.78rem] text-[#0a0a0b]/50">{p.demo}</p>}
                <PayMarks className="mt-6" />
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
