import ar from './ar.js'
import en from './en.js'
import fr from './fr.js'
import formal from './fusha.js'
import guideAr from './guide.ar.js'
import guideEn from './guide.en.js'
import guideFr from './guide.fr.js'
import guideFormal from './guide.fusha.js'
import hubAr from './hub.ar.js'
import hubEn from './hub.en.js'
import hubFr from './hub.fr.js'
import { withHub } from './merge.js'

// Keep public reading material out of the partner portal's shared location labels.
const withGuide = (labels, guide) => ({ ...labels, guide, nav: { ...labels.nav, violenceTypes: guide.title } })

export const dictionaries = {
  fr: withGuide(withHub(fr, hubFr), guideFr),
  en: withGuide(withHub(en, hubEn), guideEn),
  ar: withGuide(withHub(ar, hubAr), guideAr),
  fusha: withGuide(formal, guideFormal),
}
