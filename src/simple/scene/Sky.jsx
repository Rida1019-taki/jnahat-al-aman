import './sky.css'

// Fixed star field: [left %, top %, size px, delay s, duration s]; duration 0 = static
const STARS = [
  [6, 8, 3, 0, 16],
  [14, 26, 2, 4, 19],
  [22, 12, 3, 9, 0],
  [9, 42, 2, 2, 22],
  [31, 5, 2, 7, 18],
  [69, 7, 2, 3, 20],
  [78, 21, 3, 11, 17],
  [88, 9, 3, 6, 21],
  [93, 34, 2, 1, 0],
  [84, 46, 2, 8, 15]
]

export default function Sky({ time = 'night' }) {
  return (
    <div className="s-sky" data-time={time} aria-hidden="true">
      <div className="s-sky__stars">
        {STARS.map(([x, y, s, d, t], i) => (
          <span
            key={i}
            className={t ? 's-sky__star s-sky__star--tw' : 's-sky__star'}
            style={{
              left: x + '%',
              top: y + '%',
              '--sz': s + 'px',
              animationDelay: -d + 's',
              animationDuration: (t || 1) + 's'
            }}
          />
        ))}
      </div>

      <div className="s-sky__clouds">
        <span className="s-sky__cloud s-sky__cloud--a" />
        <span className="s-sky__cloud s-sky__cloud--b" />
      </div>

      <div className="s-sky__sun">
        <span className="s-sky__halo" />
        <span className="s-sky__disc" />
      </div>

      <svg
        className="s-sky__mountains"
        viewBox="0 0 1000 220"
        preserveAspectRatio="none"
        focusable="false"
      >
        <path
          className="s-sky__ridge s-sky__ridge--back"
          d="M0 220V112C80 92 150 70 230 80S360 58 440 50 580 76 650 68 800 40 880 60 980 88 1000 92V220Z"
        />
        <path
          className="s-sky__ridge s-sky__ridge--front"
          d="M0 220V158C90 140 170 122 260 132S420 118 500 114 650 140 740 136 900 118 1000 136V220Z"
        />
      </svg>
    </div>
  )
}
