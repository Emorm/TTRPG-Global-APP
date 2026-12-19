import { describe, expect, it } from 'vitest';

import {
  abilityModifier,
  advanceClock,
  buildRuleSet,
  changeExhaustion,
  DiceParseError,
  fixedMaxHp,
  heal,
  isClockFull,
  longRest,
  naturalD20,
  newCharacter,
  OCEAN_ABYSS,
  parseDice,
  proficiencyBonus,
  roll,
  rollD20,
  spellSaveDC,
  spendHitDie,
  takeDamage,
  validatePointBuy,
  type Rng,
} from '../index';

/** Deterministic RNG: yields the given die faces for a die of `sides`. */
function faces(sides: number, ...values: number[]): Rng {
  let i = 0;
  return () => (values[i++ % values.length] - 1) / sides;
}

const core = buildRuleSet();
const oa = buildRuleSet([OCEAN_ABYSS.id]);

describe('abilities', () => {
  it('computes modifiers', () => {
    expect([1, 8, 9, 10, 11, 15, 17, 20].map(abilityModifier)).toEqual([-5, -1, -1, 0, 0, 2, 3, 5]);
  });

  it('computes proficiency bonus by level', () => {
    expect([1, 4, 5, 8, 9, 13, 17, 20].map(proficiencyBonus)).toEqual([2, 2, 3, 3, 4, 5, 6, 6]);
  });

  it('uses the override for spellcasting (naga Paladin casts with WIS)', () => {
    const base = { className: 'paladin', level: 6, abilities: { str: 16, dex: 10, con: 14, int: 8, wis: 16, cha: 10 } };
    expect(spellSaveDC(newCharacter({ name: 'Cha paladin', ...base }))).toBe(8 + 3 + 0);
    expect(spellSaveDC(newCharacter({ name: 'Naga', ...base, spellcastingAbility: 'wis' }))).toBe(8 + 3 + 3);
    expect(spellSaveDC(newCharacter({ name: 'Fighter', className: 'fighter' }))).toBeUndefined();
  });

  it('validates point buy and background bonuses', () => {
    const standard = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
    expect(validatePointBuy(standard, { kind: 'plus2plus1', plus2: 'str', plus1: 'con' }, 17)).toEqual([]);
    expect(validatePointBuy(standard, { kind: 'plus2plus1', plus2: 'str', plus1: 'str' }, 17)).toContain('bonusSameAbility');
    expect(validatePointBuy({ ...standard, dex: 15, con: 15 }, { kind: 'plus1x3', abilities: ['str', 'dex', 'con'] }, 17)).toContain('overBudget');
    expect(validatePointBuy({ ...standard, str: 16 }, { kind: 'plus1x3', abilities: ['str', 'dex', 'con'] }, 17)).toContain('scoreOutOfRange');
  });
});

describe('dice', () => {
  it('parses expressions', () => {
    expect(parseDice('d20')).toEqual([{ kind: 'dice', sign: 1, count: 1, sides: 20 }]);
    expect(parseDice('2d6 + 1d4 - 1')).toHaveLength(3);
    expect(parseDice('4d6kh3')[0]).toMatchObject({ keep: { mode: 'kh', count: 3 } });
  });

  it('rejects bad expressions', () => {
    for (const bad of ['', 'abc', '2d', 'd1', '0d6', '4d6kh5', '1d20++2', '1000d6']) {
      expect(() => parseDice(bad), bad).toThrow(DiceParseError);
    }
  });

  it('rolls and totals with modifiers', () => {
    const r = roll('2d6+3', faces(6, 4, 5));
    expect(r.terms[0].rolls).toEqual([4, 5]);
    expect(r.total).toBe(12);
  });

  it('keeps highest / lowest', () => {
    expect(roll('4d6kh3', faces(6, 1, 6, 3, 5)).total).toBe(14);
    expect(roll('2d20kl1', faces(20, 17, 4)).total).toBe(4);
  });

  it('rolls d20 tests with advantage and reports the natural die', () => {
    const r = rollD20(5, 'advantage', faces(20, 3, 18));
    expect(r.total).toBe(23);
    expect(naturalD20(r)).toBe(18);
  });

  it('stays within die bounds with real randomness', () => {
    for (let i = 0; i < 500; i++) {
      const t = roll('1d20').total;
      expect(t).toBeGreaterThanOrEqual(1);
      expect(t).toBeLessThanOrEqual(20);
    }
  });
});

describe('rule modules', () => {
  it('core rules use standard rests and no supplies', () => {
    expect(core).toMatchObject({ restMode: 'standard', supplies: false, exhaustionOnRevive: false, longRestCooldownHours: 16 });
  });

  it('Ocean Abyss switches on Haven/Camp, supplies, revive exhaustion and doom clock', () => {
    expect(oa).toMatchObject({ restMode: 'havenCamp', supplies: true, exhaustionOnRevive: true, doomClock: true, maxStartingScore: 17 });
  });

  it('ignores unknown module ids', () => {
    expect(buildRuleSet(['nope'])).toEqual(core);
  });
});

