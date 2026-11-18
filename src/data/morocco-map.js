// Outline of Morocco, drawn locally (no map tiles, no external request).
// Source: Natural Earth 1:110m admin-0 (public domain), via github.com/johan/world.geo.json.
// The MAR and ESH source polygons are merged into a single outline, without an inner border.
// Projection: equirectangular, x = (lng - LNG0) · cos(28.5°) · S, y = (LAT0 - lat) · S.
const K = Math.cos((28.5 * Math.PI) / 180)
const LNG0 = -17.3
const LAT0 = 36.1
const S = 69.3837305595933

export const MOROCCO_PATH =
  'M14.4 1047.7L27.7 1024.6L266.5 1025.0L255.0 924.8L269.9 889.2L327.0 882.9L325.0 705.4L525.2 709.0L525.3 603.9L526.5 590.5L526.5 585.8L526.0 503.6L624.4 452.4L685.3 441.9L735.2 423.2L758.6 388.5L829.9 361.0L832.5 309.6L867.7 303.6L895.3 277.9L975.1 266.2L986.3 239.3L970.2 224.5L949.2 151.3L945.5 109.1L922.6 64.6L896.1 63.9L832.9 48.6L774.9 53.4L738.2 23.9L693.3 23.6L674.1 66.2L633.4 138.0L588.2 166.7L527.0 198.4L487.8 245.3L479.6 281.8L456.4 341.5L471.7 427.8L420.8 485.8L390.2 504.3L342.1 551.7L285.4 559.4L254.8 586.0L253.7 587.0L215.0 657.8L174.4 683.1L152.4 726.0L150.9 763.0L134.8 803.4L114.3 814.6L80.3 858.7L59.4 907.7L63.3 931.2L43.3 967.3L19.9 986.2L17.0 1018.4Z'

/** Whole country, used for the small locator map. */
export const FULL_VIEW = { x: 0, y: 0, w: 1000, h: 1062 }
/** Zoom on the north, where every listed centre is, so nearby cities do not overlap. */
export const NORTH_VIEW = { x: 420, y: 0, w: 580, h: 480 }

export const viewBox = (v) => `${v.x} ${v.y} ${v.w} ${v.h}`

/** Position inside a view, in percent of its width and height; null when outside it. */
export function project({ lat, lng }, view) {
  const x = ((lng - LNG0) * K * S - view.x) / view.w
  const y = ((LAT0 - lat) * S - view.y) / view.h
  if (x < 0 || x > 1 || y < 0 || y > 1) return null
  return { x: x * 100, y: y * 100 }
}
