import { href } from '../../lib/router.js'
import { pickStrings, useAutoSay, useSimple } from '../context.jsx'
import { Icon, ScreenTitle, Tile } from '../ui.jsx'
import './Home.css'

const S = {
  dar: {
    title: 'حنا معاك، ما بقيتيش بوحدك',
    intro: [
      'حنا معاك، ما بقيتيش بوحدك.',
      'ورّكي على شي تصويرة. كل تصويرة فيها بوطونة ديال الصوت باش تسمعيها.',
      'البوطونة الحمرا لفوق كتسدّ التطبيق دغيا.',
    ],
    listen: 'سمعي',
    voiceHint: 'ورّكي هنا باش تسمعي',
    police: 'عيطي للبوليس',
    policeSay: 'عيطي للبوليس، النمرة 19. التلفون غادي يتحل وانتي اللي كتعيطي.',
    kolna: 'خط المساعدة للنساء',
    kolnaSay: 'خط المساعدة ديال النساء، النمرة 8350. فابور. كاين شي حد يسمع ليك ويعاونك.',
    qrib: 'فين نلقى المساعدة',
    qribSay: 'فين نلقى المساعدة. غادي نوريك الجمعيات والمراكز اللي قراب ليك.',
    khatar: 'واش نتي فخطر؟',
    khatarSay: 'واش نتي فخطر؟ شي سؤالات قصار، وغادي نقولو ليك شنو تديري.',
    parler: 'هضري معايا',
    parlerSay: 'هضري معايا. كتبي ليا وأنا نجاوبك. والو ما كيخرج من التلفون ديالك.',
    tnffes: 'تنفّسي',
    tnffesSay: 'تنفّسي معايا شوية باش ترتاحي.',
    aman: 'بلاصة ديالك',
    amanSay: 'بلاصة هادئة باش ترتاحي شوية وتسمعي كلام زوين.',
    kids: 'حماية الدراري',
    kidsSay: 'إلا كان شي طفل فخطر، عيطي للنمرة 2511.',
    more: 'شوفي كلشي',
  },
  ar: {
    title: 'نحن معك، لستِ وحدك',
    intro: [
      'نحن معك، لستِ وحدك.',
      'اضغطي على صورة. في كل صورة زر صوت لتسمعيها.',
      'الزر الأحمر في الأعلى يغلق التطبيق بسرعة.',
    ],
    listen: 'استمعي',
    voiceHint: 'اضغطي هنا لتسمعي',
    police: 'اتصلي بالشرطة',
    policeSay: 'اتصلي بالشرطة، الرقم 19. سيفتح الهاتف وأنتِ من يتصل.',
    kolna: 'خط مساعدة النساء',
    kolnaSay: 'خط مساعدة النساء، الرقم 8350. مجاني. يوجد من يستمع إليكِ ويساعدكِ.',
    qrib: 'أين أجد المساعدة',
    qribSay: 'أين أجد المساعدة. سنريكِ الجمعيات والمراكز القريبة منكِ.',
    khatar: 'هل أنتِ في خطر؟',
    khatarSay: 'هل أنتِ في خطر؟ أسئلة قصيرة، ثم نقول لكِ ماذا تفعلين.',
    parler: 'تحدثي معي',
    parlerSay: 'تحدثي معي. اكتبي لي وأجيبكِ. لا شيء يخرج من هاتفكِ.',
    tnffes: 'تنفّسي',
    tnffesSay: 'تنفّسي معي قليلاً لترتاحي.',
    aman: 'مكانك الهادئ',
    amanSay: 'مكان هادئ لترتاحي قليلاً وتسمعي كلاماً لطيفاً.',
    kids: 'حماية الأطفال',
    kidsSay: 'إذا كان طفل في خطر، اتصلي بالرقم 2511.',
    more: 'عرض كل الموقع',
  },
  fr: {
    title: 'On est avec toi. Tu n’es pas seule.',
    intro: [
      'On est avec toi. Tu n’es pas seule.',
      'Touche une image. Chaque image a un bouton haut-parleur pour l’écouter.',
      'Le bouton rouge en haut ferme l’application très vite.',
    ],
    listen: 'Écouter',
    voiceHint: 'Touche ici pour écouter',
    police: 'Appeler la police',
    policeSay: 'Appeler la police, numéro 19. Le téléphone s’ouvre, c’est toi qui appelles.',
    kolna: 'Ligne d’aide femmes',
    kolnaSay: 'Ligne d’aide pour les femmes, numéro 8350. C’est gratuit. Quelqu’un t’écoute et t’aide.',
    qrib: 'Trouver de l’aide près de moi',
    qribSay: 'Trouver de l’aide. On te montre les associations et les centres près de toi.',
    khatar: 'Suis-je en danger ?',
    khatarSay: 'Es-tu en danger ? Quelques questions courtes, puis on te dit quoi faire.',
    parler: 'Parle avec moi',
    parlerSay: 'Parle avec moi. Écris-moi et je te réponds. Rien ne sort de ton téléphone.',
    tnffes: 'Respirer',
    tnffesSay: 'Respire avec moi un moment pour te calmer.',
    aman: 'Mon endroit calme',
    amanSay: 'Un endroit calme pour te reposer un moment et écouter des mots doux.',
    kids: 'Protection des enfants',
    kidsSay: 'Si un enfant est en danger, appelle le 2511.',
    more: 'Voir tout le site',
  },
  zgh: {
    police: 'ⵙⵉⵡⵍ ⵉ ⵓⴱⵓⵍⵉⵙ',
    kolna: 'ⵜⵉⵡⵉⵙⵉ ⵉ ⵜⵎⵖⴰⵔⵉⵏ',
    qrib: 'ⵎⴰⵏⵉ ⴰⴷ ⴰⴼⵖ ⵜⵉⵡⵉⵙⵉ',
    khatar: 'ⵉⵙ ⵜⵍⵍⵉⴷ ⴳ ⵓⵖⴹⵓⵍ?',
    parler: 'ⵙⴰⵡⵍ ⴷ ⵉⵢⵉ',
    tnffes: 'ⵙⵓⵙⵎ',
    kids: 'ⴰⵙⵎⵔⴰⵙ ⵏ ⵉⵙⵎⵥⴰⵢⵏ',
    more: 'ⵥⵕ ⴽⵓⵍⵍⵓ',
  },
}

