/**
 * Unearthed Arcana playtest subclasses (latest version of each) for the Barbarian, Cleric, Druid,
 * Fighter and Monk. Text is our own short summary of the playtest rules.
 */
import { ARTISANS_TOOLS } from '../srd/equipment';
import type { FeatureDef, SubclassDef } from '../types';

type SpellRow = [level: number, spells: [id: string, name: string][]];

/** Subclass spells: one visible feature at level 3 listing every spell, hidden ones granting the later batches. */
function subclassSpells(sub: string, title: string, rows: SpellRow[], extra = ''): FeatureDef[] {
  const list = rows.map(([level, spells]) => `Level ${level}: ${spells.map((s) => s[1]).join(', ')}.`).join(' ');
  return rows.map(([level, spells], i) => {
    const names = spells.map((s) => s[1]);
    const joined = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    return {
      id: `${sub}-spells-${level}`,
      name: `${title} Spells`,
      level,
      ...(i === 0
        ? { text: `You always have these spells prepared.${extra ? ` ${extra}` : ''} ${list}` }
        : { hidden: true, text: `${joined} ${names.length > 1 ? 'are' : 'is'} always prepared.` }),
      grants: { spells: spells.map(([id]) => ({ id })) },
    };
  });
}

const MONK_SKILLS = ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'] as const;

// ---------------------------------------------------------------- Barbarian

export const pathOfTheAncestralGuardian: SubclassDef = {
  id: 'ancestral-guardian',
  classId: 'barbarian',
  name: 'Path of the Ancestral Guardian',
  source: 'ua',
  summary: 'A raging protector whose guardian spirits harry and punish the foes it strikes and shield its allies. (UA: Subclasses Update)',
  features: [
    {
      id: 'spiritual-protectors',
      name: 'Spiritual Protectors',
      level: 3,
      roll: { dice: '1d6', kind: 'damage', label: 'Acid, Cold, Fire, Force, Lightning or Thunder', onHit: { name: 'Spiritual Protectors: Strike (while raging)', whileEffect: 'rage' } },
      text: "While raging, a creature you hit with a weapon or Unarmed Strike suffers one effect of your choice. Distract: until the start of your next turn it has Disadvantage on attacks against anyone but you (or another Barbarian with this feature). Protect: until the end of its next turn, the next creature other than you it hits with an attack has Resistance to that attack's damage. Strike: it takes an extra 1d6 Acid, Cold, Fire, Force, Lightning or Thunder damage (your choice).",
    },
    {
      id: 'spirit-shield',
      name: 'Spirit Shield',
      level: 6,
      activation: 'reaction',
      roll: { dice: '{col:rage-damage}d6', kind: 'other', label: 'Damage prevented' },
      text: 'While raging, when a creature you can see within 30 feet of you takes damage, reduce that damage by a number of d6s equal to your Rage Damage bonus.',
    },
    {
      id: 'consult-the-spirits',
      name: 'Consult the Spirits',
      level: 10,
      uses: { count: 1, recharge: 'short' },
      text: 'Cast Augury or Clairvoyance without a spell slot or Material components, using Wisdom. Your Clairvoyance sensor is one of your invisible guardian spirits.',
      grants: { spells: [{ id: 'augury', ability: 'wis' }, { id: 'clairvoyance', ability: 'wis' }] },
    },
    {
      id: 'vengeful-spirits',
      name: 'Vengeful Spirits',
      level: 14,
      text: 'Once per turn, when you roll 18–20 on the d20 for a Melee weapon attack made as part of the Attack action, you can make one extra attack with the same weapon as part of that action.',
    },
  ],
};

export const pathOfIrradiance: SubclassDef = {
  id: 'irradiance',
  classId: 'barbarian',
  name: 'Path of Irradiance',
  source: 'ua',
  summary: 'A warrior burning with toxic Underdark light that reveals the hidden, dispels darkness and sears its foes. (UA: Underdark Options 3)',
  features: [
    {
      id: 'radiant-rage',
      name: 'Radiant Rage',
      level: 3,
      text: "While raging you have Resistance to Radiant damage and shed Bright Light in a 20-foot radius. A creature you hit with Reckless Attack while raging sheds Bright Light in a 10-foot radius until the end of your next turn; while it shines it can't benefit from being Invisible and attackers that can see it have Advantage against it.",
    },
    {
      id: 'piercing-irradiance',
      name: 'Piercing Irradiance',
      level: 6,
      text: "Enemies in your Radiant Rage light can't benefit from being Invisible, and magical darkness (such as the Darkness spell) inside that light is dispelled.",
    },
    {
      id: 'infectious-irradiance',
      name: 'Infectious Irradiance',
      level: 10,
      text: 'Your Brutal Strike damage can be Radiant instead of its usual type, and you gain a new Brutal Strike option, Toxic Blow: the target has Disadvantage on attack rolls until the end of its next turn.',
    },
    {
      id: 'consuming-rage',
      name: 'Consuming Rage',
      level: 14,
      text: 'Once per turn while raging, when you hit with a Strength-based attack you can expend and roll Hit Dice up to your Rage Damage bonus; the target takes Radiant damage equal to the total. Your Radiant Rage light grows to a 30-foot radius.',
    },
  ],
};

export const pathOfLament: SubclassDef = {
  id: 'lament',
  classId: 'barbarian',
  name: 'Path of Lament',
  source: 'ua',
  summary: 'A grief-fuelled berserker whose wail deafens and wounds, who terrifies foes and finally rages as something undead. (UA: Villainous Options 2)',
  features: [
    {
      id: 'banshees-wail',
      name: "Banshee's Wail",
      level: 3,
      activation: 'bonus',
      uses: { count: 'mod:con', recharge: 'long' },
      roll: { dice: '{col:rage-damage}d12', kind: 'damage', label: 'Psychic' },
      text: 'When you start a Rage, or as a Bonus Action while raging, each creature you choose in a 30-foot Emanation makes a CON save (DC 8 + CON mod + PB). Fail: Psychic damage of a number of d12s equal to your Rage Damage bonus and Deafened for 1 minute. Success: half damage. You can spend a use of Rage (no action) to regain all uses.',
    },
    {
      id: 'commune-with-the-dead',
      name: 'Commune with the Dead',
      level: 6,
      text: 'You can cast Speak with Dead, but only as a Ritual. Wisdom is your spellcasting ability for it.',
      grants: { spells: [{ id: 'speak-with-dead', ability: 'wis' }] },
    },
    {
      id: 'horrifying-strike',
      name: 'Horrifying Strike',
      level: 6,
      roll: { dice: '', kind: 'other', label: 'WIS save or Frightened', onHit: { weapon: 'melee', oncePerTurn: true, whileEffect: 'rage' } },
      text: 'Once per turn while raging, when you hit with a Strength-based attack the target must pass a WIS save (DC 8 + CON mod + PB) or be Frightened until the start of your next turn.',
    },
    {
      id: 'otherworldly-anguish',
      name: 'Otherworldly Anguish',
      level: 10,
      text: "A creature that fails its save against Banshee's Wail while at or below twice your Barbarian level in Hit Points drops to 0 Hit Points instead of taking damage. You can't be possessed, and while raging you have Resistance to Cold and Necrotic damage.",
    },
    {
      id: 'sorrow-form',
      name: 'Sorrow Form',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: "When you start a Rage, become Undead for 1 minute or until you drop to 0 Hit Points: you are immune to Charmed and Frightened (ending them) and can't gain Exhaustion, and a creature that fails its Horrifying Strike save takes 2d10 Necrotic damage that you regain as Hit Points.",
    },
  ],
};

