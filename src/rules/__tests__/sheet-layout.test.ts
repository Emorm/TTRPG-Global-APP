import { describe, expect, it } from 'vitest';

import { adjustDamage, newCharacter, normalizeCharacter, passivePerception, passiveScore, poolExpression, roll, type Defenses } from '..';

const none: Defenses = { resistances: [], immunities: [], vulnerabilities: [], conditionImmunities: [] };

describe('adjustDamage', () => {
  it('leaves untyped or undefended damage alone', () => {
    expect(adjustDamage(9, undefined, { ...none, immunities: ['fire'] })).toBe(9);
    expect(adjustDamage(9, 'cold', none)).toBe(9);
  });

  it('applies Immunity, Resistance (round down) and Vulnerability', () => {
    expect(adjustDamage(9, 'fire', { ...none, immunities: ['fire'], vulnerabilities: ['fire'] })).toBe(0);
    expect(adjustDamage(9, 'fire', { ...none, resistances: ['fire'] })).toBe(4);
    expect(adjustDamage(9, 'fire', { ...none, vulnerabilities: ['fire'] })).toBe(18);
  });

  it('applies Resistance before Vulnerability', () => {
    expect(adjustDamage(25, 'acid', { ...none, resistances: ['acid'], vulnerabilities: ['acid'] })).toBe(24);
  });
});

describe('poolExpression', () => {
  it('builds an expression biggest die first, with the modifier', () => {
    expect(poolExpression({ 6: 2, 20: 1 }, 3)).toBe('1d20+2d6+3');
    expect(poolExpression({ 8: 1 }, -1)).toBe('1d8-1');
    expect(poolExpression({ 100: 1, 4: 0 })).toBe('1d100');
  });

  it('is empty with no dice, and rolls when not', () => {
    expect(poolExpression({}, 5)).toBe('');
    const r = roll(poolExpression({ 6: 2 }, 1), () => 0.999);
    expect(r.total).toBe(13);
  });
});

describe('defenses on saved characters', () => {
  it('new and old characters get empty defenses', () => {
    expect(newCharacter({ name: 'A' }).defenses).toEqual(none);
    const old = normalizeCharacter({ id: 'x', name: 'Old', defenses: { resistances: ['poison'] } as unknown as Defenses });
    expect(old.defenses).toEqual({ ...none, resistances: ['poison'] });
  });
});

describe('passiveScore', () => {
  it('is 10 + the skill bonus, and matches Passive Perception', () => {
    const c = newCharacter({ name: 'A', abilities: { str: 10, dex: 10, con: 10, int: 14, wis: 12, cha: 10 }, skills: { insight: 1 } });
    expect(passiveScore(c, 'investigation')).toBe(12);
    expect(passiveScore(c, 'insight')).toBe(13);
    expect(passiveScore(c, 'perception')).toBe(passivePerception(c));
  });
});
