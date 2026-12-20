import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { m } from 'motion/react'
import { X } from '@phosphor-icons/react'
import { MEMBERS_DEMO } from '../../lib/member'
import { useArea } from '../../lib/i18n'
import { useLenis } from '../../lib/scroll'
import { videoSrc } from '../../lib/img'
import Img from '../Img'

/*
  The video player, over the page. Demo: plays the workout's short preview
  film. Real version: a signed link from the private video host, asked from
  the server when the member presses play.
*/
export default function Player({ program, onClose }) {
  const w = useArea('members')
  const lenis = useLenis()
  const closeRef = useRef(null)
  useEffect(() => {
    lenis?.stop()
    closeRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      lenis?.start()
      window.removeEventListener('keydown', onKey)
    }
  }, [lenis, onClose])

  const src = videoSrc(program.video)
  return createPortal(
    <m.div
      className="on-dark fixed inset-0 z-[80] flex flex-col bg-[#0a0a0b] text-white"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-title"
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="shell flex h-16 shrink-0 items-center justify-between gap-4">
        <h2 id="player-title" className="t-label min-w-0 truncate">
          {program.name} · {program.minutes} {w.workouts.min}
        </h2>
        <button ref={closeRef} type="button" onClick={onClose} className="t-label inline-flex h-11 shrink-0 items-center gap-2 rounded-[2px] px-3 hover:bg-white/10">
          <X size={16} aria-hidden="true" /> {w.player.close}
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-4 pb-4">
        {src ? (
          <video key={src} src={src} poster={program.image} controls autoPlay playsInline className="max-h-full w-full max-w-[1280px] rounded-[2px] bg-black" />
        ) : (
          <div className="relative aspect-video w-full max-w-[1280px] overflow-hidden rounded-[2px]">
            <Img image={program.image} alt="" width={1280} sizes="100vw" className="h-full w-full object-cover opacity-50" style={{ objectPosition: program.focus }} />
            <p className="t-display absolute inset-0 grid place-items-center p-6 text-center text-[clamp(1.8rem,4vw,3rem)]">{w.player.soon}</p>
          </div>
        )}
      </div>
      {MEMBERS_DEMO && <p className="shell shrink-0 pb-5 text-center text-[0.8rem] text-white/55">{w.player.demo}</p>}
    </m.div>,
    document.body,
  )
}
