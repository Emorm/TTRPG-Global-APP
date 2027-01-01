import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { newCharacter } from '../../rules';
import { buildLibrary } from '../../rules/builder';
import { dawn, giveCustomItem } from '../../rules/customItems';
import { itemFromDef } from '../../rules/items';
import { toOceanAbyss } from '../ocean/toOcean';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('custom items on the printed sheet', () => {
  it('each item adds its sheet fragment once, in place of its plain inventory line', () => {
    let c = newCharacter({ name: 'Hertta' });
    for (const id of ['quiver-of-elements', 'quiver-of-elements']) c = giveCustomItem(c, lib, id);
    // The Energy Bow is the catalogue's DMG item: printed like any magic weapon.
    c = { ...c, inventory: [...c.inventory, { ...itemFromDef(lib.items['energy-bow'], lib.items.longbow), attuned: true, equipped: true }] };
    c = dawn(c, () => 0).character;
    const oa = toOceanAbyss(c, lib.beasts, { items: lib.items });
    expect(oa.magicItems?.map((m) => m.name)).toEqual(expect.arrayContaining(['Quiver of Elements']));
    expect(oa.magicItems?.filter((m) => m.name === 'Quiver of Elements')).toHaveLength(1);
    // The arrows are one consumable line, with their count.
    expect(oa.consumables?.filter((x) => /elemental arrows/i.test(x.name ?? ''))).toEqual([{ name: expect.stringMatching(/Elemental arrows.*4/) }]);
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
