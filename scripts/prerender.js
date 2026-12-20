/**
 * Build step after `vite build`: one crawler ready HTML file per route.
 *
 * Every page of the OKYFIT site gets its own dist/<route>/index.html with
 * title, description, canonical, link previews, Schema.org JSON-LD and a
 * small <noscript> text, so search engines and link previews see the
 * right page without running the app. Products, programs, events and
 * coaches come from the catalogue in src/content/catalog, so a new item
 * gets its page, sitemap entry and Google Merchant entry on the next build.
 *
 * Also writes dist/sitemap.xml, dist/robots.txt and the Google Merchant
 * feed (dist/google-merchant.xml and dist/feeds/google-merchant.xml).
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { brand, contact, shop } from '../src/content/site.js'
import { products, colours, isBuyable } from '../src/content/catalog/products.js'
import { plans, programs, trialDays } from '../src/content/catalog/training.js'
import { events, coaches } from '../src/content/catalog/community.js'
import trainingCopy from '../src/content/copy/areas/training.js'
import liveCopy from '../src/content/copy/areas/live.js'
import { liveSessions } from '../src/content/catalog/live.js'
import { DEFAULT_LANG, HREFLANG, LANGS, OG_LOCALE, prefixRoute } from '../src/lib/langs.js'

const __filename = fileURLToPath(import.meta.url)
const ROOT_DIR = path.resolve(path.dirname(__filename), '..')
const DIST_DIR = path.resolve(ROOT_DIR, 'dist')

// PLACEHOLDER until the domain is confirmed. Kept in step with VITE_SITE_URL.
const BASE_URL = (process.env.VITE_SITE_URL || readEnv('VITE_SITE_URL') || 'https://www.okyfit.com').replace(/\/$/, '')

function readEnv(key) {
  try {
    const line = fs
      .readFileSync(path.join(ROOT_DIR, '.env'), 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith(`${key}=`))
    return line ? line.slice(key.length + 1).trim() : ''
  } catch {
    return ''
  }
}

const abs = (p) => (p.startsWith('http') ? p : `${BASE_URL}${p}`)
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const de = (v) => (v && typeof v === 'object' ? v.de : v)
const en = (v) => (v && typeof v === 'object' ? v.en : v)
/** A catalogue value in one language, like pick() in src/lib/i18n.jsx. */
const inLangOf = (lang) => (v) => (v && typeof v === 'object' && !Array.isArray(v) ? (v[lang] ?? v.en ?? v.de) : v)
const DEFAULT_IMAGE = '/media/okyfit/class-dance.jpg'

const ORG = {
  '@type': 'Organization',
  '@id': `${BASE_URL}/#organization`,
  name: brand.name,
  slogan: 'Stronger together',
  url: `${BASE_URL}/`,
  logo: `${BASE_URL}/favicon.svg`,
  email: contact.email,
  address: { '@type': 'PostalAddress', addressLocality: 'Adliswil', postalCode: '8134', addressCountry: 'CH' },
  sameAs: [contact.instagram],
  founder: { '@id': `${BASE_URL}/coaches/idael-alfonso#person` },
  description: 'OKYFIT ist die Fitness Community von Personal Trainer Idael Alfonso aus Adliswil: Online Training mit drei Plänen, Live Workouts, Events in Adliswil und Zürich, Sportbekleidung und ein Netzwerk von Coaches.',
  areaServed: { '@type': 'Country', name: 'Schweiz' },
  knowsLanguage: ['de', 'en', 'es'],
  contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: contact.email, availableLanguage: ['German', 'English', 'Spanish'] },
}

/* The training questions, per language, for the FAQ rich result and for answer engines. */
const FAQ = trainingCopy.de.faq.items
const faqSchema = (lang) => ({
  '@type': 'FAQPage',
  mainEntity: trainingCopy[lang].faq.items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
})

/* Swiss local time to an ISO date with offset (winter +01:00, summer +02:00, close enough for listings). */
function zurich(local) {
  const month = Number(local.slice(5, 7))
  return `${local}:00${month >= 4 && month <= 10 ? '+02:00' : '+01:00'}`
}

/* Prices hold until the end of next year; shipping is the cheapest Swiss Post option from the shop settings. */
const PRICE_VALID_UNTIL = `${new Date().getFullYear() + 1}-12-31`
const economy = shop.delivery.find((d) => d.id === 'economy') || shop.delivery[0]
const SHIPPING = {
  '@type': 'OfferShippingDetails',
  shippingDestination: { '@type': 'DefinedRegion', addressCountry: ['CH', 'LI'] },
  shippingRate: { '@type': 'MonetaryAmount', value: economy.price.toFixed(2), currency: 'CHF' },
  deliveryTime: {
    '@type': 'ShippingDeliveryTime',
    handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
    transitTime: { '@type': 'QuantitativeValue', minValue: economy.days[0], maxValue: economy.days[1], unitCode: 'DAY' },
  },
}

