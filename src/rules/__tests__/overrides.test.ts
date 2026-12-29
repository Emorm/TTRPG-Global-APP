import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import {
  applyBuild,
  buildLibrary,
  editBuiltFeature,
  editBuiltSpell,
  listChanges,
  newBuild,
  refreshCharacter,
  removedItems,
  removeFeature,
  removeSpell,
  repairCharacter,
  resetChange,
  saveStatEdits,
  type Build,
} from '../builder';
import { newCharacter } from '../factory';
import { itemFromDef, stripItems } from '../items';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const cleric: Build = {
  ...newBuild(),
  speciesId: 'human',
  size: 'medium',
  backgroundId: 'acolyte',
  bgBonus: { wis: 2, int: 1 },
  base: { str: 10, dex: 12, con: 14, int: 10, wis: 15, cha: 8 },
  classes: [{ classId: 'cleric', level: 3, subclassId: 'life' }],
};
const make = (b: Build = cleric): Character => refreshCharacter(applyBuild(newCharacter({ name: 'C' }), b, lib), lib);
const feature = (c: Character, name: string) => c.features.find((f) => f.name === name)!;

describe('edits on top of the builder', () => {
  it('a removed class feature stays removed after a rebuild and can be restored', () => {
    const c = make();
    const cd = feature(c, 'Channel Divinity');
    const removed = removeFeature(c, cd.id, lib);
    expect(removed.features.some((f) => f.id === cd.id)).toBe(false);
    // Level up: still removed.
    const up = applyBuild(removed, { ...cleric, classes: [{ classId: 'cleric', level: 4, subclassId: 'life' }] }, lib);
    expect(up.features.some((f) => f.id === cd.id)).toBe(false);
    expect(removedItems(up, lib).features.map((f) => f.name)).toContain('Channel Divinity');
    const change = listChanges(up, lib).find((x) => x.kind === 'feature')!;
    expect(change).toMatchObject({ name: 'Channel Divinity', removed: true });
    const back = resetChange(up, change, lib);
    expect(back.features.some((f) => f.id === cd.id)).toBe(true);
    expect(back.overrides).toBeUndefined();
  });

  it('an edited feature keeps its text and uses through a rebuild, and resets to the builder version', () => {
    const c = make();
    const cd = feature(c, 'Channel Divinity');
    const edited = editBuiltFeature(c, { ...cd, description: 'My table: 3 uses.', uses: { max: 3, used: 0, recharge: 'short' } }, lib);
    const rebuilt = applyBuild(edited, cleric, lib);
    expect(feature(rebuilt, 'Channel Divinity')).toMatchObject({ description: 'My table: 3 uses.', uses: { max: 3 } });
    const reset = resetChange(rebuilt, listChanges(rebuilt, lib)[0], lib);
    expect(feature(reset, 'Channel Divinity').description).toBe(cd.description);
    // Editing back to the builder's text leaves no edit behind.
    expect(editBuiltFeature(edited, cd, lib).overrides).toBeUndefined();
  });

  it('removing a builder spell hides it; a hand-added one is deleted', () => {
    const c = make();
    const built = c.spells.find((s) => s.id.startsWith('b:'))!;
    const hidden = removeSpell(c, built.id, lib);
    expect(hidden.spells.some((s) => s.id === built.id)).toBe(false);
    expect(removedItems(hidden, lib).spells.map((s) => s.id)).toEqual([built.id]);
    const named = editBuiltSpell(c, { ...built, notes: 'House rule' }, lib);
    expect(applyBuild(named, cleric, lib).spells.find((s) => s.id === built.id)!.notes).toBe('House rule');
  });

  it('Edit character on a builder character keeps typed-over numbers through a rebuild', () => {
    const c = make();
    const before = stripItems(c);
    const after: Character = { ...before, hp: { ...before.hp, max: 40 }, abilities: { ...before.abilities, str: 18 }, skills: { ...before.skills, stealth: 2 } };
    const saved = saveStatEdits(before, after, lib);
    expect(saved.hp.max).toBe(40);
    expect(saved.abilities.str).toBe(18);
    expect(saved.skills.stealth).toBe(2);
    const up = applyBuild(saved, { ...cleric, classes: [{ classId: 'cleric', level: 4, subclassId: 'life' }] }, lib);
    expect(up.hp.max).toBe(40);
    expect(up.abilities.str).toBe(18);
    // Typing the builder's value back removes the edit.
    const again = saveStatEdits(stripItems(saved), { ...stripItems(saved), abilities: { ...stripItems(saved).abilities, str: 10 } }, lib);
    expect(again.overrides?.stats?.abilities).toBeUndefined();
  });

  it('a typed-over Armor Class is final; Repair drops every edit and keeps play state', () => {
    const c = refreshCharacter({ ...make(), inventory: [{ ...itemFromDef(lib.items['chain-mail']), equipped: true }] }, lib);
    expect(c.armorClass).toBe(16);
    const fixed = saveStatEdits(stripItems(c), { ...stripItems(c), armorClass: 19 }, lib);
    expect(fixed.armorClass).toBe(19);
    const hurt = removeFeature({ ...fixed, hp: { ...fixed.hp, current: fixed.hp.current - 5 }, notes: 'Keep me' }, feature(fixed, 'Channel Divinity').id, lib);
    const repaired = repairCharacter(hurt, lib);
    expect(repaired.overrides).toBeUndefined();
    expect(repaired.armorClass).toBe(16);
    expect(repaired.features.some((f) => f.name === 'Channel Divinity')).toBe(true);
    expect(repaired.hp.max - repaired.hp.current).toBe(5);
    expect(repaired.notes).toBe('Keep me');
  });
});
