/**
 * The Psion class (Unearthed Arcana playtest, latest version: Psion Update), its Psionic Disciplines,
 * its subclasses (Metamorph, Psykinetic and Telepath from the Psion Update; Psi Warper from The Psion)
 * and the Psion spell list. Text is our own summary.
 */
import type { ClassDef, FeatureDef, OptionDef, SubclassDef } from '../types';

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Gain the Ability Score Improvement feat or another general feat you qualify for.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

/** Hidden subclass-spell feature granting a later batch of always-prepared spells. */
const laterSpells = (sub: string, name: string, level: number, names: string, ids: string[]): FeatureDef => ({
  id: `${sub}-spells-${level}`,
  name,
  level,
  hidden: true,
  text: `${names} are always prepared.`,
  grants: { spells: ids.map((id) => ({ id })) },
});

/** Every Psionic Discipline in the Psion Update playtest. */
const DISCIPLINES: OptionDef[] = [
  {
    id: 'biofeedback',
    name: 'Biofeedback',
    text: 'When you cast a Necromancy or Transmutation Psion spell, expend and roll up to your INT modifier in Psionic Energy Dice: gain Temporary Hit Points equal to the total + your INT modifier (min 1).',
  },
  {
    id: 'bolstering-precognition',
    name: 'Bolstering Precognition',
    text: 'When you cast an Abjuration or Divination Psion spell, expend and roll one Psionic Energy Die; a creature you can see within 60 feet (you included) adds the roll to its next D20 Test before the end of your next turn.',
  },
  {
    id: 'destructive-thoughts',
    name: 'Destructive Thoughts',
    text: 'When you cast a Conjuration or Evocation Psion spell that forces a creature you can see to save, expend and roll up to your INT modifier in Psionic Energy Dice: it takes Psychic damage equal to the total + your INT modifier (min 1), whatever its save.',
  },
  {
    id: 'devilish-tongue',
    name: 'Devilish Tongue',
    text: 'When you take the Influence action, roll a Psionic Energy Die and add it to the check. The die is spent only if that turns a failure into a success.',
  },
  {
    id: 'expanded-awareness',
    name: 'Expanded Awareness',
    text: 'When you take the Search action, roll a Psionic Energy Die and add it to the check. The die is spent only if that turns a failure into a success.',
  },
  {
    id: 'id-insinuation',
    name: 'Id Insinuation',
    text: 'When you cast an Enchantment or Illusion Psion spell that forces a save, expend and roll one Psionic Energy Die: one target you can see subtracts half the roll (round up) from its save.',
  },
  {
    id: 'inerrant-aim',
    name: 'Inerrant Aim',
    text: 'When you miss a creature with an attack roll, roll a Psionic Energy Die and add it to the roll. The die is spent only if the attack then hits.',
  },
  {
    id: 'observant-mind',
    name: 'Observant Mind',
    text: 'When you take the Study action, roll a Psionic Energy Die and add it to the check. The die is spent only if that turns a failure into a success.',
  },
  {
    id: 'psionic-backlash',
    name: 'Psionic Backlash',
    text: 'Reaction when a creature you can see hits you with an attack: expend and roll a Psionic Energy Die and reduce the damage by twice the roll + your INT modifier (min 2). The attacker then makes a WIS save or takes Psychic damage equal to the amount reduced.',
    features: [
      {
        id: 'psionic-backlash-use',
        name: 'Psionic Backlash',
        level: 2,
        activation: 'reaction',
        cost: { feature: 'psionic-power' },
        text: 'Reaction when hit by a creature you can see: spend a Psionic Energy Die to reduce the damage and possibly reflect it as Psychic damage.',
      },
    ],
  },
  {
    id: 'psionic-guards',
    name: 'Psionic Guards',
    text: 'At the start of your turn, expend a Psionic Energy Die: until your next turn starts you are immune to Charmed and Frightened (ending them if present) and have Advantage on INT saves. You can still use another discipline this turn.',
    features: [
      {
        id: 'psionic-guards-use',
        name: 'Psionic Guards',
        level: 2,
        cost: { feature: 'psionic-power' },
        text: 'At the start of your turn, spend a Psionic Energy Die to guard your mind until your next turn.',
      },
    ],
  },
  {
    id: 'sharpened-mind',
    name: 'Sharpened Mind',
    text: 'At the start of your turn, expend and roll a Psionic Energy Die and note the result. For 1 minute (or until Incapacitated) your weapon attacks, Psion spells and Psion features ignore Psychic Resistance, and once per turn you can swap one Psychic damage die for the noted number. You can still use another discipline this turn.',
    features: [
      {
        id: 'sharpened-mind-use',
        name: 'Sharpened Mind',
        level: 2,
        cost: { feature: 'psionic-power' },
        text: 'At the start of your turn, spend and roll a Psionic Energy Die to sharpen your mind for 1 minute.',
      },
    ],
  },
];

