import { createContext, useCallback, useContext, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as site from '../content/site'
import de from '../content/copy/de'
import en from '../content/copy/en'
import areas from '../content/copy/areas'

/*
  Two languages for the Swiss audience: German (Swiss spelling, "du") at the
  plain addresses (/shop) and English under /en (/en/shop). The address is
  the only source of the language, so every page in both languages has its
  own URL for search engines, and a shared link always opens in the language
  it was shared in.

  Words live in three places:
    copy/de.js, copy/en.js     the shell: navigation, footer, booking, legal
    copy/areas/<area>.js       one file per part of the site, { de, en }
    catalog/*.js               product, plan and event texts as { de, en }
*/
const COPY = { de, en }
export const LANGS = ['de', 'en']

let current = 'de'
/** Language for code outside React (route transition labels, calendar files). */
export const currentLang = () => current

/** 'en' for /en and /en/..., otherwise 'de'. */
export const langFromPath = (pathname) => (pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'de')

/** The address without the language part: /en/shop and /shop both give /shop. */
export const barePath = (pathname) => (langFromPath(pathname) === 'en' ? pathname.slice(3) || '/' : pathname)

/** An address inside the site in one language: ('/shop', 'en') gives /en/shop. Other addresses stay as they are. */
export function localize(to, lang) {
  if (typeof to !== 'string' || !to.startsWith('/') || to.startsWith('//') || to.startsWith('/api/') || to.startsWith('/media/')) return to
  const cut = to.search(/[?#]/)
  const path = cut < 0 ? to : to.slice(0, cut)
  const rest = cut < 0 ? '' : to.slice(cut)
  const bare = barePath(path)
  if (lang !== 'en') return bare + rest
  return (bare === '/' ? '/en' : `/en${bare}`) + rest
}

/** A catalogue value in one language: plain values are the same in both. */
export function pick(value, lang) {
  if (value && typeof value === 'object' && !Array.isArray(value) && ('de' in value || 'en' in value)) {
    return value[lang] ?? value.de
  }
  return value
}

/** Shared data merged with the words of one language. */
export function buildContent(lang) {
  const t = COPY[lang]
  return {
    lang,
    t,
    brand: { ...site.brand, ...t.brand, short: 'OKY' },
    contact: site.contact,
    media: site.media,
    videos: site.videos,
    shop: site.shop,
    // Older components (booking, newsletter) read these two.
    images: { host: site.media.idaelSmile, closing: site.media.classDance },
    sessionTypes: site.sessionTypes.map((s) => ({
      ...s,
      ...t.booking.types[s.id],
      places: s.places.map((id) => ({ id, label: t.booking.places[id] })),
    })),
  }
}

const LocaleCtx = createContext({ lang: 'de', setLang: () => {}, content: buildContent('de') })

export function LocaleProvider({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const lang = langFromPath(location.pathname)
  current = lang
  const content = useMemo(() => buildContent(lang), [lang])

  // Switching language opens the same page at its address in the other language, keeping the scroll position.
  const setLang = (next) => {
    if (!COPY[next] || next === lang) return
    navigate(localize(location.pathname, next) + location.search + location.hash, { state: { keepScroll: window.scrollY } })
  }

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'de-CH'
    document.querySelector('meta[name="description"]')?.setAttribute('content', COPY[lang].meta.description)
    // Text length changes move every scroll trigger; measure again once the new words are in.
    const id = requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => cancelAnimationFrame(id)
  }, [lang])

  return <LocaleCtx.Provider value={{ lang, setLang, content }}>{children}</LocaleCtx.Provider>
}

export function useLocale() {
  const { lang, setLang } = useContext(LocaleCtx)
  return { lang, setLang }
}

/** Everything a component needs to render in the current language. */
export function useContent() {
  return useContext(LocaleCtx).content
}

/** The words of one area (shop, checkout, training ...) in the current language. */
export function useArea(name) {
  const { lang } = useContext(LocaleCtx)
  return areas[name][lang]
}

/** Returns L(value): a catalogue value ({ de, en } or plain) in the current language. */
export function useL() {
  const { lang } = useContext(LocaleCtx)
  return useCallback((value) => pick(value, lang), [lang])
}

/** Turns an address inside the site into the current language's address. */
export function useLocalize() {
  const { lang } = useContext(LocaleCtx)
  return useCallback((to) => localize(to, lang), [lang])
}

/** The current address without the language part, for checks like "is this the checkout?". */
export function useBarePath() {
  return barePath(useLocation().pathname)
}
