import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, m } from 'motion/react'
import { CaretDown, Check, Lock, Package, Storefront, Truck } from '@phosphor-icons/react'
import { intlLocale, localize as toLang, useArea, useContent, useLocalize } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { useStore } from '../../lib/store'
import { chf, deliveryWindow, priceBag } from '../../lib/pricing'
import { checkoutRateLimiter, sanitizeObject, validateHoneypot } from '../../lib/security'
import { DEMO, EMAIL_RE, LIVE, PHONE_RE, createPayment, loadStripe, orderNumber, readForm, saveForm, saveOrder, stripeAppearance } from '../../lib/checkout'
import { TLink } from '../../lib/transition'
import Button from '../../components/Button'
import Receipt from '../../components/shop/Receipt'
import { PayMarks, Price } from '../../components/shop/parts'

const ease = [0.16, 1, 0.3, 1]
const EMPTY = { email: '', phone: '', news: false, first: '', last: '', street: '', extra: '', zip: '', city: '', country: 'CH', delivery: 'economy', method: 'twint', terms: false }

/*
  The checkout. Not a long form: three numbered steps that fold shut once
  done (showing one line and "Edit"), a rail across the top with the volt
  fill, and the order on the right as a printed receipt that updates as
  you choose delivery. Phones get the receipt as a fold out bar on top.
*/
export default function Checkout() {
  const c = useArea('checkout')
  const { t, lang } = useContent()
  const navigate = useNavigate()
  const localize = useLocalize()
  const { lines, clear } = useStore()
  useDocumentTitle(c.title)

  const [form, setForm] = useState(() => ({ ...EMPTY, ...readForm(), terms: false }))
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState({})
  const [hp, setHp] = useState('')
  const [status, setStatus] = useState('idle') // idle | paying | error
  const [problem, setProblem] = useState('')
  const [showReceipt, setShowReceipt] = useState(false)

  const preview = priceBag(lines)
  const totals = priceBag(lines, preview.needsShipping ? form.delivery : undefined)
  const pickup = form.delivery === 'pickup'
  const needsAddress = totals.needsShipping && !pickup

  useEffect(() => saveForm(form), [form])

  const set = (key) => (e) => {
    const value = e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }))
  }

  const validate = (n) => {
    const er = {}
    if (n === 0) {
      if (!EMAIL_RE.test(form.email.trim())) er.email = c.errors.email
      if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) er.phone = c.errors.phone
    }
    if (n === 1) {
      if (!form.first.trim()) er.first = c.errors.first
      if (!form.last.trim()) er.last = c.errors.last
      if (needsAddress) {
        if (form.street.trim().length < 3) er.street = c.errors.street
        if (!/^\d{4}$/.test(form.zip.trim())) er.zip = c.errors.zip
        if (!form.city.trim()) er.city = c.errors.city
      }
    }
    if (n === 2 && !form.terms) er.terms = c.errors.terms
    setErrors(er)
    const first = Object.keys(er)[0]
    if (first) setTimeout(() => document.getElementById(`f-${first}`)?.focus(), 30)
    return !first
  }

  const next = (n) => {
    if (!validate(n)) return
    setStep(n + 1)
    setTimeout(() => document.getElementById(`step-${n + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350)
  }

  const methodName = totals.needsShipping ? c.delivery.methods[form.delivery].name : null

  // Demo payment, or the order snapshot before Stripe takes over.
  const snapshot = (number, paidWith) => ({
    number,
    name: form.first.trim(),
    email: form.email.trim(),
    lines,
    delivery: totals.needsShipping ? form.delivery : null,
    method: paidWith,
    at: Date.now(),
    demo: !LIVE,
  })

  const payDemo = async () => {
    if (!DEMO) return
    if (!validate(2)) return
    if (!validateHoneypot(hp)) return
    if (!checkoutRateLimiter.isAllowed()) {
      setProblem(c.errors.busy)
      return
    }
    setStatus('paying')
    await new Promise((r) => setTimeout(r, 1400))
    const number = orderNumber()
    saveOrder(snapshot(number, c.payment.methods[form.method].name))
    clear()
    navigate(localize(`/checkout/success?order=${number}`))
  }

  if (!lines.length && status !== 'paying') {
    return (
      <section className="shell min-h-[70svh] pb-16 pt-24 md:pt-28" aria-labelledby="co-empty">
        <h1 id="co-empty" className="t-display text-[clamp(3rem,6vw,5.5rem)]">
          {c.title}
        </h1>
        <p className="t-lead mt-6 max-w-[40ch] text-stone">{c.empty}</p>
        <Button to="/shop" size="lg" className="mt-8">
          {t.nav.shop}
        </Button>
      </section>
    )
  }

  const stepsDone = [step > 0, step > 1, step > 2]

  return (
    <div className="min-h-svh bg-sand pb-16 pt-20 md:pt-24">
      <div className="shell">
        {/* Rail: one continuous track that fills as the steps are done, labels underneath. */}
        <div aria-label={c.title}>
          <div className="relative h-[3px] overflow-hidden rounded-[2px] bg-ivory/10">
            <m.div className="absolute inset-y-0 left-0 bg-gold" initial={false} animate={{ width: `${((step + 1.5) / 4) * 100}%` }} transition={{ duration: 0.8, ease }} />
          </div>
          <ol className="mt-3 grid grid-cols-4">
            {c.rail.map((label, i) => {
              const done = i === 0 || stepsDone[i - 1]
              const current = i === step + 1
              return (
                <li key={label} aria-current={current ? 'step' : undefined} className={`t-label flex items-center gap-1.5 ${i === 3 ? 'justify-end' : i > 0 ? 'justify-center' : ''} ${done || current ? 'text-ivory' : 'text-stone'}`}>
                  {done && <Check size={11} weight="bold" aria-hidden="true" />}
                  <span className="max-sm:hidden">{label}</span>
                  <span className="tabular sm:hidden">{String(i + 1).padStart(2, '0')}</span>
                </li>
              )
            })}
          </ol>
        </div>

        <div className="mt-8 flex items-end justify-between gap-4 md:mt-12">
          <h1 className="t-display text-[clamp(2.8rem,6vw,5.4rem)]">{c.title}</h1>
          <p className="t-label mb-2 hidden items-center gap-2 text-stone sm:flex">
            <Lock size={13} weight="bold" aria-hidden="true" /> {c.secure}
          </p>
        </div>

        {/* Phones: the receipt folds out from a bar. */}
        <div className="mt-6 lg:hidden">
          <button
            type="button"
            aria-expanded={showReceipt}
            onClick={() => setShowReceipt(!showReceipt)}
            className="flex w-full items-center justify-between rounded-[2px] bg-white px-4 py-3.5 text-left text-[#0a0a0b]"
          >
            <span className="t-label inline-flex items-center gap-2">
              {showReceipt ? c.summary.hide : c.summary.show}
              <CaretDown size={12} className={`transition-transform duration-500 ${showReceipt ? 'rotate-180' : ''}`} aria-hidden="true" />
            </span>
            <Price value={totals.total} className="font-serif text-xl" />
          </button>
          <AnimatePresence initial={false}>
            {showReceipt && (
              <m.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.6, ease }} className="overflow-hidden">
                <Receipt totals={totals} method={methodName} stamp={false} className="pt-2" />
              </m.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-8 grid gap-10 lg:mt-12 lg:grid-cols-12 lg:gap-14">
          <div className="grid content-start gap-2 lg:col-span-7">
            <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hidden" aria-hidden="true" />

            {/* 01 Contact */}
            <Step n={0} step={step} title={c.contact.title} onEdit={() => setStep(0)} summary={[form.email, form.phone].filter(Boolean).join(' · ')}>
              <div className="grid gap-3">
                <Field id="email" label={c.contact.email} type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} hint={c.contact.emailHint} />
                <Field id="phone" label={c.contact.phone} type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} hint={c.contact.phoneHint} />
                <Check2 id="news" checked={form.news} onChange={set('news')}>
                  {c.contact.news}
                </Check2>
              </div>
              <Button size="lg" className="mt-6" onClick={() => next(0)}>
                {c.next}
              </Button>
            </Step>

            {/* 02 Delivery */}
            <Step
              n={1}
              step={step}
              title={c.delivery.title}
              onEdit={() => setStep(1)}
              summary={[
                `${form.first} ${form.last}`.trim(),
                needsAddress ? `${form.street}, ${form.zip} ${form.city}` : null,
                methodName,
              ]
                .filter(Boolean)
                .join(' · ')}
            >
              {totals.needsShipping ? (
                <fieldset>
                  <legend className="sr-only">{c.delivery.title}</legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <DeliveryTiles value={form.delivery} onChange={set('delivery')} free={totals.free} />
                  </div>
                </fieldset>
              ) : (
                <p className="rounded-[2px] bg-sand p-4 text-sm text-[#0a0a0b]/75">{c.delivery.ticketsOnly}</p>
              )}

              <p className="t-label mb-3 mt-8 text-[#0a0a0b]/55">{needsAddress ? c.delivery.address : c.contact.title}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="first" label={c.delivery.first} autoComplete="given-name" value={form.first} onChange={set('first')} error={errors.first} />
                <Field id="last" label={c.delivery.last} autoComplete="family-name" value={form.last} onChange={set('last')} error={errors.last} />
                <AnimatePresence initial={false}>
                  {needsAddress && (
                    <m.div
                      key="address"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.5, ease }}
                      className="overflow-hidden sm:col-span-2"
                    >
                      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr]">
                        <div className="sm:col-span-3">
                          <Field id="street" label={c.delivery.street} autoComplete="address-line1" value={form.street} onChange={set('street')} error={errors.street} />
                        </div>
                        <div className="sm:col-span-3">
                          <Field id="extra" label={c.delivery.extra} autoComplete="address-line2" value={form.extra} onChange={set('extra')} />
                        </div>
                        <Field id="zip" label={c.delivery.zip} inputMode="numeric" maxLength={4} autoComplete="postal-code" value={form.zip} onChange={set('zip')} error={errors.zip} />
                        <div className="relative">
                          <select id="f-country" value={form.country} onChange={set('country')} className="field appearance-none pr-8" autoComplete="country">
                            {Object.entries(c.delivery.countries).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v}
                              </option>
                            ))}
                          </select>
                          <label htmlFor="f-country" className="field-label">
                            {c.delivery.country}
                          </label>
                          <CaretDown size={12} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#0a0a0b]" aria-hidden="true" />
                        </div>
                        <Field id="city" label={c.delivery.city} autoComplete="address-level2" value={form.city} onChange={set('city')} error={errors.city} />
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
              <Button size="lg" className="mt-6" onClick={() => next(1)}>
                {c.next}
              </Button>
            </Step>

            {/* 03 Payment */}
            <Step n={2} step={step} title={c.payment.title}>
              <p className="mb-5 text-sm text-[#0a0a0b]/65">{c.payment.intro}</p>
              {LIVE ? (
                <StripePayment
                  form={form}
                  lines={lines}
                  totals={totals}
                  lang={lang}
                  snapshot={snapshot}
                  validate={() => validate(2)}
                  onProblem={setProblem}
                  setStatus={setStatus}
                  status={status}
                >
                  <Terms form={form} set={set} error={errors.terms} />
                </StripePayment>
              ) : !DEMO ? (
                <p className="rounded-[2px] bg-sand p-4 text-[0.95rem]">
                  {c.payment.closed}{' '}
                  <TLink to="/contact" className="underline underline-offset-4">
                    {t.nav.contact}
                  </TLink>
                </p>
              ) : (
                <>
                  <fieldset>
                    <legend className="sr-only">{c.payment.title}</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {Object.entries(c.payment.methods).map(([id, m]) => (
                        <Tile key={id} name="method" value={id} checked={form.method === id} onChange={set('method')}>
                          <span className="flex items-center justify-between gap-3">
                            <span className="font-medium">{m.name}</span>
                            <MethodMark id={id} />
                          </span>
                          <span className="mt-1 block text-[0.8rem] text-[#0a0a0b]/55">{m.note}</span>
                        </Tile>
                      ))}
                    </div>
                  </fieldset>
                  <p className="mt-4 rounded-[2px] bg-sand p-3 text-[0.8rem] text-[#0a0a0b]/65">{c.payment.demo}</p>
                  <Terms form={form} set={set} error={errors.terms} />
                  <Button size="xl" full className="mt-6" onClick={payDemo} disabled={status === 'paying'}>
                    {status === 'paying' ? (
                      <span className="inline-flex items-center gap-3">
                        <span className="h-3.5 w-3.5 animate-spin rounded-[1px] border-2 border-current border-t-transparent" aria-hidden="true" /> {c.payment.paying}
                      </span>
                    ) : (
                      <>
                        <Lock size={14} weight="bold" aria-hidden="true" /> {c.payment.pay(chf(totals.total, lang))}
                      </>
                    )}
                  </Button>
                </>
              )}
              {problem && (
                <p className="mt-4 text-sm text-[#c0392b]" role="alert">
                  {problem}
                </p>
              )}
              <PayMarks className="mt-6" />
            </Step>
          </div>

          <aside className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-28">
              <p className="t-label mb-4 text-stone">{c.summary.title}</p>
              <Receipt totals={totals} method={methodName} />
              <TLink to="/bag" className="t-label mt-6 inline-block text-stone underline-offset-4 hover:text-ivory hover:underline">
                {c.backToBag}
              </TLink>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

/* A numbered step panel: open, done (one line and Edit), or waiting. */
function Step({ n, step, title, summary, onEdit, children }) {
  const c = useArea('checkout')
  const open = step === n
  const done = step > n
  return (
    <section
      id={`step-${n}`}
      className={`scroll-mt-28 rounded-[2px] bg-white text-[#0a0a0b] transition-opacity duration-500 ${!open && !done ? 'opacity-55' : ''}`}
      aria-labelledby={`step-${n}-title`}
    >
      <div className="flex items-center gap-5 p-5 md:p-7">
        <span className={`t-display tabular text-[2.4rem] leading-none md:text-[3rem] ${done ? 'text-[#5c9300]' : ''}`}>{String(n + 1).padStart(2, '0')}</span>
        <div className="min-w-0 flex-1">
          <h2 id={`step-${n}-title`} className="t-h3 text-[1.5rem] md:text-[1.8rem]">
            {title}
          </h2>
          {done && summary && <p className="mt-0.5 truncate text-sm text-[#0a0a0b]/60">{summary}</p>}
        </div>
        {done && onEdit && (
          <button type="button" onClick={onEdit} className="t-label shrink-0 underline-offset-4 hover:underline">
            {c.edit}
          </button>
        )}
        {done && <Check size={18} weight="bold" className="shrink-0 text-[#5c9300]" aria-hidden="true" />}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <m.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.6, ease }} className="overflow-hidden">
            <div className="px-5 pb-6 md:px-7 md:pb-8">{children}</div>
          </m.div>
        )}
      </AnimatePresence>
    </section>
  )
}

