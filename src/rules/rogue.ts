/**
 * Rogue rules the content can't say by itself (2024, 2014 with Tasha's Steady Aim, the subclasses of
 * the extended books and the playtests). Pure functions; the sheet calls them.
 *
 * In brief:
 * - Rogue level: Sneak Attack dice follow it (the class table), not the character level.
 * - Cunning Strike (2024 Rogue 5): give up Sneak Attack dice for effects that force a save against
 *   DC 8 + DEX + PB. Devious Strikes (14) adds three options, Improved Cunning Strike (11) allows two.
 *   Subclasses add their own (Supreme Sneak, Strike Fear, Panache, Dashing Strikes, Backstab, Subtle
 *   Manipulator, Magical Sabotage); Envenom Weapons adds 2d6 Poison to Poison.
 * - Hit extras tied to Sneak Attack: Assassinate's damage equal to the Rogue level and Death Strike's
 *   save in the first round, Empower Sneak Attack's Force dice, Rend Mind and Terrifying Blade on a
 *   Psychic Blade. Dread Incarnate treats Sneak Attack 1s and 2s as 3s.
 * - Attack rows the Rogue makes without a weapon: Psychic Blades (Soulknife) and Bolts from the Grave.
 * - Attack roll reminders: Fancy Footwork, Rakish Audacity, Backstab, Master Duelist, Sudden Strike,
 *   Ambush Master, Insightful Fighting.
 * - Buttons for the rest (rogueButtons): Cunning Action, skill checks a feature calls for (Fast Hands,
 *   Eye for Detail…), jump distances, Thief's Reflexes' second Initiative, Psionic dice spent only on a
 *   success, the playtest Psionic Talent die, soul trinkets, picked proficiencies (Whispers of the Dead).
 * - Effects: Steady Aim, Assassinate, Psychic Veil, Ghost Walk, Elegant Maneuver and others.
 */
import { abilityModifier, pbOf } from './abilities';
import { rollDie, type Rng } from './dice';
import type { EffectBody } from './effects';
import { featureSaveDc } from './featureDc';
import type { Ability, ActiveEffect, Attack, Character, Feature, Skill } from './types';

type Features = Pick<Character, 'features'>;

/** The character's Rogue level (2024 or 2014 Rogue), or 0. */
export function rogueLevel(c: Pick<Character, 'classes' | 'className' | 'level'>): number {
  const own = (c.classes ?? []).filter((x) => /^rogue(?:$|-)/.test(x.classId)).reduce((n, x) => n + x.level, 0);
  return own || (/rogue/i.test(c.className ?? '') ? c.level : 0);
}

const find = (c: Features, name: string) => c.features.find((f) => f.name === name);
const has = (c: Features, name: string) => c.features.some((f) => f.name === name);
const text = (c: Features, name: string) => find(c, name)?.description ?? '';

/** The Sneak Attack dice the character rolls now ('5d6'), from the feature's roll; undefined without it. */
export function sneakAttackDice(c: Features): string | undefined {
  return find(c, 'Sneak Attack')?.roll?.dice;
}

const diceCount = (dice: string | undefined): number => Number(/^(\d+)d\d+$/.exec(dice ?? '')?.[1] ?? 0);

// ---- Cunning Strike ----

export const CUNNING_KEYS = [
  'poison',
  'trip',
  'withdraw',
  'daze',
  'knockOut',
  'obscure',
  'stealthAttack',
  'terrify',
  'goad',
  'awe',
  'invigorate',
  'parry',
  'betrayal',
  'confound',
  'susceptibility',
  'disrupt',
  'stealResistance',
] as const;
export type CunningKey = (typeof CUNNING_KEYS)[number];

export interface CunningOption {
  key: CunningKey;
  /** Sneak Attack dice given up. */
  cost: number;
  /** The save the target makes, if any. */
  save?: Ability;
  dc?: number;
  /** The feature that gives it. */
  from: string;
  /** Poison needs a Poisoner's Kit on you. */
  missingKit?: boolean;
}

/** Options by feature: the 2024 class, then each subclass that adds some (checked by its text). */
const OPTION_SOURCES: { feature: string; test?: RegExp; options: Omit<CunningOption, 'dc' | 'from'>[] }[] = [
  { feature: 'Cunning Strike', test: /Sneak Attack dice/i, options: [{ key: 'poison', cost: 1, save: 'con' }, { key: 'trip', cost: 1, save: 'dex' }, { key: 'withdraw', cost: 1 }] },
  { feature: 'Devious Strikes', options: [{ key: 'daze', cost: 2, save: 'con' }, { key: 'knockOut', cost: 6, save: 'con' }, { key: 'obscure', cost: 3, save: 'dex' }] },
  { feature: 'Supreme Sneak', test: /Cunning Strike/i, options: [{ key: 'stealthAttack', cost: 1 }] },
  { feature: 'Strike Fear', options: [{ key: 'terrify', cost: 1, save: 'wis' }] },
  { feature: 'Panache', test: /Cunning Strike/i, options: [{ key: 'goad', cost: 1, save: 'wis' }, { key: 'awe', cost: 3, save: 'wis' }] },
  { feature: 'Dashing Strikes', options: [{ key: 'invigorate', cost: 2 }, { key: 'parry', cost: 2 }] },
  { feature: 'Backstab', test: /Cunning Strike/i, options: [{ key: 'betrayal', cost: 4 }] },
  { feature: 'Subtle Manipulator', options: [{ key: 'confound', cost: 5, save: 'wis' }] },
  { feature: 'Magical Sabotage', options: [{ key: 'susceptibility', cost: 2 }, { key: 'disrupt', cost: 3, save: 'int' }, { key: 'stealResistance', cost: 2 }] },
];

