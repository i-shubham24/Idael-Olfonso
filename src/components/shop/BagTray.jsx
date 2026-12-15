import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Lock, X } from '@phosphor-icons/react'
import { useArea, useContent } from '../../lib/i18n'
import { useLenis } from '../../lib/scroll'
import { useIsDesktop } from '../../lib/media'
import { useStore } from '../../lib/store'
import { chf } from '../../lib/pricing'
import { products, isBuyable } from '../../content/catalog/products'
import { TLink } from '../../lib/transition'
import Button from '../Button'
import Img from '../Img'
import BagLine from './BagLine'
import { PayMarks, Price, ShipMeter } from './parts'

const ease = [0.16, 1, 0.3, 1]
const curtain = [0.76, 0, 0.24, 1]

/*
  The bag, as a tray that drops down from the header like the menu curtain
  (on phones it rises from the bottom). The pieces lie side by side as
  cards, a measuring tape shows how far it is to free shipping, and the
  ledger with the checkout button sits on the right. Opened by the bag
  icon and every "Add to bag".
*/
export default function BagTray() {
  const { open, setOpen } = useStore()
  const { pathname } = useLocation()

  // Never left open behind a new page.
  useEffect(() => setOpen(false), [pathname, setOpen])

  return <AnimatePresence>{open && <Tray onClose={() => setOpen(false)} />}</AnimatePresence>
}

