import { useEffect, useRef, useState } from 'react'
import Mark from './components/Mark.jsx'
import { VERIFIED_ON } from './data/credits.js'
import { violenceTypes } from './data/violenceTypes.js'
import { useI18n } from './i18n.jsx'
import { watchForUpdate } from './lib/device.js'
import { quickExit } from './lib/exit.js'
import { AWARENESS_ROUTES, track } from './lib/impact.js'
import { contentLanguage, dateLocale, readingLanguages } from './lib/locale.js'
import { onNativeBack } from './lib/native.js'
import { href, navigate, useRoute } from './lib/router.js'
import { groups, navKey, primary } from './lib/sections.js'
import AfterAssault from './pages/AfterAssault.jsx'
import Alert from './pages/Alert.jsx'
import Ally from './pages/Ally.jsx'
import Breathe from './pages/Breathe.jsx'
import Chat from './pages/Chat.jsx'
import Contacts from './pages/Contacts.jsx'
import Danger from './pages/Danger.jsx'
import Digital from './pages/Digital.jsx'
import Emergency from './pages/Emergency.jsx'
import Help from './pages/Help.jsx'
import Home from './pages/Home.jsx'
import Impact from './pages/Impact.jsx'
import Journal from './pages/Journal.jsx'
import Journey from './pages/Journey.jsx'
import Messages from './pages/Messages.jsx'
import Minors from './pages/Minors.jsx'
import NotFound from './pages/NotFound.jsx'
import Plan from './pages/Plan.jsx'
import Rights from './pages/Rights.jsx'
import Health from './pages/Health.jsx'
import Sources from './pages/Sources.jsx'
import Steps from './pages/Steps.jsx'
import Traces from './pages/Traces.jsx'
import Understand from './pages/Understand.jsx'
import ViolenceTypes from './pages/ViolenceTypes.jsx'
import Welcome from './pages/Welcome.jsx'
import Moderation from './pages/hub/Moderation.jsx'
import Pro from './pages/hub/Pro.jsx'
import Share from './pages/hub/Share.jsx'
import { ContributionPage, ExpertPage, Solutions } from './pages/hub/Solutions.jsx'
import { Stories, StoryPage } from './pages/hub/Stories.jsx'
import Trainings from './pages/hub/Trainings.jsx'

const pages = {
  '': Welcome,
  explorer: Home,
  commencer: Journey,
  urgences: Emergency,
  contacts: Contacts,
  demarches: Steps,
  sante: Health,
  mineures: Minors,
  comprendre: Understand,
  formes: ViolenceTypes,
  danger: Danger,
  droits: Rights,
  plan: Plan,
  alerter: Alert,
  journal: Journal,
  numerique: Digital,
  formations: Trainings,
  traces: Traces,
  aide: Help,
  ecrire: Messages,
  parler: Chat,
  apres: AfterAssault,
  proche: Ally,
  respirer: Breathe,
  histoires: Stories,
  temoignages: Stories,
  histoire: StoryPage,
  partager: Share,
  solutions: Solutions,
  solution: ContributionPage,
  expert: ExpertPage,
  'espace-pro': Pro,
  sources: Sources,
  impact: Impact,
  moderation: Moderation,
}

const PARAM_ROUTES = ['histoire', 'solution', 'expert']