function Field({ id, label, error, hint, ...rest }) {
  return (
    <div>
      <div className="relative">
        <input id={`f-${id}`} name={id} className="field" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `e-${id}` : hint ? `h-${id}` : undefined} placeholder=" " {...rest} />
        <label htmlFor={`f-${id}`} className="field-label">
          {label}
        </label>
      </div>
      {error ? (
        <p id={`e-${id}`} className="mt-1.5 text-[0.8rem] text-[#c0392b]">
          {error}
        </p>
      ) : hint ? (
        <p id={`h-${id}`} className="mt-1.5 text-[0.78rem] text-[#0a0a0b]/50">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

function Check2({ id, checked, onChange, error, children }) {
  return (
    <div>
      <label htmlFor={`f-${id}`} className="flex cursor-pointer items-start gap-3 text-sm">
        <input id={`f-${id}`} type="checkbox" checked={checked} onChange={onChange} aria-invalid={error ? 'true' : undefined} className="peer sr-only" />
        <span
          className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-[2px] border border-[#0a0a0b]/30 transition-colors peer-checked:border-[#0a0a0b] peer-checked:bg-[#0a0a0b] peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2"
          aria-hidden="true"
        >
          {checked && <Check size={12} weight="bold" className="text-white" />}
        </span>
        <span className="text-[#0a0a0b]/80">{children}</span>
      </label>
      {error && <p className="mt-1.5 pl-8 text-[0.8rem] text-[#c0392b]">{error}</p>}
    </div>
  )
}

function Tile({ name, value, checked, onChange, children }) {
  return (
    <label
      className={`relative block cursor-pointer rounded-[2px] border p-4 transition-[border-color,box-shadow] duration-200 ${
        checked ? 'border-[#0a0a0b] shadow-[0_0_0_1px_#0a0a0b]' : 'border-[#0a0a0b]/14 hover:border-[#0a0a0b]/40'
      }`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} className="sr-only" />
      {checked && <span className="absolute right-0 top-0 h-3 w-3 bg-[#baff00]" aria-hidden="true" />}
      {children}
    </label>
  )
}

function DeliveryTiles({ value, onChange, free }) {
  const c = useArea('checkout').delivery
  const { shop, lang } = useContent()
  const fmt = (d) => new Intl.DateTimeFormat(intlLocale(lang), { weekday: 'short', day: 'numeric', month: 'short' }).format(d)
  const icons = { economy: Truck, priority: Package, pickup: Storefront }
  return shop.delivery.map((d) => {
    const Icon = icons[d.id]
    const [, last] = deliveryWindow(d.days)
    const price = free || d.price === 0 ? c.free : chf(d.price, lang)
    return (
      <Tile key={d.id} name="delivery" value={d.id} checked={value === d.id} onChange={onChange}>
        <Icon size={20} aria-hidden="true" />
        <span className="mt-3 block font-medium">{c.methods[d.id].name}</span>
        <span className="block text-[0.8rem] text-[#0a0a0b]/55">{c.methods[d.id].note}</span>
        <span className="mt-3 flex items-baseline justify-between gap-2 border-t border-[#0a0a0b]/10 pt-2.5 text-[0.8rem]">
          <span className="text-[#0a0a0b]/60">{d.id === 'pickup' ? c.ready(fmt(last)) : c.arrives(fmt(last))}</span>
          <span className="tabular font-medium">{price}</span>
        </span>
      </Tile>
    )
  })
}

function MethodMark({ id }) {
  const map = { twint: 'TWINT', card: 'VISA · MC', wallet: 'Pay' }
  return <span className="t-label rounded-[2px] bg-[#0a0a0b] px-1.5 py-1 text-[0.58rem] text-white">{map[id]}</span>
}

function Terms({ form, set, error }) {
  const p = useArea('checkout').payment
  const [a, , b, , d] = p.terms('', '')
  return (
    <div className="mt-6">
      <Check2 id="terms" checked={form.terms} onChange={set('terms')} error={error}>
        {a}
        <TLink to="/terms" className="underline underline-offset-2" target="_blank">
          {p.termsLink}
        </TLink>
        {b}
        <TLink to="/privacy" className="underline underline-offset-2" target="_blank">
          {p.privacyLink}
        </TLink>
        {d}
      </Check2>
    </div>
  )
}

/*
  Live payment: the server prices the bag and opens a PaymentIntent, then
  Stripe's Payment Element is mounted here in the OKYFIT look. Card and
  TWINT details go straight to Stripe.
*/
function StripePayment({ form, lines, totals, lang, snapshot, validate, onProblem, setStatus, status, children }) {
  const c = useArea('checkout')
  const mount = useRef(null)
  const ref = useRef({ stripe: null, elements: null, number: null })
  const [ready, setReady] = useState(false)
  const key = useMemo(() => JSON.stringify({ lines, d: form.delivery }), [lines, form.delivery])

  useEffect(() => {
    let cancelled = false
    setReady(false)
    onProblem('')
    ;(async () => {
      try {
        const payload = sanitizeObject({
          lang,
          lines,
          delivery: totals.needsShipping ? form.delivery : null,
          contact: { email: form.email.trim(), phone: form.phone.trim(), news: form.news },
          address: { first: form.first, last: form.last, street: form.street, extra: form.extra, zip: form.zip, city: form.city, country: form.country },
        })
        const [{ clientSecret, order, total, key: orderKey }, stripe] = await Promise.all([createPayment(payload), loadStripe()])
        if (cancelled) return
        if (Math.abs(total - totals.total) > 0.001) onProblem(c.errors.changed)
        const elements = stripe.elements({ clientSecret, appearance: stripeAppearance, locale: lang })
        const el = elements.create('payment', { layout: { type: 'tabs' }, defaultValues: { billingDetails: { email: form.email, name: `${form.first} ${form.last}` } } })
        el.mount(mount.current)
        el.on('ready', () => !cancelled && setReady(true))
        ref.current = { stripe, elements, number: order, orderKey }
      } catch {
        if (!cancelled) onProblem(c.errors.failed)
      }
    })()
    return () => {
      cancelled = true
      ref.current.elements?.getElement('payment')?.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const pay = async () => {
    if (!validate() || !ref.current.stripe) return
    if (!checkoutRateLimiter.isAllowed()) return onProblem(c.errors.busy)
    setStatus('paying')
    saveOrder({ ...snapshot(ref.current.number, null), key: ref.current.orderKey })
    const { error } = await ref.current.stripe.confirmPayment({
      elements: ref.current.elements,
      confirmParams: { return_url: `${window.location.origin}${toLang(`/checkout/success?order=${ref.current.number}`, lang)}` },
    })
    // Only reached when the payment fails before the redirect.
    if (error) {
      onProblem(error.message || c.errors.failed)
      setStatus('idle')
    }
  }

  return (
    <>
      <div className="relative min-h-[220px]">
        {!ready && <p className="t-label absolute inset-0 grid place-items-center text-[#0a0a0b]/50">{c.payment.loading}</p>}
        <div ref={mount} />
      </div>
      {children}
      <Button size="xl" full className="mt-6" onClick={pay} disabled={!ready || status === 'paying'}>
        <Lock size={14} weight="bold" aria-hidden="true" /> {status === 'paying' ? c.payment.paying : c.payment.pay(chf(totals.total, lang))}
      </Button>
    </>
  )
}
