import type { EffectLasts, EffectNote } from './effects';
/**
 * Core data model shared by the rules engine, database and UI.
 * Pure TypeScript: no React Native imports here, so the engine can be unit tested in Node.
 */
import type { Build } from './builder/build';

export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export type Ability = (typeof ABILITIES)[number];
export type AbilityScores = Record<Ability, number>;

export const SKILLS = {
  acrobatics: 'dex',
  animalHandling: 'wis',
  arcana: 'int',
  athletics: 'str',
  deception: 'cha',
  history: 'int',
  insight: 'wis',
  intimidation: 'cha',
  investigation: 'int',
  medicine: 'wis',
  nature: 'int',
  perception: 'wis',
  performance: 'cha',
  persuasion: 'cha',
  religion: 'int',
  sleightOfHand: 'dex',
  stealth: 'dex',
  survival: 'wis',
} as const satisfies Record<string, Ability>;
export type Skill = keyof typeof SKILLS;
export const SKILL_LIST = Object.keys(SKILLS) as Skill[];

/** 0 = not proficient, 1 = proficient, 2 = Expertise. */
export type ProficiencyLevel = 0 | 1 | 2;

/** The 2024 conditions (Exhaustion is tracked separately as a level). */
export const CONDITIONS = [
  'blinded',
  'charmed',
  'deafened',
  'frightened',
  'grappled',
  'incapacitated',
  'invisible',
  'paralyzed',
  'petrified',
  'poisoned',
  'prone',
  'restrained',
  'stunned',
  'unconscious',
  // Not one of the book's conditions: inside a Silence spell (or gagged). No Verbal spells, Immunity to Thunder.
  'silenced',
] as const;
export type Condition = (typeof CONDITIONS)[number];

/** SRD damage types. */
export const DAMAGE_TYPES = [
  'acid',
  'bludgeoning',
  'cold',
  'fire',
  'force',
  'lightning',
  'necrotic',
  'piercing',
  'poison',
  'psychic',
  'radiant',
  'slashing',
  'thunder',
] as const;
export type DamageType = (typeof DAMAGE_TYPES)[number];

/** Damage the character takes less of, none of, or more of; and conditions it can't have. */
export interface Defenses {
  resistances: DamageType[];
  immunities: DamageType[];
  vulnerabilities: DamageType[];
  conditionImmunities: Condition[];
  /** Can't gain Exhaustion levels. */
  exhaustionImmune?: boolean;
}

export type HitDie = 6 | 8 | 10 | 12;

/** How a class gets spell slots. 'pact' = Warlock Pact Magic. */
export type CasterType = 'none' | 'full' | 'half' | 'third' | 'pact';

export type Recharge = 'short' | 'long';

/** Where a feature or spell comes from (the "From" boxes on the printed sheet). */
export const ORIGINS = ['class', 'subclass', 'species', 'feat', 'background', 'item', 'other'] as const;
export type Origin = (typeof ORIGINS)[number];

/** How a feature is used (the "Use it as" boxes, and the Actions tab filters). */
export const ACTIVATIONS = ['action', 'bonus', 'reaction', 'always'] as const;
export type Activation = (typeof ACTIVATIONS)[number];

export interface Feature {
  id: string;
  name: string;
  /** Free text, e.g. "Ranger 1" or "Ocean Abyss". */
  source: string;
  description: string;
  /**
   * Uses or points. `pool`: a pool of points spent a few at a time (Lay on Hands); 'heal' pools can
   * heal the character straight from the sheet.
   */
  /** `shortRest`: uses regained on a Short Rest when the rest come back on a Long Rest. */
  /** `locked`: Long Rests still to finish before the uses come back (Greater Divine Intervention: 2d4). */
  uses?: { max: number; used: number; recharge: Recharge; pool?: Pool; shortRest?: number; locked?: number };
  /** Using it spends another feature's uses (Land's Aid spends a Wild Shape use). See resources.ts. */
  cost?: FeatureCost;
  /** Level it was gained at. */
  level?: number;
  origin?: Origin;
  activation?: Activation;
  /** Dice it rolls (Sneak Attack '3d6', Second Wind '1d10+5'); may hold {pb} and {mod:wis}. */
  roll?: {
    dice: string;
    kind: 'damage' | 'heal' | 'temp' | 'other';
    /** Healing for a creature you touch: you or someone else (Hand of Healing). */
    touch?: boolean;
    label?: string;
    onHit?: OnHit;
    /** A second roll made with the same use (Land's Aid: the damage and the healing). */
    also?: { dice: string; kind: 'damage' | 'heal' | 'temp' | 'other'; label?: string };
    /** A heal that can deal damage instead (Divine Spark): the damage label. */
    orDamage?: string;
    /** Other dice while an effect is on, by its effect key (Halo of Spores with Symbiotic Entity). */
    boost?: { whileEffect: string; dice: string };
  };
}

/**
 * 'points' = spend any number at once; 'heal' = a healing pool of Hit Points (Lay on Hands); 'dice' =
 * a pool of dice spent a few at a time and rolled (Healing Light's d6s); the die is the feature's roll.
 */
export type Pool = 'points' | 'heal' | 'dice';

