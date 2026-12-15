import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight, ArrowUpRight, Check, InstagramLogo } from '@phosphor-icons/react'
import { useArea, useContent, useL, useLocale } from '../lib/i18n'
import { prefersReducedMotion, useReducedMotion } from '../lib/media'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { TLink } from '../lib/transition'
import { plans, programs } from '../content/catalog/training'
import { products } from '../content/catalog/products'
import { coaches } from '../content/catalog/community'
import { upcomingEvents, EventLine } from '../components/events/shared'
import { PILLARS } from '../components/PillarHero'
import Button from '../components/Button'
import Counter from '../components/Counter'
import Img from '../components/Img'
import Video from '../components/Video'
import Title from '../components/Title'
import Reveal from '../components/Reveal'
import ProgramMedia from '../components/training/ProgramMedia'
import ProductCard from '../components/shop/ProductCard'

/*
  Home, in the order a new visitor asks their questions, with the scroll
  scenes of the first Idael site carried over:
  1. Hero: big title on the right, words on the left; the film pulls back
     into a framed card as you scroll
  2. Statement: slides up over the hero, words brighten as you read, a photo
     frame holds still while three problems pass
  3. The five workouts: the section holds still and the gallery slides past
  4. The founder: portrait uncovers from the bottom
  5. Numbers that count up, the heading holding still
  6. The five parts of OKYFIT, panels that open wide
  7. Events, 8. the Instagram drift, 9. the shop
  10. How to start, the steps light up as you scroll
  11. The plans, right above the footer
*/
export default function Home() {
  useDocumentTitle()
  const { lang } = useLocale()

  useLayoutEffect(() => {
    const id = requestAnimationFrame(() => {
      ScrollTrigger.sort()
      ScrollTrigger.refresh()
    })
    return () => cancelAnimationFrame(id)
  }, [lang])

  return (
    <>
      {/* The hero holds still while the statement slides up over it like a card. */}
      <div className="relative">
        <div className="sticky top-0 z-0">
          <Hero />
        </div>
        <div className="relative z-10">
          <Statement />
        </div>
      </div>
      <Programs />
      <Founder />
      <Numbers />
      <Parts />
      <Events />
      <Gallery />
      <ShopBlock />
      <How />
      <Plans />
    </>
  )
}

