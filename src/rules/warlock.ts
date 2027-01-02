/**
 * Warlock rules the content can't say by itself (2024, and the 2014 class where it differs):
 * - Magical Cunning: a 1-minute rite, once per Long Rest, brings back up to half the Pact slots
 *   (rounded up); all of them with Eldritch Master (2024). The 2014 Eldritch Master is a rite of its
 *   own that brings back all of them. Riders: Celestial Resilience, Decisive Edict, Masterful Hex.
 * - Temporary Hit Points after rests (Celestial Resilience / Resistance, Undying Light).
 * - Invocations on spells: Eldritch Spear's range, Repelling Blast, Grasp of Hadar, Lance of Lethargy;
 *   patron notes on spells (Psychic Spells, Eldritch Hex, Create Thrall, Grave Touched, Bewitching Magic).
 * - Thirsting Blade / Devouring Blade: attacks with the pact weapon per Attack action.
 * - Lifedrinker's Hit Point Die and Searing Vengeance's healing.
 * Pure functions, no React.
 */
import { abilityModifier, pbOf, spellAttackBonus } from './abilities';
import { usesLeft } from './resources';
import { pactSlots } from './spellcasting';
import { CHAIN_FAMILIARS } from './spellCreatures';
import type { BeastDef } from '../content/types';
import type { ActiveEffect, Character, Companion, DamageType, Feature, Spell } from './types';

type Features = Pick<Character, 'features'>;

/** A feature or invocation by its plain name ("Thirsting Blade" matches "Eldritch Invocations: Thirsting Blade"). */
export function warlockFeature(c: Features, name: string): Feature | undefined {
  const n = name.toLowerCase();
  return c.features.find((f) => {
    const x = f.name.toLowerCase();
    return x === n || x.endsWith(`: ${n}`);
  });
}

const is2014 = (f: Pick<Feature, 'name' | 'source'>): boolean => /\(2014\)/.test(`${f.name} ${f.source}`);

/** Warlock levels (2024 and 2014 classes); the whole level for a single-class Warlock. */
export function warlockLevel(c: Pick<Character, 'classes' | 'className' | 'level'>): number {
  if (c.classes?.length) return c.classes.filter((x) => /^warlock/.test(x.classId)).reduce((n, x) => n + x.level, 0);
  return /^warlock/i.test(c.className) ? c.level : 0;
}

const cha = (c: Pick<Character, 'abilities'>) => abilityModifier(c.abilities.cha);

// ---- Magical Cunning and Eldritch Master ----

export interface PactRite {
  feature: Feature;
  /** Pact slots it would bring back now. */
  regain: number;
  /** It brings back every spent slot (Eldritch Master). */
  all: boolean;
}

/** Features that restore Pact slots with a rite, whose buttons live in the Warlock controls. */
export const isPactRite = (f: Pick<Feature, 'name' | 'uses'>): boolean => !!f.uses && /^(?:magical cunning|eldritch master)$/i.test(f.name);

/** What the rite brings back now: half the Pact slots (round up), or all with Eldritch Master. Undefined for other features. */
export function pactRite(c: Character, f: Feature): PactRite | undefined {
  if (!isPactRite(f)) return undefined;
  const max = pactSlots(c).count;
  const spent = Math.min(c.pactSlotsUsed, max);
  // The 2014 Eldritch Master is the rite itself; the 2024 one makes Magical Cunning bring back all slots.
  const all = /^eldritch master$/i.test(f.name) || c.features.some((x) => /^eldritch master$/i.test(x.name) && !x.uses);
  return { feature: f, regain: Math.min(spent, all ? max : Math.ceil(max / 2)), all };
}

export interface PactRiteResult {
  character: Character;
  regained: number;
  /** Temporary Hit Points gained (Celestial Resilience). */
  tempHp?: number;
  /** Half of it, for up to five creatures you can see. */
  alliesTempHp?: number;
  /** Features whose use came back with it (Decisive Edict, Hexblade's Curse). */
  restored: string[];
}

