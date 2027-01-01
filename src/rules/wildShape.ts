/**
 * Wild Shape and Polymorph: which Beasts a character can turn into, the forms a 2024 Druid knows,
 * and changing shape (spend a use, gain Temporary Hit Points, remember the form) and back.
 *
 * 2024 Druid: level 2 CR 1/4 and no Fly Speed, level 4 CR 1/2, level 8 CR 1 with flying; knows 4/6/8
 * forms; Temporary Hit Points equal to the Druid level. Circle of the Moon: CR up to a third of the
 * Druid level (at least the normal limit), three times the Druid level in Temporary Hit Points, and
 * AC 13 + WIS modifier when that beats the form's.
 * 2014 Druid: any Beast seen, CR 1/4 with no flying or swimming at level 2, CR 1/2 no flying at 4, CR 1
 * at 8; Moon CR 1 from level 2 and a third of the level from 6. The form's Hit Points replace yours.
 * Archdruid (2014, level 20): unlimited uses.
 */
import type { BeastDef } from '../content/types';
import { abilityModifier } from './abilities';
import { ABILITIES, SKILLS, type Ability, type Character, type FormStats, type Skill } from './types';

export interface WildShapeLimits {
  edition: '2024' | '2014';
  druidLevel: number;
  moon: boolean;
  maxCr: number;
  fly: boolean;
  swim: boolean;
  /** 2024: how many forms the Druid knows. 2014 has no limit. */
  knownForms?: number;
  /** 2024: Temporary Hit Points gained on changing shape. */
  tempHp: number;
  /** 2014: the form's Hit Points replace the Druid's. */
  replacesHp: boolean;
  hours: number;
  /** 2024 Circle Forms: the form's AC is at least this (13 + WIS modifier). */
  acFloor?: number;
  /** 2014 Archdruid: Wild Shape costs no use. */
  unlimited?: boolean;
}

export type FormProblem = 'cr' | 'fly' | 'swim' | 'notBeast';

/** CR as printed: 0.125 → "1/8". */
export function formatCr(cr: number): string {
  if (cr === 0.125) return '1/8';
  if (cr === 0.25) return '1/4';
  if (cr === 0.5) return '1/2';
  return String(cr);
}

function druidClass(c: Character) {
  return c.classes?.find((x) => x.classId === 'druid' || x.classId === 'druid-2014');
}

function isMoon(c: Character, classId: string, subclassName?: string): boolean {
  const sub = c.build?.classes.find((x) => x.classId === classId)?.subclassId;
  if (sub) return sub === 'moon' || sub === 'moon-2014';
  return /moon/i.test(subclassName ?? '');
}

export function wildShapeLimits(c: Character): WildShapeLimits | undefined {
  const cls = druidClass(c);
  if (!cls || cls.level < 2) return undefined;
  const lvl = cls.level;
  const moon = isMoon(c, cls.classId, cls.subclass);
  const hours = Math.floor(lvl / 2);
  if (cls.classId === 'druid-2014') {
    const base = lvl >= 8 ? 1 : lvl >= 4 ? 0.5 : 0.25;
    const maxCr = moon ? (lvl >= 6 ? Math.floor(lvl / 3) : 1) : base;
    return { edition: '2014', druidLevel: lvl, moon, maxCr, fly: lvl >= 8, swim: lvl >= 4, tempHp: 0, replacesHp: true, hours, ...(lvl >= 20 ? { unlimited: true } : {}) };
  }
  const base = lvl >= 8 ? 1 : lvl >= 4 ? 0.5 : 0.25;
  const maxCr = moon ? Math.max(base, Math.floor(lvl / 3)) : base;
  const knownForms = lvl >= 8 ? 8 : lvl >= 4 ? 6 : 4;
  return {
    edition: '2024',
    druidLevel: lvl,
    moon,
    maxCr,
    fly: lvl >= 8,
    swim: true,
    knownForms,
    tempHp: moon ? lvl * 3 : lvl,
    replacesHp: false,
    hours,
    ...(moon && lvl >= 3 ? { acFloor: 13 + abilityModifier(c.abilities.wis) } : {}),
  };
}

/** Why the Druid can't take this form (empty = allowed). */
export function wildShapeProblems(b: BeastDef, l: WildShapeLimits): FormProblem[] {
  const out: FormProblem[] = [];
  if (b.type.toLowerCase() !== 'beast') out.push('notBeast');
  if (b.cr > l.maxCr) out.push('cr');
  if (!l.fly && b.speed.fly) out.push('fly');
  if (!l.swim && b.speed.swim) out.push('swim');
  return out;
}

