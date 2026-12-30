import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { checkLastCharge, lastChargeRule } from '../lastCharge';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const seq = (...values: number[]) => {
  let i = 0;
  // rollDie(sides) = floor(rng * sides) + 1
  return () => (values[i++] - 1) / 20 + 0.001;
};

describe('last charge', () => {
  it('reads the risk from the item text', () => {
    expect(lastChargeRule(lib.items['wand-of-magic-missiles'].text)).toMatchObject({ failOn: 1, keeps: false });
    expect(lastChargeRule('Spending the last charge means a d20 roll; on a 1 it becomes a plain quarterstaff.')).toMatchObject({ failOn: 1, keeps: true });
    expect(lastChargeRule('The last charge means a d20 roll; on a 20 it regains 1d12 + 1.')).toEqual({ regainOn20: '1d12+1' });
    expect(lastChargeRule('It regains 1d6 charges at dawn.')).toBeUndefined();
  });
  it('rolls only when the last charge goes, and destroys the wand on a 1', () => {
    const wand = { ...itemFromDef(lib.items['wand-of-magic-missiles']), chargesUsed: 6 };
    const before: Character = { ...newCharacter({ name: 'A' }), inventory: [wand] };
    const after: Character = { ...before, inventory: [{ ...wand, chargesUsed: 7 }] };
    const broke = checkLastCharge(before, after, lib, wand.id, seq(1))!;
    expect(broke.outcome).toBe('destroyed');
    expect(broke.character.inventory).toEqual([]);
    expect(checkLastCharge(before, after, lib, wand.id, seq(12))?.outcome).toBe('safe');
    // Not the last charge: no roll.
    const mid: Character = { ...before, inventory: [{ ...wand, chargesUsed: 5 }] };
    expect(checkLastCharge({ ...before, inventory: [{ ...wand, chargesUsed: 4 }] }, mid, lib, wand.id, seq(1))).toBeUndefined();
  });
});
