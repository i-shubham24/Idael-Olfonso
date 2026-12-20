import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { m, AnimatePresence, LayoutGroup } from 'motion/react'
import { ArrowRight, CaretDown, Check } from '@phosphor-icons/react'
import { categories, colours, products, isBuyable } from '../../content/catalog/products'
import { useArea, useContent, useL } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { TLink } from '../../lib/transition'
import PillarHero from '../../components/PillarHero'
import ProductCard from '../../components/shop/ProductCard'
import Img from '../../components/Img'
import Reveal from '../../components/Reveal'
import Button from '../../components/Button'
import Faq from '../../components/training/Faq'

const SIZES = ['XS', 'S', 'M', 'L', 'XL']
const ease = [0.16, 1, 0.3, 1]

/*
  OKYFIT SHOP. Filters live in the address (?c=women&size=M&colour=black&sort=priceUp),
  so a filtered view can be shared. The grid opens with a large feature tile,
  and the Soft collection band breaks it up like a page in a magazine.
*/
export default function Shop() {
  const s = useArea('shop')
  const { t, media } = useContent()
  const L = useL()
  const [params, setParams] = useSearchParams()
  useDocumentTitle(t.routes.shop)

  const cat = params.get('c') || 'all'
  const size = params.get('size')
  const colour = params.get('colour')
  const avail = params.get('avail') === '1'
  const sort = params.get('sort') || 'featured'

  const set = (key, value) => {
    const next = new URLSearchParams(params)
    if (value == null || value === '' || value === false) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true, preventScrollReset: true })
  }
  const clear = () => setParams(cat === 'all' ? {} : { c: cat }, { replace: true, preventScrollReset: true })

  const counts = useMemo(() => {
    const c = { all: products.length }
    products.forEach((p) => (c[p.category] = (c[p.category] || 0) + 1))
    return c
  }, [])
  const tabs = [{ id: 'all', name: s.all }, ...categories.filter((c) => counts[c.id]).map((c) => ({ id: c.id, name: L(c.name) }))]
  const colourIds = [...new Set(products.flatMap((p) => p.colours))]

  const list = useMemo(() => {
    let l = products.filter(
      (p) =>
        (cat === 'all' || p.category === cat) &&
        (!size || p.sizes.includes(size)) &&
        (!colour || p.colours.includes(colour)) &&
        (!avail || isBuyable(p)),
    )
    if (sort === 'priceUp') l = [...l].sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9))
    if (sort === 'priceDown') l = [...l].sort((a, b) => (b.price ?? -1) - (a.price ?? -1))
    if (sort === 'new') l = [...l].sort((a, b) => (b.badge === 'new') - (a.badge === 'new'))
    return l
  }, [cat, size, colour, avail, sort])

  const filtered = Boolean(size || colour || avail)
  const feature = !filtered && sort === 'featured' && list.length > 2
  const [first, ...rest] = list

  return (
    <>
      <PillarHero pillar="shop" title={s.title} lead={s.lead} image={media.setModel} focus="50% 28%" tall={false}>
        <Button href="#grid" variant="ghost" size="lg">
          {s.view} <ArrowRight size={14} aria-hidden="true" />
        </Button>
      </PillarHero>

      <section id="grid" className="shell scroll-mt-28 pb-10 pt-14 md:pt-20" aria-label={s.title}>
        {/* Category tabs: big serif words, the count set as an exponent, a volt rule under the active one. */}
        <LayoutGroup>
          <div className="rail flex gap-8 overflow-x-auto border-b border-ivory/10 md:gap-14" role="tablist" aria-label={s.filters}>
            {tabs.map((tab) => {
              const on = cat === tab.id
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={on}
                  onClick={() => set('c', tab.id === 'all' ? null : tab.id)}
                  className={`relative shrink-0 pb-4 transition-colors duration-300 ${on ? 'text-ivory' : 'text-ivory/35 hover:text-ivory/70'}`}
                >
                  <span className="t-h2 text-[clamp(2rem,4.2vw,3.6rem)]">{tab.name}</span>
                  <sup className="t-label tabular ml-1.5 align-super">{String(counts[tab.id]).padStart(2, '0')}</sup>
                  {on && <m.span layoutId="shop-tab" className="absolute inset-x-0 -bottom-px h-[3px] bg-gold" transition={{ duration: 0.6, ease }} />}
                </button>
              )
            })}
          </div>
        </LayoutGroup>

        {/* Filters as square chips. */}
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <fieldset className="flex flex-wrap items-center gap-1.5">
            <legend className="t-label float-left mr-2 text-stone">{s.size}</legend>
            {SIZES.map((sz) => (
              <Chip key={sz} on={size === sz} onClick={() => set('size', size === sz ? null : sz)}>
                {sz}
              </Chip>
            ))}
          </fieldset>
          <fieldset className="flex flex-wrap items-center gap-1.5">
            <legend className="t-label float-left mr-2 text-stone">{s.colour}</legend>
            {colourIds.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={colour === id}
                onClick={() => set('colour', colour === id ? null : id)}
                title={L(colours[id].name)}
                className={`grid h-9 w-9 place-items-center rounded-[2px] border transition-colors ${colour === id ? 'border-ivory' : 'border-ivory/12 hover:border-ivory/40'}`}
              >
                <span className="block h-4 w-4 rounded-[1px] ring-1 ring-ivory/15" style={{ background: colours[id].hex }} />
                <span className="sr-only">{L(colours[id].name)}</span>
              </button>
            ))}
          </fieldset>
          <Chip on={avail} onClick={() => set('avail', avail ? null : '1')}>
            {avail && <Check size={12} weight="bold" aria-hidden="true" />} {s.inStock}
          </Chip>
          {filtered && (
            <button type="button" onClick={clear} className="t-label text-stone underline-offset-4 hover:text-ivory hover:underline">
              {s.clear}
            </button>
          )}

          <div className="flex flex-wrap items-center gap-4 sm:ml-auto">
            <p className="t-label tabular text-stone" aria-live="polite">
              {s.count(list.length)}
            </p>
            <label className="relative">
              <span className="sr-only">{s.sort}</span>
              <select
                value={sort}
                onChange={(e) => set('sort', e.target.value === 'featured' ? null : e.target.value)}
                className="t-label h-9 appearance-none rounded-[2px] border border-ivory/12 bg-transparent pl-3 pr-8 text-ivory hover:border-ivory/40"
              >
                {Object.entries(s.sorts).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <CaretDown size={12} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            </label>
          </div>
        </div>

        {list.length === 0 ? (
          <p className="t-lead py-24 text-center text-stone">{s.empty}</p>
        ) : (
          <m.ul layout className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 lg:grid-cols-4 lg:gap-y-14">
            <AnimatePresence mode="popLayout" initial={false}>
              {feature && first && (
                <Item key={first.slug} className="col-span-2 lg:row-span-2">
                  <ProductCard product={first} index={0} feature eager />
                </Item>
              )}
              {(feature ? rest : list).map((p, i) => (
                <Item key={p.slug}>
                  <ProductCard product={p} index={feature ? i + 1 : i} eager={i < 4} />
                </Item>
              ))}
            </AnimatePresence>
          </m.ul>
        )}
      </section>

      <Collection />
      <Promise />
      <Faq title={s.faq.title} items={s.faq.items} />
    </>
  )
}

