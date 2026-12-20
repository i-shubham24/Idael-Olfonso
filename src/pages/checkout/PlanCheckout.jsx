import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Broadcast, Check, Lock, Play, User } from '@phosphor-icons/react'
import { planById, plans, programs, trialDays } from '../../content/catalog/training'
import { intlLocale, useArea, useContent, useL, useLocalize } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { checkoutRateLimiter, sanitizeObject, validateHoneypot } from '../../lib/security'
import { DEMO, EMAIL_RE, LIVE, createSubscription } from '../../lib/checkout'
import { TLink } from '../../lib/transition'
import { MEMBERS_DEMO, setDemoMember, usePlan } from '../../lib/member'
import { Mark } from '../../components/Logo'
import Button from '../../components/Button'
import { PayMarks, Price } from '../../components/shop/parts'
import NotFound from '../NotFound'

/*
  /checkout/plan/:id. Starting a monthly plan with the free week.
  Live: the server opens a Stripe Checkout page in subscription mode with
  the trial (api/subscribe.js) and Stripe handles the card or TWINT mandate.
  Demo: shows the started state.
  Layout: plan tabs, the plan as a membership card and what it includes on
  the left; on the right a short timeline of what is paid when, and the one
  field form.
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
  // Already a member: this page switches plans instead of starting a free week.
  const { plan: mine } = usePlan()

  const startDate = new Date(Date.now() + trialDays * 864e5)
  const fmt = new Intl.DateTimeFormat(intlLocale(lang), { day: 'numeric', month: 'long', year: 'numeric' }).format(startDate)
  const included = programs.filter((pr) => plan.programs.includes(pr.slug))
  const today = new Intl.DateTimeFormat(intlLocale(lang), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
  const featuredLabel = useArea('training').plans.featured

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!EMAIL_RE.test(email.trim())) er.email = c.errors.email
    if (!terms) er.terms = c.errors.terms
    setErrors(er)
    if (!LIVE && !DEMO) return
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

  const closed = !LIVE && !DEMO
  const others = plans

  return (
    <section className="min-h-svh bg-sand pb-16 pt-24 md:pb-24 md:pt-28" aria-labelledby="plan-title">
      <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          {/* Plan switcher: the three plans as square tabs. */}
          <p className="t-label text-stone">{p.choose}</p>
          <nav className="mt-3 grid grid-cols-3 gap-1 rounded-[2px] bg-white p-1" aria-label={p.choose}>
            {others.map((x) => {
              const on = x.id === plan.id
              return (
                <TLink
                  key={x.id}
                  to={`/checkout/plan/${x.id}`}
                  aria-current={on ? 'page' : undefined}
                  className={`flex flex-col gap-1 rounded-[2px] px-3 py-3 transition-colors md:flex-row md:items-baseline md:justify-between md:px-4 ${
                    on ? 'bg-[#0a0a0b] text-white' : 'text-[#0a0a0b] hover:bg-sand'
                  }`}
                >
                  <span className="text-[1.05rem] font-medium">{x.name}</span>
                  <span className={`tabular text-[0.8rem] ${on ? 'text-white/60' : 'text-[#0a0a0b]/50'}`}>
                    <Price value={x.price} />
                  </span>
                </TLink>
              )
            })}
          </nav>

          <MemberCard plan={plan} from={today} p={p} perMonth={t.common.perMonth} tagline={L(plan.tagline)} featured={plan.featured ? featuredLabel : null} />

          {/* What the plan includes. */}
          <div className="mt-10 md:mt-12">
            <h2 className="t-label text-stone">{p.included}</h2>
            <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
              {included.map((pr) => (
                <li key={pr.slug} className="flex items-center justify-between gap-4 border-t border-ivory/10 py-3.5">
                  <TLink to={`/training/${pr.slug}`} className="flex items-center gap-3 hover:underline hover:underline-offset-4">
                    <span className="grid h-5 w-5 place-items-center rounded-[2px] bg-[#baff00]" aria-hidden="true">
                      <Check size={11} weight="bold" className="text-[#0a0a0b]" />
                    </span>
                    {pr.name}
                  </TLink>
                  <span className="tabular text-sm text-stone">
                    {pr.minutes} {t.common.min}
                  </span>
                </li>
              ))}
              {plan.live && (
                <li className="flex items-center gap-3 border-t border-ivory/10 py-3.5">
                  <span className="grid h-5 w-5 place-items-center rounded-[2px] bg-[#0a0a0b]" aria-hidden="true">
                    <Broadcast size={11} weight="bold" className="text-white" />
                  </span>
                  {p.live}
                </li>
              )}
              {plan.coaching > 0 && (
                <li className="flex items-center gap-3 border-t border-ivory/10 py-3.5">
                  <span className="grid h-5 w-5 place-items-center rounded-[2px] bg-[#0a0a0b]" aria-hidden="true">
                    <User size={11} weight="bold" className="text-white" />
                  </span>
                  {p.coaching}
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-[2px] bg-white p-6 text-[#0a0a0b] md:p-9 lg:sticky lg:top-24">
            {mine ? (
              <MemberSwitch plan={plan} mine={mine} p={p} />
            ) : state === 'done' ? (
              <div>
                <p className="t-label inline-flex items-center gap-2">
                  <span className="h-2 w-2 bg-[#baff00]" aria-hidden="true" /> {plan.name}
                </p>
                <h1 className="t-display mt-5 text-[clamp(2.4rem,4vw,3.6rem)]">{p.started}</h1>
                <p className="mt-4 text-[#0a0a0b]/70">{p.startedText}</p>
                {plan.live && (
                  <p className="mt-4 text-[#0a0a0b]/70">
                    {p.liveNote}{' '}
                    <TLink to="/live" className="text-[#0a0a0b] underline underline-offset-4">
                      {p.liveLink}
                    </TLink>
                  </p>
                )}
                <p className="mt-6 rounded-[2px] bg-sand p-3 text-[0.8rem] text-[#0a0a0b]/60">{p.demo}</p>
                <Button to="/members" size="lg" className="mt-8" onClick={() => setDemoMember(plan.id, email.trim())}>
                  {p.members}
                </Button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <h1 className="t-display text-[clamp(2.4rem,4vw,3.4rem)] leading-none">{p.title}</h1>

                {/* What happens when, as a short timeline. */}
                <ol className="mt-8">
                  <Step dot="bg-[#baff00]" label={p.steps.today[0]} text={p.steps.today[1]} value={<Price value={0} />} strong />
                  <Step dot="bg-[#0a0a0b]" label={p.steps.first} text={fmt} value={<Price value={plan.price} />} />
                  <Step dot="bg-[#0a0a0b]/25" label={p.steps.monthly[0]} text={p.steps.monthly[1]} value={<Price value={plan.price} />} last />
                </ol>

                {closed ? (
                  <p className="mt-8 rounded-[2px] bg-sand p-4 text-[0.95rem]">
                    {p.closed}{' '}
                    <TLink to="/contact" className="underline underline-offset-4">
                      {t.nav.contact}
                    </TLink>
                  </p>
                ) : (
                  <>
                    <div className="mt-8">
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
                  </>
                )}
                <PayMarks className="mt-6" />
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function Step({ dot, label, text, value, strong, last }) {
  return (
    <li className="relative grid grid-cols-[1.25rem_minmax(0,1fr)_auto] gap-x-3 pb-6 last:pb-0">
      {!last && <span className="absolute bottom-0 left-[0.3rem] top-4 w-px bg-[#0a0a0b]/12" aria-hidden="true" />}
      <span className={`relative mt-1.5 h-2.5 w-2.5 rounded-[1px] ${dot}`} aria-hidden="true" />
      <span>
        <span className="block font-medium">{label}</span>
        <span className="mt-0.5 block text-sm text-[#0a0a0b]/60">{text}</span>
      </span>
      <span className={`tabular ${strong ? 'font-serif text-[1.6rem] leading-none' : 'text-[#0a0a0b]/70'}`}>{value}</span>
    </li>
  )
}

/*
  The plan as a membership card: volt edge, the plan name large, the date the
  free week starts and the monthly price. Tilts a little toward a mouse.
*/
function MemberCard({ plan, from, p, perMonth, tagline, featured }) {
  const ref = useRef(null)
  const move = (e) => {
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = ref.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    ref.current.style.transform = `perspective(1200px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`
  }
  const reset = () => {
    if (ref.current) ref.current.style.transform = ''
  }
  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={reset}
      className="on-dark relative mt-8 flex min-h-[15rem] w-full flex-col justify-between overflow-hidden rounded-[2px] bg-[#0a0a0b] p-6 pl-8 text-white shadow-[0_40px_80px_-40px_rgb(0_0_0/0.6)] transition-transform duration-500 ease-[var(--ease-out-expo)] sm:aspect-[1.75] sm:min-h-0 md:p-9 md:pl-11"
    >
      <span className="absolute inset-y-0 left-0 w-2 bg-[#baff00] md:w-2.5" aria-hidden="true" />
      <Mark className="pointer-events-none absolute -bottom-[18%] -right-[4%] h-[95%] w-auto text-white opacity-[0.06]" />

      <div className="relative flex items-start justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Mark className="h-7 w-auto" />
          <span className="font-sans text-[0.8rem] font-semibold uppercase tracking-[0.14em] [font-stretch:125%]">Okyfit</span>
        </div>
        <span className="t-label rounded-[2px] bg-[#baff00] px-2.5 py-1.5 text-[#0a0a0b]">{featured || p.member}</span>
      </div>

      <div className="relative mt-8">
        <p id="plan-title" className="t-display text-[clamp(3.4rem,7vw,6rem)] leading-[0.9]">
          {plan.name}
        </p>
        <p className="mt-3 max-w-[38ch] text-[0.95rem] text-white/65">{tagline}</p>
      </div>

      <div className="relative mt-8 flex items-end justify-between gap-6">
        <p>
          <span className="t-label block text-white/45">{p.from}</span>
          <span className="tabular mt-1 block text-[0.95rem]">{from}</span>
        </p>
        <p className="text-right">
          <Price value={plan.price} className="t-display tabular block text-[clamp(2.2rem,4vw,3.2rem)] leading-none" />
          <span className="t-label mt-1.5 block text-white/45">{perMonth}</span>
        </p>
      </div>
    </div>
  )
}

/*
  For members who already have a plan. Their own plan: nothing to buy. Another
  plan: a switch, billed from the next payment, with no new free week.
  Demo: the switch happens in this browser. Real version: Stripe updates the
  subscription (customer portal or a small API), never the browser.
*/
function MemberSwitch({ plan, mine, p }) {
  const { t } = useContent()
  const navigate = useNavigate()
  const localize = useLocalize()
  const s = p.switch
  const same = mine.id === plan.id
  const go = () => {
    setDemoMember(plan.id)
    navigate(localize('/members'))
  }
  return (
    <div>
      <p className="t-label inline-flex items-center gap-2">
        <span className="h-2 w-2 bg-[#baff00]" aria-hidden="true" /> {t.member.yourPlan}: {mine.name}
      </p>
      <h1 id="switch-title" className="t-display mt-5 text-[clamp(2.4rem,4vw,3.6rem)] leading-[1.02]">
        {same ? s.same : s.title(plan.name)}
      </h1>
      <p className="mt-4 text-[#0a0a0b]/70">{same ? s.sameText : s.text(mine.name, plan.name)}</p>
      {!same && <p className="mt-4 rounded-[2px] bg-sand p-3 text-[0.85rem] text-[#0a0a0b]/70">{s.noTrial}</p>}
      {same ? (
        <Button to="/members#workouts" size="xl" full className="mt-8">
          <Play size={14} weight="fill" aria-hidden="true" /> {t.nav.workouts}
        </Button>
      ) : (
        <>
          <Button size="xl" full className="mt-8" onClick={go} disabled={!MEMBERS_DEMO}>
            {s.cta(plan.name)}
          </Button>
          {MEMBERS_DEMO && <p className="mt-3 text-[0.8rem] text-[#0a0a0b]/50">{s.demo}</p>}
        </>
      )}
    </div>
  )
}
