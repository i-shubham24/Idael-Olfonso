/**
 * Image source helper.
 * Accepts an Unsplash photo id ("photo-123-abc"), a full URL, or a /public path.
 */
export function imgSrc(image, { w = 1200, h, q = 70 } = {}) {
  if (!image) return ''
  if (image.startsWith('http') || image.startsWith('/')) return image
  const params = new URLSearchParams({ auto: 'format', fit: 'crop', w: String(w), q: String(q) })
  if (h) params.set('h', String(h))
  return `https://images.unsplash.com/${image}?${params.toString()}`
}

// Photos in /media/okyfit have WebP copies at these widths (scripts/media.py).
const LOCAL_WIDTHS = [640, 1280, 1920]
const hasLocalSizes = (image) => /^\/media\/okyfit\/[^/]+\.jpg$/.test(image)

/**
 * Video source helper.
 * Local films use `{q}` in the path (480 or 1080); Wix ids and full URLs still work.
 */
export function videoSrc(video, quality = '1080p') {
  if (!video) return undefined
  if (video.includes('{q}')) return video.replace('{q}', quality.startsWith('480') ? '480' : '1080')
  if (video.startsWith('http') || video.startsWith('/')) return video
  return `https://video.wixstatic.com/video/${video}/${quality}/mp4/file.mp4`
}

// A local photo as a poster: the light WebP copy instead of the full JPEG.
export function posterSrc(image, width = 1280) {
  if (!image) return undefined
  return hasLocalSizes(image) ? image.replace(/\.jpg$/, `-${width}.webp`) : imgSrc(image, { w: width })
}

export function imgSrcSet(image, widths = [480, 800, 1200, 1800], ratio) {
  if (!image) return undefined
  if (hasLocalSizes(image)) return LOCAL_WIDTHS.map((w) => `${image.replace(/\.jpg$/, `-${w}.webp`)} ${w}w`).join(', ')
  if (image.startsWith('http') || image.startsWith('/')) return undefined
  return widths.map((w) => `${imgSrc(image, { w, h: ratio ? Math.round(w * ratio) : undefined })} ${w}w`).join(', ')
}
