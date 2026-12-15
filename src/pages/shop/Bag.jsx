import { ArrowLeft, Check, Lock } from '@phosphor-icons/react'
import { products, isBuyable } from '../../content/catalog/products'
import { useArea, useContent } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { useStore } from '../../lib/store'
import { chf } from '../../lib/pricing'
import { TLink } from '../../lib/transition'
import Button from '../../components/Button'
import BagLine from '../../components/shop/BagLine'
import Receipt from '../../components/shop/Receipt'
import ProductCard from '../../components/shop/ProductCard'
import { PayMarks, ShipMeter } from '../../components/shop/parts'

/*
  /bag: the pieces on the left, the receipt on the right with the one
  button to the checkout, then "goes with it" underneath.
*/
export default function Bag() {
  const s = useArea('shop').bag
  const { t, lang } = useContent()
  const { totals, lines } = useStore()
  useDocumentTitle(t.routes.bag)
  const inBag = new Set(lines.filter((l) => l.kind === 'product').map((l) => l.sku))
  const more = products.filter((p) => !inBag.has(p.sku)).slice(0, 4)
  const empty = totals.lines.length === 0
  const goods = totals.lines.some((l) => l.kind === 'product')

  return (
    <>
      <section className="bg-sand pb-20 pt-24 md:pt-28" aria-labelledby="bag-page-title">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ivory/10 pb-6">
            <h1 id="bag-page-title" className="t-display text-[clamp(3.2rem,7vw,6.5rem)]">
              {s.title}
              <sup className="t-label tabular ml-3 align-super text-sm text-stone">{String(totals.count).padStart(2, '0')}</sup>
            </h1>
            <TLink to="/shop" className="t-label mb-3 inline-flex items-center gap-2 text-stone hover:text-ivory">
              <ArrowLeft size={13} aria-hidden="true" /> {s.continue}
            </TLink>
          </div>

          {empty ? (
            <div className="py-20">
              <p className="t-h2 text-[clamp(2rem,4vw,3.2rem)]">{s.empty}</p>
              <p className="mt-3 text-stone">{s.emptyText}</p>
              <div className="mt-8 flex flex-wrap gap-2">
                <Button to="/shop" size="lg">{s.toShop}</Button>
                <Button to="/training" variant="ghost" size="lg">{s.toTraining}</Button>
              </div>
            </div>
          ) : (
            <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-7">
                {goods && <ShipMeter progress={totals.freeProgress} label={totals.free ? s.freeDone : s.freeLeft(chf(totals.freeLeft, lang))} className="mb-10 max-w-[520px]" />}
                <ul className="grid gap-8">
                  {totals.lines.map((line) => (
                    <li key={line.id} className="border-b border-ivory/10 pb-8 last:border-0">
                      <BagLine line={line} />
                    </li>
                  ))}
                </ul>
              </div>
              <aside className="lg:col-span-5">
                <div className="lg:sticky lg:top-28">
                  <Receipt totals={totals}>
                    <Button to="/checkout" size="xl" full>
                      <Lock size={14} weight="bold" aria-hidden="true" /> {s.checkout}
                    </Button>
                  </Receipt>
                  <ul className="mt-8 grid gap-2.5 text-sm">
                    {[s.secure, t.nav.announce[1], goods ? s.note : s.ticketsOnly].map((x) => (
                      <li key={x} className="flex items-center gap-2.5">
                        <Check size={14} weight="bold" className="text-gold" aria-hidden="true" /> {x}
                      </li>
                    ))}
                  </ul>
                  <PayMarks className="mt-6" />
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>

      {more.length > 0 && (
        <section className="shell py-20 md:py-28" aria-labelledby="more-title">
          <h2 id="more-title" className="t-h2 mb-10 text-[clamp(2.2rem,4vw,3.6rem)]">
            {s.suggest}
          </h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 lg:grid-cols-4">
            {more.map((p, i) => (
              <li key={p.slug}>
                <ProductCard product={p} index={i} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
