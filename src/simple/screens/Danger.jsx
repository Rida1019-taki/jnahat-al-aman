import { useEffect, useRef, useState } from 'react'
import { FACTORS, riskLevel } from '../../lib/risk.js'
import { href } from '../../lib/router.js'
import { pickStrings, useAutoSay, useSimple } from '../context.jsx'
import { CallButton, Icon, ScreenTitle, SpeakButton, Tile } from '../ui.jsx'
import { stop } from '../voice.js'
import './Danger.css'

const S = {
  dar: {
    title: 'واش نتي فخطر؟',
    intro: [
      'غادي نسولك شي أسئلة صغار.',
      'إلا آه، ورّكي على العلامة الخضرا.',
      'إلا لا، ورّكي على العلامة الرمادية.',
      'إلا ما عرفتيش، ورّكي على علامة السؤال.',
      'ما كنحفظو والو.',
      'إلا كنتي فخطر دابا، عيطي ل 19.',
    ],
    start: 'بدي',
    listen: 'سمعي',
    yes: 'آه',
    no: 'لا',
    unsure: 'ما عرفتش',
    back: 'رجعي',
    progress: 'السؤال',
    q: {
      strangle: 'واش عمرو خنقك ولا حاول يخنقك؟',
      kill: 'واش هددك بالقتل، نتي ولا شي حد عزيز عليك؟',
      weapon: 'واش عندو جنوي ولا سلاح، ولا هددك بشي حاجة؟',
      believe: 'واش كتحسي بلي يقدر يقتلك؟',
      escalate: 'واش الضرب ولا كثر ولا قوى هاد الشهور؟',
      leave: 'واش مشيتي، ولا باغا تمشي ولا تطلقي؟',
      control: 'واش غيار بزاف وكيتحكم فكلشي كديريه؟',
      stalk: 'واش كيتبعك، ولا كيعس عليك، ولا كيعيط ليك بلا حبس؟',
      sex: 'واش جبرك تنعسي معاه بزز منك؟',
      pregnant: 'واش ضربك وانتي حاملة؟',
      children: 'واش هدد يضر الدراري ولا ياخدهم منك؟',
      suicide: 'واش كيقول غادي يقتل راسو إلا خليتيه؟',
      substances: 'واش كيشرب ولا كيتكيف، وكيولي عنيف كثر؟',
    },
    alert: 'هادي علامة ديال خطر كبير. إلا كنتي فخطر دابا، عيطي ل 19. ولا عيطي ل 8350 باش يعاونوك.',
    alertShort: 'خطر كبير. عيطي دابا.',
    police: 'البوليس',
    gendarmerie: 'الجدارمية فالعروبية',
    women: 'خط مساعدة النساء',
    near: 'المساعدة قريبة مني',
    again: 'عاودي من الأول',
    level: {
      none: {
        title: 'ما بانش خطر كبير دابا',
        say: 'الأجوبة ما كتبينش خطر كبير دابا. ولكن إلا كنتي خايفة، ثيقي فراسك وعيطي.',
      },
      some: {
        title: 'كاينين علامات ديال الخطر',
        say: 'كاينين شي علامات ديال الخطر. ما تبقايش بوحدك. هضري مع شي حد كتيقي فيه، وعيطي ل 8350.',
      },
      high: {
        title: 'كاين خطر كبير عليك',
        say: 'كاين خطر كبير عليك. عيطي ل 8350 باش يعاونوك تحمي راسك. إلا كنتي فخطر دابا، عيطي ل 19.',
      },
      severe: {
        title: 'نتي فخطر كبير بزاف',
        say: 'نتي فخطر كبير بزاف. حياتك مهمة. عيطي دابا ل 19، ولا ل 177 إلا كنتي فالعروبية، ولا ل 8350.',
      },
    },
  },
  ar: {
    title: 'هل أنت في خطر؟',
    intro: [
      'سأطرح عليك بعض الأسئلة القصيرة.',
      'إذا كان الجواب نعم، اضغطي على العلامة الخضراء.',
      'إذا كان لا، اضغطي على العلامة الرمادية.',
      'إذا لم تكوني متأكدة، اضغطي على علامة السؤال.',
      'لا نحفظ أي شيء.',
      'إذا كنت في خطر الآن، اتصلي بالرقم 19.',
    ],
    start: 'ابدئي',
    listen: 'استمعي',
    yes: 'نعم',
    no: 'لا',
    unsure: 'لست متأكدة',
    back: 'رجوع',
    progress: 'السؤال',
    q: {
      strangle: 'هل خنقك أو حاول خنقك من قبل؟',
      kill: 'هل هددك بالقتل، أنت أو شخصا تحبينه؟',
      weapon: 'هل لديه سلاح، أو هددك بسلاح أو بأداة؟',
      believe: 'هل تظنين أنه قادر على قتلك؟',
      escalate: 'هل صار العنف أكثر أو أشد في الأشهر الأخيرة؟',
      leave: 'هل تركته، أو تريدين تركه أو الطلاق؟',
      control: 'هل يغار كثيرا ويتحكم في كل ما تفعلين؟',
      stalk: 'هل يتبعك أو يراقبك أو يلاحقك بالمكالمات والرسائل؟',
      sex: 'هل أجبرك على علاقة جنسية؟',
      pregnant: 'هل ضربك وأنت حامل؟',
      children: 'هل هدد بإيذاء الأطفال أو أخذهم منك؟',
      suicide: 'هل يهدد بقتل نفسه إن تركته؟',
      substances: 'هل يشرب الكحول أو يتعاطى المخدرات ويصبح أعنف؟',
    },
    alert: 'هذه علامة خطر كبير. إذا كنت في خطر الآن، اتصلي بالرقم 19. أو اتصلي بالرقم 8350 للمساعدة.',
    alertShort: 'خطر كبير. اتصلي الآن.',
    police: 'الشرطة',
    gendarmerie: 'الدرك في القرى',
    women: 'خط مساعدة النساء',
    near: 'مساعدة قريبة مني',
    again: 'إعادة من البداية',
    level: {
      none: {
        title: 'لا يظهر خطر كبير الآن',
        say: 'الأجوبة لا تظهر خطرا كبيرا الآن. لكن إذا كنت خائفة، ثقي بنفسك واتصلي.',
      },
      some: {
        title: 'توجد علامات خطر',
        say: 'توجد بعض علامات الخطر. لا تبقي وحدك. تحدثي مع شخص تثقين به، واتصلي بالرقم 8350.',
      },
      high: {
        title: 'يوجد خطر كبير عليك',
        say: 'يوجد خطر كبير عليك. اتصلي بالرقم 8350 ليساعدوك على حماية نفسك. إذا كنت في خطر الآن، اتصلي بالرقم 19.',
      },
      severe: {
        title: 'أنت في خطر كبير جدا',
        say: 'أنت في خطر كبير جدا. حياتك مهمة. اتصلي الآن بالرقم 19، أو 177 في القرى، أو 8350.',
      },
    },
  },
  fr: {
    title: 'Suis-je en danger ?',
    intro: [
      'Je vais te poser quelques petites questions.',
      'Pour oui, touche le signe vert.',
      'Pour non, touche la croix grise.',
      'Si tu ne sais pas, touche le point d’interrogation.',
      'Rien n’est enregistré.',
      'Si tu es en danger maintenant, appelle le 19.',
    ],
    start: 'Commencer',
    listen: 'Écouter',
    yes: 'Oui',
    no: 'Non',
    unsure: 'Je ne sais pas',
    back: 'Retour',
    progress: 'Question',
    q: {
      strangle: 'Il t’a déjà serré le cou ou étranglée ?',
      kill: 'Il a menacé de te tuer, ou de tuer un proche ?',
      weapon: 'Il a une arme, ou t’a menacée avec un objet ?',
      believe: 'Tu penses qu’il pourrait te tuer ?',
      escalate: 'Les violences sont plus fortes ou plus souvent ces derniers mois ?',
      leave: 'Tu es partie, ou tu veux partir ou divorcer ?',
      control: 'Il est très jaloux et contrôle tout ce que tu fais ?',
      stalk: 'Il te suit, te surveille, ou t’appelle sans arrêt ?',
      sex: 'Il t’a forcée à avoir des relations sexuelles ?',
      pregnant: 'Il t’a frappée quand tu étais enceinte ?',
      children: 'Il a menacé de faire du mal aux enfants, ou de les prendre ?',
      suicide: 'Il menace de se tuer si tu le quittes ?',
      substances: 'Il boit ou se drogue, et devient plus violent ?',
    },
    alert: 'C’est un signe de grand danger. Si tu es en danger maintenant, appelle le 19. Ou appelle le 8350 pour avoir de l’aide.',
    alertShort: 'Grand danger. Appelle maintenant.',
    police: 'Police',
    gendarmerie: 'Gendarmerie, à la campagne',
    women: 'Ligne d’aide aux femmes',
    near: 'De l’aide près de moi',
    again: 'Recommencer',
    level: {
      none: {
        title: 'Pas de grand danger visible maintenant',
        say: 'Tes réponses ne montrent pas de grand danger maintenant. Mais si tu as peur, fais-toi confiance et appelle.',
      },
      some: {
        title: 'Il y a des signes de danger',
        say: 'Il y a des signes de danger. Ne reste pas seule. Parle à une personne de confiance, et appelle le 8350.',
      },
      high: {
        title: 'Tu es en grand danger',
        say: 'Tu es en grand danger. Appelle le 8350 pour t’aider à te protéger. Si tu es en danger maintenant, appelle le 19.',
      },
      severe: {
        title: 'Tu es en très grand danger',
        say: 'Tu es en très grand danger. Ta vie compte. Appelle maintenant le 19, ou le 177 à la campagne, ou le 8350.',
      },
    },
  },
  // Short labels only; questions and sentences fall back to Darija.
  zgh: {
    start: 'ⴱⴷⵓ',
    yes: 'ⵢⴰⵀ',
    no: 'ⵓⵀⵓ',
    unsure: 'ⵓⵔ ⵙⵙⵉⵏⵖ',
    back: 'ⵓⵖⴰⵍ',
    again: 'ⵄⴰⵡⴷ',
  },
}

