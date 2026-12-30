import { describe, expect, it } from 'vitest';

import { castingBlocked } from '../casting';
import { newCharacter } from '../factory';
import type { Character, Feature } from '../types';

const base = newCharacter({ name: 'C' });
const form = (how: 'wildShape' | 'polymorph'): Character => ({ ...base, wildShape: { known: [], active: { beastId: 'wolf', name: 'Wolf', how } } });
const beastSpells = { id: 'bs', name: 'Beast Spells', description: '' } as Feature;

describe('casting blocked (2024)', () => {
  it('free to cast normally', () => expect(castingBlocked(base)).toBeUndefined());
  it('not while raging', () => expect(castingBlocked({ ...base, effects: [{ id: 'r', name: 'Rage' }] })).toBe('rage'));
  it('not in Wild Shape or Polymorph', () => {
    expect(castingBlocked(form('wildShape'))).toBe('wildShape');
    expect(castingBlocked(form('polymorph'))).toBe('polymorph');
  });
  it('Beast Spells allows it, but not with a costly material', () => {
    const druid = { ...form('wildShape'), features: [beastSpells] };
    expect(castingBlocked(druid, 'a feather')).toBeUndefined();
    expect(castingBlocked(druid, 'a diamond worth 300+ GP')).toBe('wildShape');
  });
});
