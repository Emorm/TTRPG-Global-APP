import { describe, expect, it } from 'vitest';

import { newCharacter } from '../factory';
import { pointsToSlot, recoverSlots, restorationPoints, slotRecoveries, slotsToMake, slotToPoints, sorcerousRestoration } from '../slotRecovery';
import type { CasterType, Character, Feature } from '../types';

const feat = (id: string, name: string, max: number, used = 0): Feature => ({ id, name, source: '', description: '', uses: { max, used, recharge: 'long' } });

const caster = (classId: string, level: number, features: Feature[], slotsUsed: number[], caster: CasterType = 'full'): Character => {
  const c = newCharacter({ name: 'C' });
  const name = classId[0].toUpperCase() + classId.slice(1);
  return { ...c, level, className: name, casterType: caster, classes: [{ classId, name, level, hitDie: 6, caster }], features, slotsUsed };
};

describe('slot recovery (2024)', () => {
  it('Arcane Recovery: half the Wizard level rounded up, level 5 at most, once per Long Rest', () => {
    const c = caster('wizard', 5, [feat('ar', 'Arcane Recovery', 1)], [2, 1, 1]);
    expect(slotRecoveries(c)[0].budget).toBe(3);
    expect(recoverSlots(c, 'ar', [3, 1])).toBeUndefined(); // 4 > 3
    expect(recoverSlots(c, 'ar', [2, 2])).toBeUndefined(); // only one level 2 spent
    const done = recoverSlots(c, 'ar', [2, 1])!;
    expect(done.slotsUsed).toEqual([1, 0, 1]);
    expect(recoverSlots(done, 'ar', [1])).toBeUndefined();
  });

  it('Natural Recovery uses Druid levels', () => {
    const c = caster('druid', 6, [feat('nr', 'Natural Recovery', 1)], [1, 1, 1]);
    expect(slotRecoveries(c)[0].budget).toBe(3);
    expect(recoverSlots(c, 'nr', [3])?.slotsUsed).toEqual([1, 1, 0]);
  });

  it('Font of Magic: slots to points and points to slots', () => {
    const c = caster('sorcerer', 5, [feat('fm', 'Font of Magic', 5, 4), feat('sr', 'Sorcerous Restoration', 1)], [1, 0, 0]);
    const gained = slotToPoints(c, { kind: 'slot', level: 2 })!;
    expect(gained.features[0].uses!.used).toBe(2);
    expect(gained.slotsUsed).toEqual([1, 1, 0]);
    expect(slotsToMake(gained)).toEqual([1, 2]);
    const made = pointsToSlot(gained, 2)!;
    expect(made.slotsUsed).toEqual([1, 0, 0]);
    expect(made.features[0].uses!.used).toBe(5);
    expect(pointsToSlot(made, 1)).toBeUndefined(); // no points left
    expect(restorationPoints(made)).toBe(2);
    const back = sorcerousRestoration(made)!;
    expect(back.regained).toBe(2);
    expect(back.character.features[0].uses!.used).toBe(3);
    expect(restorationPoints(back.character)).toBe(0);
  });

  it('cannot make a slot level above what the Sorcerer level allows', () => {
    const c = caster('sorcerer', 3, [feat('fm', 'Font of Magic', 3)], [1, 1]);
    expect(slotsToMake(c)).toEqual([1, 2]);
    const low = caster('sorcerer', 2, [feat('fm', 'Font of Magic', 2)], [1]);
    expect(slotsToMake(low)).toEqual([1]);
  });
});