/** Perform the rite: spend its use and get the slots back. Undefined with no use left or no slot to regain. */
export function performPactRite(c: Character, featureId: string): PactRiteResult | undefined {
  const f = c.features.find((x) => x.id === featureId);
  const rite = f && pactRite(c, f);
  if (!f || !rite || usesLeft(f) < 1 || rite.regain < 1) return undefined;
  let features = c.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: x.uses.used + 1 } } : x));
  const restored: string[] = [];
  // Magical Cunning riders: Decisive Edict gets its use back; Masterful Hex gives one Hexblade's Curse use back.
  if (/^magical cunning$/i.test(f.name)) {
    const giveBack = (pred: (x: Feature) => boolean) => {
      features = features.map((x) => {
        if (!pred(x) || !x.uses || x.uses.used === 0) return x;
        restored.push(x.name);
        return { ...x, uses: { ...x.uses, used: x.uses.used - 1 } };
      });
    };
    giveBack((x) => /\bMagical Cunning also restores the use\b/i.test(x.description ?? ''));
    if (features.some((x) => /regain one use of the curse[^.]*Magical Cunning/i.test(x.description ?? ''))) giveBack((x) => /^hexblade'?s curse$/i.test(x.name));
  }
  let next: Character = { ...c, features, pactSlotsUsed: c.pactSlotsUsed - rite.regain, updatedAt: Date.now() };
  const temp = /^magical cunning$/i.test(f.name) ? celestialTempHp(next) : undefined;
  if (temp && temp.self > next.hp.temp) next = { ...next, hp: { ...next.hp, temp: temp.self } };
  return { character: next, regained: rite.regain, tempHp: temp?.self, alliesTempHp: temp?.allies, restored };
}

// ---- Temporary Hit Points after rests ----

/** "… gain Temporary HP equal to your Warlock level + CHA modifier" after rests (and Magical Cunning in 2024). */
const REST_TEMP = /\bfinish a Short or Long Rest,? you gain Temporary (?:HP|Hit Points) equal to your Warlock level \+ (?:your )?CHA modifier/i;

/** Celestial Resilience (and its 2014 and playtest copies): your Temporary HP and the allies' (half level + CHA). */
export function celestialTempHp(c: Character): { self: number; allies: number } | undefined {
  if (!c.features.some((f) => REST_TEMP.test(f.description ?? ''))) return undefined;
  const level = warlockLevel(c);
  return { self: Math.max(0, level + cha(c)), allies: Math.max(0, Math.floor(level / 2) + cha(c)) };
}

/** Give the rest's Temporary Hit Points (they don't add up: the higher number stays). */
export function afterRestTempHp(c: Character): Character {
  const temp = celestialTempHp(c);
  return temp && temp.self > c.hp.temp ? { ...c, hp: { ...c.hp, temp: temp.self } } : c;
}

// ---- Pact of the Blade ----

/** Attacks with the pact weapon per Attack action: 2 with Thirsting Blade, 3 with Devouring Blade (2024); 1 otherwise. */
export function pactWeaponAttacks(c: Features): number {
  const thirsting = warlockFeature(c, 'Thirsting Blade');
  if (!thirsting) return 1;
  return !is2014(thirsting) && warlockFeature(c, 'Devouring Blade') ? 3 : 2;
}

/** The attack-row note for the pact weapon ("Thirsting Blade: 2 attacks per Attack action"), or ''. */
export function pactWeaponNote(c: Features): string {
  const n = pactWeaponAttacks(c);
  if (n < 2) return '';
  return `${n === 3 ? 'Devouring Blade' : 'Thirsting Blade'}: ${n} attacks per Attack action`;
}

// ---- Spells ----

/** The cantrips picked for an invocation that names one (Eldritch Spear, Repelling Blast: 2024). */
function pickedCantrips(c: Pick<Character, 'features' | 'build'>, name: string): string[] {
  return c.features
    .filter((f) => f.name.toLowerCase().endsWith(`: ${name.toLowerCase()}`) && !is2014(f))
    .flatMap((f) => (f.id.startsWith('b:') ? c.build?.choices[`${f.id.slice(2)}/cantrip`] ?? [] : []));
}

