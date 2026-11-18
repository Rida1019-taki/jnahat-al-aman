// Contacts cross-checked against the NOMORE Global Directory (nomoredirectory.org/morocco)
// and the organisations' own sites, November 2026. E-Blagh: DGSN platform launched in 2024.
// Re-check before each release.

// Each number points to the source that supports what the app says about it
// (see data/credits.js). Hours are only displayed when a source states them.
export const hotlines = [
  { id: 'police', number: '19', source: 'sante-ges' },
  { id: 'gendarmerie', number: '177', source: 'sante-ges' },
  { id: 'mobile', number: '112', source: 'sante-ges' },
  { id: 'civile', number: '15', source: 'sante-ges' },
  { id: 'samu', number: '141', source: 'press-141' },
  { id: 'kolna', number: '8350', primary: true, source: 'press-8350' },
  { id: 'enfance', number: '2511', source: 'press-2511' },
]

// Regions group nearby cities on the map; each marker sits on the region's main city.
export const regions = {
  'tanger-tetouan': { lat: 35.7595, lng: -5.834 },
  'rabat-kenitra': { lat: 34.0209, lng: -6.8416 },
  'fes-meknes': { lat: 34.0181, lng: -5.0078 },
  'casablanca-settat': { lat: 33.5731, lng: -7.5898 },
  'beni-mellal': { lat: 32.3373, lng: -6.3498 },
  'marrakech-safi': { lat: 31.6295, lng: -7.9811 },
  'draa-tafilalet': { lat: 31.9314, lng: -4.4244 },
  'souss-massa': { lat: 30.4278, lng: -9.5981 },
}

export const cities = {
  rabat: { lat: 34.0209, lng: -6.8416, region: 'rabat-kenitra' },
  kenitra: { lat: 34.261, lng: -6.5802, region: 'rabat-kenitra' },
  casablanca: { lat: 33.5731, lng: -7.5898, region: 'casablanca-settat' },
  marrakech: { lat: 31.6295, lng: -7.9811, region: 'marrakech-safi' },
  safi: { lat: 32.2994, lng: -9.2372, region: 'marrakech-safi' },
  essaouira: { lat: 31.5085, lng: -9.7595, region: 'marrakech-safi' },
  fes: { lat: 34.0181, lng: -5.0078, region: 'fes-meknes' },
  meknes: { lat: 33.8935, lng: -5.5473, region: 'fes-meknes' },
  tanger: { lat: 35.7595, lng: -5.834, region: 'tanger-tetouan' },
  tetouan: { lat: 35.5785, lng: -5.3684, region: 'tanger-tetouan' },
  larache: { lat: 35.1932, lng: -6.1557, region: 'tanger-tetouan' },
  benimellal: { lat: 32.3373, lng: -6.3498, region: 'beni-mellal' },
  errachidia: { lat: 31.9314, lng: -4.4244, region: 'draa-tafilalet' },
  agadir: { lat: 30.4278, lng: -9.5981, region: 'souss-massa' },
}

/** Service types used to filter the directory. */
export const SERVICES = ['listening', 'association', 'hospital', 'psychological', 'legal', 'social']

// Verification status of each entry (shown next to it):
//   verified  = read on the organisation's own site or an official source;
//   directory = listed in a recent directory (EFI 2025, NOMORE), consistent across sources, not confirmed by phone;
//   review    = sources disagree (e.g. two phone numbers): call to confirm before relying on it.
// Never add an entry, number, address or hours that have not been read on a source.
const UAF = { fr: 'Centre Annajda — Union de l’Action Féminine (UAF)', ar: 'مركز النجدة — اتحاد العمل النسائي', en: 'Annajda centre — Union de l’Action Féminine (UAF)' }
const CHECKED = '2026-11'

