import { useEffect, useMemo, useRef, useState } from 'react'
import { cities, directionsUrl, distanceKm, formatPhone, organizations, regions } from '../../data/resources.js'
import { locate } from '../../lib/native.js'
import ar from '../../locales/ar.js'
import fr from '../../locales/fr.js'
import { pickStrings, useAutoSay, useSimple } from '../context.jsx'
import { CallButton, Icon, ScreenTitle, SpeakButton } from '../ui.jsx'
import './Help.css'

const S = {
  dar: {
    title: 'فين نلقى المساعدة؟',
    intro: 'هنا تلقاي ناس يعاونوك. ورّكي على الزر الكبير باش نلقاو أقرب بلاصة ليك. ولا ورّكي على المدينة ديالك.',
    listen: 'سمعي',
    national: 'رقم وطني، بلاش',
    near: 'أقرب بلاصة ليا',
    nearSpeak: 'ورّكي هنا باش نقلبو على أقرب بلاصة ليك.',
    locating: 'كنقلبو…',
    searching: 'كنقلبو، تسناي شوية.',
    failed: 'ما قدرناش نعرفو فين نتي. ختاري المدينة ديالك.',
    found: 'هادو أقرب بلايص ليك.',
    pickCity: 'ولا ختاري المدينة ديالك',
    inCity: (c) => `هادو البلايص ف${c}.`,
    nearCity: (c) => `ما كاينة حتى بلاصة ف${c}. هادو أقرب بلايص ليها.`,
    tapGreen: 'ورّكي على الزر الخضر باش تعيطي.',
    call: 'عيطي',
    km: (n) => `${n} كلم`,
    directions: 'الطريق',
    directionsWarn: 'العنوان غادي يتحل فتطبيق الخرائط. يمكن يبقى هاد البحث فالتيليفون.',
    directionsOpen: 'حلي الخرائط',
    directionsCancel: 'لا',
  },
  ar: {
    title: 'أين أجد المساعدة؟',
    intro: 'هنا تجدين من يساعدك. اضغطي على الزر الكبير لنجد أقرب مكان إليك. أو اضغطي على مدينتك.',
    listen: 'استمعي',
    national: 'رقم وطني مجاني',
    near: 'أقرب مكان إليّ',
    nearSpeak: 'اضغطي هنا لنبحث عن أقرب مكان إليك.',
    locating: 'نبحث…',
    searching: 'نبحث الآن، انتظري قليلا.',
    failed: 'لم نعرف مكانك. اختاري مدينتك.',
    found: 'هذه أقرب الأماكن إليك.',
    pickCity: 'أو اختاري مدينتك',
    inCity: (c) => `هذه الأماكن في ${c}.`,
    nearCity: (c) => `لا يوجد مكان في ${c}. هذه أقرب الأماكن إليها.`,
    tapGreen: 'اضغطي على الزر الأخضر للاتصال.',
    call: 'اتصلي',
    km: (n) => `${n} كلم`,
    directions: 'الطريق',
    directionsWarn: 'سيفتح العنوان في تطبيق الخرائط. قد يحفظ الهاتف هذا البحث.',
    directionsOpen: 'افتحي الخرائط',
    directionsCancel: 'إلغاء',
  },
  fr: {
    title: 'Où trouver de l’aide ?',
    intro: 'Ici, tu trouves des personnes pour t’aider. Appuie sur le grand bouton pour trouver le lieu le plus proche. Ou appuie sur ta ville.',
    listen: 'Écouter',
    national: 'Numéro national gratuit',
    near: 'Le plus proche de moi',
    nearSpeak: 'Appuie ici pour chercher le lieu le plus proche de toi.',
    locating: 'Je cherche…',
    searching: 'Je cherche, attends un peu.',
    failed: 'Je ne trouve pas où tu es. Choisis ta ville.',
    found: 'Voici les lieux les plus proches.',
    pickCity: 'Ou choisis ta ville',
    inCity: (c) => `Voici les lieux à ${c}.`,
    nearCity: (c) => `Rien à ${c}. Voici les lieux les plus proches.`,
    tapGreen: 'Appuie sur le bouton vert pour appeler.',
    call: 'Appeler',
    km: (n) => `${n} km`,
    directions: 'Itinéraire',
    directionsWarn: 'L’adresse s’ouvre dans ton application de cartes. Elle peut garder cette recherche.',
    directionsOpen: 'Ouvrir la carte',
    directionsCancel: 'Annuler',
  },
  // Tamazight is never spoken: labels only, sentences fall back to Darija.
  zgh: {
    title: 'ⵎⴰⵏⵉ ⴰⴷ ⴰⴼⵖ ⵜⴰⵡⵉⵙⵉ?',
    national: 'ⵓⵟⵟⵓⵏ ⴰⵏⴰⵎⵓⵔ',
    near: 'ⵢⴰⵏ ⵉⵇⵔⴱⵏ ⵖⵓⵔⵉ',
    pickCity: 'ⵙⵜⵉ ⵜⴰⵎⴷⵉⵏⵜ ⵏⵏⵎ',
    call: 'ⵙⵙⵉⵡⵍ',
    km: (n) => `${n} ⴽⵎ`,
  },
}