const moreDisciplines = (level: number): FeatureDef => ({
  id: `psionic-discipline-${level}`,
  name: 'Psionic Discipline',
  level,
  text: 'Learn one more Psionic Discipline.',
  choices: [{ id: 'disciplines', kind: 'option', count: 1, options: DISCIPLINES, group: 'disciplines' }],
});

export const psion: ClassDef = {
  id: 'psion',
  name: 'Psion',
  source: 'ua',
  summary: 'An Intelligence caster whose mind is a font of psionic power, fuelling spells, telekinesis and disciplines with Psionic Energy Dice (UA: Psion Update).',
  hitDie: 6,
  primary: ['int'],
  saves: ['int', 'wis'],
  skills: { count: 2, from: ['arcana', 'insight', 'intimidation', 'investigation', 'medicine', 'perception', 'persuasion'] },
  armor: [],
  weapons: ['simple'],
  multiclass: { requires: ['int'], armor: [], weapons: [] },
  spellcasting: {
    kind: 'full',
    ability: 'int',
    list: 'psion',
    cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  },
  subclassLevel: 3,
  columns: [
    { id: 'energy-die', name: 'Energy Die', values: ['d6', 'd6', 'd6', 'd6', 'd8', 'd8', 'd8', 'd8', 'd8', 'd8', 'd10', 'd10', 'd10', 'd10', 'd10', 'd10', 'd12', 'd12', 'd12', 'd12'] },
    { id: 'energy-dice', name: 'Psionic Energy Dice', values: [4, 4, 4, 4, 6, 6, 6, 6, 8, 8, 8, 8, 10, 10, 10, 10, 12, 12, 12, 12] },
    { id: 'disciplines', name: 'Disciplines', values: [0, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6] },
  ],
  features: [
    {
      id: 'psionic-power',
      name: 'Psionic Power',
      level: 1,
      uses: { count: 'col:energy-dice', recharge: 'long', pool: 'dice', shortRest: 1 },
      roll: { dice: '1{col:energy-die}', kind: 'other', label: 'Psionic Energy Die' },
      text: 'You have Psionic Energy Dice (number and size in the table) that fuel your psionic features; their save DC is your Psion spell save DC. You regain one spent die on a Short Rest and all of them on a Long Rest.',
    },
    {
      id: 'telekinetic-propel',
      name: 'Telekinetic Propel',
      level: 1,
      activation: 'bonus',
      text: 'As a Bonus Action, a Large or smaller creature you can see within 30 feet makes a STR save or is moved 5 feet straight toward or away from you. You can roll a Psionic Energy Die to move it 5 × the roll instead; the die is spent only if it fails.',
    },
    {
      id: 'telepathic-connection',
      name: 'Telepathic Connection',
      level: 1,
      activation: 'bonus',
      text: 'You have telepathy out to 30 feet. As a Bonus Action, roll a Psionic Energy Die to extend that range by 10 × the roll feet for 1 hour; the first use after each Long Rest does not spend the die.',
      grants: { senses: ['Telepathy 30 ft'] },
    },
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: 'Cast Psion spells using Intelligence; you regain slots on a Long Rest. Your Psion spells need no Verbal or Material components unless the material is consumed or has a cost. Whenever you gain a Psion level, you can swap one cantrip and one prepared spell.',
    },
    {
      id: 'subtle-telekinesis',
      name: 'Subtle Telekinesis',
      level: 1,
      text: 'You know Mage Hand. You can cast it without Somatic components and can make the hand Invisible.',
      grants: { spells: [{ id: 'mage-hand' }] },
    },
    {
      id: 'psionic-discipline',
      name: 'Psionic Discipline',
      level: 2,
      text: 'Learn two Psionic Disciplines, fuelled by your Psionic Energy Dice (more at Psion levels 5, 10, 13 and 17). Only one discipline per turn, once per turn, unless it says otherwise. Whenever you gain a Psion level, you can swap one discipline.',
      choices: [{ id: 'disciplines', kind: 'option', count: 2, options: DISCIPLINES, group: 'disciplines' }],
    },
    { id: 'subclass', name: 'Psion Subclass', level: 3, text: 'Choose a Psion subclass. You gain its features at Psion levels 3, 6, 10 and 14.' },
    asi(4),
    moreDisciplines(5),
    {
      id: 'psionic-restoration',
      name: 'Psionic Restoration',
      level: 5,
      uses: { count: 1, recharge: 'long' },
      text: 'Meditate for 1 minute to regain all your expended Psionic Energy Dice.',
    },
    {
      id: 'psionic-surge',
      name: 'Psionic Surge',
      level: 7,
      text: 'After rolling Psionic Energy Dice, you can spend one Hit Point Die to treat every 1, 2 or 3 on them as a 4.',
    },
    asi(8),
    moreDisciplines(10),
    asi(12),
    moreDisciplines(13),
    asi(16),
    moreDisciplines(17),
    {
      id: 'psionic-reserves',
      name: 'Psionic Reserves',
      level: 18,
      text: 'When you roll Initiative with fewer than four Psionic Energy Dice, you regain dice until you have four.',
    },
    {
      id: 'epic-boon',
      name: 'Epic Boon',
      level: 19,
      text: 'Gain an Epic Boon feat or another feat you qualify for (Boon of Energy Resistance is recommended).',
      choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['epicBoon', 'general'] }],
    },
    {
      id: 'enkindled-lifeforce',
      name: 'Enkindled Lifeforce',
      level: 20,
      text: 'Once per turn when you roll Psionic Energy Dice for a Psion feature or discipline, spend one or two Hit Point Dice to roll that many extra Psionic Energy Dice and add them to the total, without spending them.',
    },
  ],
  equipment: {
    items: [
      { name: 'Spear', weight: 3 },
      { name: 'Dagger', quantity: 2, weight: 1 },
      { name: 'Light Crossbow', weight: 5 },
      { name: 'Bolts', quantity: 20, weight: 0.075, kind: 'consumable' },
      { name: 'Case (crossbow bolts)', weight: 1 },
      { name: "Dungeoneer's Pack", weight: 55 },
    ],
    gold: 6,
    goldInstead: 50,
  },
};