export default function Home() {
  const { lang, voice, setVoice, voiceAvailable, sayNow, openFull } = useSimple()
  const s = pickStrings(S, lang)
  useAutoSay(s.intro)

  const tiles = [
    { id: 'police', icon: 'police', tone: 'red', sub: '19', href: 'tel:19' },
    { id: 'kolna', icon: 'phone', tone: 'green', sub: '8350', href: 'tel:8350' },
    { id: 'qrib', icon: 'pin', tone: 'teal', href: href('qrib') },
    { id: 'khatar', icon: 'alert', tone: 'amber', href: href('khatar') },
    { id: 'parler', icon: 'chat', tone: 'lavender', href: href('parler') },
    { id: 'tnffes', icon: 'breath', tone: 'teal', href: href('tnffes') },
    { id: 'aman', icon: 'heart', tone: 'lavender', href: href('aman') },
    { id: 'kids', icon: 'phone', tone: 'amber', sub: '2511', href: 'tel:2511' },
  ]

  const turnVoiceOn = () => {
    setVoice(true)
    sayNow(s.intro)
  }

  return (
    <div className="s-home">
      <ScreenTitle icon="heart" tone="lavender" title={s.title} speakText={s.intro} speakLabel={s.listen} />

      {!voice && voiceAvailable && (
        <button type="button" className="s-voice-hint" onClick={turnVoiceOn}>
          <Icon name="speaker" />
          <span>{s.voiceHint}</span>
        </button>
      )}

      <div className="s-grid s-home-grid">
        {tiles.map((t) => (
          <Tile
            key={t.id}
            icon={t.icon}
            tone={t.tone}
            sub={t.sub}
            href={t.href}
            label={s[t.id]}
            speakText={s[`${t.id}Say`]}
            speakLabel={`${s.listen}: ${s[t.id]}`}
          />
        ))}
      </div>

      <button type="button" className="s-more s-home-more" onClick={() => openFull()}>
        <Icon name="more" />
        <span>{s.more}</span>
      </button>
    </div>
  )
}
