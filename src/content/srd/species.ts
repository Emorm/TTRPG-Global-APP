/** The nine species of the SRD 5.2.1, summarised in our own words. */
import type { ChoiceDef, OptionDef, SpeciesDef } from '../types';

/** Lineage spells use one of these as their spellcasting ability (the player's pick). */
const SPELL_ABILITY: ChoiceDef = {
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
};

const LEGACY_CAST = 'You always have it prepared and can cast it once without a spell slot, regaining that use on a Long Rest; you can also cast it with spell slots.';

/** One lineage option: a cantrip at level 1, spells at levels 3 and 5. */
function lineage(id: string, name: string, text: string, cantrip: string, spell3: string, spell5: string, extra: Partial<OptionDef> = {}): OptionDef {
  return {
    id,
    name,
    text: `${text} Level 3: ${spell3}. Level 5: ${spell5}.`,
    ...extra,
    grants: { ...extra.grants, spells: [{ id: cantrip }, ...(extra.grants?.spells ?? [])] },
    features: [
      { id: `${id}-3`, name: `${name}: level 3 spell`, level: 3, text: `${titleOf(spell3)}. ${LEGACY_CAST}`, grants: { spells: [{ id: spell3 }] } },
      { id: `${id}-5`, name: `${name}: level 5 spell`, level: 5, text: `${titleOf(spell5)}. ${LEGACY_CAST}`, grants: { spells: [{ id: spell5 }] } },
    ],
  };
}

function titleOf(spellId: string): string {
  return spellId
    .split('-')
    .map((p) => (p === 'of' || p === 'and' ? p : p[0].toUpperCase() + p.slice(1)))
    .join(' ');
}

const DRAGONS: [string, string, string][] = [
  ['black', 'Black', 'acid'],
  ['blue', 'Blue', 'lightning'],
  ['brass', 'Brass', 'fire'],
  ['bronze', 'Bronze', 'lightning'],
  ['copper', 'Copper', 'acid'],
  ['gold', 'Gold', 'fire'],
  ['green', 'Green', 'poison'],
  ['red', 'Red', 'fire'],
  ['silver', 'Silver', 'cold'],
  ['white', 'White', 'cold'],
];

