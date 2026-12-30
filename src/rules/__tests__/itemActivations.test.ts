import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { activateItem, activationProblem, itemActivations } from '../itemActivations';
import { itemFromDef } from '../items';
import { restItemSpells } from '../attacks';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('item activations written in the text', () => {
  it('Cloak of Billowing: a Bonus Action that lasts 1 minute', () => {
    const [a] = itemActivations(lib.items['cloak-of-billowing']);
    expect(a).toMatchObject({ kind: 'bonus', duration: '1 minute' });
    const cloak = { ...itemFromDef(lib.items['cloak-of-billowing']), equipped: true };
    const c = { ...newCharacter({ name: 'C' }), inventory: [cloak] };
    const next = activateItem(c, lib, cloak.id, a)!;
    expect(next.effects?.some((e) => e.name === cloak.name && e.duration === '1 minute')).toBe(true);
  });

  it('must be worn first', () => {
    const cloak = itemFromDef(lib.items['cloak-of-billowing']);
    const c = { ...newCharacter({ name: 'C' }), inventory: [cloak] };
    expect(activationProblem(c, lib, cloak.id, itemActivations(lib.items['cloak-of-billowing'])[0])).toBe('notActive');
  });

  it('Boots of Speed toggle on; Gem of Seeing spends a charge', () => {
    expect(itemActivations(lib.items['boots-of-speed'])[0]).toMatchObject({ kind: 'bonus', toggle: true });
    const gem = itemActivations(lib.items['gem-of-seeing'])[0];
    expect(gem).toMatchObject({ kind: 'action', cost: 1, duration: '10 minutes' });
  });

  it('once-a-day uses come back on a Long Rest', () => {
    const a = itemActivations(lib.items['dagger-of-venom'])[0];
    expect(a.once).toBe(true);
    const dagger = { ...itemFromDef(lib.items['dagger-of-venom'], lib.items.dagger), equipped: true };
    const c = { ...newCharacter({ name: 'C' }), inventory: [dagger] };
    const used = activateItem(c, lib, dagger.id, a)!;
    expect(activationProblem(used, lib, dagger.id, a)).toBe('used');
    const rested = { ...used, inventory: restItemSpells(used.inventory) };
    expect(activationProblem(rested, lib, dagger.id, a)).toBeUndefined();
  });

  it('"expend 1 charge" counts as well as "spend 1 charge"', () => {
    const def = { ...lib.items['gem-of-seeing'], text: 'As a Magic action, expend 1 charge to see.' };
    expect(itemActivations(def)[0].cost).toBe(1);
  });

  it("a wand's own spells are not listed twice", () => {
    expect(itemActivations(lib.items['wand-of-magic-missiles'])).toEqual([]);
  });

  it('a Flame Tongue set ablaze adds its 2d6 Fire to that weapon', () => {
    const a = itemActivations(lib.items['flame-tongue'])[0];
    const sword = { ...itemFromDef(lib.items['flame-tongue'], lib.items.longsword), equipped: true, attuned: true };
    const c = { ...newCharacter({ name: 'C' }), inventory: [sword] };
    const lit = activateItem(c, lib, sword.id, a)!;
    const fx = lit.effects?.find((e) => e.id.startsWith('item:'));
    expect(fx?.mods).toEqual([{ target: 'damage', value: '2d6', weapons: ['Longsword'], label: `${sword.name} (Fire)` }]);
  });
});