export const pathOfTheStormHerald: SubclassDef = {
  id: 'storm-herald',
  classId: 'barbarian',
  name: 'Path of the Storm Herald',
  source: 'ua',
  summary: 'A barbarian wrapped in a raging aura of desert heat, sea lightning or tundra frost. (UA: Subclasses Update)',
  features: [
    {
      id: 'storm-aura',
      name: 'Storm Aura',
      level: 3,
      activation: 'bonus',
      text: "When you start a Rage, pick Desert, Sea or Tundra: a 10-foot Emanation lasts for the Rage. Its effect fires when you rage and again as a Bonus Action on each of your turns (save DC 8 + PB + CON mod). Desert: creatures in it (you may exempt one) pass a DEX save or take Fire damage of d4s equal to your Rage Damage bonus. Sea: one creature makes a DEX save, taking Lightning damage of d6s equal to your Rage Damage bonus, half on a success. Tundra: one creature must pass a STR save or subtract d4s equal to your Rage Damage bonus from its next damage roll before your next turn.",
    },
    {
      id: 'storm-soul',
      name: 'Storm Soul',
      level: 6,
      text: "Based on the last aura you chose: Desert gives Fire Resistance and lets you ignite an unattended flammable object you touch (Magic action). Sea gives Lightning Resistance, water breathing and a Swim Speed equal to your Speed. Tundra gives Cold Resistance and lets you freeze a 5-foot Cube of water for 1 minute (Magic action, fails if a creature is in it).",
    },
    {
      id: 'shielding-storm',
      name: 'Shielding Storm',
      level: 10,
      text: 'Creatures of your choice inside your Storm Aura share the damage Resistance your Storm Soul gives you.',
    },
    {
      id: 'raging-storm',
      name: 'Raging Storm',
      level: 14,
      text: "Desert: once per turn, a creature that fails its aura save catches fire for 1 minute or until your Rage ends, taking 1d4 extra Fire damage (2d4 total) at the start of its turns. Sea: after the bolt, lightning jumps to a second target within 30 feet of the first, which makes the same save. Tundra: once per turn, a creature that fails its aura save takes 2d4 Cold damage and has its Speed halved until the end of its next turn.",
    },
  ],
};

export const pathOfUnlight: SubclassDef = {
  id: 'unlight',
  classId: 'barbarian',
  name: 'Path of Unlight',
  source: 'ua',
  summary: 'An earlier playtest of Irradiance: a radiant Underdark warrior who burns attackers, senses foes and blinds a crowd. (UA: Underdark Options)',
  features: [
    {
      id: 'radiant-rage',
      name: 'Radiant Rage',
      level: 3,
      text: 'While raging you shed Bright Light in a 20-foot radius, and a creature that hits you with a melee attack takes Radiant damage equal to your Rage Damage bonus.',
    },
    {
      id: 'unlight-revelation',
      name: 'Unlight Revelation',
      level: 6,
      text: 'Gain proficiency in Perception (if you lack it) and Expertise in it. While raging you have Blindsight out to the radius of your Radiant Rage Bright Light.',
      grants: { skills: ['perception'], expertise: ['perception'] },
    },
    {
      id: 'infectious-unlight',
      name: 'Infectious Unlight',
      level: 10,
      text: 'Your Brutal Strike damage can be Radiant, and you gain a new Brutal Strike option, Radiant Infection: for 1 minute the target sheds Bright Light in a 10-foot radius and takes 1d6 Radiant damage at the start of each of its turns, repeating a CON save (DC 8 + STR mod + PB) at the end of each turn to end it.',
    },
    {
      id: 'harbinger-of-unlight',
      name: 'Harbinger of Unlight',
      level: 10,
      text: 'You have Resistance to Radiant damage.',
      grants: { resistances: ['radiant'] },
    },
    {
      id: 'brilliant-rage',
      name: 'Brilliant Rage',
      level: 14,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '1d12', kind: 'damage', label: 'Radiant' },
      text: 'Your raging light grows to a 30-foot radius. As a Bonus Action, each creature you choose within 30 feet makes a CON save (DC 8 + STR mod + PB): fail, 1d12 Radiant damage and Blinded until the end of your next turn; success, half damage. Spend a Rage use (no action) to regain this.',
    },
  ],
};

// ---------------------------------------------------------------- Cleric

export const freedomDomain: SubclassDef = {
  id: 'freedom',
  classId: 'cleric',
  name: 'Freedom Domain',
  source: 'ua',
  summary: 'A priest of liberty who breaks bonds, moves unhindered and frees allies from what holds them. (UA: Underdark Options 3)',
  features: [
    ...subclassSpells('freedom', 'Freedom Domain', [
      [3, [['feather-fall', 'Feather Fall'], ['jump', 'Jump'], ['knock', 'Knock'], ['misty-step', 'Misty Step']]],
      [5, [['fly', 'Fly'], ['gaseous-form', 'Gaseous Form']]],
      [7, [['dimension-door', 'Dimension Door'], ['freedom-of-movement', 'Freedom of Movement']]],
      [9, [['greater-restoration', 'Greater Restoration'], ['passwall', 'Passwall']]],
    ]),
    {
      id: 'invoke-liberty',
      name: 'Invoke Liberty',
      level: 3,
      activation: 'action',
      text: 'Magic action, spend a Channel Divinity: each ally in a 30-foot Emanation can end Charmed, Frightened, Grappled or Restrained on itself, then use its Reaction to move up to its Speed without provoking Opportunity Attacks. From Cleric level 9 it can also end Paralyzed, Petrified or Stunned.',
    },
    {
      id: 'unencumbered-grace',
      name: 'Unencumbered Grace',
      level: 3,
      text: 'Without armor, your base AC is 10 + DEX mod + WIS mod (a Shield still works). Gain proficiency in Acrobatics, or Expertise if you already have it.',
      grants: { unarmoredAc: { abilities: ['wis'] }, skills: ['acrobatics'] },
    },
    {
      id: 'unstoppable',
      name: 'Unstoppable',
      level: 6,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'As a Bonus Action, cast a cantrip and move up to your Speed without provoking Opportunity Attacks. You also gain proficiency in Dexterity saves (or another save you lack, if you have it).',
      grants: { saves: ['dex'] },
    },
    {
      id: 'word-of-freedom',
      name: 'Word of Freedom',
      level: 17,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Magic action: cast Freedom of Movement without a spell slot on every ally within 30 feet; their Speed also rises by 30 feet for the duration.',
    },
  ],
};

