/**
 * 2014 subclasses for Paladin, Ranger and Rogue, adapted to the 2024 classes. Feature levels follow
 * the 2014 books. Subclasses reprinted in 2024 carry "(2014)" in the name and a "-2014" id. Oath of
 * Conquest is already in the app (subclasses-a.ts). Text is our own short summary of the rules.
 */
import type { FeatureDef, SubclassDef } from '../types';

type SpellRow = [number, [string, string][]];

/** Always-prepared subclass spells: one visible feature at the first level, hidden ones later. */
function subclassSpells(sub: string, title: string, rows: SpellRow[]): FeatureDef[] {
  const list = rows.map(([level, spells]) => `Level ${level}: ${spells.map((s) => s[1]).join(', ')}.`).join(' ');
  return rows.map(([level, spells], i) => {
    const names = spells.map((s) => s[1]);
    const joined = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    return {
      id: `${sub}-spells-${level}`,
      name: title,
      level,
      ...(i === 0
        ? { text: `You always have these spells prepared once you reach the class level shown; they don't count against your spells. ${list}` }
        : { hidden: true, text: `${joined} ${names.length > 1 ? 'are' : 'is'} always prepared.` }),
      grants: { spells: spells.map(([id]) => ({ id })) },
    };
  });
}

const TURN_RULES =
  'A turned creature spends its turns moving as far from you as it can, can\'t willingly come within 30 feet of you, can\'t take Reactions, and can only Dash or try to escape what holds it (Dodge if it has nowhere to go).';

// ---------------------------------------------------------------------------------------------
// Paladin

const ancients: SubclassDef = {
  id: 'ancients-2014',
  classId: 'paladin',
  name: 'Oath of the Ancients (2014)',
  source: 'phb2014',
  summary: 'A green knight who guards light, life and beauty with nature magic and a ward against spells (2014).',
  features: [
    ...subclassSpells('ancients', 'Oath of the Ancients Spells', [
      [3, [['ensnaring-strike', 'Ensnaring Strike'], ['speak-with-animals', 'Speak with Animals']]],
      [5, [['misty-step', 'Misty Step'], ['moonbeam', 'Moonbeam']]],
      [9, [['plant-growth', 'Plant Growth'], ['protection-from-energy', 'Protection from Energy']]],
      [13, [['ice-storm', 'Ice Storm'], ['stoneskin', 'Stoneskin']]],
      [17, [['commune-with-nature', 'Commune with Nature'], ['tree-stride', 'Tree Stride']]],
    ]),
    {
      id: 'natures-wrath',
      cost: { feature: 'channel-divinity' },
      name: "Nature's Wrath",
      level: 3,
      activation: 'action',
      text: 'Channel Divinity, action: ghostly vines reach for a creature you can see within 10 feet. It makes a STR or DEX save (its pick) or is Restrained, repeating the save at the end of each of its turns to break free.',
    },
    {
      id: 'turn-the-faithless',
      cost: { feature: 'channel-divinity' },
      name: 'Turn the Faithless',
      level: 3,
      activation: 'action',
      text: `Channel Divinity, action: each fey or fiend within 30 feet that can hear you makes a WIS save or is turned for 1 minute or until it takes damage. ${TURN_RULES} Illusions or shapechanges hiding its true form drop while it is turned.`,
    },
    {
      id: 'aura-of-warding',
      name: 'Aura of Warding',
      level: 7,
      text: 'You and friendly creatures within 10 feet of you (30 feet from Paladin level 18) have Resistance to damage from spells.',
    },
    {
      id: 'undying-sentinel',
      name: 'Undying Sentinel',
      level: 15,
      uses: { count: 1, recharge: 'long' },
      text: "When you drop to 0 HP without being killed outright, you can drop to 1 HP instead (once per Long Rest). You also don't suffer the frailties of old age and can't be aged by magic.",
    },
    {
      id: 'elder-champion',
      name: 'Elder Champion',
      level: 20,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As an action, take the shape of an ancient nature force for 1 minute: regain 10 HP at the start of each of your turns, cast Paladin spells with a 1-action casting time as a Bonus Action, and enemies within 10 feet have Disadvantage on saves against your Paladin spells and Channel Divinity. Once per Long Rest.',
    },
  ],
};

const crown: SubclassDef = {
  id: 'crown',
  classId: 'paladin',
  name: 'Oath of the Crown',
  source: 'scag2014',
  summary: 'A sworn guardian of law and civilization who draws foes to them and takes blows for allies (2014).',
  features: [
    ...subclassSpells('crown', 'Oath of the Crown Spells', [
      [3, [['command', 'Command'], ['compelled-duel', 'Compelled Duel']]],
      [5, [['warding-bond', 'Warding Bond'], ['zone-of-truth', 'Zone of Truth']]],
      [9, [['aura-of-vitality', 'Aura of Vitality'], ['spirit-guardians', 'Spirit Guardians']]],
      [13, [['banishment', 'Banishment'], ['guardian-of-faith', 'Guardian of Faith']]],
      [17, [['circle-of-power', 'Circle of Power'], ['geas', 'Geas']]],
    ]),
    {
      id: 'champion-challenge',
      cost: { feature: 'channel-divinity' },
      name: 'Champion Challenge',
      level: 3,
      activation: 'bonus',
      text: "Channel Divinity, Bonus Action: each creature of your choice you can see within 30 feet makes a WIS save. On a failure it can't willingly move more than 30 feet away from you; this ends if you are Incapacitated or die, or it ends up more than 30 feet away.",
    },
    {
      id: 'turn-the-tide',
      cost: { feature: 'channel-divinity' }, roll: { dice: '1d6+{mod:cha}', kind: 'heal' },
      name: 'Turn the Tide',
      level: 3,
      activation: 'bonus',
      text: 'Channel Divinity, Bonus Action: each creature of your choice within 30 feet that can hear you and is at half its HP or less regains 1d6 + your CHA modifier (min 1) HP.',
    },
    {
      id: 'divine-allegiance',
      name: 'Divine Allegiance',
      level: 7,
      activation: 'reaction',
      text: "When a creature within 5 feet of you takes damage, you can use your Reaction to take that damage in its place. The damage you take can't be reduced or prevented.",
    },
    {
      id: 'unyielding-saint',
      name: 'Unyielding Saint',
      level: 15,
      grants: { mods: [{ target: 'save', value: 0, advantage: true, vs: 'paralyzed' }] },
      text: 'You have Advantage on saves to avoid being Paralyzed or Stunned.',
    },
    {
      id: 'exalted-champion',
      name: 'Exalted Champion',
      level: 20,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As an action, for 1 hour: you resist Bludgeoning, Piercing and Slashing damage from nonmagical weapons, and you and allies within 30 feet have Advantage on WIS saves, and those allies have Advantage on Death Saving Throws. Ends early if you are Incapacitated or die. Once per Long Rest.',
    },
  ],
};

