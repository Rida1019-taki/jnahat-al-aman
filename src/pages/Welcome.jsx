import threshold from '../assets/threshold.svg'
import ReadAloud from '../components/ReadAloud.jsx'
import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'
import './Welcome.css'

const choices = {
  urgences: <path d="m8 4 2 4.2-2 2.5a15 15 0 0 0 5.3 5.3l2.5-2 4.2 2c.5.3.8.8.6 1.4l-.6 2.4c-.2.7-.8 1.2-1.6 1.1C10.3 20.2 3.8 13.7 3.1 5.6 3 4.8 3.5 4.2 4.2 4l2.4-.6c.6-.2 1.1.1 1.4.6Z" />,
  aide: <><path d="M19.2 9.9c0 5-7.2 11-7.2 11s-7.2-6-7.2-11a7.2 7.2 0 0 1 14.4 0Z" /><circle cx="12" cy="9.8" r="2.5" /></>,
  commencer: <path d="M12 6c-2.5-1.9-5.3-2.3-9-1.9v13.6c3.4-.4 6.3.1 9 2.1 2.7-2 5.6-2.5 9-2.1V4.1c-3.7-.4-6.5 0-9 1.9Zm0 0v13.4" />,
}

export default function Welcome() {
  const { t } = useI18n()
  return (
    <div className="welcome">
      <header className="welcome-intro">
        <h1>{t.welcome.title}</h1>
        <p>{t.welcome.intro}</p>
      </header>
      <ul className="welcome-choices">
        {Object.entries(choices).map(([to, icon]) => (
          <li key={to}>
            <a className={`welcome-choice welcome-${to}`} href={href(to)}>
              <span className="welcome-symbol" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
              </span>
              <span className="welcome-copy">
                <strong>{t.welcome[to].title}</strong>
                <span>{t.welcome[to].hint}</span>
              </span>
              <svg className="arrow" viewBox="0 0 16 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m4 5 7 7-7 7" /></svg>
            </a>
          </li>
        ))}
      </ul>
      <div className="welcome-tools">
        <ReadAloud />
        <a className="welcome-all" href={href('explorer')}>{t.nav.more} <span className="arrow" aria-hidden="true">→</span></a>
      </div>
      <img className="welcome-art" src={threshold} width="480" height="360" alt="" />
    </div>
  )
}
