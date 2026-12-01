import { FULL_VIEW, MOROCCO_PATH, NORTH_VIEW, project, viewBox } from '../data/morocco-map.js'

// Where each region's name sits around its marker, so nearby markers (Rabat, Casablanca) do not overlap.
const LABEL_SIDE = {
  'tanger-tetouan': 'right',
  'rabat-kenitra': 'top',
  'fes-meknes': 'right',
  'casablanca-settat': 'left',
  'beni-mellal': 'right',
  'marrakech-safi': 'left',
  'draa-tafilalet': 'right',
  'souss-massa': 'right',
}

/**
 * Offline map of the help directory: one marker per region, placed on its main city
 * (the directory has few street addresses). Markers are real buttons over a decorative SVG.
 */
export default function HelpMap({ regions, counts, names, selected, onSelect, origin, labels }) {
  const me = origin ? project(origin, NORTH_VIEW) : null
  return (
    <figure className="help-map">
      <div className="help-map-frame" dir="ltr">
        <div className="help-map-canvas">
          <svg viewBox={viewBox(NORTH_VIEW)} aria-hidden="true" focusable="false">
            <path d={MOROCCO_PATH} className="help-map-land" />
          </svg>
          <svg className="help-map-inset" viewBox={viewBox(FULL_VIEW)} aria-hidden="true" focusable="false">
            <path d={MOROCCO_PATH} className="help-map-land" />
            <rect className="help-map-zoom" x={NORTH_VIEW.x} y={NORTH_VIEW.y} width={NORTH_VIEW.w} height={NORTH_VIEW.h} />
          </svg>
          {Object.entries(regions).map(([id, coords]) => {
            const p = project(coords, NORTH_VIEW)
            if (!p || !counts[id]) return null
            return (
              <button
                key={id}
                type="button"
                className="help-map-pin"
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                aria-pressed={selected === id}
                onClick={() => onSelect(selected === id ? '' : id)}
              >
                <span>{counts[id]}</span>
                <span className={`help-map-name help-map-name-${LABEL_SIDE[id] ?? 'right'}`}>{names[id]}</span>
                <span className="visually-hidden">{labels.pinMore(counts[id])}</span>
              </button>
            )
          })}
          {me && <span className="help-map-me" style={{ left: `${me.x}%`, top: `${me.y}%` }} role="img" aria-label={labels.you} />}
        </div>
      </div>
      <figcaption className="hint">{labels.note}</figcaption>
    </figure>
  )
}
