import { useState } from 'react'
import { ArrowUpRight } from '@phosphor-icons/react'
import { useArea, useContent, useL } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { isBuyable } from '../../content/catalog/products'
import { TLink } from '../../lib/transition'
import Img from '../Img'
import { Price, Swatches, WishButton } from './parts'

/*
  Shop card. Product photos stay in natural colour on a pale ground.
  On a mouse: the second photo fades in and a size row rises from the
  bottom edge, so a piece goes into the bag in one click.
  `feature` makes the large editorial tile that opens the grid.
*/
export default function ProductCard({ product, index, feature = false, sizes = '(min-width: 1024px) 25vw, 50vw', eager = false }) {
  const s = useArea('shop')
  const { t } = useContent()
  const L = useL()
  const { add } = useStore()
  const [hover, setHover] = useState(false)
  const buyable = isBuyable(product)
  const colour = product.colours[0]

  return (
    <article
      className={`group relative ${feature ? 'h-full' : ''}`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <TLink to={`/shop/${product.slug}`} className={`block ${feature ? 'flex h-full flex-col' : ''}`} aria-label={`${product.name}, ${buyable ? '' : t.common.soon}`}>
        <div className={`relative overflow-hidden rounded-[2px] bg-sand ${feature ? 'min-h-[420px] flex-1' : 'aspect-[4/5]'}`}>
          <Img
            image={product.images[0]}
            alt=""
            grade={false}
            eager={eager}
            sizes={feature ? '(min-width: 1024px) 50vw, 100vw' : sizes}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
            style={{ objectPosition: product.focus?.[0] }}
          />
          {product.images[1] && (
            <Img
              image={product.images[1]}
              alt=""
              grade={false}
              fade={false}
              sizes={sizes}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-[var(--ease-out-expo)] ${hover ? 'opacity-100' : 'opacity-0'}`}
              style={{ objectPosition: product.focus?.[1] }}
            />
          )}

          <span className="t-label tabular absolute left-4 top-4 text-ink/55">{String(index + 1).padStart(2, '0')}</span>
          {product.badge && (
            <span
              className={`t-label absolute left-4 top-10 rounded-[2px] px-2 py-1 ${
                product.badge === 'new' ? 'bg-ink text-white' : 'border border-ink/30 text-ink'
              }`}
            >
              {s.badge[product.badge]}
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 items-baseline gap-x-4 gap-y-1.5 min-[420px]:grid-cols-[minmax(0,1fr)_auto]">
          <h3 className={`t-h3 ${feature ? 'text-[clamp(1.6rem,2.4vw,2.2rem)]' : 'text-[1.35rem] md:text-[1.5rem]'}`}>{product.name}</h3>
          {buyable ? <Price value={product.price} className="text-[0.95rem]" /> : <span className="t-label text-stone">{t.common.soon}</span>}
          <p className="truncate text-sm text-stone">{L(product.tagline)}</p>
          <Swatches ids={product.colours} className="min-[420px]:justify-self-end" />
        </div>
      </TLink>

      <WishButton
        slug={product.slug}
        labels={s.product}
        className="absolute right-2 top-2 bg-white/70 text-ink backdrop-blur-sm hover:bg-white"
      />

      {/* Quick add: sizes rise from the bottom edge of the photo (mouse only; phones open the product). */}
      {buyable && (
        <div
          className={`absolute inset-x-2 hidden translate-y-2 rounded-[2px] bg-white/92 p-2 text-ink opacity-0 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.25)] backdrop-blur-md transition-[opacity,transform] duration-500 ease-[var(--ease-out-expo)] [@media(hover:hover)]:block ${
            hover ? 'translate-y-0 opacity-100' : 'pointer-events-none'
          } ${feature ? 'bottom-[5.5rem]' : 'bottom-[4.9rem]'}`}
        >
          <p className="t-label mb-2 flex items-center justify-between px-1 text-ink/55">
            <span>{s.quickAdd}</span>
            <ArrowUpRight size={12} aria-hidden="true" />
          </p>
          <div className="grid grid-cols-5 gap-1">
            {product.sizes.map((size) => {
              const out = product.soldOut?.includes(size)
              return (
                <button
                  key={size}
                  type="button"
                  disabled={out}
                  tabIndex={hover ? 0 : -1}
                  onClick={() => add({ kind: 'product', sku: product.sku, colour, size, qty: 1 })}
                  aria-label={`${product.name}, ${s.size} ${size}, ${s.bag.add}`}
                  className="h-9 rounded-[2px] border border-ink/12 text-[0.78rem] font-medium transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-white disabled:line-through disabled:opacity-35"
                >
                  {size}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </article>
  )
}
