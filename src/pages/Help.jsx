import { useMemo, useState } from 'react'
import HelpMap from '../components/HelpMap.jsx'
import PageHead from '../components/PageHead.jsx'
import PartnerDirectory from '../components/PartnerDirectory.jsx'
import { sourceById } from '../data/credits.js'
import { SERVICES, cities, directionsUrl, distanceKm, filterOrganizations, formatPhone, organizations, regions } from '../data/resources.js'
import { useI18n } from '../i18n.jsx'
import { dateLocale, pick } from '../lib/locale.js'
import { href } from '../lib/router.js'

function Directions({ org, h }) {
  const [open, setOpen] = useState(false)
  const url = directionsUrl(org)
  if (!url) return null
  if (!open)
    return (
      <button type="button" className="org-link" onClick={() => setOpen(true)} aria-expanded="false">
        {h.directions}
      </button>
    )
  return (
    <span className="org-directions" role="note">
      <span className="hint">{h.directionsWarn}</span>
      <a className="org-link" href={url}>
        {h.directionsOpen}
      </a>
      <button type="button" className="link-button" onClick={() => setOpen(false)}>
        {h.directionsCancel}
      </button>
    </span>
  )
}

export default function Help() {
  const { t, lang } = useI18n()
  const h = t.help
  const [region, setRegion] = useState('')
  const [city, setCity] = useState('')
  const [service, setService] = useState('')
  const [query, setQuery] = useState('')
  const [origin, setOrigin] = useState(null)
  const [status, setStatus] = useState('idle')

  // Searching matches the name, the city and the region, in the current language and in French
  // (ids like "fes" or "tanger" too, so a Latin search works when the interface is in Arabic).
  const label = (o) =>
    [pick(o.name, lang), o.name.fr, o.city, o.city && h.cities[o.city], o.city && cities[o.city].region, o.city && h.regions[cities[o.city].region]]
      .filter(Boolean)
      .join(' ')

  const rows = useMemo(() => {
    const list = filterOrganizations(organizations, { region, city, service, query, label }).map((o) => ({
      ...o,
      km: origin && o.city ? Math.round(distanceKm(origin, cities[o.city])) : null,
    }))
    // National lines (no city) always stay on top.
    if (origin) list.sort((a, b) => (a.km ?? -1) - (b.km ?? -1))
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [region, city, service, query, origin, lang])

  // Marker counts follow the service and search filters, not the region itself.
  const counts = useMemo(() => {
    const byRegion = {}
    for (const o of filterOrganizations(organizations, { service, query, label })) if (o.city) byRegion[cities[o.city].region] = (byRegion[cities[o.city].region] ?? 0) + 1
    return byRegion
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, query, lang])

  const regionCities = Object.keys(cities).filter((c) => !region || cities[c].region === region)
  const month = (ym) => new Intl.DateTimeFormat(dateLocale[lang], { month: 'long', year: 'numeric' }).format(new Date(`${ym}-01T12:00:00`))

  const chooseRegion = (r) => {
    setRegion(r)
    setCity('')
  }

  const locate = () => {
    if (!navigator.geolocation) return setStatus('denied')
    setStatus('locating')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setOrigin({ lat: coords.latitude, lng: coords.longitude })
        setStatus('sorted')
      },
      () => setStatus('denied'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    )
  }

  return (
    <div className="page">
      <PageHead route="aide" eyebrow={h.eyebrow} title={h.title} lede={h.lede} photo="stairs" />

      <div className="filters directory-filters">
        <div className="directory-fields">
          <label className="field">
            <span>{h.search}</span>
            <input className="input" type="search" dir="auto" value={query} placeholder={h.searchPlaceholder} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label className="field">
            <span>{h.region}</span>
            <select className="input" value={region} onChange={(e) => chooseRegion(e.target.value)}>
              <option value="">{h.allRegions}</option>
              {Object.keys(regions).map((r) => (
                <option key={r} value={r}>
                  {h.regions[r]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{h.city}</span>
            <select className="input" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">{h.allCities}</option>
              {regionCities.map((c) => (
                <option key={c} value={c}>
                  {h.cities[c]}
                </option>
              ))}
            </select>
          </label>
          <div className="field">
            <span>{h.serviceLabel}</span>
            <div className="chips" role="group" aria-label={h.serviceLabel}>
              {['', ...SERVICES].map((s) => (
                <button key={s || 'all'} type="button" className="chip" aria-pressed={service === s} onClick={() => setService(s)}>
                  {s ? h.services[s] : h.all}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="locate">
          <button type="button" className="button" onClick={locate} disabled={status === 'locating'}>
            {h.near}
          </button>
          <p className="hint" aria-live="polite">
            {status === 'locating' ? h.locating : status === 'sorted' ? h.sorted : status === 'denied' ? h.denied : h.nearHint}
          </p>
        </div>
      </div>

      <HelpMap
        regions={regions}
        counts={counts}
        names={h.regionsShort}
        selected={region}
        onSelect={chooseRegion}
        origin={origin}
        labels={{ pinMore: h.map.pinMore, you: h.map.you, note: h.map.note }}
      />

      <p className="hint directory-count" role="status">
        {rows.length === 0 ? h.noResults : h.results(rows.length)}
      </p>

      <ul className="orgs">
        {rows.map((o) => {
          const src = sourceById(o.source)
          return (
            <li key={o.id} className="org">
              <div className="org-meta">
                <span className={`tag tag-${o.kind}`}>{h.kinds[o.kind]}</span>
                <span>{o.city ? `${h.cities[o.city]} · ${h.regions[cities[o.city].region]}` : h.everywhere}</span>
                {o.km !== null && <span className="org-km">{h.km(o.km)}</span>}
              </div>
              <h2 className="org-name">{pick(o.name, lang)}</h2>
              <div className="org-details">
                <p className="org-services">{o.services.map((s) => h.services[s]).join(' · ')}</p>
                {o.address && (
                  <p>
                    <span className="visually-hidden">{h.address} </span>
                    <span dir="auto">{o.address}</span>
                  </p>
                )}
                <p>{o.hours ? `${h.hours} ${pick(o.hours, lang)}` : h.noHours}</p>
                <p className={`org-status org-status-${o.status}`}>
                  {h.status[o.status]} · {h.checked(month(o.checked))}
                  {src && (
                    <>
                      {' · '}
                      <a href={src.url} target="_blank" rel="noopener noreferrer">
                        {h.source}
                      </a>
                    </>
                  )}
                </p>
              </div>
              <div className="org-actions">
                {o.phone && (
                  <a className="org-phone" href={`tel:${o.phone}`} aria-label={`${h.call} ${formatPhone(o.phone)}`}>
                    <span dir="ltr">{formatPhone(o.phone)}</span>
                  </a>
                )}
                {o.url && (
                  <a className="org-link" href={o.url} target="_blank" rel="noopener noreferrer">
                    {h.website} <span aria-hidden="true">↗</span>
                  </a>
                )}
                <Directions org={o} h={h} />
              </div>
            </li>
          )
        })}
      </ul>

      <PartnerDirectory region={region} />

      <section className="split split-tinted">
        <h2 className="section-label">{h.cellsTitle}</h2>
        <div className="prose-stack">
          <p className="prose">{h.cellsBody}</p>
          <a className="link-button" href={href('apres')}>
            {h.toAfter} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <aside className="fineprint">
        <p>{h.sourceNote}</p>
      </aside>
    </div>
  )
}
