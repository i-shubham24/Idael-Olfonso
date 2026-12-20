import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { useContent } from '../lib/i18n'
import { useReducedMotion } from '../lib/media'
import { TLink } from '../lib/transition'
import Img from './Img'
import Video from './Video'

export const PILLARS = ['team', 'training', 'events', 'shop', 'coaches']

/*
  The opening of each of the five OKYFIT pages (Team, Training, Events,
  Shop, Coaches): a dark photo or film, the big title bottom left, a short
  lead and actions, and along the bottom edge the five parts as a strip
  with the current one lit, so the visitor always sees where they are in
  the ecosystem. The film settles in and the title rises, like the home hero.

  Props: pillar ('team' ...), title, lead, image, focus ('50% 30%'), video,
  children (buttons). Always a full screen high, like the home hero.
  A page inside a part (like /live inside Training) passes `kicker` for its
  own label and `id` for its heading; the strip still lights the part.
*/
export default function PillarHero({ pillar, title, lead, image, focus = '50% 35%', video, children, kicker, id }) {
  const { t } = useContent()
  const root = useRef(null)
  const reduced = useReducedMotion()
  const index = PILLARS.indexOf(pillar)
  const titleId = id ?? `${pillar}-title`

  useLayoutEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'expo.out' } })
        .fromTo('.ph-media', { scale: 1.15, opacity: 0 }, { scale: 1, opacity: 1, duration: 2.4 }, 0)
        .fromTo('.ph-line', { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.1 }, 0.25)
        .fromTo('.ph-in', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.08 }, 0.6)
      gsap.to('.ph-media', {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      })
    }, root)
    return () => ctx.revert()
  }, [reduced, title])

  return (
    <section
      ref={root}
      className={`on-dark relative flex flex-col justify-end overflow-hidden bg-[#0a0a0b] text-white min-h-[max(100svh,560px)]`}
      aria-labelledby={titleId}
    >
      <div className="ph-media absolute inset-0 will-change-transform">
        {video ? (
          <Video video={video} poster={image} grade="video-dark" className="h-full w-full object-cover" style={{ objectPosition: focus }} />
        ) : (
          <Img image={image} alt="" eager width={1920} sizes="100vw" className="h-full w-full object-cover" style={{ objectPosition: focus }} />
        )}
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(10_10_11/0.92),rgb(10_10_11/0.45)_50%,rgb(10_10_11/0.35))]" />

      <div className="shell relative pb-8 pt-28 md:pb-10">
        <p className="ph-in t-label mb-6 flex items-center gap-3 text-white/70">
          <span className="tabular text-[#baff00]">{String(index + 1).padStart(2, '0')}</span>
          <span>{kicker ?? `OKYFIT ${t.nav[pillar]}`}</span>
        </p>
        <h1 id={titleId} className="t-display max-w-[14ch] text-[clamp(3.4rem,min(9vw,15svh),9.5rem)]">
          {title.split('|').map((line, i) => (
            <span key={i} className="-mb-[0.22em] block overflow-hidden pb-[0.28em]">
              <span className="ph-line block">{line}</span>
            </span>
          ))}
        </h1>
        <div className="mt-7 grid gap-7 md:grid-cols-12 md:items-end">
          {lead && <p className="ph-in t-lead max-w-[44ch] text-white/85 md:col-span-6">{lead}</p>}
          {children && <div className="ph-in flex flex-wrap gap-3 md:col-span-6 md:justify-end">{children}</div>}
        </div>

        {/* The five parts of OKYFIT, the current one lit. */}
        <nav className="ph-in mt-10 border-t border-white/15 pt-4" aria-label="OKYFIT">
          <ul className="rail flex gap-6 overflow-x-auto md:justify-between">
            {PILLARS.map((p, i) => (
              <li key={p} className="shrink-0">
                <TLink
                  to={`/${p}`}
                  aria-current={p === pillar ? 'page' : undefined}
                  className="t-label group inline-flex items-center gap-2 py-1 text-white/45 transition-colors duration-300 hover:text-white aria-[current=page]:text-white"
                >
                  <span className={`tabular ${p === pillar ? 'text-[#baff00]' : ''}`}>{String(i + 1).padStart(2, '0')}</span>
                  {t.nav[p]}
                </TLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  )
}