/** What using a feature spends: uses of another feature (by id on the sheet). */
export interface FeatureCost {
  featureId: string;
  amount: number;
  /** It can also be used without paying (Patient Defense: a free Disengage; pay for Disengage + Dodge). */
  optional?: boolean;
  /** A spell slot of at least this level can pay instead (Wild Companion). */
  orSlot?: number;
  /** The player picks how much to spend, from `amount` up to this (0 = as many as are left). */
  upTo?: number;
}

/**
 * Damage a feature adds to a weapon hit (Sneak Attack, Psionic Strike, Colossus Slayer). The attack
 * row offers it when the attack qualifies; a feature with uses spends one each time it is added.
 */
export interface OnHit {
  /** Which attacks qualify: any weapon (default), melee only, ranged only, or Finesse or ranged (Sneak Attack); 'pact': the pact weapon only (Eldritch Smite, Lifedrinker). */
  weapon?: 'any' | 'melee' | 'ranged' | 'finesseOrRanged' | 'magic' | 'unarmed' | 'pact';
  /** Only once per turn (a reminder; the sheet does not track turns). */
  oncePerTurn?: boolean;
  /** Spend one of the feature's own uses each time (Psionic Strike). */
  spends?: boolean;
  /** Short name shown on the attack row when it differs from the feature's ('Psionic Strike'). */
  name?: string;
  /** Only while this effect is on, by its effect key (Elemental Epitome: 'elemental-attunement'); a list needs all of them (Frenzy: Rage and Reckless Attack). */
  whileEffect?: string | string[];
  /**
   * Paid with a spell slot picked on the hit (2014 Divine Smite): the roll's dice for the lowest slot,
   * plus `perLevel` for each slot level above `from` (default 1), up to `maxLevel`.
   */
  /** `pactOnly`: only a Pact Magic slot pays (Eldritch Smite). */
  slot?: { perLevel: string; from?: number; maxLevel?: number; pactOnly?: boolean };
  /**
   * Wild Shape form attacks: 'also' adds it to them as well as to weapons (Primal Strike), 'only' adds it
   * to them alone (Lunar Form). Left out, a Beast form's attacks get nothing.
   */
  beastForm?: 'also' | 'only';
}

/**
 * How a spell is cast. 'slot' = spell slots, 'pact' = Pact Magic slots, 'free' = a few free casts per
 * rest (species traits, feats, invocations: `slots` says whether a spell slot also works), 'atWill' = no cost.
 */
export interface SpellCasting {
  mode: 'slot' | 'pact' | 'free' | 'atWill';
  /** `once`: the uses never come back, and the spell leaves the sheet with the last one (Deck of Wonder's Lock). */
  free?: { max: number; used: number; recharge: Recharge; once?: boolean };
  slots?: boolean;
  /** Free casts spend this feature's uses instead of their own count (Favored Enemy → Hunter's Mark). */
  featureId?: string;
  /** A free cast may skip Concentration (Favored Enemy, Remastered); the caster is asked. */
  skipConcentration?: boolean;
  /** `free` counts casts that each still need a slot, none without one (2014 Bewitching Whispers). */
  slotOnce?: boolean;
}

/**
 * A feature that changes spell numbers: healing (Disciple of Life, Supreme Healing) or damage
 * (Agonizing Blast, Potent Spellcasting, Empowered Evocation). The sheet adds them up per spell.
 */
/** What a modifier changes. */
export type ModTarget = 'initiative' | 'ac' | 'speed' | 'save' | 'check' | 'attack' | 'damage' | 'spellAttack' | 'spellDc' | 'concentration' | 'deathSave' | 'passive';

/**
 * A bonus a feature, feat, item or active effect adds to one number (Archery: +2 to ranged weapon
 * attacks; Dread Ambusher: WIS to Initiative; Bless: 1d4 to attacks and saves). The sheet adds them up
 * and shows each one by name.
 */
export interface Modifier {
  target: ModTarget;
  /**
   * A number, an ability modifier, the Proficiency Bonus (or half, rounded down), or dice rolled with
   * the test ('1d4'), or taken away from it ('-1d4': Reduce's weapon damage, Bane).
   */
  value: number | `mod:${Ability}` | 'pb' | 'halfPb' | 'halfPbUp' | `${number}d${number}` | `-${number}d${number}`;
  /** Saves and checks: only this ability (all when left out). */
  ability?: Ability | Ability[];
  /** Checks: only this skill. */
  skill?: Skill;
  /** Attacks and damage: only weapon attacks of this kind. */
  weapon?: 'any' | 'melee' | 'ranged' | 'thrown';
  /** Attacks and damage: only these weapons (by base name, e.g. Longbow; 'Unarmed Strike'). */
  weapons?: string[];
  /** Attacks and damage: only weapons with this property (Great Weapon Master: 'Heavy'). */
  property?: string;
  /**
   * Only when: wearing no armor / no shield / neither (unarmored) / any armor / no heavy armor; a melee weapon held in one
   * hand with no other weapon (Dueling); a check you are not proficient in (Jack of All Trades); while
   * you aren't Incapacitated (Aura of Protection); while in a Wild Shape form (Improved Circle Forms).
   */
  when?: 'noArmor' | 'noShield' | 'unarmored' | 'armor' | 'noHeavyArmor' | 'oneHanded' | 'notProficient' | 'proficient' | 'concentrating' | 'notIncapacitated' | 'wildShape';
  /** Damage: it is of this type, not the weapon's, and is rolled beside it (Radiant Strikes: 1d8 Radiant). */
  damageType?: DamageType;
  /** At least this much (an ability modifier "minimum of +1"). */
  min?: number;
  /** The roll has Advantage (Keen Rover: Initiative); `value` 0 then adds nothing. */
  advantage?: boolean;
  /**
   * The roll has Disadvantage (Reduce: STR checks and saves; Sunlight Sensitivity: attacks). Any
   * Advantage and any Disadvantage cancel to a straight roll.
   */
  disadvantage?: boolean;
  /**
   * spellDc / spellAttack: only spells of this class (class id, any version: 'druid'). Tree of Life
   * raises Druid spells only, not a multiclass character's Wizard spells.
   */
  spellClass?: string;
  /** A d20 lower than this counts as this (Reliable Talent: 10). */
  minD20?: number;
  /** Name shown in the breakdown; defaults to the feature, item or effect it comes from. */
  label?: string;
  /**
   * Only against this (saves against being Charmed, attacks on the marked target). The app can't tell,
   * so it isn't added: the roll shows it as a reminder instead.
   */
  vs?: VsKey;
  /** A 1 on the d20 is rerolled once (Halfling Luck). */
  rerollOnes?: boolean;
}

