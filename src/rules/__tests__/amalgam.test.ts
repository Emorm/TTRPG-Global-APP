import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { amalgamate } from '../amalgam';
import { buildLibrary } from '../builder';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('amalgam items', () => {
  it('fuses a trident with lightning and fish command into one weapon', () => {
    const parts = [lib.items['trident-of-fish-command'], lib.items['javelin-of-lightning']];
    const a = amalgamate(parts, 'john-trident', 'Trident of Lightning and Fish Command', 'mine');
    expect(a).toMatchObject({ id: 'john-trident', name: 'Trident of Lightning and Fish Command', source: 'mine' });
    // The first part with a weapon shape gives the item its shape.
    expect(a.weapon ?? a.baseItem).toEqual(parts[0].weapon ?? parts[0].baseItem);
    expect(a.text).toContain('Trident of Fish Command');
    expect(a.text).toContain('Javelin of Lightning');
    expect(a.attunement).toBeTruthy();
    expect(a.spells?.map((s) => s.id) ?? []).toEqual(expect.arrayContaining((parts[0].spells ?? []).map((s) => s.id)));
  });

  it('stacks flat bonuses, keeps the best +N and the highest rarity', () => {
    const a = amalgamate([lib.items['ring-of-protection'], lib.items['cloak-of-protection']], 'x', 'Both', 'mine');
    expect(a.effects?.ac).toBe(2);
    expect(a.effects?.saves).toBe(2);
    const w = amalgamate(
      [
        { id: 'a', name: 'A', source: 's', category: 'weapon', rarity: 'uncommon', effects: { bonus: 1 }, text: '', charges: { max: 3, recharge: 'dawn' } },
        { id: 'b', name: 'B', source: 's', category: 'wondrous', rarity: 'rare', effects: { bonus: 2, resistances: ['fire'] }, text: '', charges: { max: 2 } },
      ],
      'w',
      '',
      'mine',
    );
    expect(w.name).toBe('A + B');
    expect(w.effects).toMatchObject({ bonus: 2, resistances: ['fire'] });
    expect(w.rarity).toBe('rare');
    expect(w.charges).toEqual({ max: 5, recharge: 'dawn' });
  });
});
