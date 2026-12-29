/**
 * Ocean Abyss homebrew species, from the table's species book. A few naga details are still open
 * (Swim Speed, breathing, Gorging); those use the book's suggested values and the GM can change them
 * in the content editor.
 */
import type { ContentPack } from './types';

export const OCEAN_ABYSS: ContentPack = {
  id: 'oceanAbyss',
  name: 'Ocean Abyss',
  version: 3,
  credit: 'Ocean Abyss homebrew species and table rules',
  classes: [],
  subclasses: [],
  backgrounds: [],
  feats: [],
  spells: [],
  items: [],
  species: [
    {
      id: 'naga',
      name: 'Naga',
      source: 'oceanAbyss',
      summary: 'Elves fused with snakes, lizards and fish by Progenitus; masters of the deep city of Jondra. A hard species with real weaknesses: slow on land, vulnerable to fire.',
      tr: { name: 'Naga', summary: 'Progenitus’un yılan, kertenkele ve balıkla kaynaştırdığı elfler; derin şehir Jondra’nın efendileri. Gerçek zayıflıkları olan zor bir tür: karada yavaş, ateşe karşı savunmasız.' },
      creatureType: 'Humanoid',
      sizes: ['medium'],
      speed: 20,
      features: [
        { id: 'natural-armour', name: 'Natural Armour', level: 1, text: 'While you wear no armor, your AC equals 10 + your DEX modifier + your Proficiency Bonus.', grants: { unarmoredAc: { abilities: [], pb: true } } },
        { id: 'slow-on-land', name: 'Slow on Land', level: 1, text: 'Your Speed is 20 feet, rising by 5 feet at levels 6, 11 and 16 (25, 30 and 35 feet).' },
        { id: 'slow-on-land-6', name: 'Slow on Land (level 6)', level: 6, hidden: true, text: 'Your Speed rises by 5 feet.', grants: { speed: 5 } },
        { id: 'slow-on-land-11', name: 'Slow on Land (level 11)', level: 11, hidden: true, text: 'Your Speed rises by 5 feet.', grants: { speed: 5 } },
        { id: 'slow-on-land-16', name: 'Slow on Land (level 16)', level: 16, hidden: true, text: 'Your Speed rises by 5 feet.', grants: { speed: 5 } },
        {
          id: 'swimmer',
          name: 'Swimmer',
          level: 1,
          text: 'You have a Swim Speed of 40 feet and can breathe both air and water (suggested values; your GM may change them).',
          grants: { senses: ['Swim Speed 40 ft', 'Breathes water'] },
        },
        {
          id: 'eyes-of-the-deep',
          name: 'Eyes of the Deep',
          level: 1,
          text: 'You have Darkvision 30 feet on land and 90 feet underwater.',
          grants: { darkvision: 30, senses: ['Darkvision 90 ft underwater'] },
        },
        { id: 'weak-to-fire', name: 'Weak to Fire', level: 1, text: 'You have Vulnerability to Fire damage (you take double). Resistance to Fire from any source cancels it out.', grants: { vulnerabilities: ['fire'] } },
        { id: 'venom-blood', name: 'Venom Blood', level: 1, text: 'You have Resistance to Poison damage.', grants: { resistances: ['poison'] } },
        {
          id: 'slick-body',
          name: 'Slick Body',
          level: 1,
          text: "On a wet surface, you have Advantage on Dexterity saving throws. Grease, slick ground and pools don't slow you or knock you Prone.",
        },
        {
          id: 'gorging',
          name: 'Gorging',
          level: 1,
          text: 'By eating enough you become a Large Naga Berserker: a 10-by-10-foot space (reach stays 5 feet), STR +2 and DEX −2, Grapple and Shove up to Huge, double carrying capacity; armor and mounts must suit your size. Suggested: one Medium creature eaten with a Long Rest; it lasts until a week passes without such a meal.',
        },
      ],
    },
    {
      id: 'kitsune',
      name: 'Kitsune',
      source: 'oceanAbyss',
      summary: 'Fox people made by Progenitus: curious, clever and hard to find, with foxfire illusions and a human face to hide behind.',
      tr: { name: 'Kitsune', summary: 'Progenitus’un yarattığı tilki halkı: meraklı, zeki ve bulunması zor; tilki ateşi yanılsamaları ve arkasına saklanacak bir insan yüzü vardır.' },
      creatureType: 'Humanoid',
      sizes: ['small', 'medium'],
      speed: 30,
      features: [
        { id: 'darkvision', name: 'Darkvision', level: 1, text: 'Darkvision with a range of 60 feet.', grants: { darkvision: 60 } },
        {
          id: 'fox-senses',
          name: 'Fox Senses',
          level: 1,
          text: 'You gain proficiency in Deception, Perception or Stealth.',
          choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['deception', 'perception', 'stealth'] }],
        },
        {
          id: 'foxfire-magic',
          name: 'Foxfire Magic',
          level: 1,
          text: 'You know Minor Illusion. Level 3: Disguise Self. Level 5: Invisibility.',
          grants: { spells: [{ id: 'minor-illusion' }] },
          choices: [
            {
              id: 'spell-ability',
              kind: 'option',
              count: 1,
              label: 'Spellcasting ability for these spells',
              tr: { label: 'Bu büyüler için büyü yeteneği' },
              options: [
                { id: 'int', name: 'Intelligence', text: 'Use Intelligence for these spells.', tr: { name: 'Zekâ (Intelligence)' } },
                { id: 'wis', name: 'Wisdom', text: 'Use Wisdom for these spells.', tr: { name: 'Bilgelik (Wisdom)' } },
                { id: 'cha', name: 'Charisma', text: 'Use Charisma for these spells.', tr: { name: 'Karizma (Charisma)' } },
              ],
            },
          ],
        },
        {
          id: 'foxfire-magic-3',
          name: 'Foxfire Magic: Disguise Self',
          level: 3,
          text: 'Disguise Self. Always prepared; cast it once without a spell slot per Long Rest, or with spell slots.',
          grants: { spells: [{ id: 'disguise-self' }] },
        },
        {
          id: 'foxfire-magic-5',
          name: 'Foxfire Magic: Invisibility',
          level: 5,
          text: 'Invisibility. Always prepared; cast it once without a spell slot per Long Rest, or with spell slots.',
          grants: { spells: [{ id: 'invisibility' }] },
        },
        {
          id: 'human-face',
          name: 'Human Face',
          level: 1,
          activation: 'action',
          text: 'Magic action: switch between your fox-eared form and one human form chosen at character creation. Clothing, gear and statistics stay the same.',
        },
        { id: 'tricksters-mind', name: "Trickster's Mind", level: 1, text: 'You have Advantage on saving throws to avoid or end the Charmed condition.' },
      ],
    },
  ],
  optionalFeatures: [
    {
      id: 'oa-tide-devotion',
      source: 'oceanAbyss',
      classId: 'paladin',
      name: 'Tide Devotion (Wisdom casting)',
      level: 1,
      optIn: true,
      text: 'Ocean Abyss table rule: your Paladin spells use Wisdom instead of Charisma (spell attack, save DC and prepared spells). Features that name Charisma, like Aura of Protection, still use Charisma.',
      tr: {
        name: 'Gelgit Bağlılığı (Bilgelik ile büyü)',
        text: 'Ocean Abyss masa kuralı: Paladin büyülerin Karizma (Charisma) yerine Bilgelik (Wisdom) kullanır (büyü saldırısı, kurtarma ZS’si ve hazır büyüler). Aura of Protection gibi Karizma’yı anan özellikler Karizma kullanmaya devam eder.',
      },
      grants: { spellAbility: 'wis' },
    },
  ],
};