export const pestilenceDomain: SubclassDef = {
  id: 'pestilence',
  classId: 'cleric',
  name: 'Pestilence Domain',
  source: 'ua',
  summary: 'A priest of plague and rot who exhausts foes with a withering aura and bursts the fallen into contagion. (UA: Villainous Options)',
  features: [
    {
      id: 'blight-weaver',
      name: 'Blight Weaver',
      level: 3,
      text: 'You have Resistance to Necrotic and Poison damage and immunity to magical contagions. Damage from your Cleric spells and features ignores Necrotic and Poison Resistance, and you can swap such damage between those two types.',
      grants: { resistances: ['necrotic', 'poison'] },
    },
    ...subclassSpells('pestilence', 'Pestilence Domain', [
      [3, [['detect-poison-and-disease', 'Detect Poison and Disease'], ['protection-from-poison', 'Protection from Poison'], ['ray-of-enfeeblement', 'Ray of Enfeeblement'], ['ray-of-sickness', 'Ray of Sickness']]],
      [5, [['stinking-cloud', 'Stinking Cloud'], ['vampiric-touch', 'Vampiric Touch']]],
      [7, [['blight', 'Blight'], ['giant-insect', 'Giant Insect']]],
      [9, [['contagion', 'Contagion'], ['insect-plague', 'Insect Plague']]],
    ]),
    {
      id: 'plague-blessing',
      name: 'Plague Blessing',
      level: 3,
      activation: 'action',
      text: "Magic action, spend a Channel Divinity: a 5-foot Emanation of plague surrounds you or a willing creature you touch for 1 minute (ends if you dismiss or recreate it or are Incapacitated). Chosen creatures starting their turn in it pass a CON save against your spell save DC or gain 1 Exhaustion level, up to a maximum level equal to your WIS mod (minimum 1).",
    },
    {
      id: 'virulent-burst',
      name: 'Virulent Burst',
      level: 6,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      roll: { dice: '3d6', kind: 'damage', label: 'Necrotic or Poison (Toxic Infection)' },
      text: 'When an enemy within 60 feet drops to 0 Hit Points, plague bursts in a 10-foot Emanation from it (20 feet if it had any Exhaustion). Chosen creatures make a CON save against your spell save DC; on a fail pick one: Putrid Shock (Incapacitated with Speed 0 until the end of its next turn) or Toxic Infection (3d6 Necrotic or Poison damage).',
    },
    {
      id: 'vermin-form',
      name: 'Vermin Form',
      level: 17,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: "Become a Medium swarm of Tiny pests for 10 minutes, keeping your stats and gear: immune to Grappled, Paralyzed, Prone and Restrained; Resistance to Bludgeoning, Piercing and Slashing; you can share spaces and have a Climb Speed equal to your Speed (ceilings included). An enemy whose space you enter, or that enters or ends its turn in yours, takes Necrotic, Piercing or Poison damage equal to your WIS mod (once per turn). Spend a level 5+ spell slot to use it again.",
    },
  ],
};

// ---------------------------------------------------------------- Druid

export const circleOfTheTitan: SubclassDef = {
  id: 'titan',
  classId: 'druid',
  name: 'Circle of the Titan',
  source: 'ua',
  summary: 'A druid who wild shapes into a colossal behemoth, leviathan or insectoid titan to tear down what harms nature. (UA: Villainous Options Revisited)',
  features: [
    ...subclassSpells(
      'titan',
      'Circle of the Titan',
      [
        [3, [['enlarge-reduce', 'Enlarge/Reduce'], ['thaumaturgy', 'Thaumaturgy'], ['thunderwave', 'Thunderwave']]],
        [5, [['fear', 'Fear']]],
        [7, [['fire-shield', 'Fire Shield']]],
        [9, [['destructive-wave', 'Destructive Wave']]],
      ],
      'You can cast them while in your Titan Form.',
    ),
    {
      id: 'titan-form',
      name: 'Titan Form',
      level: 3,
      activation: 'bonus',
      cost: { feature: 'wild-shape' },
      roll: { dice: '{at:3=1d8,6=2d8,12=3d8}+{mod:wis}', kind: 'damage', label: 'Rend' },
      text: "When you Wild Shape (spending a Wild Shape use) you can take a Large Titan Form for up to 10 minutes instead: AC 13 + WIS mod, Temporary HP 4 × Druid level, STR and DEX equal your WIS, Darkvision 60 ft, double damage to objects, Speed 40 ft. Turning it on here sets your AC, STR, DEX, size and Temporary HP. Rend: melee attack roll using your spell attack bonus, reach 10 ft, 1d8 + WIS mod (2d8 at Druid 6, 3d8 at 12); two Rends with Multiattack from Druid 5. Pick a shape: Behemoth (Slashing, Climb 40 ft, Incandescent Breath), Leviathan (Bludgeoning, Swim 40 ft, amphibious) or Insectoid (Piercing, Energizing Pollen).",
    },
    {
      id: 'incandescent-breath',
      name: 'Titan Form: Incandescent Breath',
      level: 3,
      activation: 'action',
      roll: { dice: '2d10', kind: 'damage', label: 'Radiant' },
      text: "Behemoth only. Spend a level 1+ spell slot to breathe a 60-foot Line: each creature in it makes a DEX save against your spell save DC, taking 2d10 Radiant for each slot level on a failure (a number of 2d10 rolls equal to that slot's level), or half as much on a success.",
    },
    {
      id: 'energizing-pollen',
      name: 'Titan Form: Energizing Pollen',
      level: 3,
      activation: 'action',
      roll: { dice: '2d6', kind: 'other', label: 'Healing for each creature you pass' },
      text: "Insectoid only. Spend a level 1+ spell slot to move up to half your Speed without provoking Opportunity Attacks; each creature of your choice you pass within 5 feet regains 2d6 Hit Points for each slot level (a number of 2d6 rolls equal to that slot's level), once per turn for each creature.",
    },
    {
      id: 'dire-impact',
      name: 'Dire Impact',
      level: 6,
      text: 'Your Rend can deal Acid, Cold, Fire, Lightning or Thunder damage instead. Once per turn, right after moving at least half your Speed in Titan Form, creatures in a 10-foot Emanation must pass a CON save against your spell save DC or fall Prone.',
    },
    {
      id: 'primal-havoc',
      name: 'Primal Havoc',
      level: 10,
      text: "Your Titan Form can be Huge. When you take a Huge or larger form you can spend a level 1+ slot for +AC equal to half its level (round up). While Huge or larger, snow, ice, rubble and undergrowth don't slow you. New form actions: Behemoth Rampager and Leviathan Toxic Stench (below); the Insectoid gains Fly 40 ft and Flyby.",
    },
    {
      id: 'rampager',
      name: 'Titan Form: Rampager',
      level: 10,
      activation: 'bonus',
      roll: { dice: '1d10', kind: 'damage', label: 'Bludgeoning (already Prone)' },
      text: "Behemoth only. Spend a level 1+ spell slot to move up to half your Speed without provoking Opportunity Attacks. Each enemy at least two sizes smaller whose space you enter makes a STR save against your spell save DC or falls Prone; one that is already Prone takes 1d10 Bludgeoning for each slot level instead (a number of 1d10 rolls equal to that slot's level).",
    },
    {
      id: 'toxic-stench',
      name: 'Titan Form: Toxic Stench',
      level: 10,
      activation: 'bonus',
      roll: { dice: '2d4', kind: 'damage', label: 'Poison' },
      text: "Leviathan only. Spend a level 1+ spell slot: creatures of your choice within 10 feet make a CON save against your spell save DC or take 2d4 Poison for each slot level (a number of 2d4 rolls equal to that slot's level) and are Poisoned until the start of your next turn.",
    },
    {
      id: 'monstrous-appetite',
      name: 'Monstrous Appetite',
      level: 14,
      roll: { dice: '{mod:wis}d12', kind: 'damage', label: 'Acid (each swallowed creature, start of your turn)' },
      text: "Your Titan Form can be Gargantuan. Once per turn while Huge or larger, a Rend hit can Grapple the target (escape DC = spell save DC; one at a time). While Gargantuan, as a Bonus Action a Large or smaller creature you grapple must pass a STR save or be swallowed: Blinded, Restrained, Total Cover, and Acid damage of a number of d12s equal to your WIS mod at the start of your turns. You can hold up to your WIS mod creatures while you keep Concentration; otherwise they spill out Prone within 10 feet.",
    },
  ],
};

