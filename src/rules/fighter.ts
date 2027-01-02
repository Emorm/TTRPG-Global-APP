/**
 * Fighter rules the content can't say by itself (2024 and 2014, with the archetypes of the extended
 * books and playtests). Pure functions.
 *
 * In brief:
 * - Extra Attack: how many attacks one Attack action makes (2, 3 with Two Extra Attacks, 4 with Three
 *   Extra Attacks; any class's Extra Attack counts, they don't add up). War Magic reminders go with it.
 * - Studied Attacks (2024 Fighter 13): after a miss, Advantage on the next attack against that target.
 * - Tactical Master (2024 Fighter 9): a mastered weapon's property can be Push, Sap or Slow instead.
 * - Features set off by using another one ("When you use Action Surge…": Arcane Charge, Tactical
 *   Shift on Second Wind, Rallying Cry, Inspiring Surge) are named when that one is used.
 * - Heroic Warrior (Champion 10): Heroic Inspiration at the start of your turn if you lack it.
 * - Survivor (Champion 18, Defy Death): Advantage on Death Saving Throws, and 18–20 counts as a 20.
 * - Effects: Giant's Might (Large, Advantage on STR checks and saves), Fighting Spirit (Advantage on
 *   weapon attacks and Temporary HP), Frost Rune (+2 to STR and CON checks and saves), Hill Rune
 *   (Resistance to Bludgeoning, Piercing and Slashing), Bulwark of Force (Half Cover).
 */
import type { EffectBody } from './effects';
import type { Attack, Character, Feature } from './types';

/** The character's Fighter level (2024 or 2014 Fighter), or 0. */
export function fighterLevel(c: Pick<Character, 'classes' | 'className' | 'level'>): number {
  const own = (c.classes ?? []).filter((x) => x.classId === 'fighter' || x.classId === 'fighter-2014').reduce((n, x) => n + x.level, 0);
  return own || (/fighter/i.test(c.className ?? '') ? c.level : 0);
}

const named = (c: Pick<Character, 'features'>, re: RegExp) => c.features.some((f) => re.test(f.name));

/**
 * Attacks one Attack action makes: 4 with Three Extra Attacks (2014: Extra Attack (3)), 3 with Two
 * Extra Attacks (Extra Attack (2)), 2 with any Extra Attack, otherwise 1.
 */
export function attacksPerAction(c: Pick<Character, 'features'>): number {
  if (named(c, /^(?:Three Extra Attacks|Extra Attack \(3\))$/i)) return 4;
  if (named(c, /^(?:Two Extra Attacks|Extra Attack \(2\))$/i)) return 3;
  if (named(c, /^Extra Attack$/i)) return 2;
  return 1;
}

/** Reminders shown with the attack count (keys under `fighter.notes`). */
export type AttackActionNote = 'warMagic' | 'improvedWarMagic';

/** War Magic (2024 Eldritch Knight 7): one attack can be a cantrip; Improved War Magic (18): two can be a level 1–2 spell. */
export function attackActionNotes(c: Pick<Character, 'features'>): AttackActionNote[] {
  const out: AttackActionNote[] = [];
  // The 2014 War Magic is a Bonus Action attack after a cantrip: it shows with the Bonus Actions instead.
  const replaces = (name: string) => c.features.some((f) => f.name === name && /\breplace\b/i.test(f.description ?? ''));
  if (replaces('Improved War Magic')) out.push('improvedWarMagic');
  else if (replaces('War Magic')) out.push('warMagic');
  return out;
}

/** What the sheet reminds you of after a missed attack (keys under `fighter.afterMiss`). */
export type MissNote = 'studiedAttacks' | 'precisionAttack' | 'curvingShot';