/** What a conditional bonus works against (keys of `mods.vs` in the strings). */
export const VS_KEYS = ['charmed', 'frightened', 'poisoned', 'grappled', 'paralyzed', 'prone', 'spells', 'magic', 'marked', 'illusions', 'traps', 'disease', 'lightning', 'sleep', 'plants', 'favoredEnemy', 'favoredTerrain', 'dancing', 'sight'] as const;
export type VsKey = (typeof VS_KEYS)[number];

/** A modifier with the name of what it comes from, as stored on a character. */
export type SourcedModifier = Modifier & { label: string };

/**
 * Something switched on that changes numbers for a while: a spell like Mage Armor or Bless, or a
 * feature like Rage or Bladesong. Ended by hand, by a rest, or (with `concentration`) when
 * Concentration on its spell ends.
 */
export interface ActiveEffect {
  id: string;
  name: string;
  /** Where it comes from: the spell, feature or item name. */
  source?: string;
  /** The spell it comes from, if any (to end it with that spell's Concentration). */
  spellId?: string;
  concentration?: boolean;
  /** How long it lasts, as text ("8 hours", "1 minute"). */
  duration?: string;
  mods?: Modifier[];
  /** Without armor your base AC is this + DEX (Mage Armor: 13). */
  baseAc?: number;
  /** AC can't be lower than this (Barkskin: 17). */
  acMin?: number;
  resistances?: DamageType[];
  /** Immunity to these damage types while it lasts (Invulnerability: all of them). */
  immunities?: DamageType[];
  /** Resistance to one type picked from these, changeable while it lasts (Protection from Energy). */
  pickResistance?: DamageType[];
  /** The type picked from `pickResistance`. */
  picked?: DamageType;
  /** Weapon attacks may use this ability instead of STR or DEX (Pact of the Blade: CHA). */
  attackAbility?: Ability;
  /** Scores become these while it lasts, unless already higher (Potion of Giant Strength). */
  setScores?: Partial<Record<Ability, number>>;
  /** Added to ability scores while it lasts, past 20 too (Naga Gorging: STR +2, DEX −2). */
  scores?: Partial<Record<Ability, number>>;
  /** Short reminders shown with the effect (keys of `effects.notes`). */
  notes?: EffectNote[];
  /** When it ends by itself: 'short' (any rest, the default), 'long' (a Long Rest) or 'untilEnded'. */
  lasts?: EffectLasts;
  /** Ends by itself after your next attack roll (Moonlight Step's Advantage). */
  endsOnAttack?: boolean;
  /** Naga Gorging stage, 1 (Hulking) to 4 (Huge). */
  stage?: number;
  /** Size while it lasts ("Large"). */
  size?: string;
  /** Carrying capacity multiplier while it lasts. */
  carry?: number;
  /** Hit Point maximum (and current Hit Points) raised by this while it lasts (Aid). */
  maxHp?: number;
  /** Dice added to one damage roll of a spell while it lasts (Shadowform: 1d6 on a Psychic or Necrotic slot spell). */
  spellDamage?: { dice: string; types?: DamageType[]; slotOnly?: boolean };
  /** Dice added to one healing roll of a spell while it lasts (Enhanced Bond: 1d8). */
  spellHeal?: { dice: string; slotOnly?: boolean };
  /** Gained as Temporary Hit Points when it starts (Symbiotic Entity: four per Druid level). */
  tempHp?: number;
  /** Gained again as Temporary Hit Points at the start of each of your turns (Heroism: the spellcasting modifier). */
  turnTempHp?: number;
  /** A healing spell cast with a slot also heals chosen creatures nearby by this much (Unicorn Spirit). */
  healAllies?: number;
  /** The Temporary HP it gave vanish when it ends (Vitality of the Tree's, with the Rage). */
  tempHpEnds?: boolean;
  /** Choices made for this use (a Rage's 'wilds:bear'); see barbarian.ts. */
  options?: string[];
  /** Conditions it makes you immune to while it lasts (Mindless Rage: Charmed and Frightened). */
  conditionImmunities?: Condition[];
  /** Natural weapons it gives while it lasts, STR attacks you are proficient with (Form of the Beast's Bite). */
  /** `ability`: attack and damage use it instead of STR (Alter Self: the spellcasting ability). */
  attacks?: { name: string; dice: string; type: string; reach?: number; notes?: string; ability?: Ability }[];
}

