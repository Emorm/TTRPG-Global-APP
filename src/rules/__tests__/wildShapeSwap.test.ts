import { describe, expect, it } from 'vitest';

import { forgetNeedsRest, toggleKnownForm, wildShapeAfterLongRest, type WildShapeLimits } from '../wildShape';
import { newCharacter } from '../factory';

const limits = { knownForms: 4 } as WildShapeLimits;

describe('Wild Shape known-form swap (2024)', () => {
  it('learning and undoing is free; forgetting an old form uses the one swap until a Long Rest', () => {
    let c = newCharacter({ name: 'D' });
    for (const id of ['wolf', 'cat', 'rat', 'owl']) c = toggleKnownForm(c, id, limits);
    // Undo a form learned since the last rest: free.
    c = toggleKnownForm(c, 'owl', limits);
    expect(c.wildShape?.swappedSinceRest).toBeFalsy();
    c = toggleKnownForm(c, 'owl', limits);
    c = wildShapeAfterLongRest(c);
    expect(c.wildShape).toEqual({ known: ['wolf', 'cat', 'rat', 'owl'] });
    expect(forgetNeedsRest(c, 'wolf', limits)).toBe(false);
    c = toggleKnownForm(c, 'wolf', limits);
    c = toggleKnownForm(c, 'bat', limits);
    expect(forgetNeedsRest(c, 'cat', limits)).toBe(true);
    // The new form can still be swapped back.
    expect(forgetNeedsRest(c, 'bat', limits)).toBe(false);
    c = wildShapeAfterLongRest(c);
    expect(forgetNeedsRest(c, 'cat', limits)).toBe(false);
  });
});

describe('Wild Shape: Beast skill and save bonuses (2024)', () => {
  it('parses the stat block and keeps the higher bonus', async () => {
    const { statBlockBonuses } = await import('../wildShape');
    expect(statBlockBonuses('Athletics +5, Sleight of Hand −1', ['athletics', 'sleightOfHand'] as const)).toEqual({ athletics: 5, sleightOfHand: -1 });
    expect(statBlockBonuses('STR +6', ['str', 'dex'] as const)).toEqual({ str: 6 });
    const { skillBonus, saveBonus } = await import('../proficiency');
    const c = newCharacter({ name: 'D' });
    const own = skillBonus(c, 'athletics');
    const shaped = { ...c, wildShape: { known: [], active: { beastId: 'x', name: 'X', how: 'wildShape' as const, stats: { ac: 12, speed: 40, abilities: c.abilities, attacks: [], skills: { athletics: own + 4 }, saves: { str: -5 } } } } };
    expect(skillBonus(shaped, 'athletics')).toBe(own + 4);
    expect(saveBonus(shaped, 'str')).toBe(saveBonus(c, 'str'));
  });
});
