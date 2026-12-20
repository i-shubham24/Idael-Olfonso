import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { m } from 'motion/react'
import { ArrowRight } from '@phosphor-icons/react'
import { useArea, useContent } from '../../lib/i18n'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { useReducedMotion } from '../../lib/media'
import { useStore } from '../../lib/store'
import { priceBag } from '../../lib/pricing'
import { orderPageUrl, readOrder, saveOrder } from '../../lib/checkout'
import Button from '../../components/Button'
import { TrialButton } from '../../components/training/PlanButtons'
import Receipt from '../../components/shop/Receipt'
import { TLink } from '../../lib/transition'

const ease = [0.16, 1, 0.3, 1]

/*
  Order confirmed. The receipt slides out of a dark slot like a till roll,
  then the next steps light up one after another.
  Live mode: Stripe returns here with ?payment_intent=…&redirect_status=…
*/
export default function Success() {
  const c = useArea('checkout')
  const d = c.done
  const { t } = useContent()
  const [params] = useSearchParams()
  const { clear } = useStore()
  const reduced = useReducedMotion()
  const number = params.get('order')
  const redirect = params.get('redirect_status')
  const [order] = useState(() => {
    const o = readOrder()
    return o && (!number || o.number === number) ? o : null
  })
  const failed = redirect && redirect !== 'succeeded'
  useDocumentTitle(d.kicker)

  // A live payment came back successful: the bag can go now.
  useEffect(() => {
    if (redirect === 'succeeded') {
      clear()
      if (order && !order.paidAt) saveOrder({ ...order, paidAt: Date.now() })
    }
  }, [redirect, order, clear])

  const totals = useMemo(() => (order ? priceBag(order.lines, order.delivery || undefined) : null), [order])
  const tickets = totals && totals.lines.every((l) => l.kind === 'ticket')
  const steps = tickets ? d.ticketSteps : d.steps

  if (failed) {
    return (
      <section className="shell min-h-[70svh] pb-16 pt-24 md:pt-28">
        <h1 className="t-display text-[clamp(3rem,6vw,5.5rem)]">{c.title}</h1>
        <p className="t-lead mt-6 max-w-[44ch] text-stone">{c.errors.failed}</p>
        <Button to="/checkout" size="lg" className="mt-8">
          {c.title}
        </Button>
      </section>
    )
  }

  return (
    <section className="min-h-svh bg-sand pb-16 pt-24 md:pt-28" aria-labelledby="done-title">
      <div className="shell grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6">
          <m.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="t-label inline-flex items-center gap-2.5">
            <span className="h-2 w-2 bg-gold" aria-hidden="true" /> {d.kicker}
          </m.p>
          <h1 id="done-title" className="t-display mt-6 text-[clamp(3.2rem,7vw,6.6rem)]">
            {d.title(order?.name)}
          </h1>
          <p className="t-lead mt-6 max-w-[42ch] text-ivory/75">{order ? d.text : d.missing}</p>
          {order && (
            <dl className="mt-10 grid max-w-[460px] grid-cols-2 gap-6">
              <div>
                <dt className="t-label text-stone">{d.order}</dt>
                <dd className="tabular mt-2 font-serif text-[1.8rem] leading-none">{order.number}</dd>
              </div>
              {order.method && (
                <div>
                  <dt className="t-label text-stone">{d.paid}</dt>
                  <dd className="mt-2 font-serif text-[1.8rem] leading-none">{order.method}</dd>
                </div>
              )}
            </dl>
          )}
          {order && !failed && orderPageUrl(order.number, order.key) && (
            <p className="mt-8">
              <Button href={orderPageUrl(order.number, order.key)} variant="ghost" size="lg">
                {d.orderPage}
              </Button>
              <span className="mt-3 block text-sm text-stone">{d.orderPageText}</span>
            </p>
          )}

          <h2 className="t-label mt-14 text-stone">{d.next}</h2>
          <ol className="mt-5 grid gap-0">
            {steps.map((s, i) => (
              <m.li
                key={s.title}
                initial={reduced ? false : { opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, ease, delay: 1.2 + i * 0.25 }}
                className="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-ivory/10 py-5"
              >
                <span className={`t-display tabular text-[1.6rem] leading-none ${i === 0 ? 'text-gold' : 'text-ivory/35'}`}>{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className="t-h3 block text-[1.35rem]">{s.title}</span>
                  <span className="mt-1 block text-sm text-stone">{s.text}</span>
                </span>
              </m.li>
            ))}
          </ol>

          <div className="mt-10 flex flex-wrap gap-2">
            <TrialButton label={d.team} />
            <Button to="/shop" variant="ghost" size="lg">
              {d.shop}
            </Button>
          </div>
          <p className="mt-4 max-w-[40ch] text-sm text-stone">{d.teamText}</p>
        </div>

        {totals && (
          <div className="lg:col-span-5 lg:col-start-8">
            {/* The slot the receipt comes out of. */}
            <div className="relative z-10 mx-auto h-4 w-[calc(100%+1.5rem)] -translate-x-3 rounded-[2px] bg-[#0a0a0b] shadow-[0_8px_16px_-6px_rgb(0_0_0/0.5)]" aria-hidden="true" />
            <div className="-mt-2 overflow-hidden px-1 pb-6">
              <m.div initial={reduced ? false : { y: '-100%' }} animate={{ y: 0 }} transition={{ duration: 2.2, ease: [0.45, 0, 0.2, 1], delay: 0.2 }}>
                <Receipt
                  totals={totals}
                  number={order.number}
                  method={order.delivery ? c.delivery.methods[order.delivery].name : null}
                  paid={order.method ? `${d.paid}: ${order.method}` : null}
                >
                  {order.demo && <p className="rounded-[2px] bg-sand p-2.5 text-center text-[0.75rem] text-[#0a0a0b]/60">{d.demo}</p>}
                </Receipt>
              </m.div>
            </div>
            <p className="text-center text-sm text-stone">
              <TLink to="/shipping" className="underline-offset-4 hover:underline">
                {t.routes.shipping}
              </TLink>
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
