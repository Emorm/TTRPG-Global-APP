/**
 * 2014 feats (5th edition before the 2024 revision): the Player's Handbook, Xanathar's, Tasha's,
 * Eberron, Fizban's, Bigby's, Planescape, Strixhaven, Dragonlance, Plane Shift, the racial feats and
 * the 2014 Dungeon Master's Guide epic boons. Summarised in our own words.
 *
 * Adapted to the 2024 builder: general feats need character level 4 (plus their 2014 prerequisites);
 * epic boons need level 19. Feats that also exist in 2024 under the same name carry "(2014)".
 */
import type { Ability, DamageType } from '../../rules/types';
import type { ChoiceDef, FeatDef, FeatPrerequisite, OptionDef, Setting } from '../types';

const ALL: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const MENTAL: Ability[] = ['int', 'wis', 'cha'];

const ABILITY_NAMES: Record<Ability, string> = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  int: 'Intelligence',
  wis: 'Wisdom',
  cha: 'Charisma',
};

/** "Increase one of these scores by 1, to a maximum of 20." */
const plusOne = (from: Ability[] = ALL): ChoiceDef => ({ id: 'ability', kind: 'ability', count: 1, amount: 1, from, max: 20, label: 'Ability increase', tr: { label: 'Yetenek artışı' } });

/** The feat's spells use one of these as their spellcasting ability (the player's pick). */
const SPELL_ABILITY: ChoiceDef = {
  id: 'spell-ability',
  kind: 'option',
  count: 1,
  label: 'Spellcasting ability',
  tr: { label: 'Büyü yeteneği' },
  options: [
    { id: 'int', name: 'Intelligence', text: 'Use Intelligence.', tr: { name: 'Zekâ' } },
    { id: 'wis', name: 'Wisdom', text: 'Use Wisdom.', tr: { name: 'Bilgelik' } },
    { id: 'cha', name: 'Charisma', text: 'Use Charisma.', tr: { name: 'Karizma' } },
  ],
};

const ARTISAN_TOOLS = [
  "Alchemist's Supplies",
  "Brewer's Supplies",
  "Calligrapher's Supplies",
  "Carpenter's Tools",
  "Cartographer's Tools",
  "Cobbler's Tools",
  "Cook's Utensils",
  "Glassblower's Tools",
  "Jeweler's Tools",
  "Leatherworker's Tools",
  "Mason's Tools",
  "Painter's Supplies",
  "Potter's Tools",
  "Smith's Tools",
  "Tinker's Tools",
  "Weaver's Tools",
  "Woodcarver's Tools",
];

/** Class spell lists a 2014 feat lets you pick from, with the ability each one uses. */
const CASTER_LISTS: { id: string; name: string; ability: Ability }[] = [
  { id: 'bard', name: 'Bard', ability: 'cha' },
  { id: 'cleric', name: 'Cleric', ability: 'wis' },
  { id: 'druid', name: 'Druid', ability: 'wis' },
  { id: 'sorcerer', name: 'Sorcerer', ability: 'cha' },
  { id: 'warlock', name: 'Warlock', ability: 'cha' },
  { id: 'wizard', name: 'Wizard', ability: 'int' },
];

// ---- Species prerequisites: the 2024 species ids and the 2014 race ids ----
const HALFLING = ['halfling', 'halfling-2014'];
const DRAGONBORN = ['dragonborn', 'dragonborn-2014'];
const DWARF = ['dwarf', 'dwarf-2014', 'duergar'];
const ELF = ['elf', 'elf-2014'];
const GNOME = ['gnome', 'gnome-2014', 'deep-gnome'];
const TIEFLING = ['tiefling', 'tiefling-2014'];
const HALF_ELF = ['half-elf', 'khoravar'];
const HALF_ORC = ['half-orc', 'orc', 'orc-2014'];
const HUMAN = ['human', 'human-2014'];
const SMALL = ['halfling', 'halfling-2014', 'gnome', 'gnome-2014', 'deep-gnome', 'goblin-2014', 'kobold'];

/** A general feat: level 4 (the 2024 rule) plus the 2014 prerequisites. */
const gen = (id: string, name: string, source: string, text: string, extra: Partial<FeatDef> = {}, prereq: FeatPrerequisite = {}): FeatDef => ({
  id,
  name,
  source,
  category: 'general',
  ...extra,
  prerequisite: { level: 4, ...prereq },
  text,
});

/** A 2014 DMG epic boon (optional rule: the 2014 book offers them at level 20). No ability increase. */
const boon = (id: string, name: string, text: string, extra: Partial<FeatDef> = {}): FeatDef => ({
  id,
  name,
  source: 'dmg2014',
  category: 'epicBoon',
  prerequisite: { level: 19 },
  text,
  ...extra,
});

/** One of the six Strike of the Giants benefits. */
const STRIKES: OptionDef[] = [
  { id: 'cloud', name: 'Cloud Strike', text: '+1d4 Thunder damage; a creature must pass a WIS save or you are Invisible to it until the start of your next turn or until right after you attack or cast a spell.' },
  { id: 'fire', name: 'Fire Strike', text: '+1d10 Fire damage.' },
  { id: 'frost', name: 'Frost Strike', text: '+1d6 Cold damage; a creature must pass a CON save or its Speed is 0 until the start of your next turn.' },
  { id: 'hill', name: 'Hill Strike', text: "+1d6 damage of the weapon's type; a creature must pass a STR save or fall Prone." },
  { id: 'stone', name: 'Stone Strike', text: '+1d6 Force damage; a creature must pass a STR save or be pushed 10 feet straight away from you.' },
  { id: 'storm', name: 'Storm Strike', text: '+1d6 Lightning damage; a creature must pass a CON save or have Disadvantage on attack rolls until the start of your next turn.' },
];

const giantFeat = (id: string, name: string, strike: string, abilities: Ability[], text: string, extra: Partial<FeatDef> = {}): FeatDef =>
  gen(id, name, 'bgg2014', `Increase ${abilities.map((a) => a.toUpperCase()).join(', ').replace(/, (\w+)$/, ' or $1')} by 1 (max 20). ${text}`, { ...extra, choices: [plusOne(abilities), ...(extra.choices ?? [])] }, { feats: ['strike-of-the-giants'], other: `Strike of the Giants (${strike})` });

/** Scion of the Outer Planes follow-ups: +1 to any score. */
const planarFeat = (id: string, name: string, plane: string | undefined, text: string, extra: Partial<FeatDef> = {}, plusAny = true): FeatDef =>
  gen(id, name, 'psk2014', plusAny ? `Increase one ability score by 1 (max 20). ${text}` : text, { ...extra, choices: [...(plusAny ? [plusOne()] : []), ...(extra.choices ?? [])] }, { feats: ['scion-of-the-outer-planes'], ...(plane ? { other: `Scion of the Outer Planes (${plane})` } : {}) });

const moonSpell = (spells: string[]): ChoiceDef => ({ id: 'moon-spells', kind: 'spell', count: 2, from: spells, alwaysPrepared: true, label: 'Two level 1 spells' });

const college = (id: string, name: string, cantrips: string[], lists: [string, string]): OptionDef => ({
  id,
  name,
  text: `Two cantrips from ${cantrips.length} listed; one level 1 ${lists.map((l) => l[0].toUpperCase() + l.slice(1)).join(' or ')} spell.`,
  choices: [
    { id: `${id}-cantrips`, kind: 'cantrip', count: 2, from: cantrips, label: 'Two cantrips' },
    { id: `${id}-spell`, kind: 'spell', count: 1, spellList: lists[0], extraLists: [lists[1]], maxSpellLevel: 1, alwaysPrepared: true, label: 'Level 1 spell' },
  ],
});

const ELEMENTS: DamageType[] = ['acid', 'cold', 'fire', 'lightning', 'thunder'];

