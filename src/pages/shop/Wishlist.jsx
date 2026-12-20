import { productBySlug } from '../../content/catalog/products'
import { useArea, useContent } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { useStore } from '../../lib/store'
import Button from '../../components/Button'
import ProductCard from '../../components/shop/ProductCard'

/* /wishlist: the hearted pieces, kept in this browser. */
export default function Wishlist() {
  const w = useArea('shop').wishlist
  const { t } = useContent()
  const { wish } = useStore()
  useDocumentTitle(t.routes.wishlist)
  const list = wish.map(productBySlug).filter(Boolean)

  return (
    <section className="shell min-h-[70svh] pb-16 pt-24 md:pb-24 md:pt-28" aria-labelledby="wish-title">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ivory/10 pb-6">
        <h1 id="wish-title" className="t-display text-[clamp(2.4rem,7vw,6.5rem)]">
          {w.title}
          <sup className="t-label tabular ml-3 align-super text-sm text-stone">{String(list.length).padStart(2, '0')}</sup>
        </h1>
        <p className="t-label mb-3 text-stone">{w.lead}</p>
      </div>
      {list.length === 0 ? (
        <div className="py-20">
          <p className="t-h2 text-[clamp(2rem,4vw,3.2rem)]">{w.empty}</p>
          <p className="mt-3 text-stone">{w.emptyText}</p>
          <Button to="/shop" size="lg" className="mt-8">
            {t.nav.shop}
          </Button>
        </div>
      ) : (
        <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 lg:grid-cols-4">
          {list.map((p, i) => (
            <li key={p.slug}>
              <ProductCard product={p} index={i} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
