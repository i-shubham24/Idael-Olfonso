import { ArrowRight, Check, Play } from '@phosphor-icons/react'
import { plans } from '../../content/catalog/training'
import { useContent } from '../../lib/i18n'
import { usePlan } from '../../lib/member'
import Button from '../Button'

/*
  Buttons that change once someone has a plan:

  TrialButton  visitors: the free trial (to the plans). Members: their workouts.
  PlanAction   one plan's button. Visitors: start it. Members: "Current plan"
               on their own plan, "Switch to …" on the others (no new free week).
  TrialNote    a "7 days free" line that members do not need to see.

  The member comes from lib/member.js (demo until the members area is built).
*/
export function TrialButton({ label, size = 'lg', variant = 'gold', className = '' }) {
  const { t } = useContent()
  const { hasPlan } = usePlan()
  if (hasPlan) {
    return (
      <Button to="/members#workouts" size={size} variant={variant} className={className}>
        <Play size={14} weight="fill" aria-hidden="true" /> {t.nav.workouts}
      </Button>
    )
  }
  return (
    <Button to="/training#plans" size={size} variant={variant} className={className}>
      {label}
    </Button>
  )
}

export function PlanAction({ plan, label, variant, size, full = true, className = '', arrow = false, onCurrent = 'light' }) {
  const { t } = useContent()
  const { plan: mine } = usePlan()

  if (mine?.id === plan.id) {
    // Not a link: it is already theirs. Volt on light panels, white on volt ones.
    const look = onCurrent === 'volt' ? 'bg-[#0a0a0b] text-[#baff00]' : 'bg-[#baff00] text-[#0a0a0b]'
    const pad = size === 'lg' ? 'min-h-14' : 'min-h-12'
    return (
      <p className={`t-label inline-flex ${pad} items-center justify-center gap-2.5 rounded-[2px] px-6 ${look} ${full ? 'w-full' : ''} ${className}`}>
        <Check size={14} weight="bold" aria-hidden="true" /> {t.member.current}
      </p>
    )
  }
  const text = mine ? t.member.switchTo(plan.name) : label
  return (
    <Button to={`/checkout/plan/${plan.id}`} variant={mine ? 'ghost-ink' : variant} size={size} full={full} className={`group ${className}`} aria-label={mine || label.includes(plan.name) ? undefined : `${label}: ${plan.name}`}>
      {text}
      {arrow && <ArrowRight size={14} aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1" />}
    </Button>
  )
}

/** A small badge for the member's own plan, or null. */
export function YourPlanBadge({ plan, className = '' }) {
  const { t } = useContent()
  const { plan: mine } = usePlan()
  if (mine?.id !== plan.id) return null
  return <span className={`t-label rounded-[2px] bg-[#baff00] px-2 py-1 text-[#0a0a0b] ${className}`}>{t.member.yourPlan}</span>
}

/** Children only for visitors without a plan (free trial notes). */
export function TrialNote({ children }) {
  const { hasPlan } = usePlan()
  return hasPlan ? null : children
}

/** True when the member's plan includes this workout. */
export function useHasWorkout(slug) {
  const { plan } = usePlan()
  return Boolean(plan?.programs.includes(slug))
}

/** The next plan up from the member's that includes a workout (or the smallest one that does). */
export function planFor(slug, current) {
  const rank = (p) => plans.findIndex((x) => x.id === p.id)
  const including = plans.filter((p) => p.programs.includes(slug))
  return including.find((p) => !current || rank(p) > rank(current)) ?? including[0]
}
