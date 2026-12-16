import { TLink } from '../lib/transition'

/*
  Two kinds of button, nothing more:
  gold  the one main action (booking), always worded the same
  ghost everything secondary
  `ivory` and `ink` exist for the light section and old call sites.
*/
const VARIANTS = {
  gold: 'bg-gold text-ink hover:bg-gold-2',
  ivory: 'bg-gold text-ink hover:bg-gold-2',
  ghost: 'bg-ivory/[0.08] text-ivory hover:bg-ivory/[0.16]',
  ink: 'bg-[#0a0a0b] text-white hover:bg-[#1e1e24]',
  'ghost-ink': 'bg-ink/[0.07] text-ink hover:bg-ink/[0.14]',
}

const SIZES = {
  sm: 'min-h-10 px-5 text-[0.66rem]',
  md: 'min-h-12 px-6 text-[0.7rem] sm:px-7',
  lg: 'min-h-14 px-7 text-[0.72rem] sm:px-9',
  xl: 'min-h-14 px-8 text-[0.74rem] sm:px-10',
}

const finePointer = () => window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches

function lean(e) {
  if (e.pointerType !== 'mouse' || !finePointer()) return
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5
  const y = (e.clientY - r.top) / r.height - 0.5
  el.style.transform = `translate(${(x * 12).toFixed(1)}px, ${(y * 8).toFixed(1)}px)`
}

function settle(e) {
  e.currentTarget.style.transform = ''
}

export default function Button({
  to,
  href,
  variant = 'gold',
  size = 'md',
  // The main action leans toward the pointer a little (mouse only).
  magnetic = variant === 'gold',
  full = false,
  className = '',
  children,
  ...rest
}) {
  const cls = `inline-flex select-none items-center justify-center gap-3 rounded-[2px] text-center font-medium uppercase leading-snug tracking-[0.18em] [font-stretch:108%] transition-[background-color,color,box-shadow,transform] duration-500 ease-[var(--ease-out-expo)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant] ?? VARIANTS.gold} ${SIZES[size]} ${full ? 'w-full' : ''} ${className}`

  const pull = magnetic ? { onPointerMove: lean, onPointerLeave: settle } : {}

  if (to) {
    return (
      <TLink to={to} className={cls} {...pull} {...rest}>
        {children}
      </TLink>
    )
  }
  if (href) {
    const rel = rest.target === '_blank' && !rest.rel ? 'noopener noreferrer' : rest.rel
    return (
      <a href={href} className={cls} {...pull} {...rest} rel={rel}>
        {children}
      </a>
    )
  }
  return (
    <button type="button" className={cls} {...pull} {...rest}>
      {children}
    </button>
  )
}