export interface SpellBonus {
  /** Feature name shown in the breakdown. */
  label: string;
  heal?: {
    /** Flat extra healing. */
    flat?: number;
    /** Extra healing per level of the slot used (Disciple of Life: flat 2 + slot level). */
    perSlotLevel?: number;
    /** Healing dice count as their maximum (Supreme Healing). */
    maxDice?: boolean;
    /** Only when cast with a spell slot. */
    slotOnly?: boolean;
    /** The bonus is for you, not the target (Blessed Healer). */
    self?: boolean;
    /** Add this ability modifier (minimum +1) to the healing (Alchemical Savant). */
    ability?: Ability;
    /** Add your Proficiency Bonus (Witherbloom Adept). */
    pb?: boolean;
  };
  damage?: {
    /** Add this ability modifier to the damage. */
    ability?: Ability;
    flat?: number;
    /** Add your Proficiency Bonus (Witherbloom Adept). */
    pb?: boolean;
    cantripsOnly?: boolean;
    /** Only these spells (ids). */
    spells?: string[];
    /** Content only: fill `spells` from this choice of the same feature (Agonizing Blast's cantrip). */
    spellsFromChoice?: string;
    /** Only spells of these classes (ids without the -2014 suffix). */
    classes?: string[];
    /** Only spells of these schools. */
    schools?: string[];
    /** Only damage of these types. */
    types?: DamageType[];
    /** Applies to one roll per turn (or once per cast), not to every target/beam. */
    once?: boolean;
  };
}

export interface Spell {
  id: string;
  name: string;
  /** The content spell this is (lib.spells id); hand-added spells have none. */
  spellId?: string;
  /** The class it was learned or prepared for. */
  classId?: string;
  /** The feature, trait or feat that gives it (Infernal Legacy, Magic Initiate…). */
  from?: string;
  /** How it is cast; missing = with spell slots (or Pact slots for a Warlock). */
  cast?: SpellCasting;
  school?: string;
  /** 0 = cantrip. */
  level: number;
  prepared: boolean;
  /** Always prepared (e.g. from a subclass); doesn't count against the prepared limit. */
  alwaysPrepared?: boolean;
  concentration?: boolean;
  ritual?: boolean;
  notes: string;
  origin?: Origin;
  /** e.g. "Action", "Bonus Action", "1 minute". */
  castingTime?: string;
  range?: string;
  duration?: string;
  components?: { v: boolean; s: boolean; m: boolean };
  /** e.g. "+8" or "DEX DC 16". */
  attackOrSave?: string;
  /** e.g. "2d8 Radiant" or "Buff". */
  effect?: string;
  /** What a higher slot does. */
  upcast?: string;
}

/** A row in the Weapons & Damage / Cantrips table. */
export interface Attack {
  id: string;
  name: string;
  /** e.g. "+7" or "DC 15". */
  bonus: string;
  /** e.g. "1d8+4 Slashing". */
  damage: string;
  range: string;
  /** Properties, mastery, etc. */
  notes: string;
  /** Rolled with Advantage (Reckless Attack); set on rows made from weapons. */
  advantage?: boolean;
  /** Why attacks with it have Disadvantage (a Heavy weapon without the score, armor without training). */
  disadvantage?: string[];
  /** How its damage dice roll: Great Weapon Fighting, Savage Attacker. Set on rows made from weapons. */
  rolls?: DamageRollRules;
  /** A Weapon Mastery the character can use with it (2024), with its save DC and Graze damage. */
  mastery?: { kind: 'cleave' | 'graze' | 'nick' | 'push' | 'sap' | 'slow' | 'topple' | 'vex'; dc: number; graze: number };
  /** Damage of another type the weapon adds on a hit (Frost Brand: 1d6 Cold), rolled with the damage. */
  extra?: { dice: string; type: string }[];
  /** Made with a magic weapon (Arcane Jolt needs one). */
  magic?: boolean;
}

export interface DamageRollRules {
  /** Great Weapon Fighting (2024): a 1 or 2 on a damage die counts as 3. */
  minDie?: number;
  /** Great Weapon Fighting (2014): reroll a 1 or 2 once and keep the new roll. */
  rerollLow?: boolean;
  /** Savage Attacker: once per turn, roll the damage dice twice and use either (we keep the higher). */
  twice?: boolean;
}

/** Fighting styles and feats that change how weapon attacks are made or rolled. */
export interface AttackRules {
  greatWeapon?: 'min3' | 'reroll';
  /** Two-Weapon Fighting: the extra Light weapon attack adds the ability modifier. */
  twoWeapon?: boolean;
  savage?: boolean;
}

export const ARMOR_TRAINING = ['light', 'medium', 'heavy', 'shields'] as const;
export type ArmorTraining = (typeof ARMOR_TRAINING)[number];
export const WEAPON_TRAINING = ['simple', 'martial'] as const;
export type WeaponTraining = (typeof WEAPON_TRAINING)[number];

