import { ArrowRight } from '@phosphor-icons/react'
import { useArea, useContent } from '../lib/i18n'
import { TLink } from '../lib/transition'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import Button from '../components/Button'
import Img from '../components/Img'
import Reveal from '../components/Reveal'
import Title from '../components/Title'

/*
  The OKYFIT story, set like a magazine feature:
  1. A three line headline with a tall photo beside it, facts in a ruled row.
  2. How it grew, in three chapters, each with its own photo.
  3. The slogan set across the page with small photos between the words.
  4. What we believe in, as ruled pairs; then the founder.
*/
export default function About() {
  const a = useArea('about')
  const { t, media } = useContent()
  useDocumentTitle(a.title)

  const sloganWords = a.slogan.split(' ')
  const chapterImages = [media.idaelSmile, media.classCore, media.classArmsUp]
  const chapterFocus = ['50% 25%', '50% 40%', '50% 30%']

  return (
    <>
      {/* 1. Headline and photo */}
      <section className="shell min-h-[max(100svh,560px)] pb-16 pt-24 md:pb-24 md:pt-28" aria-labelledby="about-title">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <p className="t-label text-stone">{a.kicker}</p>
            <h1 id="about-title" className="t-display mt-8 text-[clamp(3.6rem,9.5vw,9.5rem)] leading-[0.88]">
              {a.headline.map((line, i) => (
                <span key={i} className={`block ${i === 1 ? 'pl-[10%]' : ''}`}>
                  {line}
                </span>
              ))}
            </h1>
            <p className="t-lead mt-10 max-w-[44ch] text-ivory/80">{a.lead}</p>
          </div>
          <figure className="lg:col-span-5 lg:pt-10">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-graphite">
              <Img parallax image={media.classDance} alt="" eager width={1100} sizes="(min-width: 1024px) 40vw, 92vw" className="absolute inset-0 h-full w-full object-cover object-[55%_30%]" />
            </div>
          </figure>
        </div>

        <dl className="mt-16 grid grid-cols-2 border-t border-line md:grid-cols-4 lg:mt-24">
          {a.facts.map((f) => (
            <Fact key={f.label} label={f.label} value={f.value} />
          ))}
        </dl>
      </section>

      {/* 2. Chapters */}
      <section className="shell py-16 md:py-28" aria-label={a.kicker}>
        <ol className="grid gap-24 md:gap-32">
          {a.chapters.map((ch, i) => (
            <li key={ch.title} className="grid items-center gap-10 lg:grid-cols-12 lg:gap-10">
              <Reveal className={`lg:col-span-5 ${i % 2 ? 'lg:order-2 lg:col-start-8' : ''}`}>
                <div className={`relative overflow-hidden rounded-[2px] bg-graphite ${i === 1 ? 'aspect-[16/11]' : 'aspect-[4/5]'}`}>
                  <Img
                    parallax={i % 2 ? 8 : 5}
                    image={chapterImages[i]}
                    alt=""
                    width={1000}
                    sizes="(min-width: 1024px) 40vw, 92vw"
                    className="absolute inset-0 h-full w-full object-cover"
                    style={{ objectPosition: chapterFocus[i] }}
                  />
                </div>
              </Reveal>
              <Reveal delay={0.08} className={`lg:col-span-6 ${i % 2 ? 'lg:order-1' : 'lg:col-start-7'}`}>
                <span className="t-display tabular block text-[clamp(4rem,8vw,7.5rem)] leading-none text-ivory/12">{String(i + 1).padStart(2, '0')}</span>
                <h2 className="t-h2 -mt-6 text-[clamp(2.2rem,3.8vw,3.6rem)] md:-mt-10">{ch.title}</h2>
                <p className="t-lead mt-6 max-w-[42ch] text-ivory/75">{ch.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. The slogan, with photos set between the words */}
      <section className="bg-[#baff00] py-16 text-[#0a0a0b] md:py-24" aria-labelledby="slogan-title">
        <div className="shell">
          <Reveal>
            <h2 id="slogan-title" className="t-display text-center text-[clamp(3.4rem,10vw,10.5rem)] leading-[0.95]">
              <span className="inline-block">{sloganWords[0]}</span>{' '}
              <InlinePhoto image={media.classArmsUp} focus="50% 25%" />{' '}
              <br className="hidden md:block" />
              <InlinePhoto image={media.memberSmile} focus="50% 30%" />{' '}
              <span className="inline-block">{sloganWords.slice(1).join(' ')}</span>
            </h2>
          </Reveal>
          <p className="t-lead mx-auto mt-10 max-w-[40ch] text-center text-[#0a0a0b]/75">{a.sloganText}</p>
        </div>
      </section>

      {/* 4. Values, then the founder */}
      <section className="bg-sand py-16 md:py-24" aria-labelledby="values-title">
        <div className="shell">
          <Title id="values-title" className="t-display text-[clamp(2.8rem,5.5vw,5.5rem)]">
            {a.valuesTitle}
          </Title>
          <dl className="mt-14 grid md:mt-14 md:grid-cols-2 md:gap-x-10">
            {a.values.map((v, i) => (
              <Reveal key={v.title} delay={(i % 2) * 0.06} className="grid grid-cols-[3rem_1fr] gap-x-4 border-t border-ink/10 py-8 md:py-10">
                <span className="t-label tabular pt-2 text-gold">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <dt className="t-h3 text-[clamp(1.8rem,2.6vw,2.4rem)]">{v.title}</dt>
                  <dd className="mt-3 max-w-[42ch] text-ink/70">{v.text}</dd>
                </div>
              </Reveal>
            ))}
          </dl>

          <div className="mt-24 grid gap-10 md:mt-32 lg:grid-cols-12 lg:items-center lg:gap-10">
            <Reveal className="lg:col-span-5">
              <TLink to="/coaches/idael-alfonso" className="group block" tabIndex={-1} aria-hidden="true">
                <div className="relative aspect-square overflow-hidden rounded-[2px] bg-sand-2">
                  <Img
                    image={media.idaelPortrait}
                    alt=""
                    width={1000}
                    sizes="(min-width: 1024px) 40vw, 92vw"
                    className="absolute inset-0 h-full w-full object-cover object-[50%_20%] transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
                  />
                </div>
              </TLink>
            </Reveal>
            <div className="lg:col-span-6 lg:col-start-7">
              <p className="t-label text-ink/55">{a.founderTitle}</p>
              <h2 className="t-display mt-5 text-[clamp(3rem,6vw,5.75rem)] leading-[0.92]">Idael Alfonso</h2>
              <p className="t-lead mt-6 max-w-[42ch] text-ink/75">{a.founderText}</p>
              <div className="mt-10 flex flex-wrap items-center gap-6">
                <Button to="/coaches/idael-alfonso" variant="ghost-ink" size="lg">
                  {a.founderCta} <ArrowRight size={14} aria-hidden="true" />
                </Button>
                <TLink to="/contact" className="t-label border-b border-ink/25 pb-1.5 transition-colors hover:border-ink">
                  {a.contact}
                </TLink>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

/* A small photo set inline with the words of a headline. */
function InlinePhoto({ image, focus }) {
  return (
    <span className="relative mx-[0.08em] inline-block h-[0.72em] w-[1.25em] -translate-y-[0.06em] overflow-hidden rounded-[2px] bg-[#19191c] align-middle" aria-hidden="true">
      <Img image={image} alt="" width={500} sizes="20vw" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: focus }} />
    </span>
  )
}

function Fact({ label, value }) {
  return (
    <div className="border-l border-line py-6 pl-5 first:border-l-0 first:pl-0 md:pl-6 max-md:[&:nth-child(3)]:border-l-0 max-md:[&:nth-child(3)]:pl-0">
      <dt className="t-label text-stone">{label}</dt>
      <dd className="mt-3 text-[1.05rem]">{value}</dd>
    </div>
  )
}
