/**
 * Ocean Abyss homebrew species. The campaign docs describe naga and kitsune only as lore, so these
 * traits are a DRAFT for the GM to confirm or change in the content editor.
 */
import type { ContentPack } from './types';

const DRAFT = 'Draft traits: confirm with your GM. The GM can change them in Content.';

export const OCEAN_ABYSS: ContentPack = {
  id: 'oceanAbyss',
  name: 'Ocean Abyss',
  version: 1,
  credit: 'Ocean Abyss homebrew (draft species traits)',
  classes: [],
  subclasses: [],
  backgrounds: [],
  feats: [],
  spells: [],
  species: [
    {
      id: 'naga',
      name: 'Naga',
      source: 'oceanAbyss',
      summary: `Elves fused with snakes, lizards and fish by Progenitus; masters of the deep city of Jondra. ${DRAFT}`,
      tr: { name: 'Naga', summary: `Progenitus’un yılan, kertenkele ve balıkla kaynaştırdığı elfler; derin şehir Jondra’nın efendileri. Taslak özellikler: GM’inle doğrula.` },
      creatureType: 'Humanoid',
      sizes: ['medium'],
      speed: 30,
      features: [
        { id: 'amphibious', name: 'Amphibious', level: 1, text: 'You can breathe air and water, and you have a Swim Speed equal to your Speed.', grants: { senses: ['Swim Speed 30 ft', 'Breathes water'] } },
        { id: 'darkvision', name: 'Darkvision', level: 1, text: 'Darkvision with a range of 60 feet (the deep is dark).', grants: { darkvision: 60 } },
        { id: 'serpent-blood', name: 'Serpent Blood', level: 1, text: 'You have Resistance to Poison damage and Advantage on saving throws to avoid or end the Poisoned condition.', grants: { resistances: ['poison'] } },
        { id: 'elven-remnant', name: 'Elven Remnant', level: 1, text: 'You have Advantage on saving throws to avoid or end the Charmed condition.' },
        { id: 'naga-faith', name: 'Tide Devotion (table rule)', level: 1, text: 'Ocean Abyss table rule: a naga Paladin uses Wisdom instead of Charisma for its spells.' },
      ],
    },
    {
      id: 'kitsune',
      name: 'Kitsune',
      source: 'oceanAbyss',
      summary: `Fox-folk shaped by Progenitus: quick, sharp-eared and touched by illusion magic. ${DRAFT}`,
      tr: { name: 'Kitsune', summary: `Progenitus’un biçimlendirdiği tilki halkı: çevik, keskin kulaklı ve yanılsama büyüsüne yatkın. Taslak özellikler: GM’inle doğrula.` },
      creatureType: 'Humanoid',
      sizes: ['small', 'medium'],
      speed: 35,
      features: [
        { id: 'darkvision', name: 'Darkvision', level: 1, text: 'Darkvision with a range of 60 feet.', grants: { darkvision: 60 } },
        { id: 'fox-senses', name: 'Fox Senses', level: 1, text: 'You have proficiency in Perception.', grants: { skills: ['perception'] } },
        { id: 'fox-magic', name: 'Fox Magic', level: 1, text: 'You know Minor Illusion. Charisma is your spellcasting ability for it.', grants: { spells: [{ id: 'minor-illusion', ability: 'cha' }] } },
        {
          id: 'fox-magic-3',
          name: 'Fox Magic: Disguise Self',
          level: 3,
          text: 'You always have Disguise Self prepared and can cast it once without a spell slot per Long Rest.',
          grants: { spells: [{ id: 'disguise-self', ability: 'cha' }] },
        },
        {
          id: 'fox-magic-5',
          name: 'Fox Magic: Invisibility',
          level: 5,
          text: 'You always have Invisibility prepared and can cast it once without a spell slot per Long Rest.',
          grants: { spells: [{ id: 'invisibility', ability: 'cha' }] },
        },
      ],
    },
  ],
};
