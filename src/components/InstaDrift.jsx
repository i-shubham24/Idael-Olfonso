import { InstagramLogo } from '@phosphor-icons/react'
import { useArea, useContent } from '../lib/i18n'
import Img from './Img'
import Button from './Button'
import Title from './Title'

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

export default function InstaDrift({ id = 'gallery-title', title, text, cta, dark = false }) {
  const g = useArea('home').gallery
  const { contact } = useContent()
  const tiles = [...WALL, ...WALL]
  return (
    <section
      className={`overflow-hidden py-16 md:py-24 ${dark ? 'on-dark bg-[#0a0a0b] text-white' : ''}`}
      aria-labelledby={id}
    >
      <div className="shell flex flex-wrap items-end justify-between gap-6">
        <div>
          <Title id={id} className={`t-display text-[clamp(2.6rem,5vw,4.8rem)] ${dark ? 'text-white' : ''}`}>
            {title ?? g.title}
          </Title>
          <p className={`mt-4 max-w-[44ch] ${dark ? 'text-white/75' : 'text-stone'}`}>{text ?? g.text(contact.followers)}</p>
        </div>
        <Button href={contact.instagram} target="_blank" variant={dark ? 'gold' : 'ink'} size="md">
          <InstagramLogo size={16} aria-hidden="true" /> {cta ?? contact.instagramHandle}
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
                  <div className={`relative overflow-hidden rounded-[2px] ${dark ? 'bg-white/5' : 'bg-sand-2'} ${size}`}>
                    <Img image={tile.image} alt="" width={900} sizes="(min-width: 1024px) 27vw, 70vw" className="absolute inset-0 h-full w-full object-cover object-[50%_18%] transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-[1.05]" />
                  </div>
                  <p className={`t-label mt-3 transition-colors duration-300 ${dark ? 'text-white/60 group-hover:text-white' : 'text-stone group-hover:text-ivory'}`}>{g.labels[tile.tag]}</p>
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