const devotion: SubclassDef = {
  id: 'devotion-2014',
  classId: 'paladin',
  name: 'Oath of Devotion (2014)',
  source: 'phb2014',
  summary: 'The shining knight of justice and honor, with a blessed weapon and a guard against charms (2014).',
  features: [
    ...subclassSpells('devotion', 'Oath of Devotion Spells', [
      [3, [['protection-from-evil-and-good', 'Protection from Evil and Good'], ['sanctuary', 'Sanctuary']]],
      [5, [['lesser-restoration', 'Lesser Restoration'], ['zone-of-truth', 'Zone of Truth']]],
      [9, [['beacon-of-hope', 'Beacon of Hope'], ['dispel-magic', 'Dispel Magic']]],
      [13, [['freedom-of-movement', 'Freedom of Movement'], ['guardian-of-faith', 'Guardian of Faith']]],
      [17, [['commune', 'Commune'], ['flame-strike', 'Flame Strike']]],
    ]),
    {
      id: 'sacred-weapon',
      cost: { feature: 'channel-divinity' },
      name: 'Sacred Weapon',
      level: 3,
      activation: 'action',
      text: "Channel Divinity, action: for 1 minute a weapon you hold adds your CHA modifier (min +1) to its attack rolls, sheds bright light 20 feet and dim light 20 feet more, and counts as magical. It ends if you let go of the weapon, fall Unconscious, or end it as part of another action.",
    },
    {
      id: 'turn-the-unholy',
      cost: { feature: 'channel-divinity' },
      name: 'Turn the Unholy',
      level: 3,
      activation: 'action',
      text: `Channel Divinity, action: each fiend or undead within 30 feet that can see or hear you makes a WIS save or is turned for 1 minute or until it takes damage. ${TURN_RULES}`,
    },
    {
      id: 'aura-of-devotion',
      name: 'Aura of Devotion',
      level: 7,
      text: "While you are conscious, you and friendly creatures within 10 feet of you (30 feet from Paladin level 18) can't be Charmed.",
      grants: { conditionImmunities: ['charmed'] },
    },
    {
      id: 'purity-of-spirit',
      name: 'Purity of Spirit',
      level: 15,
      text: 'You are permanently under the effect of Protection from Evil and Good.',
    },
    {
      id: 'holy-nimbus',
      name: 'Holy Nimbus',
      level: 20,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '10', kind: 'damage', label: 'Radiant (enemy starting its turn in the light)' },
      text: 'As an action, radiate sunlight for 1 minute: bright light 30 feet and dim light 30 feet beyond. Enemies that start their turn in the bright light take 10 Radiant damage, and you have Advantage on saves against spells cast by fiends or undead. Once per Long Rest.',
    },
  ],
};

const glory: SubclassDef = {
  id: 'glory-2014',
  classId: 'paladin',
  name: 'Oath of Glory (2014)',
  source: 'mot2014',
  summary: 'A heroic athlete destined for legend who speeds and shields their companions (2014).',
  features: [
    ...subclassSpells('glory', 'Oath of Glory Spells', [
      [3, [['guiding-bolt', 'Guiding Bolt'], ['heroism', 'Heroism']]],
      [5, [['enhance-ability', 'Enhance Ability'], ['magic-weapon', 'Magic Weapon']]],
      [9, [['haste', 'Haste'], ['protection-from-energy', 'Protection from Energy']]],
      [13, [['compulsion', 'Compulsion'], ['freedom-of-movement', 'Freedom of Movement']]],
      [17, [['commune', 'Commune'], ['flame-strike', 'Flame Strike']]],
    ]),
    {
      id: 'peerless-athlete',
      cost: { feature: 'channel-divinity' },
      name: 'Peerless Athlete',
      level: 3,
      activation: 'bonus',
      text: 'Channel Divinity, Bonus Action: for 10 minutes you have Advantage on Strength (Athletics) and Dexterity (Acrobatics) checks, your carrying, pushing, dragging and lifting capacity doubles, and your long and high jumps go 10 feet farther (costing movement as usual).',
    },
    {
      id: 'inspiring-smite',
      cost: { feature: 'channel-divinity' }, roll: { dice: '2d8+{level}', kind: 'temp', label: 'Shared among creatures' },
      name: 'Inspiring Smite',
      level: 3,
      activation: 'bonus',
      text: 'Right after you deal Divine Smite damage, spend Channel Divinity as a Bonus Action to share 2d8 + your Paladin level Temporary Hit Points among any creatures you choose within 30 feet, yourself included.',
    },
    {
      id: 'aura-of-alacrity',
      name: 'Aura of Alacrity',
      level: 7,
      text: "Your walking Speed rises by 10 feet. While you aren't Incapacitated, an ally who starts its turn within 5 feet of you (10 feet from Paladin level 18) gains +10 feet of walking Speed until the end of that turn.",
      grants: { speed: 10 },
    },
    {
      id: 'glorious-defense',
      name: 'Glorious Defense',
      level: 15,
      activation: 'reaction',
      uses: { count: 'mod:cha', recharge: 'long' },
      text: 'When you or a creature you can see within 10 feet is hit by an attack roll, use your Reaction to add your CHA modifier (min +1) to its AC against that attack. If it then misses, you can make one weapon attack against the attacker if it is in range. Uses equal to your CHA modifier (min 1) per Long Rest.',
    },
    {
      id: 'living-legend',
      name: 'Living Legend',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, for 1 minute: you have Advantage on all Charisma checks; once on each of your turns a missed weapon attack can hit instead; and when you fail a save you can use your Reaction to reroll it, keeping the new roll. Once per Long Rest, or again by spending a level 5 spell slot.',
    },
  ],
};

const redemption: SubclassDef = {
  id: 'redemption',
  classId: 'paladin',
  name: 'Oath of Redemption',
  source: 'xge2014',
  summary: 'A peacemaker who fights only as a last resort, punishing violence and taking harm meant for others (2014).',
  features: [
    ...subclassSpells('redemption', 'Oath of Redemption Spells', [
      [3, [['sanctuary', 'Sanctuary'], ['sleep', 'Sleep']]],
      [5, [['calm-emotions', 'Calm Emotions'], ['hold-person', 'Hold Person']]],
      [9, [['counterspell', 'Counterspell'], ['hypnotic-pattern', 'Hypnotic Pattern']]],
      [13, [['resilient-sphere', 'Resilient Sphere'], ['stoneskin', 'Stoneskin']]],
      [17, [['hold-monster', 'Hold Monster'], ['wall-of-force', 'Wall of Force']]],
    ]),
    {
      id: 'emissary-of-peace',
      cost: { feature: 'channel-divinity' },
      name: 'Emissary of Peace',
      level: 3,
      activation: 'bonus',
      text: 'Channel Divinity, Bonus Action: gain a +5 bonus to Charisma (Persuasion) checks for 10 minutes.',
    },
    {
      id: 'rebuke-the-violent',
      cost: { feature: 'channel-divinity' },
      name: 'Rebuke the Violent',
      level: 3,
      activation: 'reaction',
      text: 'Channel Divinity, Reaction: right after an attacker within 30 feet damages a creature other than you with an attack, it makes a WIS save, taking Radiant damage equal to the damage it dealt on a failure, or half as much on a success.',
    },
    {
      id: 'aura-of-the-guardian',
      name: 'Aura of the Guardian',
      level: 7,
      activation: 'reaction',
      text: "When a creature within 10 feet of you (30 feet from Paladin level 18) takes damage, use your Reaction to take that damage instead. Other effects of the attack aren't moved to you, and the damage can't be reduced.",
    },
    {
      id: 'protective-spirit',
      roll: { dice: '1d6+{at:3=1,4=2,6=3,8=4,10=5,12=6,14=7,16=8,18=9,20=10}', kind: 'heal' },
      name: 'Protective Spirit',
      level: 15,
      text: "If you end your turn in combat below half your HP and aren't Incapacitated, you regain 1d6 + half your Paladin level HP.",
    },
    {
      id: 'emissary-of-redemption',
      name: 'Emissary of Redemption',
      level: 20,
      text: 'You resist all damage dealt by other creatures, and a creature that hits you with an attack takes Radiant damage equal to half the damage you take. Both benefits stop working against a creature you attack, cast a spell on or damage (other than through this feature) until you finish a Long Rest.',
    },
  ],
};