export interface Training {
  armor: ArmorTraining[];
  weapons: WeaponTraining[];
  otherWeapons: string;
  tools: string;
  languages: string;
  /** Weapons whose Mastery property you can use (names). */
  masteries?: string[];
}

export type Standing = 'ally' | 'neutral' | 'hostile';
export interface Faction {
  id: string;
  name: string;
  rank: string;
  standing: Standing;
  notes: string;
}

/** Page 2 of the printed sheet: who the character is. All free text. */
export const PROFILE_FIELDS = [
  'age',
  'height',
  'weight',
  'eyes',
  'hair',
  'skin',
  'pronouns',
  'alignment',
  'faith',
  'homeland',
  'occupation',
  'marks',
  'clothing',
  'voice',
  'personality',
  'ideals',
  'bonds',
  'flaws',
  'backstory',
  'allies',
  'enemies',
  'goals',
  'secrets',
  'otherNotes',
] as const;
export type ProfileField = (typeof PROFILE_FIELDS)[number];
/** `portrait`: the character's picture as an image data URI (see rules/portrait.ts). */
export type Profile = Partial<Record<ProfileField, string>> & { factions?: Faction[]; portrait?: string };

/** Free-text reminders for the "My turn at a glance" box. */
export interface TurnNotes {
  action: string;
  bonus: string;
  reaction: string;
  move: string;
}

/** The player's own "My turn at a glance": rows taken off, and rows added to a section. Keys are `kind:id`. */
export interface TurnLayout {
  hidden?: string[];
  added?: { action?: string[]; bonus?: string[]; reaction?: string[] };
}

/** Where an item is listed on the printed gear page. */
export const ITEM_KINDS = ['gear', 'consumable', 'treasure'] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

/** An item being made: materials are paid when it starts, and it is done after `daysNeeded` days of work. */
export interface CraftProject {
  id: string;
  /** Catalogue item it makes. */
  itemId: string;
  name: string;
  /** The tool used. */
  tool: string;
  /** Materials paid, in GP. */
  gp: number;
  daysNeeded: number;
  daysDone: number;
  /** A magic weapon or armor: the plain item it is made from. */
  baseItemId?: string;
}

export interface Item {
  id: string;
  name: string;
  kind?: ItemKind;
  quantity: number;
  /** Weight of one, in pounds. */
  weight: number;
  equipped: boolean;
  requiresAttunement: boolean;
  attuned: boolean;
  notes: string;
  /** The catalogue item this is (content ItemDef id); hand-made items have none. */
  itemId?: string;
  /** For a magic weapon or armor made from a mundane one: that item's id (Flame Tongue → longsword). */
  baseItemId?: string;
  /** Charges spent, for items with charges. */
  chargesUsed?: number;
  /** A weapon's chosen ammunition: an ammunition item's id, or 'conjured' for what the weapon makes itself. */
  ammoChoice?: string;
  /** Ammunition made by another item (makesAmmo): that item's id. */
  madeBy?: string;
  /** Its last-charge roll failed and it kept only a lesser property: no more charges or spells. */
  lostMagic?: boolean;
  /** Spells cast from an item without charges since the last Long Rest (by spell id). */
  spellsUsed?: Record<string, number>;
  /** Ammunition fired since it was last gathered up (half can be recovered after a fight). */
  ammoSpent?: number;
  /** For a Spell Scroll: the spell written on it (content spell id). */
  scrollSpellId?: string;
  /** For an Enspelled Armor, Staff or Weapon: the spell it holds (content spell id). */
  enspelledSpellId?: string;
  /** The owner's pick for the item, e.g. the damage type of a Ring of Resistance. */
  choice?: string;
  /** Held in a hand right now (weapons; a Shield counts while equipped): for spells that need a free hand. */
  inHand?: boolean;
  /** Its switchable effects are on (Flame Tongue's flames, a bonus while Bloodied). */
  switchedOn?: boolean;
  /**
   * Pact of the Blade: this is the Warlock's pact weapon (proficient, CHA may be used, damage type
   * may change). `conjured` weapons vanish when the pact moves to another weapon.
   */
  pact?: { damageType?: DamageType; conjured?: boolean };
  /**
   * A custom item made on the sheet by combining catalogue items (base first: Maul + Weapon, +1 +
   * Frost Brand). It works as all its parts together (see amalgam.ts); `itemId` stays empty.
   */
  parts?: string[];
  /** The inventory item this one is stored in (a Quiver, a Backpack, a Bag of Holding). */
  containerId?: string;
  /**
   * A cursed item (curses.ts): active = a curse the app can't see woke up (marked by the player);
   * broken = a spell ended its hold until the next attuning; gone = it is no longer cursed at all.
   */
  curse?: 'active' | 'broken' | 'gone';
  /** An Ocean Abyss custom item's counters (customItems.ts), by counter id: pearls, beads, arrows. */
  counters?: Record<string, number>;
  /** A weapon with a shot picker (Energy Bow): the option the next shot uses. */
  shot?: string;
  /** Goods held as an amount worth this many GP, not counted (Diamond dust, 2,300 GP worth): see measured.ts. */
  gpAmount?: number;
  /** Made with the Artificer's Replicate Magic Item: from this plan, the `at`-th made (oldest vanishes first). */
  replicated?: { plan: string; at: number };
  /** Artillerist: the Arcane Firearm sigils are carved on this item. */
  arcaneFirearm?: boolean;
  /** Made with the Artificer's Tinker's Magic: it vanishes when a Long Rest ends. */
  tinkered?: boolean;
}