export const metamorph: SubclassDef = {
  id: 'metamorph',
  classId: 'psion',
  name: 'Metamorph',
  source: 'ua',
  summary: 'Sculpts their own flesh into weapons and armor and bends life energy to heal or harm (UA: Psion Update).',
  features: [
    {
      id: 'metamorph-spells-3',
      name: 'Metamorph Spells',
      level: 3,
      text: 'You always have these spells prepared. Psion 3: Alter Self, Cure Wounds, Inflict Wounds, Lesser Restoration. 5: Aura of Vitality, Haste. 7: Polymorph, Stoneskin. 9: Contagion, Mass Cure Wounds.',
      grants: { spells: [{ id: 'alter-self' }, { id: 'cure-wounds' }, { id: 'inflict-wounds' }, { id: 'lesser-restoration' }] },
    },
    laterSpells('metamorph', 'Metamorph Spells', 5, 'Aura of Vitality and Haste', ['aura-of-vitality', 'haste']),
    laterSpells('metamorph', 'Metamorph Spells', 7, 'Polymorph and Stoneskin', ['polymorph', 'stoneskin']),
    laterSpells('metamorph', 'Metamorph Spells', 9, 'Contagion and Mass Cure Wounds', ['contagion', 'mass-cure-wounds']),
    {
      id: 'mutable-form',
      name: 'Mutable Form',
      level: 3,
      activation: 'bonus',
      cost: { feature: 'psionic-power' },
      roll: { dice: '1{col:energy-die}+{mod:int}', kind: 'temp' },
      text: 'As a Bonus Action, expend and roll a Psionic Energy Die to stretch your body for 1 minute: gain Temporary Hit Points equal to the roll + INT modifier (min 1), +5 feet reach, +5 feet Speed, and your Touch spells with a casting time of an action can reach 10 feet.',
    },
    {
      id: 'organic-weapons',
      name: 'Organic Weapons',
      level: 3,
      text: 'As a Magic action (or as part of the Attack action) turn a free hand into an organic weapon that lasts until you change it, fall Unconscious or revert it; you can use INT for its attack and damage rolls. Bone Blade: Simple Finesse melee, 1d8 Piercing, Advantage if an active ally is next to the target. Flesh Maul: Simple melee, 1d10 Bludgeoning, the target has Disadvantage on its next STR or CON save before its next turn. Viscera Launcher: Simple ranged 30/90 ft, 1d6 Acid, plus 1d6 Acid once per turn on a hit.',
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 6,
      text: 'You attack twice when you take the Attack action, and can replace one attack with a Psion cantrip that has a casting time of an action.',
    },
    {
      id: 'flesh-weaver',
      name: 'Flesh Weaver',
      level: 6,
      text: 'When you use Mutable Form, you can spend one more Psionic Energy Die to gain +2 AC while it lasts; meanwhile, when a spell slot spell of yours restores Hit Points, you can expend and roll a Psionic Energy Die to add the roll to the healing.',
    },
    {
      id: 'improved-mutable-form',
      name: 'Improved Mutable Form',
      level: 10,
      text: 'Mutable Form lasts 10 minutes and gives one extra benefit of your choice each time. Stony Epidermis: Advantage on Concentration saves and Resistance to one of Acid, Bludgeoning, Cold, Fire, Lightning, Piercing, Poison, Slashing or Thunder. Superior Stride: without armor, Dash as a Bonus Action and Climb and Swim Speed equal to your Speed. Unnatural Flexibility: +1 AC, squeeze through 1-inch gaps, and spend 5 feet of movement to escape nonmagical restraints or a grapple.',
    },
    {
      id: 'life-bending-weapons',
      name: 'Life-Bending Weapons',
      level: 14,
      roll: { dice: '1{col:energy-die}', kind: 'damage', label: 'Necrotic', onHit: { name: 'Life-Bending Weapons (Organic Weapon)' } },
      text: 'When you hit with your Organic Weapon, roll a Psionic Energy Die (not spent) for extra Necrotic damage. Or, once per turn cycle, expend the die instead: the target takes the roll as Necrotic damage and creatures you choose in a 30-foot Emanation heal the roll + your INT modifier.',
    },
  ],
};

