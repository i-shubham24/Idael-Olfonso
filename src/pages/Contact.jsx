import { useSearchParams } from 'react-router'
import { ArrowUpRight, EnvelopeSimple, InstagramLogo, MapPin, WhatsappLogo } from '@phosphor-icons/react'
import { useContent } from '../lib/i18n'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import BookingFlow from '../components/booking/BookingFlow'

const TONES = ['bg-sand', 'bg-[#baff00] text-[#0a0a0b]', 'bg-sand', 'on-dark bg-[#0a0a0b] text-white']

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
    { icon: EnvelopeSimple, label: de ? 'E-Mail' : 'Email', value: contact.email.replace('@', '@\u200b'), href: `mailto:${contact.email}` },
    { icon: WhatsappLogo, label: 'WhatsApp', value: de ? 'Schreib uns' : 'Message us', href: `https://wa.me/${contact.whatsapp}` },
    { icon: InstagramLogo, label: 'Instagram', value: contact.instagramHandle, href: contact.instagram },
    { icon: MapPin, label: contact.city, value: de ? contact.place : contact.place.replace('Schweiz', 'Switzerland') },
  ]

  return (
    <>
      <section className="pb-4 pt-24 md:pb-6 md:pt-28" aria-labelledby="contact-title">
        <div className="shell">
          <h1 id="contact-title" className="t-display text-[clamp(3rem,6vw,5.6rem)]">
            {t.routes.contact}
          </h1>
          <ul className="mt-7 grid grid-cols-2 gap-2 md:mt-10 lg:grid-cols-4">
            {ways.map(({ icon: Icon, label, value, href }, i) => {
              const inner = (
                <>
                  <span className="flex items-center justify-between">
                    <Icon size={22} aria-hidden="true" />
                    {href && <ArrowUpRight size={16} className="opacity-50 transition-[opacity,transform] duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />}
                  </span>
                  <span>
                    <span className="t-label block opacity-60">{label}</span>
                    <span className="mt-2 block font-serif text-[1.2rem] leading-snug [overflow-wrap:break-word] md:text-[1.6rem]">{value}</span>
                  </span>
                </>
              )
              // The same mix as the numbers on the home page: light, volt, light, dark.
              const box = `group flex h-full min-h-[10rem] flex-col justify-between rounded-[2px] p-5 transition-transform duration-500 ease-[var(--ease-out-expo)] md:min-h-[13rem] md:p-6 ${TONES[i % 4]}`
              return (
                <li key={label}>
                  {href ? (
                    <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className={`${box} hover:-translate-y-1`}>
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

      <section id="book" className="shell scroll-mt-24 pb-16 pt-4 md:pb-24 md:pt-6" aria-label={t.booking.pageTitle}>
        <div className="rounded-[2px] bg-sand p-5 md:p-10 lg:p-14">
          <BookingFlow heading="h2" title={t.booking.pageTitle} intro={t.booking.pageIntro} initialType={params.get('type') ?? 'consultation'} />
        </div>
      </section>
    </>
  )
}
