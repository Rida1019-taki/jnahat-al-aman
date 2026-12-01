// Fills the hub with fictional demo content: `npm run seed:demo`.
// Every record is flagged `demo: true` (shown with a "demo" badge). Re-running replaces
// previous demo records and leaves real data untouched. `--clear` only removes them.
import { createHash, randomBytes, randomUUID, scrypt } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'

const dataFile = path.resolve(process.env.DATA_FILE || 'server/data/stories.json')
const dir = path.dirname(dataFile)
const base = path.basename(dataFile, '.json')
const sibling = (name) => path.join(dir, base === 'stories' ? `${name}.json` : `${base}.${name}.json`)
const files = {
  stories: dataFile,
  accounts: sibling('accounts'),
  contributions: sibling('contributions'),
  reports: sibling('reports'),
  orgs: sibling('partner-orgs'),
  partnerUsers: sibling('partner-users'),
  referrals: sibling('partner-referrals'),
  partnerStats: sibling('partner-stats'),
}

const PASSWORD = process.env.DEMO_PASSWORD || 'demo-jnahat-2026'
const clear = process.argv.includes('--clear')

const ref = () => randomBytes(8).toString('base64url')
const day = (ago) => new Date(Date.now() - ago * 86400000).toISOString().slice(0, 10)
const sha256 = (s) => createHash('sha256').update(s).digest('hex')