const MIN_RESULTS = 3
const MAX_RESULTS = 5
const REGION_ORDER = Object.keys(regions)

// North to south, region by region, so neighbouring cities sit next to each other.
const CITY_IDS = Object.keys(cities).sort(
  (a, b) => REGION_ORDER.indexOf(cities[a].region) - REGION_ORDER.indexOf(cities[b].region) || cities[b].lat - cities[a].lat,
)

// Places with a city and a phone: national lines have no city and 8350 is already on top.
const PLACES = organizations.filter((o) => o.city && o.phone)

const nearest = (point, list = PLACES) =>
  list
    .map((o) => ({ ...o, km: Math.round(distanceKm(point, cities[o.city])) }))
    .sort((a, b) => a.km - b.km)

const orgName = (o, lang) => (lang === 'fr' ? o.name.fr : o.name.ar) ?? o.name.fr

function Directions({ org, s }) {
  const [open, setOpen] = useState(false)
  const url = directionsUrl(org)
  if (!url) return null
  if (!open)
    return (
      <button type="button" className="s-help-way" onClick={() => setOpen(true)} aria-expanded="false">
        <Icon name="pin" />
        {s.directions}
      </button>
    )
  return (
    <div className="s-help-way-box" role="note">
      <p>{s.directionsWarn}</p>
      <div className="s-help-way-row">
        <a className="s-help-way" href={url}>
          <Icon name="check" />
          {s.directionsOpen}
        </a>
        <button type="button" className="s-help-way" onClick={() => setOpen(false)}>
          <Icon name="cross" />
          {s.directionsCancel}
        </button>
      </div>
    </div>
  )
}

function Place({ org, s, lang, cityName, showKm }) {
  const name = orgName(org, lang)
  const city = cityName(org.city)
  return (
    <li className="s-help-card">
      <div className="s-help-card-head">
        <span className="s-help-card-badge">
          <Icon name="heart" />
        </span>
        <div className="s-help-card-text">
          <h2 className="s-help-card-name">{name}</h2>
          <p className="s-help-card-city">
            <Icon name="pin" />
            <span>{city}</span>
            {showKm && (
              <span className="s-help-km" dir="ltr">
                {s.km(org.km)}
              </span>
            )}
          </p>
        </div>
        <SpeakButton text={[name, city, s.tapGreen]} label={s.listen} />
      </div>
      <a className="s-call s-tone-green s-help-call" href={`tel:${org.phone}`}>
        <span className="s-call-icon">
          <Icon name="phone" />
        </span>
        <span className="s-call-text">
          <span className="s-call-number" dir="ltr">
            {formatPhone(org.phone)}
          </span>
          <span className="s-call-label">{s.call}</span>
        </span>
      </a>
      <Directions org={org} s={s} />
    </li>
  )
}