export const circleOfPreservation: SubclassDef = {
  id: 'preservation',
  classId: 'druid',
  name: 'Circle of Preservation',
  source: 'ua',
  summary: 'A conservationist who raises a moving patch of revitalizing land that shields allies and punishes despoilers. (UA: Apocalyptic Subclasses)',
  features: [
    ...subclassSpells('preservation', 'Circle of Preservation', [
      [3, [['bless', 'Bless'], ['lesser-restoration', 'Lesser Restoration'], ['protection-from-poison', 'Protection from Poison'], ['sanctuary', 'Sanctuary']]],
      [5, [['beacon-of-hope', 'Beacon of Hope'], ['plant-growth', 'Plant Growth']]],
      [7, [['aura-of-life', 'Aura of Life'], ['death-ward', 'Death Ward']]],
      [9, [['greater-restoration', 'Greater Restoration'], ['hallow', 'Hallow']]],
    ]),
    {
      id: 'preserved-land',
      name: 'Preserved Land',
      level: 3,
      activation: 'bonus',
      roll: { dice: '1d4+{level}', kind: 'temp', label: 'Bolster', touch: true },
      text: 'Spend a Wild Shape use to fill a 15-foot Cube on the ground within 120 feet with life for 1 minute (ends if you are Incapacitated, more than 120 feet away, or die). A creature ending its turn inside gains one: Bolster (1d4 + Druid level Temporary HP) or Purify (end one Frightened or Poisoned effect). You can move the Cube 30 feet as a Bonus Action on later turns.',
    },
    {
      id: 'student-of-preservation',
      name: 'Student of Preservation',
      level: 3,
      text: "Your Druid spells skip Material components unless they are consumed or have a cost, and a consumed component has a 10% chance not to be used up. You gain proficiency with one type of Artisan's Tools.",
      choices: [{ id: 'tool', kind: 'tool', count: 1, from: ARTISANS_TOOLS, label: "Artisan's Tools" }],
    },
    {
      id: 'improved-preservation',
      name: 'Improved Preservation',
      level: 6,
      roll: { dice: '2d10', kind: 'damage', label: 'Radiant' },
      text: 'You and allies in your Preserved Land add your WIS mod (minimum +1) to CON saves. An enemy the Cube moves into, or that enters or ends its turn in it, makes a WIS save against your spell save DC (once per turn): fail, 2d10 Radiant damage and half Speed until the end of its next turn; success, half damage.',
    },
    {
      id: 'facilitated-restoration',
      name: 'Facilitated Restoration',
      level: 10,
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'Cast Lesser Restoration or Greater Restoration without a spell slot or components, WIS modifier times (minimum once) per Long Rest.',
      grants: { spells: [{ id: 'lesser-restoration', free: 'feature' }, { id: 'greater-restoration', free: 'feature' }] },
    },
    {
      id: 'sacrosanct-land',
      name: 'Sacrosanct Land',
      level: 14,
      activation: 'reaction',
      text: "Your Preserved Land becomes a 30-foot Cube, and when a creature you can see inside it is hit by an attack you can halve that attack's damage against it.",
    },
  ],
};

