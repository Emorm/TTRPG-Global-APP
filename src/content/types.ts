/**
 * The shape of game content the character builder uses: classes, subclasses, species, backgrounds,
 * feats and spells. Built-in content (SRD 5.2.1, Ocean Abyss homebrew) and user content packs made in
 * the content editor all use these types, so the builder treats them the same way.
 *
 * Pure data: no React, no storage. Text is English; `tr` holds optional Turkish.
 */
import type { Ability, Activation, ArmorTraining, Condition, DamageType, HitDie, Modifier, OnHit, Pool, Recharge, Skill, SpellBonus, WeaponTraining } from '../rules/types';

/** Where content comes from. User packs use their own pack id. */
export type SourceId = 'srd' | 'oceanAbyss' | (string & {});

/**
 * The world a piece of content belongs to, when it is tied to one (a Forgotten Realms background, an
 * Eberron dragonmark, a Ravenloft dark gift). Generic rules content has none. A pack can set it for
 * everything in it; an entry's own value wins. See settings.ts for names.
 */
export type Setting =
  | 'forgottenRealms'
  | 'eberron'
  | 'ravenloft'
  | 'greyhawk'
  | 'dragonlance'
  | 'exandria'
  | 'spelljammer'
  | 'planescape'
  | 'theros'
  | 'ravnica'
  | 'strixhaven'
  | 'eldraine'
  | 'kaladesh'
  | 'zendikar'
  | 'innistrad'
  | 'ixalan'
  | 'amonkhet'
  | 'dominaria'
  | 'lorwyn'
  | 'warcraft'
  | 'oceanAbyss'
  | (string & {});

/** Where an entry comes from and what it is about, beyond its book: shown as tags and used by filters. */
export interface Tagged {
  /** The world it is tied to, if any. */
  setting?: Setting;
  /**
   * Mechanic tags for filters, lower case: 'summon', 'healing', 'control', 'damage', 'buff',
   * 'debuff', 'movement', 'utility', 'social', 'detection', 'defense', 'shapechange'.
   */
  tags?: string[];
}

/** Optional Turkish for a name and/or text. Anything missing falls back to English. */
export interface Translation {
  name?: string;
  text?: string;
}

/** A choice the player makes. Its picks are stored in the build under the choice's key. */
export type ChoiceKind =
  /** Skill proficiency. `from` = skill ids; omitted = any skill. */
  | 'skill'
  /** Expertise in a skill you are proficient in. `from` limits it further. */
  | 'expertise'
  /** Tool proficiency. `from` = tool names; omitted = any tool. */
  | 'tool'
  /** Any mix of skill proficiencies and tool proficiencies (e.g. the Skilled feat). */
  | 'skillOrTool'
  /** Language. `from` = language names; omitted = any language. */
  | 'language'
  /** Cantrips from `spellList` (or `from`). */
  | 'cantrip'
  /** Leveled spells from `spellList` (or `from`), up to `maxSpellLevel`. */
  | 'spell'
  /** A feat from `featCategories` (or `from` = feat ids) that the character qualifies for. */
  | 'feat'
  /** One of the named `options` (e.g. Divine Order: Protector or Thaumaturge). */
  | 'option'
  /** Increase abilities by `amount` each; `from` limits which; `allowRepeat` lets one ability be picked twice (+2). */
  | 'ability'
  /** Weapon Mastery: weapon names. */
  | 'weaponMastery'
  /** Weapon proficiency: Simple or Martial weapon names (the 2014 Weapon Master). */
  | 'weapon'
  /** Damage type, e.g. Dragonborn ancestry or a resistance choice. */
  | 'damageType';