const vengeance: SubclassDef = {
  id: 'vengeance-2014',
  classId: 'paladin',
  name: 'Oath of Vengeance (2014)',
  source: 'phb2014',
  summary: 'A relentless avenger who swears enmity against the wicked and runs them down (2014).',
  features: [
    ...subclassSpells('vengeance', 'Oath of Vengeance Spells', [
      [3, [['bane', 'Bane'], ['hunters-mark', "Hunter's Mark"]]],
      [5, [['hold-person', 'Hold Person'], ['misty-step', 'Misty Step']]],
      [9, [['haste', 'Haste'], ['protection-from-energy', 'Protection from Energy']]],
      [13, [['banishment', 'Banishment'], ['dimension-door', 'Dimension Door']]],
      [17, [['hold-monster', 'Hold Monster'], ['scrying', 'Scrying']]],
    ]),
    {
      id: 'abjure-enemy',
      cost: { feature: 'channel-divinity' },
      name: 'Abjure Enemy',
      level: 3,
      activation: 'action',
      text: "Channel Divinity, action: one creature you can see within 60 feet makes a WIS save (fiends and undead with Disadvantage; immune if it can't be Frightened). On a failure it is Frightened for 1 minute or until it takes damage, with Speed 0 and no Speed bonuses; on a success its Speed is halved for 1 minute or until it takes damage.",
    },
    {
      id: 'vow-of-enmity',
      cost: { feature: 'channel-divinity' },
      name: 'Vow of Enmity',
      level: 3,
      activation: 'bonus',
      text: 'Channel Divinity, Bonus Action: choose a creature you can see within 10 feet. You have Advantage on attack rolls against it for 1 minute or until it drops to 0 HP or falls Unconscious.',
    },
    {
      id: 'relentless-avenger',
      name: 'Relentless Avenger',
      level: 7,
      text: "When you hit with an Opportunity Attack, you can move up to half your Speed right after it as part of the same Reaction, without provoking Opportunity Attacks.",
    },
    {
      id: 'soul-of-vengeance',
      name: 'Soul of Vengeance',
      level: 15,
      activation: 'reaction',
      text: 'When the target of your Vow of Enmity makes an attack, you can use your Reaction to make a melee weapon attack against it if it is within reach.',
    },
    {
      id: 'avenging-angel',
      name: 'Avenging Angel',
      level: 20,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As an action, transform for 1 hour: you gain a Fly Speed of 60 feet, and the first time an enemy enters or starts its turn in a 30-foot aura around you during a battle, it makes a WIS save against your spell save DC or is Frightened of you for 1 minute or until it takes damage; attacks against it have Advantage. Once per Long Rest.',
    },
  ],
};

const watchers: SubclassDef = {
  id: 'watchers-2014',
  classId: 'paladin',
  name: 'Oath of the Watchers',
  source: 'tce2014',
  summary: 'A vigilant guard of the mortal world against aberrations, fiends and other extraplanar threats (2014).',
  features: [
    ...subclassSpells('watchers', 'Oath of the Watchers Spells', [
      [3, [['alarm', 'Alarm'], ['detect-magic', 'Detect Magic']]],
      [5, [['moonbeam', 'Moonbeam'], ['see-invisibility', 'See Invisibility']]],
      [9, [['counterspell', 'Counterspell'], ['nondetection', 'Nondetection']]],
      [13, [['aura-of-purity', 'Aura of Purity'], ['banishment', 'Banishment']]],
      [17, [['hold-monster', 'Hold Monster'], ['scrying', 'Scrying']]],
    ]),
    {
      id: 'watchers-will',
      cost: { feature: 'channel-divinity' },
      name: "Watcher's Will",
      level: 3,
      activation: 'action',
      text: 'Channel Divinity, action: pick up to your CHA modifier (min 1) creatures you can see within 30 feet. For 1 minute, you and they have Advantage on INT, WIS and CHA saves.',
    },
    {
      id: 'abjure-the-extraplanar',
      cost: { feature: 'channel-divinity' },
      name: 'Abjure the Extraplanar',
      level: 3,
      activation: 'action',
      text: "Channel Divinity, action: each aberration, celestial, elemental, fey or fiend within 30 feet that can hear you makes a WIS save or is turned for 1 minute or until it takes damage. A turned creature moves as far from you as it can, can't willingly end its move within 30 feet of you, and can only Dash or try to escape (Dodge if it can't move).",
    },
    {
      id: 'aura-of-the-sentinel',
      grants: { mods: [{ target: 'initiative', value: 'pb', when: 'notIncapacitated' }] },
      name: 'Aura of the Sentinel',
      level: 7,
      text: "While you aren't Incapacitated, you and creatures of your choice within 10 feet of you (30 feet from Paladin level 18) add your Proficiency Bonus to Initiative rolls.",
    },
    {
      id: 'vigilant-rebuke',
      roll: { dice: '2d8+{mod:cha}', kind: 'damage', label: 'Force' },
      name: 'Vigilant Rebuke',
      level: 15,
      activation: 'reaction',
      text: 'When you or a creature you can see within 30 feet succeeds on an INT, WIS or CHA save, use your Reaction to deal 2d8 + your CHA modifier Force damage to the creature that forced the save.',
    },
    {
      id: 'mortal-bulwark',
      name: 'Mortal Bulwark',
      level: 20,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: "As a Bonus Action, for 1 minute: you gain Truesight 120 feet, Advantage on attacks against aberrations, celestials, elementals, fey and fiends, and when you hit and damage a creature it makes a CHA save against your spell save DC or is banished to its home plane (if not there); on a success it can't be banished this way for 24 hours. Once per Long Rest, or again by spending a level 5 spell slot.",
    },
  ],
};