/* Spanish lives at /, German at /de, English at /en (src/lib/langs.js). Each gets its own address, so search engines index all three. */
const prefix = (lang, route) => prefixRoute(route, lang)

function crumbs(list, lang) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', '/'], ...list].map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(prefix(lang, url)) })),
  }
}

function page(route, { title, description, image = DEFAULT_IMAGE, trail = [], schemas = [], text = '', index = true }) {
  return { route, title, description, image, trail, schemas, text, index }
}

/* Fixed words of the prerendered pages, per language. */
const W = {
  es: {
    liveTitle: 'OKYFIT Live | Entrenos en directo por Webex',
    liveDesc: 'Todas las fechas en las que Idael Alfonso entrena en directo por Webex, en hora suiza. Incluido en Elevate y Peak.',
    homeDesc: 'OKYFIT es la comunidad fitness de Idael Alfonso: entrenamiento online, workouts en directo, eventos en Zúrich y ropa deportiva. Pruébalo gratis 7 días.',
    pillars: {
      team: 'Entrena online y en persona, con gente que te impulsa.',
      training: 'Tres planes, cinco estilos de workout, en directo cada dos semanas.',
      events: 'Retos, quedadas y noches en las que todo el equipo se junta.',
      shop: 'Ropa deportiva, usada y probada por el equipo.',
      coaches: 'Coaches elegidos a mano, con el fundador Idael Alfonso al frente.',
    },
    teamTitle: 'OKYFIT Team | Entrena online y en persona',
    teamDesc: 'La comunidad OKYFIT: entrena online, únete a las sesiones en directo y suda en equipo en Adliswil y Zúrich.',
    trial: `Pruébalo gratis ${trialDays} días`,
    trainingTitle: `OKYFIT Training | Planes y workouts, ${trialDays} días gratis`,
    trainingDesc: `Ignite, Elevate y Peak: workouts de HIIT a Latin Dance, sesiones en directo cada dos semanas. ${trialDays} días gratis, cancelas cuando quieras.`,
    perMonth: 'al mes',
    min: 'min',
    minutes: 'minutos',
    questions: 'Preguntas',
    eventsTitle: 'OKYFIT Events | Retos, quedadas y noches',
    eventsDesc: 'Retos, workouts al aire libre y noches de Latin Dance con la comunidad OKYFIT en Adliswil y Zúrich.',
    shopTitle: 'OKYFIT Shop | Ropa deportiva y accesorios',
    shopDesc: 'Leggings, sujetadores deportivos, tops y ropa de equipo de OKYFIT. Envío a toda Suiza, gratis desde CHF 100, 30 días para devolver.',
    coachesTitle: 'OKYFIT Coaches | Red de coaches',
    coachesDesc: 'Los coaches de OKYFIT, con el fundador Idael Alfonso al frente. ¿Eres coach? Únete a la red.',
    apply: 'Hazte coach',
    applyDesc: '¿Eres coach y quieres formar parte de OKYFIT? Cuéntanos sobre ti.',
    about: 'Sobre OKYFIT',
    aboutCrumb: 'Nosotros',
    aboutDesc: 'Cómo el entrenamiento de Idael Alfonso se convirtió en la comunidad OKYFIT: Team, Training, Events, Shop y Coaches.',
    contact: 'Contacto',
    contactDesc: `Escríbenos o reserva una llamada gratis con un coach. ${contact.email}`,
    privacy: ['Privacidad', 'Cómo trata OKYFIT los datos personales, según la LPD suiza y el RGPD.'],
    imprint: ['Aviso legal', 'Aviso legal de OKYFIT.'],
    terms: ['Condiciones', 'Condiciones generales de la tienda, los planes y los eventos de OKYFIT.'],
    shipping: ['Envíos y devoluciones', 'Envío con Swiss Post a toda Suiza y Liechtenstein, gratis desde CHF 100. 30 días para devolver.'],
    shippingCrumb: 'Envíos',
    bag: ['Cesta', 'Tu cesta en OKYFIT.'],
    wishlist: ['Lista de deseos', 'Tu lista de deseos en OKYFIT.'],
    checkout: ['Caja', 'Paga de forma segura con TWINT, tarjeta, Apple Pay o Google Pay.'],
    account: ['Acceso', 'Acceso para miembros.'],
    members: ['Mi OKYFIT', 'Área de miembros de OKYFIT.'],
  },
  de: {
    liveTitle: 'OKYFIT Live | Livetrainings auf Webex',
    liveDesc: 'Alle Termine, an denen Idael Alfonso live auf Webex trainiert, in Schweizer Zeit. In Elevate und Peak inklusive.',
    homeDesc: 'OKYFIT ist die Fitness Community von Idael Alfonso: Online Training, Live Workouts, Events in Zürich und Sportbekleidung. 7 Tage gratis testen.',
    pillars: {
      team: 'Online und vor Ort trainieren, mit Menschen, die dich mitziehen.',
      training: 'Drei Pläne, fünf Workout Stile, live alle zwei Wochen.',
      events: 'Challenges, Meetups und Abende, an denen alle zusammenkommen.',
      shop: 'Sportbekleidung, getragen und getestet vom Team.',
      coaches: 'Handverlesene Trainer, angeführt von Gründer Idael Alfonso.',
    },
    teamTitle: 'OKYFIT Team | Online und vor Ort trainieren',
    teamDesc: 'Die OKYFIT Community: online trainieren, live dabei sein und in Adliswil und Zürich gemeinsam schwitzen.',
    trial: `${trialDays} Tage gratis testen`,
    trainingTitle: `OKYFIT Training | Pläne und Workouts, ${trialDays} Tage gratis`,
    trainingDesc: `Ignite, Elevate und Peak: Workouts von HIIT bis Latin Dance, Live Trainings alle zwei Wochen. ${trialDays} Tage gratis, monatlich kündbar.`,
    perMonth: 'pro Monat',
    min: 'Min.',
    minutes: 'Minuten',
    questions: 'Fragen',
    eventsTitle: 'OKYFIT Events | Challenges, Meetups und Abende',
    eventsDesc: 'Challenges, Outdoor Workouts und Latin Dance Abende mit der OKYFIT Community in Adliswil und Zürich.',
    shopTitle: 'OKYFIT Shop | Sportbekleidung und Zubehör',
    shopDesc: 'Leggings, Sport BH, Tops und Teamwear von OKYFIT. Versand in der ganzen Schweiz, ab CHF 100 gratis, 30 Tage Rückgabe.',
    coachesTitle: 'OKYFIT Coaches | Trainer Netzwerk',
    coachesDesc: 'Die Coaches von OKYFIT, angeführt von Gründer Idael Alfonso. Trainer? Bewirb dich für das Netzwerk.',
    apply: 'Coach werden',
    applyDesc: 'Du bist Trainerin oder Trainer und willst Teil von OKYFIT werden? Erzähl uns von dir.',
    about: 'Über OKYFIT',
    aboutCrumb: 'Über uns',
    aboutDesc: 'Wie aus dem Training von Idael Alfonso die OKYFIT Community wurde: Team, Training, Events, Shop und Coaches.',
    contact: 'Kontakt',
    contactDesc: `Schreib uns oder buche ein kostenloses Gespräch mit einem Coach. ${contact.email}`,
    privacy: ['Datenschutz', 'Wie OKYFIT personenbezogene Daten bearbeitet, nach Schweizer DSG und DSGVO.'],
    imprint: ['Impressum', 'Impressum von OKYFIT.'],
    terms: ['AGB', 'Allgemeine Geschäftsbedingungen für den OKYFIT Shop, Pläne und Events.'],
    shipping: ['Versand und Rückgabe', 'Versand mit der Post in der ganzen Schweiz und Liechtenstein, ab CHF 100 gratis. 30 Tage Rückgabe.'],
    shippingCrumb: 'Versand',
    bag: ['Warenkorb', 'Dein Warenkorb bei OKYFIT.'],
    wishlist: ['Merkliste', 'Deine Merkliste bei OKYFIT.'],
    checkout: ['Kasse', 'Sicher bezahlen mit TWINT, Karte, Apple Pay oder Google Pay.'],
    account: ['Login', 'Login für Mitglieder.'],
    members: ['Mein OKYFIT', 'Mitgliederbereich von OKYFIT.'],
  },
  en: {
    liveTitle: 'OKYFIT Live | Live training on Webex',
    liveDesc: 'Every date when Idael Alfonso trains live on Webex, in Swiss time. Included in Elevate and Peak.',
    homeDesc: "OKYFIT is Idael Alfonso's fitness community: online training, live workouts, events in Zurich and sportswear. Try it free for 7 days.",
    pillars: {
      team: 'Train online and in person, with people who keep you going.',
      training: 'Three plans, five workout styles, live every two weeks.',
      events: 'Challenges, meetups and evenings where everyone comes together.',
      shop: 'Sportswear, worn and tested by the team.',
      coaches: 'Hand-picked coaches, led by founder Idael Alfonso.',
    },
    teamTitle: 'OKYFIT Team | Train online and in person',
    teamDesc: 'The OKYFIT community: train online, join live sessions and sweat together in Adliswil and Zurich.',
    trial: `Try it free for ${trialDays} days`,
    trainingTitle: `OKYFIT Training | Plans and workouts, ${trialDays} days free`,
    trainingDesc: `Ignite, Elevate and Peak: workouts from HIIT to Latin Dance, live sessions every two weeks. ${trialDays} days free, cancel monthly.`,
    perMonth: 'per month',
    min: 'min',
    minutes: 'minutes',
    questions: 'Questions',
    eventsTitle: 'OKYFIT Events | Challenges, meetups and evenings',
    eventsDesc: 'Challenges, outdoor workouts and Latin Dance nights with the OKYFIT community in Adliswil and Zurich.',
    shopTitle: 'OKYFIT Shop | Sportswear and accessories',
    shopDesc: 'Leggings, sports bras, tops and teamwear by OKYFIT. Shipping across Switzerland, free from CHF 100, 30-day returns.',
    coachesTitle: 'OKYFIT Coaches | Coach network',
    coachesDesc: 'The coaches of OKYFIT, led by founder Idael Alfonso. A coach yourself? Apply to join the network.',
    apply: 'Become a coach',
    applyDesc: 'You are a coach and want to be part of OKYFIT? Tell us about yourself.',
    about: 'About OKYFIT',
    aboutCrumb: 'About',
    aboutDesc: "How Idael Alfonso's training became the OKYFIT community: Team, Training, Events, Shop and Coaches.",
    contact: 'Contact',
    contactDesc: `Write to us or book a free call with a coach. ${contact.email}`,
    privacy: ['Privacy', 'How OKYFIT handles personal data, under the Swiss FADP and the GDPR.'],
    imprint: ['Imprint', 'Legal notice of OKYFIT.'],
    terms: ['Terms', 'Terms and conditions for the OKYFIT shop, plans and events.'],
    shipping: ['Shipping and returns', 'Shipping by Swiss Post across Switzerland and Liechtenstein, free from CHF 100. 30-day returns.'],
    shippingCrumb: 'Shipping',
    bag: ['Bag', 'Your bag at OKYFIT.'],
    wishlist: ['Wishlist', 'Your wishlist at OKYFIT.'],
    checkout: ['Checkout', 'Pay securely with TWINT, card, Apple Pay or Google Pay.'],
    account: ['Login', 'Member login.'],
    members: ['My OKYFIT', 'OKYFIT members area.'],
  },
}
// German texts, also used by llms.txt.
const pillarText = W.de.pillars

