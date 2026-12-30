import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { ammoFor, nextAmmoBonus, spendAmmo, withFlatBonus } from '../ammo';
import { applyItems, itemFromDef, WEAPON_ATTACK_PREFIX } from '../items';
import type { Feature, Item } from '../types';

// The real built-in catalogue, the way the Inventory adds "Armor, +1" etc. (magic item + its base).
const lib = buildLibrary(BUILT_IN_PACKS);
const byName = (name: string) => Object.values(lib.items).find((d) => d.name === name)!;
const gear = (magicName: string, baseId?: string): Item => ({ ...itemFromDef(byName(magicName), baseId ? lib.items[baseId] : undefined), equipped: true });
const plain = (id: string): Item => ({ ...itemFromDef(lib.items[id]), equipped: true });

function fighter(inventory: Item[], features: Feature[] = []) {
  const c0 = newCharacter({ name: 'F' });
  return applyItems(
    {
      ...c0,
      level: 5,
      abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 10 },
      training: { ...c0.training, armor: ['light', 'medium', 'heavy', 'shields'], weapons: ['simple', 'martial'] },
      // Builder characters carry AC rules, so AC is worked out from what they wear.
      acRules: {},
      features,
      inventory,
    },
    lib,
  );
}
const attack = (c: ReturnType<typeof fighter>, item: Item) => c.attacks.find((a) => a.id === `${WEAPON_ATTACK_PREFIX}${item.id}`)!;

describe('+N armor, shields, weapons and ammunition from the catalogue', () => {
  it('Armor +1/+2/+3 on Chain Mail adds to AC', () => {
    expect(fighter([plain('chain-mail')]).armorClass).toBe(16);
    expect(fighter([gear('Armor, +1', 'chain-mail')]).armorClass).toBe(17);
    expect(fighter([gear('Armor, +2', 'chain-mail')]).armorClass).toBe(18);
    expect(fighter([gear('Armor, +3', 'chain-mail')]).armorClass).toBe(19);
  });

  it('Shield +1/+2/+3 adds on top of the shield’s +2', () => {
    expect(fighter([plain('chain-mail'), plain('shield')]).armorClass).toBe(18);
    expect(fighter([plain('chain-mail'), gear('Shield, +1')]).armorClass).toBe(19);
    expect(fighter([plain('chain-mail'), gear('Shield, +2')]).armorClass).toBe(20);
    expect(fighter([gear('Armor, +1', 'chain-mail'), gear('Shield, +3')]).armorClass).toBe(22);
  });

  it('Weapon +1/+3 adds to attack and damage', () => {
    const base = plain('longsword');
    const p1 = gear('Weapon, +1', 'longsword');
    const p3 = gear('Weapon, +3', 'longsword');
    // STR +3, proficiency +3
    expect(attack(fighter([base]), base)).toMatchObject({ bonus: '+6' });
    expect(attack(fighter([base]), base).damage).toMatch(/^1d8\+3 Slashing/);
    expect(attack(fighter([p1]), p1).bonus).toBe('+7');
    expect(attack(fighter([p1]), p1).damage).toMatch(/^1d8\+4 Slashing/);
    expect(attack(fighter([p3]), p3).bonus).toBe('+9');
    expect(attack(fighter([p3]), p3).damage).toMatch(/^1d8\+6 Slashing/);
  });

  it('a +1 ranged weapon uses DEX plus its bonus', () => {
    const bow = gear('Weapon, +1', 'longbow');
    // DEX +2, proficiency +3, +1
    expect(attack(fighter([bow]), bow).bonus).toBe('+6');
    expect(attack(fighter([bow]), bow).damage).toMatch(/^1d8\+3 Piercing/);
  });

  it('+1 Ammunition adds to a plain bow’s attack and damage while it is the ammunition used', () => {
    const bow = plain('longbow');
    const arrows: Item = { ...gear('Ammunition, +1', 'arrows'), equipped: false, quantity: 10 };
    const c = fighter([bow, arrows]);
    const row = attack(c, bow);
    const shot = nextAmmoBonus(c, lib, row.id);
    expect(shot?.bonus).toBe(1);
    const shown = withFlatBonus(row, shot!.bonus);
    expect([row.bonus, shown.bonus]).toEqual(['+5', '+6']);
    expect(shown.damage).toMatch(/^1d8\+3 Piercing/);
    // Plain arrows add nothing; magic ones are fired first.
    const plainArrows: Item = { ...plain('arrows'), equipped: false, quantity: 20 };
    expect(nextAmmoBonus(fighter([bow, plainArrows]), lib, row.id)).toBeUndefined();
    expect(nextAmmoBonus(fighter([bow, plainArrows, arrows]), lib, row.id)?.item.name).toBe(arrows.name);
  });

  it('withFlatBonus handles no modifier and negative ones', () => {
    const a = { id: 'x', name: 'x', bonus: '+2', damage: '1d6 Piercing' } as Parameters<typeof withFlatBonus>[0];
    expect(withFlatBonus(a, 2)).toMatchObject({ bonus: '+4', damage: '1d6+2 Piercing' });
    expect(withFlatBonus({ ...a, bonus: '-1', damage: '1d4-1 Bludgeoning' }, 1)).toMatchObject({ bonus: '+0', damage: '1d4 Bludgeoning' });
  });
});

