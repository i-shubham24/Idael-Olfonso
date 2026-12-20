import { endpoint } from '../../lib/member'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useParams } from 'react-router'
import { AnimatePresence, m } from 'motion/react'
import { ArrowCounterClockwise, Check, Plus, Ruler, Storefront, Truck, X } from '@phosphor-icons/react'
import { categories, colours, productBySlug, isBuyable } from '../../content/catalog/products'
import { intlLocale, useArea, useContent, useL } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { useStore } from '../../lib/store'
import { useLenis } from '../../lib/scroll'
import { deliveryWindow } from '../../lib/pricing'
import { sanitizeObject, validateHoneypot, newsletterRateLimiter } from '../../lib/security'
import { TLink } from '../../lib/transition'
import Img from '../../components/Img'
import Button from '../../components/Button'
import Reveal from '../../components/Reveal'
import ProductCard from '../../components/shop/ProductCard'
import { PayMarks, Price, WishButton } from '../../components/shop/parts'
import NotFound from '../NotFound'

const ease = [0.16, 1, 0.3, 1]

export default function Product() {
  const { slug } = useParams()
  const product = productBySlug(slug)
  if (!product) return <NotFound />
  // Keyed so every product starts with fresh choices.
  return <ProductView key={product.slug} product={product} />
}

