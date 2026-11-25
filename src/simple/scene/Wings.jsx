import './wings.css'

// Fixed layout: x mostly hugging the edges so the reading column stays calm.
// x = left %, s = size px, o = opacity, d = duration s, delay = negative s,
// r = resting tilt (deg) and b = resting bottom % for reduced motion.
const FEATHERS = [
  { x: 6, s: 34, o: 0.6, d: 26, delay: -4, r: -58, b: 3 },
  { x: 90, s: 26, o: 0.5, d: 22, delay: -15, r: 64, b: 5 },
  { x: 14, s: 20, o: 0.4, d: 19, delay: -11, r: -72, b: 9 },
  { x: 82, s: 42, o: 0.65, d: 30, delay: -21, r: 52, b: 2 },
  { x: 26, s: 24, o: 0.38, d: 24, delay: -2, r: -40, b: 6 },
  { x: 95, s: 18, o: 0.45, d: 18, delay: -8, r: 80, b: 11 },
  { x: 2, s: 28, o: 0.55, d: 28, delay: -19, r: -66, b: 12 },
  { x: 72, s: 22, o: 0.36, d: 21, delay: -13, r: 46, b: 8 },
]

// Distant gulls: two soft strokes each, in a loose V.
const BIRDS = [
  [0, 10, 1],
  [22, 0, 0.8],
  [40, 14, 0.9],
  [58, 4, 0.7],
  [74, 18, 0.75],
]

function Feather({ f, i }) {
  return (
    <span
      className="s-wings__feather"
      style={{
        '--x': `${f.x}%`,
        '--s': `${f.s}px`,
        '--o': f.o,
        '--d': `${f.d}s`,
        '--delay': `${f.delay}s`,
        '--r': `${f.r}deg`,
        '--b': `${f.b}%`,
      }}
      data-dir={i % 2 ? 'l' : 'r'}
    >
      <svg viewBox="0 0 24 64" width="100%" height="100%" focusable="false">
        <path
          className="s-wings__vane"
          d="M12 3C6 12 4.5 28 7 44c1 7 3 11 5 13 2-2 4-6 5-13 2.5-16 1-32-5-41Z"
        />
        <path className="s-wings__quill" d="M12 6v56" />
      </svg>
    </span>
  )
}

export default function Wings({ feathers = 6, birds = true, rising = false }) {
  const count = Math.max(0, Math.min(8, Math.round(Number(feathers) || 0)))
  return (
    <div className={`s-wings${rising ? ' s-wings--rising' : ''}`} aria-hidden="true">
      {FEATHERS.slice(0, count).map((f, i) => (
        <Feather key={i} f={f} i={i} />
      ))}
      {birds && (
        <svg className="s-wings__flock" viewBox="-4 -6 96 34" focusable="false">
          <g className="s-wings__flap">
            {BIRDS.map(([x, y, k], i) => (
              <path
                key={i}
                transform={`translate(${x} ${y}) scale(${k})`}
                d="M0 4Q4 0 8 4M8 4Q12 0 16 4"
              />
            ))}
          </g>
        </svg>
      )}
    </div>
  )
}