export const FEATS_2014: FeatDef[] = [
  // ---- Published feats (PHB, XGE, TCE, ERLW, FTD, BGG and others) ----
  {
    id: 'aberrant-dragonmark-2014',
    name: 'Aberrant Dragonmark (2014)',
    source: 'erlw2014',
    category: 'dragonmark',
    prerequisite: { other: 'No other dragonmark' },
    text: 'Increase CON by 1 (max 20). You learn a Sorcerer cantrip and a level 1 Sorcerer spell (Constitution is the casting ability); cast the spell through your mark once per Short or Long Rest. When you do, you may spend and roll a Hit Die: on an even roll gain that many Temporary HP; on an odd roll a random other creature within 30 ft (or you, if none) takes that much Force damage. You also gain a random flaw (d8 table: pain, whispers, hissing, withered skin, uneasy animals, mood swings, shifting looks, nightmares).',
    uses: { count: 1, recharge: 'short' },
    choices: [
      plusOne(['con']),
      { id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'sorcerer' },
      { id: 'spell', kind: 'spell', count: 1, spellList: 'sorcerer', maxSpellLevel: 1, alwaysPrepared: true },
    ],
  },
  gen('actor-2014', 'Actor (2014)', 'phb2014', 'Increase CHA by 1 (max 20). Advantage on CHA (Deception) and (Performance) checks to pass as someone else. You can mimic a voice or creature sound you have heard for at least 1 minute; a listener sees through it with a WIS (Insight) check against your CHA (Deception).', { choices: [plusOne(['cha'])] }),
  gen('alert-2014', 'Alert (2014)', 'phb2014', "+5 to Initiative. You can't be surprised while conscious, and unseen creatures don't gain Advantage on attacks against you for being unseen.", { grants: { mods: [{ target: 'initiative', value: 5 }] } }),
  gen('artificer-initiate', 'Artificer Initiate', 'tce2014', 'You learn an Artificer cantrip and a level 1 Artificer spell (Intelligence is the casting ability); cast the spell once per Long Rest without a slot, or with your slots. You gain proficiency with one kind of Artisan\'s Tools and can use them as a focus for your INT spells.', {
    uses: { count: 1, recharge: 'long' },
    choices: [
      { id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'artificer' },
      { id: 'spell', kind: 'spell', count: 1, spellList: 'artificer', maxSpellLevel: 1, alwaysPrepared: true },
      { id: 'tool', kind: 'tool', count: 1, from: ARTISAN_TOOLS, label: "Artisan's Tools" },
    ],
  }),
  gen('athlete-2014', 'Athlete (2014)', 'phb2014', 'Increase STR or DEX by 1 (max 20). Standing up from Prone costs only 5 feet of movement, climbing costs no extra movement, and a running long or high jump needs only a 5-foot run-up.', { choices: [plusOne(['str', 'dex'])] }),
  gen('cartomancer', 'Cartomancer', 'adv2014', 'You can use a card deck as a spellcasting focus. You learn Prestidigitation and can hide its components as card tricks and chatter. Hidden Ace: after a Long Rest, imbue a card with a 1-action spell from your class list of a level you have slots for; for 8 hours you can flourish it as a Bonus Action to cast that spell (no slot), then the card goes mundane.', {
    activation: 'bonus',
    uses: { count: 1, recharge: 'long' },
    grants: { spells: [{ id: 'prestidigitation' }] },
  }, { spellcasting: true }),
  gen('charger-2014', 'Charger (2014)', 'phb2014', 'When you Dash, you can use a Bonus Action to make one melee weapon attack or Shove. If you moved at least 10 feet in a straight line first, the attack gets +5 damage, or the Shove pushes up to 10 feet.', { activation: 'bonus' }),
  gen('chef-2014', 'Chef (2014)', 'tce2014', "Increase CON or WIS by 1 (max 20) and gain Cook's Utensils. On a Short Rest you can cook for 4 + PB creatures: each who spends Hit Dice regains an extra 1d8 HP. With 1 hour of work or on a Long Rest, make PB treats (last 8 hours); eating one as a Bonus Action gives Temporary HP equal to your PB.", { grants: { tools: ["Cook's Utensils"] }, choices: [plusOne(['con', 'wis'])] }),
  gen('crossbow-expert-2014', 'Crossbow Expert (2014)', 'phb2014', 'You ignore the Loading property of crossbows you are proficient with, and being within 5 feet of an enemy gives no Disadvantage on your ranged attacks. When you Attack with a one-handed weapon, you can use a Bonus Action to attack with a hand crossbow you hold.', { activation: 'bonus' }),
  gen('crusher-2014', 'Crusher (2014)', 'tce2014', 'Increase STR or CON by 1 (max 20). Once per turn when you hit with Bludgeoning damage, move the target 5 feet to an empty space (no more than one size larger than you). On a Bludgeoning critical hit, attacks against the target have Advantage until the start of your next turn.', { choices: [plusOne(['str', 'con'])] }),
  gen('defensive-duelist-2014', 'Defensive Duelist (2014)', 'phb2014', 'While wielding a Finesse weapon you are proficient with, when a melee attack hits you, use your Reaction to add your PB to your AC against it, possibly turning it into a miss.', { activation: 'reaction' }, { allAbilities: { dex: 13 } }),
  gen('dual-wielder-2014', 'Dual Wielder (2014)', 'phb2014', "+1 AC while wielding a separate melee weapon in each hand. You can two-weapon fight with one-handed melee weapons that aren't Light, and draw or stow two one-handed weapons when you could normally handle one."),
  gen('dungeon-delver', 'Dungeon Delver', 'phb2014', 'Advantage on Perception and Investigation checks to find secret doors and on saves against traps, and Resistance to trap damage. Fast travel pace no longer lowers your passive Perception.', {
    grants: { mods: [{ target: 'save', value: 0, advantage: true, vs: 'traps' }, { target: 'check', value: 0, advantage: true, skill: 'perception', vs: 'traps' }, { target: 'check', value: 0, advantage: true, skill: 'investigation', vs: 'traps' }] },
  }),
  gen('durable-2014', 'Durable (2014)', 'phb2014', 'Increase CON by 1 (max 20). When you roll a Hit Die to regain HP, you regain at least twice your CON modifier (minimum 2).', { choices: [plusOne(['con'])] }),
  gen('eldritch-adept', 'Eldritch Adept', 'tce2014', "You learn one Warlock Eldritch Invocation (INT, WIS or CHA is its ability). You can pick one with a prerequisite only if you're a Warlock who meets it. Whenever you gain a level, you can swap it for another.", { choices: [SPELL_ABILITY] }, { spellcasting: true }),
  gen('elemental-adept-2014', 'Elemental Adept (2014)', 'phb2014', 'Pick Acid, Cold, Fire, Lightning or Thunder: your spells ignore Resistance to it, and you treat 1s on its damage dice as 2s. Take it again for another type.', {
    repeatable: true,
    choices: [{ id: 'element', kind: 'damageType', count: 1, from: ELEMENTS, label: 'Element' }],
  }, { spellcasting: true }),
  giantFeat('ember-of-the-fire-giant', 'Ember of the Fire Giant', 'Fire Strike', ['str', 'con', 'wis'], 'You have Resistance to Fire. Searing Ignition: when you Attack, replace one attack with a 15-ft-radius burst around you; chosen creatures make a DEX save (DC 8 + PB + the raised ability\'s modifier) or take 1d8 + PB Fire damage and are Blinded until the start of your next turn (half damage only on a success). PB uses per Long Rest, once per turn.', { uses: { count: 'pb', recharge: 'long' }, grants: { resistances: ['fire'] } }),
  gen('fey-touched-2014', 'Fey Touched (2014)', 'tce2014', 'Increase INT, WIS or CHA by 1 (max 20). You learn Misty Step and one level 1 Divination or Enchantment spell. Cast each once per Long Rest without a slot, or with your slots; the raised ability is their casting ability.', {
    grants: { spells: [{ id: 'misty-step' }] },
    choices: [plusOne(MENTAL), { id: 'spell', kind: 'spell', count: 1, schools: ['divination', 'enchantment'], minSpellLevel: 1, maxSpellLevel: 1, alwaysPrepared: true, label: 'Level 1 Divination or Enchantment spell' }],
  }),
  gen('fighting-initiate', 'Fighting Initiate', 'tce2014', "You learn one Fighter Fighting Style you don't already have. When you reach a level with the Ability Score Improvement feature, you can swap it for another.", {
    choices: [{ id: 'style', kind: 'feat', count: 1, featCategories: ['fightingStyle'], label: 'Fighting Style' }],
  }, { other: 'Proficiency with a martial weapon' }),
  giantFeat('fury-of-the-frost-giant', 'Fury of the Frost Giant', 'Frost Strike', ['str', 'con', 'wis'], "You have Resistance to Cold. Frigid Retaliation: right after a creature you see within 30 ft hits and damages you, use your Reaction to force a CON save (DC 8 + PB + the raised ability's modifier); on a fail it takes 1d8 + PB Cold damage and its Speed is 0 until the end of its next turn. PB uses per Long Rest.", { activation: 'reaction', uses: { count: 'pb', recharge: 'long' }, grants: { resistances: ['cold'] } }),
  gen('gift-of-the-chromatic-dragon', 'Gift of the Chromatic Dragon', 'ftd2014', 'Chromatic Infusion: once per Long Rest, as a Bonus Action, touch a Simple or Martial weapon; for 1 minute it deals an extra 1d4 Acid, Cold, Fire, Lightning or Poison damage (your pick). Reactive Resistance: when you take one of those damage types, use your Reaction to resist that instance, PB times per Long Rest.', { activation: 'reaction', uses: { count: 'pb', recharge: 'long' } }),
  gen('gift-of-the-gem-dragon', 'Gift of the Gem Dragon', 'ftd2014', "Increase INT, WIS or CHA by 1 (max 20). Telekinetic Reprisal: when a creature within 10 ft damages you, use your Reaction to force a STR save (DC 8 + PB + the raised ability's modifier): 2d8 Force damage and a 10-ft push on a fail, half damage and no push on a success. PB uses per Long Rest.", { activation: 'reaction', uses: { count: 'pb', recharge: 'long' }, choices: [plusOne(MENTAL)] }),
  gen('gift-of-the-metallic-dragon', 'Gift of the Metallic Dragon', 'ftd2014', 'You learn Cure Wounds (INT, WIS or CHA is its ability); cast it once per Long Rest without a slot, or with your slots. Protective Wings: when you or a creature within 5 ft is hit by an attack, use your Reaction to add your PB to its AC against that attack. PB uses per Long Rest.', {
    activation: 'reaction',
    uses: { count: 'pb', recharge: 'long' },
    grants: { spells: [{ id: 'cure-wounds' }] },
    choices: [SPELL_ABILITY],
  }),
  gen('grappler-2014', 'Grappler (2014)', 'phb2014', "Advantage on attack rolls against a creature you're grappling. As an action, make another grapple check to pin it: on a success you and it are both Restrained until the grapple ends.", {}, { allAbilities: { str: 13 } }),
  gen('great-weapon-master-2014', 'Great Weapon Master (2014)', 'phb2014', 'On your turn, when you score a melee critical hit or drop a creature to 0 HP with a melee weapon, you can make one melee weapon attack as a Bonus Action. Before attacking with a Heavy weapon you are proficient with, you can take -5 to hit for +10 damage.', { activation: 'bonus' }),
  giantFeat('guile-of-the-cloud-giant', 'Guile of the Cloud Giant', 'Cloud Strike', ['str', 'con', 'cha'], "Cloudy Escape: when a creature you can see hits you with an attack, use your Reaction to resist that attack's damage, then teleport to an empty space you can see within 30 ft. PB uses per Long Rest.", { activation: 'reaction', uses: { count: 'pb', recharge: 'long' } }),
  gen('gunner', 'Gunner', 'tce2014', 'Increase DEX by 1 (max 20). You gain proficiency with firearms and ignore their Loading property, and being within 5 feet of an enemy gives no Disadvantage on your ranged attacks.', { grants: { otherWeapons: ['Firearms'] }, choices: [plusOne(['dex'])] }),
  gen('healer-2014', 'Healer (2014)', 'phb2014', "When you stabilize a dying creature with a Healer's Kit, it also regains 1 HP. As an action, spend one use of the kit to restore 1d6 + 4 HP plus the creature's number of Hit Dice; a creature can benefit from this once per Short or Long Rest.", { activation: 'action' }),
  gen('heavily-armored-2014', 'Heavily Armored (2014)', 'phb2014', 'Increase STR by 1 (max 20). You gain proficiency with Heavy armor.', { grants: { armor: ['heavy'] }, choices: [plusOne(['str'])] }, { armor: 'medium' }),
  gen('heavy-armor-master-2014', 'Heavy Armor Master (2014)', 'phb2014', 'Increase STR by 1 (max 20). While you wear Heavy armor, Bludgeoning, Piercing and Slashing damage you take from nonmagical attacks is reduced by 3.', { choices: [plusOne(['str'])] }, { armor: 'heavy' }),
  gen('inspiring-leader-2014', 'Inspiring Leader (2014)', 'phb2014', 'Spend 10 minutes encouraging up to six friendly creatures (you can include yourself) within 30 ft who can see or hear and understand you: each gains Temporary HP equal to your level + your CHA modifier. A creature can gain this once per Short or Long Rest.', {}, { allAbilities: { cha: 13 } }),
  gen('keen-mind-2014', 'Keen Mind (2014)', 'phb2014', 'Increase INT by 1 (max 20). You always know which way is north and how many hours remain until the next sunrise or sunset, and you can recall exactly anything you saw or heard in the past month.', { choices: [plusOne(['int'])] }),
  giantFeat('keenness-of-the-stone-giant', 'Keenness of the Stone Giant', 'Stone Strike', ['str', 'con', 'wis'], "You gain Darkvision 60 ft (or +60 ft if you already have it). Stone Throw: as a Bonus Action, make a ranged spell attack with a rock (range 60 ft, the raised ability is the casting ability): 1d10 Force damage and a STR save (DC 8 + PB + that modifier) or fall Prone. PB uses per Long Rest.", { activation: 'bonus', uses: { count: 'pb', recharge: 'long' }, grants: { darkvision: 60 } }),
  gen('lightly-armored-2014', 'Lightly Armored (2014)', 'phb2014', 'Increase STR or DEX by 1 (max 20). You gain proficiency with Light armor.', { grants: { armor: ['light'] }, choices: [plusOne(['str', 'dex'])] }),
  gen('linguist', 'Linguist', 'phb2014', 'Increase INT by 1 (max 20). You learn three languages. You can write ciphers that others read only if taught, with magic, or with an INT check against DC equal to your INT score + PB.', {
    choices: [plusOne(['int']), { id: 'languages', kind: 'language', count: 3 }],
  }),
  gen('lucky-2014', 'Lucky (2014)', 'phb2014', "You have 3 luck points, regained on a Long Rest. Spend one after rolling (before the result) to roll an extra d20 for an attack roll, ability check or save and pick which die counts; or when you're attacked, roll a d20 and choose whether the attacker uses its roll or yours. Opposing luck points cancel out.", { uses: { count: 3, recharge: 'long' } }),
  gen('mage-slayer-2014', 'Mage Slayer (2014)', 'phb2014', 'When a creature within 5 ft casts a spell, use your Reaction to make a melee weapon attack against it. Creatures you damage have Disadvantage on their Concentration saves, and you have Advantage on saves against spells cast within 5 ft of you.', { activation: 'reaction' }),
  gen('magic-initiate-2014', 'Magic Initiate (2014)', 'phb2014', 'Pick Bard, Cleric, Druid, Sorcerer, Warlock or Wizard: you learn two of its cantrips and one level 1 spell, which you can cast at its lowest level once per Long Rest. The casting ability is CHA for Bard, Sorcerer or Warlock; WIS for Cleric or Druid; INT for Wizard.', {
    uses: { count: 1, recharge: 'long' },
    choices: [
      {
        id: 'class',
        kind: 'option',
        count: 1,
        label: 'Spell list',
        options: CASTER_LISTS.map((c): OptionDef => ({
          id: c.id,
          name: c.name,
          text: `Two ${c.name} cantrips and one level 1 ${c.name} spell; ${ABILITY_NAMES[c.ability]} is the casting ability.`,
          choices: [
            { id: `${c.id}-cantrips`, kind: 'cantrip', count: 2, spellList: c.id },
            { id: `${c.id}-spell`, kind: 'spell', count: 1, spellList: c.id, maxSpellLevel: 1, alwaysPrepared: true },
          ],
        })),
      },
    ],
  }),
  gen('martial-adept', 'Martial Adept', 'phb2014', 'You learn two Battle Master maneuvers (save DC 8 + PB + STR or DEX modifier, your pick) and gain one d6 Superiority Die (added to any you have), regained on a Short or Long Rest.', { uses: { count: 1, recharge: 'short' } }),
  gen('medium-armor-master-2014', 'Medium Armor Master (2014)', 'phb2014', 'Medium armor no longer gives Disadvantage on DEX (Stealth) checks, and with DEX 16+ you add 3 instead of 2 to AC in Medium armor.', { grants: { mediumArmorDex: 3 } }, { armor: 'medium' }),
  gen('metamagic-adept', 'Metamagic Adept', 'tce2014', 'You learn two Sorcerer Metamagic options (only one per spell unless an option says otherwise) and gain 2 Sorcery Points usable only for Metamagic, regained on a Long Rest. At each Ability Score Improvement level you can swap one option.', { uses: { count: 2, recharge: 'long' } }, { spellcasting: true }),
  gen('mobile', 'Mobile', 'phb2014', "Your Speed increases by 10 feet. When you Dash, Difficult Terrain costs no extra movement that turn. A creature you make a melee attack against can't make Opportunity Attacks against you for the rest of the turn, hit or miss.", { grants: { speed: 10 } }),
  gen('moderately-armored-2014', 'Moderately Armored (2014)', 'phb2014', 'Increase STR or DEX by 1 (max 20). You gain proficiency with Medium armor and Shields.', { grants: { armor: ['medium', 'shields'] }, choices: [plusOne(['str', 'dex'])] }, { armor: 'light' }),
  gen('mounted-combatant-2014', 'Mounted Combatant (2014)', 'phb2014', "While mounted and not Incapacitated: Advantage on melee attacks against unmounted creatures smaller than your mount; you can redirect an attack aimed at your mount to yourself; and your mount takes no damage on a successful DEX save for half (half on a failure)."),
  gen('observant-2014', 'Observant (2014)', 'phb2014', 'Increase INT or WIS by 1 (max 20). You can read the lips of a creature speaking a language you know, and you have +5 to passive Perception and passive Investigation.', { choices: [plusOne(['int', 'wis'])], grants: { mods: [{ target: 'passive', value: 5, skill: 'perception' }, { target: 'passive', value: 5, skill: 'investigation' }] } }),
  gen('piercer-2014', 'Piercer (2014)', 'tce2014', 'Increase STR or DEX by 1 (max 20). Once per turn when you hit with Piercing damage, reroll one damage die and use the new roll. On a Piercing critical hit, roll one extra damage die.', { choices: [plusOne(['str', 'dex'])] }),
  gen('poisoner-2014', 'Poisoner (2014)', 'tce2014', "Your damage rolls ignore Poison Resistance, and you coat a weapon in poison as a Bonus Action. You gain the Poisoner's Kit: with 1 hour and 50 gp of materials, brew PB doses of poison. A coated weapon stays potent for 1 minute or until it hits; a creature it damages makes a DC 14 CON save or takes 2d8 Poison damage and is Poisoned until the end of your next turn.", { grants: { tools: ["Poisoner's Kit"] } }),
  gen('polearm-master-2014', 'Polearm Master (2014)', 'phb2014', 'When you Attack with only a glaive, halberd, quarterstaff or spear, you can use a Bonus Action to strike with the butt end (d4 Bludgeoning, same ability modifier). While wielding a glaive, halberd, pike, quarterstaff or spear, creatures provoke an Opportunity Attack from you when they enter your reach.', { activation: 'bonus' }),
  gen('resilient-2014', 'Resilient (2014)', 'phb2014', 'Pick an ability: increase it by 1 (max 20) and gain proficiency in its saving throws.', {
    choices: [
      {
        id: 'ability',
        kind: 'option',
        count: 1,
        label: 'Ability (increase and save)',
        tr: { label: 'Yetenek (artış ve kurtulma)' },
        options: ALL.map((a): OptionDef => ({
          id: a,
          name: ABILITY_NAMES[a],
          text: `+1 ${ABILITY_NAMES[a]} (max 20) and ${ABILITY_NAMES[a]} saving throw proficiency.`,
          grants: { saves: [a], abilityBonus: [{ ability: a, amount: 1 }] },
        })),
      },
    ],
  }),
  gen('ritual-caster-2014', 'Ritual Caster (2014)', 'phb2014', 'Pick Bard, Cleric, Druid, Sorcerer, Warlock or Wizard: you get a ritual book with two level 1 Ritual spells from its list, castable only as rituals with the book in hand (CHA for Bard, Sorcerer, Warlock; WIS for Cleric, Druid; INT for Wizard). You can copy more Ritual spells of that list, up to half your level (rounded up), at 2 hours and 50 gp per spell level.', {
    choices: [
      {
        id: 'class',
        kind: 'option',
        count: 1,
        label: 'Spell list',
        options: CASTER_LISTS.map((c): OptionDef => ({
          id: c.id,
          name: c.name,
          text: `Two level 1 ${c.name} Ritual spells; ${ABILITY_NAMES[c.ability]} is the casting ability.`,
          choices: [{ id: `${c.id}-rituals`, kind: 'spell', count: 2, spellList: c.id, ritual: true, maxSpellLevel: 1, label: 'Two level 1 Ritual spells' }],
        })),
      },
    ],
  }, { anyAbility: { int: 13, wis: 13 } }),
  gen('rune-shaper', 'Rune Shaper', 'bgg2014', 'You learn Comprehend Languages (cast it once per Long Rest without a slot, or with slots). You know runes equal to half your PB (rounded down); after each Long Rest, inscribe each on a nonmagical object you touch to learn its level 1 spell until your next Long Rest, castable with slots while you carry it, or once per Long Rest each without a slot or material components. Runes: Cloud (Fog Cloud), Death (Inflict Wounds), Dragon (Chromatic Orb), Enemy (Disguise Self), Fire (Burning Hands), Friend (Speak with Animals), Frost (Armor of Agathys), Hill (Goodberry), Journey (Longstrider), King (Command), Mountain (Entangle), Stone (Sanctuary), Storm (Thunderwave). Swap one rune per level gained; INT, WIS or CHA is the casting ability.', {
    grants: { spells: [{ id: 'comprehend-languages' }] },
    choices: [
      SPELL_ABILITY,
      { id: 'runes', kind: 'spell', count: 1, from: ['fog-cloud', 'inflict-wounds', 'chromatic-orb', 'disguise-self', 'burning-hands', 'speak-with-animals', 'armor-of-agathys', 'goodberry', 'longstrider', 'command', 'entangle', 'sanctuary', 'thunderwave'], alwaysPrepared: true, label: 'Rune spells (half your PB)' },
    ],
  }, { other: 'Spellcasting feature or the Rune Carver background' }),
  gen('savage-attacker-2014', 'Savage Attacker (2014)', 'phb2014', "Once per turn when you roll damage for a melee weapon attack, you can reroll the weapon's damage dice and use either total."),
  gen('sentinel-2014', 'Sentinel (2014)', 'phb2014', "Your Opportunity Attacks that hit drop the target's Speed to 0 for the turn, and Disengage doesn't stop them. When a creature within 5 ft attacks someone other than you (who lacks this feat), use your Reaction to make a melee weapon attack against it.", { activation: 'reaction' }),
  gen('shadow-touched-2014', 'Shadow Touched (2014)', 'tce2014', 'Increase INT, WIS or CHA by 1 (max 20). You learn Invisibility and one level 1 Illusion or Necromancy spell. Cast each once per Long Rest without a slot, or with your slots; the raised ability is their casting ability.', {
    grants: { spells: [{ id: 'invisibility' }] },
    choices: [plusOne(MENTAL), { id: 'spell', kind: 'spell', count: 1, schools: ['illusion', 'necromancy'], minSpellLevel: 1, maxSpellLevel: 1, alwaysPrepared: true, label: 'Level 1 Illusion or Necromancy spell' }],
  }),
  gen('sharpshooter-2014', 'Sharpshooter (2014)', 'phb2014', 'Long range gives no Disadvantage on your ranged weapon attacks, and they ignore Half and Three-Quarters Cover. Before attacking with a ranged weapon you are proficient with, you can take -5 to hit for +10 damage.'),
  gen('shield-master-2014', 'Shield Master (2014)', 'phb2014', "While wielding a Shield: when you Attack, you can Shove a creature within 5 ft as a Bonus Action; add the Shield's AC bonus to DEX saves against effects targeting only you; and when a DEX save would halve damage, use your Reaction to take none on a success.", { activation: 'bonus' }),
  gen('skill-expert-2014', 'Skill Expert (2014)', 'tce2014', 'Increase one ability score by 1 (max 20). Gain proficiency in one skill, and Expertise in one skill you are proficient in.', {
    choices: [plusOne(), { id: 'skill', kind: 'skill', count: 1 }, { id: 'expertise', kind: 'expertise', count: 1 }],
  }),
  gen('skilled-2014', 'Skilled (2014)', 'phb2014', 'You gain proficiency in any combination of three skills or tools.', {
    choices: [{ id: 'skills', kind: 'skillOrTool', count: 3, label: 'Skills or tools', tr: { label: 'Beceriler veya aletler' } }],
  }),
  gen('skulker-2014', 'Skulker (2014)', 'phb2014', "You can try to hide while only Lightly Obscured, missing with a ranged weapon attack while hidden doesn't reveal you, and Dim Light gives no Disadvantage on sight-based Perception checks.", {}, { allAbilities: { dex: 13 } }),
  gen('slasher-2014', 'Slasher (2014)', 'tce2014', "Increase STR or DEX by 1 (max 20). Once per turn when you hit with Slashing damage, reduce the target's Speed by 10 feet until the start of your next turn. On a Slashing critical hit, the target has Disadvantage on attack rolls until the start of your next turn.", { choices: [plusOne(['str', 'dex'])] }),
  giantFeat('soul-of-the-storm-giant', 'Soul of the Storm Giant', 'Storm Strike', ['str', 'wis', 'cha'], "Maelstrom Aura: as a Bonus Action, wrap yourself in a 10-ft aura of wind and lightning until the start of your next turn (or until Incapacitated): you resist Lightning and Thunder, attacks against you have Disadvantage, and a creature starting its turn in the aura can be forced to make a STR save (DC 8 + PB + the raised ability's modifier) or have its Speed halved until the start of its next turn. PB uses per Long Rest.", { activation: 'bonus', uses: { count: 'pb', recharge: 'long' } }),
  gen('spell-sniper-2014', 'Spell Sniper (2014)', 'phb2014', 'Spells that need an attack roll have double range, and your ranged spell attacks ignore Half and Three-Quarters Cover. You learn one attack-roll cantrip from the Bard, Cleric, Druid, Sorcerer, Warlock or Wizard list (CHA for Bard, Sorcerer, Warlock; WIS for Cleric, Druid; INT for Wizard).', {
    choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'wizard', extraLists: ['bard', 'cleric', 'druid', 'sorcerer', 'warlock'], label: 'Cantrip with an attack roll' }],
  }, { spellcasting: true }),
  {
    id: 'strike-of-the-giants',
    name: 'Strike of the Giants',
    source: 'bgg2014',
    category: 'general',
    prerequisite: { level: 4, other: 'Martial weapon proficiency or the Giant Foundling background' },
    text: 'Pick one giant strike. Once per turn when you hit with a melee weapon or a thrown weapon, add its effect (save DC 8 + PB + STR or CON modifier). PB uses per Long Rest.',
    uses: { count: 'pb', recharge: 'long' },
    choices: [{ id: 'strike', kind: 'option', count: 1, label: 'Giant strike', options: STRIKES }],
  },
  gen('tavern-brawler-2014', 'Tavern Brawler (2014)', 'phb2014', 'Increase STR or CON by 1 (max 20). You are proficient with improvised weapons, your Unarmed Strike deals 1d4, and when you hit with an Unarmed Strike or improvised weapon on your turn you can try to grapple as a Bonus Action.', { grants: { otherWeapons: ['Improvised weapons'], unarmed: { die: '1d4' } }, choices: [plusOne(['str', 'con'])] }),
  gen('telekinetic-2014', 'Telekinetic (2014)', 'tce2014', "Increase INT, WIS or CHA by 1 (max 20). You learn Mage Hand, castable without V or S components and with an invisible hand (+30 ft range if you already knew it). As a Bonus Action, force a creature within 30 ft to make a STR save (DC 8 + PB + the raised ability's modifier) or be moved 5 feet toward or away from you.", {
    activation: 'bonus',
    grants: { spells: [{ id: 'mage-hand' }] },
    choices: [plusOne(MENTAL)],
  }),
  gen('telepathic-2014', 'Telepathic (2014)', 'tce2014', "Increase INT, WIS or CHA by 1 (max 20). You can speak telepathically to a creature you see within 60 ft (in a language you know; it can't reply this way). Cast Detect Thoughts once per Long Rest without a slot or components, or with level 2+ slots; the raised ability is its casting ability.", {
    grants: { spells: [{ id: 'detect-thoughts' }], senses: ['Telepathy 60 ft (one-way)'] },
    choices: [plusOne(MENTAL)],
  }),
  gen('tough-2014', 'Tough (2014)', 'phb2014', 'Your Hit Point maximum increases by 2 for every character level you have, now and later.', { grants: { hpPerLevel: 2 } }),
  giantFeat('vigor-of-the-hill-giant', 'Vigor of the Hill Giant', 'Hill Strike', ['str', 'con', 'wis'], "Bulwark: when an effect would move you 5+ feet or knock you Prone, use your Reaction to stay put and upright. Iron Stomach: when you eat during a Short Rest and spend Hit Dice, regain extra HP equal to your CON modifier + PB.", { activation: 'reaction' }),
  gen('war-caster-2014', 'War Caster (2014)', 'phb2014', "Advantage on CON saves to keep Concentration when damaged; you can perform somatic components with weapons or a shield in your hands; and when a hostile creature provokes an Opportunity Attack, you can instead cast a 1-action spell that targets only it.", { activation: 'reaction', grants: { mods: [{ target: 'concentration', value: 0, advantage: true }] } }, { spellcasting: true }),
  gen('weapon-master-2014', 'Weapon Master (2014)', 'phb2014', 'Increase STR or DEX by 1 (max 20). You gain proficiency with four Simple or Martial weapons of your choice.', { choices: [plusOne(['str', 'dex']), { id: 'weapons', kind: 'weapon', count: 4, label: 'Four weapons', tr: { label: 'Dört silah' } }] }),

  // ---- Planescape: Adventures in the Multiverse ----
  {
    id: 'scion-of-the-outer-planes',
    name: 'Scion of the Outer Planes',
    source: 'psk2014',
    category: 'general',
    prerequisite: { level: 4, other: 'Planescape campaign' },
    text: 'Pick a type of Outer Plane: you gain its Resistance and learn its cantrip, castable without material components (INT, WIS or CHA is its ability).',
    choices: [
      {
        id: 'plane',
        kind: 'option',
        count: 1,
        label: 'Outer Plane',
        options: [
          { id: 'chaotic', name: 'Chaotic Outer Plane', text: 'Poison Resistance; Minor Illusion.', grants: { resistances: ['poison'], spells: [{ id: 'minor-illusion' }] } },
          { id: 'evil', name: 'Evil Outer Plane', text: 'Necrotic Resistance; Chill Touch.', grants: { resistances: ['necrotic'], spells: [{ id: 'chill-touch' }] } },
          { id: 'good', name: 'Good Outer Plane', text: 'Radiant Resistance; Sacred Flame.', grants: { resistances: ['radiant'], spells: [{ id: 'sacred-flame' }] } },
          { id: 'lawful', name: 'Lawful Outer Plane', text: 'Force Resistance; Guidance.', grants: { resistances: ['force'], spells: [{ id: 'guidance' }] } },
          { id: 'outlands', name: 'The Outlands', text: 'Psychic Resistance; Mage Hand.', grants: { resistances: ['psychic'], spells: [{ id: 'mage-hand' }] } },
        ],
      },
      SPELL_ABILITY,
    ],
  },
  planarFeat('agent-of-order', 'Agent of Order', 'Lawful Outer Plane', "Stasis Strike: once per turn when you damage a creature you see within 60 ft, deal an extra 1d8 Force damage and force a WIS save (DC 8 + PB + your Scion casting modifier) or it is Restrained until the start of your next turn. PB uses per Long Rest.", { uses: { count: 'pb', recharge: 'long' } }),
  planarFeat('baleful-scion', 'Baleful Scion', 'Evil Outer Plane', 'Grasp of Avarice: once per turn when you damage a creature you see within 60 ft, deal an extra 1d6 + PB Necrotic damage and regain HP equal to it. PB uses per Long Rest.', { uses: { count: 'pb', recharge: 'long' } }),
  planarFeat('cohort-of-chaos', 'Cohort of Chaos', 'Chaotic Outer Plane', "Chaotic Flare: when you roll a 1 or 20 on an attack roll or save, roll a d4 for a flare lasting until the end of your next turn (no new flare until it ends). 1 Battle Fury: a creature you see has Advantage on attacks and Disadvantage on ability checks. 2 Disruption Field: creatures starting their turn or first entering within 5 ft of you take 1d8 Force damage. 3 Unbound: you can spend movement to teleport that far to a space you see. 4 Wailing Winds: you and others within 15 ft have Disadvantage on WIS saves."),
  planarFeat('outlands-envoy', 'Outlands Envoy', 'The Outlands', 'You learn Misty Step and Tongues; cast each once per Long Rest without a slot (Tongues then needs no material component), or with your slots. Your Scion casting ability applies.', {
    grants: { spells: [{ id: 'misty-step' }, { id: 'tongues' }] },
  }),
  planarFeat('planar-wanderer', 'Planar Wanderer', undefined, "Planar Adaptation: after each Long Rest, gain Resistance to Acid, Cold or Fire until the next. Portal Cracker: as an action, make a DC 20 INT (Arcana) check on a portal within 5 ft: on a success force it open or shut for 1 hour (its key then needs a DC 20 Arcana check as an action); on a failure take 3d8 Psychic damage and can't retry that portal until a Long Rest. Portal Sense: you know the direction to the last portal you used on the same plane, and once per Long Rest, as an action, detect portals within 30 ft not behind Total Cover.", {}, false),
  planarFeat('righteous-heritor', 'Righteous Heritor', 'Good Outer Plane', 'Soothe Pain: when you or a creature within 30 ft takes damage, use your Reaction to reduce it by 1d10 + PB. PB uses per Long Rest.', { activation: 'reaction', uses: { count: 'pb', recharge: 'long' } }),

  // ---- Strixhaven: A Curriculum of Chaos ----
  {
    id: 'strixhaven-initiate',
    name: 'Strixhaven Initiate',
    source: 'scc2014',
    category: 'general',
    prerequisite: { level: 4 },
    text: "Pick a Strixhaven college: learn two of its cantrips and one level 1 spell from its lists. Cast the spell once per Long Rest without a slot, or with your slots. INT, WIS or CHA is the casting ability.",
    uses: { count: 1, recharge: 'long' },
    choices: [
      {
        id: 'college',
        kind: 'option',
        count: 1,
        label: 'College',
        options: [
          college('lorehold', 'Lorehold', ['light', 'sacred-flame', 'thaumaturgy'], ['cleric', 'wizard']),
          college('prismari', 'Prismari', ['fire-bolt', 'prestidigitation', 'ray-of-frost'], ['bard', 'sorcerer']),
          college('quandrix', 'Quandrix', ['druidcraft', 'guidance', 'mage-hand'], ['druid', 'wizard']),
          college('silverquill', 'Silverquill', ['sacred-flame', 'thaumaturgy', 'vicious-mockery'], ['bard', 'cleric']),
          college('witherbloom', 'Witherbloom', ['chill-touch', 'druidcraft', 'spare-the-dying'], ['druid', 'wizard']),
        ],
      },
      SPELL_ABILITY,
    ],
  },
  gen('strixhaven-mascot', 'Strixhaven Mascot', 'scc2014', "You can cast Find Familiar as a ritual, taking your college's mascot form (spirit statue, art elemental, fractal, inkling or pest). When you Attack, you can give up one attack to let the mascot attack with its Reaction. Once per Long Rest (or by spending a level 2+ slot), as an action, swap places with the mascot if it's within 60 ft.", {
    uses: { count: 1, recharge: 'long' },
    grants: { spells: [{ id: 'find-familiar' }] },
  }, { feats: ['strixhaven-initiate'] }),

  // ---- Dragonlance: Shadow of the Dragon Queen ----
  {
    id: 'initiate-of-high-sorcery',
    name: 'Initiate of High Sorcery',
    source: 'dsdq2014',
    category: 'general',
    prerequisite: { level: 4, other: 'Dragonlance campaign; Sorcerer or Wizard, or the Mage of High Sorcery background' },
    text: 'Pick a moon of Krynn: you learn a Wizard cantrip and two level 1 spells of that moon. Cast each once per Long Rest without a slot, or with your slots. INT, WIS or CHA is the casting ability.',
    choices: [
      { id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'wizard' },
      {
        id: 'moon',
        kind: 'option',
        count: 1,
        label: 'Moon',
        options: [
          { id: 'nuitari', name: 'Nuitari (black)', text: 'Two of Dissonant Whispers, False Life, Hex, Ray of Sickness.', choices: [moonSpell(['dissonant-whispers', 'false-life', 'hex', 'ray-of-sickness'])] },
          { id: 'lunitari', name: 'Lunitari (red)', text: 'Two of Color Spray, Disguise Self, Feather Fall, Longstrider.', choices: [moonSpell(['color-spray', 'disguise-self', 'feather-fall', 'longstrider'])] },
          { id: 'solinari', name: 'Solinari (white)', text: 'Two of Comprehend Languages, Detect Evil and Good, Protection from Evil and Good, Shield.', choices: [moonSpell(['comprehend-languages', 'detect-evil-and-good', 'protection-from-evil-and-good', 'shield'])] },
        ],
      },
      SPELL_ABILITY,
    ],
  },
  gen('adept-of-the-black-robes', 'Adept of the Black Robes', 'dsdq2014', 'Ambitious Magic: learn a level 2 Enchantment or Necromancy spell; cast it once per Long Rest without a slot, or with slots (your Initiate casting ability). Life Channel: when a creature you see within 60 ft fails a save against your damaging spell, spend Hit Dice equal to the spell\'s level and add their roll to its damage.', {
    choices: [{ id: 'spell', kind: 'spell', count: 1, schools: ['enchantment', 'necromancy'], minSpellLevel: 2, maxSpellLevel: 2, alwaysPrepared: true, label: 'Level 2 Enchantment or Necromancy spell' }],
  }, { feats: ['initiate-of-high-sorcery'], other: 'Initiate of High Sorcery (Nuitari)' }),
  gen('adept-of-the-red-robes', 'Adept of the Red Robes', 'dsdq2014', 'Insightful Magic: learn a level 2 Illusion or Transmutation spell; cast it once per Long Rest without a slot, or with slots (your Initiate casting ability). Magical Balance: when you roll 9 or lower on the d20 for an attack roll or ability check, treat it as a 10, PB times per Long Rest.', {
    uses: { count: 'pb', recharge: 'long' },
    choices: [{ id: 'spell', kind: 'spell', count: 1, schools: ['illusion', 'transmutation'], minSpellLevel: 2, maxSpellLevel: 2, alwaysPrepared: true, label: 'Level 2 Illusion or Transmutation spell' }],
  }, { feats: ['initiate-of-high-sorcery'], other: 'Initiate of High Sorcery (Lunitari)' }),
  gen('adept-of-the-white-robes', 'Adept of the White Robes', 'dsdq2014', 'Protective Magic: learn a level 2 Abjuration or Divination spell; cast it once per Long Rest without a slot, or with slots (your Initiate casting ability). Protective Ward: when you or a creature you see within 30 ft takes damage, use your Reaction and spend a slot to reduce the damage by 1d6 per slot level + your casting modifier.', {
    activation: 'reaction',
    choices: [{ id: 'spell', kind: 'spell', count: 1, schools: ['abjuration', 'divination'], minSpellLevel: 2, maxSpellLevel: 2, alwaysPrepared: true, label: 'Level 2 Abjuration or Divination spell' }],
  }, { feats: ['initiate-of-high-sorcery'], other: 'Initiate of High Sorcery (Solinari)' }),
  gen('divinely-favored', 'Divinely Favored', 'dsdq2014', 'You learn a Cleric cantrip, Augury, and a level 1 spell set by your alignment (evil: Warlock, good: Cleric, neutral: Druid). Cast Augury and that spell once each per Long Rest without a slot, or with slots. INT, WIS or CHA is the casting ability, and you can use a holy symbol as its focus.', {
    grants: { spells: [{ id: 'augury' }] },
    choices: [
      { id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'cleric' },
      {
        id: 'alignment',
        kind: 'option',
        count: 1,
        label: 'Alignment',
        options: [
          { id: 'evil', name: 'Evil', text: 'One level 1 Warlock spell.', choices: [{ id: 'evil-spell', kind: 'spell', count: 1, spellList: 'warlock', maxSpellLevel: 1, alwaysPrepared: true }] },
          { id: 'good', name: 'Good', text: 'One level 1 Cleric spell.', choices: [{ id: 'good-spell', kind: 'spell', count: 1, spellList: 'cleric', maxSpellLevel: 1, alwaysPrepared: true }] },
          { id: 'neutral', name: 'Neutral', text: 'One level 1 Druid spell.', choices: [{ id: 'neutral-spell', kind: 'spell', count: 1, spellList: 'druid', maxSpellLevel: 1, alwaysPrepared: true }] },
        ],
      },
      SPELL_ABILITY,
    ],
  }, { other: 'Dragonlance campaign' }),
  gen('squire-of-solamnia', 'Squire of Solamnia', 'dsdq2014', 'Mount Up: mounting or dismounting costs only 5 feet of movement. Precise Strike: once per turn, give a weapon attack roll Advantage; on a hit add 1d8 damage. PB uses per Long Rest, spent only on a hit.', {
    uses: { count: 'pb', recharge: 'long' },
  }, { other: 'Dragonlance campaign; Fighter or Paladin, or the Knight of Solamnia background' }),
  gen('knight-of-the-crown', 'Knight of the Crown', 'dsdq2014', 'Increase STR, DEX or CON by 1 (max 20). Commanding Rally: as a Bonus Action, order an ally within 30 ft who can see or hear you to make one weapon attack with its Reaction; on a hit it adds 1d8 damage. PB uses per Long Rest.', {
    activation: 'bonus',
    uses: { count: 'pb', recharge: 'long' },
    choices: [plusOne(['str', 'dex', 'con'])],
  }, { feats: ['squire-of-solamnia'] }),
  gen('knight-of-the-rose', 'Knight of the Rose', 'dsdq2014', "Increase CON, WIS or CHA by 1 (max 20). Bolstering Rally: as a Bonus Action, a creature you see within 30 ft (or you) who can see or hear you gains 1d8 + PB + the raised ability's modifier Temporary HP. PB uses per Long Rest.", {
    activation: 'bonus',
    uses: { count: 'pb', recharge: 'long' },
    choices: [plusOne(['con', 'wis', 'cha'])],
  }, { feats: ['squire-of-solamnia'] }),
  gen('knight-of-the-sword', 'Knight of the Sword', 'dsdq2014', "Increase INT, WIS or CHA by 1 (max 20). Demoralizing Strike: once per turn when you hit with a weapon attack, force a WIS save (DC 8 + PB + the raised ability's modifier): on a fail it is Frightened of you until the end of your next turn; on a success it has Disadvantage on its next attack before the end of its next turn. PB uses per Long Rest.", {
    uses: { count: 'pb', recharge: 'long' },
    choices: [plusOne(MENTAL)],
  }, { feats: ['squire-of-solamnia'] }),

  // ---- Plane Shift (unofficial) ----
  gen('servo-crafting', 'Servo Crafting', 'planeShift2014', 'You can cast Find Familiar as a ritual to build a servo (Tiny construct: AC 11, 10 HP, Speed 20 ft, immune to Poison, Charmed and Poisoned; claw +0 to hit, 1 Slashing). You share its senses and speak through it telepathically on the same plane, and when you Attack you can give up one attack to let it attack.', {
    grants: { spells: [{ id: 'find-familiar' }] },
  }, { allAbilities: { int: 13 } }),
  gen('quicksmithing', 'Quicksmithing', 'planeShift2014', "You master two level 1 Ritual spells from any class list (INT is the casting ability) and can learn more Ritual spells up to half your level (rounded up) from schematics, at 2 hours and 50 gp per level. You gain Quicksmith's Tools: with 1 hour and 10 gp, build a Tiny clockwork device (AC 5, 1 HP; up to three, each lasts 24 hours unless repaired for 1 hour): a wandering toy, a fire starter or a music box.", {
    grants: { tools: ["Quicksmith's Tools"] },
    choices: [{ id: 'rituals', kind: 'spell', count: 2, ritual: true, maxSpellLevel: 1, spellList: 'wizard', extraLists: ['bard', 'cleric', 'druid', 'sorcerer', 'warlock', 'ranger', 'paladin', 'artificer'], label: 'Two level 1 Ritual spells' }],
  }, { allAbilities: { int: 13 } }),

  // ---- Racial feats (Xanathar's, Tome of Foes, Eberron, Plane Shift) ----
  gen('bountiful-luck', 'Bountiful Luck', 'xge2014', "When an ally you see within 30 ft rolls a 1 on the d20 for an attack roll, ability check or save, use your Reaction to let it reroll (it must use the new roll). You then can't use your Lucky trait until the end of your next turn.", { activation: 'reaction' }, { species: HALFLING }),
  gen('dragon-fear', 'Dragon Fear', 'xge2014', 'Increase STR, CON or CHA by 1 (max 20). Instead of breathing, spend a Breath Weapon use to roar: chosen creatures within 30 ft make a WIS save (DC 8 + PB + CHA modifier) or are Frightened for 1 minute (repeat the save when damaged). Creatures that can\'t see or hear you succeed automatically.', { activation: 'action', choices: [plusOne(['str', 'con', 'cha'])] }, { species: DRAGONBORN }),
  gen('dragon-hide', 'Dragon Hide', 'xge2014', 'Increase STR, CON or CHA by 1 (max 20). Without armor your AC is 13 + DEX modifier (a shield still adds). Your retractable claws are natural weapons for Unarmed Strikes dealing 1d4 + STR Slashing damage.', { choices: [plusOne(['str', 'con', 'cha'])], grants: { unarmoredAc: { abilities: [], base: 13 } } }, { species: DRAGONBORN }),
  gen('drow-high-magic', 'Drow High Magic', 'xge2014', 'You learn Detect Magic (at will, no slot), plus Levitate and Dispel Magic, each castable once per Long Rest without a slot. Charisma is the casting ability.', {
    grants: { spells: [{ id: 'detect-magic', ability: 'cha' }, { id: 'levitate', ability: 'cha' }, { id: 'dispel-magic', ability: 'cha' }] },
  }, { species: ELF, other: 'Drow' }),
  gen('dwarven-fortitude', 'Dwarven Fortitude', 'xge2014', 'Increase CON by 1 (max 20). Whenever you take the Dodge action in combat, you can spend a Hit Die to heal: roll it + CON modifier (minimum 1).', { choices: [plusOne(['con'])] }, { species: DWARF }),
  gen('elven-accuracy', 'Elven Accuracy', 'xge2014', 'Increase DEX, INT, WIS or CHA by 1 (max 20). When you have Advantage on an attack roll using DEX, INT, WIS or CHA, you can reroll one of the dice once.', { choices: [plusOne(['dex', 'int', 'wis', 'cha'])] }, { species: [...ELF, ...HALF_ELF] }),
  gen('fade-away', 'Fade Away', 'xge2014', 'Increase DEX or INT by 1 (max 20). Right after you take damage, use your Reaction to turn Invisible until the end of your next turn or until you attack, deal damage or force a save. Once per Short or Long Rest.', {
    activation: 'reaction',
    uses: { count: 1, recharge: 'short' },
    choices: [plusOne(['dex', 'int'])],
  }, { species: GNOME }),
  gen('fey-teleportation', 'Fey Teleportation', 'xge2014', 'Increase INT or CHA by 1 (max 20). You learn Sylvan, and you learn Misty Step, castable once per Short or Long Rest without a slot (Intelligence is the casting ability).', {
    uses: { count: 1, recharge: 'short' },
    grants: { languages: ['Sylvan'], spells: [{ id: 'misty-step', ability: 'int' }] },
    choices: [plusOne(['int', 'cha'])],
  }, { species: ELF, other: 'High Elf' }),
  gen('flames-of-phlegethos', 'Flames of Phlegethos', 'xge2014', 'Increase INT or CHA by 1 (max 20). Reroll 1s on fire damage dice of your spells (keep the new roll). When you cast a spell that deals Fire damage, you can wreathe yourself in harmless flames until the end of your next turn: bright light 30 ft, dim 30 ft more, and creatures within 5 ft that hit you in melee take 1d4 Fire damage.', { choices: [plusOne(['int', 'cha'])] }, { species: TIEFLING }),
  gen('infernal-constitution', 'Infernal Constitution', 'xge2014', 'Increase CON by 1 (max 20). You have Resistance to Cold and Poison damage and Advantage on saves against being Poisoned.', {
    grants: { resistances: ['cold', 'poison'] },
    choices: [plusOne(['con'])],
  }, { species: TIEFLING }),
  gen('orcish-fury', 'Orcish Fury', 'xge2014', "Increase STR or CON by 1 (max 20). Once per Short or Long Rest, when you hit with a Simple or Martial weapon, roll one of its damage dice again and add it as extra damage. Right after you use Relentless Endurance, you can make one weapon attack with your Reaction.", {
    uses: { count: 1, recharge: 'short' },
    choices: [plusOne(['str', 'con'])],
  }, { species: HALF_ORC }),
  gen('prodigy', 'Prodigy', 'xge2014', "You gain one skill, one tool and one language of your choice, and Expertise in one skill you are proficient in that doesn't already have it.", {
    choices: [
      { id: 'skill', kind: 'skill', count: 1 },
      { id: 'tool', kind: 'tool', count: 1 },
      { id: 'language', kind: 'language', count: 1 },
      { id: 'expertise', kind: 'expertise', count: 1 },
    ],
  }, { species: [...HALF_ELF, ...HALF_ORC, ...HUMAN] }),
  gen('revenant-blade', 'Revenant Blade', 'erlw2014', 'Increase DEX or STR by 1 (max 20). While holding a double-bladed scimitar in two hands you gain +1 AC, and it has the Finesse property for you.', { choices: [plusOne(['str', 'dex'])] }, { species: ELF }),
  gen('second-chance', 'Second Chance', 'xge2014', "Increase DEX, CON or CHA by 1 (max 20). When a creature you see hits you with an attack roll, use your Reaction to make it reroll. You can do this again after you roll Initiative or finish a Short or Long Rest.", {
    activation: 'reaction',
    uses: { count: 1, recharge: 'short' },
    choices: [plusOne(['dex', 'con', 'cha'])],
  }, { species: HALFLING }),
  gen('squat-nimbleness', 'Squat Nimbleness', 'xge2014', 'Increase STR or DEX by 1 (max 20). Your Speed increases by 5 feet, you gain proficiency in Acrobatics or Athletics, and you have Advantage on Athletics or Acrobatics checks to escape a grapple.', {
    grants: { speed: 5 },
    choices: [plusOne(['str', 'dex']), { id: 'skill', kind: 'skill', count: 1, from: ['acrobatics', 'athletics'] }],
  }, { species: [...DWARF, ...SMALL], other: 'Dwarf or a Small species' }),
  gen('svirfneblin-magic', 'Svirfneblin Magic', 'mpmm2014', 'You can cast Nondetection on yourself at will without a material component, and Blindness/Deafness, Blur and Disguise Self once each per Long Rest. Intelligence is the casting ability.', {
    grants: { spells: [{ id: 'nondetection', ability: 'int' }, { id: 'blindness-deafness', ability: 'int' }, { id: 'blur', ability: 'int' }, { id: 'disguise-self', ability: 'int' }] },
  }, { species: GNOME, other: 'Deep Gnome' }),
  gen('wood-elf-magic', 'Wood Elf Magic', 'xge2014', 'You learn a Druid cantrip, plus Longstrider and Pass without Trace, each castable once per Long Rest without a slot. Wisdom is the casting ability for all three.', {
    grants: { spells: [{ id: 'longstrider', ability: 'wis' }, { id: 'pass-without-trace', ability: 'wis' }] },
    choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'druid' }],
  }, { species: ELF, other: 'Wood Elf' }),
  gen('vampiric-exultation', 'Vampiric Exultation', 'planeShift2014', 'As an action, turn your lower body into black vapor for up to 10 minutes, gaining a Fly Speed of 30 feet. Once per Short or Long Rest.', {
    activation: 'action',
    uses: { count: 1, recharge: 'short' },
  }, { species: ['vampire'], other: 'Vampire (Ixalan)' }),

  // ---- 2014 Dungeon Master's Guide epic boons ----
  boon('boon-of-combat-prowess-2014', 'Boon of Combat Prowess (2014)', 'When you miss with a melee weapon attack, you can hit instead. Once per Short Rest.', { uses: { count: 1, recharge: 'short' } }),
  boon('boon-of-dimensional-travel-2014', 'Boon of Dimensional Travel (2014)', 'As an action, cast Misty Step without a slot or components. Once per Short Rest.', { activation: 'action', uses: { count: 1, recharge: 'short' }, grants: { spells: [{ id: 'misty-step' }] } }),
  boon('boon-of-fate-2014', 'Boon of Fate (2014)', 'When another creature you see within 60 ft makes an ability check, attack roll or save, roll a d10 and add or subtract it from the roll. Once per Short Rest.', { uses: { count: 1, recharge: 'short' } }),
  boon('boon-of-fortitude-2014', 'Boon of Fortitude (2014)', 'Your Hit Point maximum increases by 40.', { grants: { hp: 40 } }),
  boon('boon-of-high-magic', 'Boon of High Magic', 'You gain one extra level 9 spell slot, if you already have one.'),
  boon('boon-of-immortality', 'Boon of Immortality', "You stop aging, are immune to aging effects, and can't die of old age."),
  boon('boon-of-invincibility', 'Boon of Invincibility', 'When you take damage from any source, you can reduce it to 0. Once per Short Rest.', { uses: { count: 1, recharge: 'short' } }),
  boon('boon-of-irresistible-offense-2014', 'Boon of Irresistible Offense (2014)', 'You ignore the damage Resistances of any creature.'),
  boon('boon-of-luck', 'Boon of Luck', 'Add a d10 to an ability check, attack roll or save you make. Once per Short Rest.', { uses: { count: 1, recharge: 'short' } }),
  boon('boon-of-magic-resistance', 'Boon of Magic Resistance', 'You have Advantage on saves against spells and other magical effects.'),
  boon('boon-of-peerless-aim', 'Boon of Peerless Aim', 'Give yourself +20 to a ranged attack roll. Once per Short Rest.', { uses: { count: 1, recharge: 'short' } }),
  boon('boon-of-perfect-health', 'Boon of Perfect Health', 'You are immune to all diseases and poisons and have Advantage on CON saves.', { grants: { immunities: ['poison'], conditionImmunities: ['poisoned'] } }),
  boon('boon-of-planar-travel', 'Boon of Planar Travel', 'Pick a plane other than the Material Plane. As an action, cast Plane Shift on yourself only (no slot or components) to travel to that plane or back to the Material Plane. Once per Short Rest.', { activation: 'action', uses: { count: 1, recharge: 'short' } }),
  boon('boon-of-quick-casting', 'Boon of Quick Casting', 'Pick one of your level 1–3 spells with a casting time of an action: you cast it as a Bonus Action.'),
  boon('boon-of-recovery-2014', 'Boon of Recovery (2014)', 'As a Bonus Action, regain HP equal to half your Hit Point maximum. Once per Long Rest.', { activation: 'bonus', uses: { count: 1, recharge: 'long' } }),
  boon('boon-of-resilience', 'Boon of Resilience', 'You have Resistance to Bludgeoning, Piercing and Slashing damage from nonmagical weapons.'),
  boon('boon-of-skill-proficiency-2014', 'Boon of Skill Proficiency (2014)', 'You gain proficiency in every skill.', {
    grants: { skills: ['acrobatics', 'animalHandling', 'arcana', 'athletics', 'deception', 'history', 'insight', 'intimidation', 'investigation', 'medicine', 'nature', 'perception', 'performance', 'persuasion', 'religion', 'sleightOfHand', 'stealth', 'survival'] },
  }),
  boon('boon-of-speed-2014', 'Boon of Speed (2014)', 'Your walking Speed increases by 30 feet. Once per Short Rest, take the Dash or Disengage action as a Bonus Action.', { activation: 'bonus', uses: { count: 1, recharge: 'short' }, grants: { speed: 30 } }),
  boon('boon-of-spell-mastery', 'Boon of Spell Mastery', 'Pick one level 1 Sorcerer, Warlock or Wizard spell you can cast: you can cast it at its lowest level without a slot.', {
    choices: [{ id: 'spell', kind: 'spell', count: 1, spellList: 'wizard', extraLists: ['sorcerer', 'warlock'], maxSpellLevel: 1, label: 'Level 1 spell you can cast' }],
  }),
  boon('boon-of-spell-recall-2014', 'Boon of Spell Recall (2014)', 'Cast any spell you know or have prepared without a slot. Once per Long Rest.', { uses: { count: 1, recharge: 'long' } }),
  boon('boon-of-the-fire-soul', 'Boon of the Fire Soul', 'You are immune to Fire damage and can cast Burning Hands (save DC 15) at will, without a slot or components.', { grants: { immunities: ['fire'], spells: [{ id: 'burning-hands' }] } }),
  boon('boon-of-the-night-spirit-2014', 'Boon of the Night Spirit (2014)', 'While fully in Dim Light or Darkness, you can turn Invisible as an action; it lasts until you take an action or Reaction.', { activation: 'action' }),
  boon('boon-of-the-stormborn', 'Boon of the Stormborn', 'You are immune to Lightning and Thunder damage and can cast Thunderwave (save DC 15) at will, without a slot or components.', { grants: { immunities: ['lightning', 'thunder'], spells: [{ id: 'thunderwave' }] } }),
  boon('boon-of-the-unfettered', 'Boon of the Unfettered', 'You have Advantage on checks to resist being grappled, and as an action you can automatically escape a grapple or any restraints.', { activation: 'action', grants: { mods: [{ target: 'check', value: 0, advantage: true, vs: 'grappled' }] } }),
  boon('boon-of-truesight-2014', 'Boon of Truesight (2014)', 'You have Truesight out to 60 feet.', { grants: { senses: ['Truesight 60 ft'] } }),
  boon('boon-of-undetectability', 'Boon of Undetectability', "You gain +10 to DEX (Stealth) checks, and divination magic (including scrying sensors) can't detect or target you.", { grants: { mods: [{ target: 'check', value: 10, skill: 'stealth' }] } }),
];