const isBlast = (spell: Pick<Spell, 'spellId'>) => /^eldritch-blast(-2014)?$/.test(spell.spellId ?? '');

/**
 * Eldritch Spear: the cantrip's range as shown, or undefined when it doesn't change. 2024: the picked
 * cantrip (range 10+ feet) reaches 30 feet × Warlock level further; 2014: Eldritch Blast reaches 300 feet.
 */
export function eldritchSpearRange(c: Character, spell: Pick<Spell, 'spellId' | 'level' | 'range'>): string | undefined {
  const spear = warlockFeature(c, 'Eldritch Spear');
  if (!spear || spell.level !== 0) return undefined;
  const m = /^(\d+)\s*(feet|foot|ft\.?)/i.exec(spell.range ?? '');
  if (is2014(spear)) return isBlast(spell) && m ? `300 ${m[2]}` : undefined;
  if (!m || Number(m[1]) < 10 || !pickedCantrips(c, 'Eldritch Spear').includes(spell.spellId ?? '')) return undefined;
  return `${Number(m[1]) + 30 * warlockLevel(c)} ${m[2]}${(spell.range ?? '').slice(m[0].length)}`;
}

/** A reminder shown on a spell: a key of `warlock.notes` and its values. */
export interface WarlockSpellNote {
  key: 'repelling' | 'repelling2014' | 'grasp' | 'lance' | 'psychic' | 'eldritchHex' | 'thrall' | 'graveTouched' | 'bewitching';
  params?: Record<string, string | number>;
}

/** What the Warlock's invocations and patron features add to casting this spell. */
export function warlockSpellNotes(c: Character, spell: Pick<Spell, 'spellId' | 'level' | 'school' | 'classId' | 'effect'>): WarlockSpellNote[] {
  const out: WarlockSpellNote[] = [];
  const id = spell.spellId ?? '';
  const repelling = warlockFeature(c, 'Repelling Blast');
  if (repelling && (is2014(repelling) ? isBlast(spell) : pickedCantrips(c, 'Repelling Blast').includes(id))) out.push({ key: is2014(repelling) ? 'repelling2014' : 'repelling' });
  if (isBlast(spell) && warlockFeature(c, 'Grasp of Hadar')) out.push({ key: 'grasp' });
  if (isBlast(spell) && warlockFeature(c, 'Lance of Lethargy')) out.push({ key: 'lance' });
  const damages = /\d+d\d+/.test(spell.effect ?? '') && !/\bheal\b|temp/i.test(spell.effect ?? '');
  if (damages && /^warlock/.test(spell.classId ?? '') && c.features.some((f) => f.name === 'Psychic Spells')) out.push({ key: 'psychic' });
  if (/^hex(-2014)?$/.test(id) && c.features.some((f) => f.name === 'Eldritch Hex')) out.push({ key: 'eldritchHex' });
  const thrall = thrallTempHp(c, spell);
  if (thrall !== undefined) out.push({ key: 'thrall', params: { hp: thrall } });
  if (damages && c.features.some((f) => f.name === 'Grave Touched' && !is2014(f) && /change a damaging spell/i.test(f.description ?? ''))) out.push({ key: 'graveTouched' });
  const school = (spell.school ?? '').toLowerCase();
  if (spell.level > 0 && (school === 'enchantment' || school === 'illusion') && c.features.some((f) => f.name === 'Bewitching Magic')) out.push({ key: 'bewitching' });
  return out;
}

/** Create Thrall (Great Old One 14): Summon Aberration may skip Concentration (1 minute); the Aberration gets Warlock level + CHA Temporary HP. */
export function thrallTempHp(c: Character, spell: Pick<Spell, 'spellId'>): number | undefined {
  if (!/^summon-aberration$/.test(spell.spellId ?? '') || !c.features.some((f) => f.name === 'Create Thrall' && /Summon Aberration/.test(f.description ?? ''))) return undefined;
  return Math.max(0, warlockLevel(c) + cha(c));
}