/* ---------- the routes, built once per language ---------- */
function routes(lang) {
  const w = W[lang]
  const L = inLangOf(lang)
  const P = (route) => prefix(lang, route)
  const inLang = HREFLANG[lang]
  return [
    page('/', {
      title: 'OKYFIT | Stronger together',
      description: w.homeDesc,
      schemas: [ORG, { '@type': 'WebSite', '@id': `${BASE_URL}/#website`, name: brand.name, url: `${BASE_URL}/`, inLanguage: LANGS.map((l) => HREFLANG[l]), publisher: { '@id': ORG['@id'] } }],
      text: `<h1>OKYFIT. Stronger together.</h1><ul>${Object.entries(w.pillars)
        .map(([k, v]) => `<li><a href="${P(`/${k}`)}">OKYFIT ${k[0].toUpperCase() + k.slice(1)}</a>: ${esc(v)}</li>`)
        .join('')}</ul>`,
    }),
    page('/team', {
      title: w.teamTitle,
      description: w.teamDesc,
      image: '/media/okyfit/class-arms-up.jpg',
      trail: [['Team', '/team']],
      text: `<h1>OKYFIT Team</h1><p>${esc(w.pillars.team)}</p><p><a href="${P('/training')}#plans">${esc(w.trial)}</a></p>`,
    }),
    page('/training', {
      title: w.trainingTitle,
      description: w.trainingDesc,
      image: '/media/okyfit/class-stretch.jpg',
      trail: [['Training', '/training']],
      schemas: [
        faqSchema(lang),
        ...plans.map((p) => ({
          '@type': 'Offer',
          name: `OKYFIT ${p.name}`,
          description: L(p.tagline),
          price: p.price.toFixed(2),
          priceCurrency: 'CHF',
          url: abs(P(`/checkout/plan/${p.id}`)),
          seller: { '@id': ORG['@id'] },
          priceSpecification: { '@type': 'UnitPriceSpecification', price: p.price.toFixed(2), priceCurrency: 'CHF', billingDuration: 'P1M' },
        })),
      ],
      text: `<h1>OKYFIT Training</h1><ul>${plans.map((p) => `<li>${p.name}: CHF ${p.price} ${w.perMonth}</li>`).join('')}</ul><ul>${programs
        .map((p) => `<li><a href="${P(`/training/${p.slug}`)}">${esc(p.name)}</a>, ${p.minutes} ${w.min}</li>`)
        .join('')}</ul><h2>${w.questions}</h2><dl>${trainingCopy[lang].faq.items.map((f) => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join('')}</dl>`,
    }),
    ...programs.map((p) =>
      page(`/training/${p.slug}`, {
        title: `${p.name} | OKYFIT Training`,
        description: L(p.summary),
        image: p.photo || p.image,
        trail: [['Training', '/training'], [p.name, `/training/${p.slug}`]],
        schemas: [
          {
            '@type': 'ExercisePlan',
            name: p.name,
            description: L(p.summary),
            inLanguage: inLang,
            activityDuration: `PT${p.minutes}M`,
            exerciseType: p.family,
            provider: { '@id': ORG['@id'] },
          },
        ],
        text: `<h1>${esc(p.name)}</h1><p>${esc(L(p.summary))}</p><p>${p.minutes} ${w.minutes}</p>`,
      }),
    ),
    page('/events', {
      title: w.eventsTitle,
      description: w.eventsDesc,
      image: '/media/okyfit/class-dance.jpg',
      trail: [['Events', '/events']],
      text: `<h1>OKYFIT Events</h1><ul>${events.map((e) => `<li><a href="${P(`/events/${e.slug}`)}">${esc(L(e.name))}</a>, ${e.start.slice(0, 10)}, ${esc(e.city)}</li>`).join('')}</ul>`,
    }),
    ...events.map((e) =>
      page(`/events/${e.slug}`, {
        title: `${L(e.name)} | OKYFIT Events`,
        description: L(e.summary),
        image: e.image,
        trail: [['Events', '/events'], [L(e.name), `/events/${e.slug}`]],
        schemas: [
          {
            '@type': 'Event',
            name: L(e.name),
            description: L(e.summary),
            inLanguage: inLang,
            startDate: zurich(e.start),
            endDate: e.end ? zurich(e.end) : undefined,
            eventStatus: 'https://schema.org/EventScheduled',
            eventAttendanceMode: /online/i.test(de(e.place)) ? 'https://schema.org/MixedEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode',
            location: { '@type': 'Place', name: L(e.place), address: { '@type': 'PostalAddress', addressLocality: e.city, addressCountry: 'CH' } },
            image: [abs(e.image)],
            organizer: { '@id': ORG['@id'] },
            offers: {
              '@type': 'Offer',
              price: (e.price || 0).toFixed(2),
              priceCurrency: 'CHF',
              availability: e.capacity - e.taken > 0 ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
              url: abs(P(`/events/${e.slug}`)),
            },
          },
        ],
        text: `<h1>${esc(L(e.name))}</h1><p>${esc(L(e.summary))}</p>`,
      }),
    ),
    page('/shop', {
      title: w.shopTitle,
      description: w.shopDesc,
      image: '/media/okyfit/shop-set-model.jpg',
      trail: [['Shop', '/shop']],
      schemas: [
        {
          '@type': 'ItemList',
          itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(P(`/shop/${p.slug}`)), name: p.name })),
        },
      ],
      text: `<h1>OKYFIT Shop</h1><ul>${products.map((p) => `<li><a href="${P(`/shop/${p.slug}`)}">${esc(p.name)}</a>${p.price ? `, CHF ${p.price}` : ''}</li>`).join('')}</ul>`,
    }),
    ...products.map((p) =>
      page(`/shop/${p.slug}`, {
        title: `${p.name} | OKYFIT Shop`,
        description: `${L(p.tagline)} ${p.price ? `CHF ${p.price}.` : ''}`.trim(),
        image: p.images[0],
        trail: [['Shop', '/shop'], [p.name, `/shop/${p.slug}`]],
        schemas: [
          {
            '@type': 'Product',
            name: p.name,
            sku: p.sku,
            mpn: p.sku,
            description: L(p.text),
            image: p.images.map(abs),
            brand: { '@type': 'Brand', name: brand.name },
            color: p.colours.map((c) => colours[c]?.name?.en || c).join(', '),
            material: en(p.fabric),
            offers: p.price
              ? {
                  '@type': 'Offer',
                  price: p.price.toFixed(2),
                  priceCurrency: 'CHF',
                  availability: isBuyable(p) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
                  itemCondition: 'https://schema.org/NewCondition',
                  priceValidUntil: PRICE_VALID_UNTIL,
                  url: abs(P(`/shop/${p.slug}`)),
                  seller: { '@id': ORG['@id'] },
                  shippingDetails: SHIPPING,
                  hasMerchantReturnPolicy: {
                    '@type': 'MerchantReturnPolicy',
                    applicableCountry: 'CH',
                    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                    merchantReturnDays: shop.returnDays,
                    returnMethod: 'https://schema.org/ReturnByMail',
                  },
                }
              : undefined,
          },
        ],
        text: `<h1>${esc(p.name)}</h1><p>${esc(L(p.text))}</p>${p.price ? `<p>CHF ${p.price}</p>` : ''}`,
      }),
    ),
    page('/coaches', {
      title: w.coachesTitle,
      description: w.coachesDesc,
      image: '/media/okyfit/idael-tracksuit-laugh.jpg',
      trail: [['Coaches', '/coaches']],
      text: `<h1>OKYFIT Coaches</h1><ul>${coaches.map((c) => `<li><a href="${P(`/coaches/${c.slug}`)}">${esc(c.name)}</a></li>`).join('')}</ul><p><a href="${P('/coaches/apply')}">${w.apply}</a></p>`,
    }),
    ...coaches.map((c) =>
      page(`/coaches/${c.slug}`, {
        title: `${c.name} | OKYFIT Coaches`,
        description: `${L(c.role)}. ${c.specialities.join(', ')}. ${c.city}.`,
        image: c.portrait,
        trail: [['Coaches', '/coaches'], [c.name, `/coaches/${c.slug}`]],
        schemas: [
          {
            '@type': 'Person',
            '@id': `${BASE_URL}/coaches/${c.slug}#person`,
            name: c.name,
            jobTitle: en(c.role),
            image: abs(c.portrait),
            knowsAbout: c.specialities,
            worksFor: { '@id': ORG['@id'] },
            sameAs: [c.instagram].filter(Boolean),
          },
        ],
        text: `<h1>${esc(c.name)}</h1><p>${esc(L(c.role))}</p>`,
      }),
    ),
    page('/coaches/apply', {
      title: `${w.apply} | OKYFIT Coaches`,
      description: w.applyDesc,
      image: '/media/okyfit/idael-kettlebell.jpg',
      trail: [['Coaches', '/coaches'], [w.apply, '/coaches/apply']],
      text: `<h1>${w.apply}</h1>`,
    }),
    page('/live', {
      title: w.liveTitle,
      description: w.liveDesc,
      image: '/media/okyfit/idael-mat.jpg',
      trail: [['Training', '/training'], ['Live', '/live']],
      // One Event per session that has not started yet, online on Webex.
      schemas: liveSessions
        .filter((x) => Date.parse(zurich(x.start)) > Date.now())
        .map((x) => {
          const name = `OKYFIT Live: ${L(x.title) || liveCopy[lang].types[x.type]}`
          const end = new Date(Date.parse(zurich(x.start)) + x.minutes * 60000)
          return {
            '@type': 'Event',
            name,
            startDate: zurich(x.start),
            endDate: zurich(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich', dateStyle: 'short', timeStyle: 'short' }).format(end).replace(' ', 'T')),
            eventStatus: 'https://schema.org/EventScheduled',
            eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
            location: { '@type': 'VirtualLocation', url: abs(P('/live')) },
            organizer: { '@id': ORG['@id'] },
            performer: { '@type': 'Person', name: brand.founder },
            inLanguage: inLang,
          }
        }),
      text: `<h1>OKYFIT Live</h1><p>${esc(w.liveDesc)}</p><ul>${liveSessions
        .map((x) => `<li>${x.start.replace('T', ' ')}, ${x.minutes} ${w.min}: ${esc(liveCopy[lang].types[x.type])}</li>`)
        .join('')}</ul>`,
    }),
    page('/about', {
      title: `${w.about} | Stronger together`,
      description: w.aboutDesc,
      image: '/media/okyfit/idael-tracksuit-portrait.jpg',
      trail: [[w.aboutCrumb, '/about']],
      schemas: [ORG],
      text: `<h1>${w.about}</h1>`,
    }),
    page('/contact', {
      title: `${w.contact} | OKYFIT`,
      description: w.contactDesc,
      image: '/media/okyfit/idael-tracksuit-laugh.jpg',
      trail: [[w.contact, '/contact']],
      text: `<h1>${w.contact}</h1><p><a href="mailto:${contact.email}">${contact.email}</a></p>`,
    }),
    ...['privacy', 'imprint', 'terms', 'shipping'].map((k) =>
      page(`/${k}`, {
        title: `${w[k][0]} | OKYFIT`,
        description: w[k][1],
        trail: [[k === 'shipping' ? w.shippingCrumb : w[k][0], `/${k}`]],
        text: `<h1>${w[k][0]}</h1>`,
      }),
    ),
    // Private pages: own title, but kept out of search and the sitemap.
    ...['bag', 'wishlist', 'checkout', 'account', 'members'].map((k) => page(`/${k}`, { title: `${w[k][0]} | OKYFIT`, description: w[k][1], index: false })),
  ].map((r) => ({ ...r, lang, base: r.route, route: P(r.route) }))
}