export const circleOfSpores: SubclassDef = {
  id: 'spores',
  classId: 'druid',
  name: 'Circle of Spores',
  source: 'ua',
  summary: 'A druid of decay ringed by a halo of spores that rot attackers and turn the dead into weapons or healing. (UA: Underdark Options 3)',
  features: [
    ...subclassSpells('spores', 'Circle of Spores', [
      [3, [['blindness-deafness', 'Blindness/Deafness'], ['charm-person', 'Charm Person'], ['chill-touch', 'Chill Touch'], ['gentle-repose', 'Gentle Repose']]],
      [5, [['animate-dead', 'Animate Dead'], ['gaseous-form', 'Gaseous Form']]],
      [7, [['blight', 'Blight'], ['confusion', 'Confusion']]],
      [9, [['cloudkill', 'Cloudkill'], ['contagion', 'Contagion']]],
    ]),
    {
      id: 'halo-of-spores',
      name: 'Halo of Spores',
      level: 3,
      activation: 'reaction',
      roll: { dice: '{at:3=2d4,6=2d6,10=2d8,14=2d10}', kind: 'damage', label: 'Necrotic' },
      text: 'Invisible spores fill a 10-foot Emanation around you. Your Touch spells reach anywhere in it, and you have telepathy out to its range (or +10 feet if you already have telepathy). While Symbiotic Entity is active, when a creature enters the halo or starts its turn there, you can use your Reaction to make it pass a CON save against your spell save DC or take 2d4 Necrotic damage (2d6 at Druid 6, 2d8 at 10, 2d10 at 14).',
    },
    {
      id: 'symbiotic-entity',
      name: 'Symbiotic Entity',
      level: 3,
      activation: 'bonus',
      roll: { dice: '1d6', kind: 'damage', label: 'Necrotic', onHit: { weapon: 'melee', oncePerTurn: true, name: 'Symbiotic Entity', whileEffect: 'symbiotic-entity' } },
      text: 'Spend a Wild Shape use to awaken your spores for 10 minutes and gain 4 × Druid level Temporary HP (turning it on here gives them). While awake: your Halo of Spores can use its Reaction damage, and once per turn your melee hits with a spell, weapon or Unarmed Strike deal an extra 1d6 Necrotic (offered on your melee attack rows while it is on).',
    },
    {
      id: 'fungal-infestation',
      name: 'Fungal Infestation',
      level: 6,
      uses: { count: 'mod:wis', recharge: 'long' },
      roll: { dice: '{level}+{level}+{level}+{level}', kind: 'heal', touch: true, label: 'Rapid Decomposition', also: { dice: '{at:6=1d6,14=1d10}', kind: 'damage', label: 'Necrotic (Grasping Mycelia)' } },
      text: "When a Small or Medium non-Construct dies within 30 feet (no action), pick one: Grasping Mycelia (chosen creatures within 15 feet of the corpse make a STR save against your spell save DC or take 1d6 Necrotic, 1d10 at Druid 14, and are pulled 5 feet toward it); Network Extension (a second 10-foot halo around the corpse for 1 minute that works like yours); or Rapid Decomposition (destroy the corpse and restore 4 × Druid level HP to you or a creature within 30 feet of it). The roll shows both numbers; on you the healing is applied.",
    },
    {
      id: 'improved-halo-of-spores',
      name: 'Improved Halo of Spores',
      level: 10,
      text: 'Your halo becomes a 20-foot Emanation, and a creature damaged by your awakened Symbiotic Entity halo is also Blinded until the end of its next turn.',
    },
    {
      id: 'fungal-body',
      name: 'Fungal Body',
      level: 14,
      text: "You are immune to Blinded, Deafened, Frightened and Poisoned, and Critical Hits against you become normal hits unless you're Incapacitated. While Unconscious your Speed isn't 0 and your spores move you away from enemies by the safest route.",
      grants: { conditionImmunities: ['blinded', 'deafened', 'frightened', 'poisoned'] },
    },
  ],
};

// ---------------------------------------------------------------- Fighter

export const cavalier: SubclassDef = {
  id: 'cavalier',
  classId: 'fighter',
  name: 'Cavalier',
  source: 'ua',
  summary: 'A mounted guardian who marks foes, wards allies and locks down everything that moves near it. (UA: Subclasses Update)',
  features: [
    {
      id: 'bonus-proficiency',
      name: 'Bonus Proficiency',
      level: 3,
      text: 'Gain proficiency in Animal Handling, History, Insight, Performance or Persuasion, or learn one language.',
      choices: [
        {
          id: 'pick',
          kind: 'option',
          count: 1,
          options: [
            {
              id: 'skill',
              name: 'Skill',
              text: 'Animal Handling, History, Insight, Performance or Persuasion.',
              choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['animalHandling', 'history', 'insight', 'performance', 'persuasion'] }],
            },
            { id: 'language', name: 'Language', text: 'One language of your choice.', choices: [{ id: 'language', kind: 'language', count: 1 }] },
          ],
        },
      ],
    },
    {
      id: 'born-to-the-saddle',
      name: 'Born to the Saddle',
      level: 3,
      text: 'You have Advantage on saves against falling off your mount, land on your feet after falling 10 feet or less from it (unless Incapacitated), and mounting or dismounting costs only 5 feet of movement.',
    },
    {
      id: 'unwavering-mark',
      name: 'Unwavering Mark',
      level: 3,
      text: "When you hit a creature with a Melee weapon you can mark it until the end of your next turn. While within 5 feet of you it has Disadvantage on attacks against anyone but you, and if it hits someone else you have Advantage on attacks against it until the end of your next turn.",
    },
    {
      id: 'warding-maneuver',
      name: 'Warding Maneuver',
      level: 7,
      activation: 'reaction',
      uses: { count: 'mod:con', recharge: 'long' },
      roll: { dice: '1d8', kind: 'other', label: 'Added to AC' },
      text: "When you or a creature you can see within 5 feet is hit by an attack while you wield a Melee weapon or Shield, add 1d8 to the target's AC against it; if it still hits, the target has Resistance to its damage.",
    },
    {
      id: 'hold-the-line',
      name: 'Hold the Line',
      level: 10,
      text: "Creatures provoke an Opportunity Attack from you when they move 5 feet or more inside your reach, and a creature you hit with one has Speed 0 until the end of the turn.",
    },
    {
      id: 'ferocious-charger',
      name: 'Ferocious Charger',
      level: 15,
      text: "In the first round of combat, you and your mount gain +10 feet of Speed and your movement doesn't provoke Opportunity Attacks. A creature you move within 5 feet of that round makes a STR save (DC 8 + STR mod + PB, once per turn) or is pushed 5 feet or knocked Prone (your choice).",
    },
    {
      id: 'vigilant-defender',
      name: 'Vigilant Defender',
      level: 18,
      text: "You get a special extra Reaction on every creature's turn but your own, usable only for an Opportunity Attack and not on a turn you already used your normal Reaction.",
    },
  ],
};

