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
import { brand, contact } from '../src/content/site.js'
import { products, colours, isBuyable } from '../src/content/catalog/products.js'
import { plans, programs, trialDays } from '../src/content/catalog/training.js'
import { events, coaches } from '../src/content/catalog/community.js'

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
}

/* Swiss local time to an ISO date with offset (winter +01:00, summer +02:00, close enough for listings). */
function zurich(local) {
  const month = Number(local.slice(5, 7))
  return `${local}:00${month >= 4 && month <= 10 ? '+02:00' : '+01:00'}`
}

function crumbs(list) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [['Home', '/'], ...list].map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(url) })),
  }
}

function page(route, { title, description, image = DEFAULT_IMAGE, trail = [], schemas = [], text = '', index = true }) {
  return { route, title, description, image, trail, schemas, text, index }
}

/* ---------- the routes ---------- */

const pillarText = {
  team: 'Online und vor Ort trainieren, mit Menschen, die dich mitziehen.',
  training: 'Drei Pläne, fünf Workout Stile, live alle zwei Wochen.',
  events: 'Challenges, Meetups und Abende, an denen alle zusammenkommen.',
  shop: 'Sportbekleidung, getragen und getestet vom Team.',
  coaches: 'Handverlesene Trainer, angeführt von Gründer Idael Alfonso.',
}

