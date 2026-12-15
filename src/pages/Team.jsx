import { ArrowRight, InstagramLogo } from '@phosphor-icons/react'
import { useArea, useContent } from '../lib/i18n'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { TLink } from '../lib/transition'
import PillarHero from '../components/PillarHero'
import Button from '../components/Button'
import Img from '../components/Img'
import Title from '../components/Title'
import Reveal from '../components/Reveal'
import { EventLine, upcomingEvents } from '../components/events/shared'

/*
  /team: OKYFIT TEAM, the community online and in person.
  1. Hero (Stronger together)
  2. One statement next to a member's portrait
  3. The two halves of the community side by side, offset like a spread
  4. Instagram, with a mosaic of real sessions (the one dark band, mid page)
  5. The next events (from the events catalogue)
  6. How to join, three big numbered steps; light, so the dark footer
     photo never follows a dark section
  No invented testimonials or member counts: the follower count is the real one in site.js.
*/
export default function Team() {
  const tm = useArea('team')
  const { t, media, contact } = useContent()
  useDocumentTitle(t.routes.team)
  const next = upcomingEvents().slice(0, 3)
  const joinLinks = ['/training#plans', '/training', '/events']

  return (
    <>
      <PillarHero pillar="team" title={tm.title} lead={tm.lead} image={media.classArmsUp} focus="50% 25%">
        <Button to="/training#plans" size="lg">
          {t.nav.cta}
        </Button>
        <Button to="/events" variant="ghost" size="lg">
          {tm.ctaEvents}
        </Button>
      </PillarHero>

      {/* 2. Statement next to a member photo */}
      <section className="shell grid gap-10 py-16 md:py-24 lg:grid-cols-12 lg:items-center lg:gap-8" aria-labelledby="team-statement">
        <div className="lg:col-span-7">
          <Title id="team-statement" className="t-display text-[clamp(2.6rem,5.2vw,5.4rem)]">
            {tm.statement}
          </Title>
          <Reveal>
            <p className="t-lead mt-7 max-w-[46ch] text-stone">{tm.statementText}</p>
          </Reveal>
        </div>
        <Reveal className="lg:col-span-4 lg:col-start-9">
          <div className="aspect-[4/5] max-h-[70svh] overflow-hidden rounded-[2px] bg-graphite">
            <Img image={media.memberSmile} alt={tm.alts.smile} width={900} sizes="(min-width: 1024px) 30vw, 100vw" className="h-full w-full object-cover object-[50%_30%]" />
          </div>
        </Reveal>
      </section>

      {/* 3. Online and in person, set like a magazine spread. */}
      <section className="bg-sand" aria-label={`${tm.online.label}, ${tm.inPerson.label}`}>
        <div className="shell grid gap-16 py-16 md:py-24 lg:grid-cols-2 lg:gap-16">
          <Half data={tm.online} image={media.classCore} alt={tm.alts.online} ratio="aspect-[4/5]" focus="50% 40%" index="A" />
          <Half data={tm.inPerson} image={media.classDance} alt={tm.alts.inPerson} ratio="aspect-[5/4]" focus="50% 30%" index="B" className="lg:mt-24" />
        </div>
      </section>

      {/* 4. Instagram, dark, in the middle of the page */}
      <section className="on-dark overflow-hidden bg-[#0a0a0b] text-white" aria-labelledby="team-insta">
        <div className="shell grid gap-12 py-16 md:py-24 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="lg:col-span-5">
            <Title id="team-insta" className="t-display text-[clamp(2.8rem,5vw,5rem)] text-white">
              {tm.insta.title}
            </Title>
            <p className="t-lead mt-6 max-w-[40ch] text-white/80">{tm.insta.text(contact.followers)}</p>
            <div className="mt-10 flex flex-wrap items-center gap-5">
              <Button href={contact.instagram} target="_blank" size="lg">
                <InstagramLogo size={16} aria-hidden="true" /> {tm.insta.cta}
              </Button>
              <span className="t-label text-white/60">{contact.instagramHandle}</span>
            </div>
          </div>
          <div className="grid grid-cols-6 grid-rows-[repeat(6,minmax(0,1fr))] gap-2 lg:col-span-7 lg:h-[min(560px,80svh)]" aria-hidden="true">
            {[
              [media.igGroupDance, 'col-span-3 row-span-4', '50% 30%'],
              [media.igDuo, 'col-span-3 row-span-3', '50% 30%'],
              [media.classStretch, 'col-span-3 row-span-3', '50% 45%'],
              [media.classDance, 'col-span-3 row-span-2', '50% 25%'],
            ].map(([image, span, focus]) => (
              <a
                key={image}
                href={contact.instagram}
                target="_blank"
                rel="noreferrer"
                tabIndex={-1}
                className={`group relative min-h-[140px] overflow-hidden rounded-[2px] bg-white/5 ${span}`}
              >
                <Img
                  image={image}
                  alt=""
                  width={700}
                  sizes="(min-width: 1024px) 28vw, 50vw"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.05]"
                  style={{ objectPosition: focus }}
                />
              </a>
            ))}
          </div>
        </div>
      </section>
      {/* 5. Next events */}
      {next.length > 0 && (
        <section className="shell grid gap-10 py-16 md:py-24 lg:grid-cols-12" aria-labelledby="team-next">
          <div className="lg:col-span-4">
            <Title id="team-next" className="t-display text-[clamp(2.6rem,4.6vw,4.4rem)]">
              {tm.next.title}
            </Title>
            <TLink to="/events" className="t-label mt-6 inline-block border-b border-ivory/30 pb-1 transition-colors hover:border-ivory">
              {tm.next.all}
            </TLink>
          </div>
          <ul className="lg:col-span-7 lg:col-start-6">
            {next.map((ev) => (
              <li key={ev.slug} className="border-b border-ivory/10 first:border-t">
                <EventLine event={ev} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 6. How to join, last: it hands over to the trial button in the footer */}
      <section className="shell border-t border-ivory/10 pb-16 pt-14 md:pb-24 md:pt-20" aria-labelledby="team-join">
        <Title id="team-join" className="t-display text-[clamp(2.6rem,5vw,4.8rem)]">
          {tm.join.title}
        </Title>
        <ol className="mt-10 grid gap-12 md:mt-14 md:grid-cols-3 md:gap-8">
          {tm.join.steps.map((step, i) => (
            <Reveal as="li" key={step.title} delay={i * 0.08} className="relative">
              <div className="flex items-end gap-4">
                <span className="t-display tabular text-[clamp(5rem,9vw,8rem)] leading-[0.78] text-ivory/[0.12]">{i + 1}</span>
              </div>
              <h3 className="t-h3 mt-6 text-[1.9rem]">{step.title}</h3>
              <p className="mt-3 max-w-[32ch] text-stone">{step.text}</p>
              <TLink
                to={joinLinks[i]}
                className="t-label group mt-6 inline-flex items-center gap-2.5 border-b border-ivory/25 pb-1.5 transition-colors hover:border-ivory"
              >
                {step.cta}
                <ArrowRight size={13} className="transition-transform duration-500 group-hover:translate-x-1" aria-hidden="true" />
              </TLink>
            </Reveal>
          ))}
        </ol>
      </section>

    </>
  )
}

function Half({ data, image, alt, ratio, focus, index, className = '' }) {
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between">
        <h2 className="t-display text-[clamp(3.6rem,8vw,7.5rem)]">{data.label}</h2>
        <span className="t-label tabular text-stone">{index}</span>
      </div>
      <Reveal className="mt-8">
        <div className={`${ratio} overflow-hidden rounded-[2px] bg-sand-2`}>
          <Img image={image} alt={alt} width={1200} sizes="(min-width: 1024px) 45vw, 100vw" className="h-full w-full object-cover" style={{ objectPosition: focus }} />
        </div>
      </Reveal>
      <h3 className="t-h3 mt-10 text-[2rem]">{data.title}</h3>
      <p className="mt-3 max-w-[40ch] text-stone">{data.text}</p>
      <dl className="mt-10">
        {data.points.map((p, i) => (
          <div key={p.title} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-t border-ivory/10 py-5 sm:grid-cols-[2.5rem_11rem_1fr]">
            <span className="t-label tabular pt-1 text-stone" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <dt className="t-h3 text-[1.35rem]">{p.title}</dt>
            <dd className="col-start-2 mt-1 text-[0.95rem] text-stone sm:col-start-3 sm:mt-0 sm:pt-1">{p.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
