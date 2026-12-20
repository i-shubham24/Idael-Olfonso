import { endpoint } from '../../lib/member'
import { useId, useRef, useState } from 'react'
import { Check } from '@phosphor-icons/react'
import { useArea, useContent } from '../../lib/i18n'
import { sanitizeObject, validateHoneypot, validateSubmissionTiming } from '../../lib/security'
import Button from '../Button'

/*
  Sign up for a free event. Demo mode until VITE_RSVP_API is set: then it
  POSTs { event, name, email, people, lang } as JSON to that address.
  Same protections as the other forms: honeypot, minimum fill time,
  sanitising and a small rate limit (3 sends a minute per page).
*/
// Its own backend (VITE_RSVP_API, which gets /rsvp), or the members API.
const API = endpoint(import.meta.env.VITE_RSVP_API && `${import.meta.env.VITE_RSVP_API.replace(/\/$/, '')}/rsvp`, '/forms/rsvp')
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const sent = []
function allowed() {
  const now = Date.now()
  while (sent.length && now - sent[0] > 60000) sent.shift()
  if (sent.length >= 3) return false
  sent.push(now)
  return true
}

export default function Rsvp({ event, onDone }) {
  const r = useArea('events').rsvp
  const { lang } = useContent()
  const id = useId()
  const mountedAt = useRef(Date.now())
  const [form, setForm] = useState({ name: '', email: '', people: 1, consent: false, website: '' })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle, sending, done, failed, busy
  const set = (k) => (ev) => setForm((f) => ({ ...f, [k]: ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value }))

  async function submit(ev) {
    ev.preventDefault()
    const next = {}
    if (form.name.trim().split(/\s+/).length < 2) next.name = r.errors.name
    if (!EMAIL.test(form.email.trim())) next.email = r.errors.email
    if (!form.consent) next.consent = r.errors.consent
    setErrors(next)
    if (Object.keys(next).length) {
      document.getElementById(`${id}-${Object.keys(next)[0]}`)?.focus()
      return
    }
    // Bots: pretend it worked, send nothing.
    if (!validateHoneypot(form.website) || !validateSubmissionTiming(mountedAt.current)) {
      setStatus('done')
      onDone?.(form.name)
      return
    }
    if (!allowed()) {
      setStatus('busy')
      return
    }
    setStatus('sending')
    const payload = sanitizeObject({ event: event.slug, name: form.name, email: form.email, people: Number(form.people), lang })
    try {
      if (API) {
        const res = await fetch(API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error(String(res.status))
      } else {
        await new Promise((ok) => setTimeout(ok, 700))
      }
      setStatus('done')
      onDone?.(form.name)
    } catch {
      setStatus('failed')
    }
  }

  if (status === 'done') {
    const first = form.name.trim().split(/\s+/)[0]
    return (
      <div role="status" className="flex items-start gap-4">
        <span className="bg-gold grid h-10 w-10 shrink-0 place-items-center rounded-[2px]">
          <Check size={18} weight="bold" aria-hidden="true" />
        </span>
        <div>
          <p className="t-h3 text-[1.6rem]">{r.done}</p>
          <p className="mt-1 text-sm text-stone">{r.doneText(first)}</p>
          {!API && <p className="t-label mt-3 text-stone">{r.demo}</p>}
        </div>
      </div>
    )
  }

  const field = 'h-12 w-full rounded-[2px] border border-ivory/15 bg-onyx px-4 text-[0.95rem] outline-none transition-colors focus:border-ivory'
  const err = (k) =>
    errors[k] && (
      <p id={`${id}-${k}-err`} className="mt-1.5 text-[0.8rem] text-[#c0392b]">
        {errors[k]}
      </p>
    )

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div>
        <p className="t-h3 text-[1.6rem]">{r.title}</p>
        <p className="mt-1 text-sm text-stone">{r.intro}</p>
      </div>
      {/* Honeypot: hidden from people, tempting for bots. */}
      <input type="text" name="website" value={form.website} onChange={set('website')} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <label className="block">
        <span className="t-label mb-1.5 block text-stone">{r.name}</span>
        <input
          id={`${id}-name`}
          className={field}
          value={form.name}
          onChange={set('name')}
          autoComplete="name"
          maxLength={80}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? `${id}-name-err` : undefined}
        />
        {err('name')}
      </label>
      <label className="block">
        <span className="t-label mb-1.5 block text-stone">{r.email}</span>
        <input
          id={`${id}-email`}
          type="email"
          inputMode="email"
          className={field}
          value={form.email}
          onChange={set('email')}
          autoComplete="email"
          maxLength={120}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? `${id}-email-err` : undefined}
        />
        {err('email')}
      </label>
      <fieldset>
        <legend className="t-label mb-1.5 text-stone">{r.people}</legend>
        <div className="grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((n) => (
            <label key={n} className="relative">
              <input type="radio" name={`${id}-people`} value={n} checked={Number(form.people) === n} onChange={set('people')} className="peer sr-only" />
              <span className="tabular grid h-11 cursor-pointer place-items-center rounded-[2px] border border-ivory/15 text-sm transition-colors peer-checked:border-ivory peer-checked:bg-ivory peer-checked:text-onyx peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2">
                {n}
              </span>
              <span className="sr-only">{r.peopleLabel(n)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-start gap-3 text-sm text-stone">
        <input
          id={`${id}-consent`}
          type="checkbox"
          checked={form.consent}
          onChange={set('consent')}
          className="mt-0.5 h-4 w-4 shrink-0 rounded-[1px]"
          aria-invalid={!!errors.consent}
          aria-describedby={errors.consent ? `${id}-consent-err` : undefined}
        />
        <span>{r.consent}</span>
      </label>
      {err('consent')}
      <Button type="submit" size="lg" full disabled={status === 'sending'}>
        {status === 'sending' ? r.sending : r.cta}
      </Button>
      {status === 'failed' && <p role="alert" className="text-sm text-[#c0392b]">{r.errors.failed}</p>}
      {status === 'busy' && <p role="alert" className="text-sm text-[#c0392b]">{r.errors.busy}</p>}
      {!API && <p className="t-label text-stone">{r.demo}</p>}
    </form>
  )
}
