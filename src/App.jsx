import { useCallback, useEffect, useState } from 'react'
import Mark from './components/Mark.jsx'
import { VERIFIED_ON } from './data/credits.js'
import { useI18n } from './i18n.jsx'
import { watchForUpdate } from './lib/device.js'
import { quickExit } from './lib/exit.js'
import { AWARENESS_ROUTES, track } from './lib/impact.js'
import { LANGS, dateLocale } from './lib/locale.js'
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
import Minors from './pages/Minors.jsx'
import NotFound from './pages/NotFound.jsx'
import Plan from './pages/Plan.jsx'
import Rights from './pages/Rights.jsx'
import Health from './pages/Health.jsx'
import Sources from './pages/Sources.jsx'
import Steps from './pages/Steps.jsx'
import Traces from './pages/Traces.jsx'
import Understand from './pages/Understand.jsx'
import Moderation from './pages/hub/Moderation.jsx'
import Pro from './pages/hub/Pro.jsx'
import Share from './pages/hub/Share.jsx'
import { ContributionPage, ExpertPage, Solutions } from './pages/hub/Solutions.jsx'
import { Stories, StoryPage } from './pages/hub/Stories.jsx'
import Trainings from './pages/hub/Trainings.jsx'
import SimpleApp from './simple/SimpleApp.jsx'

const pages = {
  '': Home,
  commencer: Journey,
  urgences: Emergency,
  contacts: Contacts,
  demarches: Steps,
  sante: Health,
  mineures: Minors,
  comprendre: Understand,
  danger: Danger,
  droits: Rights,
  plan: Plan,
  alerter: Alert,
  journal: Journal,
  numerique: Digital,
  formations: Trainings,
  traces: Traces,
  aide: Help,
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

// Simple-mode screens and the full-site page that covers the same need.
const SIMPLE_TO_FULL = { khatar: 'danger', qrib: 'aide', tnffes: 'respirer' }

const LANG_LABELS = { fr: 'FR', ar: 'عربي', en: 'EN' }

export default function App() {
  const { t, lang, setLang } = useI18n()
  const route = useRoute()
  // Simple mode (big pictures, voice) is the default; the full site is one tap away. Only "full" is stored.
  const [mode, setMode] = useState(() => (localStorage.getItem('jl.mode') === 'full' ? 'full' : 'simple'))
  const [discreet, setDiscreet] = useState(() => localStorage.getItem('jl.discreet') === '1')
  const [night, setNight] = useState(() => {
    const saved = localStorage.getItem('jl.night')
    return saved === null ? window.matchMedia?.('(prefers-color-scheme: dark)').matches === true : saved === '1'
  })
  // "histoire/<ref>" style routes: the part after the slash is passed as a parameter.
  const [base, param = ''] = route.split('/')
  const valid = PARAM_ROUTES.includes(base) ? /^[\w-]{6,20}$/.test(param) && route.split('/').length === 2 : !route.includes('/')
  const pageKey = mode === 'full' && Object.hasOwn(SIMPLE_TO_FULL, base) ? SIMPLE_TO_FULL[base] : base
  const Page = valid && Object.hasOwn(pages, pageKey) ? pages[pageKey] : NotFound
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuRoute, setMenuRoute] = useState(route)
  const [online, setOnline] = useState(() => navigator.onLine !== false)
  const [applyUpdate, setApplyUpdate] = useState(null)

  const openFull = useCallback(() => {
    localStorage.setItem('jl.mode', 'full')
    setMode('full')
    if (Object.hasOwn(SIMPLE_TO_FULL, route)) navigate(SIMPLE_TO_FULL[route])
  }, [route])

  const openSimple = () => {
    localStorage.removeItem('jl.mode')
    setMode('simple')
    navigate('')
  }

  // Android app Back button: back to the home page, then leave the app.
  useEffect(() => {
    if (mode !== 'full') return
    return onNativeBack(() => {
      if (route === '') return false
      navigate('')
      return true
    })
  }, [mode, route])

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
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#14120f' : '#f3ede2')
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

  if (mode === 'simple') return <SimpleApp route={route} fullPage={<Page param={param} />} onFull={openFull} />

  return (
    <div className="shell">
      <a className="skip" href="#main">
        {t.header.skip}
      </a>

      <header className="topbar">
        <a className="brand" href={href('')}>
          <Mark />
          {discreet ? (
            <span className="brand-name">{t.meta.discreetBrand}</span>
          ) : (
            <>
              <span className="brand-name">Jnahat</span>
              <span className="brand-ar" lang="ar">
                أجنحة الأمان
              </span>
            </>
          )}
        </a>

        <div className="tools">
          <button type="button" className="tool" onClick={openSimple}>
            <span className="tool-text">{t.header.simple}</span>
          </button>
          <div className="lang-switch" role="group" aria-label={t.header.language}>
            {LANGS.map((code) => (
              <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => setLang(code)}>
                {LANG_LABELS[code]}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="tool tool-compact"
            aria-pressed={discreet}
            aria-label={t.header.discreet}
            title={t.header.discreetHint}
            onClick={() => setDiscreet((d) => !d)}
          >
            <span className="tool-dot" aria-hidden="true" />
            <span className="tool-text">{t.header.discreet}</span>
          </button>
          <button type="button" className="tool tool-compact" aria-pressed={night} aria-label={t.header.night} title={t.header.nightHint} onClick={() => setNight((n) => !n)}>
            <svg className="tool-moon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M13.5 10.2A6 6 0 0 1 5.8 2.5a6 6 0 1 0 7.7 7.7Z" fill="currentColor" />
            </svg>
            <span className="tool-text">{t.header.night}</span>
          </button>
          <button type="button" className="exit" title={t.header.exitHint} onClick={quickExit}>
            {t.header.exit}
            <kbd dir="ltr">Esc ×2</kbd>
          </button>
        </div>
      </header>

      <nav className="tabs-wrap" aria-label={t.nav.label}>
        <div className="tabs-row">
          <div className="tabs">
            {primary.map((path) => (
              <a key={path || 'home'} href={href(path)} aria-current={route === path ? 'page' : undefined}>
                {t.nav[navKey[path]]}
              </a>
            ))}
          </div>
          <button
            type="button"
            className="tabs-more"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-current={!primary.includes(route) && navKey[route] ? 'page' : undefined}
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
                    <a href={href(path)} aria-current={route === path ? 'page' : undefined}>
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
        <Page param={param} />
      </main>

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
    </div>
  )
}
