import { useI18n } from '../i18n.jsx'
import { href } from '../lib/router.js'

export default function NotFound() {
  const { t } = useI18n()
  return (
    <div className="page">
      <header className="page-head">
        <h1 className="page-title">{t.notFound.title}</h1>
      </header>
      <a className="button" href={href('')}>
        {t.notFound.back}
      </a>
    </div>
  )
}
