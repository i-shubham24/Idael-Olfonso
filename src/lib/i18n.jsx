import { createContext, useCallback, useContext, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as site from '../content/site'
import es from '../content/copy/es'
import de from '../content/copy/de'
import en from '../content/copy/en'
import areas from '../content/copy/areas'
import { DEFAULT_LANG, HREFLANG, INTL_LOCALE, LANGS, barePath, langFromPath, prefixRoute } from './langs'

/*
  Three languages: Spanish (default, "tú") at the plain addresses (/shop),
  German (Swiss spelling, "du") under /de and English under /en. The rules
  live in ./langs.js. The address is the only source of the language, so
  every page in every language has its own URL for search engines, and a
  shared link always opens in the language it was shared in.

  Words live in three places:
    copy/es.js, de.js, en.js   the shell: navigation, footer, booking, legal
    copy/areas/<area>.js       one file per part of the site, { de, en, es }
    catalog/*.js               product, plan and event texts as { de, en, es }
*/
const COPY = { es, de, en }
export { LANGS, DEFAULT_LANG, langFromPath, barePath }

let current = DEFAULT_LANG
/** Language for code outside React (route transition labels, calendar files). */
export const currentLang = () => current

/** Locale for Intl date and number formatting in one language. */
export const intlLocale = (lang) => INTL_LOCALE[lang] ?? INTL_LOCALE[DEFAULT_LANG]

/** Value for hreflang and <html lang>. */
export const hreflang = (lang) => HREFLANG[lang]

/** An address inside the site in one language: ('/shop', 'en') gives /en/shop. Other addresses stay as they are. */
export function localize(to, lang) {
  if (typeof to !== 'string' || !to.startsWith('/') || to.startsWith('//') || to.startsWith('/api/') || to.startsWith('/media/')) return to
  const cut = to.search(/[?#]/)
  const path = cut < 0 ? to : to.slice(0, cut)
  const rest = cut < 0 ? '' : to.slice(cut)
  return prefixRoute(barePath(path), lang) + rest
}

/** A catalogue value in one language: plain values are the same in all. */
export function pick(value, lang) {
  if (value && typeof value === 'object' && !Array.isArray(value) && LANGS.some((l) => l in value)) {
    return value[lang] ?? value.en ?? value.de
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

const LocaleCtx = createContext({ lang: DEFAULT_LANG, setLang: () => {}, content: buildContent(DEFAULT_LANG) })

export function LocaleProvider({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const lang = langFromPath(location.pathname)
  current = lang
  const content = useMemo(() => buildContent(lang), [lang])

  // Switching language opens the same page at its address in the chosen language, keeping the scroll position.
  const setLang = (next) => {
    if (!COPY[next] || next === lang) return
    navigate(localize(location.pathname, next) + location.search + location.hash, { state: { keepScroll: window.scrollY } })
  }

  useEffect(() => {
    document.documentElement.lang = HREFLANG[lang]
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
