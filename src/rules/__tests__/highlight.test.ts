import { describe, expect, it } from 'vitest';

import { highlightRules } from '../highlight';

const marked = (s: string) => highlightRules(s).filter((p) => p.kind).map((p) => [p.kind, p.text]);

describe('rules text colour coding (as in the All Spells doc)', () => {
  it('marks rolls, damage, actions, Concentration, conditions and healing', () => {
    expect(marked('Each creature in a 15-foot cone makes a Dexterity saving throw, taking 3d6 Fire damage on a failed save.')).toEqual([
      ['roll', 'Dexterity saving throw'],
      ['damage', '3d6 Fire damage'],
    ]);
    expect(marked('Make a ranged spell attack. On a hit, the target takes 1d10 + 4 Force damage.')).toEqual([
      ['roll', 'ranged spell attack'],
      ['damage', '1d10 + 4 Force damage'],
    ]);
    expect(marked('As a Bonus Action you can move it (Concentration). It has the Prone condition. Roll 5d8.')).toEqual([
      ['action', 'Bonus Action'],
      ['concentration', 'Concentration'],
      ['condition', 'Prone condition'],
      ['damage', '5d8'],
    ]);
    expect(marked('The target regains 2d6 Hit Points and gains 5 Temporary Hit Points.')).toEqual([
      ['healing', 'regains 2d6 Hit Points'],
      ['healing', '5 Temporary Hit Points'],
    ]);
    expect(marked('a DC 15 Intelligence (Investigation) check')).toEqual([['roll', 'DC 15 Intelligence (Investigation) check']]);
  });

  it('gives the text back unchanged', () => {
    const s = 'A Wisdom save or 2d6 Psychic damage, as a Reaction.';
    expect(highlightRules(s).map((p) => p.text).join('')).toBe(s);
  });
});
