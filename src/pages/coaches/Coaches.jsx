import { ArrowRight, ArrowUpRight, Plus } from '@phosphor-icons/react'
import { coaches } from '../../content/catalog/community'
import { useArea, useContent, useL } from '../../lib/i18n'
import { TLink } from '../../lib/transition'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import PillarHero from '../../components/PillarHero'
import Button from '../../components/Button'
import Img from '../../components/Img'
import Reveal from '../../components/Reveal'
import Title from '../../components/Title'

/*
  OKYFIT COACHES, the network of trainers:
  1. Hero with the five parts strip.
  2. The idea: one large sentence, then why they are chosen as ruled rows.
  3. Honest about size: a dark band with Idael's seat filled and the open
     seats as empty frames, then the application and a free call.
  4. The founder as a magazine spread, linking to his profile. Last, and
     light, so the dark footer photo never follows a dark band.
*/
export default function Coaches() {
  const c = useArea('coaches')
  const { media, contact } = useContent()
  const L = useL()
  useDocumentTitle(c.title)
  const founder = coaches[0]
  const [first, ...rest] = founder.name.split(' ')

  return (
    <>
      <PillarHero pillar="coaches" title={c.hero.title} lead={c.hero.lead} image={media.idaelGym} focus="50% 28%">
        <Button to="/coaches/apply" size="lg">
          {c.hero.apply}
        </Button>
        <Button to="/contact" variant="ghost" size="lg">
          {c.hero.call}
        </Button>
      </PillarHero>

      {/* 2. The idea */}
      <section className="shell py-16 md:py-24" aria-labelledby="network-title">
        <Reveal>
          <h2 id="network-title" className="t-h1 max-w-[22ch] text-[clamp(2.2rem,4.6vw,4.6rem)]">
            {c.network.statement}
          </h2>
        </Reveal>
        <div className="mt-16 grid gap-14 md:mt-14 lg:grid-cols-12 lg:gap-10">
          <div className="grid content-start gap-6 lg:col-span-5">
            {c.network.text.map((p, i) => (
              <Reveal as="p" key={i} delay={i * 0.06} className="t-lead max-w-[42ch] text-ivory/75">
                {p}
              </Reveal>
            ))}
          </div>
          <ol className="border-b border-line lg:col-span-6 lg:col-start-7">
            {c.network.rows.map((r, i) => (
              <Reveal
                as="li"
                key={r.title}
                delay={i * 0.06}
                className="group grid grid-cols-[3rem_1fr] gap-x-4 border-t border-line py-7 md:grid-cols-[3.5rem_1fr_1fr] md:items-baseline md:gap-x-6"
              >
                <span className="t-label tabular text-gold">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="t-h3 text-[1.9rem] transition-transform duration-700 ease-[var(--ease-out-expo)] md:group-hover:translate-x-2">{r.title}</h3>
                <p className="col-start-2 mt-2 text-ivory/70 md:col-start-3 md:mt-0">{r.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. The network is growing (dark, mid page) */}
      <section className="on-dark bg-[#0a0a0b] py-16 text-white md:py-24" aria-labelledby="growing-title">
        <div className="shell">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <Title id="growing-title" className="t-display text-[clamp(2.8rem,6vw,6rem)]">
                {c.growing.title}
              </Title>
            </div>
            <p className="t-lead max-w-[40ch] text-white/75 lg:col-span-4 lg:col-start-9">{c.growing.text}</p>
          </div>

          <ul className="mt-14 grid grid-cols-2 gap-3 md:mt-14 lg:grid-cols-4">
            <Reveal as="li">
              <TLink to={`/coaches/${founder.slug}`} className="group block">
                <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-[#19191c]">
                  <Img
                    image={founder.images[0]}
                    alt=""
                    width={600}
                    sizes="(min-width: 1024px) 22vw, 45vw"
                    className="absolute inset-0 h-full w-full object-cover object-[50%_20%] transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.05]"
                  />
                  <span className="t-label tabular absolute left-4 top-4 text-[#baff00]">01</span>
                </div>
                <p className="t-h3 mt-4 text-[1.5rem]">{founder.name}</p>
                <p className="t-label mt-1 text-white/55">{L(founder.role)}</p>
              </TLink>
            </Reveal>
            {c.growing.seatFor.map((focus, i) => (
              <Reveal as="li" key={focus} delay={(i + 1) * 0.07}>
                <TLink
                  to="/coaches/apply"
                  className="group relative flex aspect-[3/4] flex-col justify-between rounded-[2px] border border-white/20 p-4 transition-colors duration-500 hover:border-[#baff00] hover:bg-white/[0.03]"
                  aria-label={`${c.growing.seat}: ${focus}. ${c.growing.apply}`}
                >
                  <span className="t-label tabular text-white/40">{String(i + 2).padStart(2, '0')}</span>
                  <span className="grid h-12 w-12 place-items-center self-center rounded-[2px] border border-white/25 text-white/60 transition-colors duration-500 group-hover:border-[#baff00] group-hover:text-[#baff00]">
                    <Plus size={18} aria-hidden="true" />
                  </span>
                  <span className="t-label text-white/45 transition-colors group-hover:text-white">{c.growing.seat}</span>
                </TLink>
                <p className="t-h3 mt-4 text-[1.5rem] text-white/80">{focus}</p>
                <p className="t-label mt-1 text-white/40">{c.growing.seat}</p>
              </Reveal>
            ))}
          </ul>

          <div className="mt-16 grid gap-10 border-t border-white/15 pt-10 md:mt-14 lg:grid-cols-12 lg:items-center">
            <div className="flex flex-wrap gap-3 lg:col-span-5">
              <Button to="/coaches/apply" size="lg">
                {c.growing.apply}
              </Button>
            </div>
            <div className="lg:col-span-6 lg:col-start-7">
              <p className="max-w-[46ch] text-white/70">{c.growing.callText}</p>
              <TLink
                to="/contact"
                className="t-label mt-5 inline-flex items-center gap-3 border-b border-white/30 pb-2 text-white transition-colors hover:border-[#baff00] hover:text-[#baff00]"
              >
                {c.growing.call} <ArrowUpRight size={14} aria-hidden="true" />
              </TLink>
            </div>
          </div>
        </div>
      </section>
      {/* 4. The founder, as a magazine spread: light, right above the footer */}
      <section className="bg-sand py-16 md:py-24" aria-labelledby="founder-title">
        <div className="shell grid gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="relative lg:col-span-6">
            <TLink to={`/coaches/${founder.slug}`} className="group block w-[86%]" tabIndex={-1} aria-hidden="true">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-sand-2">
                <Img
                  image={founder.portrait}
                  alt=""
                  width={1100}
                  sizes="(min-width: 1024px) 40vw, 80vw"
                  className="absolute inset-0 h-full w-full object-cover object-[50%_20%] transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
                />
              </div>
            </TLink>
            <Reveal className="relative -mt-28 ml-auto w-[44%] md:-mt-44">
              <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-sand-2 outline outline-8 outline-sand">
                <Img parallax={9} image={founder.images[1]} alt="" width={700} sizes="(min-width: 1024px) 20vw, 40vw" className="absolute inset-0 h-full w-full object-cover object-[50%_30%]" />
              </div>
            </Reveal>
          </div>

          <div className="flex flex-col lg:col-span-5 lg:col-start-8 lg:pt-6">
            <p className="t-label text-ink/55">
              <span className="tabular mr-3 text-gold">01</span>
              {c.founder.label}
            </p>
            <h2 id="founder-title" className="t-display mt-6 text-[clamp(3.4rem,7vw,7rem)] leading-[0.9]">
              <span className="block">{first}</span>
              <span className="block pl-[12%]">{rest.join(' ')}</span>
            </h2>
            <Reveal as="p" className="t-h3 mt-10 max-w-[24ch] text-[clamp(1.6rem,2.4vw,2.2rem)] leading-[1.2]">
              {c.founder.statement}
            </Reveal>
            <Reveal as="p" delay={0.05} className="mt-6 max-w-[44ch] text-ink/70">
              {L(founder.bio)}
            </Reveal>

            <dl className="mt-10 grid grid-cols-2 border-t border-ink/10">
              <div className="py-5 pr-4">
                <dt className="t-label text-ink/55">{c.founder.followers}</dt>
                <dd className="t-display tabular mt-2 text-[2.75rem] leading-none">{contact.followers}</dd>
              </div>
              <div className="border-l border-ink/10 py-5 pl-5">
                <dt className="t-label text-ink/55">{c.profile.city}</dt>
                <dd className="mt-3 text-[1.05rem]">{founder.city}</dd>
              </div>
            </dl>
            <ul className="flex flex-wrap gap-2 border-t border-ink/10 pt-6" aria-label={c.profile.specialities}>
              {founder.specialities.map((s) => (
                <li key={s} className="t-label rounded-[2px] border border-ink/15 px-3 py-2">
                  {s}
                </li>
              ))}
            </ul>
            <div className="mt-10">
              <Button to={`/coaches/${founder.slug}`} variant="ghost-ink" size="lg">
                {c.founder.cta} <ArrowRight size={14} aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </section>

    </>
  )
}
