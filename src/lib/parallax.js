import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/*
  A photo drifts a little slower than the page inside its frame, which gives
  the page depth. `amount` is how far it travels, in percent of its height,
  each way. The photo is scaled up just enough that its edges never show.
  Tablets and desktops only, and never with reduced motion: on a phone the
  frame is small and the effect only costs battery.
*/
export function useParallax(ref, amount) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!amount || !el || !el.parentElement) return
    const mm = gsap.matchMedia()
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        el,
        { yPercent: -amount, scale: 1 + (amount * 2.4) / 100 },
        {
          yPercent: amount,
          ease: 'none',
          scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      )
    })
    return () => mm.revert()
  }, [ref, amount])
}