/** Polymorph / True Polymorph: a Beast whose CR is at most the target's CR or level. */
/** Polymorph: a Beast of CR up to the target's level. True Polymorph (`anyCreature`): any creature. */
export function polymorphProblems(b: BeastDef, targetLevel: number, anyCreature = false): FormProblem[] {
  const out: FormProblem[] = [];
  if (!anyCreature && b.type.toLowerCase() !== 'beast') out.push('notBeast');
  if (b.cr > targetLevel) out.push('cr');
  return out;
}

function wildShapeFeature(c: Character) {
  return c.features.find((f) => /(^|\/)wild-shape$/.test(f.id) || f.name === 'Wild Shape');
}

/** Wild Shape uses left (undefined when the sheet doesn't track them, or they are unlimited). */
export function wildShapeUsesLeft(c: Character): { left: number; max: number } | undefined {
  if (wildShapeLimits(c)?.unlimited) return undefined;
  const u = wildShapeFeature(c)?.uses;
  return u ? { left: Math.max(0, u.max - u.used), max: u.max } : undefined;
}

/**
 * 2024: after a Long Rest you can replace one known form. Forgetting a form is that swap, unless the
 * form was learned since the last Long Rest (an undo) or no limit applies. True when forgetting
 * `beastId` now would be a second swap before a Long Rest: the sheet asks first.
 */
export function forgetNeedsRest(c: Character, beastId: string, limits: WildShapeLimits): boolean {
  if (limits.knownForms === undefined || !(c.wildShape?.known ?? []).includes(beastId)) return false;
  if ((c.wildShape?.learnedSinceRest ?? []).includes(beastId)) return false;
  return !!c.wildShape?.swappedSinceRest;
}

/** Learn or forget a form (2024 keeps at most `knownForms`; forgetting an old form uses the Long Rest swap). */
export function toggleKnownForm(c: Character, beastId: string, limits: WildShapeLimits): Character {
  const ws = c.wildShape ?? { known: [] };
  const known = ws.known;
  const learned = ws.learnedSinceRest ?? [];
  if (known.includes(beastId)) {
    const undo = learned.includes(beastId);
    return {
      ...c,
      wildShape: {
        ...ws,
        known: known.filter((id) => id !== beastId),
        learnedSinceRest: undo ? learned.filter((id) => id !== beastId) : ws.learnedSinceRest,
        swappedSinceRest: ws.swappedSinceRest || (!undo && limits.knownForms !== undefined),
      },
      updatedAt: Date.now(),
    };
  }
  if (limits.knownForms !== undefined && known.length >= limits.knownForms) return c;
  return { ...c, wildShape: { ...ws, known: [...known, beastId], learnedSinceRest: [...learned, beastId] }, updatedAt: Date.now() };
}

/** A Long Rest: a known form can be replaced again. */
export function wildShapeAfterLongRest(c: Character): Character {
  if (!c.wildShape || (!c.wildShape.learnedSinceRest && !c.wildShape.swappedSinceRest)) return c;
  const { learnedSinceRest: _l, swappedSinceRest: _s, ...rest } = c.wildShape;
  return { ...c, wildShape: rest };
}

/**
 * Change into a Beast. Wild Shape spends a use when the sheet tracks them and gives Temporary Hit
 * Points (they don't stack: the higher number stays). Polymorph spends nothing here (the spell does).
 */
/**
 * The numbers the sheet takes from a Beast form: AC, walking Speed, scores and its attacks. `acFloor`
 * raises a lower AC (Circle Forms: 13 + WIS modifier).
 */
/** "Athletics +5, Sleight of Hand +4" → { athletics: 5, sleightOfHand: 4 }; "STR +6, DEX +4" for saves. */
export function statBlockBonuses<K extends string>(text: string | undefined, keys: readonly K[]): Partial<Record<K, number>> | undefined {
  if (!text) return undefined;
  const out: Partial<Record<K, number>> = {};
  for (const m of text.matchAll(/([A-Za-z][A-Za-z ]*?)\s*([+\-−]\d+)/g)) {
    const name = m[1].replace(/\s+/g, '').toLowerCase();
    const key = keys.find((k) => k.toLowerCase() === name);
    if (key) out[key] = parseInt(m[2].replace('−', '-'), 10);
  }
  return Object.keys(out).length ? out : undefined;
}