function Item({ children, className = '' }) {
  return (
    <m.li
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.6, ease }}
      className={className}
    >
      {children}
    </m.li>
  )
}

function Chip({ on, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`t-label inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-[2px] border px-3 transition-colors duration-200 ${
        on ? 'border-ivory bg-ivory text-onyx' : 'border-ivory/12 hover:border-ivory/40'
      }`}
    >
      {children}
    </button>
  )
}

/* The Soft collection: the one volt band in the shop, text left, the set on the right. */
function Collection() {
  const s = useArea('shop').collection
  const { media } = useContent()
  return (
    <section className="shell py-14 md:py-20" aria-labelledby="soft-title">
      <Reveal className="grid overflow-hidden rounded-[2px] bg-[#baff00] text-[#0a0a0b] md:grid-cols-12">
        <div className="flex flex-col justify-between gap-10 p-7 md:col-span-5 md:p-10 lg:p-14">
          <div>
            <p className="t-label text-[#0a0a0b]/60">{s.kicker}</p>
            <h2 id="soft-title" className="t-display mt-5 text-[clamp(2.6rem,5vw,4.8rem)]">
              {s.title}
            </h2>
          </div>
          <div>
            <p className="max-w-[36ch] text-[#0a0a0b]/75">{s.text}</p>
            <TLink
              to="/shop/curvelift-leggings"
              className="t-label mt-6 inline-flex h-12 items-center gap-3 rounded-[2px] border border-[#0a0a0b] px-6 transition-colors duration-300 hover:bg-[#0a0a0b] hover:text-[#baff00]"
            >
              {s.cta} <ArrowRight size={13} aria-hidden="true" />
            </TLink>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1 p-1 md:col-span-7">
          <Img image={media.braFront} alt="" grade={false} sizes="(min-width: 768px) 30vw, 50vw" className="aspect-[3/4] h-full w-full rounded-[2px] object-cover object-[50%_25%]" />
          <Img image={media.braOn} alt="" grade={false} sizes="(min-width: 768px) 30vw, 50vw" className="aspect-[3/4] h-full w-full rounded-[2px] object-cover object-[50%_25%]" />
        </div>
      </Reveal>
    </section>
  )
}

/* Four promises as a numbered ledger instead of icons. */
function Promise() {
  const s = useArea('shop')
  return (
    <section className="shell pb-16 pt-10 md:pb-24 md:pt-14" aria-label={s.title}>
      <ol className="grid border-t border-ivory/10 sm:grid-cols-2 lg:grid-cols-4">
        {s.promise.map((p, i) => (
          <li key={p.title} className="border-b border-ivory/10 py-7 sm:pr-8 lg:border-b-0 lg:border-r lg:pl-8 lg:first:pl-0 lg:last:border-r-0">
            <span className="t-label tabular text-gold">{String(i + 1).padStart(2, '0')}</span>
            <p className="t-h3 mt-3 text-[1.5rem]">{p.title}</p>
            <p className="mt-1 text-sm text-stone">{p.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