const ROUTES = LANGS.flatMap(routes)

/* ---------- writing ---------- */

function setMeta(html, r) {
  const url = `${BASE_URL}${r.route === '/' ? '/' : r.route}`
  const title = esc(r.title)
  const desc = esc(r.description)
  const image = abs(r.image)
  const swap = (re, tag) => (re.test(html) ? (html = html.replace(re, tag)) : (html = html.replace('</head>', `    ${tag}\n  </head>`)))
  swap(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`)
  swap(/<meta\s+name="description"[\s\S]*?\/>/i, `<meta name="description" content="${desc}" />`)
  swap(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${url}" />`)
  swap(/<meta\s+property="og:title"[^>]*>/i, `<meta property="og:title" content="${title}" />`)
  swap(/<meta\s+property="og:description"[\s\S]*?\/>/i, `<meta property="og:description" content="${desc}" />`)
  swap(/<meta\s+property="og:image:alt"[^>]*>/i, `<meta property="og:image:alt" content="${title}" />`)
  swap(/<meta\s+property="og:url"[^>]*>/i, `<meta property="og:url" content="${url}" />`)
  swap(/<meta\s+property="og:image"\s[^>]*>/i, `<meta property="og:image" content="${image}" />`)
  if (r.route.startsWith('/shop/')) html = html.replace('<meta property="og:type" content="website" />', '<meta property="og:type" content="product" />')
  if (!r.index) html = html.replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, follow" />')

  // Language of the page, and the address of the same page in the other languages.
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${HREFLANG[r.lang]}"`)
  html = html.replace(/\s*<meta property="og:locale(?::alternate)?" content="[^"]*" \/>/g, '')
  const locales = [`<meta property="og:locale" content="${OG_LOCALE[r.lang]}" />`, ...LANGS.filter((l) => l !== r.lang).map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALE[l]}" />`)]
  html = html.replace('</head>', `    ${locales.join('\n    ')}\n  </head>`)
  if (r.index) {
    const alt = LANGS.map((l) => `<link rel="alternate" hreflang="${HREFLANG[l]}" href="${abs(prefix(l, r.base))}" />`)
    alt.push(`<link rel="alternate" hreflang="x-default" href="${abs(prefix(DEFAULT_LANG, r.base))}" />`)
    html = html.replace('</head>', `    ${alt.join('\n    ')}\n  </head>`)
  }

  const graph = { '@context': 'https://schema.org', '@graph': [crumbs(r.trail, r.lang), ...r.schemas].map(strip) }
  const ld = `<script type="application/ld+json">\n${JSON.stringify(graph, null, 2).replace(/</g, '\\u003c')}\n    </script>`
  html = /<script type="application\/ld\+json">[\s\S]*?<\/script>/i.test(html)
    ? html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/i, ld)
    : html.replace('</head>', `    ${ld}\n  </head>`)

  if (r.text) html = html.replace('<div id="root"></div>', `<div id="root"><noscript><main>${r.text}</main></noscript></div>`)
  return html
}

