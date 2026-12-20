/*
  Prices, shipping and totals. Plain JavaScript with no browser APIs, so the
  bag, the checkout page and the serverless checkout (api/checkout.js) all
  compute exactly the same numbers from the same catalogue.

  A bag line is either
    { kind: 'product', sku, colour, size, qty }
    { kind: 'ticket', slug, qty }
  and never carries a price: prices always come from the catalogue.
*/
import { productBySku, isBuyable } from '../content/catalog/products.js'
import { eventBySlug } from '../content/catalog/community.js'
import { shop } from '../content/site.js'
import { DEFAULT_LANG, PRICE_LOCALE } from './langs.js'

export const MAX_QTY = 10

export const lineId = (l) => (l.kind === 'ticket' ? `t:${l.slug}` : `p:${l.sku}:${l.colour}:${l.size}`)

/** The catalogue item behind a line, or null when the line is no longer valid. */
export function resolveLine(l) {
  if (!l || typeof l !== 'object') return null
  const qty = Math.max(1, Math.min(MAX_QTY, Math.floor(Number(l.qty) || 0)))
  if (l.kind === 'ticket') {
    const event = eventBySlug(l.slug)
    if (!event || !(event.price > 0)) return null
    return { ...l, qty, id: lineId(l), item: event, unit: event.price, total: event.price * qty }
  }
  const product = productBySku(l.sku)
  if (!isBuyable(product)) return null
  if (!product.colours.includes(l.colour) || !product.sizes.includes(l.size)) return null
  if (product.soldOut?.includes(l.size)) return null
  return { ...l, qty, id: lineId(l), item: product, unit: product.price, total: product.price * qty }
}

export function deliveryById(id) {
  return shop.delivery.find((d) => d.id === id) ?? shop.delivery[0]
}

/**
 * Everything the bag and the checkout show.
 * `delivery` is a delivery id; leave it out for the estimate in the bag.
 */
export function priceBag(lines, delivery) {
  const resolved = (lines || []).map(resolveLine).filter(Boolean)
  const goods = resolved.filter((l) => l.kind === 'product')
  const subtotal = resolved.reduce((s, l) => s + l.total, 0)
  const goodsTotal = goods.reduce((s, l) => s + l.total, 0)
  const needsShipping = goods.length > 0
  const free = goodsTotal >= shop.freeShippingFrom
  const method = needsShipping ? deliveryById(delivery) : null
  const shipping = !needsShipping || free || !delivery ? 0 : method.price
  const total = subtotal + shipping
  const vat = shop.vatRate ? Math.round((total - total / (1 + shop.vatRate / 100)) * 100) / 100 : null
  return {
    lines: resolved,
    count: resolved.reduce((n, l) => n + l.qty, 0),
    subtotal,
    shipping,
    shippingKnown: !needsShipping || free || Boolean(delivery),
    needsShipping,
    free,
    freeLeft: Math.max(0, shop.freeShippingFrom - goodsTotal),
    freeProgress: Math.min(1, goodsTotal / shop.freeShippingFrom),
    total,
    vat,
    method,
  }
}

/** "CHF 70.00" in Swiss format, "70,00 CHF" in Spanish. */
export function chf(value, lang = DEFAULT_LANG) {
  return new Intl.NumberFormat(PRICE_LOCALE[lang] ?? PRICE_LOCALE[DEFAULT_LANG], {
    style: 'currency',
    currency: 'CHF',
    minimumFractionDigits: 2,
  }).format(value)
}

/** Delivery date range from today in working days (Monday to Friday). */
export function deliveryWindow([from, to], now = new Date()) {
  const add = (n) => {
    const d = new Date(now)
    let left = n
    while (left > 0) {
      d.setDate(d.getDate() + 1)
      const day = d.getDay()
      if (day !== 0 && day !== 6) left -= 1
    }
    return d
  }
  return [add(from), add(to)]
}
