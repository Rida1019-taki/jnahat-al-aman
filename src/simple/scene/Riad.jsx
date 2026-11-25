import { useId } from 'react'
import './riad.css'

// Pointed horseshoe arch in a 400×300 box: springs at x=24/376 (6%/94%), bulges out, meets at a soft point.
const ARCH = 'M24 300C10 270 6 230 14 190C30 100 110 40 200 20C290 40 370 100 386 190C394 230 390 270 376 300'
const ARCH_OUTER = 'M14 300C1 268 -2 228 5 188C21 92 104 30 200 8C296 30 379 92 395 188C402 228 399 268 386 300'
const SPANDRELS = 'M0 0H400V300H376C390 270 394 230 386 190C370 100 290 40 200 20C110 40 30 100 14 190C6 230 10 270 24 300H0Z'

const safeId = (id) => id.replace(/[^a-zA-Z0-9_-]/g, '')

export function RiadArch() {
  return (
    <div className="s-riad-arch" aria-hidden="true">
      <div className="s-riad-arch__frame">
        <svg className="s-riad-arch__top" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin meet" focusable="false">
          <path className="s-riad-arch__fill" d={SPANDRELS} />
          <path className="s-riad-arch__line" d={ARCH} />
          <path className="s-riad-arch__line s-riad-arch__line--thin" d={ARCH_OUTER} />
        </svg>
        <div className="s-riad-arch__pillar s-riad-arch__pillar--start" />
        <div className="s-riad-arch__pillar s-riad-arch__pillar--end" />
      </div>
    </div>
  )
}

export function Zellige({ corner = 'bottom' }) {
  const id = 'zl' + safeId(useId())
  return (
    <div className="s-zellige" data-corner={corner === 'top' ? 'top' : 'bottom'} aria-hidden="true">
      <svg width="100%" height="100%" focusable="false">
        <defs>
          <pattern id={id} width="40" height="40" patternUnits="userSpaceOnUse" x="50%">
            {/* 8-point star = square + diamond; small diamonds link the stars at the tile corners */}
            <g className="s-zellige__star">
              <rect x="11" y="11" width="18" height="18" />
              <path d="M20 7 33 20 20 33 7 20Z" />
            </g>
            <circle className="s-zellige__dot" cx="20" cy="20" r="3" />
            <path className="s-zellige__link" d="M0 -6 6 0 0 6 -6 0ZM40 -6 46 0 40 6 34 0ZM0 34 6 40 0 46 -6 40ZM40 34 46 40 40 46 34 40Z" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
        <line className="s-zellige__edge" x1="0" y1="0.5" x2="100%" y2="0.5" />
        <line className="s-zellige__edge" x1="0" y1="4.5" x2="100%" y2="4.5" />
      </svg>
    </div>
  )
}

export function Fountain() {
  return (
    <div className="s-fountain" aria-hidden="true">
      <svg viewBox="0 0 240 80" focusable="false">
        {/* basin: low octagonal-ish bowl seen from the front, water surface as an ellipse */}
        <path className="s-fountain__basin" d="M14 36H226L214 64Q120 76 26 64Z" />
        <ellipse className="s-fountain__water" cx="120" cy="36" rx="106" ry="14" />
        <ellipse className="s-fountain__rim" cx="120" cy="36" rx="110" ry="16" />
        <ellipse className="s-fountain__spout" cx="120" cy="36" rx="6" ry="2" />
      </svg>
      {/* Ripples are HTML rings, so the phone's GPU can move them without repainting the drawing. */}
      <span className="s-fountain__ripple s-fountain__ripple--1" />
      <span className="s-fountain__ripple s-fountain__ripple--2" />
      <span className="s-fountain__ripple s-fountain__ripple--3" />
    </div>
  )
}
