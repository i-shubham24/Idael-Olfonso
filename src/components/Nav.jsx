import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { AnimatePresence, m } from 'motion/react'
import { Handbag, Heart, User } from '@phosphor-icons/react'
import { TLink } from '../lib/transition'
import { LANGS, barePath, hreflang, localize, useArea, useContent, useLocale } from '../lib/i18n'
import { useMember } from '../lib/member'
import { useStore } from '../lib/store'
import Logo from './Logo'
import MobileMenu from './MobileMenu'
import AccountMenu from './AccountMenu'

/* Small square flags for the language switch (Spanish, Swiss for German, British for English). */
const FLAGS = {
  es: (
    <svg viewBox="0 0 32 32" className="h-full w-full">
      <rect width="32" height="32" fill="#AA151B" />
      <rect y="8" width="32" height="16" fill="#F1BF00" />
    </svg>
  ),
  de: (
    <svg viewBox="0 0 32 32" className="h-full w-full">
      <rect width="32" height="32" fill="#D52B1E" />
      <path d="M13 6h6v7h7v6h-7v7h-6v-7H6v-6h7z" fill="#fff" />
    </svg>
  ),
  en: (
    <svg viewBox="0 0 60 60" className="h-full w-full">
      <rect width="60" height="60" fill="#012169" />
      <path d="M0 0L60 60M60 0L0 60" stroke="#fff" strokeWidth="12" />
      <path d="M0 0L60 60M60 0L0 60" stroke="#C8102E" strokeWidth="5" />
      <path d="M30 0v60M0 30h60" stroke="#fff" strokeWidth="18" />
      <path d="M30 0v60M0 30h60" stroke="#C8102E" strokeWidth="10" />
    </svg>
  ),
}

/* One flag per language in one control, the active one in colour on a sliding block. */
export function LanguageSwitch({ className = '', id = 'nav', compact = false, short = false }) {
  const { lang, setLang } = useLocale()
  const { t } = useContent()
  const location = useLocation()
  return (
    <div className={`flex items-center gap-0.5 rounded-[2px] p-0.5 ${className}`} role="group" aria-label={t.nav.language}>
      {LANGS.map((l) => {
        const on = lang === l
        return (
          // Real links to the same page in each language, so search engines find every version.
          <a
            key={l}
            href={localize(location.pathname, l) + location.search}
            hrefLang={hreflang(l)}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
              e.preventDefault()
              setLang(l)
            }}
            aria-current={on ? 'true' : undefined}
            lang={l}
            translate="no"
            className={`relative flex items-center gap-2 rounded-[2px] transition-colors duration-300 ${short ? 'px-0.5 min-[360px]:px-1 sm:px-2' : 'px-2'} ${compact ? 'h-7' : 'h-8'} ${
              on ? 'text-ivory' : 'text-ivory/45 hover:text-ivory'
            }`}
          >
            {on && (
              <m.span
                layoutId={`lang-${id}`}
                className="absolute inset-0 rounded-[2px] bg-ivory/10"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span
              className={`relative block h-3 w-3 overflow-hidden rounded-[1px] transition-[filter,opacity] duration-300 ${on ? '' : 'opacity-60 grayscale'} ${short ? 'max-sm:hidden' : ''}`}
              aria-hidden="true"
            >
              {FLAGS[l]}
            </span>
            <span className={`t-label relative ${short ? 'max-sm:tracking-[0.06em] max-[359px]:tracking-[0.02em]' : ''}`}>{l.toUpperCase()}</span>
          </a>
        )
      })}
    </div>
  )
}

const iconBtn =
  'relative inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-[2px] px-2.5 transition-colors duration-300 hover:bg-ivory/[0.07]'

