/**
 * Optional Ranger features from "Ranger [Remastered] 5.24e" by Sax (Homebrewery), the version the
 * Ocean Abyss table prefers. Each one is an optional class feature: a player who turns optional
 * features on gets it in place of the official feature it replaces, and can decline any of them.
 *
 * Summarised in our own words from the table's Ranger book.
 */
import type { ContentPack, OptionalFeatureDef } from './types';

const SOURCE = 'saxRanger';
const base = { source: SOURCE, classId: 'ranger' } as const;

export const SAX_RANGER_FEATURES: OptionalFeatureDef[] = [
  {
    ...base,
    id: 'sax-ranger-spell-list',
    name: 'Remastered Spell List',
    level: 1,
    text: 'Find Familiar is a Ranger spell for you.',
    tr: { name: 'Yeniden Düzenlenmiş Büyü Listesi', text: 'Find Familiar senin için bir Korucu (Ranger) büyüsüdür.' },
    grants: { listSpells: ['find-familiar'] },
  },
  {
    ...base,
    id: 'sax-favored-enemy',
    name: 'Favored Enemy (Remastered)',
    level: 1,
    replaces: ['favored-enemy'],
    uses: { count: 'col:favored-enemy', recharge: 'long' },
    text: "You always have Hunter's Mark prepared and can cast it without a spell slot a number of times shown in the Favored Enemy column, regaining all uses on a Long Rest. When you cast it this way, you can skip Concentration: it then lasts 1 minute and ends early if you cast Hunter's Mark again.",
    tr: {
      name: 'Gözde Düşman (Favored Enemy, Yeniden Düzenlenmiş)',
      text: "Hunter's Mark her zaman hazırdır; Gözde Düşman sütunundaki sayı kadar büyü yuvası harcamadan yapabilirsin, Uzun Dinlenmede (Long Rest) hepsi geri gelir. Bu şekilde yaptığında Konsantrasyon (Concentration) gerekmeyebilir: o zaman 1 dakika sürer ve Hunter's Mark'ı yeniden yaparsan erken biter.",
    },
    grants: { spells: [{ id: 'hunters-mark', free: 'feature', skipConcentration: true }] },
  },
  {
    ...base,
    id: 'sax-natures-veil',
    name: "Nature's Veil (Remastered)",
    level: 5,
    uses: { count: 1, recharge: 'long' },
    text: 'You always have Pass without Trace prepared, and you can cast it once without a spell slot, regaining this use on a Long Rest.',
    tr: { name: "Doğanın Örtüsü (Nature's Veil, Yeniden Düzenlenmiş)", text: 'Pass without Trace her zaman hazırdır ve bir kez büyü yuvası harcamadan yapabilirsin; Uzun Dinlenmede geri gelir.' },
    grants: { spells: [{ id: 'pass-without-trace', free: 'feature' }] },
  },
  {
    ...base,
    id: 'sax-keen-rover',
    name: 'Keen Rover',
    level: 6,
    replaces: ['roving'],
    text: 'While you are not wearing Heavy armor, your Speed increases by 10 feet. You have a Climb Speed and a Swim Speed equal to your Speed, and Advantage on Initiative rolls.',
    tr: { name: 'Keskin Gezgin (Keen Rover)', text: 'Ağır (Heavy) zırh giymiyorken Hızın 10 fit artar. Hızına eşit Tırmanma ve Yüzme Hızın olur ve İnisiyatif (Initiative) zarlarında Avantajın (Advantage) vardır.' },
    grants: {
      senses: ['Climb Speed = Speed', 'Swim Speed = Speed'],
      mods: [
        { target: 'speed', value: 10, when: 'noHeavyArmor' },
        { target: 'initiative', value: 0, advantage: true },
      ],
    },
  },
  {
    ...base,
    id: 'sax-reflexive-hunter',
    name: 'Reflexive Hunter',
    level: 9,
    activation: 'reaction',
    text: "When a creature marked by your Hunter's Mark drops to 0 Hit Points, you can take a Reaction to move the mark to another creature you can see within 90 feet.",
    tr: { name: 'Refleksli Avcı (Reflexive Hunter)', text: "Hunter's Mark ile işaretlediğin bir yaratık 0 Can Puanına düştüğünde, Tepki (Reaction) kullanarak işareti 90 fit içinde gördüğün başka bir yaratığa taşıyabilirsin." },
  },
  {
    ...base,
    id: 'sax-tireless',
    roll: { dice: '{level}', kind: 'temp' },
    name: 'Tireless (Remastered)',
    level: 10,
    replaces: ['tireless'],
    activation: 'bonus',
    uses: { count: 'mod:wis', recharge: 'long' },
    text: 'As a Bonus Action, gain Temporary Hit Points equal to your Ranger level and move up to half your Speed without provoking Opportunity Attacks. Uses equal to your Wisdom modifier (minimum 1) per Long Rest. Whenever you finish a Short Rest, your Exhaustion level, if any, drops by 1 and you regain one spent Favored Enemy use.',
    tr: {
      name: 'Yorulmaz (Tireless, Yeniden Düzenlenmiş)',
      text: 'Bonus Eylem (Bonus Action) olarak Korucu seviyene eşit Geçici Can kazanır ve Fırsat Saldırısı (Opportunity Attack) tetiklemeden Hızının yarısı kadar hareket edersin. Uzun Dinlenme başına Bilgelik (Wisdom) değiştiricin kadar (en az 1) kullanım. Her Kısa Dinlenmeden sonra Bitkinlik (Exhaustion) seviyen 1 azalır ve harcanmış bir Gözde Düşman kullanımını geri alırsın.',
    },
  },
  {
    ...base,
    id: 'sax-resilient-hunter',
    name: 'Resilient Hunter',
    level: 13,
    replaces: ['relentless-hunter'],
    text: 'You gain proficiency in Constitution saving throws.',
    tr: { name: 'Dayanıklı Avcı (Resilient Hunter)', text: 'Anayasa (Constitution) kurtarma zarlarında yeterlilik kazanırsın.' },
    grants: { saves: ['con'] },
  },
  {
    ...base,
    id: 'sax-hide-in-plain-sight',
    name: 'Hide in Plain Sight',
    level: 14,
    replaces: ['natures-veil'],
    activation: 'bonus',
    uses: { count: 'mod:wis', recharge: 'long' },
    text: 'As a Bonus Action, become Invisible until the end of your next turn. Uses equal to your Wisdom modifier (minimum 1) per Long Rest. (The official Nature\'s Veil under a new name.)',
    tr: { name: 'Göz Önünde Saklanma (Hide in Plain Sight)', text: 'Bonus Eylem olarak bir sonraki turunun sonuna kadar Görünmez (Invisible) olursun. Uzun Dinlenme başına Bilgelik değiştiricin kadar (en az 1) kullanım.' },
  },
  {
    ...base,
    id: 'sax-master-of-the-hunt',
    name: 'Master of the Hunt',
    level: 20,
    replaces: ['foe-slayer'],
    text: "Your Hunter's Mark damage die is a d10 instead of a d6. While a creature is marked by your Hunter's Mark, you can make one extra attack against it when you take the Attack action.",
    tr: { name: 'Avın Ustası (Master of the Hunt)', text: "Hunter's Mark hasar zarın d6 yerine d10 olur. Bir yaratık Hunter's Mark ile işaretliyken, Saldırı (Attack) eylemi yaptığında ona karşı bir ek saldırı yapabilirsin." },
  },
];

export const SAX_RANGER_PACK: ContentPack = {
  id: SOURCE,
  name: 'Ranger [Remastered] (Sax)',
  version: 1,
  credit: 'Optional Ranger features based on "Ranger [Remastered] 5.24e" by Sax (Homebrewery), summarised in our own words.',
  classes: [],
  subclasses: [],
  species: [],
  backgrounds: [],
  feats: [],
  spells: [],
  items: [],
  optionalFeatures: SAX_RANGER_FEATURES,
};