export default function Help() {
  const { lang, say } = useSimple()
  const s = pickStrings(S, lang)
  const names = lang === 'fr' ? fr.help.cities : ar.help.cities
  const cityName = (id) => names[id] ?? fr.help.cities[id] ?? id

  // Position and choice live in this component only; nothing is saved.
  const [status, setStatus] = useState('idle')
  const [origin, setOrigin] = useState(null)
  const [city, setCity] = useState('')
  const alive = useRef(true)
  const resultsRef = useRef(null)
  const pickerRef = useRef(null)

  useAutoSay([s.title, s.intro])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const result = useMemo(() => {
    if (status === 'near' && origin) return { list: nearest(origin).slice(0, MAX_RESULTS), intro: s.found, showKm: true }
    if (status === 'city' && city) {
      const here = PLACES.filter((o) => o.city === city).map((o) => ({ ...o, km: 0 }))
      if (here.length >= MIN_RESULTS) return { list: here, intro: s.inCity(cityName(city)), showKm: false }
      const others = nearest(cities[city], PLACES.filter((o) => o.city !== city))
      const list = [...here, ...others].slice(0, Math.max(here.length, MIN_RESULTS))
      return { list, intro: here.length ? s.inCity(cityName(city)) : s.nearCity(cityName(city)), showKm: true }
    }
    return null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, origin, city, lang])

  useEffect(() => {
    if (result) resultsRef.current?.scrollIntoView({ block: 'start' })
  }, [result])

  const findNear = () => {
    setStatus('locating')
    setCity('')
    say(s.searching)
    locate((point) => {
      if (!alive.current) return
      if (!point) {
        setOrigin(null)
        setStatus('failed')
        say(s.failed)
        pickerRef.current?.scrollIntoView({ block: 'start' })
        return
      }
      setOrigin(point)
      setStatus('near')
      say([s.found, s.tapGreen])
    })
  }

  const chooseCity = (id) => {
    setOrigin(null)
    setCity(id)
    setStatus('city')
    const here = PLACES.some((o) => o.city === id)
    say([cityName(id), here ? s.inCity(cityName(id)) : s.nearCity(cityName(id))])
  }

  const locating = status === 'locating'

  return (
    <div className="s-help">
      <ScreenTitle icon="pin" tone="teal" title={s.title} speakText={[s.title, s.intro]} speakLabel={s.listen} />

      <CallButton number="8350" label={s.national} tone="green" />

      <div className="s-help-near-wrap">
        <button type="button" className="s-help-near s-tone-teal" onClick={findNear} disabled={locating} aria-busy={locating}>
          <span className={`s-help-near-badge${locating ? ' s-help-spin' : ''}`}>
            <Icon name="pin" />
          </span>
          <span className="s-help-near-label">{locating ? s.locating : s.near}</span>
        </button>
        <SpeakButton text={s.nearSpeak} label={s.listen} className="s-help-near-speak" />
      </div>

      <p className="s-help-status" aria-live="polite">
        {status === 'failed' && (
          <>
            <Icon name="alert" />
            {s.failed}
          </>
        )}
      </p>

      {result && (
        <section className="s-help-results" ref={resultsRef} aria-live="polite">
          <p className="s-help-results-intro">
            <Icon name="check" />
            <span>{result.intro}</span>
          </p>
          <ul className="s-help-list">
            {result.list.map((o) => (
              <Place key={o.id} org={o} s={s} lang={lang} cityName={cityName} showKm={result.showKm && o.km > 0} />
            ))}
          </ul>
        </section>
      )}

      <section className="s-help-cities" ref={pickerRef}>
        <h2 className="s-help-cities-title">
          <Icon name="pin" />
          {s.pickCity}
        </h2>
        <div className="s-help-city-grid">
          {CITY_IDS.map((id) => (
            <button key={id} type="button" className="s-help-city" aria-pressed={status === 'city' && city === id} onClick={() => chooseCity(id)}>
              <Icon name="pin" />
              <span>{cityName(id)}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
