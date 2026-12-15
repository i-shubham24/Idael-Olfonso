import { useSearchParams } from 'react-router'
import { ArrowUpRight, EnvelopeSimple, InstagramLogo, MapPin, WhatsappLogo } from '@phosphor-icons/react'
import { useContent } from '../lib/i18n'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import BookingFlow from '../components/booking/BookingFlow'

/*
  /contact, in two calm bands:
  1. The title and the four ways to reach OKYFIT, as one row of tiles.
  2. The free call with a coach (the booking calendar), with the full page
     width so the calendar and the times never get squeezed.
*/
export default function Contact() {
  const { t, contact, lang } = useContent()
  const de = lang === 'de'
  const [params] = useSearchParams()
  useDocumentTitle(t.routes.contact)
  const ways = [
    { icon: EnvelopeSimple, label: de ? 'E-Mail' : 'Email', value: contact.email, href: `mailto:${contact.email}` },
    { icon: WhatsappLogo, label: 'WhatsApp', value: de ? 'Schreib uns' : 'Message us', href: `https://wa.me/${contact.whatsapp}` },
    { icon: InstagramLogo, label: 'Instagram', value: contact.instagramHandle, href: contact.instagram },
    { icon: MapPin, label: contact.city, value: de ? contact.place : contact.place.replace('Schweiz', 'Switzerland') },
  ]

  return (
    <>
      <section className="bg-sand pb-10 pt-24 md:pb-14 md:pt-28" aria-labelledby="contact-title">
        <div className="shell">
          <h1 id="contact-title" className="t-display text-[clamp(3rem,6vw,5.6rem)]">
            {t.routes.contact}
          </h1>
          <ul className="mt-7 grid grid-cols-2 gap-2 md:mt-10 lg:grid-cols-4">
            {ways.map(({ icon: Icon, label, value, href }) => {
              const inner = (
                <>
                  <span className="flex items-center justify-between">
                    <Icon size={18} aria-hidden="true" />
                    {href && <ArrowUpRight size={15} className="text-stone transition-colors group-hover:text-ivory" aria-hidden="true" />}
                  </span>
                  <span className="t-label mt-4 block text-stone md:mt-6">{label}</span>
                  <span className="mt-1.5 block font-serif text-[1.05rem] leading-snug [overflow-wrap:anywhere] md:text-[1.3rem]">{value}</span>
                </>
              )
              const box = 'group block h-full rounded-[2px] bg-onyx p-4 transition-colors duration-300 md:p-5'
              return (
                <li key={label}>
                  {href ? (
                    <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className={`${box} hover:bg-white/60`}>
                      {inner}
                    </a>
                  ) : (
                    <div className={box}>{inner}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <section id="book" className="shell scroll-mt-24 py-14 md:py-20" aria-label={t.booking.pageTitle}>
        <BookingFlow heading="h2" title={t.booking.pageTitle} intro={t.booking.pageIntro} initialType={params.get('type') ?? 'consultation'} />
      </section>
    </>
  )
}