function ProductView({ product }) {
  const s = useArea('shop')
  const p = s.product
  const { t, lang, shop } = useContent()
  const L = useL()
  const { add } = useStore()
  const { hash } = useLocation()
  useDocumentTitle(product.name)

  const buyable = isBuyable(product)
  const [colour, setColour] = useState(product.colours[0])
  const [size, setSize] = useState(null)
  const [error, setError] = useState(false)
  const [added, setAdded] = useState(false)
  const [guide, setGuide] = useState(hash === '#sizes')
  const addRef = useRef(null)
  const [stickyBar, setStickyBar] = useState(false)

  const images = product.imagesByColour?.[colour] ?? product.images
  const category = categories.find((c) => c.id === product.category)

  const [from, to] = deliveryWindow(shop.delivery[0].days)
  const fmt = (d) => new Intl.DateTimeFormat(intlLocale(lang), { weekday: 'short', day: 'numeric', month: 'short' }).format(d)

  // Phones: a slim bag bar slides up once the main button has scrolled away.
  useEffect(() => {
    const el = addRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setStickyBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const onAdd = () => {
    if (!size) {
      setError(true)
      document.getElementById('size-picker')?.focus()
      return
    }
    add({ kind: 'product', sku: product.sku, colour, size, qty: 1 })
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  const pairs = useMemo(() => product.pairs.map(productBySlug).filter(Boolean), [product])

  return (
    <>
      <section className="shell pb-16 pt-20 md:pt-24" aria-labelledby="product-title">
        <nav className="t-label mb-6 flex flex-wrap items-center gap-2 text-stone" aria-label="Breadcrumb">
          <TLink to="/shop" className="hover:text-ivory">{s.breadcrumb}</TLink>
          <span aria-hidden="true">/</span>
          <TLink to={`/shop?c=${product.category}`} className="hover:text-ivory">{L(category.name)}</TLink>
          <span aria-hidden="true">/</span>
          <span className="text-ivory" aria-current="page">{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <Gallery images={images} focus={product.focus} name={product.name} labels={p} />

          {/* Information, sticky beside the photos on large screens. */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="t-label tabular text-stone">
                    {p.sku} {product.sku}
                    {product.badge && <span className="ml-3 rounded-[2px] bg-ivory px-1.5 py-0.5 text-onyx">{s.badge[product.badge]}</span>}
                  </p>
                  <h1 id="product-title" className="t-display mt-3 text-[clamp(2.8rem,4.6vw,4.6rem)]">
                    {product.name}
                  </h1>
                  <p className="mt-2 text-stone">{L(product.tagline)}</p>
                </div>
                <WishButton slug={product.slug} labels={p} className="mt-1 shrink-0 border border-ivory/12 hover:border-ivory/40" />
              </div>

              <p className="mt-6 flex items-baseline gap-3">
                {buyable ? <Price value={product.price} className="font-serif text-[2.2rem] leading-none" /> : <span className="t-label text-stone">{t.common.soon}</span>}
              </p>

              {/* Colour */}
              <div className="mt-8">
                <p className="t-label mb-3">
                  {s.colour}: <span className="text-stone">{L(colours[colour].name)}</span>
                </p>
                <div className="flex gap-2">
                  {product.colours.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={colour === id}
                      onClick={() => setColour(id)}
                      className={`grid h-11 w-11 place-items-center rounded-[2px] border transition-colors ${colour === id ? 'border-ivory' : 'border-ivory/12 hover:border-ivory/40'}`}
                    >
                      <span className="block h-6 w-6 rounded-[1px] ring-1 ring-ivory/15" style={{ background: colours[id].hex }} />
                      <span className="sr-only">{L(colours[id].name)}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Size */}
              <div className="mt-7">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <p className="t-label" id="size-label">
                    {s.size}
                    {size && <span className="text-stone">: {size}</span>}
                  </p>
                  <button type="button" onClick={() => setGuide(true)} className="t-label inline-flex items-center gap-1.5 text-stone underline-offset-4 hover:text-ivory hover:underline">
                    <Ruler size={14} aria-hidden="true" /> {p.sizeGuide}
                  </button>
                </div>
                <div
                  id="size-picker"
                  tabIndex={-1}
                  role="radiogroup"
                  aria-labelledby="size-label"
                  aria-describedby={error ? 'size-error' : undefined}
                  className={`grid grid-cols-5 gap-1.5 rounded-[2px] outline-none ${error ? 'animate-[shake_0.4s]' : ''}`}
                >
                  {product.sizes.map((sz) => {
                    const out = product.soldOut?.includes(sz)
                    const on = size === sz
                    return (
                      <button
                        key={sz}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        disabled={out}
                        onClick={() => {
                          setSize(sz)
                          setError(false)
                        }}
                        className={`relative h-12 rounded-[2px] border text-sm font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:text-ivory/30 ${
                          on ? 'border-ivory bg-ivory text-onyx' : 'border-ivory/12 hover:border-ivory/50'
                        }`}
                      >
                        {sz}
                        {out && <span className="absolute inset-x-2 top-1/2 h-px -rotate-12 bg-ivory/30" aria-hidden="true" />}
                        {out && <span className="sr-only">{p.soldOut}</span>}
                      </button>
                    )
                  })}
                </div>
                {error && (
                  <p id="size-error" className="mt-2 text-sm text-[#c0392b]" role="alert">
                    {p.needSize}
                  </p>
                )}
              </div>

              {/* Action */}
              <div ref={addRef} className="mt-7">
                {buyable ? (
                  <Button size="xl" full onClick={onAdd} aria-live="polite">
                    <AnimatePresence mode="wait" initial={false}>
                      <m.span
                        key={added ? 'added' : 'add'}
                        initial={{ y: 12, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -12, opacity: 0 }}
                        transition={{ duration: 0.3, ease }}
                        className="inline-flex items-center gap-2"
                      >
                        {added ? (
                          <>
                            <Check size={14} weight="bold" aria-hidden="true" /> {p.added}
                          </>
                        ) : (
                          <>
                            {p.add} · <Price value={product.price} />
                          </>
                        )}
                      </m.span>
                    </AnimatePresence>
                  </Button>
                ) : (
                  <Notify product={product} />
                )}
              </div>

              {/* Delivery promises */}
              <ul className="mt-7 grid gap-3 text-sm">
                <li className="flex items-center gap-3">
                  <Truck size={18} aria-hidden="true" /> {p.delivery(fmt(from), fmt(to))}
                  <span className="text-stone">· {p.freeFrom}</span>
                </li>
                <li className="flex items-center gap-3">
                  <ArrowCounterClockwise size={18} aria-hidden="true" /> {p.returns}
                </li>
                <li className="flex items-center gap-3">
                  <Storefront size={18} aria-hidden="true" /> {p.pickup}
                </li>
              </ul>

              <div className="mt-8 border-t border-ivory/10">
                <Fold title={p.sections.details} open>
                  <p>{L(product.text)}</p>
                  <ul className="mt-4 grid gap-1.5">
                    {L(product.points).map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5">
                        <span className="mt-[0.6em] h-1 w-3 shrink-0 bg-gold" aria-hidden="true" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </Fold>
                <Fold title={p.sections.fabric}>
                  <p>{L(product.fabric)}</p>
                  <p className="mt-2">{L(product.care)}</p>
                </Fold>
                <Fold title={p.sections.shipping}>
                  <p>{p.shippingText}</p>
                  <TLink to="/shipping" className="mt-2 inline-block underline underline-offset-4">
                    {t.routes.shipping}
                  </TLink>
                </Fold>
                <Fold title={p.sections.payment}>
                  <p>{p.paymentText}</p>
                  <PayMarks className="mt-4" />
                </Fold>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Four values in one volt strip. */}
      <section className="shell pb-16" aria-label={p.sections.details}>
        <Reveal as="ul" className="grid grid-cols-2 gap-px overflow-hidden rounded-[2px] bg-[#0a0a0b]/10 md:grid-cols-4">
          {p.values.map((v, i) => (
            <li key={v} className="flex min-h-32 flex-col justify-between bg-[#baff00] p-5 text-[#0a0a0b] md:min-h-40 md:p-7">
              <span className="t-label tabular text-[#0a0a0b]/55">{String(i + 1).padStart(2, '0')}</span>
              <span className="t-h3 text-[clamp(1.3rem,2vw,1.8rem)]">{v}</span>
            </li>
          ))}
        </Reveal>
      </section>

      {pairs.length > 0 && (
        <section className="shell pb-16 md:pb-24" aria-labelledby="pair-title">
          <h2 id="pair-title" className="t-h2 mb-10 text-[clamp(2.2rem,4vw,3.6rem)]">
            {p.pair}
          </h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 lg:grid-cols-4">
            {pairs.map((pp, i) => (
              <li key={pp.slug}>
                <ProductCard product={pp} index={i} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Phones: slim bag bar once the main button is out of view. */}
      <AnimatePresence>
        {buyable && stickyBar && (
          <m.div
            initial={{ y: '110%' }}
            animate={{ y: 0 }}
            exit={{ y: '110%' }}
            transition={{ duration: 0.5, ease }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-ivory/10 bg-onyx/95 p-3 backdrop-blur-md lg:hidden"
          >
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{product.name}</p>
                <p className="text-xs text-stone">
                  <Price value={product.price} /> {size ? `· ${size}` : ''}
                </p>
              </div>
              <Button onClick={onAdd}>{size ? p.add : p.selectSize}</Button>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{guide && <SizeGuide onClose={() => setGuide(false)} />}</AnimatePresence>
    </>
  )
}

/*
  Photos. Large screens: a mosaic, the first one full width, then pairs,
  scrolling past the sticky information. Phones: a swipe rail with a counter.
*/
function Gallery({ images, focus = [], name, labels }) {
  const rail = useRef(null)
  const [i, setI] = useState(0)
  const onScroll = () => {
    const el = rail.current
    if (!el) return
    setI(Math.round(el.scrollLeft / el.clientWidth))
  }
  return (
    <div className="lg:col-span-7">
      <div className="relative lg:hidden">
        <ul ref={rail} onScroll={onScroll} className="rail -mx-4 flex snap-x snap-mandatory overflow-x-auto md:-mx-8" aria-label={name}>
          {images.map((img, n) => (
            <li key={img} className="w-full shrink-0 snap-center px-4 md:px-8">
              <div className="aspect-[4/5] overflow-hidden rounded-[2px] bg-sand">
                <Img image={img} alt={labels.photo(n + 1, images.length)} grade={false} eager={n === 0} sizes="100vw" className="h-full w-full object-cover" style={{ objectPosition: focus[n] }} />
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between">
          <div className="relative h-[3px] w-28 overflow-hidden rounded-[2px] bg-ivory/15" aria-hidden="true">
            <span className="absolute inset-y-0 left-0 bg-ivory transition-[width] duration-500" style={{ width: `${((i + 1) / images.length) * 100}%` }} />
          </div>
          <p className="t-label tabular text-stone">
            {String(i + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
          </p>
        </div>
      </div>

      <ul className="hidden grid-cols-2 gap-2 lg:grid">
        {images.map((img, n) => (
          <li key={img} className={n === 0 ? 'col-span-2' : ''}>
            <div className={`overflow-hidden rounded-[2px] bg-sand ${n === 0 ? 'aspect-[5/6]' : 'aspect-[4/5]'}`}>
              <Img
                image={img}
                alt={labels.photo(n + 1, images.length)}
                grade={false}
                eager={n === 0}
                sizes={n === 0 ? '58vw' : '29vw'}
                className="h-full w-full object-cover transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] hover:scale-[1.03]"
                style={{ objectPosition: focus[n] }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Fold({ title, open = false, children }) {
  const [on, setOn] = useState(open)
  const id = `fold-${title.replace(/\W+/g, '-').toLowerCase()}`
  return (
    <div className="border-b border-ivory/10">
      <button type="button" aria-expanded={on} aria-controls={id} onClick={() => setOn(!on)} className="flex w-full items-center justify-between py-4 text-left">
        <span className="t-label">{title}</span>
        <Plus size={14} className={`transition-transform duration-500 ease-[var(--ease-out-expo)] ${on ? 'rotate-45' : ''}`} aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {on && (
          <m.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease }}
            className="overflow-hidden"
          >
            <div className="pb-5 text-sm leading-relaxed text-ivory/75">{children}</div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* Coming soon: one email field, sent to the newsletter endpoint with the product tag. */
function Notify({ product }) {
  const p = useArea('shop').product
  const { lang } = useContent()
  const [email, setEmail] = useState('')
  const [hp, setHp] = useState('')
  const [state, setState] = useState('idle')
  const submit = async (e) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !validateHoneypot(hp)) return setState('error')
    if (!newsletterRateLimiter.isAllowed()) return setState('error')
    const api = endpoint(import.meta.env.VITE_NEWSLETTER_API, '/forms/newsletter')
    try {
      if (api) {
        await fetch(api, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sanitizeObject({ email, lang, tag: `notify-${product.slug}` })),
        })
      }
      setState('done')
    } catch {
      setState('error')
    }
  }
  if (state === 'done') {
    return (
      <p className="flex items-center gap-2 rounded-[2px] bg-ivory/[0.06] p-4 text-sm">
        <Check size={16} weight="bold" aria-hidden="true" /> {p.notifyDone}
      </p>
    )
  }
  return (
    <form onSubmit={submit} noValidate>
      <label className="t-label mb-2 block" htmlFor="notify-email">
        {p.notify}
      </label>
      <div className="flex flex-col gap-1.5 min-[400px]:flex-row">
        <input
          id="notify-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={p.email}
          aria-invalid={state === 'error'}
          className="h-14 min-w-0 flex-1 rounded-[2px] border border-ivory/15 bg-transparent px-4 outline-none focus:border-ivory"
        />
        <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hidden" aria-hidden="true" />
        <Button type="submit" size="xl">
          {p.notifyCta}
        </Button>
      </div>
      <p className="mt-2 text-sm text-stone">{p.notifyHint}</p>
    </form>
  )
}

/* Size guide: a panel from the right, with the table and how to measure. */
function SizeGuide({ onClose }) {
  const g = useArea('shop').sizes
  const lenis = useLenis()
  const closeRef = useRef(null)
  useEffect(() => {
    lenis?.stop()
    closeRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      lenis?.start()
      window.removeEventListener('keydown', onKey)
    }
  }, [lenis, onClose])
  // Rendered into <body>: inside <main> it would sit under the header and the header would catch the clicks.
  return createPortal(
    <div className="fixed inset-0 z-[66]" role="dialog" aria-modal="true" aria-labelledby="guide-title" data-lenis-prevent>
      <m.button type="button" tabIndex={-1} aria-label={g.title} onClick={onClose} className="absolute inset-0 h-full w-full cursor-default bg-[#0a0a0b]/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <m.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.6, ease }}
        className="absolute inset-y-0 right-0 w-full max-w-[520px] overflow-y-auto bg-onyx p-6 md:p-10"
      >
        <div className="flex items-start justify-between">
          <h2 id="guide-title" className="t-display text-[2.8rem]">
            {g.title}
          </h2>
          <button ref={closeRef} type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-[2px] hover:bg-ivory/[0.07]" aria-label="Close">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-4 text-stone">{g.intro}</p>
        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className="t-label text-left text-stone">
              {g.head.map((h) => (
                <th key={h} className="border-b border-ivory/10 pb-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {g.rows.map((r) => (
              <tr key={r[0]} className="tabular">
                {r.map((c, i) => (
                  <td key={i} className={`border-b border-ivory/10 py-3.5 ${i === 0 ? 'font-serif text-lg' : ''}`}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-6 text-xs text-stone">{g.note}</p>
      </m.div>
    </div>,
    document.body,
  )
}
