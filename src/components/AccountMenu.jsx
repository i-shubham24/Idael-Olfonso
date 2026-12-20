import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router'
import { AnimatePresence, m } from 'motion/react'
import { ArrowsClockwise, Broadcast, CreditCard, Play, SignOut, User } from '@phosphor-icons/react'
import { TLink } from '../lib/transition'
import { useArea } from '../lib/i18n'
import { signOut, usePlan, useMember } from '../lib/member'

/*
  The person icon for signed in members: a small menu under the button with
  the member's plan and the places they need (workouts, live, plan), plus
  sign out. Visitors get the plain login link in Nav instead.
*/
export default function AccountMenu({ className, label }) {
  const w = useArea('members')
  const mm = w.menu
  const { member } = useMember()
  const { plan } = usePlan()
  const location = useLocation()
  const btn = useRef(null)
  const panel = useRef(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, right: 0 })

  // Close when the page changes.
  useEffect(() => setOpen(false), [location.pathname, location.hash])

  // Sit right under the button, aligned to its right edge.
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const r = btn.current.getBoundingClientRect()
      setPos({ top: r.bottom + 8, right: Math.max(8, window.innerWidth - r.right) })
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [open])

  // Escape and a click outside close it; Escape gives focus back to the button.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btn.current?.focus()
      }
    }
    const onDown = (e) => {
      if (!panel.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false)
    }
    const onScroll = () => setOpen(false)
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('wheel', onScroll, { passive: true })
    requestAnimationFrame(() => panel.current?.querySelector('a,button')?.focus({ preventScroll: true }))
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('wheel', onScroll)
    }
  }, [open])

  const item = 'flex min-h-11 items-center gap-3 rounded-[2px] px-3 text-[0.95rem] text-[#0a0a0b] transition-colors hover:bg-sand focus-visible:bg-sand outline-none'

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={className}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <User size={20} weight="fill" aria-hidden="true" />
        <span className="t-label hidden md:inline">{label}</span>
      </button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <m.div
              ref={panel}
              role="menu"
              aria-label={mm.label}
              onClick={(e) => e.target.closest('a') && setOpen(false)}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              style={{ top: pos.top, right: pos.right }}
              className="fixed z-[75] w-[min(18rem,calc(100vw-16px))] rounded-[2px] border border-[#0a0a0b]/10 bg-white p-2 text-[#0a0a0b] shadow-[0_18px_50px_-20px_rgb(10_10_11/0.45)]"
            >
              <div className="border-b border-[#0a0a0b]/10 px-3 pb-3 pt-2">
                <p className="t-label text-[#0a0a0b]/50">{mm.signedIn}</p>
                {member?.email && <p className="mt-1 truncate text-[0.9rem]">{member.email}</p>}
                <p className="mt-2 flex items-center gap-2 text-[0.9rem]">
                  <span className="h-2 w-2 shrink-0 bg-[#baff00]" aria-hidden="true" />
                  {plan ? `${mm.plan}: ${plan.name}` : mm.noPlan}
                </p>
              </div>
              <div className="grid gap-0.5 py-2">
                {plan ? (
                  <>
                    <TLink role="menuitem" to="/members#workouts" className={item}>
                      <Play size={16} weight="fill" aria-hidden="true" /> {mm.workouts}
                    </TLink>
                    {plan.live && (
                      <TLink role="menuitem" to="/live" className={item}>
                        <Broadcast size={16} aria-hidden="true" /> {mm.live}
                      </TLink>
                    )}
                    <TLink role="menuitem" to="/members#plan" className={item}>
                      <CreditCard size={16} aria-hidden="true" /> {mm.plan}
                    </TLink>
                    <TLink role="menuitem" to="/training#plans" className={item}>
                      <ArrowsClockwise size={16} aria-hidden="true" /> {mm.change}
                    </TLink>
                  </>
                ) : (
                  <TLink role="menuitem" to="/training#plans" className={item}>
                    <CreditCard size={16} aria-hidden="true" /> {mm.choose}
                  </TLink>
                )}
              </div>
              <div className="border-t border-[#0a0a0b]/10 pt-2">
                <button
                  role="menuitem"
                  type="button"
                  className={`${item} w-full text-[#0a0a0b]/70`}
                  onClick={() => {
                    setOpen(false)
                    signOut()
                  }}
                >
                  <SignOut size={16} aria-hidden="true" /> {mm.signOut}
                </button>
              </div>
            </m.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}