async function hashPassword(password) {
  const salt = randomBytes(16)
  const key = await promisify(scrypt)(password, salt, 64)
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`
}

async function load(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (err) {
    if (err.code === 'ENOENT') return []
    throw err
  }
}

async function save(file, list) {
  await mkdir(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  await writeFile(tmp, JSON.stringify(list, null, 2), { mode: 0o600 })
  await rename(tmp, file)
}

// Sources already checked in src/data/credits.js; never add an unverified URL here.
const SRC = {
  law: { title: 'Loi n° 103-13 relative à la lutte contre les violences faites aux femmes', url: 'https://cabinetlahfaia.com/fr/textes-de-loi/loi-103-13-violences-faites-aux-femmes' },
  who2013: { title: 'OMS — Lignes directrices cliniques et politiques (2013)', url: 'https://www.who.int/publications/i/item/9789241548595' },
  who2014: { title: 'OMS — Manuel clinique (2014)', url: 'https://www.who.int/publications/i/item/WHO-RHR-14.26' },
  whoEc: { title: 'OMS — Contraception d’urgence', url: 'https://www.who.int/news-room/fact-sheets/detail/emergency-contraception' },
  units: { title: 'Ministère de la Santé — Unités intégrées de prise en charge', url: 'https://www.sante.gov.ma/Pages/Communiques.aspx?IDCom=439' },
  eblagh: { title: 'E-Blagh — signalement en ligne (DGSN)', url: 'https://www.e-blagh.ma' },
  stalkerware: { title: 'Coalition Against Stalkerware', url: 'https://stopstalkerware.org/' },
  cndp: { title: 'CNDP — Vos droits (loi 09-08)', url: 'https://www.cndp.ma/personnes-concernees/' },
  unfm: { title: 'Union nationale des femmes du Maroc', url: 'https://www.unfm.ma/' },
  nomore: { title: 'NOMORE Global Directory — Maroc', url: 'https://nomoredirectory.org/morocco/' },
  hcp: { title: 'HCP — Enquête nationale sur la violence 2019', url: 'https://www.hcp.ma/file/230144/' },
}

// Public YouTube videos used to simulate expert trainings, checked with YouTube oEmbed (title and channel).
// The producer is named in each summary; the demo expert only "shares" it.
const VIDEOS = {
  stalkerware: { id: '_Kkl75GtdS4', title: 'StaySafeOnline — Stalkerware: Technology-Facilitated Domestic Violence (YouTube)' },
  sextortion: { id: 'ArrYPS19HKc', title: 'SMEX — إبتزاز النساء عبر الانترنت وطرق الحماية (YouTube)' },
  traquees: { id: 'xaPE-O44G3s', title: 'TRAQUÉES — Les cyberviolences conjugales (YouTube)' },
  smexSafety: { id: 'cdUL0E-t9vU', title: 'SMEX — Digital Safety and Security (YouTube)' },
}
const videoRef = (v) => ({ title: v.title, url: `https://www.youtube.com/watch?v=${v.id}` })

const story = (s) => ({
  id: randomUUID(),
  ref: ref(),
  title: '',
  tried: '',
  seeking: '',
  solution: '',
  consent: true,
  status: 'approved',
  createdAt: day(s.ago + 3),
  publishedAt: day(s.ago),
  codeHash: null,
  message: '',
  notes: [],
  demo: true,
  ...s,
  ago: undefined,
})

function demoStories() {
  return [
    story({ ago: 2, alias: 'Argan 27', kind: 'found', category: 'psychological', title: 'J’ai compris que ce n’était pas « normal »',
      text: 'Pendant des années, il critiquait tout : ma façon de parler, mes amies, mon travail. Je pensais que c’était moi le problème. En lisant la page sur le contrôle coercitif, j’ai reconnu presque chaque point.',
      tried: 'J’en ai d’abord parlé à ma sœur, puis j’ai appelé une écoute anonyme.',
      solution: 'Une conseillère m’a aidée à faire un plan de sécurité. Je vois maintenant une psychologue une fois par semaine. Je ne suis pas encore sortie de tout, mais je ne me sens plus folle.' }),
    story({ ago: 5, alias: 'Mimosa 41', kind: 'seeking', category: 'economic', title: 'Il garde mon salaire',
      text: 'Mon mari exige que mon salaire soit versé sur son compte. Je dois lui demander de l’argent pour chaque dépense, même pour les médicaments des enfants.',
      seeking: 'Je voudrais savoir si la loi me protège et comment ouvrir un compte à mon nom sans que cela me mette en danger.' }),
    story({ ago: 8, alias: 'Cèdre 63', kind: 'found', category: 'cyber', title: 'Des photos menaçaient d’être publiées',
      text: 'Un ancien compagnon menaçait de publier des photos privées si je ne revenais pas. J’avais honte et je ne dormais plus.',
      tried: 'J’ai gardé toutes les captures d’écran avec les dates, sans répondre à ses messages.',
      solution: 'J’ai fait un signalement sur E-Blagh et une association m’a accompagnée. Les menaces ont cessé. Le plus important : ne pas payer, ne pas effacer les preuves.' }),
    story({ ago: 12, alias: 'Jasmin 15', kind: 'helping', category: 'physical', title: 'Comment j’ai aidé mon amie sans la brusquer',
      text: 'Mon amie avait souvent des bleus qu’elle expliquait par des chutes. Je voulais lui dire de partir tout de suite.',
      tried: 'J’ai lu la page « Aider une proche ». J’ai arrêté de juger son compagnon devant elle et je lui ai dit simplement : « Je te crois, je suis là. »',
      solution: 'Quelques semaines plus tard, c’est elle qui m’a demandé de l’accompagner à l’unité de prise en charge de l’hôpital. Respecter son rythme a tout changé.' }),
    story({ ago: 16, alias: 'Safran 52', kind: 'seeking', category: 'harassment', title: 'Harcèlement au travail',
      text: 'Un responsable me fait des remarques sur mon corps et m’envoie des messages le soir. J’ai peur de perdre mon poste si je parle.',
      seeking: 'Quelles preuves garder ? Est-ce que je dois d’abord aller voir les ressources humaines ou un avocat ?' }),
    story({ ago: 21, alias: 'Oasis 38', kind: 'found', category: 'control', title: 'Mon téléphone n’était plus à moi',
      text: 'Il savait toujours où j’étais et ce que j’avais écrit. Je me suis rendu compte qu’il connaissait mes codes et avait accès à mon compte.',
      solution: 'Avec l’aide de la page Sécurité numérique, j’ai vérifié les appareils connectés depuis le téléphone d’une amie, puis changé mes mots de passe une fois en sécurité. J’ai prévenu l’association avant, car le changement pouvait l’alerter.' }),
    story({ ago: 30, alias: 'Grenade 74', kind: 'helping', category: 'sexual', title: 'Accompagner ma cousine à l’hôpital',
      text: 'Ma cousine m’a appelée la nuit après une agression. Elle ne voulait pas porter plainte, seulement être soignée.',
      solution: 'Nous sommes allées aux urgences dans les heures qui ont suivi. Elle a pu recevoir le traitement préventif et un certificat médical, et elle a pris le temps de décider pour la suite. Ce qui l’a aidée : qu’on ne lui pose pas de questions sur « pourquoi ».' }),
    // Arabic / Darija stories, shown alongside the French ones.
    story({ ago: 1, alias: 'Nakhla 33', kind: 'found', category: 'psychological', title: 'عرفت بلي داكشي ماشي عادي',
      text: 'كان ديما كيقلل من القيمة ديالي قدام الناس، وكيقولي بلي حتى واحد ما غادي يتيق فيا. بقيت سنين كنحسب راسي أنا اللي غالطة.',
      tried: 'هضرت مع صاحبتي، ومن بعد عيطت لخط الاستماع.',
      solution: 'المستمعة فهمتني بلي هادشي عنف نفسي. دابا كنمشي عند أخصائية نفسية، وبديت كنرجع الثقة فراسي شوية بشوية.' }),
    story({ ago: 4, alias: 'Atlas 58', kind: 'seeking', category: 'cyber', title: 'كيهددني ينشر الصور ديالي',
      text: 'واحد كنت كنعرفو كيهددني باش ينشر صور خاصة إلا ما رجعتش ليه. خايفة وما عارفاش شنو ندير.',
      seeking: 'واش نقدر نبلغ بلا ما يعرف العائلة ديالي؟ وشنو هي الأدلة اللي خاصني نحتافظ بيها؟' }),
    story({ ago: 9, alias: 'Amandier 46', kind: 'helping', category: 'economic', title: 'كيف عاونت ختي تحل حساب باسمها',
      text: 'راجل ختي كان كياخد الخلصة ديالها كاملة، وهي ما عندها حتى درهم باسمها.',
      tried: 'قريت صفحة الحقوق وفهمت بلي العنف الاقتصادي معترف بيه فالقانون 103-13.',
      solution: 'مشينا مع بعض لجمعية، وعاونوها تحل حساب بنكي باسمها وتخلي الوراق عندي. المهم كان نحترمو القرار ديالها وما نضغطوش عليها.' }),
    story({ ago: 14, alias: 'Rif 22', kind: 'found', category: 'harassment', title: 'التحرش فالخدمة وقف',
      text: 'المسؤول ديالي كان كيصيفط ليا ميساجات فالليل وكيعلق على اللبسة ديالي.',
      tried: 'حتافظت بكاع الميساجات بالتاريخ، وكتبت فين وقع كل حاجة ومنو كان حاضر.',
      solution: 'استشرت محامية، ومن بعد قدمت شكاية للإدارة بالأدلة. التحرش وقف، وعرفت بلي القانون كيعاقب عليه.' }),
  ]
}

function demoExperts(passHash) {
  const expert = (username, profile, ago, extra = {}) => ({
    id: randomUUID(), ref: ref(), role: 'expert', username, passHash, status: 'active',
    createdAt: day(ago + 2), decidedAt: day(ago), profile, draft: null, demo: true, ...extra,
  })
  return [
    expert('demo.psy', { displayName: 'Dr Salma B.', category: 'psychologist', qualifications: 'Psychologue clinicienne, 12 ans d’expérience en accompagnement des traumatismes.', bio: 'J’accompagne des femmes après des violences conjugales, en cabinet et en association.', areas: ['Casablanca', 'Téléconsultation'] }, 60, { messaging: true }),
    expert('demo.avocate', { displayName: 'Me Nadia E.', category: 'lawyer', qualifications: 'Avocate au barreau, droit de la famille et droit pénal.', bio: 'J’explique les démarches de plainte et les droits prévus par la loi 103-13.', areas: ['Rabat', 'Salé'] }, 45, { messaging: true }),
    expert('demo.medecin', { displayName: 'Dr Youssef A.', category: 'doctor', qualifications: 'Médecin urgentiste.', bio: 'Soins après violence physique ou sexuelle, certificat médical, orientation.', areas: ['Marrakech'] }, 40),
    expert('demo.cyber', { displayName: 'Imane K.', category: 'cyber', qualifications: 'Consultante en sécurité numérique pour associations.', bio: 'Aide à repérer les logiciels espions et à sécuriser comptes et téléphones.', areas: ['Tanger', 'En ligne'] }, 30),
  ]
}

function demoContributions(experts, stories) {
  const by = Object.fromEntries(experts.map((e) => [e.profile.category, e.id]))
  const storyOf = (cat) => stories.filter((s) => s.category === cat).map((s) => s.ref)
  const c = (expertId, fields, ago) => ({
    id: randomUUID(), ref: ref(), expertId, kind: null, video: null, summary: '', body: '', steps: [], audience: '', precautions: '', needs: '', urgent: '', whenProfessional: '',
    categories: [], storyRefs: [], status: 'approved', createdAt: day(ago + 2), publishedAt: day(ago), reviewedAt: day(ago), message: '', notes: [], demo: true, ...fields,
  })
  return [
    c(by.lawyer, { type: 'solution', title: 'Violence économique : ce que dit la loi', categories: ['economic'], storyRefs: storyOf('economic'),
      summary: 'Priver une femme de ses ressources peut constituer une violence au sens de la loi 103-13.',
      body: 'La loi 103-13 reconnaît la violence économique. Garder une trace des faits (messages, relevés) aide si vous décidez d’agir. Ouvrir un compte à votre nom est possible, mais pensez à l’adresse où arrivent les courriers de la banque.',
      steps: [{ title: 'Noter les faits', text: 'Dates, montants, messages. Gardez-les dans un endroit sûr (journal chiffré de l’application, ou chez une personne de confiance).' }, { title: 'Se faire conseiller', text: 'Une association ou un avocat peut expliquer les options sans engagement.' }],
      precautions: 'Si vous craignez sa réaction, ne le prévenez pas de vos démarches.', references: [SRC.law] }, 3),
    c(by.cyber, { type: 'plan', title: 'Sextorsion : plan d’action en 4 étapes', categories: ['cyber'], storyRefs: storyOf('cyber'),
      summary: 'Que faire quand quelqu’un menace de publier des images intimes.',
      urgent: 'Si vous êtes menacée physiquement, appelez le 19 (police) ou le 177 (gendarmerie).',
      steps: [{ title: 'Ne pas payer, ne pas négocier', text: 'Payer n’arrête généralement pas les demandes.' }, { title: 'Garder les preuves', text: 'Captures d’écran avec date, pseudo et lien du profil. Ne supprimez pas la conversation.' }, { title: 'Signaler', text: 'Signalez le compte à la plateforme et faites un signalement sur E-Blagh.' }, { title: 'Se faire accompagner', text: 'Une association peut vous aider dans les démarches.' }],
      references: [SRC.eblagh, SRC.cndp] }, 6),
    c(by.cyber, { type: 'resource', kind: 'digital', title: 'Vérifier si mon téléphone est surveillé', categories: ['cyber', 'control'], storyRefs: storyOf('control'),
      summary: 'Signes d’un logiciel espion et vérifications de base.',
      body: 'Batterie qui se vide vite, applications inconnues, l’autre personne connaît vos conversations : ces signes peuvent indiquer une surveillance. Vérifiez les appareils connectés à vos comptes, depuis un appareil sûr si possible.',
      precautions: 'Supprimer un logiciel espion peut alerter la personne qui l’a installé. Faites d’abord un plan de sécurité.',
      references: [SRC.stalkerware] }, 10),
    c(by.doctor, { type: 'resource', kind: 'health', title: 'Après une agression sexuelle : les soins dans les 72 heures', categories: ['sexual'], storyRefs: storyOf('sexual'),
      summary: 'Pourquoi consulter vite, même sans porter plainte.',
      body: 'Le traitement préventif du VIH doit commencer dans les 72 heures, et la contraception d’urgence est possible jusqu’à 120 heures selon l’OMS. Les unités intégrées des hôpitaux accueillent les femmes victimes de violence et peuvent délivrer un certificat médical.',
      whenProfessional: 'Toujours : ces soins demandent un médecin. Ne prenez pas de médicament sans avis médical.',
      references: [SRC.whoEc, SRC.who2014, SRC.units] }, 14),
    c(by.psychologist, { type: 'solution', title: 'Reconnaître l’emprise psychologique', categories: ['psychological', 'control'], storyRefs: storyOf('psychological'),
      summary: 'Critiques constantes, isolement, doute sur soi : des signes à ne pas minimiser.',
      body: 'L’emprise s’installe progressivement. Se sentir « folle » ou coupable est une conséquence fréquente, pas une preuve que vous avez tort. En parler à une personne extérieure aide à retrouver ses repères.',
      steps: [{ title: 'Écrire ce qui se passe', text: 'Noter les faits aide à ne plus douter de sa mémoire.' }, { title: 'Recréer du lien', text: 'Reprendre contact avec une personne de confiance, même brièvement.' }],
      whenProfessional: 'Si vous avez des idées noires, parlez-en sans attendre à un professionnel ou appelez le 141.',
      references: [SRC.who2013] }, 18),
    c(by.lawyer, { type: 'resource', kind: 'rights', title: 'Harcèlement : quelles preuves conserver', categories: ['harassment'], storyRefs: storyOf('harassment'),
      summary: 'Messages, témoins, dates : constituer un dossier.',
      body: 'Le harcèlement sexuel est puni par le Code pénal (article 503-1-1, introduit par la loi 103-13). Conservez les messages, notez les dates et les noms des éventuels témoins. Un avocat ou une association peut vous dire quand et où déposer plainte.',
      references: [SRC.law] }, 22),
    c(by.cyber, { type: 'plan', title: 'الابتزاز بالصور: شنو ندير؟', categories: ['cyber'], storyRefs: storyOf('cyber'),
      summary: 'خطوات بسيطة إلا شي واحد كيهددك ينشر صور خاصة.',
      urgent: 'إلا كنتي فخطر جسدي، عيطي على 19 (الشرطة) ولا 177 (الدرك).',
      steps: [{ title: 'ما تخلصيش وما تفاوضيش', text: 'الخلاص غالباً ما كيوقفش الطلبات.' }, { title: 'حتافظي بالأدلة', text: 'خودي لقطات شاشة فيها التاريخ والاسم والرابط ديال الحساب، وما تمسحيش المحادثة.' }, { title: 'بلّغي', text: 'بلّغي على الحساب فالمنصة، ودي تبليغ فمنصة E-Blagh.' }, { title: 'طلبي المرافقة', text: 'جمعية تقدر تعاونك فالإجراءات.' }],
      references: [SRC.eblagh, SRC.cndp] }, 2),
    c(by.lawyer, { type: 'resource', kind: 'rights', title: 'العنف الاقتصادي والتحرش: شنو كيقول القانون 103-13', categories: ['economic', 'harassment'], storyRefs: [...storyOf('economic'), ...storyOf('harassment')],
      summary: 'القانون كيعترف بالعنف الاقتصادي وكيعاقب على التحرش الجنسي.',
      body: 'القانون 103-13 كيعتبر حرمان المرأة من مواردها عنف اقتصادي، وكيعاقب على التحرش الجنسي (الفصل 503-1-1 من القانون الجنائي). حتافظي بالميساجات والتواريخ وأسماء الشهود، وسولي جمعية ولا محامي قبل ما تقدمي شكاية.',
      precautions: 'إلا كنتي خايفة من ردة الفعل ديالو، ما تعلميهش بالإجراءات اللي كتديري.',
      references: [SRC.law] }, 5),
    c(by.cyber, { type: 'video', video: VIDEOS.stalkerware.id, title: 'Logiciel espion : le repérer et réagir sans se mettre en danger', categories: ['cyber', 'control'],
      summary: 'Vidéo en anglais de StaySafeOnline, avec le réseau américain NNEDV : ce qu’est un « stalkerware », comment le repérer sur son téléphone et que faire si on en est la cible.',
      body: 'Je partage cette vidéo parce qu’elle explique clairement les signes d’un logiciel espion. Avant de supprimer quoi que ce soit, lisez aussi le guide « Sécurité numérique » de ce site.',
      precautions: 'Supprimer un logiciel espion peut alerter la personne qui l’a installé. Faites d’abord un plan de sécurité, idéalement avec une association.',
      references: [videoRef(VIDEOS.stalkerware), SRC.stalkerware] }, 1),
    c(by.cyber, { type: 'video', video: VIDEOS.sextortion.id, title: 'الابتزاز الإلكتروني: كيفاش تحمي راسك', categories: ['cyber'], storyRefs: storyOf('cyber'),
      summary: 'فيديو بالعربية من عند منظمة SMEX: شنو هو الابتزاز الإلكتروني اللي كتعرضو ليه النساء، وكيفاش تحافظي على الخصوصية والأمان ديالك ف مواقع التواصل.',
      urgent: 'إلا كنتي فخطر جسدي، عيطي على 19 (الشرطة) ولا 177 (الدرك).',
      references: [videoRef(VIDEOS.sextortion), SRC.eblagh] }, 4),
    c(by.psychologist, { type: 'video', video: VIDEOS.traquees.id, title: 'Traquées : quand l’emprise passe par le téléphone', categories: ['cyber', 'control', 'psychological'],
      summary: 'Documentaire de Marine Périn (71 min) sur les cyberviolences conjugales : surveillance du téléphone, harcèlement par SMS, diffusion d’images intimes. Quatre femmes racontent leur quotidien.',
      precautions: 'Ce documentaire contient des témoignages difficiles. Regardez-le quand vous vous sentez en sécurité, et faites une pause si besoin.',
      references: [videoRef(VIDEOS.traquees)] }, 8),
  ]
}

function demoQueue(stories, contributions, passHash) {
  // A few items waiting for review, so the moderation screen has something to show.
  const pendingStory = story({ ago: 0, alias: 'Menthe 19', kind: 'seeking', category: 'psychological', status: 'pending', publishedAt: null, createdAt: day(0),
    title: 'Je ne sais pas si c’est de la violence', text: 'Il ne me frappe pas, mais il crie, casse des objets et menace de partir avec les enfants. Je ne sais pas si je peux appeler ça de la violence.',
    codeHash: sha256(randomBytes(10).toString('hex')) })
  const pendingExpert = {
    id: randomUUID(), ref: ref(), role: 'expert', username: 'demo.social', passHash, status: 'pending', createdAt: day(1),
    profile: { displayName: 'Khadija R.', category: 'social', qualifications: 'Assistante sociale.', bio: 'Accompagnement et orientation vers les centres d’hébergement.', areas: ['Fès'] }, draft: null,
    verification: 'Numéro d’agrément fictif (données de démonstration).', demo: true,
  }
  const pendingContribution = {
    ...contributions[0], id: randomUUID(), ref: ref(), title: 'Préparer un sac d’urgence', type: 'resource', kind: 'checklist', categories: ['physical'], storyRefs: [],
    summary: 'Les documents et objets à mettre de côté.', body: 'Pièce d’identité, livret de famille, ordonnances, un peu d’argent, chargeur. À garder chez une personne de confiance si possible.',
    steps: [], references: [SRC.nomore], status: 'pending', publishedAt: null, reviewedAt: null, createdAt: day(0),
  }
  const report = { id: randomUUID(), type: 'story', ref: stories[1].ref, reason: 'identifying', status: 'open', createdAt: day(0), demo: true }
  // A video waiting for review, to show how an expert's training reaches moderators.
  const pendingVideo = {
    ...contributions[0], id: randomUUID(), ref: ref(), type: 'video', kind: null, video: VIDEOS.smexSafety.id, title: 'Sécurité numérique : les gestes de base', categories: ['cyber'], storyRefs: [],
    summary: 'Vidéo de l’organisation SMEX (arabe, sous-titres anglais) : protéger ses données, ses communications et sa vie privée.', body: '', steps: [], precautions: '',
    references: [videoRef(VIDEOS.smexSafety)], status: 'pending', publishedAt: null, reviewedAt: null, createdAt: day(0),
  }
  return { pendingStory, pendingExpert, pendingContribution, pendingVideo, report }
}

// Partner portal (jnahat-pro): fictional organisations, team members, referrals and monthly totals.
// No phone numbers: a made-up number could belong to a real person.
function demoPartners(passHash) {
  const org = (type, profile, extra = {}) => ({
    id: randomUUID(), ref: ref(), type, status: 'active', createdAt: day(120), decidedAt: day(110), reverifyAt: day(-255),
    profile: { description: '', languages: ['ar', 'fr'], phone: '', hours: '', website: '', address: '', hasShelter: false, ...profile },
    draft: null, availability: null, legalId: 'Identifiant fictif (démonstration)', message: '', demo: true, ...extra,
  })
  const hoursAgo = (h) => new Date(Date.now() - h * 3600000).toISOString()
  const center = org('center', { name: 'Centre Amal (démo)', region: 'tanger-tetouan', city: 'tanger', services: ['listening', 'shelter', 'psychological', 'social'], description: 'Écoute, hébergement temporaire et accompagnement social.', hours: 'Lun–ven 9h–17h', address: 'Adresse confidentielle', hasShelter: true },
    { availability: { accepting: 'limited', places: 2, updatedAt: hoursAgo(3) }, messaging: true })
  const asso = org('association', { name: 'Association Nour (démo)', region: 'casablanca-settat', city: 'casablanca', services: ['listening', 'legal', 'psychological', 'economic'], description: 'Permanence juridique, groupes de parole, insertion professionnelle.', hours: 'Lun–sam 9h–18h', languages: ['ar', 'amz', 'fr'] },
    { availability: { accepting: 'yes', places: null, updatedAt: hoursAgo(26) }, messaging: true })
  const hospital = org('hospital', { name: 'Unité de prise en charge — CHU (démo)', region: 'marrakech-safi', city: 'marrakech', services: ['medical', 'psychological', 'social'], description: 'Accueil 24 h/24 aux urgences, certificat médical, orientation.', hours: '24 h/24' },
    { availability: { accepting: 'yes', places: null, updatedAt: hoursAgo(130) } })
  const company = org('company', { name: 'Atlas Industries (démo)', region: 'rabat-kenitra', city: 'rabat', services: [], description: 'Entreprise engagée : politique contre le harcèlement, formation des équipes.' })
  const pending = org('association', { name: 'Association Tilila (démo)', region: 'souss-massa', city: 'agadir', services: ['listening', 'social'] },
    { status: 'pending', decidedAt: undefined, reverifyAt: undefined, createdAt: day(1), verification: 'Récépissé fictif n° 000/2026, contact : bureau de l’association (données de démonstration).' })
  const orgs = [center, asso, hospital, company, pending]

  const user = (o, username, displayName, role) => ({
    id: randomUUID(), orgId: o.id, username, displayName, passHash, role, status: 'active', createdAt: day(100), totp: null, lastStep: -1, mustChangePassword: false, demo: true,
  })
  const users = [
    user(center, 'demo.centre', 'Fatima Z. — directrice', 'owner'),
    user(center, 'demo.centre.ecoute', 'Leila M. — écoutante', 'staff'),
    user(asso, 'demo.asso', 'Samira H. — présidente', 'owner'),
    user(asso, 'demo.asso.coord', 'Hind B. — coordinatrice', 'manager'),
    user(hospital, 'demo.hopital', 'Dr Karima O. — responsable de l’unité', 'owner'),
    user(company, 'demo.entreprise', 'Nadia R. — RH', 'owner'),
    user(pending, 'demo.tilila', 'Aicha T. — présidente', 'owner'),
  ]

  const code = () => {
    const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
    const s = [...randomBytes(8)].map((b) => A[b % A.length]).join('')
    return `R-${s.slice(0, 4)}-${s.slice(4)}`
  }
  const referral = (from, to, fields, ago) => ({
    id: randomUUID(), code: code(), fromOrg: from.id, toOrg: to.id, language: 'ar', children: false, safeContact: 'via_referrer', note: '',
    consent: { given: true, date: day(ago), scope: fields.services, recipient: to.ref }, createdAt: `${day(ago)}T10:30`, createdBy: users.find((u) => u.orgId === from.id).id, demo: true, ...fields,
  })
  const referrals = [
    referral(asso, center, { services: ['shelter', 'psychological'], urgency: 'immediate', children: true, status: 'sent', note: 'Deux enfants en bas âge. Préfère être appelée le matin.' }, 0),
    referral(hospital, asso, { services: ['legal', 'psychological'], urgency: '48h', status: 'accepted', decidedAt: `${day(1)}T09:00`, safeContact: 'she_calls' }, 2),
    referral(center, hospital, { services: ['medical'], urgency: 'immediate', status: 'closed', outcome: 'supported', decidedAt: `${day(9)}T16:00`, safeContact: 'in_person' }, 10),
    referral(asso, hospital, { services: ['medical'], urgency: 'week', status: 'declined', reason: 'out_of_area', decidedAt: `${day(19)}T11:00` }, 20),
  ]

  // Monthly totals (kept after referrals are deleted), so the statistics pages have history.
  const stats = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const m = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7)
    for (const [o, base] of [[center, 3], [asso, 5], [hospital, 4]]) {
      const n = base + ((i * 7 + base) % 4)
      stats.push({ orgId: o.id, month: m, sent: n, received: n + 1, accepted: n - 1, declined: 1, closed: n - 2, demo: true })
    }
  }

  // A resource published by an organisation through the same moderation.
  const content = {
    id: randomUUID(), ref: ref(), expertId: null, orgId: asso.id, type: 'resource', kind: 'checklist', video: null,
    title: 'Avant un départ : les documents à mettre de côté', summary: 'Liste préparée par l’équipe juridique de l’association.',
    body: 'Carte d’identité, acte de mariage, actes de naissance des enfants, ordonnances, copies des plaintes ou certificats médicaux. Si possible, gardez des copies chez une personne de confiance.',
    steps: [], audience: '', precautions: 'Ne rassemblez pas tout d’un coup si cela peut éveiller les soupçons.', needs: '', urgent: '', whenProfessional: '',
    references: [SRC.law], categories: ['physical', 'economic'], storyRefs: [], status: 'approved', createdAt: day(12), publishedAt: day(10), reviewedAt: day(10), message: '', notes: [], demo: true,
  }
  return { orgs, users, referrals, stats, content }
}