export const gladiator: SubclassDef = {
  id: 'gladiator',
  classId: 'fighter',
  name: 'Gladiator',
  source: 'ua',
  summary: 'An arena showman who stacks extra weapon mastery effects, parries with flair and maims bloodied foes. (UA: Apocalyptic Subclasses)',
  features: [
    {
      id: 'brutality',
      name: 'Brutality',
      level: 3,
      uses: { count: 'mod:cha', recharge: 'short' },
      text: "Once per turn when you hit with a Melee weapon, add an effect that triggers a second mastery property alongside the weapon's own. Bleed: Sap, plus extra damage equal to your CHA mod (min 1) of the weapon's type. Bluff: Vex, and you have Advantage on your next save before the end of your next turn. Stumble: Topple, and on its next turn the target can take an action or a Bonus Action, not both.",
    },
    {
      id: 'combat-theatrics',
      name: 'Combat Theatrics',
      level: 3,
      text: 'Add your CHA mod (min +1) to Acrobatics and Athletics checks, and gain proficiency in Acrobatics, Athletics, Deception, Intimidation or Performance.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['acrobatics', 'athletics', 'deception', 'intimidation', 'performance'] }],
    },
    {
      id: 'flourish-parry',
      name: 'Flourish Parry',
      level: 7,
      activation: 'reaction',
      text: 'When an enemy hits you with a melee attack, add your CHA mod (min +1) to your AC against it. If it misses, you can make a Melee weapon attack against it as part of the Reaction and, on a hit, apply a Brutality effect for free. Once the counterattack hits you need a Long Rest (or a spent Second Wind use) to counter again.',
    },
    {
      id: 'bolder-brutalities',
      name: 'Bolder Brutalities',
      level: 10,
      text: 'New Brutality effects. Rive: Cleave, adding your ability modifier to the extra attack. Rush: Push, then you move up to your Speed without provoking Opportunity Attacks. Stagger: Slow, and the target has Disadvantage on its next save before the end of your next turn.',
    },
    {
      id: 'brutal-resurgence',
      name: 'Brutal Resurgence',
      level: 15,
      text: 'You regain one Brutality use whenever you heal with Second Wind and whenever you use Action Surge.',
    },
    {
      id: 'mutilate',
      name: 'Mutilate',
      level: 18,
      text: 'When you hit a Bloodied creature, it makes a CON save (DC 8 + CHA mod + PB). On a fail, until it regains Hit Points it makes only one attack with the Attack action, its Speed is halved and it takes −2 AC. After a creature fails this save, you need a Long Rest to use it again.',
    },
  ],
};

export const hellKnight: SubclassDef = {
  id: 'hell-knight',
  classId: 'fighter',
  name: 'Hell Knight',
  source: 'ua',
  summary: 'A warrior of the Nine Hells who wields hellfire weapons that leave festering infernal wounds. (UA: Villainous Options Revisited)',
  features: [
    {
      id: 'diabolical-gift',
      name: 'Diabolical Gift',
      level: 3,
      text: "You see normally in Dim Light and Darkness, magical or not, within 120 feet. You learn Infernal (or another language if you know it) and gain proficiency in Deception, Performance or Sleight of Hand.",
      grants: { languages: ['Infernal'], senses: ["Devil's Sight 120 ft"] },
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['deception', 'performance', 'sleightOfHand'] }],
    },
    {
      id: 'hell-forged-weapon',
      name: 'Hell-Forged Weapon',
      level: 3,
      text: 'When you take the Attack action, imbue each weapon you hold with hellfire until you do so again, are Unconscious, or the weapon is 5+ feet away for 1 minute. It sheds Dim Light in 5 feet and its damage can be Cold, Fire or Necrotic (chosen when imbued) or its normal type.',
    },
    {
      id: 'infernal-wound',
      name: 'Infernal Wound',
      level: 3,
      uses: { count: 'mod:con', recharge: 'short' },
      roll: { dice: '1d6', kind: 'damage', label: 'Cold, Fire or Necrotic', onHit: { spends: true, name: 'Infernal Wound' } },
      text: 'Your Infernal Wound Die is a d6. When you hit with a Hell-Forged Weapon, deal one extra roll of it (hellfire type) and wound the target: it takes another roll at the start of each of its turns for 1 minute, until it regains Hit Points, or until it or a creature within 5 feet uses an action to stanch it.',
    },
    {
      id: 'advanced-wounds',
      name: 'Advanced Wounds',
      level: 7,
      text: "Once per turn when you roll your Infernal Wound Die, add one effect (a roll of 6 adds its Devil's Luck). Purulence of Minauros: enemies within 5 feet of the target take Acid damage equal to your CON mod and the target is Poisoned until the end of its next turn (Luck: those damaged take −1 AC until the end of your next turn). Rupture of Cania: the target takes Force damage equal to your CON mod (Luck: it subtracts 1d6 from its next save before the end of your next turn). Stygian Gangrene: Cold damage equal to your CON mod and no Reactions until its next turn (Luck: its Speed is halved until the end of its next turn).",
    },
    {
      id: 'infernal-equipment',
      name: 'Infernal Equipment',
      level: 7,
      text: 'After each Short or Long Rest pick Cold, Fire or Necrotic: you resist it while wearing Heavy armor or wielding a Shield. You can treat a 1 on your Infernal Wound Die as a 6.',
    },
    {
      id: 'hellfire-surge',
      name: 'Hellfire Surge',
      level: 10,
      text: 'When you use Action Surge while holding a Hell-Forged Weapon, hellfire fills a 20-foot Emanation until the end of your next turn; wounded creatures starting their turn in it take two rolls of your Infernal Wound Die instead of one.',
    },
    {
      id: 'devils-misfortune',
      name: "Devil's Misfortune",
      level: 15,
      activation: 'reaction',
      text: 'When a creature with an infernal wound hits you, roll your Infernal Wound Die and reduce the damage by the roll; on a 6 roll again (up to three rolls) and add them. A Critical Hit from it becomes a normal hit.',
    },
    {
      id: 'infernal-bargain',
      name: 'Infernal Bargain',
      level: 18,
      text: 'Rolling three or more 6s on your Infernal Wound Die before the start of your next turn gives you Heroic Inspiration. You can spend it to force a creature within 120 feet to reroll a D20 Test: if it then succeeds you regain a use of Indomitable or Second Wind, if it fails you lose 3d6 + your Fighter level Hit Points.',
    },
  ],
};

