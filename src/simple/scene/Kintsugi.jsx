import { useId } from 'react'
import './riad.css'

// Seams grow from the bottom-left corner of a 300×300 box; variant b is the same drawing turned 180° (top-right).
const SEAMS = [
  'M0 264C30 256 58 236 92 226S148 202 170 170S210 124 238 96S270 66 286 52',
  'M92 226C106 246 124 260 150 266S186 272 204 284',
  'M170 170C158 146 154 126 160 104S166 76 160 58',
]

const safeId = (id) => id.replace(/[^a-zA-Z0-9_-]/g, '')

export default function Kintsugi({ variant = 'a', draw = true }) {
  const id = 'kt' + safeId(useId())
  return (
    <div
      className="s-kintsugi"
      data-variant={variant === 'b' ? 'b' : 'a'}
      data-draw={draw ? 'true' : 'false'}
      aria-hidden="true"
    >
      <svg viewBox="0 0 300 300" focusable="false">
        {SEAMS.map((d, i) => (
          <g key={i} className="s-kintsugi__seam" style={{ '--i': i }}>
            <path className="s-kintsugi__glow" d={d} pathLength="1" />
            <path className="s-kintsugi__core" d={d} pathLength="1" />
          </g>
        ))}
      </svg>
      {/* The shimmer is its own layer: fading a whole layer is cheap, repainting strokes is not. */}
      <svg className="s-kintsugi__shimmer" viewBox="0 0 300 300" focusable="false">
        <defs>
          <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#fff3cf" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff3cf" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff3cf" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g stroke={`url(#${id})`}>
          {SEAMS.map((d, i) => <path key={i} d={d} />)}
        </g>
      </svg>
    </div>
  )
}