export function formStats(b: BeastDef, acFloor?: number): FormStats {
  const skills = statBlockBonuses<Skill>(b.skills, Object.keys(SKILLS) as Skill[]);
  const saves = statBlockBonuses<Ability>(b.saves, ABILITIES);
  return {
    ...(skills ? { skills } : {}),
    ...(saves ? { saves } : {}),
    ac: Math.max(b.ac, acFloor ?? 0),
    speed: b.speed.walk,
    abilities: { ...b.abilities },
    attacks: [...b.actions, ...(b.bonusActions ?? [])]
      .filter((a) => a.toHit !== undefined && a.damage)
      .map((a) => ({ name: a.name, toHit: a.toHit!, damage: a.damage!, text: a.text })),
  };
}

export function transform(c: Character, b: BeastDef, how: 'wildShape' | 'polymorph', limits?: WildShapeLimits, spell: 'polymorph' | 'true-polymorph' = 'polymorph'): Character {
  let next: Character = { ...c, updatedAt: Date.now() };
  if (how === 'wildShape') {
    const f = wildShapeFeature(c);
    if (f?.uses && f.uses.used < f.uses.max && !limits?.unlimited) {
      next.features = c.features.map((x) => (x === f ? { ...x, uses: { ...f.uses!, used: f.uses!.used + 1 } } : x));
    }
    if (limits && limits.tempHp > 0) next.hp = { ...c.hp, temp: Math.max(c.hp.temp, limits.tempHp) };
  }
  // 2024 Polymorph gives Temporary Hit Points equal to the form's HP; the 2014 spell (or 2014 Wild
  // Shape) gives the form its own Hit Points instead.
  const legacyPolymorph = how === 'polymorph' && c.spells.some((s) => s.spellId === `${spell}-2014`) && !c.spells.some((s) => s.spellId === spell);
  if (how === 'polymorph' && !legacyPolymorph) next.hp = { ...c.hp, temp: Math.max(c.hp.temp, b.hp) };
  const formHp = legacyPolymorph || (how === 'wildShape' && limits?.replacesHp) ? b.hp : undefined;
  const tempHp = how === 'wildShape' && limits?.tempHp ? limits.tempHp : how === 'polymorph' && !legacyPolymorph ? b.hp : undefined;
  next.wildShape = {
    ...c.wildShape,
    known: c.wildShape?.known ?? [],
    active: { beastId: b.id, name: b.name, how, formHp: formHp === undefined ? undefined : { current: formHp, max: formHp }, stats: formStats(b, how === 'wildShape' ? limits?.acFloor : undefined), tempHp },
  };
  return next;
}

/**
 * Change back. By the rules the Temporary Hit Points stay until used up or a Long Rest; with the
 * 'wild-shape-temp-ends' optional rule (`loseTempHp`) whatever is left of them goes too.
 */
export function revertShape(c: Character, loseTempHp = false): Character {
  const active = c.wildShape?.active;
  if (!active) return c;
  const hp = loseTempHp && active.tempHp ? { ...c.hp, temp: Math.max(0, c.hp.temp - active.tempHp) } : c.hp;
  const { active: _a, ...rest } = c.wildShape!;
  return { ...c, hp, wildShape: rest, updatedAt: Date.now() };
}

/** A form changed into before the sheet kept its numbers: add them from the Beast list. */
export function withFormStats(c: Character, beasts: Record<string, BeastDef>): Character {
  const a = c.wildShape?.active;
  const b = a && !a.stats ? beasts[a.beastId] : undefined;
  const floor = a?.how === 'wildShape' ? wildShapeLimits(c)?.acFloor : undefined;
  return b ? { ...c, wildShape: { ...c.wildShape!, active: { ...a!, stats: formStats(b, floor) } } } : c;
}

/** Set the form's own Hit Points (2014 Wild Shape and Polymorph). Reaching 0 ends the form. */
export function setFormHp(c: Character, current: number): Character {
  const a = c.wildShape?.active;
  if (!a?.formHp) return c;
  if (current <= 0) return revertShape(c);
  return { ...c, wildShape: { ...c.wildShape!, active: { ...a, formHp: { ...a.formHp, current: Math.min(current, a.formHp.max) } } }, updatedAt: Date.now() };
}

export function beastSpeeds(b: BeastDef): string {
  const s = b.speed;
  return [`${s.walk} ft.`, s.climb ? `climb ${s.climb}` : '', s.swim ? `swim ${s.swim}` : '', s.fly ? `fly ${s.fly}${s.hover ? ' (hover)' : ''}` : '', s.burrow ? `burrow ${s.burrow}` : '']
    .filter(Boolean)
    .join(', ');
}
