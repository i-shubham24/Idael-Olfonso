import { colours } from '../../content/catalog/products'
import { useArea, useContent, useL } from '../../lib/i18n'
import { Mark } from '../Logo'
import { Price } from './parts'
import { useShortDate } from './BagLine'

/*
  The order as a printed receipt: paper on the pale ground, a hairline rule
  between parts, a perforated bottom edge and a stamp in the corner.
  Used beside the bag, in the checkout and on the confirmation.

  totals   result of priceBag()
  number   order number (confirmation only)
  method   delivery method label, when chosen
  children extra rows under the total (buttons, notes)
*/
export default function Receipt({ totals, number, method, paid, stamp = true, className = '', children }) {
  const c = useArea('checkout')
  const bag = useArea('shop').bag
  const { lang } = useContent()
  const L = useL()
  const date = useShortDate()
  const today = new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : 'en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())

  return (
    <div className={`receipt relative ${className}`}>
      <div className="receipt-paper relative bg-white px-6 pb-10 pt-6 text-[#0a0a0b] shadow-[0_30px_60px_-35px_rgb(0_0_0/0.35)] md:px-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Mark className="h-7 w-auto" />
            <span className="font-sans text-[0.8rem] font-semibold uppercase tracking-[0.14em] [font-stretch:125%]">Okyfit</span>
          </div>
          <div className="text-right">
            <p className="t-label text-[#0a0a0b]/55">{c.summary.receipt}</p>
            <p className="tabular mt-1 text-[0.78rem] text-[#0a0a0b]/70">{number ?? today}</p>
          </div>
        </div>

        <Rule />

        <ul className="grid gap-3">
          {totals.lines.map((l) => (
            <li key={l.id} className="grid grid-cols-[1.6rem_1fr_auto] items-baseline gap-2 text-[0.88rem]">
              <span className="tabular text-[#0a0a0b]/55">{l.qty}×</span>
              <span className="min-w-0">
                <span className="block truncate">{l.kind === 'ticket' ? L(l.item.name) : l.item.name}</span>
                <span className="block text-[0.75rem] text-[#0a0a0b]/55">
                  {l.kind === 'ticket' ? `${bag.ticket} · ${date(l.item.start)}` : `${l.size} · ${L(colours[l.colour].name)}`}
                </span>
              </span>
              <Price value={l.total} />
            </li>
          ))}
        </ul>

        <Rule />

        <dl className="grid gap-1.5 text-[0.88rem]">
          <div className="flex justify-between">
            <dt className="text-[#0a0a0b]/60">{bag.subtotal}</dt>
            <dd>
              <Price value={totals.subtotal} />
            </dd>
          </div>
          {totals.needsShipping && (
            <div className="flex justify-between gap-4">
              <dt className="text-[#0a0a0b]/60">
                {bag.shipping}
                {method && <span className="block text-[0.75rem]">{method}</span>}
              </dt>
              <dd>{totals.free || (totals.shippingKnown && totals.shipping === 0) ? bag.shippingFree : totals.shippingKnown ? <Price value={totals.shipping} /> : bag.shippingLater}</dd>
            </div>
          )}
        </dl>

        <div className="mt-4 flex items-baseline justify-between border-t-2 border-[#0a0a0b] pt-3">
          <span className="t-label">{bag.total} CHF</span>
          <Price value={totals.total} className="font-serif text-[2.1rem] leading-none" />
        </div>
        {totals.vat != null && <p className="mt-1 text-right text-[0.72rem] text-[#0a0a0b]/55">{bag.vat(8.1)}</p>}
        {paid && <p className="mt-3 text-[0.78rem] text-[#0a0a0b]/60">{paid}</p>}

        {children && <div className="mt-6">{children}</div>}

        {stamp && (
          <div className="mt-6 flex justify-end" aria-hidden="true">
            <span className="pointer-events-none -rotate-[6deg] select-none rounded-[2px] border-2 border-[#5c9300] px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.2em] text-[#5c9300] opacity-80 mix-blend-multiply">
              {c.summary.stamp}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

function Rule() {
  return <div className="my-5 h-px bg-[#0a0a0b]/15" aria-hidden="true" />
}