const oathbreaker: SubclassDef = {
  id: 'oathbreaker-2014',
  classId: 'paladin',
  name: 'Oathbreaker (2014)',
  source: 'dmg2014',
  summary: 'A fallen paladin who broke their oath for dark ambition and now commands undead and dread (2014, GM option).',
  features: [
    ...subclassSpells('oathbreaker', 'Oathbreaker Spells', [
      [3, [['hellish-rebuke', 'Hellish Rebuke'], ['inflict-wounds', 'Inflict Wounds']]],
      [5, [['crown-of-madness', 'Crown of Madness'], ['darkness', 'Darkness']]],
      [9, [['animate-dead', 'Animate Dead'], ['bestow-curse', 'Bestow Curse']]],
      [13, [['blight', 'Blight'], ['confusion', 'Confusion']]],
      [17, [['contagion', 'Contagion'], ['dominate-person', 'Dominate Person']]],
    ]),
    {
      id: 'control-undead',
      cost: { feature: 'channel-divinity' },
      name: 'Control Undead',
      level: 3,
      activation: 'action',
      text: 'Channel Divinity, action: one undead you can see within 30 feet makes a WIS save or obeys your commands for 24 hours or until you use this again. Undead with a CR equal to or above your Paladin level are immune.',
    },
    {
      id: 'dreadful-aspect',
      cost: { feature: 'channel-divinity' },
      name: 'Dreadful Aspect',
      level: 3,
      activation: 'action',
      text: 'Channel Divinity, action: each creature of your choice within 30 feet that can see you makes a WIS save or is Frightened of you for 1 minute. It can repeat the save whenever it ends its turn more than 30 feet away from you.',
    },
    {
      id: 'aura-of-hate',
      name: 'Aura of Hate',
      level: 7,
      grants: { mods: [{ target: 'damage', value: 'mod:cha', min: 1, weapon: 'melee' }] },
      text: 'You, and fiends and undead within 10 feet of you (30 feet from Paladin level 18), add your CHA modifier (min +1) to melee weapon damage rolls. A creature can benefit from only one paladin\'s Aura of Hate at a time.',
    },
    {
      id: 'supernatural-resistance',
      name: 'Supernatural Resistance',
      level: 15,
      text: 'You have Resistance to Bludgeoning, Piercing and Slashing damage from nonmagical weapons.',
    },
    {
      id: 'dread-lord',
      name: 'Dread Lord',
      level: 20,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '3d10+{mod:cha}', kind: 'damage', label: 'Necrotic (shadow attack)' },
      text: 'As an action, wrap yourself in a 30-foot aura of gloom for 1 minute: bright light in it becomes dim; Frightened enemies that start their turn in it take 4d10 Psychic damage; you and creatures you choose in it are cloaked in shadow, so sighted attackers have Disadvantage against them. As a Bonus Action while it lasts, the shadows make a melee spell attack against one creature, dealing 3d10 + your CHA modifier Necrotic on a hit. Once per Long Rest.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Ranger

const beastMaster: SubclassDef = {
  id: 'beast-master-2014',
  classId: 'ranger',
  name: 'Beast Master (2014)',
  source: 'phb2014',
  summary: 'A ranger who fights alongside a loyal animal companion, or a summoned primal beast (2014).',
  features: [
    {
      id: 'companion',
      name: 'Beast Companion',
      level: 3,
      text: "Choose the original Ranger's Companion, or Tasha's optional Primal Companion that replaces it.",
      choices: [
        {
          id: 'companion',
          kind: 'option',
          count: 1,
          options: [
            {
              id: 'rangers-companion',
              name: "Ranger's Companion (PHB)",
              text: "Bond with a beast of Medium size or smaller and CR 1/4 or lower. Add your Proficiency Bonus to its AC, attack and damage rolls, and proficient saves and skills; its HP max is its normal max or 4 × your Ranger level, whichever is higher, and it can spend Hit Dice on a Short Rest. It acts on your initiative and moves where you say (no action); spend your action to have it Attack, Dash, Disengage or Help (with Extra Attack you can also make one weapon attack yourself); otherwise it Dodges. It uses its Reaction freely and acts on its own if you are Incapacitated or absent. If it dies, bond with another non-hostile beast over 8 hours.",
            },
            {
              id: 'primal-companion',
              name: 'Primal Companion (TCE)',
              text: "Summon a primal beast (Beast of the Land, Sea or Sky) that obeys you, using your PB. All three have AC 13 + PB, darkvision 60 ft, understand your languages, add your PB to their checks and saves, and attack with your spell attack modifier. Land (Medium): HP 5 + 5 × Ranger level, Speed 40 ft and Climb 40 ft, Maul 1d8 + 2 + PB Slashing; after a 20-foot straight charge a hit adds 1d6 Slashing and a creature makes a STR save against your spell DC or falls Prone. Sea (Medium): HP 5 + 5 × Ranger level, Speed 5 ft and Swim 60 ft, breathes air and water, Binding Strike 1d6 + 2 + PB Piercing or Bludgeoning and Grapples (escape DC = your spell DC). Sky (Small): HP 4 + 4 × Ranger level, Speed 10 ft and Fly 60 ft, no Opportunity Attacks when it flies out of reach, Shred 1d4 + 3 + PB Slashing. It acts on your turn and only Dodges unless you command it with a Bonus Action, or give up one of your attacks to have it Attack; it acts freely if you are Incapacitated. If it died within the last hour, touch it and spend a level 1+ slot to revive it at full HP after 1 minute. After a Long Rest you can summon a new one.",
            },
          ],
        },
      ],
    },
    {
      id: 'exceptional-training',
      name: 'Exceptional Training',
      level: 7,
      activation: 'bonus',
      text: "On a turn when your beast doesn't attack, you can use a Bonus Action to have it Dash, Disengage or Help. Its attacks count as magical for overcoming resistance and immunity to nonmagical damage.",
    },
    {
      id: 'bestial-fury',
      name: 'Bestial Fury',
      level: 11,
      text: 'When you command your beast to Attack, it makes two attacks, or uses its Multiattack if it has one.',
    },
    {
      id: 'share-spells',
      name: 'Share Spells',
      level: 15,
      text: 'When you cast a spell that targets only you, it can also affect your beast if it is within 30 feet of you.',
    },
  ],
};

const drakewarden: SubclassDef = {
  id: 'drakewarden',
  classId: 'ranger',
  name: 'Drakewarden',
  source: 'ftd2014',
  summary: 'A ranger bonded to a draconic spirit that grows from a small drake into a flying mount (2014).',
  features: [
    {
      id: 'draconic-gift',
      name: 'Draconic Gift',
      level: 3,
      text: 'You learn the Thaumaturgy cantrip (a Ranger spell for you) and can speak, read and write Draconic or another language of your choice.',
      grants: { spells: [{ id: 'thaumaturgy', ability: 'wis' }] },
      choices: [{ id: 'language', kind: 'language', count: 1, label: 'Draconic, or another language' }],
    },
    {
      id: 'drake-companion',
      name: 'Drake Companion',
      level: 3,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As an action, summon your drake within 30 feet (once per Long Rest, or again by spending a level 1+ slot). Small dragon: AC 14 + PB, HP 5 + 5 × Ranger level (d10 Hit Dice), Speed 40 ft, STR 16 DEX 12 CON 15 INT 8 WIS 14 CHA 8, proficient DEX and WIS saves, darkvision 60 ft, speaks Draconic. On each summoning pick Acid, Cold, Fire, Lightning or Poison: it is immune to that type. Bite: +3 + PB to hit, 1d6 + PB Piercing. Reaction (Infused Strikes): when another creature it can see within 30 feet hits with a weapon attack, the target takes 1d6 extra damage of the chosen type. It acts right after you and only Dodges unless you command it with a Bonus Action (free if you are Incapacitated). It lasts until 0 HP, a new summoning, or your death.',
    },
    {
      id: 'bond-of-fang-and-scale',
      name: 'Bond of Fang and Scale',
      level: 7,
      text: "Your drake now has wings and a Fly Speed equal to its Speed. While it is summoned: it becomes Medium and you can ride it if you are Medium or smaller (it can't fly while ridden); its Bite deals 1d6 extra damage of its essence type; and you have Resistance to its essence type.",
    },
    {
      id: 'drakes-breath',
      roll: { dice: '{at:11=8d6,15=10d6}', kind: 'damage' },
      name: "Drake's Breath",
      level: 11,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As an action, you or your drake breathes a 30-foot cone of Acid, Cold, Fire, Lightning or Poison (any choice). Each creature in it makes a DEX save against your spell save DC, taking 8d6 damage (10d6 from Ranger level 15) on a failure or half on a success. Once per Long Rest, or again by spending a level 3+ slot.',
    },
    {
      id: 'perfected-bond',
      name: 'Perfected Bond',
      level: 15,
      activation: 'reaction',
      uses: { count: 'pb', recharge: 'long' },
      text: 'While your drake is summoned: its Bite deals another 1d6 of its essence type (2d6 extra in all); it becomes Large and can fly while you ride it; and when you or it takes damage while within 30 feet of each other, you can use your Reaction so that the one hit (you or it) can gain Resistance to that damage (Proficiency Bonus times per Long Rest).',
    },
  ],
};

const feyWanderer: SubclassDef = {
  id: 'fey-wanderer-2014',
  classId: 'ranger',
  name: 'Fey Wanderer (2014)',
  source: 'tce2014',
  summary: 'A ranger touched by the Feywild who mixes charm with mind-scarring strikes (2014).',
  features: [
    {
      id: 'dreadful-strikes',
      name: 'Dreadful Strikes',
      roll: { dice: '{at:3=1d4,11=1d6}', kind: 'damage', label: 'Psychic', onHit: { oncePerTurn: true } },
      level: 3,
      text: 'When you hit a creature with a weapon, you can deal an extra 1d4 Psychic damage (1d6 from Ranger level 11). Each target can take this only once per turn.',
    },
    ...subclassSpells('fey-wanderer', 'Fey Wanderer Magic', [
      [3, [['charm-person', 'Charm Person']]],
      [5, [['misty-step', 'Misty Step']]],
      [9, [['dispel-magic', 'Dispel Magic']]],
      [13, [['dimension-door', 'Dimension Door']]],
      [17, [['mislead', 'Mislead']]],
    ]),
    {
      id: 'otherworldly-glamour',
      grants: { mods: [{ target: 'check', value: 'mod:wis', ability: 'cha', min: 1 }] },
      name: 'Otherworldly Glamour',
      level: 3,
      text: 'Add your WIS modifier (min +1) to your Charisma checks. You also gain proficiency in Deception, Performance or Persuasion.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['deception', 'performance', 'persuasion'] }],
    },
    {
      id: 'beguiling-twist',
      name: 'Beguiling Twist',
      level: 7,
      activation: 'reaction',
      text: 'You have Advantage on saves against being Charmed or Frightened. When you or a creature you can see within 120 feet succeeds on such a save, use your Reaction to make another creature you can see within 120 feet make a WIS save against your spell save DC or be Charmed or Frightened by you (your pick) for 1 minute, repeating the save at the end of each of its turns.',
    },
    {
      id: 'fey-reinforcements',
      name: 'Fey Reinforcements',
      level: 11,
      uses: { count: 1, recharge: 'long' },
      text: "You know Summon Fey (not counted against your spells) and cast it without a Material component. Once per Long Rest you can cast it without a slot. When you cast it you can drop the Concentration, making it last 1 minute.",
      grants: { spells: [{ id: 'summon-fey', free: 'feature' }] },
    },
    {
      id: 'misty-wanderer',
      name: 'Misty Wanderer',
      level: 15,
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'Cast Misty Step without a slot a number of times equal to your WIS modifier (min 1) per Long Rest. Whenever you cast Misty Step, you can bring a willing creature within 5 feet; it arrives within 5 feet of your destination.',
      grants: { spells: [{ id: 'misty-step', free: 'feature' }] },
    },
  ],
};

const gloomStalker: SubclassDef = {
  id: 'gloom-stalker-2014',
  classId: 'ranger',
  name: 'Gloom Stalker (2014)',
  source: 'xge2014',
  summary: 'An ambusher of the dark who strikes first and is unseen by darkvision (2014).',
  features: [
    ...subclassSpells('gloom-stalker', 'Gloom Stalker Magic', [
      [3, [['disguise-self', 'Disguise Self']]],
      [5, [['rope-trick', 'Rope Trick']]],
      [9, [['fear', 'Fear']]],
      [13, [['greater-invisibility', 'Greater Invisibility']]],
      [17, [['seeming', 'Seeming']]],
    ]),
    {
      id: 'dread-ambusher',
      name: 'Dread Ambusher',
      roll: { dice: '1d8', kind: 'damage', onHit: { name: 'Dread Ambusher (first turn)' } },
      level: 3,
      text: 'Add your WIS modifier to Initiative rolls. On your first turn of each combat, your walking Speed rises by 10 feet for that turn, and if you take the Attack action you can make one extra weapon attack, which deals an extra 1d8 damage of the weapon\'s type on a hit.',
      grants: { mods: [{ target: 'initiative', value: 'mod:wis' }] },
    },
    {
      id: 'umbral-sight',
      name: 'Umbral Sight',
      level: 3,
      text: 'You gain Darkvision 60 feet, or your existing Darkvision grows by 30 feet. While in darkness, you are invisible to creatures that rely on darkvision to see you there.',
      grants: { darkvision: 60 },
    },
    {
      id: 'iron-mind',
      name: 'Iron Mind',
      level: 7,
      text: 'You gain proficiency in WIS saves; if you already have it, pick INT or CHA saves instead.',
      grants: { saves: ['wis'], savesOr: ['int', 'cha'] },
    },
    {
      id: 'stalkers-flurry',
      name: "Stalker's Flurry",
      level: 11,
      text: 'Once on each of your turns when you miss with a weapon attack, you can make another weapon attack as part of the same action.',
    },
    {
      id: 'shadowy-dodge',
      name: 'Shadowy Dodge',
      level: 15,
      activation: 'reaction',
      text: "When a creature makes an attack roll against you without Advantage, use your Reaction to give it Disadvantage, before you know the result.",
    },
  ],
};

const horizonWalker: SubclassDef = {
  id: 'horizon-walker',
  classId: 'ranger',
  name: 'Horizon Walker',
  source: 'xge2014',
  summary: 'A planar guardian who hunts extraplanar threats and steps between the planes (2014).',
  features: [
    ...subclassSpells('horizon-walker', 'Horizon Walker Magic', [
      [3, [['protection-from-evil-and-good', 'Protection from Evil and Good']]],
      [5, [['misty-step', 'Misty Step']]],
      [9, [['haste', 'Haste']]],
      [13, [['banishment', 'Banishment']]],
      [17, [['teleportation-circle', 'Teleportation Circle']]],
    ]),
    {
      id: 'detect-portal',
      name: 'Detect Portal',
      level: 3,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      text: 'As an action, learn the distance and direction to the nearest planar portal within 1 mile. Once per Short or Long Rest.',
    },
    {
      id: 'planar-warrior',
      roll: { dice: '{at:3=1d8,11=2d8}', kind: 'damage', label: 'Force', onHit: { oncePerTurn: true, name: 'Planar Warrior (marked target)' } },
      name: 'Planar Warrior',
      level: 3,
      activation: 'bonus',
      text: 'As a Bonus Action, pick a creature you can see within 30 feet. The next time you hit it with a weapon this turn, all the damage becomes Force and it takes an extra 1d8 Force (2d8 from Ranger level 11).',
    },
    {
      id: 'ethereal-step',
      name: 'Ethereal Step',
      level: 7,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'As a Bonus Action, cast Etherealness without a slot; it ends at the end of this turn. Once per Short or Long Rest.',
      grants: { spells: [{ id: 'etherealness', free: 'feature', noSlots: true }] },
    },
    {
      id: 'distant-strike',
      name: 'Distant Strike',
      level: 11,
      text: 'When you take the Attack action, you can teleport up to 10 feet to an unoccupied space you can see before each attack. If you attack at least two different creatures with the action, you can make one more attack against a third creature.',
    },
    {
      id: 'spectral-defense',
      name: 'Spectral Defense',
      level: 15,
      activation: 'reaction',
      text: "When an attack damages you, use your Reaction to gain Resistance to that damage (all of that attack's damage this turn).",
    },
  ],
};

const hunter: SubclassDef = {
  id: 'hunter-2014',
  classId: 'ranger',
  name: 'Hunter (2014)',
  source: 'phb2014',
  summary: 'A monster hunter who picks a fighting technique at each tier (2014).',
  features: [
    {
      id: 'hunters-prey',
      name: "Hunter's Prey",
      level: 3,
      text: 'Choose one technique.',
      choices: [
        {
          id: 'prey',
          kind: 'option',
          count: 1,
          options: [
            { id: 'colossus-slayer', roll: { dice: '1d8', kind: 'damage', onHit: { oncePerTurn: true } }, name: 'Colossus Slayer', text: 'Once per turn, a weapon hit deals an extra 1d8 damage to a creature that is below its HP maximum.' },
            { id: 'giant-killer', name: 'Giant Killer', text: 'When a Large or bigger creature you can see within 5 feet hits or misses you with an attack, you can use your Reaction to attack it right after.', features: [{ id: 'giant-killer-use', name: "Giant Killer", level: 3, activation: 'reaction', text: "Reaction attack against a Large or bigger creature within 5 feet that just attacked you." }] },
            { id: 'horde-breaker', name: 'Horde Breaker', text: 'Once on each of your turns when you make a weapon attack, you can attack another creature within 5 feet of the first target and in range with the same weapon.' },
          ],
        },
      ],
    },
    {
      id: 'defensive-tactics',
      name: 'Defensive Tactics',
      level: 7,
      text: 'Choose one technique.',
      choices: [
        {
          id: 'defense',
          kind: 'option',
          count: 1,
          options: [
            { id: 'escape-the-horde', name: 'Escape the Horde', text: 'Opportunity Attacks against you have Disadvantage.' },
            { id: 'multiattack-defense', name: 'Multiattack Defense', text: "After a creature hits you with an attack, you get +4 AC against that creature's later attacks this turn." },
            { id: 'steel-will', name: 'Steel Will', text: 'You have Advantage on saves against being Frightened.' },
          ],
        },
      ],
    },
    {
      id: 'multiattack',
      name: 'Multiattack',
      level: 11,
      text: 'Choose one technique.',
      choices: [
        {
          id: 'multiattack',
          kind: 'option',
          count: 1,
          options: [
            { id: 'volley', name: 'Volley', text: 'As an action, make a ranged attack (separate roll, ammunition for each) against any number of creatures within 10 feet of a point you can see in range.', features: [{ id: 'volley-use', name: "Volley", level: 11, activation: 'action', text: "Action: one ranged attack against each creature you choose within 10 feet of a point in range." }] },
            { id: 'whirlwind-attack', name: 'Whirlwind Attack', text: 'As an action, make a melee attack (separate roll each) against any number of creatures within 5 feet of you.', features: [{ id: 'whirlwind-attack-use', name: "Whirlwind Attack", level: 11, activation: 'action', text: "Action: one melee attack against each creature you choose within 5 feet of you." }] },
          ],
        },
      ],
    },
    {
      id: 'superior-hunters-defense',
      name: "Superior Hunter's Defense",
      level: 15,
      text: 'Choose one technique.',
      choices: [
        {
          id: 'superior-defense',
          kind: 'option',
          count: 1,
          options: [
            { id: 'evasion', name: 'Evasion', text: 'When a DEX save would halve damage, you take none on a success and half on a failure.' },
            { id: 'stand-against-the-tide', name: 'Stand Against the Tide', text: 'When a hostile creature misses you with a melee attack, use your Reaction to make it repeat the attack against another creature of your choice (not itself).', features: [{ id: 'stand-against-the-tide-use', name: "Stand Against the Tide", level: 15, activation: 'reaction', text: "Reaction when a hostile creature misses you with a melee attack: it repeats the attack against another creature you choose." }] },
            { id: 'uncanny-dodge', name: 'Uncanny Dodge', text: "When an attacker you can see hits you, use your Reaction to halve the attack's damage.", features: [{ id: 'uncanny-dodge-use', name: "Uncanny Dodge", level: 15, activation: 'reaction', text: "Reaction when an attacker you can see hits you: halve the attack's damage." }] },
          ],
        },
      ],
    },
  ],
};

const monsterSlayer: SubclassDef = {
  id: 'monster-slayer',
  classId: 'ranger',
  name: 'Monster Slayer',
  source: 'xge2014',
  summary: 'A hunter of vampires, fiends and spellcasters who reads weaknesses and foils magic (2014).',
  features: [
    ...subclassSpells('monster-slayer', 'Monster Slayer Magic', [
      [3, [['protection-from-evil-and-good', 'Protection from Evil and Good']]],
      [5, [['zone-of-truth', 'Zone of Truth']]],
      [9, [['magic-circle', 'Magic Circle']]],
      [13, [['banishment', 'Banishment']]],
      [17, [['hold-monster', 'Hold Monster']]],
    ]),
    {
      id: 'hunters-sense',
      name: "Hunter's Sense",
      level: 3,
      activation: 'action',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'As an action, study a creature you can see within 60 feet and learn its damage immunities, resistances and vulnerabilities (it seems to have none if shielded from divination). Uses equal to your WIS modifier (min 1) per Long Rest.',
    },
    {
      id: 'slayers-prey',
      roll: { dice: '1d6', kind: 'damage', onHit: { oncePerTurn: true, name: "Slayer's Prey (marked target)" } },
      name: "Slayer's Prey",
      level: 3,
      activation: 'bonus',
      text: 'As a Bonus Action, mark a creature you can see within 60 feet. The first time each turn you hit it with a weapon attack, it takes an extra 1d6 damage. The mark lasts until you finish a Short or Long Rest or mark another creature.',
    },
    {
      id: 'supernatural-defense',
      roll: { dice: '1d6', kind: 'other', label: 'Add to the save' },
      name: 'Supernatural Defense',
      level: 7,
      text: "Add 1d6 to saves your Slayer's Prey target forces you to make, and to checks to escape its grapple.",
    },
    {
      id: 'magic-users-nemesis',
      name: "Magic-User's Nemesis",
      level: 11,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: 'When you see a creature within 60 feet cast a spell or teleport, use your Reaction to force a WIS save against your spell save DC; on a failure the spell or teleport fails and is wasted. Once per Short or Long Rest.',
    },
    {
      id: 'slayers-counter',
      name: "Slayer's Counter",
      level: 15,
      activation: 'reaction',
      text: "When your Slayer's Prey target forces you to make a save, use your Reaction to make one weapon attack against it first. If it hits, you automatically succeed on the save as well.",
    },
  ],
};

const swarmkeeper: SubclassDef = {
  id: 'swarmkeeper',
  classId: 'ranger',
  name: 'Swarmkeeper',
  source: 'tce2014',
  summary: 'A ranger bonded to a swarm of nature spirits that bite, shove and carry them (2014).',
  features: [
    {
      id: 'gathered-swarm',
      name: 'Gathered Swarm',
      // Mighty Swarm (11): 1d8.
      roll: { dice: '{at:3=1d6,11=1d8}', kind: 'damage', label: 'Piercing', onHit: { oncePerTurn: true } },
      level: 3,
      text: 'A swarm of intangible spirits lives in your space. Once on each of your turns, right after you hit a creature with an attack, pick one: the target takes 1d6 Piercing; the target makes a STR save against your spell save DC or is moved up to 15 feet horizontally in a direction you choose; or you are moved 5 feet horizontally.',
    },
    ...subclassSpells('swarmkeeper', 'Swarmkeeper Magic', [
      [3, [['mage-hand', 'Mage Hand'], ['faerie-fire', 'Faerie Fire']]],
      [5, [['web', 'Web']]],
      [9, [['gaseous-form', 'Gaseous Form']]],
      [13, [['arcane-eye', 'Arcane Eye']]],
      [17, [['insect-plague', 'Insect Plague']]],
    ]),
    {
      id: 'writhing-tide',
      name: 'Writhing Tide',
      level: 7,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      text: 'As a Bonus Action, gain a Fly Speed of 10 feet and hover for 1 minute or until you are Incapacitated. Proficiency Bonus times per Long Rest.',
    },
    {
      id: 'mighty-swarm',
      name: 'Mighty Swarm',
      level: 11,
      text: 'Gathered Swarm damage becomes 1d8; a creature that fails the save to be moved can also be knocked Prone; and when the swarm moves you, you have Half Cover until the start of your next turn.',
    },
    {
      id: 'swarming-dispersal',
      name: 'Swarming Dispersal',
      level: 15,
      activation: 'reaction',
      uses: { count: 'pb', recharge: 'long' },
      text: 'When you take damage, use your Reaction to gain Resistance to that damage, vanish into your swarm and teleport to an unoccupied space you can see within 30 feet. Proficiency Bonus times per Long Rest.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Rogue

/** 2014 Arcane Trickster spells known by Rogue level. */
const AT_2014_KNOWN = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
/** Wizard cantrips besides Mage Hand: two from level 3, three from level 10. */
const AT_2014_CANTRIPS = [0, 0, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3];

const arcaneTrickster: SubclassDef = {
  id: 'arcane-trickster-2014',
  classId: 'rogue',
  name: 'Arcane Trickster (2014)',
  source: 'phb2014',
  summary: 'A rogue who adds enchantment and illusion spells and an invisible spectral hand to their tricks (2014).',
  spellcasting: {
    kind: 'third',
    ability: 'int',
    list: 'wizard',
    fromLevel: 3,
    cantrips: AT_2014_CANTRIPS,
    prepared: AT_2014_KNOWN,
  },
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 3,
      text: 'Cast Wizard spells with Intelligence. You know Mage Hand plus two Wizard cantrips (three at Rogue level 10) and the number of level 1+ Wizard spells on your table. They must be Enchantment or Illusion spells, except those learned at Rogue levels 3 (one of the first three), 8, 14 and 20, which can be any school. When you gain a Rogue level you can swap one known spell, keeping the school rule.',
      grants: { spells: [{ id: 'mage-hand' }] },
    },
    {
      id: 'mage-hand-legerdemain',
      name: 'Mage Hand Legerdemain',
      level: 3,
      activation: 'bonus',
      text: "Your Mage Hand can be invisible, and it can put an object into or take one out of a container another creature wears or carries, and use Thieves' Tools to pick locks and disarm traps at range. A Dexterity (Sleight of Hand) check against a creature's Wisdom (Perception) hides the act from it. You can control the hand with your Cunning Action Bonus Action.",
    },
    {
      id: 'magical-ambush',
      name: 'Magical Ambush',
      level: 9,
      text: 'If you are hidden from a creature when you cast a spell on it, it has Disadvantage on saves against that spell this turn.',
    },
    {
      id: 'versatile-trickster',
      name: 'Versatile Trickster',
      level: 13,
      activation: 'bonus',
      text: 'As a Bonus Action, pick a creature within 5 feet of your spectral hand: you have Advantage on attack rolls against it until the end of the turn.',
    },
    {
      id: 'spell-thief',
      name: 'Spell Thief',
      level: 17,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: "Right after a creature casts a spell that targets you or includes you in its area, use your Reaction to force a save with its spellcasting ability against your spell save DC. On a failure the spell doesn't affect you, and if it is level 1+ and of a level you can cast, you know it for 8 hours and can cast it with your slots, while the caster can't cast it. Once per Long Rest.",
    },
  ],
};

const assassin: SubclassDef = {
  id: 'assassin-2014',
  classId: 'rogue',
  name: 'Assassin (2014)',
  source: 'phb2014',
  summary: 'A killer who strikes before foes can act and wears false identities (2014).',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: "You gain proficiency with the Disguise Kit and the Poisoner's Kit.",
      grants: { tools: ['Disguise Kit', "Poisoner's Kit"] },
    },
    {
      id: 'assassinate',
      name: 'Assassinate',
      level: 3,
      text: "You have Advantage on attack rolls against any creature that hasn't taken a turn in the combat yet, and any hit against a Surprised creature is a Critical Hit.",
    },
    {
      id: 'infiltration-expertise',
      name: 'Infiltration Expertise',
      level: 9,
      text: "Spend 7 days and 25 GP to build a false identity (history, profession, papers). It can't be someone else's. While you wear it as a disguise, others accept you as that person until given a clear reason not to.",
    },
    {
      id: 'impostor',
      name: 'Impostor',
      level: 13,
      text: "After 3 hours studying a person's speech, handwriting and mannerisms, you can mimic them flawlessly to casual observers; if a wary creature suspects you, you have Advantage on Charisma (Deception) checks to stay undetected.",
    },
    {
      id: 'death-strike',
      name: 'Death Strike',
      level: 17,
      text: 'When you hit a Surprised creature, it makes a CON save (DC 8 + DEX modifier + Proficiency Bonus); on a failure your attack deals double damage to it.',
    },
  ],
};

const inquisitive: SubclassDef = {
  id: 'inquisitive-2014',
  classId: 'rogue',
  name: 'Inquisitive',
  source: 'xge2014',
  summary: 'A detective who spots lies and clues and reads foes to land Sneak Attacks (2014).',
  features: [
    {
      id: 'ear-for-deceit',
      name: 'Ear for Deceit',
      level: 3,
      text: 'On Wisdom (Insight) checks to tell whether a creature is lying, a d20 roll of 7 or lower counts as 8.',
    },
    {
      id: 'eye-for-detail',
      name: 'Eye for Detail',
      level: 3,
      activation: 'bonus',
      text: 'As a Bonus Action, make a Wisdom (Perception) check to spot a hidden creature or object, or an Intelligence (Investigation) check to find or decode clues.',
    },
    {
      id: 'insightful-fighting',
      name: 'Insightful Fighting',
      level: 3,
      activation: 'bonus',
      text: "As a Bonus Action, make a Wisdom (Insight) check against the Charisma (Deception) of a creature you can see that isn't Incapacitated. On a win, for 1 minute or until you succeed against another target, you can Sneak Attack it without Advantage (but not with Disadvantage).",
    },
    {
      id: 'steady-eye',
      name: 'Steady Eye',
      level: 9,
      text: 'You have Advantage on Wisdom (Perception) and Intelligence (Investigation) checks if you move no more than half your Speed that turn.',
    },
    {
      id: 'unerring-eye',
      name: 'Unerring Eye',
      level: 13,
      activation: 'action',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: "As an action, unless Blinded or Deafened, sense illusions, shapechangers out of their true form and other deceiving magic within 30 feet; you know something is tricking you but not what it hides. Uses equal to your WIS modifier (min 1) per Long Rest.",
    },
    {
      id: 'eye-for-weakness',
      roll: { dice: '3d6', kind: 'damage', onHit: { oncePerTurn: true, name: 'Eye for Weakness (with Sneak Attack)', whileEffect: 'insightful-fighting' } },
      name: 'Eye for Weakness',
      level: 17,
      text: 'Your Sneak Attack deals an extra 3d6 damage to a creature your Insightful Fighting currently applies to.',
    },
  ],
};

const mastermind: SubclassDef = {
  id: 'mastermind',
  classId: 'rogue',
  name: 'Mastermind',
  source: 'xge2014',
  summary: 'A schemer and spy who directs allies from afar and hides their own mind (2014).',
  features: [
    {
      id: 'master-of-intrigue',
      name: 'Master of Intrigue',
      level: 3,
      text: 'You gain proficiency with the Disguise Kit, the Forgery Kit and one Gaming Set, and learn two languages. After hearing a creature speak for 1 minute, you can copy its accent and speech patterns well enough to pass as a native speaker of a language you know.',
      grants: { tools: ['Disguise Kit', 'Forgery Kit'] },
      choices: [
        { id: 'gaming-set', kind: 'tool', count: 1, from: ['Dice Set', 'Dragonchess Set', 'Playing Cards', 'Three-Dragon Ante Set'] },
        { id: 'languages', kind: 'language', count: 2 },
      ],
    },
    {
      id: 'master-of-tactics',
      name: 'Master of Tactics',
      level: 3,
      activation: 'bonus',
      text: 'You can take the Help action as a Bonus Action. When you Help an ally attack, the target can be up to 30 feet from you instead of 5, if it can see or hear you.',
    },
    {
      id: 'insightful-manipulator',
      name: 'Insightful Manipulator',
      level: 9,
      text: 'After 1 minute observing or talking with a creature outside combat, the GM tells you whether it is your equal, superior or inferior in two of: INT score, WIS score, CHA score, class levels. You may also learn a piece of its history or a personality trait.',
    },
    {
      id: 'misdirection',
      name: 'Misdirection',
      level: 13,
      activation: 'reaction',
      text: 'When you are targeted by an attack while a creature within 5 feet of you gives you cover against it, use your Reaction to make the attack target that creature instead.',
    },
    {
      id: 'soul-of-deceit',
      name: 'Soul of Deceit',
      level: 17,
      text: "Telepathy and other mind reading can't read your thoughts unless you allow it; you can feed false thoughts with a Charisma (Deception) check against the reader's Wisdom (Insight). Magic that detects lies reads you as truthful if you wish, and magic can't force you to tell the truth.",
    },
  ],
};

const phantom: SubclassDef = {
  id: 'phantom-2014',
  classId: 'rogue',
  name: 'Phantom (2014)',
  source: 'tce2014',
  summary: 'A rogue tied to death who borrows skills from ghosts and harvests soul trinkets (2014).',
  features: [
    {
      id: 'whispers-of-the-dead',
      name: 'Whispers of the Dead',
      level: 3,
      text: 'When you finish a Short or Long Rest, you can gain proficiency in one skill or tool you lack. It lasts until you use this feature to pick a different one.',
    },
    {
      id: 'wails-from-the-grave',
      roll: { dice: '{at:3=1d6,5=2d6,9=3d6,13=4d6,17=5d6}', kind: 'damage', label: 'Necrotic' },
      name: 'Wails from the Grave',
      level: 3,
      uses: { count: 'pb', recharge: 'long' },
      text: 'Right after you deal Sneak Attack damage on your turn, pick a second creature you can see within 30 feet of the first: it takes Necrotic damage equal to half your Sneak Attack dice (round up), rolled. Proficiency Bonus times per Long Rest.',
    },
    {
      id: 'tokens-of-the-departed',
      name: 'Tokens of the Departed',
      level: 9,
      activation: 'reaction',
      text: "When a creature you can see dies within 30 feet, use your Reaction to form a Tiny soul trinket in your free hand (at most your Proficiency Bonus at once). While you carry one you have Advantage on Death Saving Throws and CON saves. When you deal Sneak Attack damage, you can destroy one you carry to use Wails from the Grave without spending a use. As an action, destroy one anywhere to ask its spirit one question; it answers briefly in a language it knew, and needn't be truthful.",
    },
    {
      id: 'ghost-walk',
      name: 'Ghost Walk',
      level: 13,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, turn spectral for 10 minutes (end it as a Bonus Action): Fly Speed 10 feet with hover, attacks against you have Disadvantage, and you move through creatures and objects as Difficult Terrain, taking 1d10 Force damage if you end your turn inside one. Once per Long Rest, or again by destroying a soul trinket as part of the Bonus Action.',
    },
    {
      id: 'deaths-friend',
      name: "Death's Friend",
      level: 17,
      text: 'Wails from the Grave can deal its Necrotic damage to both the first and second creature. If you have no soul trinket at the end of a Long Rest, one appears in your hand.',
    },
  ],
};

const scout: SubclassDef = {
  id: 'scout',
  classId: 'rogue',
  name: 'Scout',
  source: 'xge2014',
  summary: 'A wilderness skirmisher and ambusher who ranges ahead of the group (2014).',
  features: [
    {
      id: 'skirmisher',
      name: 'Skirmisher',
      level: 3,
      activation: 'reaction',
      text: 'When an enemy ends its turn within 5 feet of you, use your Reaction to move up to half your Speed without provoking Opportunity Attacks.',
    },
    {
      id: 'survivalist',
      name: 'Survivalist',
      level: 3,
      text: 'You gain proficiency in Nature and Survival, and Expertise in both.',
      grants: { skills: ['nature', 'survival'], expertise: ['nature', 'survival'] },
    },
    {
      id: 'superior-mobility',
      name: 'Superior Mobility',
      level: 9,
      text: 'Your walking Speed rises by 10 feet, as do any Climb or Swim Speeds you have.',
      grants: { speed: 10 },
    },
    {
      id: 'ambush-master',
      name: 'Ambush Master',
      level: 13,
      grants: { mods: [{ target: 'initiative', value: 0, advantage: true }] },
      text: 'You have Advantage on Initiative rolls. The first creature you hit in the first round of a combat grants Advantage on attack rolls against it (to everyone) until the start of your next turn.',
    },
    {
      id: 'sudden-strike',
      name: 'Sudden Strike',
      level: 17,
      activation: 'bonus',
      text: "When you take the Attack action, you can make one more attack as a Bonus Action. It can use Sneak Attack even if you already did this turn, but not against a target you've already Sneak Attacked this turn.",
    },
  ],
};

/** Psionic Energy dice: twice the Proficiency Bonus at each Rogue level. */
const SOULKNIFE_DICE = [4, 4, 4, 4, 6, 6, 6, 6, 8, 8, 8, 8, 10, 10, 10, 10, 12, 12, 12, 12];

const soulknife: SubclassDef = {
  id: 'soulknife-2014',
  classId: 'rogue',
  name: 'Soulknife (2014)',
  source: 'tce2014',
  summary: 'A psionic rogue who strikes with blades of psychic energy and speaks mind to mind (2014).',
  features: [
    {
      id: 'psionic-power',
      name: 'Psionic Power',
      level: 3,
      uses: { count: SOULKNIFE_DICE, recharge: 'long', pool: 'dice' },
      roll: { dice: '{at:3=1d6,5=1d8,11=1d10,17=1d12}', kind: 'other', label: 'Psionic Energy Die' },
      text: "You have Psionic Energy dice equal to twice your Proficiency Bonus: d6, d8 from Rogue level 5, d10 from 11, d12 from 17. You regain them on a Long Rest, and once per Short or Long Rest you can regain one as a Bonus Action. Psi-Bolstered Knack: when you fail a check with a skill or tool you're proficient in, roll a die and add it; it is spent only if you then succeed. Psychic Whispers: as an action, pick up to your Proficiency Bonus creatures you can see and roll a die; for that many hours you and they can talk telepathically within 1 mile (the first use after each Long Rest is free; later uses spend the die).",
    },
    {
      id: 'psychic-blades',
      roll: { dice: '1d6', kind: 'damage', label: 'Psychic' },
      name: 'Psychic Blades',
      level: 3,
      activation: 'bonus',
      text: 'When you take the Attack action, you can attack with a psychic blade made in your free hand: a simple melee weapon with Finesse and Thrown (range 60, no long range), dealing 1d6 Psychic + the ability modifier used, vanishing after the attack. Afterwards you can attack with a second blade (1d4) as a Bonus Action that turn if your other hand is free.',
    },
    {
      id: 'soul-blades',
      name: 'Soul Blades',
      level: 9,
      activation: 'bonus',
      text: 'Homing Strikes: when a Psychic Blade attack misses, roll a Psionic Energy die and add it; the die is spent only if that makes it hit. Psychic Teleportation: as a Bonus Action, spend and roll a die and throw a blade at an unoccupied space you can see up to 10 × the roll feet away, then teleport there.',
    },
    {
      id: 'psychic-veil',
      name: 'Psychic Veil',
      level: 13,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As an action, turn Invisible with what you wear and carry for 1 hour or until you end it. It ends right after you deal damage to a creature or force one to make a save. Once per Long Rest, or again by spending a Psionic Energy die.',
    },
    {
      id: 'rend-mind',
      name: 'Rend Mind',
      level: 17,
      uses: { count: 1, recharge: 'long' },
      text: 'When your Psychic Blades deal Sneak Attack damage, the target makes a WIS save (DC 8 + Proficiency Bonus + DEX modifier) or is Stunned for 1 minute, repeating the save at the end of each of its turns. Once per Long Rest, or again by spending three Psionic Energy dice.',
    },
  ],
};

const swashbuckler: SubclassDef = {
  id: 'swashbuckler-2014',
  classId: 'rogue',
  name: 'Swashbuckler (2014)',
  source: 'xge2014',
  summary: 'A charming duelist who darts in and out of single combat (2014).',
  features: [
    {
      id: 'fancy-footwork',
      name: 'Fancy Footwork',
      level: 3,
      text: "On your turn, a creature you make a melee attack against can't make Opportunity Attacks against you for the rest of that turn.",
    },
    {
      id: 'rakish-audacity',
      name: 'Rakish Audacity',
      level: 3,
      text: "Add your CHA modifier to Initiative rolls. You can also Sneak Attack without Advantage when the target is within 5 feet of you, no other creature is within 5 feet of you, and you don't have Disadvantage.",
      grants: { mods: [{ target: 'initiative', value: 'mod:cha' }] },
    },
    {
      id: 'panache',
      name: 'Panache',
      level: 9,
      activation: 'action',
      text: "As an action, make a Charisma (Persuasion) check against the Wisdom (Insight) of a creature that can hear you and shares a language with you. If you win and it is hostile, for 1 minute it has Disadvantage on attacks against anyone but you and can't make Opportunity Attacks against others; this ends if an ally of yours attacks it or affects it with a spell, or you get more than 60 feet apart. If it isn't hostile, it is Charmed by you for 1 minute, ending if you or your companions harm it.",
    },
    {
      id: 'elegant-maneuver',
      name: 'Elegant Maneuver',
      level: 13,
      activation: 'bonus',
      text: 'As a Bonus Action, gain Advantage on your next Dexterity (Acrobatics) or Strength (Athletics) check this turn.',
    },
    {
      id: 'master-duelist',
      name: 'Master Duelist',
      level: 17,
      uses: { count: 1, recharge: 'short' },
      text: 'When you miss with an attack roll, you can reroll it with Advantage. Once per Short or Long Rest.',
    },
  ],
};

const thief: SubclassDef = {
  id: 'thief-2014',
  classId: 'rogue',
  name: 'Thief (2014)',
  source: 'phb2014',
  summary: 'A burglar and treasure hunter with quick hands, fast climbing and a knack for any magic item (2014).',
  features: [
    {
      id: 'fast-hands',
      name: 'Fast Hands',
      level: 3,
      activation: 'bonus',
      text: "Your Cunning Action Bonus Action can also make a Dexterity (Sleight of Hand) check, use Thieves' Tools to disarm a trap or open a lock, or take the Use an Object action.",
    },
    {
      id: 'second-story-work',
      name: 'Second-Story Work',
      level: 3,
      text: "Climbing costs you no extra movement, and your running jumps go a number of feet farther equal to your DEX modifier.",
    },
    {
      id: 'supreme-sneak',
      name: 'Supreme Sneak',
      level: 9,
      text: 'You have Advantage on Dexterity (Stealth) checks if you move no more than half your Speed that turn.',
    },
    {
      id: 'use-magic-device',
      name: 'Use Magic Device',
      level: 13,
      text: 'You ignore all class, species and level requirements for using magic items.',
    },
    {
      id: 'thiefs-reflexes',
      name: "Thief's Reflexes",
      level: 17,
      text: "In the first round of a combat you take two turns: one at your Initiative and one at your Initiative minus 10. Not when you are Surprised.",
    },
  ],
};

export const SUBCLASSES_2014_3: SubclassDef[] = [
  ancients,
  crown,
  devotion,
  glory,
  redemption,
  vengeance,
  watchers,
  oathbreaker,
  beastMaster,
  drakewarden,
  feyWanderer,
  gloomStalker,
  horizonWalker,
  hunter,
  monsterSlayer,
  swarmkeeper,
  arcaneTrickster,
  assassin,
  inquisitive,
  mastermind,
  phantom,
  scout,
  soulknife,
  swashbuckler,
  thief,
];