const ROUTES = [
  page('/', {
    title: 'OKYFIT | Stronger together',
    description: 'OKYFIT ist die Fitness Community von Idael Alfonso: Online Training, Live Workouts, Events in Zürich und Sportbekleidung. 7 Tage gratis testen.',
    schemas: [ORG, { '@type': 'WebSite', '@id': `${BASE_URL}/#website`, name: brand.name, url: `${BASE_URL}/`, inLanguage: ['de-CH', 'en'], publisher: { '@id': ORG['@id'] } }],
    text: `<h1>OKYFIT. Stronger together.</h1><ul>${Object.entries(pillarText)
      .map(([k, v]) => `<li><a href="/${k}">OKYFIT ${k[0].toUpperCase() + k.slice(1)}</a>: ${esc(v)}</li>`)
      .join('')}</ul>`,
  }),
  page('/team', {
    title: 'OKYFIT Team | Online und vor Ort trainieren',
    description: 'Die OKYFIT Community: online trainieren, live dabei sein und in Adliswil und Zürich gemeinsam schwitzen.',
    image: '/media/okyfit/class-arms-up.jpg',
    trail: [['Team', '/team']],
    text: `<h1>OKYFIT Team</h1><p>${pillarText.team}</p><p><a href="/training#plans">7 Tage gratis testen</a></p>`,
  }),
  page('/training', {
    title: 'OKYFIT Training | Pläne und Programme, 7 Tage gratis',
    description: `Ignite, Elevate und Peak: Workouts von HIIT bis Latin Dance, Live Trainings alle zwei Wochen. ${trialDays} Tage gratis, monatlich kündbar.`,
    image: '/media/okyfit/class-stretch.jpg',
    trail: [['Training', '/training']],
    schemas: plans.map((p) => ({
      '@type': 'Offer',
      name: `OKYFIT ${p.name}`,
      description: de(p.tagline),
      price: p.price.toFixed(2),
      priceCurrency: 'CHF',
      url: `${BASE_URL}/checkout/plan/${p.id}`,
      seller: { '@id': ORG['@id'] },
      priceSpecification: { '@type': 'UnitPriceSpecification', price: p.price.toFixed(2), priceCurrency: 'CHF', billingDuration: 'P1M' },
    })),
    text: `<h1>OKYFIT Training</h1><ul>${plans.map((p) => `<li>${p.name}: CHF ${p.price} pro Monat</li>`).join('')}</ul><ul>${programs
      .map((p) => `<li><a href="/training/${p.slug}">${esc(p.name)}</a>, ${p.minutes} Min.</li>`)
      .join('')}</ul>`,
  }),
  ...programs.map((p) =>
    page(`/training/${p.slug}`, {
      title: `${p.name} | OKYFIT Training`,
      description: de(p.summary),
      image: p.photo || p.image,
      trail: [['Training', '/training'], [p.name, `/training/${p.slug}`]],
      schemas: [
        {
          '@type': 'ExercisePlan',
          name: p.name,
          description: de(p.summary),
          activityDuration: `PT${p.minutes}M`,
          exerciseType: p.family,
          provider: { '@id': ORG['@id'] },
        },
      ],
      text: `<h1>${esc(p.name)}</h1><p>${esc(de(p.summary))}</p><p>${p.minutes} Minuten</p>`,
    }),
  ),
  page('/events', {
    title: 'OKYFIT Events | Challenges, Meetups und Abende',
    description: 'Challenges, Outdoor Workouts und Latin Dance Abende mit der OKYFIT Community in Adliswil und Zürich.',
    image: '/media/okyfit/class-dance.jpg',
    trail: [['Events', '/events']],
    text: `<h1>OKYFIT Events</h1><ul>${events.map((e) => `<li><a href="/events/${e.slug}">${esc(de(e.name))}</a>, ${e.start.slice(0, 10)}, ${esc(e.city)}</li>`).join('')}</ul>`,
  }),
  ...events.map((e) =>
    page(`/events/${e.slug}`, {
      title: `${de(e.name)} | OKYFIT Events`,
      description: de(e.summary),
      image: e.image,
      trail: [['Events', '/events'], [de(e.name), `/events/${e.slug}`]],
      schemas: [
        {
          '@type': 'Event',
          name: de(e.name),
          description: de(e.summary),
          startDate: zurich(e.start),
          endDate: e.end ? zurich(e.end) : undefined,
          eventStatus: 'https://schema.org/EventScheduled',
          eventAttendanceMode: /online/i.test(de(e.place)) ? 'https://schema.org/MixedEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode',
          location: { '@type': 'Place', name: de(e.place), address: { '@type': 'PostalAddress', addressLocality: e.city, addressCountry: 'CH' } },
          image: [abs(e.image)],
          organizer: { '@id': ORG['@id'] },
          offers: {
            '@type': 'Offer',
            price: (e.price || 0).toFixed(2),
            priceCurrency: 'CHF',
            availability: e.capacity - e.taken > 0 ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
            url: `${BASE_URL}/events/${e.slug}`,
          },
        },
      ],
      text: `<h1>${esc(de(e.name))}</h1><p>${esc(de(e.summary))}</p>`,
    }),
  ),
  page('/shop', {
    title: 'OKYFIT Shop | Sportbekleidung und Zubehör',
    description: 'Leggings, Sport BH, Tops und Teamwear von OKYFIT. Versand in der ganzen Schweiz, ab CHF 100 gratis, 30 Tage Rückgabe.',
    image: '/media/okyfit/shop-set-model.jpg',
    trail: [['Shop', '/shop']],
    schemas: [
      {
        '@type': 'ItemList',
        itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${BASE_URL}/shop/${p.slug}`, name: p.name })),
      },
    ],
    text: `<h1>OKYFIT Shop</h1><ul>${products.map((p) => `<li><a href="/shop/${p.slug}">${esc(p.name)}</a>${p.price ? `, CHF ${p.price}` : ''}</li>`).join('')}</ul>`,
  }),
  ...products.map((p) =>
    page(`/shop/${p.slug}`, {
      title: `${p.name} | OKYFIT Shop`,
      description: `${de(p.tagline)} ${p.price ? `CHF ${p.price}.` : ''}`.trim(),
      image: p.images[0],
      trail: [['Shop', '/shop'], [p.name, `/shop/${p.slug}`]],
      schemas: [
        {
          '@type': 'Product',
          name: p.name,
          sku: p.sku,
          description: de(p.text),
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
                url: `${BASE_URL}/shop/${p.slug}`,
                seller: { '@id': ORG['@id'] },
                shippingDetails: { '@type': 'OfferShippingDetails', shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'CH' } },
                hasMerchantReturnPolicy: {
                  '@type': 'MerchantReturnPolicy',
                  applicableCountry: 'CH',
                  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                  merchantReturnDays: 30,
                },
              }
            : undefined,
        },
      ],
      text: `<h1>${esc(p.name)}</h1><p>${esc(de(p.text))}</p>${p.price ? `<p>CHF ${p.price}</p>` : ''}`,
    }),
  ),
  page('/coaches', {
    title: 'OKYFIT Coaches | Trainer Netzwerk',
    description: 'Die Coaches von OKYFIT, angeführt von Gründer Idael Alfonso. Trainer? Bewirb dich für das Netzwerk.',
    image: '/media/okyfit/idael-tracksuit-laugh.jpg',
    trail: [['Coaches', '/coaches']],
    text: `<h1>OKYFIT Coaches</h1><ul>${coaches.map((c) => `<li><a href="/coaches/${c.slug}">${esc(c.name)}</a></li>`).join('')}</ul><p><a href="/coaches/apply">Coach werden</a></p>`,
  }),
  ...coaches.map((c) =>
    page(`/coaches/${c.slug}`, {
      title: `${c.name} | OKYFIT Coaches`,
      description: `${de(c.role)}. ${c.specialities.join(', ')}. ${c.city}.`,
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
      text: `<h1>${esc(c.name)}</h1><p>${esc(de(c.role))}</p>`,
    }),
  ),
  page('/coaches/apply', {
    title: 'Coach werden | OKYFIT Coaches',
    description: 'Du bist Trainerin oder Trainer und willst Teil von OKYFIT werden? Erzähl uns von dir.',
    image: '/media/okyfit/idael-kettlebell.jpg',
    trail: [['Coaches', '/coaches'], ['Coach werden', '/coaches/apply']],
    text: '<h1>Coach werden</h1>',
  }),
  page('/about', {
    title: 'Über OKYFIT | Stronger together',
    description: 'Wie aus dem Training von Idael Alfonso die OKYFIT Community wurde: Team, Training, Events, Shop und Coaches.',
    image: '/media/okyfit/idael-tracksuit-portrait.jpg',
    trail: [['Über uns', '/about']],
    schemas: [ORG],
    text: '<h1>Über OKYFIT</h1>',
  }),
  page('/contact', {
    title: 'Kontakt | OKYFIT',
    description: `Schreib uns oder buche ein kostenloses Gespräch mit einem Coach. ${contact.email}`,
    image: '/media/okyfit/idael-tracksuit-laugh.jpg',
    trail: [['Kontakt', '/contact']],
    text: `<h1>Kontakt</h1><p><a href="mailto:${contact.email}">${contact.email}</a></p>`,
  }),
  page('/privacy', { title: 'Datenschutz | OKYFIT', description: 'Wie OKYFIT personenbezogene Daten bearbeitet, nach Schweizer DSG und DSGVO.', trail: [['Datenschutz', '/privacy']], text: '<h1>Datenschutz</h1>' }),
  page('/imprint', { title: 'Impressum | OKYFIT', description: 'Impressum von OKYFIT.', trail: [['Impressum', '/imprint']], text: '<h1>Impressum</h1>' }),
  page('/terms', { title: 'AGB | OKYFIT', description: 'Allgemeine Geschäftsbedingungen für den OKYFIT Shop, Pläne und Events.', trail: [['AGB', '/terms']], text: '<h1>AGB</h1>' }),
  page('/shipping', {
    title: 'Versand und Rückgabe | OKYFIT',
    description: 'Versand mit der Post in der ganzen Schweiz und Liechtenstein, ab CHF 100 gratis. 30 Tage Rückgabe.',
    trail: [['Versand', '/shipping']],
    text: '<h1>Versand und Rückgabe</h1>',
  }),
  // Private pages: own title, but kept out of search and the sitemap.
  page('/bag', { title: 'Warenkorb | OKYFIT', description: 'Dein Warenkorb bei OKYFIT.', index: false }),
  page('/wishlist', { title: 'Merkliste | OKYFIT', description: 'Deine Merkliste bei OKYFIT.', index: false }),
  page('/checkout', { title: 'Kasse | OKYFIT', description: 'Sicher bezahlen mit TWINT, Karte, Apple Pay, Google Pay oder PostFinance.', index: false }),
  page('/account', { title: 'Login | OKYFIT', description: 'Login für Mitglieder.', index: false }),
]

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
  swap(/<meta\s+property="og:url"[^>]*>/i, `<meta property="og:url" content="${url}" />`)
  swap(/<meta\s+property="og:image"\s[^>]*>/i, `<meta property="og:image" content="${image}" />`)
  if (r.route.startsWith('/shop/')) html = html.replace('<meta property="og:type" content="website" />', '<meta property="og:type" content="product" />')
  if (!r.index) html = html.replace('</head>', '    <meta name="robots" content="noindex, follow" />\n  </head>')

  const graph = { '@context': 'https://schema.org', '@graph': [crumbs(r.trail), ...r.schemas].map(strip) }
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
    const priority = r.route === '/' ? '1.0' : r.route.split('/').length === 2 ? '0.8' : '0.6'
    return `  <url><loc>${BASE_URL}${r.route}</loc><lastmod>${today}</lastmod><priority>${priority}</priority></url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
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
      <g:link>${BASE_URL}/shop/${p.slug}?colour=${c}</g:link>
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
    <link>${BASE_URL}/shop</link>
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
  write(path.join(DIST_DIR, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /checkout\nDisallow: /bag\nDisallow: /account\nDisallow: /api/\n\nSitemap: ${BASE_URL}/sitemap.xml\n`)
  const feed = merchantFeed()
  write(path.join(DIST_DIR, 'google-merchant.xml'), feed)
  write(path.join(DIST_DIR, 'feeds', 'google-merchant.xml'), feed)
  // Same files in public/ so the dev server serves current copies too.
  for (const f of ['sitemap.xml', 'robots.txt', 'google-merchant.xml', 'feeds/google-merchant.xml']) {
    write(path.join(ROOT_DIR, 'public', f), fs.readFileSync(path.join(DIST_DIR, f), 'utf8'))
  }
  console.log(`[prerender] ${ROUTES.length} pages, sitemap, robots.txt and Merchant feed written for ${BASE_URL}`)
}

if (process.argv[1] === __filename) runPrerender()
