import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { autoStore, containerLoad, fitsIn, moveItem, overfull } from '../containers';
import { newCharacter } from '../factory';
import { carriedWeight, removeItem } from '../inventory';
import { itemFromDef } from '../items';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('containers', () => {
  const quiver = itemFromDef(lib.items.quiver);
  const arrows = itemFromDef(lib.items.arrows);
  const bag = itemFromDef(lib.items['bag-of-holding']);
  const maul = itemFromDef(lib.items.maul);
  const base = { ...newCharacter({ name: 'C' }), inventory: [quiver, arrows, bag, maul] };

  it('a Quiver holds Arrows only, and 20 of them', () => {
    expect(fitsIn(base, lib, quiver, arrows)).toBe(true);
    expect(fitsIn(base, lib, quiver, maul)).toBe(false);
    const c = moveItem(base, arrows.id, quiver.id);
    expect(containerLoad(c, quiver.id).count).toBe(20);
    expect(overfull(c, lib, quiver)).toBe(false);
    const more = { ...c, inventory: c.inventory.map((i) => (i.id === arrows.id ? { ...i, quantity: 25 } : i)) };
    expect(overfull(more, lib, quiver)).toBe(true);
  });

  it('new Arrows go straight into a Quiver with room', () => {
    const more = itemFromDef(lib.items.arrows);
    expect(autoStore(base, lib, more).containerId).toBe(quiver.id);
    const full = moveItem(base, arrows.id, quiver.id);
    expect(autoStore(full, lib, more).containerId).toBeUndefined();
    expect(autoStore(base, lib, maul).containerId).toBeUndefined();
  });

  it('what is in a Bag of Holding weighs nothing; the bag still does', () => {
    const before = carriedWeight(base, false);
    const c = moveItem(base, maul.id, bag.id);
    expect(carriedWeight(c, false)).toBe(before - maul.weight);
    expect(containerLoad(c, bag.id).lb).toBe(maul.weight);
  });

  it('no container inside itself, and removing a container leaves its contents loose', () => {
    const c = moveItem(base, quiver.id, bag.id);
    expect(fitsIn(c, lib, quiver, bag)).toBe(false);
    expect(fitsIn(c, lib, bag, bag)).toBe(false);
    const gone = removeItem(moveItem(c, arrows.id, quiver.id), quiver.id);
    expect(gone.inventory.find((i) => i.id === arrows.id)?.containerId).toBeUndefined();
  });
});