/** Whether the character carries a Poisoner's Kit (Cunning Strike's Poison needs one). */
export const hasPoisonersKit = (c: Pick<Character, 'inventory'>): boolean => c.inventory.some((i) => /poisoner['’]s kit/i.test(i.name));

/** The Cunning Strike DC: 8 + DEX modifier + Proficiency Bonus (the feature's own, items included). */
export function cunningStrikeDc(c: Character): number {
  const f = find(c, 'Cunning Strike');
  return (f && featureSaveDc(c, f)?.dc) || 8 + abilityModifier(c.abilities.dex) + pbOf(c);
}

/**
 * Every Cunning Strike option the character has. The three base options come with the 2024 Cunning
 * Strike; a 2024 subclass's options on a 2014 Rogue (who lacks Cunning Strike) still work with Sneak
 * Attack, at the same DC.
 */
export function cunningStrikeOptions(c: Character): CunningOption[] {
  if (!has(c, 'Sneak Attack')) return [];
  const dc = cunningStrikeDc(c);
  // Subtle Manipulator's Confound uses your spell save DC (the House Insignia casts with CHA).
  const insigniaDc = 8 + pbOf(c) + abilityModifier(c.abilities.cha);
  const kit = hasPoisonersKit(c);
  const out: CunningOption[] = [];
  for (const s of OPTION_SOURCES) {
    const f = find(c, s.feature);
    if (!f || (s.test && !s.test.test(f.description))) continue;
    for (const o of s.options) out.push({ ...o, from: f.name, ...(o.save ? { dc: o.key === 'confound' ? insigniaDc : dc } : {}), ...(o.key === 'poison' && !kit ? { missingKit: true } : {}) });
  }
  return out;
}

/** How many Cunning Strike effects one Sneak Attack can carry: two with Improved Cunning Strike. */
export const cunningStrikeMax = (c: Features): number => (has(c, 'Improved Cunning Strike') ? 2 : 1);

/** Pick or drop an option; a pick past the maximum drops the oldest one. */
export function toggleCunning(picks: CunningKey[], key: CunningKey, max: number): CunningKey[] {
  if (picks.includes(key)) return picks.filter((k) => k !== key);
  return [...picks, key].slice(-max);
}

/** What a Cunning Strike adds to the report: the option, its save, and dice it rolls (Envenom Weapons, Parrying Stance). */
export interface CunningLine {
  key: CunningKey;
  save?: Ability;
  dc?: number;
  /** Rolled with it: Envenom Weapons' 2d6 Poison on a failed save, Parrying Stance's 1d6 to AC. */
  roll?: { what: 'envenom' | 'parry'; total: number; dice: string };
  /** Versatile Trickster (2024): Trip can also hit a creature next to the spectral hand. */
  versatile?: boolean;
}

/** A hit extra's name and dice, as the attack row knows it (attacks.ts HitExtra). */
interface SneakExtra {
  name: string;
  dice: string;
}

const rollSum = (count: number, sides: number, rng: Rng) => Array.from({ length: count }, () => rollDie(sides, rng)).reduce((a, b) => a + b, 0);

/**
 * Apply the picked options to the extras rolled on a hit: the Sneak Attack loses the dice they cost
 * (all of them leaves no Sneak Attack roll), and each option comes back as a line. Options that cost
 * more dice than are left, or that aren't the character's, are skipped.
 */
export function applyCunningStrike<X extends SneakExtra>(c: Character, extras: X[], picks: CunningKey[], rng: Rng = Math.random): { extras: X[]; lines: CunningLine[] } {
  const sneak = extras.find((x) => x.name === 'Sneak Attack');
  if (!sneak || !picks.length) return { extras, lines: [] };
  const all = cunningStrikeOptions(c);
  const m = /^(\d+)d(\d+)$/.exec(sneak.dice);
  let left = m ? Number(m[1]) : 0;
  const lines: CunningLine[] = [];
  for (const key of picks.slice(0, cunningStrikeMax(c))) {
    const o = all.find((x) => x.key === key);
    if (!o || o.cost > left) continue;
    left -= o.cost;
    const line: CunningLine = { key, ...(o.save ? { save: o.save, dc: o.dc } : {}) };
    if (key === 'poison' && has(c, 'Envenom Weapons')) line.roll = { what: 'envenom', total: rollSum(2, 6, rng), dice: '2d6' };
    if (key === 'parry') line.roll = { what: 'parry', total: rollDie(6, rng), dice: '1d6' };
    if (key === 'trip' && c.features.some((f) => f.name === 'Versatile Trickster' && /Trip/i.test(f.description))) line.versatile = true;
    lines.push(line);
  }
  if (!lines.length || !m) return { extras, lines };
  const next = left > 0 ? extras.map((x) => (x === sneak ? { ...x, dice: `${left}d${m[2]}` } : x)) : extras.filter((x) => x !== sneak);
  return { extras: next, lines };
}

// ---- Hit extras tied to Sneak Attack or a Psychic Blade ----

/** Dread Incarnate (Scion of the Three 17): Sneak Attack dice of 1 or 2 count as 3. */
export const sneakAttackMinDie = (c: Features): number | undefined => (c.features.some((f) => f.name === 'Dread Incarnate' && /treat any 1 or 2 as a 3/i.test(f.description)) ? 3 : undefined);

/** An effect with this key is on (the key of a feature name: 'assassinate'). */
const effectNamed = (c: Pick<Character, 'effects'>, name: string) => (c.effects ?? []).find((e) => e.name === name);

/** The attack row is a Psychic Blade (Soulknife). */
export const isPsychicBlade = (attack: Pick<Attack, 'id'>): boolean => attack.id.startsWith('b:weapon:rogue:psychic-blade');

export interface RogueHitExtra {
  featureId: string;
  name: string;
  dice: string;
  label?: string;
  rider?: string;
  oncePerTurn: boolean;
  spends: boolean;
  payerId?: string;
  left?: number;
  dc?: number;
}

/**
 * Extras the Rogue adds on a hit that need more than the content can say: they follow Sneak Attack
 * (offered only when it is) or a Psychic Blade. `sneakOffered`: the row offers Sneak Attack.
 */
export function rogueHitExtras(c: Character, attack: Pick<Attack, 'id'>, sneakOffered: boolean): RogueHitExtra[] {
  const out: RogueHitExtra[] = [];
  const lvl = rogueLevel(c);
  if (sneakOffered) {
    // Assassinate (2024): the first round, extra damage equal to the Rogue level with Sneak Attack.
    const assassinate = effectNamed(c, 'Assassinate');
    const a = find(c, 'Assassinate');
    if (assassinate && a && /equal to your Rogue level/i.test(a.description)) out.push({ featureId: `${a.id}:damage`, name: 'Assassinate', dice: String(lvl || c.level), label: "Weapon's type", oncePerTurn: true, spends: false });
    // Death Strike: in the first round (2024) or against a Surprised creature (2014), CON save or double damage.
    const ds = find(c, 'Death Strike');
    const dc = ds ? featureSaveDc(c, ds)?.dc : undefined;
    if (assassinate && ds && dc) out.push({ featureId: ds.id, name: 'Death Strike', dice: '', rider: `DC ${dc} CON`, oncePerTurn: true, spends: false });
    // Empower Sneak Attack (Magic Stealer): the absorbed spell's level in d6 Force.
    const absorbed = effectNamed(c, 'Empower Sneak Attack');
    const level = Number(absorbed?.options?.find((o) => o.startsWith('level:'))?.slice(6) ?? 0);
    if (absorbed && level > 0) out.push({ featureId: `${absorbed.id}:force`, name: 'Empower Sneak Attack', dice: `${level}d6`, label: 'Force', oncePerTurn: true, spends: false });
    // Sudden Strike (Scout 17): the Bonus Action attack can Sneak Attack a second, different target this turn.
    const sudden = find(c, 'Sudden Strike');
    const dice = sneakAttackDice(c);
    if (sudden && dice) out.push({ featureId: `${sudden.id}:sneak`, name: 'Sudden Strike', dice, label: 'Sneak Attack on another target (Bonus Action attack)', oncePerTurn: true, spends: false });
  }
  if (isPsychicBlade(attack)) {
    // Rend Mind: with Sneak Attack from a Psychic Blade, WIS save or Stunned; one use per Long Rest.
    const rend = c.features.find((f) => f.name === 'Rend Mind' && /Sneak Attack/i.test(f.description) && f.uses);
    const rendDc = rend ? featureSaveDc(c, rend)?.dc : undefined;
    if (rend?.uses && sneakOffered) out.push({ featureId: rend.id, name: 'Rend Mind', dice: '', rider: `${rendDc ? `DC ${rendDc} ` : ''}WIS`, oncePerTurn: true, spends: true, payerId: rend.id, left: rend.uses.max - rend.uses.used });
    // Terrifying Blade (playtest): WIS save or Frightened of you.
    const terror = find(c, 'Terrifying Blade');
    const terrorDc = terror ? featureSaveDc(c, terror)?.dc : undefined;
    if (terror) out.push({ featureId: terror.id, name: 'Terrifying Blade', dice: '', rider: `${terrorDc ? `DC ${terrorDc} ` : ''}WIS`, oncePerTurn: false, spends: false });
  }
  return out;
}

// ---- Attack rows without a weapon ----

export interface RogueAttackSpec {
  key: string;
  name: string;
  dice: string;
  type: string;
  range: string;
  notes: string;
  /** 'finesse': the better of STR and DEX; 'dex': DEX (a spell attack). */
  ability: 'finesse' | 'dex';
  /** No ability modifier on the damage unless it is negative (the Bonus Action blade). */
  noMod?: boolean;
  /** A spell attack: no weapon bonuses. */
  spell?: boolean;
  mastery?: 'vex';
}

/**
 * Psychic Blades (Soulknife, every version) and Bolts from the Grave (The Revived): rows the Attack
 * list shows while the character has the feature. Ids start with 'b:weapon:rogue:'.
 */
export function rogueAttackSpecs(c: Character): RogueAttackSpec[] {
  const out: RogueAttackSpec[] = [];
  const blades = c.features.find((f) => f.name === 'Psychic Blades' && /Psychic Blade|psychic blade/.test(f.description));
  if (blades) {
    const thrown = /\b60\/120\b/.test(blades.description) ? '60/120 ft' : '60 ft';
    const vex = /\bVex\b/.test(blades.description);
    out.push({ key: 'psychic-blade', name: 'Psychic Blade', dice: '1d6', type: 'Psychic', range: thrown, notes: `Finesse, Thrown (${thrown})${vex ? ', Mastery: Vex' : ''}`, ability: 'finesse', ...(vex ? { mastery: 'vex' as const } : {}) });
    out.push({ key: 'psychic-blade:bonus', name: 'Psychic Blade (Bonus Action)', dice: '1d4', type: 'Psychic', range: thrown, notes: `Finesse, Thrown (${thrown}), Bonus Action after a blade attack`, ability: 'finesse' });
  }
  // The first playtest blade: Finesse, Light and Thrown (30/60); a second one in the other hand (Light).
  const blade = find(c, 'Psychic Blade');
  if (blade && /Light/.test(blade.description)) {
    out.push({ key: 'psychic-blade', name: 'Psychic Blade', dice: '1d6', type: 'Psychic', range: '30/60 ft', notes: 'Finesse, Light, Thrown (30/60)', ability: 'finesse' });
    out.push({ key: 'psychic-blade:light', name: 'Psychic Blade (Light)', dice: '1d6', type: 'Psychic', range: '30/60 ft', notes: 'Finesse, Light, Thrown (30/60), Bonus Action', ability: 'finesse', noMod: true });
  }
  const bolts = find(c, 'Bolts from the Grave');
  const sneak = sneakAttackDice(c);
  if (bolts && sneak) out.push({ key: 'bolts-from-the-grave', name: 'Bolts from the Grave', dice: sneak, type: 'Necrotic', range: '30 ft', notes: 'Spell attack after Cunning Action; uses your Sneak Attack this turn', ability: 'dex', spell: true, noMod: true });
  return out;
}

// ---- Attack roll reminders ----

export type RogueAttackNote = 'fancyFootwork' | 'rakishAudacity' | 'backstab' | 'masterDuelist' | 'suddenStrike' | 'ambushMaster' | 'insightful' | 'assassinate2014';

/** Reminders after an attack roll (keys under `rogue.attackNotes`). */
export function rogueAttackNotes(c: Character, attack: Pick<Attack, 'id' | 'notes'>): RogueAttackNote[] {
  if (attack.id.startsWith('b:form:')) return [];
  const melee = !/Ammunition/i.test(attack.notes ?? '') && !attack.id.startsWith('b:weapon:rogue:bolts');
  const out: RogueAttackNote[] = [];
  if (melee && has(c, 'Fancy Footwork')) out.push('fancyFootwork');
  if (melee && has(c, 'Rakish Audacity')) out.push('rakishAudacity');
  if (melee && c.features.some((f) => f.name === 'Backstab' && /Advantage/.test(f.description))) out.push('backstab');
  if (c.features.some((f) => f.name === 'Master Duelist' && /another attack/i.test(f.description))) out.push('masterDuelist');
  if (has(c, 'Sudden Strike')) out.push('suddenStrike');
  if (has(c, 'Ambush Master')) out.push('ambushMaster');
  if (effectNamed(c, 'Insightful Fighting')) out.push('insightful');
  if (effectNamed(c, 'Assassinate') && /Critical Hit/i.test(text(c, 'Assassinate'))) out.push('assassinate2014');
  return out;
}

// ---- Effects ----

/** Steady Aim: Advantage on the next attack roll; Speed 0 until the turn ends (not with Infiltration Expertise, 2024). */
const steadyAim = (c: Character): EffectBody => {
  const keepsSpeed = c.features.some((f) => f.name === 'Infiltration Expertise' && /Steady Aim/i.test(f.description));
  return {
    mods: [{ target: 'attack', value: 0, advantage: true }, ...(keepsSpeed ? [] : [{ target: 'speed' as const, value: -Math.max(0, c.speed) }])],
    notes: [keepsSpeed ? 'steadyAimMove' : 'steadyAim'],
    endsOnAttack: true,
  };
};

/** Invisible from a feature: Advantage on attack rolls; it ends when you attack, deal damage or force a save. */
const INVISIBLE: EffectBody = { mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['invisibleEnds'] };

/** Effects of Rogue features, by effect key (the feature's name made into a key). */
export const ROGUE_EFFECTS: Record<string, (x: { legacy: boolean; c: Character }) => EffectBody | undefined> = {
  'steady-aim': ({ c }) => steadyAim(c),
  // Assassinate: Advantage against creatures that haven't acted yet (first round); the damage (2024) is a hit extra.
  assassinate: ({ c }) => ({ mods: [{ target: 'attack', value: 0, advantage: true }], notes: [/Critical Hit/i.test(text(c, 'Assassinate')) ? 'assassinate2014' : 'assassinate'] }),
  'psychic-veil': () => INVISIBLE,
  'psionic-veil': () => INVISIBLE,
  // Ghost Walk: Fly 10 feet with hover, attacks against you have Disadvantage, through creatures and objects.
  'ghost-walk': () => ({ notes: ['ghostWalk', 'attackersDisadvantage'] }),
  // 2014 Versatile Trickster: Advantage on attacks against a creature next to the spectral hand this turn.
  'versatile-trickster': ({ c }) => (/Advantage on attack rolls/i.test(text(c, 'Versatile Trickster')) ? { mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['versatileTrickster'] } : undefined),
  // Magical Ambush: while Invisible (2024) or hidden (2014), targets of your spells save with Disadvantage this turn.
  'magical-ambush': () => ({ notes: ['magicalAmbush'] }),
  'elegant-maneuver': () => ({ mods: [{ target: 'check', value: 0, skill: 'acrobatics', advantage: true }, { target: 'check', value: 0, skill: 'athletics', advantage: true }], endsOnAttack: false }),
  // Supreme Sneak (2014): Advantage on Stealth if you move no more than half your Speed.
  'supreme-sneak': ({ c }) => (/Advantage on Dexterity \(Stealth\)/i.test(text(c, 'Supreme Sneak')) ? { mods: [{ target: 'check', value: 0, skill: 'stealth', advantage: true }], notes: ['halfSpeed'] } : undefined),
  'steady-eye': () => ({ mods: [{ target: 'check', value: 0, skill: 'perception', advantage: true }, { target: 'check', value: 0, skill: 'investigation', advantage: true }], notes: ['halfSpeed'] }),
  // Insightful Fighting: Sneak Attack against the read creature without Advantage (1 minute); Eye for Weakness adds 3d6.
  'insightful-fighting': () => ({ notes: ['insightfulFighting'] }),
  impostor: () => ({ mods: [{ target: 'check', value: 0, skill: 'deception', advantage: true }] }),
  'silver-tongue': () => ({ notes: ['silverTongue'], lasts: 'untilEnded' }),
};

/** Notes those effects use (keys of `effects.notes`). */
export const ROGUE_EFFECT_NOTES = ['steadyAim', 'steadyAimMove', 'assassinate', 'assassinate2014', 'ghostWalk', 'versatileTrickster', 'magicalAmbush', 'halfSpeed', 'insightfulFighting', 'silverTongue', 'soulTrinkets', 'psionicTelepathy', 'absorbedSpell'] as const;

// ---- Effects started by buttons: picked proficiencies, Psionic Enhancement, soul trinkets, absorbed spells ----

const featureEffectId = (f: Pick<Feature, 'id'>) => `feature:${f.id}`;

/**
 * Whispers of the Dead, Tokens of Past Lives (and the like): proficiency in one skill or tool you lack
 * until you pick another. A skill gets your Proficiency Bonus on its checks while you aren't
 * proficient; a tool joins your trained tools (tools.ts reads 'tool:' options).
 */
export function borrowedSkillEffect(f: Pick<Feature, 'id' | 'name'>, skill: Skill): ActiveEffect {
  return { id: featureEffectId(f), name: f.name, source: f.name, mods: [{ target: 'check', value: 'pb', skill, when: 'notProficient' }], options: [`skill:${skill}`], lasts: 'untilEnded' };
}

/** The same for a tool: it counts as trained while the effect is on. */
export function borrowedToolEffect(f: Pick<Feature, 'id' | 'name'>, tool: string): ActiveEffect {
  return { id: featureEffectId(f), name: f.name, source: f.name, options: [`tool:${tool}`], lasts: 'untilEnded' };
}

/** The tool picked with a borrowed-proficiency feature, if one is on. */
export const borrowedTool = (c: Pick<Character, 'effects'>, f: Pick<Feature, 'id'>): string | undefined =>
  (c.effects ?? []).find((e) => e.id === featureEffectId(f))?.options?.find((o) => o.startsWith('tool:'))?.slice(5);

/** The skill picked with a borrowed-skill feature, if one is on. */
export const borrowedSkill = (c: Pick<Character, 'effects'>, f: Pick<Feature, 'id'>): Skill | undefined =>
  (c.effects ?? []).find((e) => e.id === featureEffectId(f))?.options?.find((o) => o.startsWith('skill:'))?.slice(6) as Skill | undefined;

/** Features whose rest picks a borrowed skill. */
export const borrowsSkill = (f: Pick<Feature, 'name' | 'description'>): boolean =>
  (f.name === 'Whispers of the Dead' || f.name === 'Tokens of Past Lives') && /proficiency/i.test(f.description);

export type EnhancementPick = 'telepathy' | 'speed' | 'hp';

/** Psionic Enhancement (playtest Soulknife): one benefit until the next Long Rest. */
export function enhancementEffect(c: Character, f: Pick<Feature, 'id' | 'name'>, pick: EnhancementPick): ActiveEffect {
  const base = { id: featureEffectId(f), name: f.name, source: f.name, options: [pick], lasts: 'long' as const };
  if (pick === 'speed') return { ...base, mods: [{ target: 'speed', value: 5 }] };
  if (pick === 'hp') return { ...base, maxHp: Math.max(0, abilityModifier(c.abilities.int) + rogueLevel(c)) };
  return { ...base, notes: ['psionicTelepathy'] };
}

/** Most soul trinkets you can hold: 2, 3 at Rogue 13, 4 at 17 (2024 Phantom); the Proficiency Bonus (2014, playtest). */
export function maxTrinkets(c: Character): number {
  const t = text(c, 'Tokens of the Departed');
  if (/up to two soul trinkets/i.test(t)) {
    const lvl = rogueLevel(c);
    return lvl >= 17 ? 4 : lvl >= 13 ? 3 : 2;
  }
  return pbOf(c);
}

/** Soul trinkets carried now (kept on the Tokens of the Departed effect). */
export function trinkets(c: Pick<Character, 'effects' | 'features'>): number {
  const f = find(c, 'Tokens of the Departed');
  const e = f ? (c.effects ?? []).find((x) => x.id === featureEffectId(f)) : undefined;
  return Number(e?.options?.find((o) => o.startsWith('n:'))?.slice(2) ?? 0);
}

/**
 * Set the soul trinkets carried (0 to the most): while you carry one, Advantage on Death Saving Throws
 * and CON saves. None ends the effect.
 */
export function setTrinkets(c: Character, n: number): Character {
  const f = find(c, 'Tokens of the Departed');
  if (!f) return c;
  const id = featureEffectId(f);
  const count = Math.max(0, Math.min(n, maxTrinkets(c)));
  const rest = (c.effects ?? []).filter((e) => e.id !== id);
  if (!count) return { ...c, effects: rest.length ? rest : undefined, updatedAt: Date.now() };
  const e: ActiveEffect = {
    id,
    name: f.name,
    source: f.name,
    options: [`n:${count}`],
    mods: [{ target: 'save', value: 0, ability: 'con', advantage: true }, { target: 'deathSave', value: 0, advantage: true }],
    notes: ['soulTrinkets'],
    lasts: 'untilEnded',
  };
  return { ...c, effects: [...rest, e], updatedAt: Date.now() };
}

/**
 * After a Long Rest: the 2024 Phantom is back up to two soul trinkets; with the 2014 Death's Friend, one
 * appears if you have none.
 */
export function rogueAfterLongRest(c: Character): Character {
  const t = text(c, 'Tokens of the Departed');
  if (!t) return c;
  const n = trinkets(c);
  if (/up to two soul trinkets/i.test(t) && n < 2) return setTrinkets(c, 2);
  if (n === 0 && /end of a Long Rest, one appears/i.test(text(c, "Death's Friend"))) return setTrinkets(c, 1);
  return c;
}

/** After damage with the hit extras rolled: an absorbed spell (Empower Sneak Attack) is used up. */
export function afterHitExtras(c: Character, rolled: string[]): Character {
  if (!rolled.includes('Empower Sneak Attack')) return c;
  const e = effectNamed(c, 'Empower Sneak Attack');
  if (!e) return c;
  const rest = (c.effects ?? []).filter((x) => x !== e);
  return { ...c, effects: rest.length ? rest : undefined, updatedAt: Date.now() };
}

/** Destroy a trinket to use Wails from the Grave without spending a use: the dice, or undefined without a trinket. */
export function wailsWithTrinket(c: Character): { character: Character; dice: string } | undefined {
  const wails = find(c, 'Wails from the Grave');
  if (!wails?.roll?.dice || trinkets(c) < 1) return undefined;
  return { character: setTrinkets(c, trinkets(c) - 1), dice: wails.roll.dice };
}

/** Destroy a trinket to get Ghost Walk's use back; undefined without a trinket or a spent use. */
export function ghostWalkWithTrinket(c: Character): Character | undefined {
  const gw = find(c, 'Ghost Walk');
  if (!gw?.uses || gw.uses.used === 0 || trinkets(c) < 1) return undefined;
  const next = setTrinkets(c, trinkets(c) - 1);
  return { ...next, features: next.features.map((f) => (f.id === gw.id && f.uses ? { ...f, uses: { ...f.uses, used: f.uses.used - 1 } } : f)) };
}

/** Empower Sneak Attack (Magic Stealer): spend a use and keep the absorbed spell's level for the next Sneak Attack. */
export function absorbSpell(c: Character, f: Feature, level: number): Character | undefined {
  const own = c.features.find((x) => x.id === f.id);
  if (!own?.uses || own.uses.used >= own.uses.max || level < 1) return undefined;
  const id = featureEffectId(f);
  const e: ActiveEffect = { id, name: f.name, source: f.name, options: [`level:${Math.min(9, level)}`], notes: ['absorbedSpell'] };
  return {
    ...c,
    features: c.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: x.uses.used + 1 } } : x)),
    effects: [...(c.effects ?? []).filter((x) => x.id !== id), e],
    updatedAt: Date.now(),
  };
}

