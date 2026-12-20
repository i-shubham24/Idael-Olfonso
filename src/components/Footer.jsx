import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { useLocation } from 'react-router'
import { EnvelopeSimple, InstagramLogo, WhatsappLogo } from '@phosphor-icons/react'
import { barePath, useContent } from '../lib/i18n'
import { prefersReducedMotion } from '../lib/media'
import { TLink } from '../lib/transition'
import { useMember } from '../lib/member'
import Button from './Button'
import { TrialButton } from './training/PlanButtons'
import Img from './Img'
import Title from './Title'
import Logo from './Logo'
import { NEWS_EVENT } from './Newsletter'
import { PayMarks } from './shop/parts'

/*
  The close of every page:
  1. A full width photograph of the team that opens out from a framed card,
     with the slogan and the trial button. Left out in the bag and checkout,
     where it would only distract.
  2. Columns of links, a thin line, then the legal row with payment marks.
*/
export default function Footer() {
  const { t, brand, contact, media } = useContent()
  const pathname = barePath(useLocation().pathname)
  const f = t.footer
  const root = useRef(null)
  const year = new Date().getFullYear()
  // Only someone with a plan gets the way to their workout videos.
  const { status, member } = useMember()
  const hasPlan = status === 'in' && Boolean(member?.plan)
  const colLink = 'inline-flex items-center gap-2.5 font-serif text-[1.08rem] leading-snug text-ivory/75 transition-colors duration-300 hover:text-ivory md:text-[1.2rem]'
  // The closing strip sells the plans: not where the plans already are, nor in the buying flow.
  const cta = !/^\/(checkout|bag|account|contact|training)/.test(pathname)
  const slim = pathname.startsWith('/checkout')
  // The strip's photo, never one the page above already shows (head kept in frame).
  const closing = /^\/(events|about)/.test(pathname)
    ? [media.classCore, '50% 18%']
    : /^\/team/.test(pathname)
      ? [media.classStretch, '50% 20%']
      : /^\/coaches/.test(pathname)
        ? [media.classArmsUp, '50% 20%']
        : [media.classDance, '50% 12%']

  useLayoutEffect(() => {
    if (prefersReducedMotion() || !cta) return
    const ctx = gsap.context(() => {
      const st = { trigger: '.close-band', start: 'top bottom', end: 'top 20%', scrub: true }
      gsap.fromTo(
        '.close-band',
        { clipPath: 'inset(0% 6% 0% 6% round 10px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: st },
      )
      gsap.fromTo('.close-img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { ...st, end: 'bottom top' } })
    }, root)
    return () => ctx.revert()
  }, [cta])

  if (slim) {
    return (
      <footer className="shell flex flex-col gap-4 py-10 text-sm text-stone md:flex-row md:items-center md:justify-between">
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <TLink className="hover:text-ivory" to="/terms">{f.terms}</TLink>
          <TLink className="hover:text-ivory" to="/privacy">{f.privacy}</TLink>
          <TLink className="hover:text-ivory" to="/shipping">{f.shipping}</TLink>
          <TLink className="hover:text-ivory" to="/imprint">{f.imprint}</TLink>
        </p>
        <PayMarks />
      </footer>
    )
  }

  return (
    <footer ref={root} className="theme-dark-section bg-onyx-2">
      {cta && (
        <section className="close-band on-dark relative flex min-h-[48svh] items-end overflow-hidden text-white md:min-h-[60svh]" aria-labelledby="closing-cta">
          <div className="absolute inset-0">
            <Img image={closing[0]} alt="" width={1800} sizes="100vw" className="close-img h-full w-full object-cover" style={{ objectPosition: closing[1] }} />
            <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(10_10_11/0.95),rgb(10_10_11/0.55)_55%,rgb(10_10_11/0.25))]" />
          </div>
          <div className="shell relative grid w-full gap-7 pb-10 pt-16 md:gap-10 md:pb-16 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <Title id="closing-cta" kicker={f.kicker} kickerClass="text-[#baff00] font-semibold tracking-[0.24em]" className="t-display text-[clamp(3rem,7vw,7.5rem)] text-white">
                {f.title}
              </Title>
              <p className="t-lead mt-6 max-w-[38ch] text-white/95">{hasPlan ? f.introMember : f.intro}</p>
            </div>
            <div className="flex flex-col items-start gap-5 lg:col-span-4 lg:col-start-9 lg:items-end">
              <TrialButton label={t.nav.cta} />
              <TLink to="/contact" className="inline-flex items-center gap-2 text-white transition-colors hover:text-[#baff00]">
                {f.book}
              </TLink>
            </div>
          </div>
        </section>
      )}

      <div className="shell pb-8 pt-12 md:pb-10 md:pt-24">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:gap-y-12 lg:grid-cols-12 lg:gap-8">
          <div className="col-span-2 lg:col-span-4">
            <TLink to="/" className="inline-block text-[1.2rem]" aria-label={brand.name}>
              <Logo />
            </TLink>
            <p className="mt-5 max-w-[30ch] text-sm text-ivory/60">
              {f.newsletterText}
            </p>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(NEWS_EVENT))}
              className="t-label mt-5 inline-flex h-11 items-center gap-2.5 rounded-[2px] bg-ivory/[0.08] px-5 transition-colors hover:bg-ivory/[0.16]"
            >
              <EnvelopeSimple size={15} aria-hidden="true" /> {f.newsletterTitle}
            </button>
          </div>

          <FooterColumn title={f.explore} className="lg:col-span-2">
            <TLink className={colLink} to="/team">{t.nav.team}</TLink>
            <TLink className={colLink} to="/training">{t.nav.training}</TLink>
            <TLink className={colLink} to="/events">{t.nav.events}</TLink>
            <TLink className={colLink} to="/shop">{t.nav.shop}</TLink>
            <TLink className={colLink} to="/coaches">{t.nav.coaches}</TLink>
            <TLink className={colLink} to="/live">{t.nav.live}</TLink>
            {hasPlan && (
              <TLink className={`${colLink} text-[#baff00] hover:text-white`} to="/members#workouts">
                {t.nav.workouts}
              </TLink>
            )}
            <TLink className={colLink} to="/about">{t.nav.about}</TLink>
          </FooterColumn>

          <FooterColumn title={f.help} className="min-w-0 lg:col-span-3">
            <TLink className={colLink} to="/shipping">{f.shipping}</TLink>
            <TLink className={colLink} to="/shop/curvelift-leggings#sizes">{f.sizeGuide}</TLink>
            <TLink className={colLink} to="/contact">{f.book}</TLink>
            <a className={`${colLink} [overflow-wrap:anywhere]`} href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
          </FooterColumn>

          <FooterColumn title={f.follow} className="col-span-2 sm:col-span-1 lg:col-span-3" list="flex flex-row flex-wrap items-center gap-x-6 gap-y-2.5 sm:flex-col sm:items-start">
            <a className={colLink} href={contact.instagram} target="_blank" rel="noreferrer">
              <InstagramLogo size={16} aria-hidden="true" /> Instagram
            </a>
            {contact.whatsapp && (
              <a className={colLink} href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noreferrer">
                <WhatsappLogo size={16} aria-hidden="true" /> WhatsApp
              </a>
            )}
            <p className="basis-full text-sm text-ivory/50 sm:mt-3">{contact.place.replace('Schweiz', t.contactWays.country)}</p>
          </FooterColumn>
        </div>

        <div className="mt-12 flex flex-col gap-5 border-t border-ivory/10 pt-6 text-sm text-ivory/50 md:mt-20 md:pt-8 lg:flex-row lg:items-center lg:justify-between">
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <TLink className="transition-colors hover:text-ivory" to="/terms">{f.terms}</TLink>
            <TLink className="transition-colors hover:text-ivory" to="/privacy">{f.privacy}</TLink>
            <TLink className="transition-colors hover:text-ivory" to="/imprint">{f.imprint}</TLink>
            <span className="max-sm:basis-full">
              © {year} {brand.name}. {f.rights}
            </span>
          </p>
          <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:gap-3">
            <span className="t-label whitespace-nowrap">{f.payWith}</span>
            <PayMarks />
          </div>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, className = '', list = 'flex flex-col items-start gap-2.5', children }) {
  return (
    <nav className={className} aria-label={title}>
      <h3 className="t-label mb-4 text-stone md:mb-5">{title}</h3>
      <div className={list}>{children}</div>
    </nav>
  )
}
