import { useCallback, useEffect, useState } from 'react'
import { planById } from '../content/catalog/training.js'

/*
  Who is signed in, for the members area (/members).

  PLACEHOLDER until the members area is built (Task C). Today this is a demo:
  the "member" lives in this browser (localStorage), set from the demo login
  or the demo plan sign-up, and the page can switch plans to show what each
  one unlocks. Nothing here protects anything: anyone can open the browser
  tools and change it.

  The real version keeps the same shape, so the page does not change:
    - VITE_MEMBERS_API set: GET {api}/me with the httpOnly session cookie
      answers { email, plan } (plan from the Stripe subscription), or 401.
    - Videos come from a private host (Vimeo, Cloudflare Stream or Mux) as
      short-lived signed links that the server only hands out for workouts
      in the member's plan. A locked card in the browser is only the face of
      that check, never the check itself.
*/
const API = import.meta.env.VITE_MEMBERS_API || ''
export const MEMBERS_DEMO = !API
const KEY = 'okyfit-demo-member'
const EVENT = 'okyfit-member'

function readDemo() {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || 'null')
    return m && (m.plan === null || planById(m.plan)) ? m : null
  } catch {
    return null
  }
}

/** Demo only: sign in as a member of a plan (null = signed in, no active plan). */
export function setDemoMember(plan, email = '') {
  if (!MEMBERS_DEMO) return
  try {
    const prev = readDemo()
    localStorage.setItem(KEY, JSON.stringify({ plan, email: email || prev?.email || '' }))
  } catch {
    /* storage blocked: the demo just does not remember */
  }
  window.dispatchEvent(new Event(EVENT))
}

export function signOutDemo() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* nothing stored */
  }
  window.dispatchEvent(new Event(EVENT))
}

/** Sign out. Demo: forget the member in this browser. Real: POST {api}/logout clears the session cookie. */
export async function signOut() {
  if (MEMBERS_DEMO) return signOutDemo()
  try {
    await fetch(`${API}/logout`, { method: 'POST', credentials: 'include' })
  } finally {
    window.location.assign('/')
  }
}

/** What a plan unlocks. No plan: nothing. */
export function access(planId) {
  const plan = planId ? planById(planId) : null
  return {
    plan,
    programs: new Set(plan?.programs ?? []),
    live: Boolean(plan?.live),
    coaching: plan?.coaching ?? 0,
  }
}

/**
 * { status: 'loading' | 'out' | 'in', member: { email, plan } | null }
 * Updates when the demo member changes anywhere on the page.
 */
export function useMember() {
  const read = useCallback(() => {
    const m = MEMBERS_DEMO ? readDemo() : null
    return { status: MEMBERS_DEMO ? (m ? 'in' : 'out') : 'loading', member: m }
  }, [])
  const [state, setState] = useState(read)

  useEffect(() => {
    if (MEMBERS_DEMO) {
      const update = () => setState(read())
      window.addEventListener(EVENT, update)
      window.addEventListener('storage', update)
      return () => {
        window.removeEventListener(EVENT, update)
        window.removeEventListener('storage', update)
      }
    }
    let live = true
    fetch(`${API}/me`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => live && setState(m ? { status: 'in', member: { email: m.email, plan: m.plan ?? null } } : { status: 'out', member: null }))
      .catch(() => live && setState({ status: 'out', member: null }))
    return () => {
      live = false
    }
  }, [read])

  return state
}

/** The member's active plan (catalogue object) or null: for "your plan" marks and hiding the free trial. */
export function usePlan() {
  const { status, member } = useMember()
  const plan = status === 'in' && member?.plan ? planById(member.plan) : null
  return { plan, hasPlan: Boolean(plan) }
}
