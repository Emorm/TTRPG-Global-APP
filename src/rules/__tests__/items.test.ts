import { describe, expect, it } from 'vitest';

import { SRD_ARMOR_ITEMS, SRD_WEAPON_ITEMS } from '../../content/srd/items';
import type { ItemDef } from '../../content/types';
import { spellSaveDC } from '../abilities';
import { newCharacter } from '../factory';
import { attackTest, masteryAfterRoll } from '../attacks';
import { applyItems, baseItemOptions, findItemDef, itemFromDef, stripItems, summarizeItems, unversioned } from '../items';
import { initiativeBonus, saveBonus, savingThrow, skillCheck } from '../proficiency';
import type { Character, Item } from '../types';

const MAGIC: ItemDef[] = [
  { id: 'ring-of-protection', name: 'Ring of Protection', source: 'srd', category: 'ring', rarity: 'rare', attunement: true, slot: 'ring', effects: { ac: 1, saves: 1 }, text: '' },
  { id: 'cloak-of-protection', name: 'Cloak of Protection', source: 'srd', category: 'wondrous', rarity: 'uncommon', attunement: true, slot: 'cloak', effects: { ac: 1, saves: 1 }, text: '' },
  { id: 'bracers-of-defense', name: 'Bracers of Defense', source: 'srd', category: 'wondrous', rarity: 'rare', attunement: true, slot: 'bracers', effects: { ac: 2, acWhen: 'noArmorNoShield' }, text: '' },
  { id: 'gauntlets-of-ogre-power', name: 'Gauntlets of Ogre Power', source: 'srd', category: 'wondrous', rarity: 'uncommon', attunement: true, slot: 'gloves', effects: { setScore: { str: 19 } }, text: '' },
  { id: 'belt-of-dwarvenkind', name: 'Belt of Dwarvenkind', source: 'srd', category: 'wondrous', rarity: 'rare', attunement: true, slot: 'belt', effects: { scoreBonus: { con: 2 }, scoreMax: 20, darkvision: 60, resistances: ['poison'] }, text: '' },
  { id: 'weapon-plus-2', name: '+2 Weapon', source: 'srd', category: 'weapon', rarity: 'rare', baseItem: { kind: 'weapon' }, effects: { bonus: 2 }, text: '' },
  { id: 'armor-plus-1', name: '+1 Armor', source: 'srd', category: 'armor', rarity: 'rare', baseItem: { kind: 'armor' }, effects: { bonus: 1 }, text: '' },
  { id: 'flame-tongue', name: 'Flame Tongue', source: 'srd', category: 'weapon', rarity: 'rare', attunement: true, baseItem: { kind: 'weapon', options: ['weapon:melee'] }, text: '' },
  { id: 'rod-of-the-pact-keeper-plus-1', name: 'Rod of the Pact Keeper, +1', source: 'srd', category: 'rod', rarity: 'uncommon', attunement: { classes: ['warlock'] }, effects: { spellAttack: 1, spellDc: 1 }, text: '' },
  { id: 'winged-boots', name: 'Winged Boots', source: 'srd', category: 'wondrous', rarity: 'uncommon', attunement: true, slot: 'boots', effects: { fly: 'walk' }, text: '' },
  { id: 'mithral-armor', name: 'Mithral Armor', source: 'srd', category: 'armor', rarity: 'uncommon', baseItem: { kind: 'armor', options: ['armor:medium', 'armor:heavy'] }, effects: { noStrength: true, noStealthPenalty: true }, text: '' },
  { id: 'robe-of-the-archmagi', name: 'Robe of the Archmagi', source: 'srd', category: 'wondrous', rarity: 'legendary', attunement: { classes: ['wizard'] }, slot: 'body', effects: { baseAc: 15, spellAttack: 2, spellDc: 2 }, text: '' },
  { id: 'ring-of-resistance', name: 'Ring of Resistance', source: 'srd', category: 'ring', rarity: 'rare', slot: 'ring', effects: { chooseResistance: [] }, text: '' },
  { id: 'ashen-band', name: 'Ashen Band', source: 'wow', category: 'ring', rarity: 'legendary', attunement: true, slot: 'ring', effects: { castingScore: { bonus: 2, max: 30 }, exhaustionImmunity: true }, text: '' },
  { id: 'sentinel-shield', name: 'Sentinel Shield', source: 'srd', category: 'shield', rarity: 'uncommon', armor: { category: 'shield', ac: 2 }, effects: { initiative: 0, notes: ['Advantage on Initiative rolls'] }, text: '' },
];
const lib = { items: Object.fromEntries([...SRD_WEAPON_ITEMS, ...SRD_ARMOR_ITEMS, ...MAGIC].map((d) => [d.id, d])) };
const def = (id: string) => lib.items[id];