export const psykinetic: SubclassDef = {
  id: 'psykinetic',
  classId: 'psion',
  name: 'Psykinetic',
  source: 'ua',
  summary: 'Shapes telekinetic force into barriers, flight and crushing blows (UA: Psion Update).',
  features: [
    {
      id: 'psykinetic-spells-3',
      name: 'Psykinetic Spells',
      level: 3,
      text: "You always have these spells prepared. Psion 3: Cloud of Daggers, Levitate, Shield, Thunderwave. 5: Slow, Telekinetic Crush. 7: Otiluke's Resilient Sphere, Stone Shape. 9: Telekinesis, Wall of Force.",
      grants: { spells: [{ id: 'cloud-of-daggers' }, { id: 'levitate' }, { id: 'shield' }, { id: 'thunderwave' }] },
    },
    laterSpells('psykinetic', 'Psykinetic Spells', 5, 'Slow and Telekinetic Crush', ['slow', 'telekinetic-crush']),
    laterSpells('psykinetic', 'Psykinetic Spells', 7, "Otiluke's Resilient Sphere and Stone Shape", ['resilient-sphere', 'stone-shape']),
    laterSpells('psykinetic', 'Psykinetic Spells', 9, 'Telekinesis and Wall of Force', ['telekinesis', 'wall-of-force']),
    {
      id: 'stronger-telekinesis',
      name: 'Stronger Telekinesis',
      level: 3,
      text: 'Your Mage Hand has 30 feet more range and can carry up to 20 pounds.',
    },
    {
      id: 'telekinetic-techniques',
      name: 'Telekinetic Techniques',
      level: 3,
      text: 'For Telekinetic Propel you can roll 1d4 instead of a Psionic Energy Die. When a target fails its save against Propel, add one effect: Boost (its Speed +10 feet until your next turn), Disorient (no Opportunity Attacks until its next turn) or Telekinetic Bolt (Force damage equal to the Psionic Energy Die roll).',
    },
    {
      id: 'destructive-trance',
      name: 'Destructive Trance',
      level: 6,
      cost: { feature: 'psionic-power' },
      text: 'At the start of your turn, expend a Psionic Energy Die: for 10 minutes you have a 20-foot Fly Speed and can hover, and when you cast a Psion spell with a spell slot, roll a Psionic Energy Die (not spent) and add it to one damage roll.',
    },
    {
      id: 'rebounding-field',
      name: 'Rebounding Field',
      level: 6,
      cost: { feature: 'psionic-power' },
      roll: { dice: '1{col:energy-die}+{mod:int}', kind: 'damage', label: 'Force' },
      text: 'When your Shield makes the triggering attack miss, you can expend a Psionic Energy Die: the attacker makes a DEX save, taking Force damage equal to a Psionic Energy Die roll + INT modifier (half on a success). You gain Temporary Hit Points equal to the damage dealt.',
    },
    {
      id: 'enhanced-telekinetic-crush',
      name: 'Enhanced Telekinetic Crush',
      level: 10,
      text: 'When you cast Telekinetic Crush, you can expend a Psionic Energy Die: every creature in the area has its Speed halved until your next turn whatever its save, and you add the die roll to one damage roll.',
    },
    {
      id: 'heightened-telekinesis',
      name: 'Heightened Telekinesis',
      level: 14,
      text: 'You can cast Telekinesis by spending four Psionic Energy Dice instead of a slot. Cast this way it can skip Concentration (lasting 1 minute) and can affect Gargantuan creatures and objects.',
    },
  ],
};