export interface ChoiceDef {
  /** Unique within its owner (feature, feat, background…), e.g. 'skills'. */
  id: string;
  kind: ChoiceKind;
  /** How many picks. */
  count: number;
  /** Allowed values (ids or names, see ChoiceKind). Omit = any of that kind. */
  from?: string[];
  spellList?: string;
  /** More spell lists the picks may also come from (Magical Discoveries: Cleric, Druid and Wizard). */
  extraLists?: string[];
  /** Single spells that also count as on the list (see Grants.listSpells). */
  extraSpells?: string[];
  /** For 'spell'/'cantrip': only spells of these schools (Fey Touched: Divination or Enchantment). */
  schools?: SpellSchool[];
  /** For 'spell': only spells with the Ritual tag (Ritual Caster). */
  ritual?: boolean;
  /** For 'spell': only spells with a casting time of one action (Spell Mastery). */
  actionOnly?: boolean;
  /** For 'spell': only spells in the class's spellbook (Spell Mastery, Signature Spells). */
  fromSpellbook?: boolean;
  /** For 'spell': lowest level allowed (default 1; 0 also allows cantrips). */
  minSpellLevel?: number;
  /**
   * For 'spell': highest level allowed. 'slots' = the highest level the class can cast at its
   * current level (Magical Discoveries: "a level you have spell slots for").
   */
  maxSpellLevel?: number | 'slots';
  /**
   * For 'cantrip': pick one of the cantrips this class already knows instead of learning a new one
   * (Agonizing Blast). 'damage' = it deals damage, 'attack' = it also uses an attack roll,
   * 'ranged' = it deals damage and has a range of 10+ feet.
   */
  fromKnown?: 'damage' | 'attack' | 'ranged';
  featCategories?: FeatCategory[];
  options?: OptionDef[];
  /** For 'ability': how much each pick adds (default 1). */
  amount?: number;
  /** For 'ability': the score can't go above this (default 20). */
  max?: number;
  /** For 'ability': picking the same ability twice is allowed (Ability Score Improvement: +2 to one). */
  allowRepeat?: boolean;
  /**
   * Choices with the same group share their picks: a value picked in one can't be picked in another
   * (e.g. every Eldritch Invocations choice of a Warlock uses group 'invocations').
   */
  group?: string;
  /** For spells chosen through a choice: they are always prepared. */
  alwaysPrepared?: boolean;
  /** For spells chosen through a choice: how they are cast (Mystic Arcanum: once per Long Rest, no slots). */
  cast?: { free?: number | 'pb'; recharge?: Recharge; atWill?: boolean; noSlots?: boolean };
  /**
   * The pick can be changed during play, not only when building (Circle of the Land's land after a
   * Long Rest, Hunter's Prey after a rest). Shown on the sheet's Features tab. Weapon Mastery
   * choices always are.
   */
  onSheet?: boolean;
  /** For 'feat': ignore the feats' level prerequisite (2014 Variant Human and Custom Lineage take a general feat at level 1). */
  ignoreLevel?: boolean;
  /** Label shown above the choice, e.g. "Choose 2 skills". Omit to generate one. */
  label?: string;
  tr?: { label?: string };
}

/** One of the options of an 'option' choice. Picking it applies its grants, features and choices. */
export interface OptionDef {
  id: string;
  name: string;
  text: string;
  roll?: FeatureRoll;
  /** A picked option is a usable ability on the sheet (a Metamagic option, an invocation). */
  activation?: Activation;
  uses?: FeatureUses;
  /** Using it spends another feature's uses (Metamagic: Sorcery Points), like FeatureDef.cost. */
  cost?: FeatureCostDef;
  grants?: Grants;
  choices?: ChoiceDef[];
  /** Features this option unlocks, by level (e.g. an Elf lineage's spells at levels 3 and 5). */
  features?: FeatureDef[];
  /** Can be picked again in another choice of the same group (repeatable Eldritch Invocations). */
  repeatable?: boolean;
  /** Needed to pick this option. */
  prerequisite?: OptionPrerequisite;
  /**
   * Set when the option comes from another book than its class (Tasha's invocations on the 2014
   * Warlock): it is hidden when the character switches that source off.
   */
  source?: SourceId;
  tr?: Translation;
}

export interface OptionPrerequisite {
  /** Level in the class the choice belongs to (character level outside a class). */
  level?: number;
  /** Any one of these options must be picked in the same group, e.g. ['pact-of-the-blade']. */
  options?: string[];
  /** The class must know a cantrip of this sort (see ChoiceDef.fromKnown). */
  cantrip?: 'damage' | 'attack' | 'ranged';
  /** The class must know one of these spells, e.g. ['eldritch-blast', 'eldritch-blast-2014']. */
  spells?: string[];
}