// ---- Psionic Energy dice spent only on a success, and the playtest Psionic Talent die ----

const psionicPool = (c: Features) => c.features.find((f) => f.name === 'Psionic Power' && f.uses && /Psionic Energy/i.test(f.description));

/** The Psionic Energy die ('1d8'), read from Psionic Power's roll. */
export function psionicDie(c: Features): string | undefined {
  return psionicPool(c)?.roll?.dice;
}

/** Roll a Psionic Energy die without spending it (Psi-Bolstered Knack, Homing Strikes): spent only if it works. */
export function rollPsionicDie(c: Features, rng: Rng = Math.random): number | undefined {
  const m = /^1d(\d+)$/.exec(psionicDie(c) ?? '');
  const pool = psionicPool(c);
  if (!m || !pool?.uses || pool.uses.used >= pool.uses.max) return undefined;
  return rollDie(Number(m[1]), rng);
}

/** Spend `n` Psionic Energy dice; undefined when there are fewer. */
export function spendPsionic(c: Character, n = 1): Character | undefined {
  const pool = psionicPool(c);
  if (!pool?.uses || pool.uses.max - pool.uses.used < n) return undefined;
  return { ...c, features: c.features.map((f) => (f.id === pool.id && f.uses ? { ...f, uses: { ...f.uses, used: f.uses.used + n } } : f)), updatedAt: Date.now() };
}