/**
 * What equipped and attuned items added to the stored numbers, so they can be taken off again
 * (stripItems) before anything is recomputed. Written by applyItems only.
 */
export interface ItemEffectsApplied {
  abilities: Partial<Record<Ability, number>>;
  ac: number;
  /** HP max (and current HP) added because items or effects changed the CON modifier. */
  hp?: number;
  speed: number;
  saves: number;
  spellAttack: number;
  spellDc: number;
  /** Dice items add to healing spells (Moon Sickle: 1d4), with the item's name. */
  healDice?: { dice: string; label: string }[];
  initiative: number;
  resistances: DamageType[];
  immunities: DamageType[];
  vulnerabilities: DamageType[];
  conditionImmunities: Condition[];
  /** Text appended to `senses`. */
  senses: string;
  /** Items made the character immune to Exhaustion. */
  exhaustionImmune?: boolean;
  /** Bonuses from items that work right now (Bracers of Archery, Ring of Candor…). */
  mods?: SourcedModifier[];
  /** What is worn, for bonuses that need no armor, no shield or no heavy armor. */
  armor?: 'light' | 'medium' | 'heavy';
  shield?: boolean;
  /** Armor worn without training: Disadvantage on STR and DEX D20 Tests (the armor's name). */
  untrainedArmor?: string;
  /** Armor that gives Disadvantage on Stealth checks (its name). */
  stealthArmor?: string;
  /** How Armor Class was worked out, part by part (tap AC on the sheet). */
  acParts?: AcPart[];
  /** Added to the Proficiency Bonus (Ioun Stone of Mastery). */
  pb?: number;
  /** A Death Saving Throw roll lower than this counts as this (Periapt of Wound Closure: 10). */
  deathSaveMin?: number;
  /** Hit Point Dice spent to heal restore twice as much. */
  hitDiceDouble?: boolean;
  /** Bonuses to the save DC of some classes' features (Dragonhide Belt), with the item's name. */
  featureDc?: { bonus: number; classes: string[]; label: string }[];
  /** Spell damage added by items (Imbued Wood Focus: +1 Fire), with the item's name. */
  spellDamage?: { flat?: number; dice?: string; types?: DamageType[]; slotOnly?: boolean; label: string }[];
  /** Spell dice that roll lower count as this, for damage and for healing (Ashen Bands). */
  spellMinDie?: { damage?: number; heal?: number; label: string };
  /** Healing spells work as if cast this many slot levels higher (Staff of Light and Shadow). */
  healUpcast?: { levels: number; label: string };
}

/** One line of the Armor Class breakdown. `name` is an item, feature or spell; `ability` an ability used. */
/** A Beast form's game numbers while Wild Shaped or Polymorphed. */
export interface FormStats {
  ac: number;
  speed: number;
  abilities: Record<Ability, number>;
  attacks: { name: string; toHit: number; damage: string; text: string }[];
  /** The stat block's skill bonuses ("Perception +5"): in Wild Shape the higher of yours and these is used. */
  skills?: Partial<Record<Skill, number>>;
  /** The stat block's saving throw bonuses ("STR +6"). */
  saves?: Partial<Record<Ability, number>>;
}

export interface AcPart {
  kind: 'form' | 'armor' | 'dex' | 'base' | 'itemBase' | 'effectBase' | 'unarmored' | 'ability' | 'pb' | 'defense' | 'shield' | 'item' | 'mod' | 'features' | 'minimum' | 'fixed';
  value: number;
  name?: string;
  ability?: Ability;
  /** DEX counted up to this (medium armor). */
  cap?: number;
}

/** How AC is worked out when it is computed from armor (characters made in the builder). */
export interface AcRules {
  /** Defense fighting style: +1 AC while wearing armor. */
  defense?: boolean;
  /** Unarmored Defense of these classes (older saves; new ones use `formulas`). */
  unarmored?: ('barbarian' | 'monk')[];
  /** Without armor: 10 + DEX + these ability modifiers (+ Proficiency Bonus). */
  formulas?: { abilities: Ability[]; pb?: boolean; noShield?: boolean; base?: number; noDex?: boolean }[];
  /** Flat AC bonus from features. */
  bonus?: number;
  /** Medium armor lets up to this much DEX count (Medium Armor Master). */
  mediumDexCap?: number;
}

export const COINS = ['cp', 'sp', 'ep', 'gp', 'pp'] as const;
export type Coin = (typeof COINS)[number];
export type Currency = Record<Coin, number>;

/** One class of a (possibly multiclassed) character, as the builder set it. */
export interface CharacterClass {
  classId: string;
  name: string;
  level: number;
  subclass?: string;
  hitDie: HitDie;
  caster: CasterType;
  spellAbility?: Ability;
}

export interface HitDicePool {
  die: HitDie;
  count: number;
  spent: number;
}

