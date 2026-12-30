/**
 * What the player chose in the character builder. Stored on the character (`Character.build`) so
 * the builder can be reopened, the character levelled up, and the sheet re-derived at any time.
 */
import type { Size } from '../../content/types';
import type { AbilityScores } from '../types';
import type { AbilityMethod, BackgroundBonus } from './abilityScores';

export interface ClassLevels {
  classId: string;
  subclassId?: string;
  /** Levels in this class (1–20). */
  level: number;
  /**
   * Hit Point rolls for this class, index = class level − 1. Used when `hpMode` is 'rolled'.
   * The very first level of the character (first class, level 1) always takes the maximum.
   */
  hpRolls?: number[];
}

export type HpMode = 'fixed' | 'rolled';
export type EquipmentPick = 'items' | 'gold';

export interface Build {
  version: 1;
  speciesId?: string;
  size?: Size;
  backgroundId?: string;
  /** Background ability increase: +2/+1 or +1/+1/+1 among the background's three abilities. */
  bgBonus: BackgroundBonus;
  method: AbilityMethod;
  /** Scores before any increase (Standard Array, Point Buy or manual/rolled). */
  base: AbilityScores;
  /** The first entry is the starting class (it gives the full proficiencies). */
  classes: ClassLevels[];
  hpMode: HpMode;
  /** Every pick, keyed by choice path (see resolve.ts). */
  choices: Record<string, string[]>;
  equipment: {
    classPick?: EquipmentPick;
    backgroundPick?: EquipmentPick;
    applied?: boolean;
    /** Starting above level 1 with the extra gold the GM allows: the gold already rolled. */
    higherGold?: number;
  };
  /**
   * Optional class features. `enabled` undefined = not decided yet (the builder sets it from the
   * campaign's rules). `declined` = ids of optional features the player turned off one by one.
   */
  optional?: { enabled?: boolean; declined?: string[]; /** Opt-in optional features the player turned on. */ taken?: string[] };
  /** Content sources (pack ids) switched off for this character: hidden from every list in the builder. */
  disabledSources?: string[];
  /** Feats added on the sheet (a DM's reward, an Epic Boon): applied like any other feat, choices under extra/feat=<id>/…. */
  bonusFeats?: string[];
}

export function newBuild(): Build {
  return {
    version: 1,
    bgBonus: {},
    method: 'standard',
    base: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    classes: [],
    hpMode: 'fixed',
    choices: {},
    equipment: {},
  };
}

export function characterLevel(build: Pick<Build, 'classes'>): number {
  return Math.max(1, Math.min(20, build.classes.reduce((sum, c) => sum + c.level, 0)));
}

/** Set the picks of one choice; an empty list removes the key. Also drops picks nested under removed ones. */
export function setChoice(build: Build, key: string, picks: string[]): Build {
  const choices: Record<string, string[]> = {};
  const old = build.choices[key] ?? [];
  const removed = old.filter((p) => !picks.includes(p));
  for (const [k, v] of Object.entries(build.choices)) {
    if (k === key) continue;
    // Choices nested under a removed option (`key:opt/...`) or feat (`key=feat/...`) go too.
    if (removed.some((p) => k.startsWith(`${key}:${p}/`) || k.startsWith(`${key}=${p}/`))) continue;
    choices[k] = v;
  }
  if (picks.length) choices[key] = picks;
  return { ...build, choices };
}

/** Set a class's level (1–20 in total); removing levels keeps picks so they come back if re-added. */
export function setClassLevel(build: Build, classId: string, level: number): Build {
  const others = build.classes.filter((c) => c.classId !== classId).reduce((s, c) => s + c.level, 0);
  const capped = Math.max(1, Math.min(20 - others, level));
  return { ...build, classes: build.classes.map((c) => (c.classId === classId ? { ...c, level: capped } : c)) };
}

export function addClass(build: Build, classId: string): Build {
  if (build.classes.some((c) => c.classId === classId) || (characterLevel(build) >= 20 && build.classes.length > 0)) return build;
  return { ...build, classes: [...build.classes, { classId, level: 1 }] };
}

/** Remove a class and every pick made under it. */
export function removeClass(build: Build, classId: string): Build {
  const prefix = `c:${classId}/`;
  const choices = Object.fromEntries(Object.entries(build.choices).filter(([k]) => !k.startsWith(prefix)));
  return { ...build, classes: build.classes.filter((c) => c.classId !== classId), choices };
}

/** Replace the starting class (the only class when not multiclassing). */
export function setStartingClass(build: Build, classId: string): Build {
  const first = build.classes[0];
  if (first?.classId === classId) return build;
  const without = first ? removeClass(build, first.classId) : build;
  const rest = without.classes.filter((c) => c.classId !== classId);
  return { ...without, classes: [{ classId, level: first?.level ?? 1 }, ...rest] };
}

export function setSubclass(build: Build, classId: string, subclassId: string | undefined): Build {
  const prefix = `c:${classId}/sub:`;
  const choices = Object.fromEntries(Object.entries(build.choices).filter(([k]) => !k.startsWith(prefix)));
  return { ...build, choices, classes: build.classes.map((c) => (c.classId === classId ? { ...c, subclassId } : c)) };
}

export function optionalEnabled(build: Pick<Build, 'optional'>): boolean {
  return !!build.optional?.enabled;
}

export function setOptionalEnabled(build: Build, enabled: boolean): Build {
  return { ...build, optional: { ...build.optional, enabled } };
}

/** Take or decline one optional feature. Declining keeps its picks so they come back if re-taken. */
export function setOptionalTaken(build: Build, featureId: string, taken: boolean, optIn = false): Build {
  if (optIn) {
    const on = (build.optional?.taken ?? []).filter((id) => id !== featureId);
    if (taken) on.push(featureId);
    return { ...build, optional: { ...build.optional, taken: on } };
  }
  const declined = (build.optional?.declined ?? []).filter((id) => id !== featureId);
  if (!taken) declined.push(featureId);
  return { ...build, optional: { ...build.optional, declined } };
}

/** Whether the player has this optional feature (opt-in ones only when turned on). */
export function optionalTaken(build: Pick<Build, 'optional'>, f: { id: string; partOf?: string; optIn?: boolean }): boolean {
  const ids = [f.id, f.partOf].filter(Boolean);
  if (f.optIn) return !!build.optional?.taken?.some((id) => ids.includes(id));
  return !build.optional?.declined?.some((id) => ids.includes(id));
}

export function setSourceEnabled(build: Build, source: string, enabled: boolean): Build {
  const rest = (build.disabledSources ?? []).filter((s) => s !== source);
  return { ...build, disabledSources: enabled ? rest : [...rest, source] };
}

/** Whether a book is on for this character: not switched off for the character, nor for the whole app (`lib.off`). */
export function sourceEnabled(build: Pick<Build, 'disabledSources'> | undefined, source: string, lib?: { off?: string[] }): boolean {
  return !build?.disabledSources?.includes(source) && !lib?.off?.includes(source);
}

/** Every book that is off for this character: its own switches plus the app-wide ones. */
export function offSources(build: Pick<Build, 'disabledSources'> | undefined, lib?: { off?: string[] }): string[] {
  return [...new Set([...(build?.disabledSources ?? []), ...(lib?.off ?? [])])];
}

export function setHpRoll(build: Build, classId: string, classLevel: number, value: number): Build {
  return {
    ...build,
    classes: build.classes.map((c) => {
      if (c.classId !== classId) return c;
      const hpRolls = [...(c.hpRolls ?? [])];
      hpRolls[classLevel - 1] = value;
      return { ...c, hpRolls };
    }),
  };
}