/** Mechanic tags shown on each feat and used by filters (lower case; see Tagged in ../types). */
const TAGS: Record<string, string[]> = {
  'aberrant-dragonmark-2014': ['damage', 'defense'],
  'actor-2014': ['social'],
  'alert-2014': ['buff', 'defense'],
  'artificer-initiate': ['utility'],
  'athlete-2014': ['movement'],
  'cartomancer': ['utility'],
  'charger-2014': ['damage'],
  'chef-2014': ['healing'],
  'crossbow-expert-2014': ['damage'],
  'crusher-2014': ['control'],
  'defensive-duelist-2014': ['defense'],
  'dual-wielder-2014': ['damage', 'defense'],
  'dungeon-delver': ['detection', 'defense'],
  'durable-2014': ['healing'],
  'eldritch-adept': ['utility'],
  'elemental-adept-2014': ['damage'],
  'ember-of-the-fire-giant': ['damage', 'debuff'],
  'fey-touched-2014': ['movement', 'utility'],
  'fighting-initiate': ['utility'],
  'fury-of-the-frost-giant': ['damage', 'control'],
  'gift-of-the-chromatic-dragon': ['damage', 'defense'],
  'gift-of-the-gem-dragon': ['damage', 'control'],
  'gift-of-the-metallic-dragon': ['healing', 'defense'],
  'grappler-2014': ['control'],
  'great-weapon-master-2014': ['damage'],
  'guile-of-the-cloud-giant': ['defense', 'movement'],
  'gunner': ['damage'],
  'healer-2014': ['healing'],
  'heavily-armored-2014': ['defense'],
  'heavy-armor-master-2014': ['defense'],
  'inspiring-leader-2014': ['buff', 'defense'],
  'keen-mind-2014': ['utility'],
  'keenness-of-the-stone-giant': ['damage', 'control'],
  'lightly-armored-2014': ['defense'],
  'linguist': ['social'],
  'lucky-2014': ['buff', 'defense'],
  'mage-slayer-2014': ['damage', 'debuff'],
  'magic-initiate-2014': ['utility'],
  'martial-adept': ['damage', 'control'],
  'medium-armor-master-2014': ['defense'],
  'metamagic-adept': ['buff'],
  'mobile': ['movement'],
  'moderately-armored-2014': ['defense'],
  'mounted-combatant-2014': ['defense'],
  'observant-2014': ['detection'],
  'piercer-2014': ['damage'],
  'poisoner-2014': ['damage', 'debuff'],
  'polearm-master-2014': ['damage', 'control'],
  'resilient-2014': ['defense'],
  'ritual-caster-2014': ['utility'],
  'rune-shaper': ['utility'],
  'savage-attacker-2014': ['damage'],
  'sentinel-2014': ['control'],
  'shadow-touched-2014': ['utility'],
  'sharpshooter-2014': ['damage'],
  'shield-master-2014': ['defense', 'control'],
  'skill-expert-2014': ['utility'],
  'skilled-2014': ['utility'],
  'skulker-2014': ['utility'],
  'slasher-2014': ['debuff', 'control'],
  'soul-of-the-storm-giant': ['defense', 'control'],
  'spell-sniper-2014': ['damage'],
  'strike-of-the-giants': ['damage'],
  'tavern-brawler-2014': ['damage', 'control'],
  'telekinetic-2014': ['control'],
  'telepathic-2014': ['social', 'detection'],
  'tough-2014': ['defense'],
  'vigor-of-the-hill-giant': ['defense', 'healing'],
  'war-caster-2014': ['defense'],
  'weapon-master-2014': ['utility'],
  'scion-of-the-outer-planes': ['defense'],
  'agent-of-order': ['damage', 'control'],
  'baleful-scion': ['damage', 'healing'],
  'outlands-envoy': ['movement', 'social'],
  'planar-wanderer': ['utility', 'defense'],
  'righteous-heritor': ['defense'],
  'strixhaven-initiate': ['utility'],
  'strixhaven-mascot': ['summon'],
  'initiate-of-high-sorcery': ['utility'],
  'adept-of-the-black-robes': ['damage'],
  'adept-of-the-red-robes': ['buff'],
  'adept-of-the-white-robes': ['defense'],
  'divinely-favored': ['utility'],
  'squire-of-solamnia': ['damage'],
  'knight-of-the-crown': ['buff', 'damage'],
  'knight-of-the-rose': ['defense', 'buff'],
  'knight-of-the-sword': ['debuff', 'control'],
  'servo-crafting': ['summon'],
  'quicksmithing': ['utility'],
  'bountiful-luck': ['buff'],
  'dragon-fear': ['control'],
  'dragon-hide': ['defense', 'damage'],
  'drow-high-magic': ['utility'],
  'dwarven-fortitude': ['healing'],
  'elven-accuracy': ['buff'],
  'fade-away': ['defense'],
  'fey-teleportation': ['movement'],
  'flames-of-phlegethos': ['damage'],
  'infernal-constitution': ['defense'],
  'orcish-fury': ['damage'],
  'prodigy': ['utility'],
  'revenant-blade': ['defense', 'damage'],
  'second-chance': ['defense'],
  'squat-nimbleness': ['movement'],
  'svirfneblin-magic': ['defense', 'utility'],
  'wood-elf-magic': ['utility', 'movement'],
  'vampiric-exultation': ['movement'],
  'boon-of-combat-prowess-2014': ['buff'],
  'boon-of-dimensional-travel-2014': ['movement'],
  'boon-of-fate-2014': ['buff', 'debuff'],
  'boon-of-fortitude-2014': ['defense'],
  'boon-of-high-magic': ['utility'],
  'boon-of-immortality': ['utility'],
  'boon-of-invincibility': ['defense'],
  'boon-of-irresistible-offense-2014': ['damage'],
  'boon-of-luck': ['buff'],
  'boon-of-magic-resistance': ['defense'],
  'boon-of-peerless-aim': ['buff'],
  'boon-of-perfect-health': ['defense'],
  'boon-of-planar-travel': ['movement'],
  'boon-of-quick-casting': ['utility'],
  'boon-of-recovery-2014': ['healing'],
  'boon-of-resilience': ['defense'],
  'boon-of-skill-proficiency-2014': ['utility'],
  'boon-of-speed-2014': ['movement'],
  'boon-of-spell-mastery': ['utility'],
  'boon-of-spell-recall-2014': ['utility'],
  'boon-of-the-fire-soul': ['damage', 'defense'],
  'boon-of-the-night-spirit-2014': ['defense'],
  'boon-of-the-stormborn': ['damage', 'defense'],
  'boon-of-the-unfettered': ['movement', 'defense'],
  'boon-of-truesight-2014': ['detection'],
  'boon-of-undetectability': ['defense'],
};

/** Feats tied to one world although their book is generic (Plane Shift). */
const SETTINGS: Record<string, Setting> = {
  'servo-crafting': 'kaladesh',
  'quicksmithing': 'kaladesh',
  'vampiric-exultation': 'ixalan',
};

for (const feat of FEATS_2014) {
  if (TAGS[feat.id]) feat.tags = TAGS[feat.id];
  if (SETTINGS[feat.id]) feat.setting = SETTINGS[feat.id];
}