const ANSWERS = [
  { value: 'yes', icon: 'check', tone: 'green' },
  { value: 'no', icon: 'cross', tone: 'grey' },
  { value: 'unsure', icon: 'question', tone: 'amber' },
]

const LEVEL_TONE = { none: 'green', some: 'amber', high: 'red', severe: 'severe' }
const LEVEL_ICON = { none: 'heart', some: 'alert', high: 'alert', severe: 'alert' }

export default function Danger() {
  const { lang, setScene } = useSimple()
  const s = pickStrings(S, lang)
  // 'intro' | question index | 'result'. Answers stay in memory only.
  const [step, setStep] = useState('intro')
  const [answers, setAnswers] = useState({})
  // True only on the question shown right after the first critical "yes", so the alert is spoken once.
  const [alertFresh, setAlertFresh] = useState(false)
  const headingRef = useRef(null)

  const critical = FACTORS.some((f) => f.critical && answers[f.id] === 'yes')
  const isQuestion = typeof step === 'number'
  const factor = isQuestion ? FACTORS[step] : null
  const level = step === 'result' ? riskLevel(answers) : null

  let speech = s.intro
  if (isQuestion) speech = alertFresh ? [s.alert, s.q[factor.id]] : s.q[factor.id]
  else if (level) speech = s.level[level].say
  useAutoSay(speech)

  // Move screen-reader focus to the new question or result.
  useEffect(() => {
    if (step !== 'intro') headingRef.current?.focus()
  }, [step])

  // The night of the questions gives way to the first light, with the gold of repair, at the result.
  useEffect(() => {
    setScene?.(step === 'result' ? 'khatar-result' : null)
  }, [step, setScene])
  useEffect(() => () => setScene?.(null), [setScene])

  // Silence the current sentence; the next screen speaks its own if the voice is on.
  const go = (next) => {
    stop()
    setStep(next)
  }

  const answer = (value) => {
    const next = { ...answers, [factor.id]: value }
    setAnswers(next)
    setAlertFresh(!critical && factor.critical && value === 'yes')
    go(step + 1 < FACTORS.length ? step + 1 : 'result')
  }

  const goBack = () => {
    setAlertFresh(false)
    go(step === 0 ? 'intro' : step - 1)
  }

  const restart = () => {
    setAnswers({})
    setAlertFresh(false)
    go('intro')
  }

  if (step === 'intro') {
    return (
      <div className="s-danger">
        <ScreenTitle icon="alert" tone="amber" title={s.title} speakText={s.intro} speakLabel={s.listen} />
        <div className="s-danger-legend" aria-hidden="true">
          {ANSWERS.map((a) => (
            <span key={a.value} className={`s-danger-legend-item s-tone-${a.tone}`}>
              <Icon name={a.icon} />
              {s[a.value]}
            </span>
          ))}
        </div>
        <CallButton number="19" label={s.police} tone="red" />
        <button type="button" className="s-danger-start" onClick={() => go(0)}>
          <Icon name="play" />
          {s.start}
        </button>
      </div>
    )
  }

  if (step === 'result') {
    return (
      <div className="s-danger">
        <ScreenTitle icon="alert" tone="amber" title={s.title} speakText={s.intro} speakLabel={s.listen} />
        <div className={`s-danger-result s-danger-level-${LEVEL_TONE[level]}`} role="status">
          <span className="s-danger-result-badge">
            <Icon name={LEVEL_ICON[level]} />
          </span>
          <h2 className="s-danger-result-title" ref={headingRef} tabIndex={-1}>
            {s.level[level].title}
          </h2>
          <SpeakButton text={s.level[level].say} label={s.listen} className="s-danger-result-speak" />
        </div>
        <p className="s-danger-result-text">{s.level[level].say}</p>
        <CallButton number="19" label={s.police} tone="red" />
        <CallButton number="177" label={s.gendarmerie} tone="teal" />
        <CallButton number="8350" label={s.women} tone="green" />
        <div className="s-grid">
          <Tile icon="pin" tone="teal" label={s.near} href={href('qrib')} speakLabel={s.listen} />
          <Tile icon="play" tone="grey" label={s.again} onClick={restart} speakLabel={s.listen} />
        </div>
      </div>
    )
  }

  const current = answers[factor.id]
  return (
    <div className="s-danger">
      {critical && (
        <div className="s-danger-alert" role="alert">
          <div className="s-danger-alert-head">
            <Icon name="alert" />
            <p>{s.alertShort}</p>
            <SpeakButton text={s.alert} label={s.listen} />
          </div>
          <CallButton number="19" label={s.police} tone="red" />
          <CallButton number="8350" label={s.women} tone="green" />
        </div>
      )}

      <div className="s-danger-nav">
        <button type="button" className="s-danger-back" onClick={goBack} aria-label={s.back}>
          <Icon name="back" />
        </button>
        <div className="s-danger-dots" role="img" aria-label={`${step + 1} / ${FACTORS.length}`}>
          {FACTORS.map((f, i) => (
            <span key={f.id} className={`s-danger-dot${i === step ? ' is-current' : ''}${answers[f.id] ? ' is-done' : ''}`} />
          ))}
        </div>
      </div>

      <div className="s-danger-question">
        <h2 ref={headingRef} tabIndex={-1} aria-label={`${s.progress} ${step + 1} / ${FACTORS.length}. ${s.q[factor.id]}`}>
          {s.q[factor.id]}
        </h2>
        <SpeakButton text={s.q[factor.id]} label={s.listen} />
      </div>

      <div className="s-danger-answers">
        {ANSWERS.map((a) => (
          <button
            key={a.value}
            type="button"
            className={`s-danger-answer s-tone-${a.tone}`}
            aria-pressed={current === a.value}
            onClick={() => answer(a.value)}
          >
            <span className="s-danger-answer-badge">
              <Icon name={a.icon} />
            </span>
            {s[a.value]}
          </button>
        ))}
      </div>
    </div>
  )
}