/* Drops undefined fields so the JSON-LD stays clean. */
function strip(o) {
  return JSON.parse(JSON.stringify(o))
}

function sitemap() {
  const today = new Date().toISOString().slice(0, 10)
  const urls = ROUTES.filter((r) => r.index).map((r) => {
    const priority = r.base === '/' ? '1.0' : r.base.split('/').length === 2 ? '0.8' : '0.6'
    const alt = [...LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${abs(prefix(l, r.base))}"/>`), `<xhtml:link rel="alternate" hreflang="x-default" href="${abs(prefix(DEFAULT_LANG, r.base))}"/>`].join('')
    return `  <url><loc>${abs(r.route)}</loc>${alt}<lastmod>${today}</lastmod><priority>${priority}</priority></url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`
}

/*
  Search engines and AI assistants are welcome on every public page; the
  private ones (bag, checkout, login, the API) stay out for everyone.
*/
function robots() {
  const closed = [...LANGS.flatMap((l) => ['/checkout', '/bag', '/wishlist', '/account', '/members'].map((r) => prefix(l, r))), '/api/']
  const block = (agent) => `User-agent: ${agent}\nAllow: /\n${closed.map((c) => `Disallow: ${c}`).join('\n')}\n`
  const ai = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot']
  return `${block('*')}\n# AI assistants and answer engines: allowed, so OKYFIT can be found and quoted correctly.\n${ai.map(block).join('\n')}\nSitemap: ${BASE_URL}/sitemap.xml\n`
}

/*
  llms.txt (llmstxt.org): a plain summary of OKYFIT for AI assistants, built
  from the same catalogue as the site, so prices and dates never drift.
*/
function llms() {
  // The summary is in German, so its links open the German pages.
  const line = (url, name, text) => `- [${name}](${BASE_URL}${prefix('de', url)}): ${text}`
  return `# ${brand.name}

> OKYFIT ist die Fitness Community von Personal Trainer Idael Alfonso aus Adliswil (Kanton Zürich, Schweiz). Slogan: Stronger together. Online Training, Live Workouts, Events, Sportbekleidung und ein Netzwerk von Coaches. Sprachen: Deutsch, Englisch, Spanisch. Kontakt: ${contact.email}, Instagram ${contact.instagramHandle}.

## Die fünf Bereiche
${line('/team', 'Team', pillarText.team)}
${line('/training', 'Training', pillarText.training)}
${line('/events', 'Events', pillarText.events)}
${line('/shop', 'Shop', pillarText.shop)}
${line('/coaches', 'Coaches', pillarText.coaches)}

## Pläne (monatlich, in CHF, ${trialDays} Tage gratis, monatlich kündbar)
${plans.map((p) => `- ${p.name}: CHF ${p.price} pro Monat. ${de(p.tagline)}`).join('\n')}

## Workouts
${programs.map((p) => line(`/training/${p.slug}`, p.name, `${de(p.summary)} ${p.minutes} Minuten.`)).join('\n')}

## Events
${events.map((e) => line(`/events/${e.slug}`, de(e.name), `${e.start.slice(0, 10)}, ${de(e.place)}, ${e.city}. ${de(e.summary)}`)).join('\n')}

## Shop (Versand in der Schweiz)
${products.map((p) => line(`/shop/${p.slug}`, p.name, `${de(p.tagline)}${p.price ? ` CHF ${p.price}.` : ''}`)).join('\n')}

## Coaches
${coaches.map((c) => line(`/coaches/${c.slug}`, c.name, `${de(c.role)}, ${c.city}.`)).join('\n')}

## Häufige Fragen
${FAQ.map((f) => `- ${f.q} ${f.a}`).join('\n')}

## Mehr
- Versión en español (Standard): ${BASE_URL}/
- English version of the whole site: ${BASE_URL}${prefix('en', '/')}
${line('/about', 'Über OKYFIT', 'Wie aus dem Training von Idael Alfonso die OKYFIT Community wurde.')}
${line('/contact', 'Kontakt', 'E-Mail, WhatsApp, Instagram und ein kostenloses Gespräch mit einem Coach.')}
${line('/shipping', 'Versand und Rückgabe', 'Versand in der Schweiz und Liechtenstein, Rückgabe innert 30 Tagen.')}
`
}

function merchantFeed() {
  const items = products
    .filter((p) => p.price)
    .flatMap((p) =>
      p.colours.map((c) => {
        const images = p.imagesByColour?.[c] || p.images
        return `    <item>
      <g:id>${esc(`${p.sku}-${c}`)}</g:id>
      <g:item_group_id>${esc(p.sku)}</g:item_group_id>
      <g:title>${esc(`OKYFIT ${p.name} ${colours[c]?.name?.de || c}`)}</g:title>
      <g:description>${esc(de(p.text))}</g:description>
      <g:link>${BASE_URL}${prefix('de', `/shop/${p.slug}`)}?colour=${c}</g:link>
      <g:image_link>${abs(images[0])}</g:image_link>
${images
  .slice(1, 6)
  .map((i) => `      <g:additional_image_link>${abs(i)}</g:additional_image_link>`)
  .join('\n')}
      <g:availability>${isBuyable(p) ? 'in_stock' : 'out_of_stock'}</g:availability>
      <g:price>${p.price.toFixed(2)} CHF</g:price>
      <g:brand>${brand.name}</g:brand>
      <g:color>${esc(colours[c]?.name?.de || c)}</g:color>
      <g:size>${p.sizes.join('/')}</g:size>
      <g:material>${esc(de(p.fabric))}</g:material>
      <g:condition>new</g:condition>
      <g:identifier_exists>no</g:identifier_exists>
      <g:google_product_category>5322</g:google_product_category>
      <g:product_type>${esc(`Bekleidung &gt; Sportbekleidung &gt; ${p.category}`)}</g:product_type>
      <g:shipping><g:country>CH</g:country><g:service>Post Economy</g:service><g:price>7.00 CHF</g:price></g:shipping>
    </item>`
      }),
    )
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>OKYFIT Shop</title>
    <link>${BASE_URL}${prefix('de', '/shop')}</link>
    <description>Sportbekleidung von OKYFIT. Stronger together.</description>
${items.join('\n')}
  </channel>
</rss>
`
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content, 'utf8')
}

export function runPrerender() {
  const indexPath = path.join(DIST_DIR, 'index.html')
  if (!fs.existsSync(indexPath)) {
    console.error('[prerender] dist/index.html not found. Run "vite build" first.')
    process.exit(1)
  }
  const base = fs.readFileSync(indexPath, 'utf8')

  for (const r of ROUTES) {
    const out = r.route === '/' ? indexPath : path.join(DIST_DIR, ...r.route.split('/').filter(Boolean), 'index.html')
    write(out, setMeta(base, r))
  }
  write(path.join(DIST_DIR, 'sitemap.xml'), sitemap())
  write(path.join(DIST_DIR, 'robots.txt'), robots())
  write(path.join(DIST_DIR, 'llms.txt'), llms())
  const feed = merchantFeed()
  write(path.join(DIST_DIR, 'google-merchant.xml'), feed)
  write(path.join(DIST_DIR, 'feeds', 'google-merchant.xml'), feed)
  // Same files in public/ so the dev server serves current copies too.
  for (const f of ['sitemap.xml', 'robots.txt', 'llms.txt', 'google-merchant.xml', 'feeds/google-merchant.xml']) {
    write(path.join(ROOT_DIR, 'public', f), fs.readFileSync(path.join(DIST_DIR, f), 'utf8'))
  }
  console.log(`[prerender] ${ROUTES.length} pages, sitemap, robots.txt, llms.txt and Merchant feed written for ${BASE_URL}`)
}

if (process.argv[1] === __filename) runPrerender()