export const SRD_SPECIES: SpeciesDef[] = [
  {
    id: 'dragonborn',
    name: 'Dragonborn',
    source: 'srd',
    tags: ['damage', 'movement'],
    summary: 'Descendants of dragons, with a breath weapon and resistance tied to their draconic ancestor.',
    tr: { name: 'Ejderdoğan (Dragonborn)', summary: 'Ejderhaların soyundan gelir; atalarına bağlı bir nefes silahı ve direnci vardır.' },
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'draconic-ancestry',
        name: 'Draconic Ancestry',
        level: 1,
        text: 'Choose the kind of dragon you descend from. It sets the damage type of your Breath Weapon and Damage Resistance.',
        choices: [
          {
            id: 'dragon',
            kind: 'option',
            count: 1,
            label: 'Dragon ancestor',
            tr: { label: 'Ejderha atası' },
            options: DRAGONS.map(([id, name, type]) => ({
              id,
              name: `${name} (${type[0].toUpperCase()}${type.slice(1)})`,
              text: `Your Breath Weapon deals ${type} damage and you have Resistance to ${type} damage.`,
              grants: { resistances: [type as 'acid' | 'lightning' | 'fire' | 'poison' | 'cold'] },
            })),
          },
        ],
      },
      {
        id: 'breath-weapon',
        name: 'Breath Weapon',
        level: 1,
        activation: 'action',
        uses: { count: 'pb', recharge: 'long' },
        roll: { dice: '{at:1=1d10,5=2d10,11=3d10,17=4d10}', kind: 'damage', label: 'Ancestry type (DEX save, half on success)' },
        text: 'When you take the Attack action, replace one attack with an exhalation in a 15-foot Cone or a 30-foot Line 5 feet wide. Each creature there makes a DEX save (DC 8 + CON modifier + Proficiency Bonus), taking 1d10 damage of your ancestry type on a failure or half on a success. The damage becomes 2d10 at level 5, 3d10 at 11 and 4d10 at 17.',
      },
      { id: 'damage-resistance', name: 'Damage Resistance', level: 1, text: 'You have Resistance to the damage type of your Draconic Ancestry.' },
      { id: 'darkvision', name: 'Darkvision', level: 1, text: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.', grants: { darkvision: 60 } },
      {
        id: 'draconic-flight',
        name: 'Draconic Flight',
        level: 5,
        activation: 'bonus',
        uses: { count: 1, recharge: 'long' },
        text: 'As a Bonus Action, sprout spectral wings for 10 minutes, gaining a Fly Speed equal to your Speed.',
      },
    ],
  },
  {
    id: 'dwarf',
    name: 'Dwarf',
    source: 'srd',
    tags: ['defense'],
    summary: 'Tough folk of stone and forge: long darkvision, poison resistance and extra hit points.',
    tr: { name: 'Cüce (Dwarf)', summary: 'Taşın ve demirhanenin dayanıklı halkı: uzun karanlık görüş, zehir direnci ve fazladan can.' },
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'darkvision', name: 'Darkvision', level: 1, text: 'Darkvision with a range of 120 feet.', grants: { darkvision: 120 } },
      {
        id: 'dwarven-resilience',
        name: 'Dwarven Resilience',
        level: 1,
        text: 'You have Resistance to Poison damage and Advantage on saving throws to avoid or end the Poisoned condition.',
        grants: { resistances: ['poison'] },
      },
      { id: 'dwarven-toughness', name: 'Dwarven Toughness', level: 1, text: 'Your Hit Point maximum increases by 1, and by 1 again every time you gain a level.', grants: { hpPerLevel: 1 } },
      {
        id: 'stonecunning',
        name: 'Stonecunning',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'long' },
        text: 'As a Bonus Action, gain Tremorsense with a range of 60 feet for 10 minutes. You must be on or touching a stone surface for it to work.',
      },
    ],
  },
  {
    id: 'elf',
    name: 'Elf',
    source: 'srd',
    summary: 'Long-lived fey-touched people who trance instead of sleeping; choose a Drow, High Elf or Wood Elf lineage.',
    tr: { name: 'Elf', summary: 'Uyumak yerine transa giren, uzun ömürlü periyle bağlı halk; Drow, Yüce Elf veya Orman Elfi soyunu seç.' },
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      { id: 'darkvision', name: 'Darkvision', level: 1, text: 'Darkvision with a range of 60 feet.', grants: { darkvision: 60 } },
      {
        id: 'elven-lineage',
        name: 'Elven Lineage',
        level: 1,
        text: 'Choose a lineage. It gives you a cantrip at level 1 and more spells at levels 3 and 5.',
        choices: [
          {
            id: 'lineage',
            kind: 'option',
            count: 1,
            label: 'Lineage',
            tr: { label: 'Soy' },
            options: [
              lineage('drow', 'Drow', 'Your Darkvision becomes 120 feet. You know Dancing Lights.', 'dancing-lights', 'faerie-fire', 'darkness', {
                grants: { darkvision: 120 },
              }),
              lineage('high-elf', 'High Elf', 'You know Prestidigitation; you can swap it for another Wizard cantrip after a Long Rest.', 'prestidigitation', 'detect-magic', 'misty-step'),
              lineage('wood-elf', 'Wood Elf', 'Your Speed becomes 35 feet. You know Druidcraft.', 'druidcraft', 'longstrider', 'pass-without-trace', { grants: { speed: 5 } }),
              lineage('lorwyn-elf', 'Lorwyn Elf', 'Elves of Lorwyn (Lorwyn: First Light). You know Thorn Whip; you can swap it for another Druid cantrip after a Long Rest.', 'thorn-whip', 'command', 'silence', {
                source: 'lorwyn',
              }),
              lineage('shadowmoor-elf', 'Shadowmoor Elf', 'Elves of Shadowmoor (Lorwyn: First Light). Your Darkvision becomes 120 feet. You know Starry Wisp.', 'starry-wisp', 'heroism', 'gentle-repose', {
                source: 'lorwyn',
                grants: { darkvision: 120 },
              }),
            ],
          },
          SPELL_ABILITY,
        ],
      },
      { id: 'fey-ancestry', name: 'Fey Ancestry', level: 1, text: 'You have Advantage on saving throws to avoid or end the Charmed condition.' },
      {
        id: 'keen-senses',
        name: 'Keen Senses',
        level: 1,
        text: 'You gain proficiency in Insight, Perception or Survival.',
        choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['insight', 'perception', 'survival'] }],
      },
      { id: 'trance', name: 'Trance', level: 1, text: "You don't need to sleep, and magic can't put you to sleep. You can finish a Long Rest in 4 hours of trance-like meditation, staying conscious." },
    ],
  },
  {
    id: 'gnome',
    name: 'Gnome',
    source: 'srd',
    summary: 'Small, clever and magical, with Advantage on mental saving throws; choose a Forest or Rock Gnome lineage.',
    tr: { name: 'Gnom (Gnome)', summary: 'Küçük, zeki ve büyülü; zihinsel kurtarma zarlarında Avantajlı. Orman veya Kaya Gnomu soyunu seç.' },
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      { id: 'darkvision', name: 'Darkvision', level: 1, text: 'Darkvision with a range of 60 feet.', grants: { darkvision: 60 } },
      { id: 'gnomish-cunning', name: 'Gnomish Cunning', level: 1, text: 'You have Advantage on Intelligence, Wisdom and Charisma saving throws.', grants: { mods: [{ target: 'save', ability: ['int', 'wis', 'cha'], value: 0, advantage: true }] } },
      {
        id: 'gnomish-lineage',
        name: 'Gnomish Lineage',
        level: 1,
        text: 'Choose a lineage.',
        choices: [
          {
            id: 'lineage',
            kind: 'option',
            count: 1,
            label: 'Lineage',
            tr: { label: 'Soy' },
            options: [
              {
                id: 'forest',
                name: 'Forest Gnome',
                text: 'You know Minor Illusion. You always have Speak with Animals prepared and can cast it without a spell slot a number of times equal to your Proficiency Bonus per Long Rest.',
                grants: { spells: [{ id: 'minor-illusion' }, { id: 'speak-with-animals', free: 'pb' }] },
              },
              {
                id: 'rock',
                name: 'Rock Gnome',
                text: 'You know Mending and Prestidigitation. You can spend 10 minutes casting Prestidigitation to build a Tiny clockwork device (AC 5, 1 HP) that makes one Prestidigitation effect; you can have up to three at once.',
                grants: { spells: [{ id: 'mending' }, { id: 'prestidigitation' }] },
              },
            ],
          },
          SPELL_ABILITY,
        ],
      },
    ],
  },
  {
    id: 'goliath',
    name: 'Goliath',
    source: 'srd',
    tags: ['damage'],
    summary: 'Towering kin of giants with a giant ancestry boon, a powerful build and, from level 5, the power to grow Large.',
    tr: { name: 'Goliath', summary: 'Devlerin uzun boylu akrabaları: dev soyu lütfu, güçlü yapı ve 5. seviyeden itibaren Büyük boyuta çıkma.' },
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 35,
    features: [
      {
        id: 'giant-ancestry',
        name: 'Giant Ancestry',
        level: 1,
        uses: { count: 'pb', recharge: 'long' },
        text: 'Choose a supernatural boon from your giant ancestor. You can use it a number of times equal to your Proficiency Bonus per Long Rest.',
        choices: [
          {
            id: 'giant',
            kind: 'option',
            count: 1,
            label: 'Giant ancestor',
            tr: { label: 'Dev atası' },
            options: [
              { id: 'cloud', name: "Cloud's Jaunt", activation: 'bonus', cost: { feature: 'giant-ancestry' }, text: 'Bonus Action: teleport up to 30 feet to an unoccupied space you can see.' },
              { id: 'fire', name: "Fire's Burn", cost: { feature: 'giant-ancestry' }, roll: { dice: '1d10', kind: 'damage', label: 'Fire', onHit: { spends: true, name: "Fire's Burn" } }, text: 'When you hit with an attack roll and deal damage, deal an extra 1d10 Fire damage.' },
              { id: 'frost', name: "Frost's Chill", cost: { feature: 'giant-ancestry' }, roll: { dice: '1d6', kind: 'damage', label: 'Cold', onHit: { spends: true, name: "Frost's Chill" } }, text: 'When you hit with an attack roll and deal damage, deal an extra 1d6 Cold damage and reduce the target’s Speed by 10 feet until the start of your next turn.' },
              { id: 'hill', name: "Hill's Tumble", cost: { feature: 'giant-ancestry' }, text: 'When you hit a Large or smaller creature with an attack roll and deal damage, you can give it the Prone condition.' },
              { id: 'stone', name: "Stone's Endurance", activation: 'reaction', cost: { feature: 'giant-ancestry' }, roll: { dice: '1d12+{mod:con}', kind: 'other', label: 'Damage reduced' }, text: 'Reaction when you take damage: roll 1d12, add your CON modifier, and reduce the damage by the total.' },
              { id: 'storm', name: "Storm's Thunder", activation: 'reaction', cost: { feature: 'giant-ancestry' }, roll: { dice: '1d8', kind: 'damage', label: 'Thunder' }, text: 'Reaction when a creature within 60 feet damages you: deal 1d8 Thunder damage to it.' },
            ],
          },
        ],
      },
      {
        id: 'large-form',
        name: 'Large Form',
        level: 5,
        activation: 'bonus',
        uses: { count: 1, recharge: 'long' },
        text: 'As a Bonus Action, become Large for 10 minutes if there is room: Advantage on Strength checks and +10 feet of Speed.',
      },
      { id: 'powerful-build', name: 'Powerful Build', level: 1, text: 'You have Advantage on checks to end the Grappled condition, and you count as one size larger for carrying capacity.' },
    ],
  },
  {
    id: 'halfling',
    name: 'Halfling',
    source: 'srd',
    summary: 'Small, brave and lucky: reroll natural 1s and slip past bigger creatures.',
    tr: { name: 'Buçukluk (Halfling)', summary: 'Küçük, cesur ve şanslı: doğal 1’leri yeniden atar, büyük yaratıkların arasından sıyrılır.' },
    creatureType: 'Humanoid',
    sizes: ['small'],
    speed: 30,
    features: [
      { id: 'brave', name: 'Brave', level: 1, text: 'You have Advantage on saving throws to avoid or end the Frightened condition.' },
      { id: 'halfling-nimbleness', name: 'Halfling Nimbleness', level: 1, text: 'You can move through the space of any creature that is a size larger than you, but you can’t stop there.' },
      { id: 'luck', name: 'Luck', level: 1, text: 'When you roll a 1 on the d20 of a D20 Test, you can reroll the die and must use the new roll.' },
      { id: 'naturally-stealthy', name: 'Naturally Stealthy', level: 1, text: 'You can take the Hide action even when only obscured by a creature that is at least one size larger than you.' },
    ],
  },
  {
    id: 'human',
    name: 'Human',
    source: 'srd',
    summary: 'Adaptable and ambitious: an extra skill, an extra Origin feat and Heroic Inspiration every day.',
    tr: { name: 'İnsan (Human)', summary: 'Uyumlu ve hırslı: fazladan bir beceri, fazladan bir Köken yeteneği ve her gün Kahramanca İlham.' },
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      { id: 'resourceful', name: 'Resourceful', level: 1, text: 'You gain Heroic Inspiration whenever you finish a Long Rest.' },
      { id: 'skillful', name: 'Skillful', level: 1, text: 'You gain proficiency in one skill of your choice.', choices: [{ id: 'skill', kind: 'skill', count: 1 }] },
      {
        id: 'versatile',
        name: 'Versatile',
        level: 1,
        text: 'You gain an Origin feat of your choice.',
        choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['origin'] }],
      },
    ],
  },
  {
    id: 'orc',
    name: 'Orc',
    source: 'srd',
    tags: ['movement'],
    summary: 'Fierce and enduring: dash in a burst of adrenaline and refuse to fall once per day.',
    tr: { name: 'Ork (Orc)', summary: 'Vahşi ve dayanıklı: adrenalinle atılır, günde bir kez düşmeyi reddeder.' },
    creatureType: 'Humanoid',
    sizes: ['medium'],
    speed: 30,
    features: [
      {
        id: 'adrenaline-rush',
        name: 'Adrenaline Rush',
        level: 1,
        activation: 'bonus',
        uses: { count: 'pb', recharge: 'short' },
        roll: { dice: '{pb}', kind: 'temp' },
        text: 'Take the Dash action as a Bonus Action. When you do, gain Temporary Hit Points equal to your Proficiency Bonus.',
      },
      { id: 'darkvision', name: 'Darkvision', level: 1, text: 'Darkvision with a range of 120 feet.', grants: { darkvision: 120 } },
      {
        id: 'relentless-endurance',
        name: 'Relentless Endurance',
        level: 1,
        uses: { count: 1, recharge: 'long' },
        text: 'When you are reduced to 0 Hit Points but not killed outright, you can drop to 1 Hit Point instead.',
      },
    ],
  },
  {
    id: 'tiefling',
    name: 'Tiefling',
    source: 'srd',
    summary: 'Touched by the Lower Planes: a fiendish legacy grants resistance and spells.',
    tr: { name: 'Tiefling', summary: 'Alt Düzlemlerin dokunuşu: iblis mirası direnç ve büyüler verir.' },
    creatureType: 'Humanoid',
    sizes: ['small', 'medium'],
    speed: 30,
    features: [
      { id: 'darkvision', name: 'Darkvision', level: 1, text: 'Darkvision with a range of 60 feet.', grants: { darkvision: 60 } },
      {
        id: 'fiendish-legacy',
        name: 'Fiendish Legacy',
        level: 1,
        text: 'Choose a legacy. It gives you a resistance and a cantrip at level 1, and more spells at levels 3 and 5.',
        choices: [
          {
            id: 'legacy',
            kind: 'option',
            count: 1,
            label: 'Legacy',
            tr: { label: 'Miras' },
            options: [
              lineage('abyssal', 'Abyssal', 'Resistance to Poison damage. You know Poison Spray.', 'poison-spray', 'ray-of-sickness', 'hold-person', { grants: { resistances: ['poison'] } }),
              lineage('chthonic', 'Chthonic', 'Resistance to Necrotic damage. You know Chill Touch.', 'chill-touch', 'false-life', 'ray-of-enfeeblement', { grants: { resistances: ['necrotic'] } }),
              lineage('infernal', 'Infernal', 'Resistance to Fire damage. You know Fire Bolt.', 'fire-bolt', 'hellish-rebuke', 'darkness', { grants: { resistances: ['fire'] } }),
            ],
          },
          SPELL_ABILITY,
        ],
      },
      {
        id: 'otherworldly-presence',
        name: 'Otherworldly Presence',
        level: 1,
        text: 'You know Thaumaturgy, using the spellcasting ability you chose for Fiendish Legacy.',
        grants: { spells: [{ id: 'thaumaturgy' }] },
      },
    ],
  },
];