/** Fiendish Vigor (2024): False Life cast without a slot gives the highest Temporary HP instead of rolling. */
export function fiendishVigorMax(c: Features, spell: Pick<Spell, 'spellId'>, withSlot: boolean): boolean {
  if (withSlot || spell.spellId !== 'false-life') return false;
  const f = warlockFeature(c, 'Fiendish Vigor');
  return !!f && !is2014(f);
}

// ---- Lifedrinker and Searing Vengeance ----

/** Lifedrinker (2024): on its hit you may spend a Hit Point Die to heal its roll + CON modifier (min 1). */
export const hasLifedrinkerHeal = (f: Pick<Feature, 'name' | 'source'>): boolean => /(?:^|: )lifedrinker$/i.test(f.name) && !is2014(f);

/** Searing Vengeance: the HP regained (half the HP maximum) when you are the one saved. */
export const searingVengeanceHeal = (c: Pick<Character, 'hp'>): number => Math.floor(c.hp.max / 2);
export const isSearingVengeance = (f: Pick<Feature, 'name' | 'description'>): boolean => f.name === 'Searing Vengeance' && /half (?:its|your) H(?:P|it Point) maximum/i.test(f.description ?? '');

// ---- Pact of the Chain ----

/** The 2014 boon's special forms. */
export const CHAIN_FAMILIARS_2014 = ['imp', 'pseudodragon', 'quasit', 'sprite'];

/** The special familiar forms Pact of the Chain adds to Find Familiar (2024: eight; 2014: four). */
export function chainFamiliarIds(c: Features): string[] {
  const pact = c.features.find((f) => /(?:^|: )pact of the chain$/i.test(f.name));
  if (!pact) return [];
  return is2014(pact) || /^pact boon:/i.test(pact.name) ? CHAIN_FAMILIARS_2014 : CHAIN_FAMILIARS;
}

/**
 * Investment of the Chain Master (2024): the familiar gains a 40-foot Fly or Swim Speed (the pick on
 * the invocation; Fly if none), and a trait listing the rest. The 2014 version (TCE) is the same for the speed.
 */
export function investedFamiliar(c: Pick<Character, 'features'> & Partial<Pick<Character, 'abilities'>>, b: BeastDef, dc?: number): BeastDef {
  const inv = warlockFeature(c, 'Investment of the Chain Master');
  if (!inv) return b;
  const swim = c.features.some((f) => /investment of the chain master: swim/i.test(f.name));
  const speed = swim ? { ...b.speed, swim: Math.max(b.speed.swim ?? 0, 40) } : { ...b.speed, fly: Math.max(b.speed.fly ?? 0, 40) };
  const text = `Attacks when you command it as a Bonus Action; its Bludgeoning, Piercing or Slashing damage can be Necrotic or Radiant instead${dc ? `; its saving throws use DC ${dc}` : '; it uses your spell save DC'}; when it takes damage, your Reaction can give it Resistance to that damage.`;
  return { ...b, speed, traits: [...(b.traits ?? []), { name: 'Investment of the Chain Master', text }] };
}

// ---- Patron creatures (Vestige Companion, Accursed Specter) ----

export type PatronCreature = 'vestige' | 'specter';

/** Which patron creatures this Warlock can call: the Vestige Patron's companion, the 2014 Hexblade's specter. */
export function patronCreatures(c: Features): PatronCreature[] {
  const out: PatronCreature[] = [];
  if (c.features.some((f) => /^vestige companion$/i.test(f.name))) out.push('vestige');
  if (c.features.some((f) => /^accursed specter$/i.test(f.name))) out.push('specter');
  return out;
}

type VestigeType = 'Celestial' | 'Fiend' | 'Undead';
const VESTIGE_DAMAGE: Record<VestigeType, DamageType> = { Celestial: 'radiant', Fiend: 'fire', Undead: 'necrotic' };
const VESTIGE_POWER: Record<VestigeType, { name: string; text: string }> = {
  Celestial: { name: 'Divine Power: Healing Touch', text: 'Once per day (Bonus Action): a creature it touches regains 2d8 + your CHA modifier HP, and Blinded, Deafened and Poisoned end on it.' },
  Fiend: { name: 'Divine Power: Fiendish Swap', text: 'Once per day (Bonus Action): it trades places with you or a willing creature within 60 ft.' },
  Undead: { name: 'Divine Power: Cursed Invocation', text: 'Once per day (Bonus Action): a creature within 30 ft has Disadvantage on attack rolls against you and the vestige for 1 minute.' },
};