export const purpleDragonKnight: SubclassDef = {
  id: 'purple-dragon-knight',
  classId: 'fighter',
  name: 'Purple Dragon Knight',
  source: 'ua',
  setting: 'forgottenRealms',
  summary: 'A chivalrous knight psionically bonded to an amethyst dragon that grows into a mount. (UA: Forgotten Realms Subclasses)',
  features: [
    {
      id: 'knightly-envoy',
      name: 'Knightly Envoy',
      level: 3,
      text: 'Learn one language. You can cast Comprehend Languages, but only as a Ritual, using Intelligence.',
      choices: [{ id: 'language', kind: 'language', count: 1 }],
      grants: { spells: [{ id: 'comprehend-languages', ability: 'int' }] },
    },
    {
      id: 'purple-dragon-companion',
      name: 'Purple Dragon Companion',
      level: 3,
      text: "An amethyst dragon hatchling (Small Dragon) obeys you and acts on your turn, taking only the Dodge action unless you command it with a Bonus Action (it acts freely if you're Incapacitated). AC 13 + your INT mod; HP 4 + 4 × Fighter level (d6 Hit Dice); Speed 30 ft, Fly 30, Swim 30; STR 16, DEX 16, CON 12, INT 8, WIS 13, CHA 10; Darkvision 60 ft; telepathy 30 ft; amphibious; adds half your PB to its checks and saves. Rend: +3 + your INT mod to hit, 1d6 + INT mod Force. Gravity Breath (2/day): 15-foot Cone, CON save (DC 8 + PB + INT mod) or be pulled or pushed 15 feet. If it died within the last hour, a Magic action and a Second Wind use revive it after 1 minute; otherwise a 1-hour ceremony during a rest does.",
    },
    {
      id: 'dragon-rider',
      name: 'Dragon Rider',
      level: 7,
      text: "The dragon becomes Medium and can carry you (if you're Medium or smaller), though it falls at the end of a turn if only its Fly Speed holds it up; mounting costs 5 feet. Gravity Breath becomes a 30-foot Cone that also deals 2d6 Force on a failed save. When you use Second Wind, the dragon regains 1d6 + Fighter level HP and one Gravity Breath use.",
    },
    {
      id: 'rallying-surge',
      name: 'Rallying Surge',
      level: 10,
      text: 'When you use Action Surge, up to three allies in a 30-foot Emanation can each use a Reaction to either make one weapon attack or Unarmed Strike (the dragon makes a Rend) or move half their Speed without provoking Opportunity Attacks.',
    },
    {
      id: 'amethyst-pinnacle',
      name: 'Amethyst Pinnacle',
      level: 15,
      text: "The dragon becomes Large, its Speed and Fly Speed become 40 feet, and it no longer falls while you ride it. When you take the Attack action you can give up one attack to have it Rend, or two to have it use Gravity Breath.",
    },
    {
      id: 'enduring-commander',
      name: 'Enduring Commander',
      level: 18,
      text: 'You and your dragon have Resistance to Force and Psychic damage.',
      grants: { resistances: ['force', 'psychic'] },
    },
  ],
};

// ---------------------------------------------------------------- Monk

export const tattooedWarrior: SubclassDef = {
  id: 'tattooed-warrior',
  classId: 'monk',
  name: 'Tattooed Warrior',
  source: 'ua',
  summary: 'A monk whose reshapeable magic tattoos grant animal tricks, keen senses, resistances and monstrous powers. (UA: Arcane Subclasses Update)',
  features: [
    {
      id: 'magic-tattoos',
      name: 'Magic Tattoos',
      level: 3,
      text: 'Your tattoos can look however you like and work even when injured. Their save DC is 8 + WIS mod + PB, and their spells use Wisdom. After a Long Rest you can swap one tattoo for another option from the same list.',
    },
    {
      id: 'beast-tattoo',
      name: 'Beast Tattoo',
      level: 3,
      text: 'Choose two animal tattoos.',
      choices: [
        {
          id: 'beast',
          kind: 'option',
          count: 2,
          options: [
            {
              id: 'bat',
              name: 'Bat',
              text: 'You know Dancing Lights and have Blindsight 10 ft.',
              grants: { spells: [{ id: 'dancing-lights', ability: 'wis' }], senses: ['Blindsight 10 ft'] },
            },
            {
              id: 'butterfly',
              name: 'Butterfly',
              text: 'You know Light, and your High Jump can use DEX instead of STR.',
              grants: { spells: [{ id: 'light', ability: 'wis' }] },
            },
            {
              id: 'crane',
              name: 'Crane',
              text: 'You know Guidance. When a Flurry of Blows attack misses, you have Advantage on your next attack against that creature before the end of your next turn.',
              grants: { spells: [{ id: 'guidance', ability: 'wis' }] },
            },
            {
              id: 'horse',
              name: 'Horse',
              text: 'You know Message. Spending 1 Focus Point on Step of the Wind also gives +10 feet of Speed until the start of your next turn.',
              grants: { spells: [{ id: 'message', ability: 'wis' }] },
            },
            {
              id: 'tortoise',
              name: 'Tortoise',
              text: 'You know Spare the Dying. Spending 1 Focus Point on Patient Defense also gives +1 AC until the start of your next turn.',
              grants: { spells: [{ id: 'spare-the-dying', ability: 'wis' }] },
            },
          ],
        },
      ],
    },
    {
      id: 'celestial-tattoo',
      name: 'Celestial Tattoo',
      level: 6,
      text: 'Choose a celestial tattoo that lets you spend 1 Focus Point to add your Martial Arts die to a check.',
      choices: [
        {
          id: 'celestial',
          kind: 'option',
          count: 1,
          options: [
            { id: 'comet', name: 'Comet', text: 'Add it to the Wisdom check of a Search action.' },
            { id: 'eclipse', name: 'Eclipse', text: 'Add it to the Stealth check of a Hide action.' },
            { id: 'sunburst', name: 'Sunburst', text: 'Add it to the Intelligence check of a Study action.' },
          ],
        },
      ],
    },
    {
      id: 'nature-tattoo',
      name: 'Nature Tattoo',
      level: 11,
      text: 'Choose a nature tattoo granting one Resistance, which you can change after a Short or Long Rest or when you use Uncanny Metabolism.',
      choices: [
        {
          id: 'nature',
          kind: 'option',
          count: 1,
          options: [
            {
              id: 'sea-storm',
              name: 'Sea Storm',
              text: 'Resistance to Cold, Lightning or Thunder.',
              choices: [{ id: 'resistance', kind: 'damageType', count: 1, from: ['cold', 'lightning', 'thunder'] }],
            },
            {
              id: 'volcano',
              name: 'Volcano',
              text: 'Resistance to Acid, Fire or Poison.',
              choices: [{ id: 'resistance', kind: 'damageType', count: 1, from: ['acid', 'fire', 'poison'] }],
            },
          ],
        },
      ],
    },
    {
      id: 'monster-tattoo',
      name: 'Monster Tattoo',
      level: 17,
      text: 'Choose a monster tattoo.',
      choices: [
        {
          id: 'monster',
          kind: 'option',
          count: 1,
          options: [
            {
              id: 'beholder',
              name: 'Beholder',
              text: 'At the start of your turn, 1 Focus Point gives a hovering Fly Speed equal to your Speed for 10 minutes. Magic action, 1 Focus Point: fire four rays at targets within 120 feet, each a ranged spell attack (WIS) dealing Force damage of one Martial Arts die + WIS mod.',
            },
            {
              id: 'chromatic-dragon',
              name: 'Chromatic Dragon',
              text: 'When you take the Attack action, 1 Focus Point replaces one attack with a 30-foot Cone of Acid, Cold, Fire, Lightning or Poison: DEX save, two Martial Arts dice + WIS mod damage, half on success.',
            },
            {
              id: 'displacer-beast',
              name: 'Displacer Beast',
              text: 'When you spend Focus on Flurry of Blows or Step of the Wind, spend 1 more Focus Point to cast Mirror Image as part of that Bonus Action.',
              grants: { spells: [{ id: 'mirror-image', ability: 'wis' }] },
            },
            {
              id: 'troll',
              name: 'Troll',
              text: 'At the start of each turn while Bloodied with at least 1 HP, regain 5 + WIS mod Hit Points. Severed body parts regrow after a Short or Long Rest.',
            },
          ],
        },
      ],
    },
  ],
};

