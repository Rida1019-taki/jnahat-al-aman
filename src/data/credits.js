// Photos are self-hosted in public/images (the CSP blocks third-party images).
// All come from Wikimedia Commons under free licences; credits are shown on #/sources.

const CC0 = { license: 'CC0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' }
const BY_SA = { license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' }
const BY = { license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' }
const BY_2 = { license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/' }

export const photos = {
  // "From pain to hope" sequence on the home page.
  rain: {
    file: 'rain',
    width: 1280,
    height: 853,
    author: 'Samuel Phillips',
    source: 'https://commons.wikimedia.org/wiki/File:Dripping_rain_water_on_window_glass.jpg',
    ...BY_SA,
  },
  corridor: {
    file: 'corridor',
    width: 1280,
    height: 851,
    author: 'PattayaPatrol',
    source: 'https://commons.wikimedia.org/wiki/File:DZ6_0536_A_dim_quiet_corridor_leading_toward_a_bright_sunlit_courtyard_framed_by_red_pillars_and_greenery.jpg',
    ...BY_SA,
  },
  birds: {
    file: 'birds',
    width: 1280,
    height: 853,
    author: 'Erik Albers',
    source: 'https://commons.wikimedia.org/wiki/File:Sunset_and_seagulls_in_the_port_of_Essaouira.JPG',
    ...BY,
  },
  sunrise: {
    file: 'sunrise',
    width: 1280,
    height: 1027,
    author: 'محمد بوعلام عصامي',
    source: 'https://commons.wikimedia.org/wiki/File:The_sunset_Boualam.jpg',
    ...BY_SA,
  },
  riadWindow: {
    file: 'riad-window',
    width: 1024,
    height: 1536,
    author: 'Mike Prince',
    source: 'https://commons.wikimedia.org/wiki/File:Dar_Roumana_(4783074887).jpg',
    ...BY_2,
  },
  bluedoor: {
    file: 'hero-chaouen',
    width: 1280,
    height: 1961,
    author: 'Oumaima Ben Chebtit',
    source: 'https://commons.wikimedia.org/wiki/File:Chefchaouen_The_Blue_Pearl_%D8%B4%D9%81%D8%B4%D8%A7%D9%88%D9%86_%D8%A7%D9%84%D8%AC%D9%88%D9%87%D8%B1%D8%A9_%D8%A7%D9%84%D8%B2%D8%B1%D9%82%D8%A7%D8%A1,_Chefchaouen,_Morocco_(Unsplash).jpg',
    ...CC0,
  },
  door: {
    file: 'door',
    width: 1280,
    height: 1920,
    author: 'Imane aragon',
    source: 'https://commons.wikimedia.org/wiki/File:Moroccan_Door.jpg',
    ...BY_SA,
  },
  atlas: {
    file: 'atlas-sunrise',
    width: 1280,
    height: 853,
    author: 'Houssain tork',
    source: 'https://commons.wikimedia.org/wiki/File:Sunrise_from_the_Middle_Atlas_Mountains.jpg',
    ...BY_SA,
  },
  lanterns: {
    file: 'lanterns',
    width: 1280,
    height: 1793,
    author: 'Petar Milošević',
    source: 'https://commons.wikimedia.org/wiki/File:Oriental_hanging_lanterns._Souk_Haddadine,_Marrakech_Medina,_Morocco.jpg',
    ...BY_SA,
  },
  zellige: {
    file: 'zellige',
    width: 1280,
    height: 2276,
    author: 'Orlysi',
    source: 'https://commons.wikimedia.org/wiki/File:Moroccan_zellige_in_Fes.jpg',
    ...BY_SA,
  },
  kite: {
    file: 'kite',
    width: 1280,
    height: 960,
    author: 'Goldfinchshuffle',
    source: 'https://commons.wikimedia.org/wiki/File:Sunset_with_kite,_Essaouira,_Morocco.jpg',
    ...BY_SA,
  },
  tea: {
    file: 'tea',
    width: 1280,
    height: 853,
    author: 'Adam Harangozó',
    source: 'https://commons.wikimedia.org/wiki/File:Mint_tea,_Marrakesh.jpg',
    ...BY_SA,
  },
  // Cropped to the tray (top third removed).
  teaTray: {
    file: 'tea-tray',
    width: 1024,
    height: 981,
    author: 'Munfarid1',
    source: 'https://commons.wikimedia.org/wiki/File:Moroccan_mint_tea_on_a_traditional_tray.jpg',
    ...BY_SA,
  },
  lighthouse: {
    file: 'lighthouse',
    width: 1024,
    height: 1535,
    author: 'Belbachirkamal',
    source: 'https://commons.wikimedia.org/wiki/File:SIDI_BOU_AFI_LIGHTHOUSE_-_EL_JADIDA_-_MOROCCO.jpg',
    ...BY_SA,
  },
  storm: {
    file: 'storm',
    width: 1024,
    height: 768,
    author: 'Kenothia',
    source: 'https://commons.wikimedia.org/wiki/File:Storm_clouds_approaching.jpg',
    ...BY_SA,
  },
  stairs: {
    file: 'stairs',
    width: 1024,
    height: 685,
    author: 'محمد بوعلام عصامي',
    source: 'https://commons.wikimedia.org/wiki/File:%D8%AF%D8%B1%D8%AC_%D9%88%D8%B2%D9%82%D8%A7%D9%82.jpg',
    ...BY_SA,
  },
}

// Every sensitive legal, medical or statistical statement in the app points here.
// status: "verified"  = opened and checked on an official or primary source;
//         "secondary" = reputable secondary source (press, NGO, law firm), awaiting official confirmation;
//         "review"    = could not be checked automatically; to be re-verified by hand.
// Never add a source, URL or date that has not been opened and checked.
export const VERIFIED_ON = '2026-11-15'

const o = (fr, ar, en) => ({ fr, ar, en })

export const ORGS = {
  hcp: o('Haut-Commissariat au Plan (HCP)', 'المندوبية السامية للتخطيط', 'High Commission for Planning (HCP)'),
  unwomen: o('ONU Femmes Maroc', 'هيئة الأمم المتحدة للمرأة — المغرب', 'UN Women Morocco'),
  sante: o('Ministère de la Santé et de la Protection sociale', 'وزارة الصحة والحماية الاجتماعية', 'Ministry of Health and Social Protection'),
  solidarite: o('Ministère de la Solidarité, de l’Insertion sociale et de la Famille', 'وزارة التضامن والإدماج الاجتماعي والأسرة', 'Ministry of Solidarity, Social Inclusion and Family'),
  mra: o('Mobilising for Rights Associates (MRA)', 'جمعية التعبئة من أجل الحقوق', 'Mobilising for Rights Associates (MRA)'),
  lahfaia: o('Cabinet Lahfaia (avocats)', 'مكتب لحفاية للمحاماة', 'Lahfaia law firm'),
  who: o('Organisation mondiale de la Santé (OMS)', 'منظمة الصحة العالمية', 'World Health Organization (WHO)'),
  unicef: o('UNICEF Maroc', 'اليونيسف — المغرب', 'UNICEF Morocco'),
  cndp: o('CNDP — Commission nationale de contrôle de la protection des données à caractère personnel', 'اللجنة الوطنية لمراقبة حماية المعطيات ذات الطابع الشخصي', 'CNDP — National Commission for the Protection of Personal Data'),
  dgsn: o('DGSN — Direction générale de la Sûreté nationale', 'المديرية العامة للأمن الوطني', 'DGSN — National Security (police)'),
  unfm: o('Union nationale des femmes du Maroc (UNFM)', 'الاتحاد الوطني لنساء المغرب', 'National Union of Moroccan Women (UNFM)'),
  onde: o('Observatoire national des droits de l’enfant (ONDE)', 'المرصد الوطني لحقوق الطفل', 'National Observatory for Children’s Rights (ONDE)'),
  press: o('Presse', 'الصحافة', 'Press'),
  research: o('Recherche scientifique', 'بحث علمي', 'Scientific research'),
  ngo: o('Organisation de la société civile', 'منظمة من المجتمع المدني', 'Civil society organisation'),
  hrw: o('Human Rights Watch', 'هيومن رايتس ووتش', 'Human Rights Watch'),
}

export const sources = [
  { id: 'hcp2019', org: 'hcp', lang: 'fr', status: 'verified', published: null, url: 'https://www.hcp.ma/file/230144/', title: 'Rapport global de l’enquête nationale sur la violence à l’encontre des femmes et des hommes 2019' },
  { id: 'unwomen2019', org: 'unwomen', lang: 'fr', status: 'verified', published: '2020-01-14', url: 'https://morocco.unwomen.org/fr/actualites-evenements/actualites/2020/01/enquete-hcp-2019', title: 'Premiers résultats de l’enquête nationale sur la violence à l’encontre des femmes (HCP 2019)' },
  { id: 'law-mra', org: 'mra', lang: 'en', status: 'secondary', published: '2018-04', url: 'https://mrawomen.ma/wp-content/uploads/doc/VAW-Law-103-13-Morocco-Final-English-Translation-April-2018.pdf', title: 'Law 103-13 on combating violence against women — English translation of the text published in the Bulletin officiel' },
  { id: 'law-lahfaia', org: 'lahfaia', lang: 'fr', status: 'secondary', published: null, url: 'https://cabinetlahfaia.com/fr/textes-de-loi/loi-103-13-violences-faites-aux-femmes', title: 'Loi n° 103-13 relative à la lutte contre les violences faites aux femmes (dahir n° 1-18-19, B.O. n° 6655)' },
  { id: 'law-social', org: 'solidarite', lang: 'fr', status: 'review', published: null, url: 'https://social.gov.ma/loi-n-103-13-relative-a-la-lutte-contre-la-violence-a-legard-des-femmes/', title: 'Loi n° 103.13 relative à la lutte contre la violence à l’égard des femmes' },
  { id: 'hrw2018', org: 'hrw', lang: 'en', status: 'review', published: '2018-02-26', url: 'https://www.hrw.org/news/2018/02/26/morocco-new-violence-against-women-law', title: 'Morocco: New Violence Against Women Law' },
  { id: 'sante-units', org: 'sante', lang: 'fr', status: 'verified', published: '2022-09-09', url: 'https://www.sante.gov.ma/Pages/Communiques.aspx?IDCom=439', title: 'Communiqué : unités intégrées de prise en charge des femmes et enfants victimes de violence' },
  { id: 'sante-ges', org: 'sante', lang: 'fr', status: 'verified', published: null, url: 'https://www.sante.gov.ma/Publications/Guides-Manuels/Documents/GES-%20site%20MS.pdf', title: 'Guide des gestes élémentaires de secourisme (numéros 15, 19, 177, 112)' },
  { id: 'who-ec', org: 'who', lang: 'en', status: 'verified', published: '2021-11-09', url: 'https://www.who.int/news-room/fact-sheets/detail/emergency-contraception', title: 'Emergency contraception — fact sheet' },
  { id: 'who-2013', org: 'who', lang: 'en', status: 'verified', published: '2013-06-16', url: 'https://www.who.int/publications/i/item/9789241548595', title: 'Responding to intimate partner violence and sexual violence against women: WHO clinical and policy guidelines' },
  { id: 'who-2014', org: 'who', lang: 'en', status: 'verified', published: '2014', url: 'https://www.who.int/publications/i/item/WHO-RHR-14.26', title: 'Health care for women subjected to intimate partner violence or sexual violence: a clinical handbook' },
  { id: 'campbell2003', org: 'research', lang: 'en', status: 'verified', published: '2003-07', url: 'https://pubmed.ncbi.nlm.nih.gov/12835191/', title: 'Campbell et al. Risk factors for femicide in abusive relationships: results from a multisite case control study. American Journal of Public Health' },
  { id: 'glass2008', org: 'research', lang: 'en', status: 'verified', published: '2008-10', url: 'https://pubmed.ncbi.nlm.nih.gov/17961956/', title: 'Glass et al. Non-fatal strangulation is an important risk factor for homicide of women. Journal of Emergency Medicine' },
  { id: 'unicef-protection', org: 'unicef', lang: 'fr', status: 'verified', published: null, url: 'https://www.unicef.org/morocco/protection-de-lenfance', title: 'Protection de l’enfance' },
  { id: 'unicef-dtipe', org: 'unicef', lang: 'fr', status: 'verified', published: '2021-11', url: 'https://www.unicef.org/morocco/rapports/dispositif-territorial-int%C3%A9gr%C3%A9-de-la-protection-de-lenfance', title: 'Dispositif territorial intégré de la protection de l’enfance' },
  { id: 'cndp', org: 'cndp', lang: 'fr', status: 'verified', published: null, url: 'https://www.cndp.ma/personnes-concernees/', title: 'Personnes concernées : vos droits (loi 09-08)' },
  { id: 'eblagh', org: 'dgsn', lang: 'fr', status: 'verified', published: null, url: 'https://www.e-blagh.ma', title: 'E-Blagh — plateforme de signalement en ligne' },
  { id: 'onde', org: 'onde', lang: 'fr', status: 'verified', published: null, url: 'https://www.onde.ma/', title: 'Observatoire national des droits de l’enfant' },
  { id: 'unfm', org: 'unfm', lang: 'fr', status: 'verified', published: null, url: 'https://www.unfm.ma/', title: 'Union nationale des femmes du Maroc' },
  { id: 'press-8350', org: 'press', lang: 'fr', status: 'secondary', published: '2020', url: 'https://lematin.ma/journal/2020/plateforme-decoute-kolonamaak-mise-branle/330763.html', title: 'Le Matin — La plateforme d’écoute « Kolonamaak » mise en branle' },
  { id: 'press-2511', org: 'press', lang: 'fr', status: 'secondary', published: '2025-12-10', url: 'https://familleactuelle.ma/2511-parler-cest-proteger/', title: 'Famille Actuelle — 2511 : parler, c’est protéger' },
  { id: 'press-141', org: 'press', lang: 'fr', status: 'secondary', published: null, url: 'https://infopratique.ma/vie-quotidienne/numeros-utiles/numeros-sante-maroc/', title: 'Infopratique — Numéros santé au Maroc (cite l’avis du CESE 2023 sur le SAMU)' },
  { id: 'signal', org: 'ngo', lang: 'en', status: 'verified', published: null, url: 'https://canadianwomen.org/signal-for-help/', title: 'Canadian Women’s Foundation — Signal for Help' },
  { id: 'stalkerware', org: 'ngo', lang: 'en', status: 'verified', published: null, url: 'https://stopstalkerware.org/', title: 'Coalition Against Stalkerware — information for survivors' },
  { id: 'myplan', org: 'research', lang: 'en', status: 'verified', published: null, url: 'https://myplanapp.org/researchpublications', title: 'myPlan (Johns Hopkins University) — research and publications' },
  { id: 'nomore', org: 'ngo', lang: 'en', status: 'verified', published: null, url: 'https://nomoredirectory.org/morocco/', title: 'NOMORE Global Directory — Morocco' },
  { id: 'efi2025', org: 'ngo', lang: 'fr', status: 'secondary', published: '2025-07', url: 'https://www.efi-rcso.org/sites/default/files/2025-07/maroc-le-repertoire-des-services-disponibles-pour-les-victimes-de-violence.pdf', title: 'Euromed Feminist Initiative — Maroc : le répertoire des services disponibles pour les victimes de violence' },
  { id: 'alcs-vbg', org: 'ngo', lang: 'fr', status: 'verified', published: null, url: 'https://alcs.ma/nos-services-en-cas-de-violences-bases-sur-le-genre/', title: 'ALCS — Nos services en cas de violences basées sur le genre' },
  { id: 'elkhir', org: 'ngo', lang: 'fr', status: 'verified', published: null, url: 'https://www.elkhir.ma/centre-ecoute/', title: 'Association Elkhir — Centre d’écoute (Essaouira)' },
]

export const sourceById = (id) => sources.find((s) => s.id === id) ?? null

// Each statement the app makes on a sensitive topic, and what supports it.
// The statement text lives in the locales (t.credits.claims[id]).
export const CLAIMS = [
  { id: 'prevalence', category: 'stats', sources: ['hcp2019', 'unwomen2019'] },
  { id: 'psychological', category: 'stats', sources: ['hcp2019'] },
  { id: 'cyber', category: 'stats', sources: ['hcp2019'] },
  { id: 'reported', category: 'stats', sources: ['unwomen2019'] },
  { id: 'law10313', category: 'law', sources: ['law-lahfaia', 'law-mra', 'law-social'] },
  { id: 'art447', category: 'law', sources: ['law-mra'] },
  { id: 'art503', category: 'law', sources: ['law-mra'] },
  { id: 'protection', category: 'law', sources: ['law-mra', 'hrw2018'] },
  { id: 'pep', category: 'health', sources: ['who-2013', 'who-2014'] },
  { id: 'ec', category: 'health', sources: ['who-ec', 'who-2013'] },
  { id: 'units', category: 'health', sources: ['sante-units'] },
  { id: 'strangulation', category: 'health', sources: ['glass2008'] },
  { id: 'riskFactors', category: 'research', sources: ['campbell2003', 'glass2008', 'myplan'] },
  { id: 'n19', category: 'numbers', sources: ['sante-ges'] },
  { id: 'n15', category: 'numbers', sources: ['sante-ges'] },
  { id: 'n141', category: 'numbers', sources: ['press-141'] },
  { id: 'n8350', category: 'numbers', sources: ['unfm', 'press-8350'] },
  { id: 'n2511', category: 'numbers', sources: ['onde', 'press-2511'] },
  { id: 'eblagh', category: 'numbers', sources: ['eblagh'] },
  { id: 'childProtection', category: 'child', sources: ['unicef-protection', 'unicef-dtipe'] },
  { id: 'dataRights', category: 'privacy', sources: ['cndp'] },
  { id: 'signal', category: 'research', sources: ['signal'] },
  { id: 'stalkerware', category: 'research', sources: ['stalkerware'] },
]

const RANK = { verified: 0, secondary: 1, review: 2 }

/** A statement is as solid as its best source. */
export const claimStatus = (claim) => claim.sources.map((id) => sourceById(id).status).sort((a, b) => RANK[a] - RANK[b])[0]