function hero(over: Partial<Character> = {}): Character {
  return newCharacter({
    name: 'Test',
    className: 'Fighter',
    level: 5,
    abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 12, cha: 8 },
    savingThrows: ['str', 'con'],
    training: { armor: ['light', 'medium', 'heavy', 'shields'], weapons: ['simple', 'martial'], otherWeapons: '', tools: '', languages: '', masteries: ['Longsword'] },
    acRules: {},
    ...over,
  });
}
const worn = (id: string, extra: Partial<Item> = {}): Item => ({ ...itemFromDef(def(id)), equipped: true, ...extra });
const magic = (id: string, base: string, extra: Partial<Item> = {}): Item => ({ ...itemFromDef(def(id), def(base)), equipped: true, ...extra });

describe('item catalogue', () => {
  it('finds items by id and by name (old inventories)', () => {
    expect(findItemDef(lib, { name: 'chain mail' })?.id).toBe('chain-mail');
    expect(findItemDef(lib, { name: 'Leather' })?.id).toBe('leather-armor');
    expect(findItemDef(lib, { name: 'Rope', itemId: 'longsword' })?.id).toBe('longsword');
  });

  it('lists the mundane items a magic item can be made from', () => {
    const melee = baseItemOptions(lib, def('flame-tongue')).map((d) => d.id);
    expect(melee).toContain('longsword');
    expect(melee).not.toContain('longbow');
    expect(baseItemOptions(lib, def('armor-plus-1')).map((d) => d.id)).not.toContain('shield');
    const item = itemFromDef(def('flame-tongue'), def('longsword'));
    expect(item).toMatchObject({ name: 'Flame Tongue (Longsword)', baseItemId: 'longsword', requiresAttunement: true, weight: 3 });
  });
});