export default function App() {
  const { t, lang, reading, setReading } = useI18n()
  const route = useRoute()
  const isWelcome = route === ''
  const previousRoute = useRef(route)
  const [discreet, setDiscreet] = useState(() => localStorage.getItem('jl.discreet') === '1')
  const [night, setNight] = useState(() => {
    const saved = localStorage.getItem('jl.night')
    return saved === null ? window.matchMedia?.('(prefers-color-scheme: dark)').matches === true : saved === '1'
  })
  // "histoire/<ref>" style routes: the part after the slash is passed as a parameter.
  const parts = route.split('/')
  const [base, param = ''] = parts
  const guideDetail = base === 'formes' && parts.length === 2 && Object.hasOwn(violenceTypes, param)
  const valid = guideDetail || (PARAM_ROUTES.includes(base) ? parts.length === 2 && /^[\w-]{6,20}$/.test(param) : parts.length === 1)
  const Page = valid && Object.hasOwn(pages, base) ? pages[base] : NotFound
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuRoute, setMenuRoute] = useState(route)
  const [online, setOnline] = useState(() => navigator.onLine !== false)
  const [applyUpdate, setApplyUpdate] = useState(null)

  useEffect(() => {
    if (previousRoute.current !== route && (previousRoute.current === '' || isWelcome)) {
      document.getElementById('main')?.focus({ preventScroll: true })
    }
    previousRoute.current = route
  }, [route, isWelcome])

  // Android app Back button: back to the home page, then leave the app.
  useEffect(() => {
    return onNativeBack(() => {
      if (route === '') return false
      navigate(guideDetail ? 'formes' : '')
      return true
    })
  }, [route, guideDetail])

  // Close the full-site menu whenever the page changes.
  if (menuRoute !== route) {
    setMenuRoute(route)
    setMenuOpen(false)
  }

  useEffect(() => {
    // Defaults are not written, so a wiped device stays empty.
    if (discreet) localStorage.setItem('jl.discreet', '1')
    else localStorage.removeItem('jl.discreet')
    document.title = discreet ? t.meta.discreetTitle : `${t.meta.title} — ${t.meta.tagline}`
  }, [discreet, t])

  useEffect(() => {
    const systemNight = window.matchMedia?.('(prefers-color-scheme: dark)').matches === true
    if (night === systemNight) localStorage.removeItem('jl.night')
    else localStorage.setItem('jl.night', night ? '1' : '0')
    document.documentElement.dataset.theme = night ? 'night' : 'day'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--paper').trim())
  }, [night])

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    const stop = watchForUpdate((apply) => setApplyUpdate(() => apply))
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
      stop()
    }
  }, [])

  // Opt-in impact counters (#/impact): a category name only, never the page or anything typed.
  useEffect(() => {
    if (AWARENESS_ROUTES.includes(base)) track('awareness')
    if (base === 'aide') track('directory')
  }, [base])

  useEffect(() => {
    const onClick = (event) => {
      const link = event.target.closest?.('a[href]')
      if (!link) return
      if (link.getAttribute('href').startsWith('tel:')) track('call')
      else if (link.closest('.orgs')) track('referral')
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  useEffect(() => {
    let last = 0
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      const now = Date.now()
      if (now - last < 800) quickExit()
      last = now
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const exitButton = (
    <button type="button" className="exit" title={t.header.exitHint} aria-describedby={isWelcome ? 'exit-note' : undefined} onClick={quickExit}>
      {isWelcome && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13.5 3.5h6a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5h-6M14.5 12H3m5-5-5 5 5 5" /></svg>}
      {isWelcome ? t.welcome.exit : t.header.exit}
      <kbd dir="ltr">Esc ×2</kbd>
    </button>
  )

  return (
    <div className={isWelcome ? 'shell welcome-shell' : 'shell'}>
      <a className="skip" href="#main" onClick={(event) => {
        event.preventDefault()
        document.getElementById('main')?.focus()
      }}>
        {t.header.skip}
      </a>

      <header className="topbar">
        <a className="brand" href={href('')}>
          <Mark />
          {discreet ? (
            <span className="brand-name">{t.meta.discreetBrand}</span>
          ) : (
            <>
              <span className="brand-name brand-latin">Jnahat</span>
              <span className="brand-ar" lang="ar">
                أجنحة الأمان
              </span>
            </>
          )}
        </a>

        <div className="tools">
          <select className="language-picker" aria-label={t.header.language} aria-describedby={reading === 'fusha' ? 'reading-note' : undefined} value={reading} onChange={(event) => setReading(event.target.value)}>
            {Object.entries(readingLanguages).map(([code, label]) => (
              <option key={code} lang={contentLanguage(code)} value={code}>{label}</option>
            ))}
          </select>
          {!isWelcome && (
            <>
              <button
                type="button"
                className="tool tool-compact"
                aria-pressed={discreet}
                aria-label={t.header.discreet}
                title={t.header.discreetHint}
                onClick={() => setDiscreet((d) => !d)}
              >
                <svg className="tool-private" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M3 12s3.2-6 9-6 9 6 9 6-3.2 6-9 6-9-6-9-6Z"/><circle cx="12" cy="12" r="2.5"/><path d="m4 3 16 18"/>
                </svg>
                <span className="tool-text">{t.header.discreet}</span>
              </button>
              <button type="button" className="tool tool-compact" aria-pressed={night} aria-label={t.header.night} title={t.header.nightHint} onClick={() => setNight((n) => !n)}>
                <svg className="tool-moon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                  <path d="M13.5 10.2A6 6 0 0 1 5.8 2.5a6 6 0 1 0 7.7 7.7Z" fill="currentColor" />
                </svg>
                <span className="tool-text">{t.header.night}</span>
              </button>
              {exitButton}
            </>
          )}
        </div>
      </header>

      <nav className="tabs-wrap" aria-label={t.nav.label} hidden={isWelcome}>
        <div className="tabs-row">
          <div className="tabs">
            {primary.filter((path) => path !== 'urgences').map((path) => (
              <a key={path || 'home'} href={href(path)} aria-current={route === path ? 'page' : undefined}>
                {t.nav[navKey[path]]}
              </a>
            ))}
          </div>
          <a className="nav-urgent" href={href('urgences')} aria-current={route === 'urgences' ? 'page' : undefined}>
            {t.nav.emergency}
          </a>
          <button
            type="button"
            className="tabs-more"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-current={!primary.includes(route) && (guideDetail || navKey[route]) ? 'page' : undefined}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {t.nav.more}
            <span className="tabs-more-icon" aria-hidden="true" />
          </button>
        </div>

        <div className="site-menu" id="site-menu" hidden={!menuOpen}>
          {groups.map((group) => (
            <div key={group.id} className="site-menu-group">
              <p className="site-menu-title">{t.nav.groups[group.id]}</p>
              <ul>
                {group.routes.map((path) => (
                  <li key={path}>
                    <a href={href(path)} aria-current={route === path ? 'page' : guideDetail && path === 'formes' ? 'location' : undefined}>
                      {t.nav[navKey[path]]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {!online && (
        <p className="status-bar" role="status">
          {t.status.offline} {t.status.offlineDated(new Intl.DateTimeFormat(dateLocale[lang], { dateStyle: 'long' }).format(new Date(`${VERIFIED_ON}T12:00:00`)))}{' '}
          <a href={href('traces')}>{t.status.offlineMore}</a>
        </p>
      )}
      {applyUpdate && (
        <p className="status-bar status-update" role="status">
          {t.status.update}{' '}
          <button type="button" className="link-button" onClick={() => applyUpdate()}>
            {t.status.updateNow}
          </button>
        </p>
      )}

      <main id="main" tabIndex={-1} key={`${route}-${lang}`}>
        {route !== '' && <a className="home-return" href={href(guideDetail ? 'formes' : '')}><span className="arrow" aria-hidden="true">←</span> {guideDetail ? t.guide.back : t.nav.home}</a>}
        <Page param={param} />
        {reading === 'fusha' && <p id="reading-note" className="reading-note" lang="ar">تتوفر الواجهة بالعربية الفصحى. تُعرض بعض الأدلة التفصيلية، والمواد المنشورة، وأجوبة المساعد المحلي بلغتها الأصلية، ومنها الدارجة المغربية.</p>}
      </main>

      {isWelcome ? (
        <footer className="welcome-exit no-print">
          {exitButton}
          <p id="exit-note">{t.welcome.exitNote}</p>
        </footer>
      ) : (
        <footer className="footer">
          <p className="footer-emergency">{t.footer.emergency}</p>
          <p>{t.footer.about}</p>
          <p className="footer-muted">{t.footer.privacy}</p>
          <p>
            <a href={href('traces')}>{t.nav.traces}</a>
            {' · '}
            <a href={href('sources')}>{t.footer.credits}</a>
            {' · '}
            <a href={href('impact')}>{t.footer.impact}</a>
          </p>
        </footer>
      )}
    </div>
  )
}