/** The Vestige Companion's type, from the build pick ("Vestige Companion: Fiend"), Celestial if none. */
export function vestigeType(c: Features): VestigeType {
  const pick = c.features.find((f) => /^vestige companion: (celestial|fiend|undead)$/i.test(f.name));
  const name = pick?.name.split(': ')[1]?.toLowerCase();
  return name === 'fiend' ? 'Fiend' : name === 'undead' ? 'Undead' : 'Celestial';
}

/** Accursed Specter's bonus: Temporary HP half the Warlock level, attack + CHA modifier (min +0). */
export function accursedSpecterTempHp(c: Pick<Character, 'classes' | 'className' | 'level'>): number {
  return Math.floor(warlockLevel(c) / 2);
}

/** The stat block of a patron creature (Vestige Companion, Arcana Unleashed; Specter, SRD, for the 2014 Hexblade). */
export function patronCreature(c: Character, kind: PatronCreature): BeastDef {
  const lvl = Math.max(1, warlockLevel(c));
  const cha = abilityModifier(c.abilities.cha);
  if (kind === 'specter') {
    const bonus = Math.max(0, cha);
    return {
      id: 'accursed-specter',
      name: 'Specter (Accursed Specter)',
      source: 'srd',
      size: 'medium',
      type: 'Undead',
      cr: 1,
      ac: 12,
      hp: 22,
      hitDice: '5d8',
      speed: { walk: 0, fly: 50, hover: true },
      abilities: { str: 1, dex: 14, con: 11, int: 10, wis: 10, cha: 11 },
      senses: 'Darkvision 60 ft., Passive Perception 10',
      languages: 'Understands the languages it knew in life',
      traits: [
        { name: 'Damage', text: 'Resistance to Acid, Cold, Fire, Lightning and Thunder, and to nonmagical Bludgeoning, Piercing and Slashing; Immunity to Necrotic and Poison. Immune to Charmed, Exhaustion, Grappled, Paralyzed, Petrified, Poisoned, Prone and Restrained.' },
        { name: 'Incorporeal Movement', text: 'It moves through creatures and objects as Difficult Terrain, taking 1d10 Force if it ends its turn inside an object.' },
        { name: 'Sunlight Sensitivity', text: 'Disadvantage on attack rolls and sight-based Perception checks in sunlight.' },
        { name: 'Accursed Specter', text: `Rises with ${accursedSpecterTempHp(c)} Temporary HP, obeys your commands on its own initiative and leaves at the end of your next Long Rest.` },
      ],
      actions: [{ name: 'Life Drain', text: 'Melee, reach 5 ft. On a hit the target makes a DC 10 CON save or its HP maximum drops by the damage taken until it finishes a Long Rest.', toHit: 4 + bonus, damage: '3d6 Necrotic' }],
    };
  }
  const type = vestigeType(c);
  const atk = spellAttackBonus(c) ?? 0;
  const pb = pbOf(c);
  return {
    id: 'vestige-companion',
    name: `Vestige Companion (${type})`,
    source: 'arcanaUnleashed',
    size: 'small',
    type,
    cr: 0,
    ac: 13 + cha,
    hp: 4 + 4 * lvl,
    hitDice: `${lvl}d6`,
    speed: { walk: 5, fly: 30, hover: true },
    abilities: { str: 1, dex: 14, con: 10, int: 15, wis: 15, cha: 16 },
    saves: `+${pb} to every save (Pact Bond)`,
    senses: 'Passive Perception 12',
    languages: 'The languages you speak',
    traits: [
      { name: 'Damage', text: `Resistance to ${VESTIGE_DAMAGE[type][0].toUpperCase()}${VESTIGE_DAMAGE[type].slice(1)}. Immune to Charmed, Frightened and Prone. Initiative +2.` },
      { name: 'Pact Bond', text: `Adds your Proficiency Bonus (+${pb}) to its ability checks and saving throws.` },
    ],
    actions: [{ name: "Vestige's Strike", text: 'Melee, reach 5 ft., or ranged 60 ft.', toHit: atk, damage: `1d6 + ${3 + cha} ${VESTIGE_DAMAGE[type][0].toUpperCase()}${VESTIGE_DAMAGE[type].slice(1)}` }],
    bonusActions: [VESTIGE_POWER[type]],
  };
}

