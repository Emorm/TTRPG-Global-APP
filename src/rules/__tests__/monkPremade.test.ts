import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter, resolve } from '../builder';
import { newCharacter } from '../factory';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const make = (id: string, level: number): Character => {
  const p = PREMADES.find((x) => x.id === id)!;
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};

describe('Monk premade', () => {
  it('keeps its increases in DEX and WIS at level 20 (Body and Mind adds on top, to 25)', () => {
    const l19 = make('monk', 19);
    const l20 = make('monk', 20);
    expect(l20.abilities.dex).toBeGreaterThanOrEqual(24);
    expect(l20.abilities.wis).toBeGreaterThanOrEqual(23);
    expect(l20.abilities.dex).toBe(Math.min(25, l19.abilities.dex + 4));
    expect(l20.abilities.wis).toBe(Math.min(25, l19.abilities.wis + 4));
    expect(l20.abilities.str).toBe(l19.abilities.str);
    expect(resolve(l20.build!, lib).problems).toEqual([]);
  });
  it('takes an Epic Boon at level 19', () => {
    const res = resolve(make('monk', 19).build!, lib);
    expect(res.feats.some((f) => f.feat.id.startsWith('boon-of-'))).toBe(true);
  });
  it('packs the tool it chose, not a placeholder', () => {
    const c = make('monk', 1);
    const tool = c.build!.choices['c:monk/tool']?.[0];
    expect(tool).toBeTruthy();
    expect(c.inventory.some((i) => i.name === tool)).toBe(true);
    expect(c.inventory.some((i) => /the one chosen/i.test(i.name))).toBe(false);
  });
});

describe('Barbarian premade', () => {
  it('keeps STR and CON at level 20 (Primal Champion adds on top)', () => {
    const l19 = make('barbarian', 19);
    const l20 = make('barbarian', 20);
    expect(l20.abilities.str).toBe(Math.min(25, l19.abilities.str + 4));
    expect(l20.abilities.con).toBe(Math.min(25, l19.abilities.con + 4));
  });
});
