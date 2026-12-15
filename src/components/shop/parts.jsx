import { Minus, Plus, Heart } from '@phosphor-icons/react'
import { colours } from '../../content/catalog/products'
import { useContent, useL } from '../../lib/i18n'
import { chf } from '../../lib/pricing'
import { useStore } from '../../lib/store'

/* CHF amount in Swiss format, tabular so columns of prices line up. */
export function Price({ value, className = '' }) {
  const { lang } = useContent()
  return <span className={`tabular whitespace-nowrap ${className}`}>{chf(value, lang)}</span>
}

/* Square quantity stepper: minus, the number, plus. */
export function Qty({ value, onChange, labels, max = 10, size = 'md', className = '' }) {
  const box = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'
  const btn = `grid ${box} place-items-center rounded-[2px] transition-colors duration-300 hover:bg-ivory/[0.08] disabled:opacity-30 disabled:hover:bg-transparent`
  return (
    <div className={`inline-flex items-center rounded-[2px] border border-ivory/15 ${className}`} role="group" aria-label={labels.qty}>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} aria-label={labels.less}>
        <Minus size={13} aria-hidden="true" />
      </button>
      <output className={`tabular grid ${size === 'sm' ? 'w-7' : 'w-9'} place-items-center text-sm`} aria-live="polite">
        {value}
      </output>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={labels.more}>
        <Plus size={13} aria-hidden="true" />
      </button>
    </div>
  )
}

/* Square colour chips. */
export function Swatches({ ids, className = '', size = 'h-3 w-3' }) {
  const L = useL()
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {ids.map((id) => (
        <span
          key={id}
          title={L(colours[id].name)}
          className={`${size} rounded-[1px] ring-1 ring-ivory/20 ring-offset-1 ring-offset-onyx`}
          style={{ background: colours[id].hex }}
        />
      ))}
    </span>
  )
}

/* Wishlist heart as a square button. */
export function WishButton({ slug, labels, className = '' }) {
  const { wish, toggleWish } = useStore()
  const on = wish.includes(slug)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        toggleWish(slug)
      }}
      aria-pressed={on}
      aria-label={on ? labels.unwish : labels.wish}
      className={`grid h-10 w-10 place-items-center rounded-[2px] transition-[background-color,transform] duration-300 active:scale-90 ${className}`}
    >
      <Heart size={18} weight={on ? 'fill' : 'regular'} className={on ? 'text-[#e0245e]' : ''} aria-hidden="true" />
    </button>
  )
}

/*
  Payment methods as quiet monochrome marks. Simple shapes and names only,
  so they sit calmly in the white theme next to each other.
*/
const MARKS = {
  twint: (
    <span className="font-sans text-[0.62rem] font-bold tracking-[0.08em]">TWINT</span>
  ),
  visa: <span className="font-sans text-[0.7rem] font-extrabold italic tracking-[0.02em]">VISA</span>,
  mastercard: (
    <svg viewBox="0 0 30 18" className="h-3.5 w-auto" aria-hidden="true">
      <circle cx="11" cy="9" r="7" fill="currentColor" opacity="0.85" />
      <circle cx="19" cy="9" r="7" fill="currentColor" opacity="0.45" />
    </svg>
  ),
  applepay: <span className="font-sans text-[0.6rem] font-semibold">Apple Pay</span>,
  googlepay: <span className="font-sans text-[0.62rem] font-semibold">G Pay</span>,
  postfinance: <span className="font-sans text-[0.58rem] font-semibold tracking-[0.02em]">PostFinance</span>,
}
const MARK_NAMES = {
  twint: 'TWINT',
  visa: 'Visa',
  mastercard: 'Mastercard',
  applepay: 'Apple Pay',
  googlepay: 'Google Pay',
  postfinance: 'PostFinance',
}

export function PayMarks({ className = '' }) {
  const { shop } = useContent()
  return (
    <ul className={`flex flex-wrap items-center gap-1.5 ${className}`} aria-label={shop.payments.map((p) => MARK_NAMES[p]).join(', ')}>
      {shop.payments.map((p) => (
        <li key={p} aria-hidden="true" className="grid h-6 min-w-10 place-items-center rounded-[2px] border border-ivory/12 px-1.5 text-ivory/70">
          {MARKS[p]}
        </li>
      ))}
    </ul>
  )
}

/*
  Free shipping meter, drawn like a measuring tape: ticks every CHF 10,
  the fill in volt, the threshold marked at the end.
*/
export function ShipMeter({ progress, label, className = '' }) {
  return (
    <div className={className}>
      <p className="t-label mb-2.5 flex items-center justify-between text-ivory/70">
        <span>{label}</span>
        <span className="tabular">{Math.round(progress * 100)}%</span>
      </p>
      <div className="relative h-1.5 overflow-hidden rounded-[2px] bg-ivory/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label={label}>
        <div className="ship-fill absolute inset-y-0 left-0 bg-gold transition-[width] duration-700 ease-[var(--ease-out-expo)]" style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  )
}
