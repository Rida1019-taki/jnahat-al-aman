// Reading guides, not legal classifications, self-check scores or API category codes.
export const violenceTypes = {
  psychologique: {
    ar: 'العنف النفسي', fr: 'Violence psychologique', en: 'Psychological violence',
    routes: ['aide', 'ecrire', 'plan'], sources: ['who-2014', 'alcs-vbg'],
  },
  physique: {
    ar: 'العنف الجسدي', fr: 'Violence physique', en: 'Physical violence',
    routes: ['sante', 'urgences', 'plan'], sources: ['who-2014', 'sante-units'],
  },
  economique: {
    ar: 'العنف الاقتصادي', fr: 'Violence économique', en: 'Economic violence',
    routes: ['aide', 'droits', 'demarches'], sources: ['law-mra', 'efi2025'],
  },
  numerique: {
    ar: 'العنف الرقمي', fr: 'Violence numérique', en: 'Digital violence',
    routes: ['numerique', 'formations', 'aide'], sources: ['stalkerware', 'cndp'],
  },
  sexuelle: {
    ar: 'العنف الجنسي', fr: 'Violence sexuelle', en: 'Sexual violence',
    routes: ['apres', 'sante', 'aide'], sources: ['who-2013', 'who-2014'],
  },
  sociale: {
    ar: 'العنف الاجتماعي', fr: 'Violence sociale', en: 'Social violence',
    routes: ['aide', 'contacts', 'proche'], sources: ['alcs-vbg', 'efi2025'],
  },
  institutionnelle: {
    ar: 'العنف المؤسسي', fr: 'Violence institutionnelle', en: 'Institutional violence',
    routes: ['aide', 'demarches', 'droits'], sources: ['efi2025', 'sante-units'],
  },
}
