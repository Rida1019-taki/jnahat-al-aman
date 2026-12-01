import Illustration from './Illustration.jsx'
import Photo from './Photo.jsx'
import ReadAloud from './ReadAloud.jsx'

/** Page header. Pages can show a photo (arch frame) or one of the line illustrations. */
export default function PageHead({ eyebrow, title, lede, photo, illustration, compact = false, children }) {
  const text = (
    <>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="page-title">{title}</h1>
      {children}
      {lede && <p className="lede">{lede}</p>}
      <ReadAloud />
    </>
  )

  if (illustration)
    return (
      <header className="page-head page-head-photo page-head-ill">
        <div className="page-head-text">{text}</div>
        <Illustration name={illustration} className="page-head-art" />
      </header>
    )

  if (!photo) return <header className="page-head">{text}</header>

  return (
    <header className={`page-head page-head-photo${compact ? ' page-head-compact' : ''}`}>
      <div className="page-head-text">{text}</div>
      <Photo id={photo} className="arch" sizes="(max-width: 860px) 60vw, 22rem" priority />
    </header>
  )
}
