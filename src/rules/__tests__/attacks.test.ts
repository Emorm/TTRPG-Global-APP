import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { attackTest, castFromItem, damageRoll, improvisedAttack, itemSpells, parseAttackBonus } from '../attacks';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { buildRuleSet } from '../modules';
import type { Character } from '../types';
import { longRest } from '../vitals';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('attack rolls', () => {
  it('reads the to-hit bonus and extra dice', () => {
    expect(parseAttackBonus('+7')).toEqual({ modifier: 7, dice: [] });
    expect(parseAttackBonus('+5 +1d4')).toEqual({ modifier: 5, dice: ['1d4'] });
    expect(parseAttackBonus('-1')).toEqual({ modifier: -1, dice: [] });
    expect(parseAttackBonus('DC 13')).toBeUndefined();
    expect(parseAttackBonus('')).toBeUndefined();
  });

  it('makes a damage expression, doubling dice on a Critical Hit', () => {
    expect(damageRoll('1d8+5 Piercing')).toEqual({ expression: '1d8+5', type: 'Piercing' });
    expect(damageRoll('1d8+5 +1d6 Slashing', true)).toEqual({ expression: '2d8+5+2d6', type: 'Slashing' });
    expect(damageRoll('2d6-1 Fire', true)?.expression).toBe('4d6-1');
    expect(damageRoll('Buff')).toBeUndefined();
    expect(damageRoll('5 Bludgeoning')).toBeUndefined();
  });

  it('conditions set the attack mode; Invisible gives Advantage', () => {
    const c = newCharacter({ name: 'A' });
    expect(attackTest({ ...c, conditions: ['poisoned'] }, { bonus: '+4' })?.mode).toBe('disadvantage');
    expect(attackTest({ ...c, conditions: ['invisible'] }, { bonus: '+4' })?.mode).toBe('advantage');
    expect(attackTest({ ...c, conditions: ['invisible', 'prone'] }, { bonus: '+4' })?.mode).toBe('normal');
    expect(attackTest({ ...c, exhaustion: 2 }, { bonus: '+4' })?.modifier).toBe(0);
  });
});

describe('spells from items', () => {
  const withRing = (equipped: boolean): Character => {
    const c = newCharacter({ name: 'B' });
    return { ...c, inventory: [{ ...itemFromDef(lib.items['ring-of-candor']), id: 'ring', equipped }] };
  };

  it('the Ring of Candor casts Zone of Truth once per Long Rest, only while worn', () => {
    expect(castFromItem(withRing(false), lib, 'ring', 'zone-of-truth')).toBeUndefined();
    const cast = castFromItem(withRing(true), lib, 'ring', 'zone-of-truth')!;
    expect(cast).toBeDefined();
    expect(itemSpells(lib, cast.character.inventory[0])[0].left).toBe(0);
    expect(castFromItem(cast.character, lib, 'ring', 'zone-of-truth')).toBeUndefined();
    const rested = longRest(cast.character, buildRuleSet(), { place: 'standard' });
    expect(rested.ok && itemSpells(lib, rested.result.character.inventory[0])[0].left).toBe(1);
  });
});

describe('feature dice', () => {
  it('fills the class table and level in: Sneak Attack, Second Wind, Healing Hands', async () => {
    const { applyBuild, newBuild } = await import('../builder');
    const { featureRollExpression } = await import('../attacks');
    const origin = { speciesId: 'human', size: 'medium' as const, backgroundId: 'soldier', bgBonus: { str: 2, con: 1 } };
    const make = (b: Parameters<typeof applyBuild>[1]) => applyBuild(newCharacter({ name: 'R' }), b, lib);
    const rogue = make({ ...newBuild(), ...origin, classes: [{ classId: 'rogue', level: 5 }] });
    const sneak = rogue.features.find((f) => f.name === 'Sneak Attack')!;
    expect(featureRollExpression(rogue, sneak.roll!)).toBe('3d6');
    const fighter = make({ ...newBuild(), ...origin, classes: [{ classId: 'fighter', level: 3 }] });
    expect(featureRollExpression(fighter, fighter.features.find((f) => f.name === 'Second Wind')!.roll!)).toBe('1d10+3');
  });

  it('adds a modifier as it is (0 or negative too), but a lone or dice-counting one is at least 1', async () => {
    const { featureRollExpression } = await import('../attacks');
    const c = { ...newCharacter({ name: 'M' }), abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 8 } };
    expect(featureRollExpression(c, { dice: '1d8+{mod:wis}', kind: 'heal' })).toBe('1d8');
    expect(featureRollExpression(c, { dice: '1d8+{mod:cha}', kind: 'heal' })).toBe('1d8-1');
    expect(featureRollExpression(c, { dice: '{mod:cha}+3', kind: 'other' })).toBe('-1+3');
    expect(featureRollExpression(c, { dice: '{mod:cha}', kind: 'damage' })).toBe('1');
    expect(featureRollExpression(c, { dice: '{mod:wis}d8', kind: 'damage' })).toBe('1d8');
    expect(featureRollExpression(c, { dice: '1d10+0', kind: 'damage' })).toBe('1d10');
  });
});

describe('my turn at a glance', () => {
  it('sorts attacks, features and ready spells by Action, Bonus Action and Reaction', async () => {
    const { turnPlan, attackOutcome } = await import('../attacks');
    const c: Character = {
      ...newCharacter({ name: 'T' }),
      attacks: [{ id: 'a', name: 'Longsword', bonus: '+5', damage: '1d8+3 Slashing', range: '5 ft', notes: '' }],
      features: [{ id: 'f', name: 'Second Wind', source: 'Fighter 1', description: '', activation: 'bonus', uses: { max: 2, used: 1, recharge: 'short' } }],
      spells: [
        { id: 's1', name: 'Shield', level: 1, prepared: true, notes: '', castingTime: 'Reaction, when you are hit' },
        { id: 's2', name: 'Misty Step', level: 2, prepared: false, notes: '', castingTime: 'Bonus Action' },
        { id: 's3', name: 'Fire Bolt', level: 0, prepared: false, notes: '', castingTime: 'Action' },
      ],
    };
    const plan = turnPlan(c, 30);
    expect(plan.action.map((x) => x.name)).toEqual(['Longsword', 'Fire Bolt']);
    expect(plan.bonus.map((x) => [x.name, x.detail])).toEqual([['Second Wind', '1/2']]);
    expect(plan.reaction.map((x) => x.name)).toEqual(['Shield', 'opportunityAttack']);
    expect(attackOutcome(15, 12, 15)).toBe('hit');
    expect(attackOutcome(25, 1, 15)).toBe('miss');
    expect(attackOutcome(5, 20, 15)).toBe('crit');
  });
});

describe('improvised weapons (2024)', () => {
  it('1d4 + STR, STR to hit without the Proficiency Bonus', () => {
    const c = newCharacter({ name: 'I' });
    expect(improvisedAttack({ abilities: { ...c.abilities, str: 16 } })).toMatchObject({ bonus: '+3', damage: '1d4+3' });
    expect(improvisedAttack({ abilities: { ...c.abilities, str: 8 } })).toMatchObject({ bonus: '-1', damage: '1d4-1' });
  });
});