export interface Character {
  id: string;
  name: string;
  species: string;
  className: string;
  subclass?: string;
  background?: string;
  /** The real person playing. */
  player?: string;
  xp?: number;
  /** e.g. "Medium". */
  size?: string;
  /** Naga Gorging: the different kinds of creatures eaten so far (the GM decides when they add up to growth). */
  gorgingMeals?: string[];
  /** Carrying a shield (already counted in armorClass). */
  shield?: boolean;
  level: number;
  /** Set by the builder; more than one entry = multiclass. `className`/`level` stay the summary. */
  classes?: CharacterClass[];
  /** The builder's choices; present on characters made or edited in the builder. */
  build?: Build;
  /** Saved-data format (CHARACTER_FORMAT) the character was last written with. */
  format?: number;
  /** Content revision the builder features were last made from (CONTENT_REVISION): older ones are remade. */
  contentRevision?: number;
  /** The ready-made character (premade id) this one was made from: it can be reset to it. */
  premade?: string;
  /** Optional rules this character plays with outside a campaign (ids from modules.ts). */
  ruleOptions?: string[];
  abilities: AbilityScores;
  /** Overrides the class default, e.g. the Ocean Abyss naga Paladin casts with WIS. */
  spellcastingAbility?: Ability;
  /** Overrides the class default caster type (e.g. 'third' for an Eldritch Knight). */
  casterType?: CasterType;
  savingThrows: Ability[];
  skills: Partial<Record<Skill, ProficiencyLevel>>;
  armorClass: number;
  /** Set by the builder: AC is computed from worn armor and these rules; otherwise armorClass is typed in. */
  acRules?: AcRules;
  attackRules?: AttackRules;
  /** What items currently add (see ItemEffectsApplied). */
  itemEffects?: ItemEffectsApplied;
  /** What brought the last dawn: a Long Rest, or the Dawn button (so a dawn is not applied twice by mistake). */
  lastDawn?: 'rest' | 'button';
  /** Bonuses from features and feats, written by the builder (items' are in itemEffects, effects' in effects). */
  mods?: SourcedModifier[];
  /** Spells and features switched on right now (Mage Armor, Bless, Rage…). */
  effects?: ActiveEffect[];
  /** Permanent score increases from Manuals and Tomes, kept apart so rebuilding keeps them. */
  scoreBoosts?: Partial<Record<Ability, number>>;
  /** A builder character's own edits on top of what the builder works out (see builder/overrides). */
  overrides?: Overrides;
  /** What you are attacking right now (Actions tab): rolls say hit or miss against its AC. */
  target?: { name: string; ac?: number };
  /** Unarmed Strike die and Martial Arts (from features; see Grants.unarmed). */
  /** `unarmoredDie`: a die that only counts without armor or a Shield (College of Dance). */
  /** `emptyHandsDie`: a die while no weapon or Shield is held (Unarmed Fighting: 1d8). */
  unarmed?: { die?: string; dex?: boolean; monkWeapons?: boolean; unarmoredDie?: string; emptyHandsDie?: string };
  /** Base walking speed in feet, before Exhaustion. */
  speed: number;
  hp: { max: number; current: number; temp: number };
  /**
   * `die` and `spent` for one class; a multiclass character has a pool per die size (`pools`,
   * Fighter 1 / Wizard 5: 1d10 and 5d6), and `spent` is then their total.
   */
  hitDice: { die: HitDie; spent: number; pools?: HitDicePool[] };
  deathSaves: { successes: number; failures: number };
  /** 0–6. Level 6 is death (2024 rules). */
  exhaustion: number;
  conditions: Condition[];
  heroicInspiration: boolean;
  /** Relentless Rage uses since the last rest (each adds 5 to its DC). */
  relentlessRage?: number;
  /** Spent spell slots per spell level: index 0 = 1st level. */
  slotsUsed: number[];
  pactSlotsUsed: number;
  spells: Spell[];
  /** The spell being concentrated on (one at a time). */
  /** The spell being concentrated on; checkDC = a CON save is owed after taking damage. */
  /** The spell held with Concentration; `level` is the slot level it was cast at (for later turns' damage). */
  concentration?: { spellId: string; name: string; checkDC?: number; level?: number };
  /** Wild Shape forms the Druid knows, and the Beast form the character is in now. */
  wildShape?: {
    known: string[];
    /** Forms learned since the last Long Rest: forgetting one of them is an undo, not the swap. */
    learnedSinceRest?: string[];
    /** A known form was replaced since the last Long Rest (2024: one per Long Rest). */
    swappedSinceRest?: boolean;
    active?: {
      beastId: string;
      name: string;
      how: 'wildShape' | 'polymorph';
      formHp?: { current: number; max: number };
      /** The form's numbers, kept when changing shape so the sheet can use them (AC, abilities, attacks). */
      stats?: FormStats;
      /** Temporary Hit Points the change gave (a house rule can take them away on changing back). */
      tempHp?: number;
    };
  };
  /** Familiars, steeds, a Beast Master's companion and other creatures at the character's side. */
  companions?: Companion[];
  /** The character's Bastion (2024 rules, level 5+). */
  bastion?: import('./bastions').Bastion;
  /** Features that change healing and damage numbers (set by the builder). */
  spellBonuses?: SpellBonus[];
  attacks: Attack[];
  features: Feature[];
  training: Training;
  /** Senses and other active effects, as free text. */
  senses: string;
  defenses: Defenses;
  turnNotes: TurnNotes;
  turnLayout?: TurnLayout;
  profile: Profile;
  inventory: Item[];
  /** The Spellcasting Focus in hand (an inventory item id): used first for Material components. */
  focusItemId?: string;
  /** Abjurer: the Arcane Ward has been raised since the last Long Rest (its HP are the feature's points). */
  arcaneWard?: boolean;
  /** Diviner: the Portent numbers still unused since the last Long Rest. */
  portent?: number[];
  /** Extra spell slots by level (index 0 = level 1) until the next Long Rest: Magic Item Tinker's Drain. */
  bonusSlots?: number[];
  /** Artificer: items made with Replicate Magic Item since the last Long Rest. */
  replicatedSinceRest?: number;
  /** Artificer: the spell stored with Spell-Storing Item, and the item holding it. */
  storedSpell?: { itemId: string; spellId: string };
  currency: Currency;
  /** Things being crafted with tools, worked on a day at a time (see crafting.ts). */
  crafting?: CraftProject[];
  /** Ocean Abyss Supplies: 1 = a day of food, water and fuel. */
  supplies: number;
  /** Coins count toward carried weight (50 coins = 1 lb). Off by default: coins weigh nothing. */
  coinWeight?: boolean;
  campaignId?: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export interface DoomClock {
  label: string;
  segments: number;
  filled: number;
}

export interface Campaign {
  id: string;
  name: string;
  /** Ids of enabled rule modules, see modules.ts. The core module is always on. */
  modules: string[];
  doomClocks: DoomClock[];
  createdAt: number;
  updatedAt: number;
}

export type CompanionKind = 'familiar' | 'primal' | 'steed' | 'construct' | 'spirit' | 'beast' | 'summon' | 'patron' | 'other';

/** A creature at the character's side; its stat block comes from the library or the character. */
export interface Companion {
  id: string;
  name: string;
  kind: CompanionKind;
  /** The library Beast it uses (familiars, 2014 beast companions, others). */
  beastId?: string;
  /** Beast Master (2024): which Primal Companion. */
  primalForm?: 'land' | 'sea' | 'sky';
  /** Find Steed (2024): the steed's type and the slot level it was summoned with. */
  steedType?: 'celestial' | 'fey' | 'fiend';
  slotLevel?: number;
  /** Artificer (2024): which construct (Steel Defender, Eldritch Cannon, Reanimated Companion). */
  construct?: 'defender' | 'cannon' | 'reanimated';
  /** Druid circles: which bonded spirit (Wildfire Spirit, its playtest version, Primeval Companion). */
  /** Mages of Strixhaven (Lorehold): the Ancient Companion's Healer, Sage or Warrior spirit. */
  spirit?: 'wildfire' | 'wildfire-ua' | 'primeval' | 'lorehold-healer' | 'lorehold-sage' | 'lorehold-warrior';
  /** Warlock patrons: the Vestige Companion (Vestige Patron) or the Accursed Specter (Hexblade 2014). */
  patronCreature?: 'vestige' | 'specter';
  /** Summoning spells: which summon (see SUMMONS) and its form; `slotLevel` is the slot it was cast with. */
  summonId?: string;
  summonForm?: string;
  /** Summoned with Concentration on this spell (the character's spell id): it leaves when that ends. */
  concentrationSpellId?: string;
  /**
   * A familiar empowered by a summoning spell (Battle Familiar): it fights with that stat block but
   * keeps its own Hit Points, and has the block's HP as Temporary Hit Points until they run out.
   */
  empowered?: { summonId: string; summonForm?: string; slotLevel: number };
  /** For creatures without a stat block in the library. */
  maxHpOverride?: number;
  /** Gone after the next Long Rest (a Wild Companion familiar). */
  untilLongRest?: boolean;
  hp: { current: number; max: number; temp: number };
  notes?: string;
}

/** An edit to a feature the builder made; `hidden` means the player removed it. */
export interface FeatureEdit {
  name?: string;
  description?: string;
  /** Limited uses; 'none' takes them away. */
  uses?: { max: number; recharge: Recharge } | 'none';
  activation?: Activation;
  hidden?: true;
}

/** An edit to a spell the builder added; `hidden` means the player removed it. */
export interface SpellEdit {
  hidden?: true;
  name?: string;
  notes?: string;
  castingTime?: string;
  range?: string;
  duration?: string;
  attackOrSave?: string;
  effect?: string;
  upcast?: string;
}

/** Numbers and lists typed over the builder's (Edit character, with Expert editing on). */
export interface StatEdits {
  /** Base scores, before items and Manuals. */
  abilities?: Partial<AbilityScores>;
  maxHp?: number;
  /** The final Armor Class: items and armor no longer change it. */
  armorClass?: number;
  /** Walking speed before items. */
  speed?: number;
  size?: string;
  senses?: string;
  saves?: Ability[];
  skills?: Partial<Record<Skill, ProficiencyLevel>>;
  armor?: ArmorTraining[];
  weapons?: WeaponTraining[];
  otherWeapons?: string;
  tools?: string;
  languages?: string;
  casterType?: CasterType;
  spellcastingAbility?: Ability;
}

export interface Overrides {
  stats?: StatEdits;
  /** By sheet feature id (`b:` + the builder's key). */
  features?: Record<string, FeatureEdit>;
  /** By sheet spell id (`b:` + spell id). */
  spells?: Record<string, SpellEdit>;
}