export function afterMissNotes(c: Pick<Character, 'features'>, attack: Pick<Attack, 'id' | 'notes'>): MissNote[] {
  // A Wild Shape form's attacks ('b:form:', see items.ts; not imported, effects.ts loads this file).
  if (attack.id.startsWith('b:form:')) return [];
  const out: MissNote[] = [];
  if (named(c, /^Studied Attacks$/)) out.push('studiedAttacks');
  // Precision Attack (Battle Master maneuver): add a Superiority Die to the missed roll.
  if (named(c, /(?:^|: )Precision Attack$/)) out.push('precisionAttack');
  // Curving Shot (Arcane Archer): reroll a missed Ammunition attack against another target.
  if (named(c, /^Curving Shot$/) && /Ammunition/i.test(attack.notes ?? '')) out.push('curvingShot');
  return out;
}

/** After a Critical Hit: Remarkable Athlete (2024 Champion) lets you move half your Speed. */
export function afterCritNotes(c: Pick<Character, 'features'>): 'remarkableAthlete'[] {
  return c.features.some((f) => f.name === 'Remarkable Athlete' && /Critical Hit/i.test(f.description ?? '')) ? ['remarkableAthlete'] : [];
}

export type MasteryKind = NonNullable<Attack['mastery']>['kind'];

/** Tactical Master (2024 Fighter 9): Push, Sap or Slow in place of a mastered weapon's own property. */
export function masteryOptions(c: Pick<Character, 'features'>, attack: Pick<Attack, 'mastery'>): MasteryKind[] {
  const own = attack.mastery?.kind;
  if (!own || !named(c, /^Tactical Master$/)) return [];
  return (['push', 'sap', 'slow'] as MasteryKind[]).filter((k) => k !== own);
}

