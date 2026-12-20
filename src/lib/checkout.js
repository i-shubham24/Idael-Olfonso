/*
  Checkout plumbing for the browser.

  Live mode: set VITE_STRIPE_PK (publishable key) here and STRIPE_SECRET_KEY
  on the server (see api/checkout.js). The checkout then creates a Stripe
  PaymentIntent for the bag, mounts Stripe's Payment Element (TWINT, cards,
  Apple Pay, Google Pay, as enabled in the Stripe dashboard)
  inside our own payment step, and Stripe returns the buyer to
  /checkout/success.

  Demo mode (no key): the same steps, but "Pay" only simulates the payment,
  so the whole flow can be reviewed before a Stripe account exists.
*/
export const STRIPE_PK = import.meta.env.VITE_STRIPE_PK || ''
export const LIVE = Boolean(STRIPE_PK)
// The simulated payment only where it was switched on (local development, or VITE_DEMO_CHECKOUT=1 for a review build).
// A launch build without Stripe keys shows "payment not available" instead of pretending to take money.
export const DEMO = !LIVE && (import.meta.env.DEV || import.meta.env.VITE_DEMO_CHECKOUT === '1')

const ORDER_KEY = 'okyfit-order'
const FORM_KEY = 'okyfit-checkout'

export function orderNumber() {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5)
  const rand = Math.random().toString(36).slice(2, 4).toUpperCase()
  return `OKY-${stamp}${rand}`
}

/* The order shown on the confirmation page, kept for this browser tab only. */
export function saveOrder(order) {
  try {
    sessionStorage.setItem(ORDER_KEY, JSON.stringify(order))
  } catch {
    /* storage blocked */
  }
}
/** The order and invoice page on the members API (with the key from the payment step). */
export const orderPageUrl = (number, key) => (API && number && key ? `${API}/orders/${encodeURIComponent(number)}?key=${encodeURIComponent(key)}` : '')

export function readOrder() {
  try {
    return JSON.parse(sessionStorage.getItem(ORDER_KEY) || 'null')
  } catch {
    return null
  }
}

/* Contact and address, kept for this tab so a reload does not lose them. */
export function saveForm(form) {
  try {
    sessionStorage.setItem(FORM_KEY, JSON.stringify({ ...form, terms: false }))
  } catch {
    /* storage blocked */
  }
}
export function readForm() {
  try {
    return JSON.parse(sessionStorage.getItem(FORM_KEY) || 'null')
  } catch {
    return null
  }
}

import { API } from './member.js'

/*
  With the members API (VITE_MEMBERS_API) the payment is opened there, which
  saves the order and sends the emails. Without it, the Vercel functions in api/.
*/
async function post(path, body) {
  const res = await fetch(API ? `${API}${path}` : `/api${path}`, {
    method: 'POST',
    // Lets the API link the order to the signed-in member.
    credentials: API ? 'include' : 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || 'failed')
    err.code = data.error
    throw err
  }
  return data
}

/** Asks the server to price the bag and open a PaymentIntent. */
export const createPayment = (payload) => post('/checkout', payload)

/** Asks the server for a Stripe Checkout page for a monthly plan with the free trial. */
export const createSubscription = (payload) => post('/subscribe', payload)

let stripePromise
/** Loads Stripe.js from Stripe (required by Stripe, never bundled) once. */
export function loadStripe() {
  if (!LIVE) return Promise.resolve(null)
  if (!stripePromise) {
    stripePromise = new Promise((resolve, reject) => {
      if (window.Stripe) return resolve(window.Stripe(STRIPE_PK))
      const s = document.createElement('script')
      s.src = 'https://js.stripe.com/v3/'
      s.async = true
      s.onload = () => resolve(window.Stripe(STRIPE_PK))
      s.onerror = () => {
        stripePromise = null
        reject(new Error('stripe'))
      }
      document.head.appendChild(s)
    })
  }
  return stripePromise
}

/* Stripe's Payment Element dressed in the OKYFIT theme: white, black, square. */
export const stripeAppearance = {
  theme: 'flat',
  variables: {
    colorPrimary: '#0a0a0b',
    colorBackground: '#ffffff',
    colorText: '#0a0a0b',
    colorDanger: '#c0392b',
    fontFamily: 'Archivo, ui-sans-serif, system-ui, sans-serif',
    borderRadius: '2px',
    spacingUnit: '4px',
  },
  rules: {
    '.Input': { border: '1px solid rgba(10,10,11,0.14)', boxShadow: 'none', padding: '14px' },
    '.Input:focus': { border: '1px solid #0a0a0b', boxShadow: '0 0 0 1px #0a0a0b' },
    '.Tab': { border: '1px solid rgba(10,10,11,0.14)', boxShadow: 'none' },
    '.Tab--selected': { border: '1px solid #0a0a0b', boxShadow: '0 0 0 1px #0a0a0b' },
    '.Label': { fontSize: '11px', letterSpacing: '0.04em' },
  },
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const PHONE_RE = /^\+?[0-9 ()]{7,20}$/
