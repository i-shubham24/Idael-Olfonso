import { Plus } from '@phosphor-icons/react'
import Title from '../Title'

/* Questions as native disclosure rows: the plus turns into a cross when open. */
export default function Faq({ title, items, id = 'faq' }) {
  return (
    <section id={id} className="shell grid gap-10 py-16 md:py-24 lg:grid-cols-12" aria-labelledby={`${id}-title`}>
      <div className="lg:col-span-4">
        <Title id={`${id}-title`} className="t-display text-[clamp(3rem,6vw,5.5rem)]">
          {title}
        </Title>
      </div>
      <ul className="lg:col-span-7 lg:col-start-6">
        {items.map((item) => (
          <li key={item.q} className="border-t border-ivory/10 last:border-b">
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
                <span className="font-serif text-[1.35rem] leading-snug md:text-[1.6rem]">{item.q}</span>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[2px] border border-ivory/15 transition-[transform,background-color] duration-500 ease-[var(--ease-out-expo)] group-open:rotate-45 group-open:bg-ivory/[0.06]">
                  <Plus size={14} aria-hidden="true" />
                </span>
              </summary>
              <p className="max-w-[60ch] pb-7 pr-14 text-ivory/70">{item.a}</p>
            </details>
          </li>
        ))}
      </ul>
    </section>
  )
}
