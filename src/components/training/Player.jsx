import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { m } from 'motion/react'
import { X } from '@phosphor-icons/react'
import { MEMBERS_DEMO, api } from '../../lib/member'
import { useArea } from '../../lib/i18n'
import { useLenis } from '../../lib/scroll'
import { videoSrc } from '../../lib/img'
import Img from '../Img'

/*
  The video player, over the page. Demo: plays the workout's short preview
  film. With the members API: asks {api}/videos/:slug for a signed Bunny
  Stream link (only given for workouts in the member's plan) and plays it in
  Bunny's own player. The link runs out after a few hours.
*/

/** Live mode: { state: 'loading' | 'ready' | 'soon' | 'error', url }. */
function useSignedVideo(slug) {
  const [video, setVideo] = useState({ state: 'loading', url: null })
  useEffect(() => {
    if (MEMBERS_DEMO) return
    let live = true
    api(`/videos/${encodeURIComponent(slug)}`).then(({ status, data }) => {
      if (!live) return
      if (status === 200 && data?.url) {
        const url = new URL(data.url)
        url.searchParams.set('autoplay', 'true')
        setVideo({ state: 'ready', url: url.toString() })
      } else setVideo({ state: status === 503 ? 'soon' : 'error', url: null })
    })
    return () => {
      live = false
    }
  }, [slug])
  return video
}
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

  const src = MEMBERS_DEMO ? videoSrc(program.video) : null
  const signed = useSignedVideo(program.slug)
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
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="t-label inline-flex h-11 shrink-0 items-center gap-2 rounded-[2px] px-3 hover:bg-white/10"
        >
          <X size={16} aria-hidden="true" /> {w.player.close}
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-4 pb-4">
        {!MEMBERS_DEMO && signed.state === 'ready' ? (
          <div
            className="aspect-video w-full max-w-[1280px] overflow-hidden rounded-[2px] bg-black"
            style={{ maxHeight: '100%' }}
          >
            <iframe
              src={signed.url}
              title={program.name}
              className="h-full w-full border-0"
              allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        ) : src ? (
          <video
            key={src}
            src={src}
            poster={program.image}
            controls
            autoPlay
            playsInline
            className="max-h-full w-full max-w-[1280px] rounded-[2px] bg-black"
          />
        ) : (
          <div className="relative aspect-video w-full max-w-[1280px] overflow-hidden rounded-[2px]">
            <Img
              image={program.image}
              alt=""
              width={1280}
              sizes="100vw"
              className="h-full w-full object-cover opacity-50"
              style={{ objectPosition: program.focus }}
            />
            <p
              role="status"
              className="t-display absolute inset-0 grid place-items-center p-6 text-center text-[clamp(1.8rem,4vw,3rem)]"
            >
              {MEMBERS_DEMO || signed.state === 'soon'
                ? w.player.soon
                : signed.state === 'error'
                  ? w.player.error
                  : w.player.loading}
            </p>
          </div>
        )}
      </div>
      {MEMBERS_DEMO && <p className="shell shrink-0 pb-5 text-center text-[0.8rem] text-white/55">{w.player.demo}</p>}
    </m.div>,
    document.body,
  )
}