/** Things a feature, option, feat, species or background gives automatically. */
export interface Grants {
  skills?: Skill[];
  expertise?: Skill[];
  saves?: Ability[];
  armor?: ArmorTraining[];
  weapons?: WeaponTraining[];
  /** Specific weapons, e.g. "Longsword". */
  otherWeapons?: string[];
  tools?: string[];
  languages?: string[];
  /**
   * Spells you always have prepared; `ability` overrides the casting ability for them. How they are cast
   * defaults by where they come from: class and subclass spells use the class's slots; species, feat and
   * background spells get one free cast per Long Rest and can also use slots; cantrips are at will.
   * `free` (a count or 'pb') and `recharge` change the free casts, `atWill` makes it cost nothing,
   * `noSlots` forbids slots (Mystic Arcanum). `free: 'feature'` makes each free cast spend one of the
   * granting feature's own uses (Favored Enemy), and `skipConcentration` lets such a cast go without
   * Concentration (Favored Enemy, Remastered). `slotOnce`: the `free` count limits the casts, but each
   * still needs a spell slot (2014 Bewitching Whispers: once per Long Rest with a Warlock slot).
   */
  spells?: { id: string; ability?: Ability; free?: number | 'pb' | 'feature'; recharge?: Recharge; atWill?: boolean; noSlots?: boolean; skipConcentration?: boolean; slotOnce?: boolean }[];
  /** Changes to healing or damage numbers of spells (label defaults to the feature's name). */
  spellBonus?: Omit<SpellBonus, 'label'> & { label?: string };
  /** Added to base Speed (feet). */
  speed?: number;
  /**
   * Unarmed Strikes: a damage die ('1d6', or 'col:<column>' of the class table) and whether DEX may be
   * used while unarmored and without a Shield (Martial Arts). `monkWeapons`: the same for Simple melee
   * and Light Martial melee weapons. The biggest die counts.
   */
  /** `unarmored`: the die only counts without armor or a Shield (College of Dance). `emptyHands`: a bigger die while you hold no weapon or Shield (Unarmed Fighting: 1d8). */
  unarmed?: { die?: string; dex?: boolean; monkWeapons?: boolean; unarmored?: boolean; emptyHands?: string };
  /** Medium armor lets up to this much DEX count (Medium Armor Master: 3). */
  mediumArmorDex?: number;
  /** The class it comes from casts its spells with this ability instead (Ocean Abyss: Wisdom Paladin). */
  spellAbility?: Ability;
  /** Darkvision range in feet (the highest one counts). */
  darkvision?: number;
  resistances?: DamageType[];
  immunities?: DamageType[];
  conditionImmunities?: Condition[];
  /** When every save in `saves` is already yours, the first of these you lack instead (Iron Mind: INT, then CHA). */
  savesOr?: Ability[];
  /** Extra max HP per character level (e.g. +1 per level). */
  hpPerLevel?: number;
  /** Without armor, AC can be `base` (default 10) + DEX (unless `noDex`) + these ability modifiers (+ Proficiency Bonus); `noShield`: only without a shield. Tortle shell: base 17, noDex. */
  unarmoredAc?: { abilities: Ability[]; pb?: boolean; noShield?: boolean; base?: number; noDex?: boolean };
  /** Flat AC bonus (Warforged Integrated Protection). */
  ac?: number;
  /** Flat increase to max HP (Boon of Fortitude: 40). */
  hp?: number;
  vulnerabilities?: DamageType[];
  /** You can't gain Exhaustion levels. */
  exhaustionImmunity?: boolean;
  /** Grants that start at a character level (feat spells "from character level 3"). */
  atLevel?: { level: number; grants: Grants }[];
  /** Flat increases, e.g. a capstone giving +4 STR; `max` raises the score cap for these. */
  abilityBonus?: { ability: Ability; amount: number; max?: number }[];
  /** Free text for anything else that should show on the sheet's Senses line, e.g. "Swim Speed 30 ft". */
  senses?: string[];
  /**
   * Extra spell lists the class this comes from may prepare spells from; they count as that
   * class's spells (Bard Magical Secrets: ['cleric', 'druid', 'wizard']).
   */
  spellLists?: string[];
  /** Single spells added to the list of the class this comes from (Find Familiar for a Ranger). */
  listSpells?: string[];
  /** Bonuses to Initiative, AC, Speed, saves, checks, attacks, damage and spellcasting. */
  mods?: Modifier[];
}

/**
 * How many uses a feature has: a number, your Proficiency Bonus ('pb'), an ability modifier ('mod:wis'),
 * a value from one of the class's table columns ('col:rages'), or a list of 20 values by class level
 * (a subclass pool that grows, e.g. Psionic Energy Dice). Always at least 1.
 */
/**
 * A count, PB, an ability modifier (plus a number: 'mod:cha+1'), a class table column, a list by
 * class level, or a sum ('f:2*level+int'): terms are numbers, 'level' (class level), 'pb', an
 * ability's modifier or 'lvN' (1 from class level N), each optionally times a number.
 */
export type UsesCount = number | 'pb' | `mod:${Ability}` | `mod:${Ability}+${number}` | `col:${string}` | `f:${string}` | number[];

/**
 * What using a feature spends: another feature's uses (its id in the same class or subclass) and how
 * many. `optional`: it can also be used for free (with a lesser effect). `orSlot`: a spell slot of
 * at least that level can pay instead.
 */
export interface FeatureCostDef {
  feature: string;
  amount?: number;
  optional?: boolean;
  orSlot?: number;
}

export interface FeatureUses {
  count: UsesCount;
  recharge: Recharge;
  pool?: Pool;
  shortRest?: number;
  /** The class level from which `shortRest` applies (Flash of Genius: 1 back on a Short Rest from level 14). */
  shortRestFrom?: number;
  shortFrom?: number;
}

export interface FeatureDef {
  /** Unique within its owner, e.g. 'rage'. */
  id: string;
  name: string;
  /** Class or subclass level it is gained at (species and background features: 1). */
  level: number;
  /** What it does, in our own words (never copied from non-SRD books). */
  text: string;
  activation?: Activation;
  /**
   * `pool`: points spent a few at a time ('heal' for Lay on Hands); see Feature.uses.
   * `shortRest`: uses regained on a Short Rest when the rest are regained on a Long Rest (2024 Channel
   * Divinity: 1). `shortFrom`: the class level from which every use comes back on a Short Rest
   * (Font of Inspiration: 5).
   */
  uses?: FeatureUses;
  /**
   * Using it spends another feature's uses: that feature's id (same class or subclass) and how many.
   * Usually read from the text ("expend a Wild Shape use"); set it when the text doesn't say it plainly.
   */
  cost?: FeatureCostDef;
  grants?: Grants;
  choices?: ChoiceDef[];
  /** Dice the feature rolls (Sneak Attack, Second Wind); see FeatureRoll. */
  roll?: FeatureRoll;
  /** Hidden from the sheet's feature list (e.g. the "Ability Score Improvement" slot itself). */
  hidden?: boolean;
  /**
   * For a subclass feature: ids of class features it takes the place of once gained (Oath of the
   * Ebon Blade's Death Coil replaces Lay On Hands). The class feature is then left out.
   */
  replaces?: string[];
  tr?: Translation;
}