export const telepath: SubclassDef = {
  id: 'telepath',
  classId: 'psion',
  name: 'Telepath',
  source: 'ua',
  summary: 'A master of mind magic who shields allies, reads thoughts unseen and scrambles foes (UA: Psion Update).',
  features: [
    {
      id: 'mind-infiltrator',
      name: 'Mind Infiltrator',
      level: 3,
      text: 'When you cast Detect Thoughts, you can expend a Psionic Energy Die so it needs no components or Concentration, and a target that fails its save against Read Thoughts does not notice you probing.',
    },
    {
      id: 'telepath-spells-3',
      name: 'Telepath Spells',
      level: 3,
      text: "You always have these spells prepared. Psion 3: Bane, Command, Detect Thoughts, Mind Spike. 5: Counterspell, Slow. 7: Compulsion, Confusion. 9: Modify Memory, Yolande's Regal Presence.",
      grants: { spells: [{ id: 'bane' }, { id: 'command' }, { id: 'detect-thoughts' }, { id: 'mind-spike' }] },
    },
    laterSpells('telepath', 'Telepath Spells', 5, 'Counterspell and Slow', ['counterspell', 'slow']),
    laterSpells('telepath', 'Telepath Spells', 7, 'Compulsion and Confusion', ['compulsion', 'confusion']),
    laterSpells('telepath', 'Telepath Spells', 9, "Modify Memory and Yolande's Regal Presence", ['modify-memory', 'yolandes-regal-presence']),
    {
      id: 'telepathic-distraction',
      name: 'Telepathic Distraction',
      level: 3,
      activation: 'reaction',
      roll: { dice: '1{col:energy-die}', kind: 'other', label: 'Subtracted from the attack roll' },
      text: 'Reaction when a creature you can see within your telepathy range hits with an attack: roll a Psionic Energy Die and subtract it from the roll. The die is spent only if the attack then misses.',
    },
    {
      id: 'bulwark-mind',
      name: 'Bulwark Mind',
      level: 6,
      cost: { feature: 'psionic-power' },
      text: 'At the start of your turn, expend a Psionic Energy Die: for 10 minutes you have Psychic Resistance and add a Psionic Energy Die roll (not spent) to your INT, WIS and CHA saves, unless you are Incapacitated.',
    },
    {
      id: 'potent-thoughts',
      name: 'Potent Thoughts',
      level: 6,
      text: 'Your telepathy reaches 60 feet, and you add your INT modifier to the damage of your Psion cantrips.',
      grants: { senses: ['Telepathy 60 ft'] },
    },
    {
      id: 'telepathic-bolstering',
      name: 'Telepathic Bolstering',
      level: 10,
      activation: 'reaction',
      roll: { dice: '1{col:energy-die}', kind: 'other', label: 'Added to the d20' },
      text: 'Reaction when you or a creature you can see within your telepathy range fails an ability check or misses an attack: roll a Psionic Energy Die and add it to the d20. The die is spent only if that turns it into a success or hit.',
    },
    {
      id: 'scramble-minds',
      name: 'Scramble Minds',
      level: 14,
      text: "You can cast Confusion by spending four Psionic Energy Dice instead of a slot. Cast this way its Sphere has a 30-foot radius, one creature you choose in it automatically succeeds, and you pick each affected creature's behavior on its turn instead of it rolling.",
    },
  ],
};