function Tray({ onClose }) {
  const s = useArea('shop').bag
  const { lang } = useContent()
  const { totals, lines, added } = useStore()
  const lenis = useLenis()
  const desktop = useIsDesktop()
  const closeRef = useRef(null)
  const railRef = useRef(null)
  const empty = totals.lines.length === 0
  const inBag = new Set(lines.filter((l) => l.kind === 'product').map((l) => l.sku))
  const suggest = products.filter((p) => isBuyable(p) && !inBag.has(p.sku)).slice(0, 2)
  const goods = totals.lines.some((l) => l.kind === 'product')

  useEffect(() => {
    lenis?.stop()
    const prev = document.activeElement
    document.documentElement.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      lenis?.start()
      document.documentElement.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      prev?.focus?.({ preventScroll: true })
    }
  }, [lenis, onClose])

  // Bring the piece just added into view in the sideways rail.
  useEffect(() => {
    if (!added || !railRef.current) return
    // Scroll the rail sideways only; scrollIntoView would also scroll the panel and hide the title.
    const rail = railRef.current
    const el = rail.querySelector(`[data-line="${CSS.escape(added.id)}"]`)
    if (el) rail.scrollTo({ left: rail.scrollLeft + el.getBoundingClientRect().left - rail.getBoundingClientRect().left - (rail.clientWidth - el.clientWidth) / 2, behavior: 'smooth' })
  }, [added])

  const panelMotion = desktop
    ? {
        initial: { clipPath: 'inset(0% 0% 100% 0%)' },
        animate: { clipPath: 'inset(0% 0% 0% 0%)', transition: { duration: 0.8, ease: curtain } },
        exit: { clipPath: 'inset(0% 0% 100% 0%)', transition: { duration: 0.6, ease: curtain } },
      }
    : {
        initial: { y: '100%' },
        animate: { y: 0, transition: { duration: 0.7, ease } },
        exit: { y: '100%', transition: { duration: 0.45, ease: curtain } },
      }

  return (
    <div className="fixed inset-0 z-[65]" role="dialog" aria-modal="true" aria-labelledby="bag-title" data-lenis-prevent>
      <motion.button
        type="button"
        aria-label={s.continue}
        tabIndex={-1}
        className="absolute inset-0 h-full w-full cursor-default bg-[#0a0a0b]/45 backdrop-blur-[3px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.4, delay: 0.15 } }}
        onClick={onClose}
      />
      <motion.div
        {...panelMotion}
        className="absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-[2px] bg-onyx text-ivory shadow-[0_-30px_80px_-30px_rgb(0_0_0/0.4)] lg:bottom-auto lg:top-0 lg:max-h-[min(92dvh,760px)] lg:rounded-none"
      >
        {/* Head: big title with the count set as an exponent, close on the right. */}
        <div className="shell flex shrink-0 items-start justify-between pb-3 pt-5 lg:pt-6">
          <h2 id="bag-title" className="t-display text-[clamp(2.4rem,4.6vw,4.2rem)]">
            {s.title}
            <sup className="t-label tabular ml-2 align-super text-[0.75rem] text-stone">{String(totals.count).padStart(2, '0')}</sup>
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="t-label -mr-2 mt-1 inline-flex h-10 items-center gap-2.5 rounded-[2px] px-3 transition-colors hover:bg-ivory/[0.07]"
          >
            <X size={15} aria-hidden="true" /> {s.continue}
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {empty ? (
            <Empty onClose={onClose} />
          ) : (
            <div className="shell grid gap-8 pb-6 lg:h-full lg:grid-cols-12 lg:gap-10 lg:pb-10">
              <div className="min-w-0 lg:col-span-8">
                {goods && (
                  <ShipMeter
                    progress={totals.freeProgress}
                    label={totals.free ? s.freeDone : s.freeLeft(chf(totals.freeLeft, lang))}
                    className="mb-7 max-w-[560px]"
                  />
                )}
                {/* Desktop: cards side by side. Phones: one row per piece. */}
                <ul ref={railRef} className="rail hidden snap-x gap-5 overflow-x-auto pb-2 lg:flex">
                  <AnimatePresence initial={false}>
                    {totals.lines.map((line) => (
                      <motion.li
                        key={line.id}
                        data-line={line.id}
                        layout
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.3 } }}
                        transition={{ duration: 0.7, ease }}
                      >
                        <BagLine line={line} layout="card" onNavigate={onClose} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <ul className="grid gap-5 lg:hidden">
                  {totals.lines.map((line) => (
                    <li key={line.id}>
                      <BagLine line={line} onNavigate={onClose} />
                    </li>
                  ))}
                </ul>
              </div>

              <aside className="flex flex-col gap-5 lg:col-span-4">
                <dl className="grid gap-2 text-sm">
                  <div className="flex justify-between text-stone">
                    <dt>{s.subtotal}</dt>
                    <dd>
                      <Price value={totals.subtotal} />
                    </dd>
                  </div>
                  {goods && (
                    <div className="flex justify-between text-stone">
                      <dt>{s.shipping}</dt>
                      <dd>{totals.free ? s.shippingFree : s.shippingLater}</dd>
                    </div>
                  )}
                  <div className="mt-2 flex items-baseline justify-between border-t border-ivory/10 pt-4">
                    <dt className="t-label">{s.total}</dt>
                    <dd>
                      <Price value={totals.total} className="font-serif text-[2rem] leading-none" />
                    </dd>
                  </div>
                </dl>
                <Button to="/checkout" size="lg" full onClick={onClose}>
                  <Lock size={14} weight="bold" aria-hidden="true" /> {s.checkout}
                </Button>
                <div className="flex items-center justify-between gap-4">
                  <TLink to="/bag" onClick={onClose} className="t-label inline-flex shrink-0 items-center gap-2 whitespace-nowrap underline-offset-4 hover:underline">
                    {s.view} <ArrowRight size={12} aria-hidden="true" />
                  </TLink>
                  <PayMarks className="justify-end" />
                </div>
                <p className="text-[0.8rem] text-stone">{goods ? s.note : s.ticketsOnly}</p>

                {suggest.length > 0 && (
                  <div className="mt-1 hidden border-t border-ivory/10 pt-5 lg:block">
                    <p className="t-label mb-3 text-stone">{s.suggest}</p>
                    <ul className="grid grid-cols-2 gap-3">
                      {suggest.map((p) => (
                        <li key={p.slug}>
                          <TLink to={`/shop/${p.slug}`} onClick={onClose} className="group flex items-center gap-3">
                            <span className="block h-16 w-12 shrink-0 overflow-hidden rounded-[2px] bg-sand">
                              <Img image={p.images[0]} alt="" grade={false} width={200} sizes="48px" className="h-full w-full object-cover" />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-[0.85rem] group-hover:underline">{p.name}</span>
                              <Price value={p.price} className="text-[0.78rem] text-stone" />
                            </span>
                          </TLink>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}

function Empty({ onClose }) {
  const s = useArea('shop').bag
  const show = products.filter(isBuyable).slice(0, 3)
  return (
    <div className="shell grid gap-8 pb-10 lg:grid-cols-12 lg:items-end">
      <div className="lg:col-span-5">
        <p className="t-h2 text-[clamp(1.8rem,3vw,2.6rem)]">{s.empty}</p>
        <p className="mt-3 max-w-[38ch] text-stone">{s.emptyText}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button to="/shop" onClick={onClose}>
            {s.toShop}
          </Button>
          <Button to="/training" variant="ghost" onClick={onClose}>
            {s.toTraining}
          </Button>
        </div>
      </div>
      <ul className="grid grid-cols-3 gap-3 lg:col-span-6 lg:col-start-7">
        {show.map((p) => (
          <li key={p.slug}>
            <TLink to={`/shop/${p.slug}`} onClick={onClose} className="group block">
              <span className="block aspect-[4/5] overflow-hidden rounded-[2px] bg-sand">
                <Img image={p.images[0]} alt="" grade={false} width={400} sizes="15vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
              </span>
              <span className="mt-2 block truncate text-sm">{p.name}</span>
            </TLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
