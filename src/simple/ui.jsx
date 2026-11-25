import { useSimple } from './context.jsx'

// 24×24 line icons, drawn for this app (no external font or image).
const PATHS = {
  police: (
    <>
      <path d="M12 2.5 4.5 5.5v5.2c0 4.6 3.1 8.4 7.5 10.8 4.4-2.4 7.5-6.2 7.5-10.8V5.5z" />
      <path d="m12 8 1.2 2.5 2.7.3-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.3z" />
    </>
  ),
  phone: <path d="M6.6 3.5h2.6l1.6 4.2-2 1.4a11 11 0 0 0 6.1 6.1l1.4-2 4.2 1.6v2.6a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z" />,
  heart: <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" />,
  pin: (
    <>
      <path d="M12 21.5s6.5-6.1 6.5-11.3a6.5 6.5 0 0 0-13 0c0 5.2 6.5 11.3 6.5 11.3Z" />
      <circle cx="12" cy="10.2" r="2.4" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.2 2.5 20h19z" />
      <path d="M12 9.5v4.8M12 17.2v.3" />
    </>
  ),
  chat: (
    <>
      <path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z" />
      <path d="M8 10.7h.01M12 10.7h.01M16 10.7h.01" />
    </>
  ),
  breath: (
    <>
      <path d="M3 9h11a3 3 0 1 0-3-3" />
      <path d="M3 13h15a3 3 0 1 1-3 3" />
      <path d="M3 17h6" />
    </>
  ),
  exit: <path d="M6 6l12 12M18 6 6 18" />,
  speaker: (
    <>
      <path d="M3.5 9.5h3.5l5-4v13l-5-4H3.5z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  speakerOff: (
    <>
      <path d="M3.5 9.5h3.5l5-4v13l-5-4H3.5z" />
      <path d="m16 9.5 5 5M21 9.5l-5 5" />
    </>
  ),
  home: (
    <>
      <path d="M3.5 11 12 4l8.5 7" />
      <path d="M6 9.5v10h12v-10" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  more: (
    <>
      <path d="M4 6.5h16M4 12h16M4 17.5h16" />
    </>
  ),
  check: <path d="m4.5 12.5 5 5 10-11" />,
  cross: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  question: (
    <>
      <path d="M9 9.2a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 1.8v.7" />
      <path d="M12 17.6v.3" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.6 2.6 2.6 14.4 0 17M12 3.5c-2.6 2.6-2.6 14.4 0 17" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />,
}

export function Icon({ name, className = '' }) {
  return (
    <svg className={`s-icon ${className}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  )
}

/** Small round button that reads a text aloud. Hidden when this language has no voice. */
export function SpeakButton({ text, label, className = '' }) {
  const { sayNow, voiceAvailable } = useSimple()
  if (!voiceAvailable) return null
  return (
    <button type="button" className={`s-speak ${className}`} aria-label={label} onClick={() => sayNow(text)} data-no-read>
      <Icon name="speaker" />
    </button>
  )
}

/**
 * A big square choice on a grid: picture, one or two words, colour.
 * tone: red | green | teal | amber | lavender | grey
 * Give either href (link, e.g. "tel:19" or "#/khatar") or onClick.
 */
export function Tile({ icon, label, sub, tone = 'teal', href, onClick, speakText, speakLabel }) {
  const Tag = href ? 'a' : 'button'
  const props = href ? { href, dir: 'auto' } : { type: 'button', onClick }
  return (
    <div className={`s-tile s-tone-${tone}`}>
      <Tag className="s-tile-main" {...props}>
        <span className="s-tile-badge">
          <Icon name={icon} />
        </span>
        <span className="s-tile-label">{label}</span>
        {sub && (
          <span className="s-tile-sub" dir="ltr">
            {sub}
          </span>
        )}
      </Tag>
      <SpeakButton text={speakText ?? label} label={speakLabel} className="s-tile-speak" />
    </div>
  )
}

/** Full-width call button: phone icon, number in large digits, short label. Opens the dialer. */
export function CallButton({ number, label, tone = 'green' }) {
  return (
    <a className={`s-call s-tone-${tone}`} href={`tel:${number}`}>
      <span className="s-call-icon">
        <Icon name="phone" />
      </span>
      <span className="s-call-text">
        <span className="s-call-number" dir="ltr">
          {number}
        </span>
        <span className="s-call-label">{label}</span>
      </span>
    </a>
  )
}

/** Big heading for a screen: icon, title, a speak button. */
export function ScreenTitle({ icon, title, speakText, speakLabel, tone = 'teal' }) {
  return (
    <div className={`s-title s-tone-${tone}`}>
      {icon && (
        <span className="s-title-badge">
          <Icon name={icon} />
        </span>
      )}
      <h1 className="s-title-text">{title}</h1>
      <SpeakButton text={speakText ?? title} label={speakLabel} />
    </div>
  )
}
