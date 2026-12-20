import { useCallback, useEffect, useState } from 'react'
import { planById } from '../content/catalog/training.js'
import { langFromPath, prefixRoute } from './langs.js'

/*
  Who is signed in, for the members area (/members).

  PLACEHOLDER until the members area is built (Task C). Today this is a demo:
  the "member" lives in this browser (localStorage), set from the demo login
  or the demo plan sign-up, and the page can switch plans to show what each
  one unlocks. Nothing here protects anything: anyone can open the browser
  tools and change it.

  With VITE_MEMBERS_API set (the Fastify server in server/), the same shape
  comes from the API instead:
    - GET {api}/me with the httpOnly session cookie answers { email, plan }
      (plan from the Stripe subscription), or 401. Asked once per page load
      and shared by every component.
    - Videos are signed Bunny Stream links that the server only hands out
      for workouts in the member's plan; the Webex room likewise. A locked
      card in the browser is only the face of that check, never the check.
*/
export const API = (import.meta.env.VITE_MEMBERS_API || '').replace(/\/$/, '')

/**
 * Where a form posts: its own address when one is set (VITE_RSVP_API and so on),
 * otherwise the members API's route, otherwise '' (demo: nothing is sent).
 */
export const endpoint = (own, path) => (own ? own.replace(/\/$/, '') : API ? `${API}${path}` : '')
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

/** Sign out. Demo: forget the member in this browser. Real: POST {api}/auth/logout ends the session, then home in the same language. */
export async function signOut() {
  if (MEMBERS_DEMO) return signOutDemo()
  await api('/auth/logout', { method: 'POST' })
  meState = { status: 'out', member: null }
  window.location.assign(prefixRoute('/', langFromPath(window.location.pathname)))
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
 * Call the members API with the session cookie. Answers { status, data }:
 * status 0 when the API cannot be reached.
 */
export async function api(path, { method = 'GET', body } = {}) {
  try {
    const res = await fetch(`${API}${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await res.json().catch(() => null)
    return { status: res.status, data }
  } catch {
    return { status: 0, data: null }
  }
}

// Real mode: one /me answer shared by every component on the page.
let meState = null
let meRequest = null
function loadMe(force = false) {
  if (meRequest && !force) return meRequest
  meRequest = api('/me').then(({ status, data }) => {
    meState =
      status === 200 && data
        ? { status: 'in', member: { email: data.email, plan: data.plan ?? null } }
        : { status: 'out', member: null }
    window.dispatchEvent(new Event(EVENT))
    return meState
  })
  return meRequest
}

/** Ask the API again who is signed in (after paying, the plan arrives a moment later). */
export function refreshMember() {
  return MEMBERS_DEMO ? Promise.resolve(null) : loadMe(true)
}

/**
 * { status: 'loading' | 'out' | 'in', member: { email, plan } | null }
 * Updates when the demo member changes anywhere on the page.
 */
export function useMember() {
  const read = useCallback(() => {
    if (!MEMBERS_DEMO) return meState ?? { status: 'loading', member: null }
    const m = readDemo()
    return { status: m ? 'in' : 'out', member: m }
  }, [])
  const [state, setState] = useState(read)

  useEffect(() => {
    const update = () => setState(read())
    window.addEventListener(EVENT, update)
    window.addEventListener('storage', update)
    if (!MEMBERS_DEMO) loadMe().then(update)
    return () => {
      window.removeEventListener(EVENT, update)
      window.removeEventListener('storage', update)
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