export const organizations = [
  {
    id: 'unfm',
    kind: 'national',
    services: ['listening'],
    city: null,
    phone: '8350',
    url: 'https://www.unfm.ma/',
    source: 'nomore',
    status: 'directory',
    checked: CHECKED,
    name: { fr: 'Kolna Maak — Union nationale des femmes du Maroc', ar: 'كلنا معك — الاتحاد الوطني لنساء المغرب', en: 'Kolna Maak — National Union of Moroccan Women' },
  },
  {
    id: 'eblagh',
    kind: 'online',
    services: ['legal'],
    city: null,
    phone: null,
    url: 'https://www.e-blagh.ma',
    source: 'eblagh',
    status: 'verified',
    checked: CHECKED,
    name: {
      fr: 'E-Blagh — signaler un harcèlement, un chantage ou un contenu en ligne (DGSN)',
      ar: 'إبلاغ — التبليغ عن التحرش أو الابتزاز أو المحتوى الإلكتروني (الأمن الوطني)',
      en: 'E-Blagh — report harassment, blackmail or harmful content online (DGSN police)',
    },
  },
  {
    id: 'hospital-units',
    kind: 'hospital',
    services: ['hospital'],
    city: null,
    phone: null,
    source: 'sante-units',
    status: 'verified',
    checked: CHECKED,
    name: {
      fr: 'Unités de prise en charge des femmes et enfants victimes de violence, dans les hôpitaux publics (103 unités en 2022) : demande aux urgences',
      ar: 'وحدات التكفل بالنساء والأطفال ضحايا العنف في المستشفيات العمومية (103 وحدات سنة 2022): اسألي في المستعجلات',
      en: 'Units for women and children victims of violence in public hospitals (103 units in 2022): ask at the emergency department',
    },
  },
  {
    id: 'ministry',
    kind: 'institution',
    services: ['social'],
    city: 'rabat',
    phone: '+212537276566',
    url: 'https://social.gov.ma/',
    source: 'nomore',
    status: 'review',
    checked: CHECKED,
    name: {
      fr: 'Cellule centrale de prise en charge des femmes victimes de violence — Ministère de la Solidarité',
      ar: 'الخلية المركزية للتكفل بالنساء ضحايا العنف — وزارة التضامن',
      en: 'Central unit for women victims of violence — Ministry of Solidarity',
    },
  },
  {
    id: 'injad',
    kind: 'association',
    services: ['association'],
    city: 'rabat',
    phone: '+212537293595',
    address: 'El Akouass, Bloc DW, avenue El Massira, C.Y.M 26, 10150 Rabat',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: { fr: 'Réseau LDDF-Injad contre la violence basée sur le genre', ar: 'شبكة إنجاد لمناهضة العنف القائم على النوع', en: 'LDDF-Injad network against gender-based violence' },
  },
  {
    id: 'adfm',
    kind: 'association',
    services: ['association'],
    city: 'rabat',
    phone: '+212537706081',
    address: '2 rue Ibn Moqla, quartier Les Orangers, Rabat',
    source: 'nomore',
    status: 'review',
    checked: CHECKED,
    name: { fr: 'ADFM — Association démocratique des femmes du Maroc', ar: 'الجمعية الديمقراطية لنساء المغرب', en: 'ADFM — Democratic Association of Moroccan Women' },
  },
  {
    id: 'mra',
    kind: 'association',
    services: ['association'],
    city: 'rabat',
    phone: null,
    url: 'https://mrawomen.ma/',
    source: 'nomore',
    status: 'directory',
    checked: CHECKED,
    name: { fr: 'Mobilising for Rights Associates (MRA)', ar: 'جمعية التعبئة من أجل الحقوق', en: 'Mobilising for Rights Associates (MRA)' },
  },
  {
    id: 'rabat-center',
    kind: 'ecoute',
    services: ['listening'],
    city: 'rabat',
    phone: '0537700964',
    address: '425 boulevard Hassan II, 4e étage, Rabat',
    source: 'efi2025',
    status: 'review',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'sos-annajda-rabat',
    kind: 'shelter',
    services: ['social'],
    city: 'rabat',
    phone: '0668816325',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: { fr: 'Centre d’accueil et d’hébergement S.O.S Annajda (UAF)', ar: 'مركز الاستقبال والإيواء S.O.S النجدة (اتحاد العمل النسائي)', en: 'S.O.S Annajda shelter (UAF)' },
  },
  {
    id: 'kenitra-center',
    kind: 'ecoute',
    services: ['listening'],
    city: 'kenitra',
    phone: '0537361850',
    address: '6 résidence Lamia, 1er étage, angle rue Al Moutanabbi et rue Salah Eddine, Kénitra',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'casa-center',
    kind: 'ecoute',
    services: ['listening', 'legal', 'psychological'],
    city: 'casablanca',
    phone: '0522816134',
    address: '174 rue Al Zohour, résidence Rizk, 2e étage, appt 208, Mers Sultan, Casablanca',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'solidarite-feminine',
    kind: 'shelter',
    services: ['social'],
    city: 'casablanca',
    phone: '0522254646',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: { fr: 'Association Solidarité Féminine', ar: 'جمعية التضامن النسوي', en: 'Solidarité Féminine association' },
  },
  {
    id: 'marrakech-center',
    kind: 'ecoute',
    services: ['listening'],
    city: 'marrakech',
    phone: '0524340018',
    address: 'Lotissement C n°94, résidence Yassine, appt 13, El Massira 1, Marrakech',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'alcs-marrakech',
    kind: 'association',
    services: ['psychological', 'legal', 'social'],
    city: 'marrakech',
    phone: '0524439843',
    address: 'Dar El Borj, avenue Khalid Ben Oualid, Hay Essadia, Guéliz, Marrakech',
    source: 'alcs-vbg',
    status: 'verified',
    checked: CHECKED,
    name: { fr: 'ALCS Marrakech — accompagnement des femmes victimes de violence', ar: 'الجمعية المغربية لمحاربة السيدا (مراكش) — مرافقة النساء ضحايا العنف', en: 'ALCS Marrakech — support for women victims of violence' },
  },
  {
    id: 'safi-center',
    kind: 'ecoute',
    services: ['listening'],
    city: 'safi',
    phone: '0527461111',
    address: 'Rue Al Orouba, résidence Olive n°19, appt 4, Safi',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'essaouira-center',
    kind: 'ecoute',
    services: ['listening', 'legal', 'psychological'],
    city: 'essaouira',
    phone: '0524476533',
    url: 'https://www.elkhir.ma/centre-ecoute/',
    hours: { fr: 'Du lundi au vendredi, de 9 h 30 à 18 h', ar: 'من الاثنين إلى الجمعة، من 9:30 إلى 18:00', en: 'Monday to Friday, 9:30 am to 6 pm' },
    source: 'elkhir',
    status: 'verified',
    checked: CHECKED,
    name: { fr: 'Centre d’écoute — Association Elkhir', ar: 'مركز الاستماع — جمعية الخير', en: 'Listening centre — Elkhir Association' },
  },
  {
    id: 'fes-center',
    kind: 'ecoute',
    services: ['listening'],
    city: 'fes',
    phone: '0535640692',
    address: 'Rue Al Yarmouk, bâtiment 7 n°4, Lido, Fès',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'meknes-center',
    kind: 'ecoute',
    services: ['listening'],
    city: 'meknes',
    phone: '0535468150',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'tanger-center',
    kind: 'ecoute',
    services: ['listening'],
    city: 'tanger',
    phone: '0539957775',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'alcs-tanger',
    kind: 'association',
    services: ['psychological', 'legal', 'social'],
    city: 'tanger',
    phone: '0539933333',
    address: 'Rue Sidi Bouabid, Hasnouna, Tanger',
    source: 'alcs-vbg',
    status: 'verified',
    checked: CHECKED,
    name: { fr: 'ALCS Tanger — accompagnement des femmes victimes de violence', ar: 'الجمعية المغربية لمحاربة السيدا (طنجة) — مرافقة النساء ضحايا العنف', en: 'ALCS Tangier — support for women victims of violence' },
  },
  {
    id: 'tetouan-center',
    kind: 'ecoute',
    services: ['listening'],
    city: 'tetouan',
    phone: '0539688787',
    address: '22 rue Moulay El Mahdi, appt 2, Martil',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'larache-center',
    kind: 'ecoute',
    services: ['listening'],
    city: 'larache',
    phone: '0539520069',
    address: 'Lotissement CDG n°117, Larache',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'insat',
    kind: 'ecoute',
    services: ['listening', 'social'],
    city: 'benimellal',
    phone: '0523421341',
    address: 'Quartier administratif, résidence Islam, 1er étage, Béni Mellal',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: { fr: 'Association Insat — centre d’écoute', ar: 'جمعية إنصات — مركز الاستماع', en: 'Insat association — listening centre' },
  },
  {
    id: 'injad-benimellal',
    kind: 'association',
    services: ['association'],
    city: 'benimellal',
    phone: '0661209899',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: { fr: 'Réseau Injad — Béni Mellal', ar: 'شبكة إنجاد — بني ملال', en: 'Injad network — Beni Mellal' },
  },
  {
    id: 'errachidia-center',
    kind: 'ecoute',
    services: ['listening'],
    city: 'errachidia',
    phone: '0535791370',
    address: 'Rue Youssef Ibn Tachfine n°50, Errachidia',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'atmdas',
    kind: 'association',
    services: ['association'],
    city: 'errachidia',
    phone: '+212535570447',
    source: 'nomore',
    status: 'directory',
    checked: CHECKED,
    name: {
      fr: 'ATMDAS — Association Troisième Millénaire pour le développement de l’action associative au Sud-Est',
      ar: 'جمعية الألفية الثالثة لتنمية الفعل الجمعوي بالجنوب الشرقي',
      en: 'ATMDAS — Third Millennium Association for the development of civil society in the South-East',
    },
  },
  {
    id: 'agadir-center',
    kind: 'ecoute',
    services: ['listening'],
    city: 'agadir',
    phone: '0528232540',
    source: 'efi2025',
    status: 'directory',
    checked: CHECKED,
    name: UAF,
  },
  {
    id: 'alcs-agadir',
    kind: 'association',
    services: ['psychological', 'legal', 'social'],
    city: 'agadir',
    phone: '0528820995',
    address: 'Immeuble Jamal, rue de l’Hôtel de Ville, 5e étage, Agadir',
    source: 'alcs-vbg',
    status: 'verified',
    checked: CHECKED,
    name: { fr: 'ALCS Agadir — accompagnement des femmes victimes de violence', ar: 'الجمعية المغربية لمحاربة السيدا (أكادير) — مرافقة النساء ضحايا العنف', en: 'ALCS Agadir — support for women victims of violence' },
  },
]