/** The row with another mastery property for this attack (Tactical Master); the DC stays the weapon's. */
export function withMastery<A extends Pick<Attack, 'mastery'>>(attack: A, kind: MasteryKind | undefined): A {
  if (!kind || !attack.mastery || attack.mastery.kind === kind) return attack;
  return { ...attack, mastery: { ...attack.mastery, kind } };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Features that go off when this one is used: "When you use Action Surge, …" (Arcane Charge,
 * Inspiring Surge, Rallying Surge), "Whenever you activate Second Wind, …" (Tactical Shift, Group
 * Recovery, Rallying Cry). Only features of the character's own.
 */
export function triggeredBy(c: Pick<Character, 'features'>, f: Pick<Feature, 'id' | 'name'>): Feature[] {
  const name = f.name.replace(/\s*\(2014\)$/, '');
  const re = new RegExp(`\\bwhen(?:ever)? you (?:use|activate) (?:your )?${escape(name)}\\b`, 'i');
  return c.features.filter((x) => x.id !== f.id && re.test(x.description ?? ''));
}

/** Defy Death (2024 Champion 18): a Death Saving Throw of 18 or higher counts as a 20. */
export function deathSaveCritOn(c: Pick<Character, 'features'>): number {
  return c.features.some((f) => /\bDefy Death\b/.test(f.description ?? '') && /\b18\b/.test(f.description ?? '')) ? 18 : 20;
}

/** Heroic Warrior (Champion 10): a feature that hands out Heroic Inspiration at the start of your turn. */
export const givesHeroicInspiration = (f: Pick<Feature, 'name' | 'description'>): boolean =>
  f.name === 'Heroic Warrior' && /\bHeroic Inspiration\b/.test(f.description ?? '');

/** Take Heroic Inspiration (Heroic Warrior); unchanged when you already have it. */
export function gainHeroicInspiration(c: Character): Character {
  return c.heroicInspiration ? c : { ...c, heroicInspiration: true, updatedAt: Date.now() };
}

/** Half Cover: +2 AC and Dexterity saving throws. */
const HALF_COVER: EffectBody = { mods: [{ target: 'ac', value: 2 }, { target: 'save', value: 2, ability: 'dex' }], notes: ['halfCover'] };

/**
 * Fighting Spirit (Samurai): Advantage on weapon attack rolls and 5 Temporary HP (10 at Fighter level
 * 10, 15 at 15). The playtest version gives Resistance to Bludgeoning, Piercing and Slashing instead.
 */
const fightingSpirit = (c: Character): EffectBody => {
  const text = c.features.find((x) => x.name === 'Fighting Spirit')?.description ?? '';
  const lvl = fighterLevel(c) || c.level;
  const tempHp = /Temporary H/i.test(text) ? (/\b10 at\b/.test(text) ? (lvl >= 15 ? 15 : lvl >= 10 ? 10 : 5) : 5) : undefined;
  return {
    mods: [{ target: 'attack', value: 0, advantage: true }],
    ...(tempHp ? { tempHp } : {}),
    ...(/Resistance to Bludgeoning/i.test(text) ? { resistances: ['bludgeoning', 'piercing', 'slashing'] as EffectBody['resistances'] } : {}),
    lasts: 'short',
  };
};

/** Rune Knight runes are picked in four features ("Rune Carver: Frost Rune", "Master of Runes: Frost Rune"…). */
const RUNE_PARENTS = ['rune-carver', 'runic-shield', 'great-stature', 'master-of-runes'];
const runeEffects = (rune: string, body: () => EffectBody) => Object.fromEntries([rune, ...RUNE_PARENTS.map((p) => `${p}-${rune}`)].map((k) => [k, body]));

/** Effects of Fighter features, by effect key (the feature's name made into a key). */
export const FIGHTER_EFFECTS: Record<string, (x: { legacy: boolean; c: Character }) => EffectBody | undefined> = {
  // Rune Knight: Large (Huge with Runic Juggernaut, when there is room), Advantage on STR checks and saves; the once-a-turn die is on the attack rows.
  'giants-might': ({ c }) => ({
    size: c.features.some((f) => f.name === 'Runic Juggernaut') ? 'Huge' : 'Large',
    mods: [{ target: 'check', value: 0, ability: 'str', advantage: true }, { target: 'save', value: 0, ability: 'str', advantage: true }],
    notes: ['enlarged'],
  }),
  // Rune Knight (playtest): the same, Large only.
  'giant-might': () => ({ size: 'Large', mods: [{ target: 'check', value: 0, ability: 'str', advantage: true }, { target: 'save', value: 0, ability: 'str', advantage: true }], notes: ['enlarged'] }),
  // Samurai: Advantage on weapon attack rolls this turn and Temporary Hit Points.
  'fighting-spirit': ({ c }) => fightingSpirit(c),
  // Rune Knight runes, invoked: Frost (+2 to STR and CON checks and saves, 10 minutes), Hill (Resistance to B/P/S, 1 minute).
  ...runeEffects('frost-rune', () => ({ mods: [{ target: 'check', value: 2, ability: ['str', 'con'] }, { target: 'save', value: 2, ability: ['str', 'con'] }] })),
  ...runeEffects('hill-rune', () => ({ resistances: ['bludgeoning', 'piercing', 'slashing'] })),
  // Psi Warrior: Half Cover for 1 minute.
  'bulwark-of-force': () => HALF_COVER,
  // Hell Knight: after each rest pick Cold, Fire or Necrotic to resist (switch it on in Heavy armor or with a Shield).
  'infernal-equipment': () => ({ pickResistance: ['cold', 'fire', 'necrotic'] }),
  // Knight (playtest): +1 AC in heavy armor (switch it on while wearing it).
  'defenders-blade': () => ({ mods: [{ target: 'ac', value: 1, when: 'armor' }], lasts: 'untilEnded' }),
  // Arcane Archer (second playtest): the magic arrow has +1 to attack and damage. The 2014 one only counts as magical.
  'magic-arrow': ({ c }) =>
    c.features.some((f) => f.name === 'Magic Arrow' && /\+1 to attack/.test(f.description ?? ''))
      ? { mods: [{ target: 'attack', value: 1, weapon: 'ranged' }, { target: 'damage', value: 1, weapon: 'ranged' }], endsOnAttack: true }
      : undefined,
};