/** Marks the 2014 Soulknife's die regained since the last rest: an effect any rest ends. */
export const PSIONIC_REGAIN_ID = 'rogue:psionic-regain';

/** The 2014 Soulknife has regained its die this rest already. */
export const psionicRegainUsed = (c: Pick<Character, 'effects'>): boolean => (c.effects ?? []).some((e) => e.id === PSIONIC_REGAIN_ID);

/** Get one spent Psionic Energy die back (2014 Soulknife: a Bonus Action once per Short or Long Rest). */
export function regainPsionic(c: Character): Character | undefined {
  const pool = psionicPool(c);
  if (!pool?.uses || pool.uses.used === 0 || psionicRegainUsed(c)) return undefined;
  const mark: ActiveEffect = { id: PSIONIC_REGAIN_ID, name: `${pool.name}: die regained`, source: pool.name, lasts: 'short' };
  return { ...c, features: c.features.map((f) => (f.id === pool.id && f.uses ? { ...f, uses: { ...f.uses, used: f.uses.used - 1 } } : f)), effects: [...(c.effects ?? []), mark], updatedAt: Date.now() };
}

/** Rend Mind: "spend three Psionic Energy Dice to use it again". */
export function rendMindRegainCost(f: Pick<Feature, 'name' | 'description'>): number | undefined {
  return f.name === 'Rend Mind' && /spend(?:ing)? three Psionic Energy Dice/i.test(f.description) ? 3 : undefined;
}