function Hero() {
  const h = useArea('home').hero
  const { videos, media } = useContent()
  const root = useRef(null)
  const reduced = useReducedMotion()
  const [first, second] = h.title.split('|')

  useLayoutEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'expo.out' } })
        .fromTo('.hm-film', { scale: 1.15, opacity: 0 }, { scale: 1, opacity: 1, duration: 2.6 }, 0)
        .fromTo('.hm-line', { yPercent: 110 }, { yPercent: 0, duration: 1.4, stagger: 0.12 }, 0.25)
        .fromTo('.hm-in', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1.1, stagger: 0.08 }, 0.7)
      // As you scroll away the film pulls back into a framed card and dims.
      const st = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
      gsap.fromTo('.hm-frame', { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: 'inset(8% 4% 8% 4% round 4px)', ease: 'none', scrollTrigger: st })
      gsap.to('.hm-dim', { opacity: 0.7, ease: 'none', scrollTrigger: st })
      gsap.to('.hm-copy', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { ...st, end: '55% top' } })
    }, root)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section ref={root} className="relative h-[100svh] min-h-[560px] overflow-hidden bg-onyx" aria-labelledby="hero-title">
      <div className="hm-frame on-dark absolute inset-0 overflow-hidden bg-[#0a0a0b] will-change-[clip-path]">
        <div className="hm-film absolute inset-0">
          <Video video={videos.core} poster={media.classStretch} grade="video-dark" className="h-full w-full object-cover object-[35%_30%]" />
        </div>
        {/* Shade the bottom, where the words sit, a little more on the right under the title. */}
        <div className="absolute inset-x-0 bottom-0 h-[80%] bg-[linear-gradient(to_top,rgb(10_10_11/0.92),rgb(10_10_11/0.45)_50%,transparent)]" />
        <div className="absolute inset-0 bg-[linear-gradient(270deg,rgb(10_10_11/0.55)_0%,transparent_55%)]" />
        <div className="hm-dim absolute inset-0 bg-[#0a0a0b] opacity-0" />
      </div>

      {/*
        Large screens: the words on the left, the title large on the right, both on one baseline.
        Phones: the title first, then the words.
      */}
      <div className="hm-copy on-dark shell relative z-10 flex h-full items-end pb-10 pt-24 text-white md:pb-14">
        <div className="flex w-full flex-col gap-8 lg:flex-row-reverse lg:items-end lg:justify-between lg:gap-12">
          <h1 id="hero-title" className="t-display text-[clamp(4.2rem,min(13vw,24svh),13.5rem)] leading-[0.84] lg:text-right">
            <span className="-mb-[0.2em] block overflow-hidden pb-[0.26em]">
              <span className="hm-line block">{first}</span>
            </span>
            <span className="-mb-[0.06em] block overflow-hidden pb-[0.3em]">
              <span className="hm-line block pl-[0.5em] font-serif font-normal normal-case italic tracking-normal text-[#baff00] lg:pl-0 lg:pr-[0.04em]">{second}</span>
            </span>
          </h1>

          <div className="max-w-[440px] shrink-0 lg:pb-[1.2rem]">
            <p className="hm-in t-label flex items-center gap-2.5 text-white/70">
              <span className="h-2 w-2 bg-[#baff00]" aria-hidden="true" /> {h.kicker}
            </p>
            <p className="hm-in t-lead mt-4 text-white/85">{h.lead}</p>
            <div className="hm-in mt-7 flex flex-wrap gap-2">
              <Button to="/training#plans" size="lg">
                {h.cta}
              </Button>
              <Button to="/shop" variant="ghost" size="lg">
                {h.shop}
              </Button>
            </div>
            <p className="hm-in t-label mt-4 text-white/55">{h.note}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/*
  The statement, as a card that slides over the hero. The second half
  brightens word by word as you read. Then on a desktop a photo frame holds
  still on the left while three problems pass on the right; the one in the
  middle of the screen is in focus and the frame changes to its photo.
*/
function Statement() {
  const s = useArea('home').statement
  const { media } = useContent()
  const root = useRef(null)
  const [active, setActive] = useState(0)
  const photos = [
    [media.idaelKettlebell, '50% 30%'],
    [media.classArmsUp, '50% 30%'],
    [media.classDance, '50% 30%'],
  ]

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.st-block').forEach((el, i) => {
        ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => self.isActive && setActive(i) })
      })
      if (prefersReducedMotion()) return
      gsap.fromTo('.st-word', { opacity: 0.22 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '.st-lead', start: 'top 80%', end: 'bottom 45%', scrub: true } })
    }, root)
    return () => ctx.revert()
  }, [s.b])

  return (
    <section ref={root} className="relative rounded-t-[14px] bg-onyx pb-16 pt-20 shadow-[0_-40px_80px_rgb(0_0_0/0.35)] md:pb-24 md:pt-28" aria-labelledby="st-title">
      <div className="shell text-center">
        <h2 id="st-title" className="st-lead t-display text-[clamp(2.2rem,min(5.2vw,4.6rem),4.6rem)] leading-[1.04]">
          <span className="block">{s.a}</span>
          <span className="block">
            {s.b.split(' ').map((w, i) => (
              <span key={i} className="st-word word">
                {w}&nbsp;
              </span>
            ))}
          </span>
        </h2>
        <p className="t-label mt-8 text-stone">{s.label}</p>
      </div>

      <div className="shell mt-14 grid gap-14 md:mt-20 lg:grid-cols-12 lg:gap-12">
        <div className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-[max(6rem,calc(50svh-17rem))]">
            <div className="relative aspect-[4/5] max-h-[min(34rem,calc(100svh-8rem))] overflow-hidden rounded-[2px] bg-sand-2">
              {photos.map(([image, focus], i) => (
                <Img
                  key={image}
                  image={image}
                  alt=""
                  width={900}
                  sizes="40vw"
                  fade={false}
                  className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1400ms] ease-[var(--ease-out-expo)] ${active === i ? 'scale-100 opacity-100' : 'scale-[1.06] opacity-0'}`}
                  style={{ objectPosition: focus }}
                />
              ))}
              <p className="t-label tabular absolute bottom-4 left-4 rounded-[2px] bg-[#0a0a0b]/60 px-2 py-1 text-white" aria-hidden="true">
                {String(active + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
              </p>
            </div>
          </div>
        </div>
        <ol className="grid gap-16 lg:col-span-6 lg:col-start-7 lg:gap-0">
          {s.items.map((item, i) => (
            <li
              key={item.problem}
              className={`st-block flex flex-col justify-center transition-opacity duration-700 lg:min-h-[62svh] ${active === i ? 'lg:opacity-100' : 'lg:opacity-25'}`}
            >
              <div className="relative mb-7 aspect-[16/10] overflow-hidden rounded-[2px] bg-sand-2 lg:hidden">
                <Img image={photos[i][0]} alt="" width={900} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: photos[i][1] }} />
              </div>
              <span className="t-label tabular text-stone">{String(i + 1).padStart(2, '0')}</span>
              <p className="t-h2 mt-4 text-[clamp(2.1rem,3.6vw,3.4rem)] leading-[1.05]">{item.problem}</p>
              <div className="mt-7 max-w-[40ch]">
                <p className="t-label inline-block rounded-[2px] bg-[#baff00] px-2.5 py-1 font-semibold text-[#0a0a0b]">{s.answer}</p>
                <p className="t-lead mt-3 text-ivory/75">{item.answer}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/*
  The five workouts on light stone. On a desktop the section holds still and
  the gallery slides past as you scroll, each picture settling as it
  arrives, with a running count. Phones and tablets swipe instead.
*/
function Programs() {
  const p = useArea('home').programs
  const { t } = useContent()
  const L = useL()
  const root = useRef(null)
  const track = useRef(null)
  const [index, setIndex] = useState(0)
  const [a, b] = p.title.split('|')

  useLayoutEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const distance = () => track.current.scrollWidth - window.innerWidth
      const tween = gsap.to(track.current, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => setIndex(Math.min(programs.length - 1, Math.floor(self.progress * programs.length))),
        },
      })
      gsap.utils.toArray('.pg-media').forEach((el) => {
        gsap.fromTo(el, { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, containerAnimation: tween, start: 'left right', end: 'center center', scrub: true } })
      })
    })
    return () => mm.revert()
  }, [])

  return (
    <section ref={root} className="relative bg-sand lg:h-[100svh] lg:overflow-hidden" aria-labelledby="programs-title">
      <div
        ref={track}
        className="flex flex-col py-16 md:py-24 lg:h-full lg:w-max lg:flex-row lg:items-center lg:gap-[4vw] lg:py-0 lg:pl-[max(3rem,calc((100vw-1440px)/2+3rem))] lg:pr-[8vw]"
      >
        <div className="shell lg:w-[30vw] lg:max-w-[440px] lg:shrink-0 lg:p-0">
          <Title id="programs-title" className="t-display text-[clamp(2.6rem,4.6vw,4.8rem)]">
            {a}
          </Title>
          <p className="t-display -mt-1 font-serif text-[clamp(2rem,3.4vw,3.6rem)] italic text-stone">
            {b}
          </p>
          <p className="mt-5 max-w-[36ch] text-stone">{p.lead}</p>
          <TLink to="/training" className="t-label mt-6 inline-flex items-center gap-2 underline-offset-4 hover:underline">
            {p.all} <ArrowRight size={13} aria-hidden="true" />
          </TLink>
          <p className="t-label tabular mt-10 hidden text-stone lg:block" aria-hidden="true">
            <span className="text-ivory">{String(index + 1).padStart(2, '0')}</span> / {String(programs.length).padStart(2, '0')}
          </p>
        </div>

        <ul className="rail mt-10 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 md:scroll-px-8 md:gap-4 md:px-8 lg:mt-0 lg:gap-[2.5vw] lg:overflow-visible lg:p-0">
          {programs.map((pr, i) => (
            <li key={pr.slug} className="w-[74vw] shrink-0 snap-start sm:w-[44vw] lg:w-[min(26vw,400px)]">
              <TLink to={`/training/${pr.slug}`} className="group block">
                <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-sand-2 lg:aspect-auto lg:h-[min(58svh,calc(100svh-240px))]">
                  <div className="pg-media absolute inset-0 transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.05]">
                    <ProgramMedia program={pr} sizes="(min-width: 1024px) 26vw, 74vw" />
                  </div>
                  <span className="t-display tabular absolute left-4 top-3 text-[clamp(2.4rem,3.6vw,3.6rem)] text-white drop-shadow-[0_2px_10px_rgb(0_0_0/0.55)]">{String(i + 1).padStart(2, '0')}</span>
                  <span className="absolute bottom-4 right-4 grid h-11 w-11 translate-y-2 place-items-center rounded-[2px] bg-[#baff00] text-[#0a0a0b] opacity-0 transition-[opacity,transform] duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </span>
                </div>
                <p className="t-label mt-4 text-stone">
                  {pr.family} · {pr.minutes} {t.common.min}
                </p>
                <h3 className="t-h3 mt-1.5 text-[1.7rem]">{pr.name}</h3>
                <p className="mt-1.5 line-clamp-2 max-w-[34ch] text-sm text-stone">{L(pr.summary)}</p>
              </TLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/*
  The founder: words on one side, a tall portrait running off the edge of the
  screen on the other. It uncovers from the bottom and settles as you scroll.
*/
function Founder() {
  const c = useArea('home').coach
  const L = useL()
  const coach = coaches[0]
  const root = useRef(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo('.fd-frame', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: '.fd-frame', start: 'top 85%', once: true } })
      gsap.fromTo('.fd-img', { scale: 1.2, transformOrigin: '50% 0%' }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.fd-frame', start: 'top bottom', end: 'bottom top', scrub: true } })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} className="relative overflow-hidden py-16 md:py-24 lg:py-0" aria-labelledby="home-coach">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-0">
        <div className="shell lg:max-w-none lg:py-16 lg:pr-16 xl:pl-[max(3rem,calc((100vw-1440px)/2+3rem))]">
          <p className="t-label flex items-center gap-2.5 text-stone">
            <span className="h-2 w-2 bg-[#baff00]" aria-hidden="true" /> {c.kicker}
          </p>
          <Title id="home-coach" className="t-display mt-4 text-[clamp(3rem,5.6vw,5.8rem)]">
            {coach.name}
          </Title>
          <Reveal>
            <p className="t-lead mt-6 max-w-[44ch] text-ivory/75">{c.text}</p>
            <ul className="mt-8 flex flex-wrap gap-1.5">
              {coach.specialities.map((sp) => (
                <li key={sp} className="t-label rounded-[2px] bg-sand px-3 py-2">
                  {sp}
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap gap-2">
              <Button to={`/coaches/${coach.slug}`} variant="ink" size="lg">
                {c.profile}
              </Button>
              <Button to="/coaches/apply" variant="ghost" size="lg">
                {c.join}
              </Button>
            </div>
          </Reveal>
        </div>
        <div className="relative px-4 md:px-8 lg:px-0">
          <div className="fd-frame relative aspect-[4/5] overflow-hidden rounded-[2px] bg-sand-2 lg:aspect-auto lg:h-[min(92svh,900px)] lg:rounded-none">
            <Img image={coach.portrait} alt={coach.name} width={1200} sizes="(min-width: 1024px) 50vw, 92vw" className="fd-img absolute inset-0 h-full w-full object-cover object-[50%_15%]" />
            <span className="absolute bottom-4 left-4 rounded-[2px] bg-[#baff00] px-3 py-2 font-serif text-[1.1rem] italic text-[#0a0a0b] md:bottom-6 md:left-6">{L(coach.role)}</span>
          </div>
        </div>
      </div>
    </section>
  )
}

/* Real numbers, very large. The heading holds still while they count up. */
function Numbers() {
  const n = useArea('home').numbers
  return (
    <section className="shell py-16 md:py-24" aria-labelledby="numbers-title">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Title id="numbers-title" className="t-display text-[clamp(2.6rem,4.6vw,4.6rem)]">
              {n.title}
            </Title>
          </div>
        </div>
        <ul className="grid gap-x-12 gap-y-12 sm:grid-cols-2 lg:col-span-7 lg:col-start-6 lg:gap-y-16">
          {n.facts.map((f, i) => (
            <Reveal as="li" key={f.label} delay={(i % 2) * 0.1} className="border-t border-ivory/10 pt-6">
              <Counter value={f.value} className="t-display block text-[clamp(4.2rem,7.4vw,7.4rem)] leading-none" />
              <p className="mt-4 max-w-[28ch] text-stone">{f.label}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}

/*
  Photographs drifting slowly from right to left, in different sizes and at
  different heights, each with a small caption. Pauses while you point at it.
  The row is drawn twice so the loop never shows a seam.
*/
const WALL = [
  { image: '/media/ig/idael-hiit.jpg', tag: 'hiit' },
  { image: '/media/okyfit/idael-dance-class.jpg', tag: 'group', wide: true },
  { image: '/media/ig/idael-solo-dance.jpg', tag: 'footwork' },
  { image: '/media/okyfit/idael-gym-portrait.jpg', tag: 'strength', wide: true },
  { image: '/media/ig/idael-high-knees.jpg', tag: 'knees' },
  { image: '/media/ig/idael-dance-night.jpg', tag: 'night' },
  { image: '/media/ig/idael-dance.jpg', tag: 'rhythm' },
  { image: '/media/ig/idael-portrait.jpg', tag: 'offduty' },
]
const SHAPES = {
  tall: ['w-[56vw] sm:w-[32vw] lg:w-[19vw] aspect-[3/4]', ''],
  small: ['w-[48vw] sm:w-[26vw] lg:w-[16vw] aspect-[4/5]', 'mt-6 md:mt-10'],
  wide: ['w-[70vw] sm:w-[42vw] lg:w-[27vw] aspect-[4/3]', 'mt-14 md:mt-20'],
}

function Gallery() {
  const g = useArea('home').gallery
  const { contact } = useContent()
  const tiles = [...WALL, ...WALL]
  return (
    <section className="overflow-hidden pb-16 md:pb-24" aria-labelledby="gallery-title">
      <div className="shell flex flex-wrap items-end justify-between gap-6">
        <div>
          <Title id="gallery-title" className="t-display text-[clamp(2.6rem,5vw,4.8rem)]">
            {g.title}
          </Title>
          <p className="mt-4 max-w-[44ch] text-stone">{g.text(contact.followers)}</p>
        </div>
        <Button href={contact.instagram} target="_blank" variant="ink" size="md">
          <InstagramLogo size={16} aria-hidden="true" /> {contact.instagramHandle}
        </Button>
      </div>
      <div className="marquee mt-12 md:mt-16" aria-label={g.title}>
        <ul className="marquee-track flex w-max items-start">
          {tiles.map((tile, i) => {
            const n = i % WALL.length
            const [size, offset] = tile.wide ? SHAPES.wide : n % 3 === 1 ? SHAPES.small : SHAPES.tall
            const copy = i >= WALL.length
            return (
              <li key={i} className={`shrink-0 pr-4 md:pr-6 ${offset}`} aria-hidden={copy || undefined}>
                <a href={contact.instagram} target="_blank" rel="noreferrer" tabIndex={copy ? -1 : undefined} className="group block" aria-label={`${g.labels[tile.tag]}, ${contact.instagramHandle}`}>
                  <div className={`relative overflow-hidden rounded-[2px] bg-sand-2 ${size}`}>
                    <Img image={tile.image} alt="" width={900} sizes="(min-width: 1024px) 27vw, 70vw" className="absolute inset-0 h-full w-full object-cover object-[50%_18%] transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-[1.05]" />
                  </div>
                  <p className="t-label mt-3 text-stone transition-colors duration-300 group-hover:text-ivory">{g.labels[tile.tag]}</p>
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/* How to start: five steps that light up one after another as you scroll. */
function How() {
  const h = useArea('home').how
  const root = useRef(null)
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo('.how-step', { opacity: 0.2 }, { opacity: 1, ease: 'none', stagger: 0.3, scrollTrigger: { trigger: '.how-steps', start: 'top 80%', end: 'bottom 55%', scrub: true } })
    }, root)
    return () => ctx.revert()
  }, [])
  return (
    <section ref={root} className="shell pb-10 pt-16 md:pb-12 md:pt-24" aria-labelledby="how-title">
      <Title id="how-title" className="t-display text-[clamp(2.6rem,5vw,4.8rem)]">
        {h.title}
      </Title>
      <ol className="how-steps mt-10 grid gap-x-8 gap-y-10 border-t border-ivory/10 pt-8 sm:grid-cols-2 md:mt-14 lg:grid-cols-5">
        {h.items.map((step, i) => (
          <li key={step.title} className="how-step">
            <span className="flex items-center gap-3">
              <span className="h-2 w-2 bg-[#baff00] ring-1 ring-[#0a0a0b]/10" aria-hidden="true" />
              <span className="t-display tabular text-[clamp(2.8rem,4vw,3.8rem)] leading-none">{String(i + 1).padStart(2, '0')}</span>
            </span>
            <h3 className="t-h3 mt-4 text-[1.5rem]">{step.title}</h3>
            <p className="mt-2 max-w-[28ch] text-[0.95rem] text-stone">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

/*
  The five parts. Large screens: five tall panels side by side; the one you
  point at (or focus) opens wide with its photo and line, the others stay
  narrow with their name standing upright. Phones: one card under the other.
*/
function Parts() {
  const p = useArea('home').parts
  const { t, media } = useContent()
  const [active, setActive] = useState(0)
  const images = {
    team: [media.classArmsUp, '50% 30%'],
    training: [media.classStretch, '45% 50%'],
    events: [media.classDance, '50% 30%'],
    shop: [media.setModel, '50% 25%'],
    coaches: [media.idaelLaugh, '50% 20%'],
  }

  return (
    <section className="shell py-16 md:py-24" aria-labelledby="parts-title">
      <div className="grid gap-6 md:grid-cols-12 md:items-end">
        <div className="md:col-span-8">
          <Title id="parts-title" className="t-display text-[clamp(2.6rem,5.4vw,5.4rem)]">
            {p.title.replace('|', ' ')}
          </Title>
        </div>
        <p className="max-w-[36ch] text-stone md:col-span-4">{p.lead}</p>
      </div>

      <ul className="mt-12 hidden h-[clamp(420px,72svh,720px)] gap-2 lg:flex">
        {PILLARS.map((id, i) => {
          const on = active === i
          return (
            <li
              key={id}
              className="relative min-w-0 overflow-hidden rounded-[2px] bg-[#0a0a0b] transition-[flex-grow] duration-[900ms] ease-[var(--ease-out-expo)]"
              style={{ flexGrow: on ? 5 : 1, flexBasis: 0 }}
              onPointerEnter={() => setActive(i)}
            >
              <TLink to={`/${id}`} onFocus={() => setActive(i)} className="on-dark group absolute inset-0 block text-white" aria-label={`OKYFIT ${t.nav[id]}`}>
                <Img
                  image={images[id][0]}
                  alt=""
                  sizes="60vw"
                  className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1.2s] ease-[var(--ease-out-expo)] ${on ? 'scale-100 opacity-90' : 'scale-110 opacity-40'}`}
                  style={{ objectPosition: images[id][1] }}
                />
                <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(10_10_11/0.9),rgb(10_10_11/0.1)_60%)]" />
                <span className="t-label tabular absolute left-5 top-5 text-[#baff00]">{String(i + 1).padStart(2, '0')}</span>
                <span
                  className={`t-h3 absolute bottom-6 left-1/2 origin-center -translate-x-1/2 rotate-180 whitespace-nowrap text-[1.7rem] uppercase tracking-[0.06em] transition-opacity duration-500 [writing-mode:vertical-rl] ${on ? 'opacity-0' : 'opacity-100'}`}
                  aria-hidden="true"
                >
                  {t.nav[id]}
                </span>
                <div className={`absolute inset-x-0 bottom-0 p-8 transition-[opacity,transform] duration-700 ease-[var(--ease-out-expo)] ${on ? 'translate-y-0 opacity-100 delay-200' : 'translate-y-4 opacity-0'}`}>
                  <p className="t-label text-white/60">OKYFIT</p>
                  <p className="t-display mt-2 text-[clamp(2.8rem,4.6vw,5rem)] uppercase">{t.nav[id]}</p>
                  <div className="mt-4 flex items-end justify-between gap-6">
                    <p className="max-w-[34ch] text-white/80">{p.items[id]}</p>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[2px] bg-[#baff00] text-[#0a0a0b] transition-transform duration-500 group-hover:-translate-y-1">
                      <ArrowUpRight size={18} aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </TLink>
            </li>
          )
        })}
      </ul>

      <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:hidden">
        {PILLARS.map((id, i) => (
          <li key={id} className={i === 0 ? 'sm:col-span-2' : ''}>
            <TLink to={`/${id}`} className="on-dark group relative block aspect-[4/3] overflow-hidden rounded-[2px] bg-[#0a0a0b] text-white">
              <Img image={images[id][0]} alt="" sizes="(min-width: 640px) 50vw, 100vw" className="absolute inset-0 h-full w-full object-cover opacity-75" style={{ objectPosition: images[id][1] }} />
              <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(10_10_11/0.9),transparent_65%)]" />
              <span className="t-label tabular absolute left-4 top-4 text-[#baff00]">{String(i + 1).padStart(2, '0')}</span>
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="t-display text-[2.6rem] uppercase">{t.nav[id]}</p>
                <p className="mt-1 max-w-[34ch] text-sm text-white/80">{p.items[id]}</p>
              </div>
            </TLink>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Events() {
  const e = useArea('home').events
  const list = upcomingEvents().slice(0, 3)
  if (!list.length) return null
  return (
    <section className="shell pb-16 md:pb-24" aria-labelledby="home-events">
      <div className="flex items-end justify-between gap-6 border-b border-ivory/10 pb-6">
        <Title id="home-events" className="t-display text-[clamp(2.6rem,5vw,4.8rem)]">
          {e.title}
        </Title>
        <TLink to="/events" className="t-label mb-2 inline-flex items-center gap-2 underline-offset-4 hover:underline">
          {e.all} <ArrowRight size={13} aria-hidden="true" />
        </TLink>
      </div>
      <ul>
        {list.map((ev) => (
          <li key={ev.slug} className="border-b border-ivory/10">
            <EventLine event={ev} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/* The shop: the set large on the left in colour, the pieces on the right. */
function ShopBlock() {
  const s = useArea('home').shop
  const { media } = useContent()
  return (
    <section className="bg-sand py-16 md:py-24" aria-labelledby="home-shop">
      <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <div className="relative aspect-[4/5] max-h-[80svh] overflow-hidden rounded-[2px]">
              <Img image={media.setModel} alt="" grade={false} sizes="(min-width: 1024px) 40vw, 100vw" className="h-full w-full object-cover object-[50%_25%]" />
              <span className="t-label absolute bottom-4 left-4 rounded-[2px] bg-[#baff00] px-2.5 py-1.5 text-[#0a0a0b]">{s.kicker}</span>
            </div>
          </div>
        </div>
        <div className="lg:col-span-7">
          <Title id="home-shop" className="t-display text-[clamp(2.6rem,5.4vw,5.2rem)]">
            {s.title}
          </Title>
          <p className="mt-5 max-w-[40ch] text-stone">{s.text}</p>
          <Button to="/shop" variant="ink" size="lg" className="mt-8">
            {s.cta} <ArrowRight size={13} aria-hidden="true" />
          </Button>
          <ul className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5">
            {products.slice(0, 4).map((p, i) => (
              <li key={p.slug}>
                <ProductCard product={p} index={i} sizes="(min-width: 1024px) 28vw, 50vw" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/* The three plans, last before the footer: the price after the pitch. */
function Plans() {
  const p = useArea('home').plans
  const tp = useArea('training').plans
  const { t } = useContent()
  const L = useL()
  return (
    <section id="plans" className="scroll-mt-20 pb-16 pt-4 md:pb-24 md:pt-6" aria-labelledby="home-plans">
      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Title id="home-plans" className="t-display text-[clamp(2.6rem,5vw,4.8rem)]">
            {p.title}
          </Title>
          <div className="max-w-[38ch]">
            <p className="text-stone">{p.lead}</p>
            <TLink to="/training#plans" className="t-label mt-4 inline-flex items-center gap-2 underline-offset-4 hover:underline">
              {p.compare} <ArrowRight size={13} aria-hidden="true" />
            </TLink>
          </div>
        </div>

        <ul className="mt-12 grid gap-3 md:grid-cols-3">
          {plans.map((plan, i) => {
            const dark = plan.featured
            const inc = programs.filter((pr) => plan.programs.includes(pr.slug))
            const rule = dark ? 'border-white/15' : 'border-[#0a0a0b]/10'
            return (
              <Reveal as="li" key={plan.id} delay={i * 0.08} className={`flex min-w-0 flex-col rounded-[2px] p-6 md:p-8 ${dark ? 'on-dark bg-[#0a0a0b] text-white' : 'bg-sand text-[#0a0a0b]'}`}>
                <div className="flex items-center justify-between gap-3">
                  <span className="t-label">{plan.name}</span>
                  {dark && <span className="t-label rounded-[2px] bg-[#baff00] px-2 py-1 text-[#0a0a0b]">{tp.featured}</span>}
                </div>
                <p className="mt-6 flex items-baseline gap-2">
                  <span className="t-label opacity-60">CHF</span>
                  <span className="t-display tabular text-[clamp(3.4rem,5vw,4.6rem)] leading-none">{plan.price}</span>
                  <span className="t-label opacity-60">{tp.perMonth}</span>
                </p>
                <p className="mt-4 min-h-[3em] text-[0.95rem] opacity-75">{L(plan.tagline)}</p>
                <ul className={`mt-6 grid flex-1 content-start gap-2.5 border-t pt-6 text-[0.9rem] ${rule}`}>
                  {inc.map((pr) => (
                    <li key={pr.slug} className="flex items-baseline justify-between gap-3">
                      <span className="flex items-baseline gap-2.5">
                        <Check size={12} weight="bold" className={dark ? 'text-[#baff00]' : 'text-[#5c9300]'} aria-hidden="true" /> {pr.name}
                      </span>
                      <span className="tabular shrink-0 opacity-55">
                        {pr.minutes} {t.common.min}
                      </span>
                    </li>
                  ))}
                  {plan.live && (
                    <li className="flex items-baseline gap-2.5">
                      <Check size={12} weight="bold" className={dark ? 'text-[#baff00]' : 'text-[#5c9300]'} aria-hidden="true" /> {tp.live}
                    </li>
                  )}
                  {plan.coaching > 0 && (
                    <li className="flex items-baseline gap-2.5">
                      <Check size={12} weight="bold" className={dark ? 'text-[#baff00]' : 'text-[#5c9300]'} aria-hidden="true" /> {tp.coaching}
                    </li>
                  )}
                </ul>
                <Button to={`/checkout/plan/${plan.id}`} variant={dark ? 'gold' : 'ink'} size="lg" full className="mt-8">
                  {tp.cta}
                </Button>
              </Reveal>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
