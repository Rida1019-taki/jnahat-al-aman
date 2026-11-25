/*
 * One story across the screens: from night to dawn (sky), wings that stay with her (feathers, birds),
 * a calm inner courtyard (riad) and gold that repairs (kintsugi).
 * Danger is a quiet night, help comes with the dawn, the calm place is the golden hour.
 */
const SCENES = {
  '': { time: 'sunrise', wings: { feathers: 5, birds: true, rising: true }, zellige: true },
  khatar: { time: 'night', wings: { feathers: 3, birds: false } },
  'khatar-result': { time: 'predawn', wings: { feathers: 4, birds: true, rising: true }, kintsugi: 'a' },
  qrib: { time: 'dawn', wings: { feathers: 4, birds: true }, zellige: true },
  tnffes: { time: 'predawn', wings: { feathers: 4, birds: false }, fountain: true },
  aman: { time: 'golden', wings: { feathers: 6, birds: true, rising: true }, arch: true, fountain: true, zellige: true, kintsugi: 'b' },
}
const PAGE = { time: 'dawn', wings: { feathers: 3, birds: false } }

export const sceneFor = (name) => SCENES[name] ?? PAGE

/** True when the sky is dark enough that text drawn straight on it must be light. */
export const isDark = (time) => time === 'night' || time === 'predawn'