/** Rend Mind's use back for three Psionic Energy dice. */
export function regainRendMind(c: Character, f: Feature): Character | undefined {
  const own = c.features.find((x) => x.id === f.id);
  const cost = rendMindRegainCost(f);
  if (!cost || !own?.uses || own.uses.used === 0) return undefined;
  const paid = spendPsionic(c, cost);
  if (!paid) return undefined;
  return { ...paid, features: paid.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: x.uses.used - 1 } } : x)) };
}

/** Die sizes a Psionic Talent die moves through. */
const TALENT_SIZES = [4, 6, 8, 10, 12];

const talentFeature = (c: Features) => c.features.find((f) => f.name === 'Psionic Talent' && f.uses);

/**
 * The playtest Psionic Talent die: it starts at d6 (d8 from Rogue 5, d10 at 11, d12 at 17); each step
 * down is a spent use of the feature, and with every use spent the die is gone until a Long Rest.
 */
export function talentDie(c: Character): { sides: number; start: number; gone: boolean } | undefined {
  const f = talentFeature(c);
  if (!f?.uses) return undefined;
  // The die grows with the class that gave it (Psionic Soul Sorcerer levels on a multiclass character).
  const sorc = /^psionic soul/i.test(f.source ?? '');
  const lvl = (sorc ? (c.classes?.length ? (c.classes.find((x) => x.classId === 'sorcerer')?.level ?? 0) : c.level) : rogueLevel(c)) || c.level;
  const start = lvl >= 17 ? 12 : lvl >= 11 ? 10 : lvl >= 5 ? 8 : 6;
  const steps = f.uses.used;
  const idx = TALENT_SIZES.indexOf(start) - steps;
  return { sides: idx >= 0 ? TALENT_SIZES[idx] : 0, start, gone: idx < 0 };
}

