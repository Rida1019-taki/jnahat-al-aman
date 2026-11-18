import { photos } from '../data/credits.js'
import { useI18n } from '../i18n.jsx'

export default function Photo({ id, className = '', sizes = '(max-width: 860px) 100vw, 40vw', priority = false }) {
  const { t } = useI18n()
  const p = photos[id]
  const base = `/images/${p.file}`
  return (
    <figure className={`photo ${className}`}>
      <img
        src={`${base}.webp`}
        srcSet={`${base}-640.webp 640w, ${base}.webp ${p.width}w`}
        sizes={sizes}
        width={p.width}
        height={p.height}
        alt={t.photos[id]}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
      />
    </figure>
  )
}