describe('ammunition weapons (2024)', () => {
  it('every ammunition weapon finds its ammunition and a shot uses one piece', () => {
    const pairs: [string, string, number][] = [['longbow', 'arrows', 20], ['shortbow', 'arrows', 20], ['hand-crossbow', 'bolts', 20], ['light-crossbow', 'bolts', 20], ['heavy-crossbow', 'bolts', 20], ['sling', 'sling-bullets', 20], ['blowgun', 'needles', 50], ['musket', 'firearm-bullets', 10], ['pistol', 'firearm-bullets', 10]];
    for (const [w, a, count] of pairs) {
      const weapon = plain(w);
      const ammo = itemFromDef(lib.items[a]);
      expect(ammo.quantity, a).toBe(count);
      const c = fighter([weapon, ammo]);
      const id = `${WEAPON_ATTACK_PREFIX}${weapon.id}`;
      expect(ammoFor(c, lib, id).ammo.map((x) => x.id), w).toEqual([ammo.id]);
      expect(spendAmmo(c, lib, id)?.item?.quantity, w).toBe(count - 1);
    }
  });

  it('the Blowgun deals a flat 1 + modifier, and +1 Needles add to it', () => {
    const gun = plain('blowgun');
    const c = fighter([gun]);
    expect(attack(c, gun).damage).toBe('3 Piercing');
    const magicNeedles: Item = { ...gear('Ammunition, +1', 'needles'), equipped: false, quantity: 10 };
    const c2 = fighter([gun, magicNeedles]);
    const shown = withFlatBonus(attack(c2, gun), nextAmmoBonus(c2, lib, attack(c2, gun).id)!.bonus);
    expect(shown.damage).toBe('4 Piercing');
  });

  it('Loading limits shots with Extra Attack, unless Crossbow Expert (crossbows only)', () => {
    const xbow = plain('heavy-crossbow');
    const musket = plain('musket');
    const extra = { id: 'ea', name: 'Extra Attack', source: '', description: '' } as unknown as Feature;
    const expert = { id: 'ce', name: 'Crossbow Expert', source: '', description: '' } as unknown as Feature;
    const note = /Loading: one shot per action/;
    expect(attack(fighter([xbow]), xbow).notes).not.toMatch(note);
    expect(attack(fighter([xbow], [extra]), xbow).notes).toMatch(note);
    expect(attack(fighter([xbow], [extra, expert]), xbow).notes).not.toMatch(note);
    expect(attack(fighter([musket], [extra, expert]), musket).notes).toMatch(note);
  });

  it('a Hand Crossbow with another Light weapon gets the Light extra attack; loading needs a free hand unless Crossbow Expert', () => {
    const dagger = plain('dagger');
    const hx = plain('hand-crossbow');
    const expert = { id: 'ce', name: 'Crossbow Expert', source: '', description: '' } as unknown as Feature;
    const c = fighter([dagger, hx]);
    const light = c.attacks.find((a) => a.id === `${WEAPON_ATTACK_PREFIX}${hx.id}:light`);
    expect(light?.notes).toMatch(/Light: extra attack/);
    expect(light?.notes).toMatch(/free hand/);
    expect(attack(c, hx).notes).toMatch(/free hand/);
    const withExpert = fighter([dagger, hx], [expert]);
    expect(withExpert.attacks.find((a) => a.id === `${WEAPON_ATTACK_PREFIX}${hx.id}:light`)?.notes).not.toMatch(/free hand/);
    // Alone in one hand it loads with the other.
    expect(attack(fighter([hx]), hx).notes).not.toMatch(/free hand/);
  });
});
