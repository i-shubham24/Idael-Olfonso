/*
  The site's languages and how they map to addresses. Plain data with no
  React, so scripts/prerender.js reads the same rules as the app.

  Spanish is the default and lives at the plain addresses (/shop). The
  others get a prefix: German at /de/shop, English at /en/shop. To change the
  default, change DEFAULT_LANG: every address, hreflang and sitemap follows.
*/
export const LANGS = ['es', 'de', 'en']
export const DEFAULT_LANG = 'es'

/** Locale for Intl dates and numbers. CHF stays the currency in every language. */
export const INTL_LOCALE = { es: 'es-CH', de: 'de-CH', en: 'en-GB' }

/** Locale for prices: Swiss number style in German and English, Spanish style (47,00 CHF) in Spanish. */
export const PRICE_LOCALE = { es: 'es-CH', de: 'de-CH', en: 'en-CH' }

/** Value for <html lang> and hreflang. */
export const HREFLANG = { es: 'es', de: 'de-CH', en: 'en' }

/** Value for og:locale. */
export const OG_LOCALE = { es: 'es_ES', de: 'de_CH', en: 'en_GB' }

/** Stripe Checkout page language. */
export const STRIPE_LOCALE = { es: 'es', de: 'de', en: 'en' }

const PREFIXED = LANGS.filter((l) => l !== DEFAULT_LANG)

/** The language of an address: /de/... is German, /en/... English, anything else the default. */
export function langFromPath(pathname) {
  return PREFIXED.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`)) ?? DEFAULT_LANG
}

/** The address without the language part: /en/shop, /de/shop and /shop all give /shop. */
export function barePath(pathname) {
  const lang = langFromPath(pathname)
  return lang === DEFAULT_LANG ? pathname : pathname.slice(lang.length + 1) || '/'
}

/** A bare route in one language: ('/shop', 'de') gives /de/shop, ('/', 'en') gives /en. */
export function prefixRoute(route, lang) {
  if (lang === DEFAULT_LANG) return route
  return route === '/' ? `/${lang}` : `/${lang}${route}`
}

/** A known language, or the default. For values that come from outside (API bodies). */
export const safeLang = (lang) => (LANGS.includes(lang) ? lang : DEFAULT_LANG)