/**
 * Investment of the Chain Master: when the familiar takes damage, your Reaction gives it Resistance to
 * that damage. True for a Pact of the Chain familiar (a familiar companion) of a Warlock with the invocation.
 */
export function investmentResists(c: Features, comp: Pick<Companion, 'kind'>): boolean {
  return comp.kind === 'familiar' && !!warlockFeature(c, 'Investment of the Chain Master');
}

/** Damage after Resistance (halved, rounded down). */
export const resistedDamage = (n: number): number => Math.floor(Math.max(0, n) / 2);

// ---- Revivals and reflections ----

/** Gift of the Protectors: a use left and you are at 0 HP, so the page in your book brings you to 1 HP. */
export function canUseGiftOfProtectors(c: Pick<Character, 'hp'>, f: Feature): boolean {
  return /(?:^|: )gift of the protectors$/i.test(f.name) && !!f.uses && usesLeft(f) > 0 && c.hp.current === 0;
}

export interface HuskRevive {
  /** HP you come back with. */
  hp: number;
  /** Long Rests it stays locked for (2014: "not again until you finish 1d4 Long Rests"). */
  lockDice?: string;
}

/**
 * Necrotic Husk / Mortal Husk (Undead patrons): coming back from 0 HP with 1 Exhaustion. Ravenloft's
 * version returns you to twice your Warlock level; the 2014 and UA ones to 1 HP, then lock for 1d4 Long Rests.
 */
