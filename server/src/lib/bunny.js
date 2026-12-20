import crypto from 'node:crypto'

/*
  Bunny Stream links that only work for a while.

  With "Embed view token authentication" switched on in the Bunny library,
  the player URL needs ?token=&expires=, where
    token = SHA256_HEX(token_security_key + video_id + expires)
  so a copied link stops working after BUNNY_LINK_MINUTES.
*/
export function bunnyEmbedUrl({ libraryId, tokenKey, linkMinutes }, videoId, now = Date.now()) {
  const expires = Math.floor(now / 1000) + linkMinutes * 60
  const token = crypto.createHash('sha256').update(`${tokenKey}${videoId}${expires}`).digest('hex')
  const q = new URLSearchParams({ token, expires: String(expires), autoplay: 'true', preload: 'true', responsive: 'true' })
  return { url: `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}?${q}`, expires: new Date(expires * 1000).toISOString() }
}