/*
  Header: the menu button and the language switch on the left
  (the five parts already sit at the bottom of every hero and in the menu),
  the OKYFIT mark in the middle, wishlist, bag and login on the right
  (the Sable pattern). No search: with a small catalogue the category tabs
  and filters in the shop find everything faster.
*/
export default function Nav() {
  const { t } = useContent()
  const { totals, wish, setOpen } = useStore()
  const bar = useRef(null)
  const progress = useRef(null)
  const [menu, setMenu] = useState(false)
  const location = useLocation()
  // Signed in, the person icon opens the account menu instead of the login.
  const signedIn = useMember().status === 'in'
  const myOkyfit = useArea('members').kicker
  const checkout = barePath(location.pathname) === '/checkout'

  // Light or dark header text, from whatever sits under the bar.
  const tone = useRef(() => {})
  tone.current = () => {
    const el = bar.current
    if (!el) return
    const y = el.offsetHeight - 20
    const hit = document.elementsFromPoint(window.innerWidth / 2, y).find((n) => !el.contains(n))
    const dark = !!hit?.closest('.on-dark')
    el.classList.toggle('on-dark', dark)
    el.dataset.tone = dark ? 'dark' : 'light'
  }

  // A plain scroll listener: a ScrollTrigger measured once goes stale when
  // the route changes the page height.
  useEffect(() => {
    const el = bar.current
    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      const isScrolled = y > 40 ? 'true' : 'false'
      if (el.dataset.scrolled !== isScrolled) el.dataset.scrolled = isScrolled
      const max = document.documentElement.scrollHeight - window.innerHeight || 1
      if (progress.current) progress.current.style.transform = `scaleX(${Math.min(1, Math.max(0, y / max))})`
      tone.current()
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  useEffect(() => {
    tone.current()
    if (progress.current) progress.current.style.transform = 'scaleX(0)'
    setMenu(false)
    const ids = [120, 600, 1400].map((ms) => setTimeout(() => tone.current(), ms))
    return () => ids.forEach(clearTimeout)
  }, [location.key])


  return (
    <>
      <a
        href="#main"
        className="t-label fixed left-4 top-3 z-[70] -translate-y-24 rounded-[2px] bg-ivory px-5 py-3 text-ink focus:translate-y-0"
      >
        {t.nav.skip}
      </a>
      <header
        ref={bar}
        data-scrolled="false"
        className="site-header group/header fixed inset-x-0 top-0 z-50 text-ivory transition-[background-color,backdrop-filter,color] duration-500 data-[scrolled=true]:bg-onyx/90 data-[scrolled=true]:backdrop-blur-md"
      >
        <div className="relative">
          <span
            ref={progress}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gold will-change-transform"
            style={{ transform: 'scaleX(0)' }}
            aria-hidden="true"
          />
          <nav className="shell grid h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 md:h-[4.5rem]" aria-label={t.nav.main}>
            <div className="flex items-center gap-0 sm:gap-2 md:gap-4">
              {checkout ? (
                <TLink to="/bag" className="t-label inline-flex h-10 items-center text-ivory/70 hover:text-ivory">
                  ← {t.routes.bag}
                </TLink>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setMenu(true)}
                    className="group -ml-2 inline-flex h-11 items-center gap-3 px-2 text-ivory"
                    aria-expanded={menu}
                    aria-controls="mobile-menu"
                  >
                    <span className="flex w-6 flex-col gap-[6px]" aria-hidden="true">
                      <span className="h-px w-full bg-current transition-transform duration-300 group-hover:translate-x-1" />
                      <span className="h-px w-full bg-current" />
                      <span className="h-px w-2/3 bg-current transition-[width] duration-300 group-hover:w-full" />
                    </span>
                    <span className="t-label hidden md:inline">{t.nav.menu}</span>
                  </button>
                  <LanguageSwitch id="header" short />
                </>
              )}
            </div>

            <TLink to="/" className="text-[0.95rem] sm:text-[1.05rem] md:text-[1.15rem]" aria-label={`OKYFIT, ${t.nav.home}`}>
              <Logo nameClass="max-[359px]:hidden" />
            </TLink>

            <div className="-mr-2.5 flex min-w-0 items-center justify-end gap-0.5 sm:gap-1">
              {!checkout && (
                <TLink to="/wishlist" className={`${iconBtn} max-sm:hidden`} aria-label={`${t.nav.wishlist}${wish.length ? `, ${wish.length}` : ''}`}>
                  <Heart size={20} weight={wish.length ? 'fill' : 'regular'} aria-hidden="true" />
                  {wish.length > 0 && <span className="tabular text-xs">{wish.length}</span>}
                </TLink>
              )}
              <button type="button" onClick={() => setOpen(true)} className={iconBtn} aria-label={t.nav.bagCount(totals.count)}>
                <Handbag size={21} aria-hidden="true" />
                <AnimatePresence>
                  {totals.count > 0 && (
                    <m.span
                      key={totals.count}
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 26 }}
                      className="bg-gold tabular absolute right-0.5 top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-[2px] px-1 text-[0.62rem] leading-none"
                    >
                      {totals.count}
                    </m.span>
                  )}
                </AnimatePresence>
              </button>
              {!checkout &&
                (signedIn ? (
                  <AccountMenu className={iconBtn} label={myOkyfit} />
                ) : (
                  <TLink to="/account" className={iconBtn} aria-label={t.nav.login}>
                    <User size={20} aria-hidden="true" />
                    <span className="t-label hidden md:inline">{t.nav.login}</span>
                  </TLink>
                ))}
            </div>
          </nav>
        </div>
      </header>
      <AnimatePresence>{menu && <MobileMenu onClose={() => setMenu(false)} />}</AnimatePresence>
    </>
  )
}
