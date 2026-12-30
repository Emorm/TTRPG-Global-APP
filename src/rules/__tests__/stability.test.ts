import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { applyStartingEquipment, buildLibrary, fillChoices, newBuild, refreshCharacter, resolve, subclassesOf, type Build } from '../builder';
import { newCharacter, normalizeCharacter } from '../factory';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
// 2024 classes (unversioned ids only: legacy and UA versions have their own suffix).
const CLASSES = Object.keys(lib.classes).filter((id) => !/-(2014|ua|revised)/.test(id) && !lib.classes[id].source?.includes('ua'));

function built(classId: string, level: number, subclassId?: string): { b: Build; ch: Character } {
  const start: Build = {
    ...newBuild(),
    speciesId: 'human',
    size: 'medium',
    backgroundId: 'soldier',
    bgBonus: { str: 2, con: 1 },
    base: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    classes: [{ classId, level, subclassId }],
    equipment: { classPick: 'items', backgroundPick: 'items' },
  };
  const b = fillChoices(start, lib, []);
  return { b, ch: refreshCharacter(applyStartingEquipment(newCharacter({ name: classId }), b, lib), lib) };
}

/** Set by `npm run test:stability`. */
const FULL = (import.meta as unknown as { env?: { MODE?: string } }).env?.MODE === 'stability';
const finite = (n: unknown) => typeof n === 'number' && Number.isFinite(n);

function check(classId: string, level: number, subclassId?: string) {
  const { b, ch } = built(classId, level, subclassId);
  const res = resolve(b, lib);
  const where = `${subclassId ?? classId} ${level}`;
  expect(res.problems.filter((p) => p.kind !== 'abilityCap'), where).toEqual([]);
  expect(res.choices.filter((c) => c.remaining > 0).map((c) => c.key), where).toEqual([]);
  expect(ch.level, where).toBe(level);
  expect(ch.hp.max, where).toBeGreaterThan(level);
  for (const n of [ch.armorClass, ch.hp.max, ch.hp.current, ...Object.values(ch.abilities)]) expect(finite(n), where).toBe(true);
  for (const a of ch.attacks) {
    expect(a.bonus, `${where} ${a.name}`).not.toMatch(/NaN|undefined/);
    expect(a.damage, `${where} ${a.name}`).not.toMatch(/NaN|undefined/);
  }
  for (const f of ch.features) expect(f.uses ? finite(f.uses.max) && f.uses.max >= 0 : true, `${where} ${f.name}`).toBe(true);
  for (const s of ch.spells) expect(finite(s.level), `${where} ${s.name}`).toBe(true);
  // Refreshing again changes nothing (no drift on every load).
  const again = refreshCharacter(ch, lib);
  expect(again.hp.max, where).toBe(ch.hp.max);
  expect(again.armorClass, where).toBe(ch.armorClass);
  expect(again.attacks.map((a) => a.damage), where).toEqual(ch.attacks.map((a) => a.damage));
}

describe('every 2024 class and subclass builds cleanly', () => {
  for (const classId of CLASSES) {
    it(classId, () => check(classId, 1), 30_000);
    // Every subclass takes minutes: the full sweep runs with `npm run test:stability`; the normal run checks the first.
    const subs = subclassesOf(lib, classId);
    for (const sub of FULL ? subs : subs.slice(0, 1)) {
      it(`${classId} / ${sub.id}`, () => {
        for (const level of [3, 11, 20]) check(classId, level, sub.id);
      }, 60_000);
    }
  }
});

describe('old saves keep working', () => {
  it("a Fighter's masteries from the old level 4 feature move to the main choice", () => {
    const { b } = built('fighter', 5);
    const main = b.choices['c:fighter/weapon-mastery/mastery'];
    const old: Build = { ...b, choices: { ...b.choices, 'c:fighter/weapon-mastery/mastery': main.slice(0, 3), 'c:fighter/weapon-mastery-4/mastery': [main[3]] } };
    const ch = normalizeCharacter({ ...newCharacter({ name: 'Old' }), build: old });
    expect(ch.build!.choices['c:fighter/weapon-mastery-4/mastery']).toBeUndefined();
    expect(ch.build!.choices['c:fighter/weapon-mastery/mastery']).toEqual(main);
  });

  it('a bare old save with missing fields loads and refreshes', () => {
    const ch = normalizeCharacter({ id: 'x', name: 'Bare', inventory: null as never, spells: undefined });
    const out = refreshCharacter(ch, lib);
    expect(out.inventory).toEqual([]);
    expect(finite(out.armorClass)).toBe(true);
  });
});