const keep = (list) => list.filter((x) => !x.demo)
const current = Object.fromEntries(await Promise.all(Object.entries(files).map(async ([k, f]) => [k, keep(await load(f))])))

if (!clear) {
  const passHash = await hashPassword(PASSWORD)
  const stories = demoStories()
  const experts = demoExperts(passHash)
  const contributions = demoContributions(experts, stories)
  const q = demoQueue(stories, contributions, passHash)
  current.stories.push(...stories, q.pendingStory)
  current.accounts.push(...experts, q.pendingExpert)
  current.contributions.push(...contributions, q.pendingContribution, q.pendingVideo)
  current.reports.push(q.report)
  const partners = demoPartners(passHash)
  current.orgs.push(...partners.orgs)
  current.partnerUsers.push(...partners.users)
  current.referrals.push(...partners.referrals)
  current.partnerStats.push(...partners.stats)
  current.contributions.push(partners.content)
}

for (const [k, f] of Object.entries(files)) await save(f, current[k])

if (clear) console.log('Demo data removed.')
else {
  console.log(`Demo data written to ${dir}`)
  console.log('  11 published (7 French, 4 Arabic/Darija) + 1 pending testimonies, 4 verified + 1 pending experts, 11 published (6 French, 2 Arabic, 3 video trainings) + 2 pending contributions (one video), 1 open report.')
  console.log('  Video trainings: #/formations (videos load from YouTube only after pressing play).')
  console.log(`  Expert logins (#/espace-pro): demo.psy, demo.avocate, demo.medecin, demo.cyber — password: ${PASSWORD}`)
  console.log('  Partner portal (jnahat-pro): 4 verified + 1 pending organisations, 4 referrals, 1 published resource.')
  console.log(`  Partner logins: demo.centre, demo.centre.ecoute, demo.asso, demo.asso.coord, demo.hopital, demo.entreprise, demo.tilila — password: ${PASSWORD}`)
  console.log('  Messages (#/ecrire, only with MESSAGES_KEY set): demo.psy, demo.avocate, Centre Amal and Association Nour receive them.')
  console.log('  Testimonies are only visible with STORIES_OPEN=1. Restart the server to reload the data.')
}
