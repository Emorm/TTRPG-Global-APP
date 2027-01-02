import { describe, expect, it } from 'vitest';

import { endCondition } from '../classLines';
import { featureCost } from '../resources';
import { monkButtons, monkLines } from '../monk';
import type { Character } from '../types';
import { build, subclassesOf, textOnly } from './wamAudit';

const feat = (c: Character, name: string) => c.features.find((f) => f.name === name)!;

describe('Audit: no Monk feature stays text only', { timeout: 60_000 }, () => {
  for (const cls of ['monk', 'monk-2014']) {
    it(`${cls} (base), levels 5 and 20`, () => {
      expect(textOnly(cls, 5)).toEqual([]);
      expect(textOnly(cls, 20)).toEqual([]);
    });
    for (const sub of subclassesOf('monk')) {
      it(`${cls} ${sub.id}`, () => expect(textOnly(cls, 20, sub.id)).toEqual([]));
    }
  }
});

describe('Monk mechanics that used to be text only', () => {
  it('Self-Restoration ends Charmed, Frightened or Poisoned on the sheet', () => {
    const c = { ...build('monk', 10), conditions: ['poisoned'] } as Character;
    expect(monkButtons(c, feat(c, 'Self-Restoration'))).toEqual([{ kind: 'endCondition', conditions: ['charmed', 'frightened', 'poisoned'] }]);
    expect(endCondition(c, 'poisoned')!.conditions).toEqual([]);
    expect(endCondition(c, 'charmed')).toBeUndefined();
    const old = build('monk-2014', 7);
    expect(monkButtons(old, feat(old, 'Stillness of Mind'))).toEqual([{ kind: 'endCondition', conditions: ['charmed', 'frightened'] }]);
  });

  it('Slow Fall and Extra Attack report their numbers', () => {
    const c = build('monk', 6);
    expect(monkLines(c, feat(c, 'Slow Fall'))[0].params).toEqual({ amount: 30 });
    expect(monkLines(c, feat(c, 'Extra Attack'))[0].params).toEqual({ count: 2 });
  });

  it('Toxic Touch costs 1 Focus Point; Toxic Blood rolls the Martial Arts die when Bloodied', () => {
    const c = build('monk', 11, 'venom');
    expect(featureCost(c, feat(c, 'Toxic Touch'))?.amount).toBe(1);
    expect(monkButtons(c, feat(c, 'Toxic Blood'))).toEqual([{ kind: 'roll', dice: '1d6', label: 'poison' }]);
    const hurt = { ...c, hp: { ...c.hp, current: 1 } };
    expect(monkButtons(hurt, feat(hurt, 'Toxic Blood'))[0]).toMatchObject({ dice: hurt.unarmed?.die });
  });

  it('astral arms: Deflect Energy rolls 1d10 + WIS (+ Monk level in the UA)', () => {
    const c = build('monk', 11, 'astral-self');
    expect(monkButtons(c, feat(c, 'Body of the Astral Self'))[0]).toEqual({ kind: 'roll', dice: '1d10+2', label: 'reduce' });
    const ua = build('monk', 11, 'way-of-the-astral-self-ua2014');
    expect(monkButtons(ua, feat(ua, 'Awakening of the Astral Self'))[0]).toEqual({ kind: 'roll', dice: '1d10+13', label: 'reduce' });
  });
});