const setTalentSteps = (c: Character, steps: number): Character => {
  const f = talentFeature(c);
  if (!f?.uses) return c;
  const used = Math.max(0, Math.min(f.uses.max, steps));
  return { ...c, features: c.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used } } : x)), updatedAt: Date.now() };
};

/** Roll the Psionic Talent die: its highest number shrinks it a size, a 1 grows it back a size (not past the start). */
export function rollTalent(c: Character, rng: Rng = Math.random): { character: Character; roll: number; sides: number; change: 'down' | 'up' | 'same' } | undefined {
  const d = talentDie(c);
  const f = talentFeature(c);
  if (!d || d.gone || !f?.uses) return undefined;
  const roll = rollDie(d.sides, rng);
  if (roll === d.sides) return { character: setTalentSteps(c, f.uses.used + 1), roll, sides: d.sides, change: 'down' };
  if (roll === 1 && f.uses.used > 0) return { character: setTalentSteps(c, f.uses.used - 1), roll, sides: d.sides, change: 'up' };
  return { character: c, roll, sides: d.sides, change: 'same' };
}

/** Shrink the Psionic Talent die one size (Homing Strikes hit, Psychic Teleportation, a second Veil or Rend Mind). */
export function shrinkTalent(c: Character): Character | undefined {
  const d = talentDie(c);
  const f = talentFeature(c);
  if (!d || d.gone || !f?.uses) return undefined;
  return setTalentSteps(c, f.uses.used + 1);
}

/** Psi Replenishment: the die back to its starting size, spending Psi Replenishment's use. */
export function replenishTalent(c: Character, f: Feature): Character | undefined {
  const own = c.features.find((x) => x.id === f.id);
  const d = talentDie(c);
  if (!own?.uses || own.uses.used >= own.uses.max || !d) return undefined;
  const next = setTalentSteps(c, 0);
  return { ...next, features: next.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: x.uses.used + 1 } } : x)) };
}

