/**
 * Ranger rules the content can't say by itself (2024, 2014 with Tasha's options, the Remastered
 * optional features by Sax, and the subclasses of the extended books). Pure functions.
 *
 * In brief:
 * - Hunter's Mark is on when you concentrate on it or its effect runs (a Favored Enemy (Remastered)
 *   cast without Concentration). Its die is a d10 with Foe Slayer (2024) or Master of the Hunt.
 * - Relentless Hunter (2024 Ranger 13): taking damage asks for no Concentration save on Hunter's Mark.
 * - Short Rest: Tireless (every version) lowers Exhaustion by 1; Tireless (Remastered) also gives
 *   back one spent Favored Enemy use.
 * - Hunter's Rime (Winter Walker): Temporary Hit Points when you cast Hunter's Mark.
 * - Attack action reminders: Master of the Hunt's extra attack against the marked creature, Horde
 *   Breaker's extra attack against a creature next to the target.
 * - Effects: Nature's Veil and Hide in Plain Sight (Remastered) make you Invisible; Hide in Plain Sight
 *   (2014) gives +10 to Stealth; Wrath of the Wild (Hollow Warden) +1 AC (+2 from Ranger level 11);
 *   Frozen Haunt (Winter Walker) a reminder of its immunities and aura.
 */
import type { EffectBody } from './effects';
import type { Character, Spell } from './types';

/** The character's Ranger level (2024, 2014 or the 2014 playtest Ranger), or 0. */
export function rangerClassLevel(c: Pick<Character, 'classes' | 'className' | 'level'>): number {
  const own = (c.classes ?? []).filter((x) => /^ranger(?:$|-)/.test(x.classId)).reduce((n, x) => n + x.level, 0);
  return own || (/ranger/i.test(c.className ?? '') ? c.level : 0);
}

/** 'Hunter’s Mark (2014)' → 'hunters-mark'. (effects.ts has the same; not imported, it loads this file.) */
const keyOf = (name: string) =>
  name
    .replace(/\s*\(2014\)\s*$/, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const isMarkId = (id: string | undefined) => id?.replace(/-2014$/, '') === 'hunters-mark';

/** The content id of a sheet spell id, or of a spell cast from an item ('item:<item>:<spell>'). */
const contentIdOf = (c: Pick<Character, 'spells'>, id: string) => c.spells.find((x) => x.id === id)?.spellId ?? id.split(':').pop();

/** Hunter's Mark is on: you concentrate on it, or its effect runs (cast without Concentration). */
export function huntersMarkActive(c: Pick<Character, 'concentration' | 'effects' | 'spells'>): boolean {
  const conc = c.concentration?.spellId;
  if (conc && isMarkId(contentIdOf(c, conc))) return true;
  return (c.effects ?? []).some((e) => (e.spellId ? isMarkId(contentIdOf(c, e.spellId)) : false) || keyOf(e.name) === 'hunters-mark');
}

/** Foe Slayer (2024 Ranger 20) and Master of the Hunt (Remastered) make the Hunter's Mark die a d10. */
export function huntersMarkDie(c: Pick<Character, 'features'>): '1d6' | '1d10' {
  const bigger = c.features.some((f) => {
    const k = keyOf(f.name);
    return k === 'master-of-the-hunt' || (k === 'foe-slayer' && !/2014/.test(f.name + f.source) && /\bd10\b/.test(f.description ?? ''));
  });
  return bigger ? '1d10' : '1d6';
}

/** Relentless Hunter (2024): damage can't break Concentration on Hunter's Mark, so no save is asked. */
export function keepsConcentrationOnDamage(c: Pick<Character, 'concentration' | 'features' | 'spells'>): boolean {
  const conc = c.concentration?.spellId;
  if (!conc || !isMarkId(contentIdOf(c, conc))) return false;
  return c.features.some((f) => /^Relentless Hunter$/.test(f.name) && /Concentration on Hunter's Mark/i.test(f.description ?? ''));
}

/** Tireless (2024, Tasha's Deft Explorer, Remastered): a Short Rest lowers Exhaustion by 1. */
export const dropsExhaustionOnShortRest = (c: Pick<Character, 'features'>): boolean =>
  c.features.some((f) => /\bfinish a Short Rest, your Exhaustion level(?:, if any,)? drops by 1\b/i.test(f.description ?? ''));

/** Tireless (Remastered): a Short Rest gives back one spent Favored Enemy use. Unchanged otherwise. */
export function favoredEnemyAfterShortRest(c: Character): Character {
  if (!c.features.some((f) => /\bregain one spent Favored Enemy use\b/i.test(f.description ?? ''))) return c;
  const fe = c.features.find((f) => /^Favored Enemy\b/.test(f.name) && f.uses && f.uses.used > 0);
  if (!fe?.uses) return c;
  return { ...c, features: c.features.map((f) => (f === fe ? { ...fe, uses: { ...fe.uses!, used: fe.uses!.used - 1 } } : f)) };
}

/** Hunter's Rime (Winter Walker 3): casting Hunter's Mark gives Temporary Hit Points; the dice and the feature. */
export function markCastTempHp(c: Pick<Character, 'features'>, spell: Pick<Spell, 'spellId' | 'name'>): { dice: string; name: string } | undefined {
  if (!isMarkId(spell.spellId) && keyOf(spell.name) !== 'hunters-mark') return undefined;
  const f = c.features.find((x) => x.name === "Hunter's Rime" && x.roll?.kind === 'temp');
  return f?.roll && !/[{}]/.test(f.roll.dice) ? { dice: f.roll.dice, name: f.name } : undefined;
}

/** Reminders with the attack count (keys under `ranger.attackNotes`). */
export type RangerAttackNote = 'masterOfTheHunt' | 'hordeBreaker';

export function rangerAttackNotes(c: Pick<Character, 'features'>): RangerAttackNote[] {
  const out: RangerAttackNote[] = [];
  if (c.features.some((f) => f.name === 'Master of the Hunt')) out.push('masterOfTheHunt');
  if (c.features.some((f) => /(?:^|: )Horde Breaker$/.test(f.name))) out.push('hordeBreaker');
  return out;
}

/** Invisible until your next turn: Advantage on your attack rolls, Disadvantage on those against you. */
const INVISIBLE: EffectBody = { mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['attackersDisadvantage'] };

const text = (c: Character, name: string): string => c.features.find((f) => f.name === name)?.description ?? '';

/** Effects of Ranger features, by effect key (the feature's name made into a key). */
export const RANGER_EFFECTS: Record<string, (x: { legacy: boolean; c: Character }) => EffectBody | undefined> = {
  // 2024 Ranger 14 and Tasha's (2014): Invisible until the end (2014: the start) of your next turn.
  'natures-veil': () => INVISIBLE,
  // Remastered: the official Nature's Veil renamed. 2014: camouflage, +10 to Stealth while you keep still.
  'hide-in-plain-sight': ({ c }) => (/\bInvisible\b/.test(text(c, 'Hide in Plain Sight')) ? INVISIBLE : { mods: [{ target: 'check', value: 10, skill: 'stealth' }], lasts: 'untilEnded' }),
  // Hollow Warden: +1 AC (+2 from Ranger level 11) for 1 minute, with the Unnerving Aura.
  'wrath-of-the-wild': ({ c }) => ({ mods: [{ target: 'ac', value: rangerClassLevel(c) >= 11 ? 2 : 1 }], notes: ['wrathOfTheWild'] }),
  // Winter Walker: the snow form, while Hunter's Mark lasts.
  'frozen-haunt': () => ({ notes: ['frozenHaunt'] }),
};
