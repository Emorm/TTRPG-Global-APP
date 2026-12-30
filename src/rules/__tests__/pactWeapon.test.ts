import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { spendAmmo } from '../ammo';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { applyItems, itemFromDef, WEAPON_ATTACK_PREFIX } from '../items';
import { bondPactWeapon, conjurePactWeapon, endPact, isPactOfTheBlade, pactWeapon, pactWeaponChoices } from '../pactWeapon';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);

const warlock = (): Character => {
  const c = newCharacter({ name: 'W' });
  return { ...c, level: 5, abilities: { ...c.abilities, str: 8, dex: 10, cha: 18 }, training: { ...c.training, weapons: ['simple'] } };
};

describe('Pact of the Blade (2024)', () => {
  it('offers mundane Simple and Martial melee weapons only', () => {
    const names = pactWeaponChoices(lib.items).map((d) => d.name);
    expect(names).toContain('Greatsword');
    expect(names).not.toContain('Longbow');
  });

  it('a conjured weapon is proficient, uses CHA and can deal Radiant', () => {
    const c = applyItems(conjurePactWeapon(warlock(), lib.items.greatsword, 'radiant'), lib);
    const w = pactWeapon(c)!;
    const row = c.attacks.find((a) => a.id === `${WEAPON_ATTACK_PREFIX}${w.id}`)!;
    expect(row.bonus).toBe('+7'); // CHA +4, PB +3
    expect(row.damage).toBe('2d6+4 Radiant');
  });

  it('bonding another weapon dismisses the conjured one; ending clears the bond', () => {
    const axe = { ...itemFromDef(lib.items.battleaxe), id: 'axe' };
    let c = conjurePactWeapon({ ...warlock(), inventory: [axe] }, lib.items.greatsword);
    c = bondPactWeapon(c, 'axe');
    expect(c.inventory.map((i) => i.id)).toEqual(['axe']);
    expect(c.inventory[0].pact).toEqual({ damageType: undefined });
    expect(endPact(c).inventory[0].pact).toBeUndefined();
  });
});

describe('Energy Bow', () => {
  it('deals Force damage and fires no arrows', () => {
    const bow = { ...itemFromDef(lib.items['energy-bow'], lib.items.longbow), id: 'bow', equipped: true, attuned: true };
    const arrows = { ...itemFromDef(lib.items.arrows), id: 'arrows' };
    const c = applyItems({ ...warlock(), inventory: [bow, arrows], training: { ...warlock().training, weapons: ['simple', 'martial'] } }, lib);
    const row = c.attacks.find((a) => a.id === `${WEAPON_ATTACK_PREFIX}bow`)!;
    expect(row.damage).toMatch(/Force$/);
    expect(spendAmmo(c, lib, row.id)).toMatchObject({ conjured: true, character: c });
  });
});

describe('which feature holds the pact', () => {
  it('finds the 2024 invocation, the 2014 boon and the plain name, not invocations that only need it', () => {
    expect(isPactOfTheBlade('Eldritch Invocations: Pact of the Blade')).toBe(true);
    expect(isPactOfTheBlade('Pact Boon: Pact of the Blade')).toBe(true);
    expect(isPactOfTheBlade('Pact of the Blade')).toBe(true);
    expect(isPactOfTheBlade('Pact of the Blade (2014)')).toBe(true);
    expect(isPactOfTheBlade('Eldritch Invocations: Thirsting Blade')).toBe(false);
    expect(isPactOfTheBlade('Eldritch Invocations: Eldritch Smite')).toBe(false);
  });
});