describe('item effects', () => {
  it('computes AC from armor, DEX cap, shield and magic bonuses', () => {
    const c = hero({ inventory: [magic('armor-plus-1', 'half-plate-armor'), worn('shield')] });
    // Half plate 15 + DEX 2 (cap 2) + 1 magic + shield 2
    expect(applyItems(c, lib).armorClass).toBe(20);
    const ring = hero({ inventory: [worn('chain-mail'), worn('ring-of-protection', { attuned: true })] });
    expect(applyItems(ring, lib).armorClass).toBe(17);
  });

  it('only counts attunement items while attuned', () => {
    const c = hero({ inventory: [worn('chain-mail'), worn('ring-of-protection')] });
    const s = summarizeItems(c, lib);
    expect(applyItems(c, lib).armorClass).toBe(16);
    expect(s.warnings).toContainEqual({ type: 'notAttuned', item: 'Ring of Protection' });
  });

  it('Bracers of Defense need no armor and no shield', () => {
    const bare = hero({ inventory: [worn('bracers-of-defense', { attuned: true })] });
    expect(applyItems(bare, lib).armorClass).toBe(14);
    const armored = hero({ inventory: [worn('leather-armor'), worn('bracers-of-defense', { attuned: true })] });
    expect(applyItems(armored, lib).armorClass).toBe(13);
  });

  it('sets and raises ability scores, and takes it all off again', () => {
    const c = hero({ inventory: [worn('gauntlets-of-ogre-power', { attuned: true }), worn('belt-of-dwarvenkind', { attuned: true })] });
    const on = applyItems(c, lib);
    expect(on.abilities.str).toBe(19);
    expect(on.abilities.con).toBe(16);
    expect(on.defenses.resistances).toContain('poison');
    expect(on.senses).toContain('Darkvision 60 ft (Belt of Dwarvenkind)');
    // Applying twice changes nothing; stripping restores the base character.
    expect(applyItems(on, lib)).toEqual(on);
    const off = stripItems(on);
    expect(off.abilities).toEqual(c.abilities);
    expect(off.defenses.resistances).toEqual([]);
    expect(off.senses).toBe(c.senses);
  });

  it('a higher score is not lowered by a set-score item', () => {
    const strong = hero({ abilities: { str: 20, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, inventory: [worn('gauntlets-of-ogre-power', { attuned: true })] });
    expect(applyItems(strong, lib).abilities.str).toBe(20);
  });

  it('adds save, spell and initiative bonuses', () => {
    const c = hero({
      className: 'Warlock',
      classes: [{ classId: 'warlock', name: 'Warlock', level: 5, hitDie: 8, caster: 'pact', spellAbility: 'cha' }],
      spellcastingAbility: 'cha',
      inventory: [worn('cloak-of-protection', { attuned: true }), worn('ring-of-protection', { attuned: true }), worn('rod-of-the-pact-keeper-plus-1', { attuned: true })],
    });
    const on = applyItems(c, lib);
    expect(saveBonus(on, 'str')).toBe(3 + 3 + 2);
    expect(spellSaveDC(on)).toBe(8 + 3 - 1 + 1);
    expect(initiativeBonus(on)).toBe(2);
    expect(summarizeItems(c, lib).warnings.filter((w) => w.type === 'attuneRule')).toEqual([]);
  });

  it('builds weapon attacks with magic bonus, finesse and mastery', () => {
    const c = hero({ inventory: [magic('weapon-plus-2', 'longsword'), worn('rapier')] });
    const attacks = applyItems(c, lib).attacks;
    const sword = attacks.find((a) => a.name === '+2 Weapon (Longsword)');
    expect(sword).toMatchObject({ bonus: '+8', damage: '1d8+5 Slashing' });
    expect(sword?.notes).toContain('Mastery: Sap');
    expect(attacks.find((a) => a.name === 'Rapier')).toMatchObject({ bonus: '+6', damage: '1d8+3 Piercing' });
    // Re-applying keeps one row per weapon.
    expect(applyItems(applyItems(c, lib), lib).attacks).toHaveLength(3); // two weapons + Unarmed Strike
  });

  it('adds item bonuses to typed-in AC for characters without acRules', () => {
    const c = hero({ acRules: undefined, armorClass: 15, inventory: [worn('ring-of-protection', { attuned: true })] });
    const on = applyItems(c, lib);
    expect(on.armorClass).toBe(16);
    expect(stripItems(on).armorClass).toBe(15);
  });
});

describe('more item effects', () => {
  it('Robe of the Archmagi sets base AC 15 + DEX without armor', () => {
    const c = hero({ inventory: [worn('robe-of-the-archmagi', { attuned: true })] });
    expect(applyItems(c, lib).armorClass).toBe(17);
    const armored = hero({ inventory: [worn('robe-of-the-archmagi', { attuned: true }), worn('leather-armor')] });
    expect(applyItems(armored, lib).armorClass).toBe(13);
  });

  it('raises the spellcasting ability and grants Exhaustion immunity, and takes both off again', () => {
    const c = hero({ spellcastingAbility: 'wis', inventory: [worn('ashen-band', { attuned: true })] });
    const on = applyItems(c, lib);
    expect(on.abilities.wis).toBe(14);
    expect(on.defenses.exhaustionImmune).toBe(true);
    const off = stripItems(on);
    expect(off.abilities.wis).toBe(12);
    expect(off.defenses.exhaustionImmune).toBeUndefined();
  });

  it('gives the picked resistance, and warns until one is picked', () => {
    const none = hero({ inventory: [worn('ring-of-resistance')] });
    expect(summarizeItems(none, lib).warnings).toContainEqual({ type: 'choiceMissing', item: 'Ring of Resistance' });
    const fire = hero({ inventory: [worn('ring-of-resistance', { choice: 'fire' })] });
    expect(applyItems(fire, lib).defenses.resistances).toEqual(['fire']);
  });
});

describe('item warnings', () => {
  it('flags armor and shields without training, Strength and Stealth', () => {
    const wizard = hero({
      abilities: { str: 8, dex: 14, con: 14, int: 16, wis: 12, cha: 8 },
      training: { armor: [], weapons: ['simple'], otherWeapons: '', tools: '', languages: '' },
      inventory: [worn('plate-armor'), worn('shield'), worn('longsword')],
    });
    const s = summarizeItems(wizard, lib);
    const types = s.warnings.map((w) => w.type);
    expect(types).toEqual(expect.arrayContaining(['armorUntrained', 'shieldUntrained', 'strength', 'stealth', 'weaponUntrained']));
    expect(s.speed).toBe(-10);
    // No shield bonus without training: plate 18 only.
    expect(applyItems(wizard, lib).armorClass).toBe(18);
  });

  it('Mithral armor has no Strength requirement or Stealth Disadvantage', () => {
    const weak = hero({ abilities: { str: 8, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, inventory: [magic('mithral-armor', 'plate-armor')] });
    const s = summarizeItems(weak, lib);
    expect(s.warnings).toEqual([]);
    expect(s.speed).toBe(0);
    expect(s.ac).toBe(18);
  });

  it('flags two armors, two shields, slots, duplicates and a fourth attunement', () => {
    const c = hero({
      inventory: [
        worn('chain-mail'),
        worn('leather-armor'),
        worn('shield'),
        worn('sentinel-shield'),
        worn('ring-of-protection', { attuned: true }),
        worn('ring-of-protection', { attuned: true }),
        worn('cloak-of-protection', { attuned: true }),
        worn('winged-boots', { attuned: true }),
      ],
    });
    const s = summarizeItems(c, lib);
    const types = s.warnings.map((w) => w.type);
    expect(types).toEqual(expect.arrayContaining(['twoArmors', 'twoShields', 'duplicate', 'attunedMax']));
    // Two rings are fine; the duplicate ring's effects count once.
    expect(types).not.toContain('slot');
    expect(s.saves).toBe(2);
    expect(s.senses).toContain('Fly Speed equal to Speed (Winged Boots)');
  });

  it('flags an attunement the character does not qualify for', () => {
    const c = hero({ inventory: [worn('rod-of-the-pact-keeper-plus-1', { attuned: true })] });
    expect(summarizeItems(c, lib).warnings).toContainEqual({ type: 'attuneRule', item: 'Rod of the Pact Keeper, +1', rule: 'warlock' });
  });
});

describe('unversioned', () => {
  it('lets 2014 class and species versions meet attunement rules', () => {
    expect(unversioned('cleric-2014')).toBe('cleric');
    expect(unversioned('ranger-revised-ua2014')).toBe('ranger');
    expect(unversioned('elf-2014')).toBe('elf');
    expect(unversioned('cleric (2014)')).toBe('cleric');
    expect(unversioned('fighter')).toBe('fighter');
  });
});

describe('Weapon Mastery (2024)', () => {
  it('a mastered weapon row knows its save DC and Graze damage; Topple asks for a save on a hit', () => {
    const c = applyItems(hero({ inventory: [worn('longsword')] }), lib);
    const row = c.attacks.find((a) => a.name === 'Longsword')!;
    // STR 16 (+3), PB 3 at level 5.
    expect(row.mastery).toEqual({ kind: 'sap', dc: 14, graze: 3 });
    expect(masteryAfterRoll(row, 'hit')).toEqual({ key: 'sap', dc: 14 });
    expect(masteryAfterRoll(row, 'miss')).toBeUndefined();
    expect(masteryAfterRoll({ ...row, mastery: { kind: 'graze', dc: 14, graze: 3 } }, 'miss')).toEqual({ key: 'graze', graze: 3 });
  });

  it('Nick makes the Light extra attack part of the Attack action', () => {
    const c = applyItems(hero({ inventory: [worn('scimitar'), worn('dagger', { id: 'd2' })], training: { armor: [], weapons: ['simple', 'martial'], otherWeapons: '', tools: '', languages: '', masteries: ['Scimitar'] } }), lib);
    const light = c.attacks.find((a) => a.id.endsWith(':light'))!;
    expect(light.notes).toContain('Nick');
  });
});

describe('gear penalties on rolls (2024)', () => {
  it('armor without training: Disadvantage on STR and DEX tests and attacks', () => {
    const c = applyItems(hero({ inventory: [worn('chain-mail'), worn('longsword')], training: { armor: [], weapons: ['simple', 'martial'], otherWeapons: '', tools: '', languages: '' } }), lib);
    expect(savingThrow(c, 'str').mode).toBe('disadvantage');
    expect(savingThrow(c, 'str').disadvantageFrom).toEqual(['Chain Mail']);
    expect(savingThrow(c, 'con').mode).toBe('normal');
    const row = c.attacks.find((a) => a.name === 'Longsword')!;
    expect(attackTest(c, row)?.mode).toBe('disadvantage');
  });

  it('a Stealth penalty from armor', () => {
    const c = applyItems(hero({ inventory: [worn('chain-mail')] }), lib);
    expect(skillCheck(c, 'stealth').mode).toBe('disadvantage');
    expect(skillCheck(c, 'athletics').mode).toBe('normal');
  });

  it('a Heavy weapon needs STR 13 for melee', () => {
    const weak = applyItems(hero({ abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 12, cha: 8 }, inventory: [worn('greataxe')] }), lib);
    const row = weak.attacks.find((a) => a.name === 'Greataxe')!;
    expect(row.disadvantage).toEqual(['Heavy (STR 13)']);
    expect(attackTest(weak, row)?.mode).toBe('disadvantage');
    const strong = applyItems(hero({ inventory: [worn('greataxe')] }), lib);
    expect(strong.attacks.find((a) => a.name === 'Greataxe')!.disadvantage).toBeUndefined();
  });

  it('a Versatile weapon held alone gets a two-handed row with the bigger die', () => {
    const c = applyItems(hero({ inventory: [worn('longsword')] }), lib);
    const two = c.attacks.find((a) => a.name === 'Longsword (two-handed)')!;
    expect(two.damage).toMatch(/^1d10\+3/);
    const withShield = applyItems(hero({ inventory: [worn('longsword'), worn('shield')] }), lib);
    expect(withShield.attacks.some((a) => a.name.endsWith('(two-handed)'))).toBe(false);
  });
});