export function huskRevive(c: Pick<Character, 'classes' | 'className' | 'level'>, f: Feature): HuskRevive | undefined {
  if (!/^(?:necrotic|mortal) husk$/i.test(f.name)) return undefined;
  const text = f.description ?? '';
  const twice = /twice your Warlock level/i.test(text);
  const lock = /(?:can't do this|not) again until you finish (\d+d\d+) Long Rests/i.exec(text)?.[1];
  return { hp: twice ? 2 * Math.max(1, warlockLevel(c)) : 1, ...(lock ? { lockDice: lock } : {}) };
}

/** Thought Shield: the Psychic damage a creature takes back when it damages you (what you took). */
export function reflectedDamage(c: Features, type: DamageType | undefined, taken: number): number {
  if (type !== 'psychic' || taken <= 0) return 0;
  return c.features.some((f) => /^thought shield$/i.test(f.name) && /takes the same amount/i.test(f.description ?? '')) ? taken : 0;
}

// ---- Steps of the Fey (2024 Archfey) ----

export type FeyStep = 'refreshing' | 'taunting' | 'disappearing' | 'dreadful';

/** The Steps of the Fey riders open to this Warlock: two, and two more with the 2024 Misty Escape. */
export function feyStepOptions(c: Features): FeyStep[] {
  if (!c.features.some((f) => /^steps of the fey$/i.test(f.name))) return [];
  const escape = c.features.some((f) => /^misty escape$/i.test(f.name) && /Disappearing Step/.test(f.description ?? ''));
  return escape ? ['refreshing', 'taunting', 'disappearing', 'dreadful'] : ['refreshing', 'taunting'];
}

/** Bewitching Magic: the Archfey's free Misty Step after a slotted Enchantment or Illusion cast with an action. */
export function hasBewitchingMagic(c: Features): boolean {
  return c.features.some((f) => /^bewitching magic$/i.test(f.name));
}

// ---- Spell damage type ----

/**
 * The damage types a feature lets this spell switch to: Psychic (Great Old One's Psychic Spells, any
 * damaging Warlock spell), Necrotic (Undead's Grave Touched, once per turn), Psychic or Radiant (Silverquill).
 */
export function spellDamageTypeChoices(c: Features, spell: Pick<Spell, 'classId'>, numbers: { kind: string; type?: DamageType }[]): DamageType[] {
  const types = numbers.filter((n) => n.kind === 'damage').map((n) => n.type);
  if (!types.length) return [];
  const warlockSpell = !spell.classId || /^warlock/.test(spell.classId);
  const out: DamageType[] = [];
  if (warlockSpell && c.features.some((f) => /^psychic spells$/i.test(f.name) && /Psychic damage instead/i.test(f.description ?? ''))) out.push('psychic');
  if (c.features.some((f) => /change a damaging spell's type to Necrotic/i.test(f.description ?? ''))) out.push('necrotic');
  // Infusion of Eloquence (Mage of Silverquill): Psychic or Radiant.
  if (c.features.some((f) => /change its damage to Psychic or Radiant/i.test(f.description ?? ''))) out.push(...(['psychic', 'radiant'] as DamageType[]).filter((x) => !out.includes(x)));
  // Nothing to switch when every damage part already has that type.
  return out.filter((x) => types.some((t) => t !== x));
}

/** The spell's damage numbers with their type switched (Psychic Spells), healing and the rest unchanged. */
export function spellNumbersAs<N extends { kind: string; type?: DamageType }>(numbers: N[], type: DamageType | undefined): N[] {
  return type ? numbers.map((n) => (n.kind === 'damage' ? { ...n, type } : n)) : numbers;
}

// ---- Effects ----

/** Every damage type but Force (Fiendish Resilience). */
const ALL_BUT_FORCE: DamageType[] = ['acid', 'bludgeoning', 'cold', 'fire', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];

type EffectBody = Omit<ActiveEffect, 'id' | 'name' | 'source' | 'spellId' | 'concentration'>;

/** Warlock feature effects (switched on from the Features tab), by effect key. */
const TWO_MINDS = (): EffectBody => ({ notes: ['twoMinds'], lasts: 'short' });
// 2014 One with Shadows: an action in Dim Light or Darkness makes you Invisible (2024 casts Invisibility instead).
const ONE_WITH_SHADOWS = ({ legacy }: { legacy: boolean }): EffectBody | undefined =>
  legacy ? { mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['shadowsInvisible'], lasts: 'short' } : undefined;

export const WARLOCK_EFFECTS: Record<string, (x: { legacy: boolean; c: Character }) => EffectBody | undefined> = {
  // Primordial (UA): inside your node, +CHA modifier (min 1) AC.
  'elemental-haven-in-your-node': ({ c }) => ({ mods: [{ target: 'ac', value: Math.max(1, abilityModifier(c.abilities.cha)) }], notes: ['elementalNode'], lasts: 'short' }),
  // Gaze of Two Minds: perceiving through a willing creature's senses.
  'gaze-of-two-minds': TWO_MINDS,
  'eldritch-invocations-gaze-of-two-minds': TWO_MINDS,
  'one-with-shadows': ONE_WITH_SHADOWS,
  'eldritch-invocations-one-with-shadows': ONE_WITH_SHADOWS,
  // Steps of the Fey, Disappearing Step (2024 Archfey): Invisible until your next turn starts or you attack, deal damage or cast.
  'steps-of-the-fey-disappearing-step': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['feyInvisible'], lasts: 'short' }),
  // Resistance to one type (not Force) picked after each rest, kept until changed.
  'fiendish-resilience': () => ({ pickResistance: ALL_BUT_FORCE, lasts: 'untilEnded' }),
  // The linked creature has Disadvantage on attacks against you; you have Advantage on attacks against it.
  'clairvoyant-combatant': () => ({ mods: [{ target: 'attack', value: 0, advantage: true, vs: 'marked' }], notes: ['attackersDisadvantage'] }),
  // Vestige Power: within 30 feet of your vestige, Resistance to its damage type (Radiant, Fire or Necrotic).
  'vestige-power': ({ c }) => ({ resistances: [VESTIGE_DAMAGE[vestigeType(c)]], lasts: 'untilEnded' }),
};