describe('hit points and exhaustion', () => {
  const hero = () => newCharacter({ name: 'Hertta', className: 'ranger', level: 6, abilities: { str: 10, dex: 16, con: 14, int: 10, wis: 14, cha: 8 } });

  it('computes fixed max HP', () => {
    expect(fixedMaxHp(10, 1, 14)).toBe(12);
    expect(fixedMaxHp(10, 6, 14)).toBe(12 + 5 * 8);
    expect(hero().hp.max).toBe(52);
  });

  it('damage hits temp HP first and stops at 0', () => {
    const c = { ...hero(), hp: { max: 52, current: 10, temp: 5 } };
    expect(takeDamage(c, 8).character.hp).toEqual({ max: 52, current: 7, temp: 0 });
    expect(takeDamage(c, 100).character.hp.current).toBe(0);
  });

  it('reviving from 0 HP adds Exhaustion only under Ocean Abyss', () => {
    const down = { ...hero(), hp: { max: 52, current: 0, temp: 0 } };
    expect(heal(down, 5, core).character.exhaustion).toBe(0);
    const r = heal(down, 5, oa);
    expect(r.character.exhaustion).toBe(1);
    expect(r.events).toContainEqual({ type: 'exhaustionGained', level: 1 });
    // Healing someone who is already up doesn't.
    expect(heal({ ...down, hp: { ...down.hp, current: 1 } }, 5, oa).character.exhaustion).toBe(0);
  });

  it('dies at Exhaustion 6', () => {
    const r = changeExhaustion({ ...hero(), exhaustion: 5 }, 1);
    expect(r.character.exhaustion).toBe(6);
    expect(r.events).toContainEqual({ type: 'died' });
    expect(changeExhaustion(r.character, 3).character.exhaustion).toBe(6);
  });

  it('spends Hit Dice with CON (minimum 1)', () => {
    const c = { ...hero(), hp: { max: 52, current: 10, temp: 0 } };
    const r = spendHitDie(c, 7, core)!;
    expect(r.character.hp.current).toBe(19);
    expect(r.character.hitDice.spent).toBe(1);
    const weak = { ...c, abilities: { ...c.abilities, con: 6 } };
    expect(spendHitDie(weak, 1, core)!.character.hp.current).toBe(11);
    expect(spendHitDie({ ...c, hitDice: { die: 10, spent: 6 } }, 5, core)).toBeUndefined();
  });

  it('does not mutate its input', () => {
    const c = hero();
    const snapshot = JSON.stringify(c);
    takeDamage(c, 5);
    heal(c, 5, oa);
    longRest(c, core, { place: 'standard' });
    expect(JSON.stringify(c)).toBe(snapshot);
  });
});

describe('long rests', () => {
  const tired = () => ({
    ...newCharacter({ name: 'Druid', className: 'druid', level: 6 }),
    hp: { max: 40, current: 12, temp: 3 },
    hitDice: { die: 8 as const, spent: 4 },
    exhaustion: 2,
    supplies: 1,
  });

  it('core: full HP, all Hit Dice, −1 Exhaustion', () => {
    const r = longRest(tired(), core, { place: 'standard' });
    if (!r.ok) throw new Error(r.reason);
    expect(r.result.character).toMatchObject({ hp: { current: 40, temp: 0 }, hitDice: { spent: 0 }, exhaustion: 1, supplies: 1 });
  });

  it('core refuses Haven/Camp, Ocean Abyss refuses a standard rest', () => {
    expect(longRest(tired(), core, { place: 'camp' })).toEqual({ ok: false, reason: 'placeNotAllowed' });
    expect(longRest(tired(), oa, { place: 'standard' })).toEqual({ ok: false, reason: 'placeNotAllowed' });
  });

  it('Haven: everything back, no Supply spent', () => {
    const r = longRest(tired(), oa, { place: 'haven' });
    if (!r.ok) throw new Error(r.reason);
    expect(r.result.character).toMatchObject({ hp: { current: 40 }, hitDice: { spent: 0 }, exhaustion: 1, supplies: 1 });
  });

  it('Proper Camp: no HP, costs a Supply, Exhaustion only on a good camp check', () => {
    const good = longRest(tired(), oa, { place: 'camp', campCheckSucceeded: true });
    if (!good.ok) throw new Error(good.reason);
    expect(good.result.character).toMatchObject({ hp: { current: 12 }, hitDice: { spent: 0 }, exhaustion: 1, supplies: 0 });
    expect(good.result.events).toContainEqual({ type: 'noHpOnCamp' });

    const bad = longRest(tired(), oa, { place: 'camp', campCheckSucceeded: false });
    if (!bad.ok) throw new Error(bad.reason);
    expect(bad.result.character.exhaustion).toBe(2);
  });

  it('Proper Camp without Supplies is refused', () => {
    expect(longRest({ ...tired(), supplies: 0 }, oa, { place: 'camp' })).toEqual({ ok: false, reason: 'noSupplies' });
  });

  it('enforces the 16-hour gap when time is tracked', () => {
    expect(longRest(tired(), core, { place: 'standard', hoursSinceLastLongRest: 10 })).toEqual({ ok: false, reason: 'tooSoon' });
    expect(longRest(tired(), core, { place: 'standard', hoursSinceLastLongRest: 16 }).ok).toBe(true);
  });

  it('the dead cannot rest', () => {
    expect(longRest({ ...tired(), exhaustion: 6 }, core, { place: 'standard' })).toEqual({ ok: false, reason: 'dead' });
  });
});

describe('doom clock', () => {
  it('fills and clamps', () => {
    const c = { label: 'Ritual', segments: 4, filled: 3 };
    expect(isClockFull(advanceClock(c))).toBe(true);
    expect(advanceClock(c, 5).filled).toBe(4);
    expect(advanceClock(c, -9).filled).toBe(0);
  });
});