/** A feature's use back by shrinking the Psionic Talent die (Psionic Veil, the revisited Rend Mind). */
export function regainWithTalent(c: Character, f: Feature): Character | undefined {
  const own = c.features.find((x) => x.id === f.id);
  if (!own?.uses || own.uses.used === 0) return undefined;
  const shrunk = shrinkTalent(c);
  if (!shrunk) return undefined;
  return { ...shrunk, features: shrunk.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: x.uses.used - 1 } } : x)) };
}

/** Features whose use comes back by shrinking the Psionic Talent die. */
export const regainsWithTalent = (f: Pick<Feature, 'description' | 'uses'>): boolean => !!f.uses && /shrink (?:your )?Psionic Talent die one size to use it again/i.test(f.description);

// ---- Buttons ----

/** Reports the sheet works out numbers for (keys under `rogue.report`). */
export type RogueReport =
  | 'dash'
  | 'disengage'
  | 'jump'
  | 'jump2014'
  | 'ignoreRequirements'
  | 'skirmisher'
  | 'suddenStrike'
  | 'help'
  | 'manipulator'
  | 'misdirection'
  | 'etherealJaunt'
  | 'masterDuelist';

export type RogueButton =
  /** Roll a skill check (Fast Hands, Eye for Detail); `minD20`: Ear for Deceit's 8. */
  | { kind: 'skill'; key: string; skill: Skill; minD20?: number }
  /** Report worked-out numbers. */
  | { kind: 'report'; key: RogueReport; values?: Record<string, number> }
  /** Roll a d6 for a magic item's charges (Use Magic Device: a 6 spends none). */
  | { kind: 'charge' }
  /** Spend gold (Infiltration Expertise, 2014: 25 GP for a false identity). */
  | { kind: 'gold'; amount: number }
  /** Roll Initiative and name the second turn at Initiative − 10 (Thief's Reflexes). */
  | { kind: 'secondTurn' }
  /** Roll a Psionic Energy die, spending it only if it works (Psi-Bolstered Knack, Homing Strikes). */
  | { kind: 'psionicTry'; key: 'knack' | 'homing' }
  /** Spend a Psionic Energy die and roll it, × feet (2014 Psychic Teleportation). */
  | { kind: 'psionicTeleport'; per: number }
  /** One Psionic Energy die back (2014 Soulknife). */
  | { kind: 'psionicRegain' }
  /** Rend Mind's use back for three dice. */
  | { kind: 'rendRegain' }
  /** The Psionic Talent die: roll it, shrink it (Soul Blades), restore it (Psi Replenishment), regain a use with it. */
  | { kind: 'talentRoll' }
  | { kind: 'talentShrink'; key: 'homing' | 'teleport'; feet?: number }
  | { kind: 'talentReset' }
  | { kind: 'talentRegain' }
  /** Soul trinkets: the count, and what destroying one buys. */
  | { kind: 'trinkets'; max: number }
  | { kind: 'wailsBoth' }
  /** Pick a borrowed skill (Whispers of the Dead). */
  | { kind: 'borrowSkill' }
  /** Ethereal Jaunt: a teleport into a taken space shunts you, 2 Force damage per foot (taken on the sheet). */
  | { kind: 'shunt' }
  /** Psionic Enhancement's pick until the next Long Rest. */
  | { kind: 'enhancement' }
  /** Empower Sneak Attack: the absorbed spell's level. */
  | { kind: 'absorb'; dc?: number }
  /** Spend another feature's use (Improved Drain Magic: Drain Magic as a Bonus Action; Dread Incarnate: Bloodthirst back). */
  | { kind: 'spendOther'; owner: string; key: 'drainBonus' }
  | { kind: 'regainOther'; owner: string; key: 'bloodthirstRest' }
  /** Elusive: on unless you are Incapacitated. */
  | { kind: 'elusive'; on: boolean }
  /** Cunning Strike's options with their costs and DCs. */
  | { kind: 'cunningList'; options: CunningOption[]; max: number };

const INCAPACITATED = ['incapacitated', 'paralyzed', 'petrified', 'stunned', 'unconscious'] as const;