/** Lower-case, accent-free text, so "fes", "Fès" and "FES" match. */
export const fold = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/**
 * Directory filter, shared by the page and its tests. National and online lines have no
 * city: they work everywhere, so a region or city filter keeps them.
 */
export function filterOrganizations(list, { region = '', city = '', service = '', query = '', label = (o) => o.name.fr } = {}) {
  const q = fold(query).trim()
  return list.filter((o) => {
    if (service && !o.services.includes(service)) return false
    if (o.city && region && cities[o.city].region !== region) return false
    if (o.city && city && o.city !== city) return false
    return !q || fold(label(o)).includes(q)
  })
}

/** Opens the phone's own maps app on the address, never a web map. */
export const directionsUrl = (o) => (o.address ? `geo:0,0?q=${encodeURIComponent(o.address)}` : null)

/** "0537700964" → "05 37 70 09 64", "+212537293595" → "+212 5 37 29 35 95". */
export function formatPhone(phone) {
  if (phone.length <= 4) return phone
  if (phone.startsWith('+212')) return `+212 ${phone.slice(4, 5)} ${phone.slice(5).match(/.{1,2}/g).join(' ')}`
  return phone.match(/.{1,2}/g).join(' ')
}

export function distanceKm(a, b) {
  const rad = (deg) => (deg * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}
