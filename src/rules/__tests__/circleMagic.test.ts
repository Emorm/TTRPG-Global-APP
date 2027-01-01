import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { castSpell, castWays } from '../casting';
import { circleHelpOptions, circleReady, helpCircle } from '../circleMagic';
import { newCharacter } from '../factory';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('Circle Magic', () => {
  it('marks the Heroes of Faerûn circle spells with their helper rules', () => {
    expect(lib.spells.doomtide.circle).toEqual({ minHelpers: 5, helperSlot: 3, concentration: false });
    expect(lib.spells.dirge.circle?.minHelpers).toBe(2);
    expect(circleReady(lib.spells.doomtide, 4)).toBe(false);
    expect(circleReady(lib.spells.doomtide, 5)).toBe(true);
    expect(circleReady(lib.spells.fireball, 5)).toBe(false);
  });
  it('a Circle Doomtide needs no Concentration; the normal one does', () => {
    const base = newCharacter({ name: 'W', className: 'Wizard', level: 7 });
    const c: Character = { ...base, spells: [{ id: 's1', spellId: 'doomtide', name: 'Doomtide', level: 4, prepared: true, notes: '', concentration: true }] };
    const way = castWays(c, c.spells[0]).find((w) => w.kind === 'slot')!;
    expect(castSpell(c, 's1', way)?.character.concentration?.spellId).toBe('s1');
    expect(castSpell(c, 's1', way, { circleNoConcentration: true })?.character.concentration).toBeUndefined();
  });
  it('a helper spends one slot of the level picked', () => {
    const c = newCharacter({ name: 'H', className: 'Wizard', level: 7 });
    const o = circleHelpOptions(c, 3).find((x) => x.level === 4)!;
    expect(helpCircle(c, o)?.slotsUsed[3]).toBe(1);
  });
});