export const psiWarper: SubclassDef = {
  id: 'psi-warper',
  classId: 'psion',
  name: 'Psi Warper',
  source: 'ua',
  summary: 'Warps the space between things, teleporting self, allies and foes around the battlefield (UA: The Psion).',
  features: [
    {
      id: 'psi-warper-spells-3',
      name: 'Psi Warper Spells',
      level: 3,
      text: 'You always have these spells prepared. Psion 3: Expeditious Retreat, Feather Fall, Misty Step, Shatter. 5: Blink, Haste. 7: Banishment, Dimension Door. 9: Steel Wind Strike, Teleportation Circle.',
      grants: { spells: [{ id: 'expeditious-retreat' }, { id: 'feather-fall' }, { id: 'misty-step' }, { id: 'shatter' }] },
    },
    laterSpells('psi-warper', 'Psi Warper Spells', 5, 'Blink and Haste', ['blink', 'haste']),
    laterSpells('psi-warper', 'Psi Warper Spells', 7, 'Banishment and Dimension Door', ['banishment', 'dimension-door']),
    laterSpells('psi-warper', 'Psi Warper Spells', 9, 'Steel Wind Strike and Teleportation Circle', ['steel-wind-strike', 'teleportation-circle']),
    {
      id: 'teleportation',
      name: 'Teleportation',
      level: 3,
      uses: { count: 1, recharge: 'long' },
      grants: { spells: [{ id: 'misty-step' }] },
      text: 'Once per Long Rest you can cast Misty Step without a spell slot; spend a Psionic Energy Die (no action) to restore that use.',
    },
    {
      id: 'warp-propel',
      name: 'Warp Propel',
      level: 3,
      text: 'When a target fails its save against Telekinetic Propel, you can instead teleport it to an unoccupied space you can see within 30 feet of you on your horizontal level.',
    },
    {
      id: 'warp-space',
      name: 'Warp Space',
      level: 6,
      text: "When you cast Shatter, you can expend a Psionic Energy Die to make its Sphere 20 feet in radius; creatures that fail the save are pulled to the nearest unoccupied space to the Sphere's center.",
    },
    {
      id: 'teleporter-combat',
      name: 'Teleporter Combat',
      level: 6,
      text: 'Right after you cast Misty Step, you can cast a Psion cantrip with a casting time of an action as part of that Bonus Action.',
    },
    {
      id: 'duplicitous-target',
      name: 'Duplicitous Target',
      level: 10,
      activation: 'reaction',
      text: 'Reaction when a creature you can see attacks you: expend a Psionic Energy Die to swap places by teleport with a willing, non-Incapacitated creature you can see within 30 feet; it becomes the target of the attack.',
    },
    {
      id: 'mass-teleportation',
      name: 'Mass Teleportation',
      level: 14,
      activation: 'action',
      text: 'As a Magic action, spend four Psionic Energy Dice to teleport up to your INT modifier (min 1) Huge or smaller creatures within 30 feet to unoccupied spaces you can see within 150 feet. Unwilling creatures resist with a WIS save against your spell save DC.',
    },
  ],
};

