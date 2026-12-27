import type { BeastDef } from '../types';

/**
 * 2024 Monster Manual / Player's Handbook creatures for Wild Shape, Polymorph and Find Familiar
 * that the SRD 5.2.1 lacks. Numbers follow the books; every text is in our own words.
 */
export const MM2024_BEASTS: BeastDef[] = [
  {
    id: 'giant-squid', name: 'Giant Squid', source: 'mm2024', size: 'huge', type: 'Beast', cr: 6,
    ac: 12, hp: 120, hitDice: '16d12 + 16', speed: { walk: 5, swim: 80 },
    abilities: { str: 23, dex: 14, con: 12, int: 5, wis: 11, cha: 4 },
    saves: 'STR +9, DEX +5', skills: 'Perception +6',
    senses: 'Darkvision 120 ft., Passive Perception 16', habitats: ['underwater'],
    traits: [{ name: 'Water Breathing', text: 'It can breathe only underwater.' }],
    actions: [
      { name: 'Multiattack', text: 'One Bite and one Tentacle attack.' },
      { name: 'Bite', toHit: 9, damage: '4d10 + 6 Piercing', text: 'Melee, reach 5 ft.' },
      {
        name: 'Tentacle', toHit: 9, damage: '3d8 + 6 Bludgeoning',
        text: 'Melee, reach 15 ft. A Huge or smaller target is Grappled (escape DC 16) by one of its two tentacles, and the squid may drag it up to 10 feet straight toward itself.',
      },
    ],
    reactions: [
      {
        name: 'Ink Cloud (1/Day)',
        text: 'When it takes damage underwater, it squirts ink filling a 15-foot Cube centered on itself, then moves up to its Swim Speed. The Cube is Heavily Obscured for 1 minute or until a strong current clears it.',
      },
    ],
  },
  {
    id: 'slaad-tadpole', name: 'Slaad Tadpole', source: 'mm2024', size: 'tiny', type: 'Aberration', cr: 0.125,
    ac: 12, hp: 7, hitDice: '3d4', speed: { walk: 30, burrow: 10 },
    abilities: { str: 7, dex: 15, con: 10, int: 3, wis: 5, cha: 3 },
    skills: 'Stealth +4', senses: 'Darkvision 60 ft., Passive Perception 7',
    languages: "Understands Slaad but can't speak", habitats: ['planar'],
    traits: [
      { name: 'Damage Resistances', text: 'Acid, Cold, Fire, Lightning, Thunder.' },
      { name: 'Magic Resistance', text: 'Advantage on saving throws against spells and other magical effects.' },
    ],
    actions: [{ name: 'Bite', toHit: 4, damage: '1d6 + 2 Piercing', text: 'Melee, reach 5 ft.' }],
  },
];