/**
 * Dice a feature rolls, shown with a Roll button. `dice` may hold {col:<column>} (class table),
 * {level} (class level), {half} (half the class level, rounded down), {pb} and {mod:<ability>}
 * ({mod:str|dex}: the better of the two): '{col:sneak-attack}', '1d10+{level}', '{pb}d4'.
 * 'heal' and 'temp' offer to apply the result to your Hit Points.
 */
export interface FeatureRoll {
  dice: string;
  kind: 'damage' | 'heal' | 'temp' | 'other';
  /** Healing for a creature you touch: you or someone else (Hand of Healing). */
  touch?: boolean;
  /** Damage type or a short label ('Psychic'). */
  label?: string;
  /** Damage added to a weapon hit (Sneak Attack, Psionic Strike); see OnHit. */
  onHit?: OnHit;
  /** A second roll made with the same use (Land's Aid: the damage and the healing). */
  also?: { dice: string; kind: 'damage' | 'heal' | 'temp' | 'other'; label?: string };
  /** A heal that can deal damage instead (Divine Spark): the damage label; adds a damage button. */
  orDamage?: string;
  /** Other dice while an effect is on, by its effect key (Halo of Spores rolls twice with 'symbiotic-entity'). */
  boost?: { whileEffect: string; dice: string };
}

export interface StartingItem {
  name: string;
  quantity?: number;
  /** Pounds, for one. */
  weight?: number;
  kind?: 'gear' | 'consumable' | 'treasure';
}

export interface StartingEquipment {
  /** Option A: these items plus `gold`. */
  items: StartingItem[];
  gold: number;
  /** Option B: only gold. */
  goldInstead: number;
}

export type CasterKind = 'full' | 'half' | 'third' | 'pact';

export interface Spellcasting {
  kind: CasterKind;
  ability: Ability;
  /** Spell list id, usually the class id. */
  list: string;
  /** Cantrips known at each class level (20 entries). Omit for classes without cantrips. */
  cantrips?: number[];
  /** Spells prepared at each class level (20 entries). */
  prepared: number[];
  /** Wizard-style spellbook: number of spells in the book at each class level. */
  spellbook?: number[];
  /** Level the class gets spellcasting (1 for most; 3 for subclasses like Eldritch Knight). */
  fromLevel?: number;
}

export interface ClassDef extends Tagged {
  id: string;
  name: string;
  source: SourceId;
  /** One line shown in the class list. */
  summary: string;
  hitDie: HitDie;
  primary: Ability[];
  saves: Ability[];
  skills: { count: number; from: Skill[] };
  armor: ArmorTraining[];
  weapons: WeaponTraining[];
  otherWeapons?: string[];
  tools?: string[];
  /** e.g. Bard: 3 musical instruments. */
  toolChoices?: ChoiceDef[];
  multiclass: {
    /** Ability scores of 13+ needed to multiclass into or out of this class. */
    requires: Ability[];
    /** true: any one of `requires` is enough (Fighter: STR or DEX). false: all of them. */
    requireAny?: boolean;
    armor: ArmorTraining[];
    weapons: WeaponTraining[];
    /** Number of skills from the class list a multiclass character gains. */
    skills?: number;
    tools?: ChoiceDef[];
  };
  spellcasting?: Spellcasting;
  /** Level the subclass is chosen at. */
  subclassLevel: number;
  /**
   * Another version of a class (Fighter (2014) → 'fighter'): it uses that class's subclasses, and the
   * two can't be multiclassed together.
   */
  subclassesFrom?: string;
  /** Per-level table values, 20 entries each (e.g. rages, sneak attack dice). */
  columns?: { id: string; name: string; values: (number | string)[]; tr?: { name?: string } }[];
  /**
   * Every class feature up to level 20, including the ASI / Epic Boon levels as features with a
   * `feat` choice, Fighting Style as a `feat` choice, Weapon Mastery, Expertise, etc.
   */
  features: FeatureDef[];
  equipment: StartingEquipment;
  tr?: Translation & { summary?: string };
}

export interface SubclassDef extends Tagged {
  id: string;
  classId: string;
  name: string;
  source: SourceId;
  summary: string;
  /** Subclass features with the class level they are gained at. */
  features: FeatureDef[];
  /** Third-caster subclasses (Eldritch Knight, Arcane Trickster). */
  spellcasting?: Spellcasting;
  tr?: Translation & { summary?: string };
}

