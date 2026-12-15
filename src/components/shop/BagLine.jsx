import { X } from '@phosphor-icons/react'
import { colours } from '../../content/catalog/products'
import { useArea, useContent, useL } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { TLink } from '../../lib/transition'
import Img from '../Img'
import { Price, Qty } from './parts'

/* Short date for event tickets, e.g. "Sa 23. Jan." */
export function useShortDate() {
  const { lang } = useContent()
  return (iso) =>
    new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso))
}

/*
  One line in the bag. `layout`:
    card  a tall card for the sideways tray on desktop
    row   a row for phones and the bag page
*/
export default function BagLine({ line, layout = 'row', onNavigate }) {
  const s = useArea('shop').bag
  const L = useL()
  const date = useShortDate()
  const { setQty, remove } = useStore()
  const ticket = line.kind === 'ticket'
  const href = ticket ? `/events/${line.item.slug}` : `/shop/${line.item.slug}`
  const name = ticket ? L(line.item.name) : line.item.name
  const image = ticket ? line.item.image : line.item.imagesByColour?.[line.colour]?.[0] ?? line.item.images[0]
  const meta = ticket
    ? [s.ticket, date(line.item.start)]
    : [`${s.size} ${line.size}`, L(colours[line.colour].name)]

  const photo = (
    <TLink to={href} onClick={onNavigate} className="relative block overflow-hidden rounded-[2px] bg-sand" tabIndex={-1} aria-hidden="true">
      <Img image={image} alt="" grade={ticket} width={400} sizes="160px" className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.04]" />
    </TLink>
  )

  if (layout === 'card') {
    return (
      <div className="flex w-[clamp(8.5rem,24dvh,13.5rem)] shrink-0 snap-start flex-col">
        <div className="relative aspect-[4/5]">
          {photo}
          <button
            type="button"
            onClick={() => remove(line.id)}
            className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-[2px] bg-white/80 text-ink backdrop-blur-sm transition-colors hover:bg-white"
            aria-label={`${s.remove}: ${name}`}
          >
            <X size={13} aria-hidden="true" />
          </button>
        </div>
        <TLink to={href} onClick={onNavigate} className="t-h3 mt-3 text-[1.2rem] leading-tight hover:underline">
          {name}
        </TLink>
        <p className="mt-1 text-[0.8rem] text-stone">{meta.join(' · ')}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <Qty value={line.qty} onChange={(q) => setQty(line.id, q)} labels={s} size="sm" />
          <Price value={line.total} className="text-sm" />
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[5.5rem_1fr] gap-4 sm:grid-cols-[7rem_1fr] sm:gap-5">
      <div className="aspect-[4/5]">{photo}</div>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <TLink to={href} onClick={onNavigate} className="t-h3 text-[1.25rem] leading-tight hover:underline sm:text-[1.45rem]">
              {name}
            </TLink>
            <p className="mt-1 text-[0.82rem] text-stone">{meta.join(' · ')}</p>
          </div>
          <Price value={line.total} className="pt-1 text-[0.95rem]" />
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <Qty value={line.qty} onChange={(q) => setQty(line.id, q)} labels={s} size="sm" />
          <button type="button" onClick={() => remove(line.id)} className="t-label text-stone underline-offset-4 transition-colors hover:text-ivory hover:underline">
            {s.remove}
          </button>
        </div>
      </div>
    </div>
  )
}