export const PSION_SUBCLASSES: SubclassDef[] = [metamorph, psykinetic, telepath, psiWarper];

/** Every spell on the Psion spell list (Psion Update), plus Mind Blast (UA: Underdark Options). */
export const PSION_SPELL_LIST: string[] = [
  // Cantrips
  'blade-ward', 'dancing-lights', 'friends', 'light', 'mage-hand', 'mending', 'message', 'mind-sliver', 'minor-illusion',
  'prestidigitation', 'telekinetic-fling', 'true-strike',
  // Level 1
  'animal-friendship', 'charm-person', 'command', 'comprehend-languages', 'detect-magic', 'dissonant-whispers', 'feather-fall',
  'identify', 'jump', 'life-siphon', 'longstrider', 'mage-armor', 'sanctuary', 'shield', 'silent-image', 'sleep',
  'speak-with-animals', 'hideous-laughter', 'floating-disk', 'thunderwave',
  // Level 2
  'animal-messenger', 'blindness-deafness', 'calm-emotions', 'crown-of-madness', 'detect-thoughts', 'ectoplasmic-trail', 'ego-whip',
  'enhance-ability', 'enlarge-reduce', 'enthrall', 'heat-metal', 'hold-person', 'invisibility', 'knock', 'levitate',
  'locate-animals-or-plants', 'locate-object', 'magic-mouth', 'mind-spike', 'mirror-image', 'phantasmal-force', 'see-invisibility',
  'shatter', 'silence', 'suggestion', 'tashas-mind-whip', 'zone-of-truth',
  // Level 3
  'bestow-curse', 'bleeding-darkness', 'clairvoyance', 'dispel-magic', 'enemies-abound', 'fear', 'fly', 'hypnotic-pattern',
  'intellect-fortress', 'major-image', 'nondetection', 'sending', 'summon-astral-entity', 'telekinetic-crush', 'tongues',
  // Level 4
  'arcane-eye', 'banishment', 'charm-monster', 'compulsion', 'confusion', 'dimension-door', 'freedom-of-movement',
  'greater-invisibility', 'hallucinatory-terrain', 'life-inversion-field', 'locate-creature', 'phantasmal-killer', 'polymorph',
  'raulothims-psychic-lance', 'summon-aberration',
  // Level 5
  'animate-objects', 'awaken', 'contact-other-plane', 'dominate-person', 'dream', 'geas', 'hold-monster', 'legend-lore', 'mislead',
  'modify-memory', 'telepathic-bond', 'scrying', 'seeming', 'synaptic-static', 'telekinesis', 'teleportation-circle',
  // Level 6
  'blade-barrier', 'disintegrate', 'eyebite', 'find-the-path', 'mass-suggestion', 'mental-prison', 'move-earth',
  'irresistible-dance', 'programmed-illusion', 'psionic-blast', 'thought-form', 'true-seeing', 'mind-blast',
  // Level 7
  'etherealness', 'forcecage', 'mirage-arcane', 'plane-shift', 'power-word-fortify', 'project-image', 'reverse-gravity', 'teleport',
  // Level 8
  'abi-dalzims-horrid-wilting', 'antimagic-field', 'antipathy-sympathy', 'befuddlement', 'dominate-monster', 'glibness', 'maze',
  'mind-blank', 'power-word-stun', 'telepathy',
  // Level 9
  'astral-projection', 'foresight', 'power-word-heal', 'power-word-kill', 'psychic-scream', 'shapechange', 'time-stop', 'weird',
];
