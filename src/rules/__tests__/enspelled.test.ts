import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { castFromItem, itemSpells } from '../attacks';
import { buildLibrary } from '../builder';
import { enspelledChoices, enspelledNumbers, enspelledRule, enspelledSpell } from '../enspelled';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { lastChargeRule } from '../lastCharge';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('Enspelled items', () => {
  it('knows the schools and levels of each item and rarity', () => {
    expect(enspelledRule('enspelled-armor-uncommon')).toEqual({ schools: ['abjuration', 'illusion'], minLevel: 0, maxLevel: 1 });
    expect(enspelledRule('enspelled-staff-legendary')).toEqual({ schools: undefined, minLevel: 6, maxLevel: 8 });
    expect(enspelledRule('staff-of-power')).toBeUndefined();
    expect(enspelledNumbers(0)).toEqual({ dc: 13, atk: 5 });
    expect(enspelledNumbers(3)).toEqual({ dc: 15, atk: 7 });
    expect(enspelledNumbers(5)).toEqual({ dc: 17, atk: 9 });
    expect(enspelledNumbers(8)).toEqual({ dc: 18, atk: 10 });
  });
  it('offers only fitting spells, 2024 versions first', () => {
    const armor = enspelledChoices(lib.spells, enspelledRule('enspelled-armor-uncommon')!);
    expect(armor.some((s) => s.id === 'shield')).toBe(true);
    expect(armor.some((s) => s.id === 'magic-missile')).toBe(false);
    expect(armor.every((s) => s.level <= 1 && ['abjuration', 'illusion'].includes(s.school))).toBe(true);
    expect(armor.some((s) => s.id === 'shield-2014' && lib.spells.shield)).toBe(false);
    const weapon = enspelledChoices(lib.spells, enspelledRule('enspelled-weapon-rare')!);
    expect(weapon.some((s) => s.id === 'fireball')).toBe(true);
    expect(enspelledSpell(lib.spells, { itemId: 'enspelled-weapon-rare', enspelledSpellId: 'shield' })).toBeUndefined();
  });
  it('casts the stored spell for 1 charge with the item numbers', () => {
    const staff = { ...itemFromDef(lib.items['enspelled-staff-rare']), enspelledSpellId: 'fireball', attuned: true, equipped: true, inHand: true };
    const c: Character = { ...newCharacter({ name: 'A' }), inventory: [staff] };
    const [s] = itemSpells(lib, staff);
    expect(s).toMatchObject({ spellId: 'fireball', cost: 1, left: 6, level: 3, dc: 15, atk: 7 });
    const out = castFromItem(c, lib, staff.id, 'fireball', false);
    expect(out?.character.inventory[0].chargesUsed).toBe(1);
    expect(itemSpells(lib, { ...staff, enspelledSpellId: undefined })).toEqual([]);
  });
  it('the staff risks its magic on the last charge', () => {
    expect(lastChargeRule(lib.items['enspelled-staff-rare'].text)).toMatchObject({ failOn: 1, keeps: true });
  });
});