/** The buttons (and worked-out lines) a Rogue feature shows beside its Use button. Empty for other features. */
export function rogueButtons(c: Character, f: Feature, speed: number): RogueButton[] {
  const d = f.description;
  const dex = abilityModifier(c.abilities.dex);
  switch (f.name) {
    case 'Cunning Action':
      return [{ kind: 'report', key: 'dash', values: { speed } }, { kind: 'report', key: 'disengage' }, { kind: 'skill', key: 'hide', skill: 'stealth' }];
    case 'Cunning Strike':
    case 'Improved Cunning Strike':
    case 'Devious Strikes': {
      const options = cunningStrikeOptions(c);
      return options.length ? [{ kind: 'cunningList', options: f.name === 'Devious Strikes' ? options.filter((o) => o.from === 'Devious Strikes') : options, max: cunningStrikeMax(c) }] : [];
    }
    case 'Elusive':
      return [{ kind: 'elusive', on: !c.conditions.some((x) => (INCAPACITATED as readonly string[]).includes(x)) }];
    case 'Fast Hands':
      return [{ kind: 'skill', key: 'fastHands', skill: 'sleightOfHand' }];
    case 'Mage Hand Legerdemain':
      return [{ kind: 'skill', key: 'legerdemain', skill: 'sleightOfHand' }];
    case 'Second-Story Work':
      // 2024: DEX sets the jump (long jump = DEX score running, high jump 3 + DEX modifier);
      // 2014: running jumps go DEX modifier feet farther.
      return /Dexterity instead of Strength/i.test(d)
        ? [{ kind: 'report', key: 'jump', values: { long: c.abilities.dex, high: Math.max(0, 3 + dex) } }]
        : [{ kind: 'report', key: 'jump2014', values: { long: c.abilities.str + Math.max(0, dex), high: Math.max(0, 3 + abilityModifier(c.abilities.str) + Math.max(0, dex)) } }];
    case 'Use Magic Device':
      return /roll 1d6/i.test(d) ? [{ kind: 'charge' }, { kind: 'skill', key: 'scroll', skill: 'arcana' }] : [{ kind: 'report', key: 'ignoreRequirements' }];
    case "Thief's Reflexes":
      return [{ kind: 'secondTurn' }];
    case 'Infiltration Expertise':
      return /25 GP/i.test(d) ? [{ kind: 'gold', amount: 25 }] : [];
    case 'Psionic Power':
      return psionicPool(c) ? [{ kind: 'psionicTry', key: 'knack' }, ...(/regain one as a Bonus Action/i.test(d) ? [{ kind: 'psionicRegain' as const }] : [])] : [];
    case 'Soul Blades':
      if (/Psionic Talent die/i.test(d)) {
        const t = talentDie(c);
        return [{ kind: 'talentShrink', key: 'homing' }, { kind: 'talentShrink', key: 'teleport', feet: 5 * (t?.sides ?? 0) }];
      }
      return [{ kind: 'psionicTry', key: 'homing' }, ...(/Psychic Teleportation: as a Bonus Action/i.test(d) ? [{ kind: 'psionicTeleport' as const, per: 10 }] : [])];
    case 'Rend Mind':
      return rendMindRegainCost(f) ? [{ kind: 'rendRegain' }] : regainsWithTalent(f) ? [{ kind: 'talentRegain' }] : [];
    case 'Psionic Veil':
      return regainsWithTalent(f) ? [{ kind: 'talentRegain' }] : [];
    case 'Psionic Talent':
      return [{ kind: 'talentRoll' }];
    case 'Psi Replenishment':
      return [{ kind: 'talentReset' }];
    case 'Psionic Enhancement':
      return [{ kind: 'enhancement' }];
    case 'Tokens of the Departed':
      return [{ kind: 'trinkets', max: maxTrinkets(c) }];
    case "Death's Friend":
    case 'Death Knell':
      return [{ kind: 'wailsBoth' }];
    case 'Whispers of the Dead':
    case 'Tokens of Past Lives':
      return borrowsSkill(f) ? [{ kind: 'borrowSkill' }] : [];
    case 'Empower Sneak Attack': {
      const imp = find(c, 'Eldritch Implosion');
      return [{ kind: 'absorb', dc: imp ? featureSaveDc(c, imp)?.dc : undefined }];
    }
    case 'Improved Drain Magic':
      return has(c, 'Drain Magic') ? [{ kind: 'spendOther', owner: 'Drain Magic', key: 'drainBonus' }] : [];
    case 'Dread Incarnate':
      return has(c, 'Bloodthirst') ? [{ kind: 'regainOther', owner: 'Bloodthirst', key: 'bloodthirstRest' }] : [];
    case 'Ear for Deceit':
      return [{ kind: 'skill', key: 'earForDeceit', skill: 'insight', minD20: 8 }];
    case 'Eye for Detail':
      return [{ kind: 'skill', key: 'spot', skill: 'perception' }, { kind: 'skill', key: 'clues', skill: 'investigation' }];
    case 'Insightful Fighting':
      return [{ kind: 'skill', key: 'insightful', skill: 'insight' }];
    case 'Panache':
      return /Persuasion/.test(d) ? [{ kind: 'skill', key: 'panache', skill: 'persuasion' }] : [];
    case 'Soul of Deceit':
      return [{ kind: 'skill', key: 'falseThoughts', skill: 'deception' }];
    case 'Master of Tactics':
      return [{ kind: 'report', key: 'help' }];
    case 'Insightful Manipulator':
      return [{ kind: 'report', key: 'manipulator', values: { int: c.abilities.int, wis: c.abilities.wis, cha: c.abilities.cha, levels: c.level } }];
    case 'Misdirection':
      return [{ kind: 'report', key: 'misdirection' }];
    case 'Skirmisher':
      return [{ kind: 'report', key: 'skirmisher', values: { feet: Math.floor(speed / 2) } }];
    case 'Sudden Strike':
      return [{ kind: 'report', key: 'suddenStrike' }];
    case 'Ethereal Jaunt':
      return [{ kind: 'report', key: 'etherealJaunt' }, { kind: 'shunt' }];
    case 'Master Duelist':
      return /another attack/i.test(d) ? [{ kind: 'report', key: 'masterDuelist' }] : [];
    default:
      return [];
  }
}

/**
 * Use Magic Device (2014 Thief 13): class, species and level requirements on magic items don't apply
 * (items.ts skips them for attunement).
 */
export const ignoresItemRequirements = (c: Features): boolean => c.features.some((f) => f.name === 'Use Magic Device' && /ignore all class, species and level requirements/i.test(f.description));

/** Ethereal Jaunt's shunt: 2 Force damage per foot. */
export const shuntDamage = (feet: number): number => 2 * Math.max(0, feet);

/** Thief's Reflexes: the second turn's Initiative. */
export const secondTurnInitiative = (initiative: number): number => initiative - 10;

/** Use Magic Device (2024): a d6 when a property spends charges; a 6 spends none. */
export const chargeSaved = (roll: number): boolean => roll === 6;

/** Spend gold pieces (Infiltration Expertise); undefined when there aren't enough. */
export function spendGold(c: Character, gp: number): Character | undefined {
  if (c.currency.gp < gp) return undefined;
  return { ...c, currency: { ...c.currency, gp: c.currency.gp - gp }, updatedAt: Date.now() };
}

/** Spend one use of another feature by name; undefined when none is left. */
export function spendNamed(c: Character, name: string): Character | undefined {
  const f = find(c, name);
  if (!f?.uses || f.uses.used >= f.uses.max) return undefined;
  return { ...c, features: c.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: x.uses.used + 1 } } : x)), updatedAt: Date.now() };
}

/** Get one use of another feature back by name; undefined when none is spent. */
export function regainNamed(c: Character, name: string): Character | undefined {
  const f = find(c, name);
  if (!f?.uses || f.uses.used === 0) return undefined;
  return { ...c, features: c.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: x.uses.used - 1 } } : x)), updatedAt: Date.now() };
}

/** Half the Sneak Attack dice, rounded up (Wails from the Grave), for checks. */
export const halfSneakDice = (c: Features): number => Math.ceil(diceCount(sneakAttackDice(c)) / 2);
