import { endpoint } from '../../lib/member'
import { useRef, useState } from 'react'
import { ArrowLeft, Check } from '@phosphor-icons/react'
import { useArea, useContent } from '../../lib/i18n'
import { TLink } from '../../lib/transition'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { sanitizeObject, validateHoneypot, validateSubmissionTiming } from '../../lib/security'
import Button from '../../components/Button'
import Img from '../../components/Img'
import Reveal from '../../components/Reveal'
import { Chips, Field, applyAllowed, describe, inputCls } from '../../components/coaches/form'

/*
  /coaches/apply: trainers apply to join the OKYFIT network.
  Left: what happens after you apply. Right: the form in three short parts.

  Sending: POST JSON to VITE_APPLY_API when it is set (for example a form
  service or a serverless function that emails the team). Without it the
  form shows the thank you state and sends nothing (demo mode).
*/
const API = endpoint(import.meta.env.VITE_APPLY_API, '/forms/apply')
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE = /^\+?[0-9 ()]{8,20}$/

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  city: '',
  certifications: '',
  specialities: [],
  languages: [],
  link: '',
  motivation: '',
  consent: false,
}

export default function Apply() {
  const c = useArea('coaches')
  const a = c.apply
  const { media, lang } = useContent()
  useDocumentTitle(a.title)

  const [form, setForm] = useState(EMPTY)
  const [hp, setHp] = useState('')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle, sending, done, failed, busy
  const mountedAt = useRef(Date.now())
  const formRef = useRef(null)
  const set = (k) => (v) => {
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const validate = () => {
    const e = {}
    if (form.name.trim().split(/\s+/).length < 2) e.name = a.errors.name
    if (!EMAIL.test(form.email.trim())) e.email = a.errors.email
    if (!PHONE.test(form.phone.trim())) e.phone = a.errors.phone
    if (!form.city.trim()) e.city = a.errors.city
    if (form.certifications.trim().length < 3) e.certifications = a.errors.certifications
    if (!form.specialities.length) e.specialities = a.errors.specialities
    if (!form.languages.length) e.languages = a.errors.languages
    if (form.motivation.trim().length < 20) e.motivation = a.errors.motivation
    if (!form.consent) e.consent = a.errors.consent
    return e
  }

  const submit = async (ev) => {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    const keys = Object.keys(e)
    if (keys.length) {
      // Move to the first field that needs attention.
      const el = formRef.current?.querySelector(`#ap-${keys[0]}`)
      const target = el?.matches('input, textarea, button') ? el : el?.querySelector('button')
      target?.focus()
      return
    }
    // Bots: fill the hidden field or send in under a second. Pretend it worked.
    if (!validateHoneypot(hp) || !validateSubmissionTiming(mountedAt.current)) {
      setStatus('done')
      return
    }
    if (!applyAllowed()) {
      setStatus('busy')
      return
    }
    setStatus('sending')
    try {
      if (API) {
        const res = await fetch(API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sanitizeObject({ ...form, lang, source: 'okyfit-coach-application' })),
        })
        if (!res.ok) throw new Error(String(res.status))
      }
      setStatus('done')
      window.scrollTo({ top: 0 })
    } catch {
      setStatus('failed')
    }
  }

  const errorCount = Object.values(errors).filter(Boolean).length
  const firstName = form.name.trim().split(/\s+/)[0]

  return (
    <section className="shell pb-16 pt-24 md:pb-24 md:pt-28" aria-labelledby="apply-title">
      <TLink to="/coaches" className="t-label inline-flex items-center gap-2 text-stone transition-colors hover:text-ivory">
        <ArrowLeft size={13} aria-hidden="true" /> {c.profile.back}
      </TLink>

      <div className="mt-10 grid gap-16 lg:grid-cols-12 lg:gap-10">
        {/* Left: the title and what happens next */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <h1 id="apply-title" className="t-display text-[clamp(3.4rem,7.5vw,7rem)]">
              {a.title}
            </h1>
            <p className="t-lead mt-6 max-w-[38ch] text-ivory/75">{a.lead}</p>

            <h2 className="t-label mt-12 text-stone">{a.stepsTitle}</h2>
            <ol className="mt-4 border-b border-line">
              {a.steps.map((s, i) => (
                <li key={s} className="grid grid-cols-[3rem_1fr] items-baseline border-t border-line py-4">
                  <span className="t-label tabular text-gold">{String(i + 1).padStart(2, '0')}</span>
                  <span className="t-h3 text-[1.35rem]">{s}</span>
                </li>
              ))}
            </ol>

            <div className="relative mt-10 hidden aspect-[16/10] overflow-hidden rounded-[2px] bg-graphite lg:block">
              <Img parallax image={media.classCore} alt="" width={900} sizes="34vw" className="absolute inset-0 h-full w-full object-cover object-[50%_40%]" />
            </div>
          </div>
        </div>

        {/* Right: the form, or the thank you */}
        <div className="lg:col-span-6 lg:col-start-7">
          {status === 'done' ? (
            <Reveal className="rounded-[2px] bg-onyx-2 p-8 md:p-12" role="status">
              <span className="grid h-14 w-14 place-items-center rounded-[2px] bg-gold">
                <Check size={24} weight="bold" aria-hidden="true" />
              </span>
              <h2 className="t-display mt-8 text-[clamp(2.4rem,4.4vw,4rem)]">{a.done}</h2>
              <p className="t-lead mt-5 max-w-[40ch] text-ivory/75">{a.doneText(firstName)}</p>
              {!API && <p className="t-label mt-8 text-stone">{a.demo}</p>}
              <div className="mt-10">
                <Button to="/coaches" variant="ghost-ink" size="lg">
                  {a.doneBack}
                </Button>
              </div>
            </Reveal>
          ) : (
            <form ref={formRef} onSubmit={submit} noValidate className="grid gap-14">
              {/* Hidden from people; bots fill it in. */}
              <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
                <label>
                  Website
                  <input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
                </label>
              </div>

              <Part index={1} title={a.sections.you}>
                <Field id="ap-name" label={a.name} error={errors.name}>
                  <input
                    id="ap-name"
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => set('name')(e.target.value)}
                    aria-invalid={!!errors.name}
                    aria-describedby={describe('ap-name', errors.name)}
                    maxLength={120}
                    className={`h-14 ${inputCls(errors.name)}`}
                  />
                </Field>
                <div className="grid gap-7 md:grid-cols-2">
                  <Field id="ap-email" label={a.email} error={errors.email}>
                    <input
                      id="ap-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => set('email')(e.target.value)}
                      aria-invalid={!!errors.email}
                      aria-describedby={describe('ap-email', errors.email)}
                      maxLength={160}
                      className={`h-14 ${inputCls(errors.email)}`}
                    />
                  </Field>
                  <Field id="ap-phone" label={a.phone} error={errors.phone}>
                    <input
                      id="ap-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+41"
                      value={form.phone}
                      onChange={(e) => set('phone')(e.target.value)}
                      aria-invalid={!!errors.phone}
                      aria-describedby={describe('ap-phone', errors.phone)}
                      maxLength={24}
                      className={`h-14 ${inputCls(errors.phone)}`}
                    />
                  </Field>
                </div>
                <Field id="ap-city" label={a.city} error={errors.city}>
                  <input
                    id="ap-city"
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={(e) => set('city')(e.target.value)}
                    aria-invalid={!!errors.city}
                    aria-describedby={describe('ap-city', errors.city)}
                    maxLength={80}
                    className={`h-14 ${inputCls(errors.city)}`}
                  />
                </Field>
              </Part>

              <Part index={2} title={a.sections.work}>
                <Field id="ap-certifications" label={a.certifications} hint={a.certificationsHint} error={errors.certifications}>
                  <textarea
                    id="ap-certifications"
                    rows={3}
                    value={form.certifications}
                    onChange={(e) => set('certifications')(e.target.value)}
                    aria-invalid={!!errors.certifications}
                    aria-describedby={describe('ap-certifications', errors.certifications, a.certificationsHint)}
                    maxLength={600}
                    className={`resize-y py-3.5 ${inputCls(errors.certifications)}`}
                  />
                </Field>
                <Chips
                  id="ap-specialities"
                  legend={a.specialities}
                  hint={a.specialitiesHint}
                  error={errors.specialities}
                  options={a.specialityOptions}
                  value={form.specialities}
                  onChange={set('specialities')}
                />
                <Chips
                  id="ap-languages"
                  legend={a.languages}
                  error={errors.languages}
                  options={a.languageOptions}
                  value={form.languages}
                  onChange={set('languages')}
                />
                <Field id="ap-link" label={a.link}>
                  <input
                    id="ap-link"
                    type="url"
                    inputMode="url"
                    placeholder="instagram.com/..."
                    value={form.link}
                    onChange={(e) => set('link')(e.target.value)}
                    maxLength={200}
                    className={`h-14 ${inputCls(false)}`}
                  />
                </Field>
              </Part>

              <Part index={3} title={a.sections.why}>
                <Field id="ap-motivation" label={a.motivation} hint={a.motivationHint} error={errors.motivation}>
                  <textarea
                    id="ap-motivation"
                    rows={5}
                    value={form.motivation}
                    onChange={(e) => set('motivation')(e.target.value)}
                    aria-invalid={!!errors.motivation}
                    aria-describedby={describe('ap-motivation', errors.motivation, a.motivationHint)}
                    maxLength={1500}
                    className={`resize-y py-3.5 ${inputCls(errors.motivation)}`}
                  />
                </Field>
                <div className="grid gap-2">
                  <label htmlFor="ap-consent" className="flex cursor-pointer items-start gap-3">
                    <input
                      id="ap-consent"
                      type="checkbox"
                      checked={form.consent}
                      onChange={(e) => set('consent')(e.target.checked)}
                      aria-invalid={!!errors.consent}
                      aria-describedby={describe('ap-consent', errors.consent)}
                      className="mt-1 h-5 w-5 shrink-0 rounded-[2px]"
                    />
                    <span className="text-[0.95rem] text-ivory/80">{a.consent}</span>
                  </label>
                  {errors.consent && (
                    <p id="ap-consent-error" className="text-[0.82rem] text-[#c0392b]" role="alert">
                      {errors.consent}
                    </p>
                  )}
                </div>
              </Part>

              <div className="grid gap-4 border-t border-line pt-8">
                {errorCount > 0 && (
                  <p className="text-[0.9rem] text-[#c0392b]" role="alert">
                    {a.fixErrors(errorCount)}
                  </p>
                )}
                {status === 'failed' && (
                  <p className="text-[0.9rem] text-[#c0392b]" role="alert">
                    {a.errors.failed}
                  </p>
                )}
                {status === 'busy' && (
                  <p className="text-[0.9rem] text-[#c0392b]" role="alert">
                    {a.errors.busy}
                  </p>
                )}
                <div>
                  <Button type="submit" size="lg" disabled={status === 'sending'} aria-busy={status === 'sending'}>
                    {status === 'sending' ? a.sending : a.submit}
                  </Button>
                </div>
                {!API && <p className="t-label text-stone">{a.demo}</p>}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

/* One numbered part of the form. */
function Part({ index, title, children }) {
  return (
    <fieldset className="grid gap-7">
      <legend className="mb-7 flex w-full items-baseline gap-4 border-t border-line pt-6">
        <span className="t-label tabular text-gold">{String(index).padStart(2, '0')}</span>
        <span className="t-h2 text-[clamp(1.9rem,3vw,2.6rem)]">{title}</span>
      </legend>
      {children}
    </fieldset>
  )
}
