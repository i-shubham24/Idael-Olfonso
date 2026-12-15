import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as site from '../content/site'
import de from '../content/copy/de'
import en from '../content/copy/en'
import areas from '../content/copy/areas'

/*
  Two languages for the Swiss audience: German (Swiss spelling, "du") and
  English. First visit: German when the browser asks for German, otherwise
  English. After that the visitor's own choice is remembered.

  Words live in three places:
    copy/de.js, copy/en.js     the shell: navigation, footer, booking, legal
    copy/areas/<area>.js       one file per part of the site, { de, en }
    catalog/*.js               product, plan and event texts as { de, en }
*/
const COPY = { de, en }
export const LANGS = ['de', 'en']
const KEY = 'okyfit-lang'

let current = 'de'
/** Language for code outside React (route transition labels, calendar files). */
export const currentLang = () => current

function initialLang() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved && COPY[saved]) return saved
  } catch {
    /* storage blocked */
  }
  const asked = (navigator.languages?.length ? navigator.languages : [navigator.language || '']).join(',')
  return /(^|,)de\b/i.test(asked) ? 'de' : 'en'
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
  const [lang, setLangState] = useState(initialLang)
  current = lang
  const content = useMemo(() => buildContent(lang), [lang])

  const setLang = (next) => {
    if (!COPY[next]) return
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* storage blocked */
    }
    setLangState(next)
  }

  useEffect(() => {
    document.documentElement.lang = lang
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
