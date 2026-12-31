import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { newCharacter } from '../../rules';
import { buildLibrary } from '../../rules/builder';
import { giveCustomItem, setCounter } from '../../rules/customItems';
import { toOceanAbyss } from '../ocean/toOcean';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('custom items on the printed sheet', () => {
  it('each item adds its sheet fragment once, in place of its plain inventory line', () => {
    let c = newCharacter({ name: 'Hertta' });
    for (const id of ['energy-bow', 'quiver-of-elements', 'energy-bow']) c = giveCustomItem(c, lib, id);
    const quiver = c.inventory.find((i) => i.itemId === 'quiver-of-elements')!;
    c = setCounter(c, quiver.id, 'elemental-arrows', 6)!;
    c = { ...c, inventory: c.inventory.map((i) => (i.itemId === 'energy-bow' ? { ...i, attuned: true, equipped: true } : i)) };
    const oa = toOceanAbyss(c, lib.beasts, { items: lib.items });
    expect(oa.magicItems).toEqual([{ name: 'Energy Bow', attuned: true }, { name: 'Quiver of Elements', attuned: undefined }]);
    expect(oa.consumables).toEqual([{ name: 'Elemental arrows (max 10): 6' }]);
    expect(oa.attacks?.filter((a) => a.name?.startsWith('Energy Bow'))).toHaveLength(1);
    expect(oa.features?.filter((f) => f.name === 'Quiver of Elements')).toHaveLength(1);
    expect(oa.equipment?.items ?? '').not.toContain('Quiver of Elements');
  });

  it('the Crown adds its at-will Hunter\'s Mark to the spells, once', () => {
    const c = giveCustomItem(newCharacter({ name: 'Atilla' }), lib, 'crown-of-the-drowned-choir');
    const oa = toOceanAbyss(c, lib.beasts, { items: lib.items });
    expect(oa.spells?.filter((s) => s.name === "Hunter's Mark")).toHaveLength(1);
    expect(oa.features?.map((f) => f.name)).toEqual(expect.arrayContaining(['Crown: Mark the Prey', 'Crown: The Choir Roars']));
  });
});