export type Size = 'tiny' | 'small' | 'medium' | 'large';

export interface SpeciesDef extends Tagged {
  id: string;
  name: string;
  source: SourceId;
  summary: string;
  creatureType: string;
  /** More than one = the player picks (e.g. Human: Small or Medium). */
  sizes: Size[];
  speed: number;
  /** Traits; `level` > 1 for traits that unlock later (e.g. spells at character levels 3 and 5). */
  features: FeatureDef[];
  tr?: Translation & { summary?: string };
}

export interface BackgroundDef extends Tagged {
  id: string;
  name: string;
  source: SourceId;
  summary: string;
  /** The three abilities the background can increase: +2/+1 to two different, or +1 to all three. */
  abilities: [Ability, Ability, Ability];
  /** Origin feat id. */
  feat: string;
  /**
   * The player picks the origin feat from these instead (feat ids, or 'category:darkGift' for every feat of
   * a category), e.g. Haunted One: Survivor or any Dark Gift. `feat` is the suggested pick.
   */
  featOptions?: string[];
  skills: [Skill, Skill];
  /** A fixed tool, or a choice (e.g. one kind of Gaming Set). */
  tool: string | ChoiceDef;
  equipment: StartingEquipment;
  /** Background features (2014 backgrounds: Shelter of the Faithful and the like). */
  features?: FeatureDef[];
  tr?: Translation & { summary?: string };
}

/**
 * Feat categories. Beyond the four core ones: Eberron Dragonmarks, Planar Pacts, Ravenloft Dark Gifts,
 * psionic Wild Talents, the villainous paths (Death Knight, Lich) and Ceremorphosis.
 */
export const FEAT_CATEGORIES = ['origin', 'general', 'fightingStyle', 'epicBoon', 'dragonmark', 'planarPact', 'darkGift', 'wildTalent', 'villainy', 'ceremorphosis'] as const;
export type FeatCategory = (typeof FEAT_CATEGORIES)[number];

export interface FeatPrerequisite {
  /** Minimum character level. */
  level?: number;
  /** Any one of these scores at or above the value (e.g. { str: 13, dex: 13 } = STR or DEX 13+). */
  anyAbility?: Partial<Record<Ability, number>>;
  /** Every one of these scores at or above the value (DEX 13 and WIS 13). */
  allAbilities?: Partial<Record<Ability, number>>;
  /** Needs the Spellcasting or Pact Magic feature. */
  spellcasting?: boolean;
  /** Needs a feature with this id (e.g. 'fighting-style'). */
  feature?: string;
  /** Needs this armor training. */
  armor?: ArmorTraining;
  /** Needs this feat already (Greater Mark of Healing needs Mark of Healing). Any one of the list. */
  feats?: string[];
  /** Only for these species (ids). */
  species?: string[];
  /** Needs a level in one of these classes (ids). */
  classes?: string[];
  /** Free text for anything the builder can't check (shown with the feat). */
  other?: string;
}

export interface FeatDef extends Tagged {
  id: string;
  name: string;
  source: SourceId;
  category: FeatCategory;
  prerequisite?: FeatPrerequisite;
  repeatable?: boolean;
  text: string;
  activation?: Activation;
  uses?: FeatureUses;
  /** Dice it rolls (Boon of Recovery's d10s, Charger's extra damage on a hit). */
  roll?: FeatureRoll;
  /** Using it spends another feature's uses, like FeatureDef.cost. */
  cost?: FeatureCostDef;
  grants?: Grants;
  /** Includes the feat's ability increase as an 'ability' choice. */
  choices?: ChoiceDef[];
  tr?: Translation;
}

export type SpellSchool = 'abjuration' | 'conjuration' | 'divination' | 'enchantment' | 'evocation' | 'illusion' | 'necromancy' | 'transmutation';

export interface SpellDef extends Tagged {
  id: string;
  name: string;
  source: SourceId;
  /** 0 = cantrip. */
  level: number;
  school: SpellSchool;
  /** Class spell lists it is on (class ids). */
  classes: string[];
  /** e.g. "Action", "Bonus Action", "Reaction", "1 minute", "10 minutes", "1 hour". */
  castingTime: string;
  /** e.g. "Self", "Touch", "60 feet", "Self (15-foot cone)". */
  range: string;
  components: { v: boolean; s: boolean; m?: string };
  /** e.g. "Instantaneous", "1 minute", "Up to 1 hour". */
  duration: string;
  concentration: boolean;
  ritual: boolean;
  /** Short attack/save hint for the sheet, e.g. "DEX save", "Ranged attack". */
  attackOrSave?: string;
  /** Short effect for the sheet, e.g. "2d8 Radiant", "Heal 2d8+mod". */
  effect?: string;
  /** What it does, in our own words, 1–3 sentences. */
  text: string;
  /** Higher-level / cantrip scaling, one sentence. */
  upcast?: string;
  /**
   * Circle Magic (Heroes of Faerûn): the spell can be cast with helpers who each spend a slot of at
   * least `helperSlot`, for the stronger effect its text describes. `concentration: false` when the
   * Circle version needs no Concentration.
   */
  circle?: { minHelpers: number; maxHelpers?: number; helperSlot: number; concentration?: false };
  tr?: Translation;
}