export const warriorOfIntoxication: SubclassDef = {
  id: 'intoxication',
  classId: 'monk',
  name: 'Warrior of Intoxication',
  source: 'ua',
  summary: 'A swaying, stumbling fighter who brews magical drinks and redirects attacks into other foes. (UA: Subclasses Update)',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: "Gain proficiency in Performance (or another Monk skill if you have it) and with Brewer's Supplies.",
      grants: { tools: ["Brewer's Supplies"] },
      choices: [
        {
          id: 'skill',
          kind: 'option',
          count: 1,
          options: [
            { id: 'performance', name: 'Performance', text: 'Gain proficiency in Performance.', grants: { skills: ['performance'] } },
            {
              id: 'other',
              name: 'Another Monk skill',
              text: 'If you already have Performance, gain a Monk skill instead.',
              choices: [{ id: 'skill', kind: 'skill', count: 1, from: [...MONK_SKILLS] }],
            },
          ],
        },
      ],
    },
    {
      id: 'drunken-technique',
      name: 'Drunken Technique',
      level: 3,
      text: "Whenever you use Flurry of Blows, your Speed rises by 10 feet until the end of the turn and that movement doesn't provoke Opportunity Attacks.",
    },
    {
      id: 'tipsy-sway',
      name: 'Tipsy Sway',
      level: 6,
      activation: 'reaction',
      text: 'Standing up from Prone costs only 5 feet of movement. When a creature misses you with a melee attack, spend 1 Focus Point as a Reaction to make it hit another creature of your choice within 5 feet of you.',
    },
    {
      id: 'mystic-brew',
      name: 'Mystic Brew',
      level: 6,
      text: "After a Short or Long Rest while holding Brewer's Supplies, brew one magic drink (it vanishes at your next rest). Only you benefit; drinking a pint takes 1 minute and lasts 1 hour (8 hours if you spent 1 Focus Point brewing). Cinnamon Dragon: Magic action, 30-foot Cone, DEX save (DC 8 + WIS mod + PB), four Martial Arts dice Fire damage and Poisoned until its next turn, half on success. Heavenly Spirit: Resistance to Psychic and Radiant. Refreshing Dip: whenever you regain HP, add a Martial Arts die.",
    },
    {
      id: 'master-brewer',
      name: 'Master Brewer',
      level: 11,
      text: "New brews. Blue Lightning: whenever you take a Reaction other than an Opportunity Attack or spell, you can also make an Unarmed Strike. Drunkard's Luck: gain Heroic Inspiration, and regain it when you roll Initiative without it.",
    },
    {
      id: 'intoxicated-frenzy',
      name: 'Intoxicated Frenzy',
      level: 17,
      text: 'Flurry of Blows can include up to three more Unarmed Strikes (six total), as long as each strike targets a different creature this turn.',
    },
  ],
};

export const warriorOfVenom: SubclassDef = {
  id: 'venom',
  classId: 'monk',
  name: 'Warrior of Venom',
  source: 'ua',
  summary: 'A monk whose own blood is poison: envenomed weapons, toxic touches and a hallucinogenic breath. (UA: Villainous Options 2)',
  features: [
    {
      id: 'envenom-weapon',
      name: 'Envenom Weapon',
      level: 3,
      roll: { dice: '{at:3=2d6,5=2d8,11=2d10,17=2d12}', kind: 'damage', label: 'Poison (Venom)', onHit: { oncePerTurn: true, name: 'Envenom Weapon: Venom (coated weapon)' } },
      text: "At the start of your turn, spend 1 Focus Point to coat a Monk weapon you hold for 1 minute or until it deals damage. The creature it damages suffers your chosen toxin: Slowing Toxin (until your next turn, half Speed, no Reactions, and only an action or a Bonus Action) or Venom (two Martial Arts dice of Poison damage).",
    },
    {
      id: 'potent-arsenal',
      name: 'Potent Arsenal',
      level: 3,
      text: "You gain a Poisoner's Kit and proficiency with it, and can make a Basic Poison in 8 hours. Poison damage from your Monk features and Monk weapons can be Acid instead.",
      grants: { tools: ["Poisoner's Kit"] },
    },
    {
      id: 'toxic-touch',
      name: 'Toxic Touch',
      level: 6,
      activation: 'action',
      text: 'As a Magic action, spend 1 Focus Point: a creature you touch makes a CON save or is Poisoned for 1 minute with one effect: Intoxicant (Charmed until you or allies damage it), Sedative (Unconscious until shaken awake with an action) or Truth Serum (it cannot knowingly lie).',
    },
    {
      id: 'toxic-refiner',
      name: 'Toxic Refiner',
      level: 11,
      text: 'You are immune to Poison damage. When you are subjected to Poison damage, your Envenom Weapon toxins deal an extra Martial Arts die of Poison damage (once until the end of your next turn). Ingesting a poison heals you by a Martial Arts die.',
      grants: { immunities: ['poison'] },
    },
    {
      id: 'toxic-blood',
      name: 'Toxic Blood',
      level: 11,
      text: 'A creature that hits you with a melee attack takes 1d6 Poison damage, or a roll of your Martial Arts die if you are Bloodied.',
    },
    {
      id: 'hallucinogenic-breath',
      name: 'Hallucinogenic Breath',
      level: 17,
      roll: { dice: '3d12', kind: 'damage', label: 'Poison' },
      text: 'When you take the Attack action, spend 2 Focus Points to replace one attack with vapors at a creature within 30 feet: CON save, three Martial Arts dice of Poison damage and Frightened for 1 minute or until it takes damage (it Dashes away from you each turn); half damage on a success.',
    },
  ],
};

export const UA_SUBCLASSES_1: SubclassDef[] = [
  pathOfTheAncestralGuardian,
  pathOfIrradiance,
  pathOfLament,
  pathOfTheStormHerald,
  pathOfUnlight,
  freedomDomain,
  pestilenceDomain,
  circleOfTheTitan,
  circleOfPreservation,
  circleOfSpores,
  cavalier,
  gladiator,
  hellKnight,
  purpleDragonKnight,
  tattooedWarrior,
  warriorOfIntoxication,
  warriorOfVenom,
];
