import { describe, expect, it } from 'vitest';

import { castWays, defaultWayIndex } from '../casting';
import { newCharacter } from '../factory';
import type { Character, Spell } from '../types';

describe('the casting way offered first', () => {
  it('skips a used-up free cast and prefers a slot to a ritual', () => {
    expect(defaultWayIndex([{ kind: 'free', left: 0, max: 1 }, { kind: 'slot', level: 1, left: 2 }])).toBe(1);
    expect(defaultWayIndex([{ kind: 'ritual' }, { kind: 'slot', level: 1, left: 1 }])).toBe(1);
    expect(defaultWayIndex([{ kind: 'ritual' }, { kind: 'slot', level: 1, left: 0 }])).toBe(0);
    expect(defaultWayIndex([{ kind: 'slot', level: 1, left: 0 }, { kind: 'slot', level: 2, left: 0 }])).toBe(0);
    expect(defaultWayIndex([{ kind: 'free', left: 1, max: 1 }, { kind: 'slot', level: 1, left: 2 }])).toBe(0);
  });
});


describe('unprepared spells (2024)', () => {
  const wizard: Character = {
    ...newCharacter({ name: 'W' }),
    level: 3,
    className: 'Wizard',
    casterType: 'full',
    classes: [{ classId: 'wizard', name: 'Wizard', level: 3, hitDie: 6, caster: 'full', spellAbility: 'int' }],
    features: [{ id: 'ra', name: 'Ritual Adept', source: 'Wizard', description: '' } as Character['features'][number]],
  };
  const detect: Spell = { id: 'dm', spellId: 'detect-magic', name: 'Detect Magic', level: 1, prepared: false, ritual: true, classId: 'wizard', notes: '' } as Spell;

  it('an unprepared spellbook ritual is ritual-only; prepared, it can use slots', () => {
    expect(castWays(wizard, detect).map((w) => w.kind)).toEqual(['ritual']);
    expect(castWays(wizard, { ...detect, prepared: true }).map((w) => w.kind)).toEqual(['ritual', 'slot', 'slot']);
  });

  it('an unprepared non-ritual spell has no way to be cast', () => {
    expect(castWays(wizard, { ...detect, ritual: false })).toEqual([]);
    expect(castWays(wizard, { ...detect, ritual: false, alwaysPrepared: true }).map((w) => w.kind)).toEqual(['slot', 'slot']);
  });
});