/**
 * An optional class feature (like D&D Beyond's "Optional Class Features"): a character who turns
 * optional features on gains it at its level, in place of the features it `replaces`.
 */
export interface OptionalFeatureDef extends FeatureDef {
  /** Unique across all packs, e.g. 'sax-keen-rover'. */
  source: SourceId;
  classId: string;
  /** Set for a subclass's optional feature: it only applies with that subclass. */
  subclassId?: string;
  /** Ids of the class's (or subclass's) features this one replaces. */
  replaces?: string[];
  /** Id of the optional feature this one belongs to: it shares that feature's switch (later-level subclass spells). */
  partOf?: string;
  /** Off until the player turns it on (a table rule like the Ocean Abyss Wisdom Paladin), instead of on until declined. */
  optIn?: boolean;
}

// ---- Items ----

export const ITEM_CATEGORIES = [
  'weapon', 'armor', 'shield', 'ammunition', 'gear', 'tool', 'focus', 'pack', 'clothing', 'container', 'light', 'food',
  'mount', 'vehicle', 'tack', 'poison', 'trinket', 'potion', 'scroll', 'ring', 'rod', 'staff', 'wand', 'wondrous', 'component',
] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const RARITIES = ['common', 'uncommon', 'rare', 'veryRare', 'legendary', 'artifact', 'varies'] as const;
export type Rarity = (typeof RARITIES)[number];

/** Where a worn item goes. You can wear two rings and one of everything else. */
export const ITEM_SLOTS = ['head', 'eyes', 'neck', 'cloak', 'body', 'bracers', 'gloves', 'ring', 'belt', 'boots'] as const;
export type ItemSlot = (typeof ITEM_SLOTS)[number];

export type WeaponMastery = 'cleave' | 'graze' | 'nick' | 'push' | 'sap' | 'slow' | 'topple' | 'vex';

export interface WeaponStats {
  category: WeaponTraining;
  ranged: boolean;
  /** e.g. "1d8 Slashing". */
  damage: string;
  /** Finesse, Light, Heavy, Two-Handed, Versatile (1d10), Thrown (20/60), Reach, Ammunition (80/320), Loading. */
  properties: string[];
  mastery: WeaponMastery;
}

export interface ArmorStats {
  category: 'light' | 'medium' | 'heavy' | 'shield';
  /** Base AC (for a Shield: the bonus). */
  ac: number;
  /** Highest DEX modifier that counts: undefined = all of it, 2 = medium, 0 = heavy. */
  dexCap?: number;
  /** Strength score needed to wear it without losing 10 ft of Speed. */
  strength?: number;
  stealthDisadvantage?: boolean;
}

/**
 * What a magic item does to the sheet while it is active (equipped, and attuned when it needs
 * attunement). Anything that can't be counted goes in the text only.
 */
