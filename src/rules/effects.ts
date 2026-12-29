/**
 * Active effects: spells and features you switch on that change numbers for a while (Mage Armor,
 * Bless, Rage, Bladesong, Pact of the Blade…). Which spells and features have one is known here, by
 * content id or name, so 2014 copies and hand-added spells with the same name work too.
 */
import type { ActiveEffect, Character, Feature, Spell } from './types';

/** What an effect does, without who started it. */
export type EffectBody = Omit<ActiveEffect, 'id' | 'name' | 'source' | 'spellId' | 'concentration'>;

/** Short reminders shown with an effect (keys of `effects.notes` in the strings). */
export const EFFECT_NOTES = [
  'rageAdvantage',
  'bladesongAdvantage',
  'pactWeapon',
  'hasteSpeed',
  'hasteAction',
  'markedTarget',
  'cursedTarget',
  'shieldTurn',
  'guidanceSkill',
  'resistanceType',
  'heroism',
  'protection',
] as const;
export type EffectNote = (typeof EFFECT_NOTES)[number];

/** 'short': ends on any rest (a minute to an hour). 'long': ends on a Long Rest. 'untilEnded': only by hand. */
export type EffectLasts = 'short' | 'long' | 'untilEnded';

interface Ctx {
  /** The 2014 version of the spell. */
  legacy: boolean;
  c: Character;
}

const SPELL_EFFECTS: Record<string, (x: Ctx) => EffectBody> = {
  'mage-armor': () => ({ baseAc: 13, lasts: 'long' }),
  'shield-of-faith': () => ({ mods: [{ target: 'ac', value: 2 }] }),
  bless: () => ({ mods: [{ target: 'attack', value: '1d4' }, { target: 'save', value: '1d4' }] }),
  barkskin: ({ legacy }) => ({ acMin: legacy ? 16 : 17 }),
  longstrider: () => ({ mods: [{ target: 'speed', value: 10 }] }),
  shield: () => ({ mods: [{ target: 'ac', value: 5 }], notes: ['shieldTurn'] }),
  haste: () => ({ mods: [{ target: 'ac', value: 2 }], notes: ['hasteSpeed', 'hasteAction'] }),
  guidance: ({ legacy }) => ({ mods: [{ target: 'check', value: '1d4' }], notes: legacy ? undefined : ['guidanceSkill'] }),
  resistance: ({ legacy }) => (legacy ? { mods: [{ target: 'save', value: '1d4' }] } : { notes: ['resistanceType'] }),
  'divine-favor': () => ({ mods: [{ target: 'damage', value: '1d4' }] }),
  'hunters-mark': ({ c }) => ({ mods: [{ target: 'damage', value: biggerMark(c) ? '1d10' : '1d6' }], notes: ['markedTarget'] }),
  hex: () => ({ mods: [{ target: 'damage', value: '1d6' }], notes: ['cursedTarget'] }),
  heroism: () => ({ notes: ['heroism'] }),
  'protection-from-evil-and-good': () => ({ notes: ['protection'] }),
};

/** Master of the Hunt (Sax) and the 2024 Foe Slayer make the Hunter's Mark die a d10. */
const biggerMark = (c: Character) =>
  c.features.some((f) => { const k = effectKey(f.name); return k === 'master-of-the-hunt' || (k === 'foe-slayer' && !/2014/.test(f.name + f.source)); });

/** Rage damage by Barbarian level (the same in 2014 and 2024). */
const rageDamage = (level: number) => (level >= 16 ? 4 : level >= 9 ? 3 : 2);

const classLevel = (c: Character, name: string) =>
  (c.classes ?? []).filter((k) => k.classId.startsWith(name) || k.name.toLowerCase().startsWith(name)).reduce((n, k) => n + k.level, 0);

const FEATURE_EFFECTS: Record<string, (x: Ctx) => EffectBody> = {
  rage: ({ c }) => ({
    mods: [{ target: 'damage', value: rageDamage(classLevel(c, 'barbarian') || c.level), ability: 'str', weapon: 'melee' }],
    resistances: ['bludgeoning', 'piercing', 'slashing'],
    notes: ['rageAdvantage'],
  }),
  bladesong: () => ({
    mods: [
      { target: 'ac', value: 'mod:int', min: 1 },
      { target: 'speed', value: 10 },
    ],
    notes: ['bladesongAdvantage'],
  }),
  'pact-of-the-blade': () => ({ attackAbility: 'cha', lasts: 'untilEnded', notes: ['pactWeapon'] }),
};

/** "Hunter's Mark (2014)" → 'hunters-mark'. */
export function effectKey(name: string): string {
  return name
    .replace(/\s*\(2014\)\s*$/, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function spellKey(s: Pick<Spell, 'spellId' | 'name'>): { key: string; legacy: boolean } {
  if (s.spellId) return { key: s.spellId.replace(/-2014$/, ''), legacy: s.spellId.endsWith('-2014') };
  return { key: effectKey(s.name), legacy: /\(2014\)\s*$/.test(s.name) };
}

/** The effect this spell turns on for you, if it has one. */
export function spellEffect(c: Character, s: Spell): ActiveEffect | undefined {
  const { key, legacy } = spellKey(s);
  const make = SPELL_EFFECTS[key];
  if (!make) return undefined;
  return { id: `spell:${s.id}`, name: s.name, source: s.name, spellId: s.id, concentration: s.concentration || undefined, ...make({ legacy, c }) };
}

/** The effect this feature turns on, if it has one (Rage, Bladesong, Pact of the Blade). */
export function featureEffect(c: Character, f: Pick<Feature, 'id' | 'name'>): ActiveEffect | undefined {
  const make = FEATURE_EFFECTS[effectKey(f.name)];
  if (!make) return undefined;
  return { id: `feature:${f.id}`, name: f.name, source: f.name, ...make({ legacy: /\(2014\)\s*$/.test(f.name), c }) };
}

export function isActive(c: Character, id: string): boolean {
  return (c.effects ?? []).some((e) => e.id === id);
}

/** Switch an effect on. The same effect again replaces the old one (effects with one name don't stack). */
export function startEffect(c: Character, e: ActiveEffect): Character {
  const rest = (c.effects ?? []).filter((x) => x.id !== e.id && x.name !== e.name);
  return { ...c, effects: [...rest, e], updatedAt: Date.now() };
}

export function endEffect(c: Character, id: string): Character {
  const effects = (c.effects ?? []).filter((e) => e.id !== id);
  return { ...c, effects: effects.length ? effects : undefined, updatedAt: Date.now() };
}

/** Effects that need Concentration end when Concentration on their spell ends. */
export function pruneEffects(c: Character): Character {
  if (!c.effects?.length) return c;
  const keep = c.effects.filter((e) => !e.concentration || !e.spellId || c.concentration?.spellId === e.spellId);
  if (keep.length === c.effects.length) return c;
  return { ...c, effects: keep.length ? keep : undefined };
}

/** A rest ends short effects; a Long Rest also ends long ones (Mage Armor). */
export function endEffectsOnRest(c: Character, rest: 'short' | 'long'): Character {
  if (!c.effects?.length) return c;
  const keep = c.effects.filter((e) => e.lasts === 'untilEnded' || (rest === 'short' && e.lasts === 'long'));
  return { ...c, effects: keep.length ? keep : undefined };
}
