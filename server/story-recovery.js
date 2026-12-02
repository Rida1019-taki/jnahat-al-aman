import { createHash, randomInt } from 'node:crypto'
import { STORY_RECOVERY_WORD_COUNT } from '../src/lib/hub.js'
import { HttpError } from './http.js'

const fold = (text) => text.normalize('NFKD').toLowerCase().replace(/[\p{M}\u0640]/gu, '')

function vocabulary(text) {
  const words = text.trim().split(/\s+/u)
  const unique = new Set(words.map(fold))
  if (unique.size < 128 || unique.size !== words.length) throw new Error('Invalid story recovery vocabulary')
  return words
}

// Nine independent draws from at least 128 distinct words give at least 63 random bits.
const lists = {
  ar: vocabulary(`
    مشمش لوز أناناس موز كرز حامض تمر تين فراولة بطيخ توت جوز زيتون خوخ إجاص تفاح
    حبق قرفة جزر كمون دقيق فول خبز بذرة نعناع عسل شعير ملح فلفل أرز زعفران زعتر
    شجرة غصن صبار عرعر ورقة زهرة غابة عشب كرمة طحلب نخلة بتلة صنوبر جذر وردة ياسمين
    فجر نسيم سماء كثيب نجمة نهر حصاة جزيرة بحيرة قمر بحر سحابة شاطئ مطر رمل شمس
    نحلة نسر حمار حوت بطة قط حصان حمامة دلفين بومة أرنب أسد غزال طاووس سلحفاة زرافة
    لوح إناء صحن فرشاة طوبة إطار دفتر كرسي مفتاح صندوق حبل طبشور قلم حجر مصباح كتاب
    خاتم مكنسة مقعد علبة زر جرس كأس قرص غطاء وشاح تنورة منديل سلة لؤلؤة ثوب شريط
    قوس قارب سلك طريق برج تل درج نافورة محطة حديقة طاحونة منارة جسر ميناء سقف شراع`),
  fr: vocabulary(`
    abricot amande ananas banane cerise citron datte figue fraise melon mûre noix olive pêche poire pomme
    basilic cannelle carotte cumin farine fève galette graine menthe miel orge pain poivre riz safran thym
    arbre branche cactus cèdre feuille fleur forêt herbe liane mousse palmier pétale pin racine rose tulipe
    aube brise ciel dune étoile fleuve galet île lac lune mer nuage plage pluie sable soleil
    abeille aigle âne baleine canard chat cheval colombe dauphin hibou lapin lion loutre paon tortue zèbre
    ardoise bocal bol brosse brique cadre cahier chaise clé coffre corde craie crayon dé lampe livre
    bague balai banc boîte bouton cloche coupe disque drap écharpe jupe nappe panier perle robe ruban
    arc bateau câble chemin clocher colline escalier fontaine gare jardin moulin phare pont port toit voile`),
  en: vocabulary(`
    apricot almond apple banana cherry coconut date fig grape lemon melon olive peach pear plum walnut
    basil barley bean bread carrot cinnamon clover cumin flour grain honey mint pepper rice saffron thyme
    ash bark birch branch cactus cedar elm fern flower forest grass ivy leaf moss palm root
    breeze brook cloud coast dawn dune lake moon ocean pebble rain sand sky star sun tide
    bee cat deer dove duck eagle fox goat hare horse lion otter owl seal whale zebra
    bead bell bench book bowl box brick broom brush chair chalk cord desk key lamp pencil
    apron badge bag basket belt blanket boot button cape cloth coat hat ribbon rug scarf sock
    arch boat bridge canal cave field gate harbor hill island meadow orchard path pier roof sail`),
}

export function storyRecoveryHash(value) {
  if (typeof value !== 'string' || value.length > 512) return null
  const words = fold(value).trim().split(/\s+/u)
  if (words.length !== STORY_RECOVERY_WORD_COUNT || !words.every((w) => /^\p{L}+$/u.test(w))) return null
  return createHash('sha256').update('story-recovery-v1\0').update(words.join(' ')).digest('hex')
}

export function issueStoryPhrase(stories, lang) {
  if (typeof lang !== 'string' || !Object.hasOwn(lists, lang)) throw new HttpError(422, 'invalid_language')
  const words = lists[lang]
  let phrase, hash
  do {
    phrase = Array.from({ length: STORY_RECOVERY_WORD_COUNT }, () => words[randomInt(words.length)]).join(' ')
    hash = storyRecoveryHash(phrase)
  } while (stories.some((s) => s.recoveryHash === hash))
  return { phrase, hash }
}
