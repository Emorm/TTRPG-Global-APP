import { describe, expect, it } from 'vitest';

import { afterReactions, damageReactions } from '../damageReactions';
import { newCharacter } from '../factory';
import type { Feature } from '../types';

const f = (name: string, description: string): Feature => ({ id: name, name, source: 'x', description, activation: 'reaction' });

describe('damage-cutting reactions', () => {
  const c = {
    ...newCharacter({ name: 'M' }),
    level: 6,
    classes: [{ classId: 'monk', name: 'Monk', level: 4, hitDie: 8, caster: 'none' }, { classId: 'rogue', name: 'Rogue', level: 2, hitDie: 8, caster: 'none' }],
    features: [
      f('Uncanny Dodge', "When an attacker you can see hits you with an attack roll, use your Reaction to halve the attack's damage against you (round down)."),
      f('Slow Fall', 'When you fall, reduce the falling damage you take by five times your Monk level.'),
      f('Cunning Action', 'Dash, Disengage or Hide as a Bonus Action.'),
    ],
  } as Parameters<typeof damageReactions>[0];

  it('finds Uncanny Dodge (halve) and Slow Fall (5 × Monk level)', () => {
    expect(damageReactions(c)).toEqual([
      { id: 'Uncanny Dodge', name: 'Uncanny Dodge', kind: 'halve' },
      { id: 'Slow Fall', name: 'Slow Fall', kind: 'reduce', amount: 20 },
    ]);
  });

  it('applies them', () => {
    const [dodge, fall] = damageReactions(c);
    expect(afterReactions(15, [dodge])).toBe(7);
    expect(afterReactions(25, [fall])).toBe(5);
    expect(afterReactions(10, [fall])).toBe(0);
  });
});
