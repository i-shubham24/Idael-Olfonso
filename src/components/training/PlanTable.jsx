import { Check } from '@phosphor-icons/react'
import { plans, programs } from '../../content/catalog/training'
import { useArea, useL } from '../../lib/i18n'
import { TLink } from '../../lib/transition'
import { usePlan } from '../../lib/member'
import { PlanAction, YourPlanBadge } from './PlanButtons'
import { Price } from '../shop/parts'

/* A filled check for included, a small empty square for not included. */
function Mark({ on, labels }) {
  return on ? (
    <span className="inline-grid h-6 w-6 place-items-center rounded-[2px] bg-ivory text-onyx">
      <Check size={13} weight="bold" aria-hidden="true" />
      <span className="sr-only">{labels.included}</span>
    </span>
  ) : (
    <span className="inline-block h-3 w-3 rounded-[1px] border border-ivory/25">
      <span className="sr-only">{labels.notIncluded}</span>
    </span>
  )
}

/* The price as one huge serif numeral; the formatted amount stays readable below it. */
function BigPrice({ plan, p }) {
  return (
    <div>
      <p className="flex items-start gap-2 leading-none" aria-hidden="true">
        <span className="t-label mt-3 text-stone">CHF</span>
        <span className="t-display tabular text-[clamp(4.5rem,7vw,7rem)]">{plan.price}</span>
      </p>
      <p className="mt-2 text-sm text-stone">
        <Price value={plan.price} /> {p.perMonth}
      </p>
    </div>
  )
}

/*
  The three plans as an editorial comparison: one tall column per plan with
  its huge price, then every workout and extra as a row of marks, the
  featured plan (Elevate) set on a pale panel that runs the full height.
  Phones get the same content stacked plan by plan.
*/
export default function PlanTable({ intro }) {
  const t = useArea('training')
  const p = t.plans
  const L = useL()

  const extras = [
    { key: 'live', label: p.live, has: (plan) => plan.live },
    { key: 'coaching', label: p.coaching, has: (plan) => plan.coaching > 0 },
  ]
  // The live rows lead to the live dates.
  const extraLabel = (x) => (
    <TLink to="/live" className="underline decoration-current/30 underline-offset-4 transition-colors hover:decoration-current">
      {x.label}
    </TLink>
  )
  // The pale column: the member's own plan, otherwise the recommended one.
  const { plan: mine } = usePlan()
  const lit = (plan) => (mine ? mine.id === plan.id : plan.featured)
  const col = (plan) => (lit(plan) ? 'bg-sand' : '')
  const badge = (plan) => !mine && plan.featured

  return (
    <>
      {/* Desktop: one table, plans as columns. */}
      <table className="hidden w-full border-separate border-spacing-0 lg:table">
        <caption className="sr-only">{p.compare}</caption>
        <thead>
          <tr>
            <td className="w-[28%] pb-8 pr-10 align-bottom">{intro}</td>
            {plans.map((plan) => (
              <th key={plan.id} scope="col" className={`rounded-t-[2px] px-7 pb-8 pt-7 text-left align-top font-normal ${col(plan)}`}>
                <p className="flex h-7 items-center justify-between gap-3">
                  <span className="t-label">{plan.name}</span>
                  {badge(plan) && <span className="t-label rounded-[2px] bg-[#baff00] px-2 py-1 text-[#0a0a0b]">{p.featured}</span>}
                  <YourPlanBadge plan={plan} />
                </p>
                <div className="mt-8">
                  <BigPrice plan={plan} p={p} />
                </div>
                <p className="mt-5 min-h-[4.5em] max-w-[26ch] text-[0.95rem] text-ivory/75">{L(plan.tagline)}</p>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="rowgroup" colSpan={1} className="t-label border-t border-ivory/10 pb-3 pt-6 text-left font-normal text-stone">
              {p.workouts}
            </th>
            {plans.map((plan) => (
              <td key={plan.id} className={`border-t border-ivory/10 px-7 pb-3 pt-6 text-sm text-stone ${col(plan)}`}>
                {p.programCount(plan.programs.length)}
              </td>
            ))}
          </tr>
          {programs.map((prog) => (
            <tr key={prog.slug}>
              <th scope="row" className="py-3 pr-6 text-left font-normal">
                <span className="font-serif text-[1.3rem]">{prog.name}</span>
                <span className="tabular ml-2 text-sm text-stone">{prog.minutes} min</span>
              </th>
              {plans.map((plan) => (
                <td key={plan.id} className={`px-7 py-3 ${col(plan)}`}>
                  <Mark on={plan.programs.includes(prog.slug)} labels={p} />
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="rowgroup" className="t-label border-t border-ivory/10 pb-3 pt-6 text-left font-normal text-stone">
              {p.extras}
            </th>
            {plans.map((plan) => (
              <td key={plan.id} className={`border-t border-ivory/10 pt-6 ${col(plan)}`} />
            ))}
          </tr>
          {extras.map((x) => (
            <tr key={x.key}>
              <th scope="row" className="max-w-[24ch] py-3 pr-6 text-left text-[0.95rem] font-normal">
                {extraLabel(x)}
              </th>
              {plans.map((plan) => (
                <td key={plan.id} className={`px-7 py-3 ${col(plan)}`}>
                  <Mark on={x.has(plan)} labels={p} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td />
            {plans.map((plan) => (
              <td key={plan.id} className={`rounded-b-[2px] px-7 pb-7 pt-8 ${col(plan)}`}>
                <PlanAction plan={plan} label={p.choose(plan.name)} variant={plan.featured ? 'gold' : 'ghost'} />
              </td>
            ))}
          </tr>
        </tfoot>
      </table>

      {/* Phones and tablets: plan by plan. */}
      <ul className="grid gap-4 md:grid-cols-2 lg:hidden">
        {plans.map((plan) => (
          <li key={plan.id} className={`rounded-[2px] p-6 ${lit(plan) ? 'bg-sand' : 'border border-ivory/10'}`}>
            <p className="flex flex-wrap items-center justify-between gap-2">
              <span className="t-label">{plan.name}</span>
              {badge(plan) && <span className="t-label rounded-[2px] bg-ivory px-2 py-1 text-onyx">{p.featured}</span>}
              <YourPlanBadge plan={plan} />
            </p>
            <div className="mt-6">
              <BigPrice plan={plan} p={p} />
            </div>
            <p className="mt-4 text-[0.95rem] text-ivory/75">{L(plan.tagline)}</p>
            <ul className="mt-6 grid gap-2.5">
              {programs.map((prog) => {
                const on = plan.programs.includes(prog.slug)
                return (
                  <li key={prog.slug} className={`flex items-center gap-3 ${on ? '' : 'text-ivory/35'}`}>
                    <Mark on={on} labels={p} />
                    <span className="font-serif text-[1.15rem]">{prog.name}</span>
                  </li>
                )
              })}
              {extras.map((x) => {
                const on = x.has(plan)
                return (
                  <li key={x.key} className={`flex items-center gap-3 text-[0.9rem] ${on ? '' : 'text-ivory/35'}`}>
                    <Mark on={on} labels={p} />
                    <span>{extraLabel(x)}</span>
                  </li>
                )
              })}
            </ul>
            <PlanAction plan={plan} label={p.choose(plan.name)} variant={plan.featured ? 'gold' : 'ghost'} className="mt-7" />
          </li>
        ))}
      </ul>
    </>
  )
}