/** One shot a weapon or quiver offers: extra damage on a hit, or an effect instead of damage. */
export interface ItemShot {
  id: string;
  name: string;
  replacesDamage?: boolean;
  damage?: { dice?: string; type: string };
  effect?: {
    text: string;
    condition?: string;
    save?: { ability: 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA'; dc: string; dcMax?: number };
    ongoing?: { dice: string; type: string; at: string };
  };
}

export interface ItemEffects {
  /** The "+N" of a weapon (attack and damage), armor or shield (AC) or ammunition. */
  bonus?: number;
  /** Flat bonus to AC (Ring of Protection). */
  ac?: number;
  /** The AC bonus only counts when you wear no armor, carry no shield, or both. */
  acWhen?: 'noArmor' | 'noShield' | 'noArmorNoShield';
  /** Bonus to every saving throw. */
  saves?: number;
  /** Bonus to spell attack rolls and to your spell save DC. */
  spellAttack?: number;
  spellDc?: number;
  /** Dice added to the Hit Points a healing spell restores while the item is held (Moon Sickle: '1d4'). */
  healDice?: string;
  initiative?: number;
  /** The score becomes this unless it is already higher (Gauntlets of Ogre Power: STR 19). */
  setScore?: Partial<Record<Ability, number>>;
  /** Added to the score, up to `scoreMax` (default 20). */
  scoreBonus?: Partial<Record<Ability, number>>;
  scoreMax?: number;
  /** Added to walking Speed. */
  speed?: number;
  /** Other speeds: a number of feet, or 'walk' for "equal to your Speed". */
  fly?: number | 'walk';
  swim?: number | 'walk';
  climb?: number | 'walk';
  darkvision?: number;
  resistances?: DamageType[];
  immunities?: DamageType[];
  vulnerabilities?: DamageType[];
  conditionImmunities?: Condition[];
  /** Without armor your base AC is this + DEX (Robe of the Archmagi: 15). */
  baseAc?: number;
  /** Added to your spellcasting ability score, up to `max` (default 20). */
  castingScore?: { bonus: number; max?: number };
  /** Resistance to one damage type the owner picks (from these, or any when empty). */
  chooseResistance?: DamageType[];
  exhaustionImmunity?: boolean;
  /** Armor made of mithral and the like: no Strength requirement, no Stealth Disadvantage. */
  noStrength?: boolean;
  noStealthPenalty?: boolean;
  /** Short notes for the sheet, e.g. "Advantage on Stealth checks". */
  notes?: string[];
  /** The weapon's damage becomes this type (Energy Bow: Force). */
  damageType?: DamageType;
  /** The weapon makes its own ammunition, so firing it spends none (Energy Bow). */
  noAmmo?: boolean;
  /**
   * Shots to pick from when the weapon fires its own ammunition (the Energy Bow's golden arrow or its
   * Arrow of Restraint). The pick stays on the weapon; `replacesDamage`: the shot deals no damage.
   */
  shots?: ItemShot[];
  /** Ammunition that is used up when fired, hit or miss: none of it is recovered after the fight. */
  usedUp?: boolean;
  /**
   * The item makes ammunition when it recharges (a quiver that grows magic arrows each dawn). `ammoId`
   * is the catalogue ammunition it makes (its magic comes from that entry), `count` a number or dice,
   * `vanish`: unused pieces disappear when new ones appear.
   */
  makesAmmo?: { ammoId?: string; name: string; count: number | string; recharge?: 'dawn' | 'shortRest' | 'longRest'; vanish?: boolean };
  /** Other bonuses while the item works (Bracers of Archery: +2 damage with longbows and shortbows). */
  mods?: Modifier[];
  /** Effects that work only while the owner switches them on (Flame Tongue's flames, a bonus while Bloodied). */
  toggle?: { label: string; effects: ItemEffects };
  /** `spellAttack` and `spellDc` count only for these classes' spells (Rod of the Pact Keeper: warlock). */
  spellClasses?: string[];
  /** Added to the character's spell damage: a flat bonus or dice, for some damage types, only with a slot. */
  spellDamage?: { flat?: number; dice?: string; types?: DamageType[]; slotOnly?: boolean; chooseType?: DamageType[] };
  /** Spell damage or healing dice that roll lower count as this (Ashen Bands: a 1 counts as 2). */
  spellMinDie?: { damage?: number; heal?: number };
  /** Weapon damage dice that roll lower count as this (Ashen Band of Might: melee 1s count as 2). */
  weaponMinDie?: { melee?: number; ranged?: number };
  /** Healing spells work as if cast with a slot this many levels higher (Staff of Light and Shadow). */
  healUpcast?: number;
  /** Added to the Proficiency Bonus (Ioun Stone of Mastery). */
  pb?: number;
  /** Hit Point maximum rises by this per character level (Berserker Axe). */
  hpPerLevel?: number;
  /** Walking Speed is at least this, whatever would slow it (Boots of Striding and Springing: 30). */
  minSpeed?: number;
  /** A Death Saving Throw roll lower than this counts as this (Periapt of Wound Closure: 10). */
  deathSaveMin?: number;
  /** Hit Point Dice spent to heal restore twice as much (Periapt of Wound Closure). */
  hitDiceDouble?: boolean;
  /** Added to the save DC of these classes' features (Dragonhide Belt: the Monk's Focus DC). */
  featureDc?: { bonus: number; classes: string[] };
  /** The weapon adds this ability's modifier (at least +1) to its own damage (Bloodshed Blade: CON). */
  damageAbility?: Ability;
  /** Unarmed Strikes roll this die, of this type if given (Demon Armor: 1d8 Slashing). */
  unarmed?: { die: string; type?: DamageType };
  /** A score bonus while one of these items (ids, or their start) is worn too (Hammer of Thunderbolts). */
  paired?: { items: string[]; all?: boolean; ability: Ability; bonus: number; max: number };
  /** More effects when the owner is one of these species (Axe of the Dwarvish Lords for a dwarf). */
  speciesEffects?: { species: string[]; effects: ItemEffects };
  /** Darkvision this much farther when you already have it; else `darkvision`, or this far (Goggles of Night: 60). */
  darkvisionPlus?: number;
}

/** Who can attune: `true` = anyone; otherwise every listed limit must match. */
export type AttunementRule =
  | true
  | {
      classes?: string[];
      species?: string[];
      spellcaster?: boolean;
      /** The book's wording, for limits the app can't check (alignment, "a druid or ranger"). */
      text?: string;
    };

/** An item in the catalogue: mundane gear and magic items alike. */
export interface ItemDef extends Tagged {
  id: string;
  name: string;
  source: SourceId;
  category: ItemCategory;
  /** Cost in gp (0.1 = 1 sp). Magic items: the usual price, if any. */
  cost?: number;
  /** Weight in pounds. */
  weight?: number;
  weapon?: WeaponStats;
  armor?: ArmorStats;
  /** Magic items only. */
  rarity?: Rarity;
  attunement?: AttunementRule;
  /**
   * A magic weapon, armor or ammunition made from a mundane one: the ids it can be, or filters
   * ('weapon', 'weapon:martial', 'weapon:melee', 'weapon:ranged', 'weapon:Slashing', 'weapon:Finesse',
   * 'armor', 'armor:light', 'armor:medium', 'armor:heavy', 'ammunition'). Empty filters = any weapon.
   */
  baseItem?: { kind: 'weapon' | 'armor' | 'ammunition'; options?: string[] };
  slot?: ItemSlot;
  /**
   * Charges. `recharge` says when they come back (missing = dawn); 'never': spent charges are gone
   * (Ring of Three Wishes). `regain`: 'all' (the default) or dice ('1d6 + 1').
   */
  charges?: { max: number; recharge?: 'dawn' | 'dusk' | 'shortRest' | 'longRest' | 'never'; regain?: string };
  /**
   * Spells the item casts. `cost` in charges (on an item with charges, missing = 1; 0 = free, as often
   * as wanted), `level` the slot level it casts at. `maxCost`: more charges may be spent, each raising
   * the spell's level by 1 (Wand of Fireballs: up to 3). `atWill`: no charges and no daily limit (the
   * Crown's Hunter's Mark). `perDay`: once, back at dawn, even on an item with charges.
   */
  spells?: { id: string; cost?: number; level?: number; maxCost?: number; atWill?: boolean; perDay?: boolean }[];
  effects?: ItemEffects;
  /** Can be used up (potions, scrolls, ammunition, rations). */
  consumable?: boolean;
  text: string;
  tr?: Translation;
}

export const CREATURE_SIZES = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'] as const;
export type CreatureSize = (typeof CREATURE_SIZES)[number];

/** One entry of a stat block: a trait, action, bonus action or reaction. */
export interface StatBlockEntry {
  name: string;
  /** What it does, in our own words. */
  text: string;
  /** For attacks: the to-hit bonus, e.g. 4. */
  toHit?: number;
  /** For attacks: e.g. '1d6 + 2 Piercing'. */
  damage?: string;
}

/**
 * A creature's stat block, for Wild Shape, Polymorph, familiars and companions. Numbers are game
 * mechanics; every text is in our own words.
 */
export interface BeastDef extends Tagged {
  id: string;
  name: string;
  source: SourceId;
  size: CreatureSize;
  /** 'Beast' for almost all; Polymorph and Find Familiar sometimes need others. */
  type: string;
  /** Challenge Rating as a number: 0, 0.125, 0.25, 0.5, 1, 2… */
  cr: number;
  ac: number;
  hp: number;
  /** e.g. '2d8 + 2'. */
  hitDice?: string;
  /** Feet. */
  speed: { walk: number; climb?: number; swim?: number; fly?: number; burrow?: number; hover?: boolean };
  abilities: { str: number; dex: number; con: number; int: number; wis: number; cha: number };
  /** e.g. 'DEX +5'. */
  saves?: string;
  /** e.g. 'Perception +3, Stealth +4'. */
  skills?: string;
  /** e.g. 'Darkvision 60 ft., Passive Perception 13'. */
  senses: string;
  languages?: string;
  /** Where it lives, for filtering: 'forest', 'underwater', 'arctic'… */
  habitats?: string[];
  traits?: StatBlockEntry[];
  actions: StatBlockEntry[];
  bonusActions?: StatBlockEntry[];
  reactions?: StatBlockEntry[];
  tr?: Translation;
}

/** A lore entry for the compendium: a place, person, faction, god or bit of history, in the pack author's words. */
export interface LoreDef {
  id: string;
  name: string;
  source: SourceId;
  /** e.g. "Place", "Faction", "History" (free text, used to group entries). */
  category?: string;
  text: string;
  /** Where the full writing lives (e.g. a Google Doc); the compendium offers to open it. */
  url?: string;
  /** The whole writing, to read in the app (paragraphs separated by blank lines). */
  fullText?: string;
  tr?: Translation & { category?: string; url?: string; fullText?: string };
}

/** A bundle of content: the built-in SRD, Ocean Abyss, or a user's content pack. */
export interface ContentPack {
  id: SourceId;
  name: string;
  version: number;
  /** Shown in the source filter and credits. */
  credit?: string;
  /** The world everything in the pack belongs to, unless an entry says otherwise. */
  setting?: Setting;
  classes: ClassDef[];
  subclasses: SubclassDef[];
  species: SpeciesDef[];
  backgrounds: BackgroundDef[];
  feats: FeatDef[];
  spells: SpellDef[];
  /** Optional class features (omitted in older packs). */
  optionalFeatures?: OptionalFeatureDef[];
  /** Equipment and magic items (older saved packs may lack it; usablePack fills it in). */
  items: ItemDef[];
  /** Creatures with stat blocks: Wild Shape and Polymorph forms, familiars (optional). */
  beasts?: BeastDef[];
  /** World lore for the compendium (optional). */
  lore?: LoreDef[];
}
