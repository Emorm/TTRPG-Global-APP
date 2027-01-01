/**
 * Item mechanics beyond flat bonuses, each worked out by hand on a premade: switchable effects,
 * class-limited spell bonuses, Proficiency Bonus, HP per level, a minimum Speed, death saves and
 * Hit Dice, feature save DCs, weapon riders, spell riders and paired items. The last check makes
 * sure fusing items (amalgams) keeps every effect key.
 */
import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import type { ItemEffects } from '../../content/types';
import { toOceanAbyss } from '../../print/ocean/toOcean';
import { abilityModifier, newCharacter, pbOf, proficiencyBonus, saveBonus, spellAttackBonus, spellSaveDC, type Character, type Item, type Spell } from '..';
import { mergeEffects } from '../amalgam';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter, spellFields } from '../builder';
import { featureSaveDc } from '../featureDc';
import { combineItems, itemFromDef, liveEffects, WEAPON_ATTACK_PREFIX } from '../items';
import { rollNumbersDetailed, spellNumbers } from '../spellMath';
import { buildRuleSet } from '../modules';
import { deathSave, spendHitDie } from '../vitals';

const lib = buildLibrary(BUILT_IN_PACKS);

function premade(id: string, level: number): Character {
  const p = PREMADES.find((x) => x.id === id)!;
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
}
/** Put items on (armor and weapons from the start come off unless kept). */
function wear(ch: Character, items: Item[], keep = false): Character {
  const inventory = [...ch.inventory.map((i) => (keep ? i : { ...i, equipped: false })), ...items.map((i) => ({ ...i, equipped: true, attuned: !!i.requiresAttunement }))];
  return refreshCharacter({ ...ch, inventory }, lib);
}
const item = (id: string, extra: Partial<Item> = {}): Item => ({ ...itemFromDef(lib.items[id]!), ...extra });
const weapon = (base: string, magic: string, extra: Partial<Item> = {}): Item => ({ ...combineItems(lib, base, [magic])!, ...extra });
const row = (ch: Character, it: Item, suffix = '') => ch.attacks.find((a) => a.id === `${WEAPON_ATTACK_PREFIX}${it.id}${suffix}`);
const spellOf = (id: string): Spell => ({ id, ...spellFields(lib.spells[id]!), prepared: true }) as Spell;
const zero = () => 0;
const DEFAULT_RULES = buildRuleSet();

describe('switchable effects', () => {
  it('Flame Tongue adds 2d6 Fire only while ablaze', () => {
    const off = weapon('longsword', 'flame-tongue');
    const on = { ...off, switchedOn: true };
    expect(row(wear(premade('fighter', 5), [off]), off)?.extra).toBeUndefined();
    expect(row(wear(premade('fighter', 5), [on]), on)?.extra).toEqual([{ dice: '2d6', type: 'Fire' }]);
  });

  it('Bloodrage Greataxe adds +2 to attack and damage while switched on', () => {
    const off = weapon('greataxe', 'bloodrage-greataxe');
    const a = row(wear(premade('barbarian', 5), [off]), off)!;
    const b = row(wear(premade('barbarian', 5), [{ ...off, switchedOn: true }]), off)!;
    expect(parseInt(b.bonus, 10) - parseInt(a.bonus, 10)).toBe(2);
    expect(Number(/[+-]\d+/.exec(b.damage)![0]) - Number(/[+-]\d+/.exec(a.damage)![0])).toBe(2);
  });

  it('a switched-on +N adds to the item’s own +N', () => {
    expect(liveEffects({ bonus: 1, toggle: { label: 'x', effects: { bonus: 2 } } }, true)?.bonus).toBe(3);
    expect(liveEffects({ bonus: 1, toggle: { label: 'x', effects: { bonus: 2 } } }, false)?.bonus).toBe(1);
  });
});

describe('spell bonuses for some classes only', () => {
  it('Rod of the Pact Keeper helps a Warlock’s spells, not a Wizard’s', () => {
    const rod = item('rod-of-the-pact-keeper-plus-2');
    const lock = premade('warlock', 5);
    expect(spellSaveDC(wear(lock, [rod], true))! - spellSaveDC(lock)!).toBe(2);
    expect(spellAttackBonus(wear(lock, [rod], true))! - spellAttackBonus(lock)!).toBe(2);
    const wiz = premade('wizard', 5);
    expect(spellSaveDC(wear(wiz, [rod], true))).toBe(spellSaveDC(wiz));
  });
});

describe('Proficiency Bonus from items', () => {
  it('Ioun Stone of Mastery raises PB by 1 everywhere: saves, spell DC, attacks and the print', () => {
    const wiz = premade('wizard', 5);
    const stone = wear(wiz, [item('ioun-stone-mastery')], true);
    expect(pbOf(stone)).toBe(proficiencyBonus(5) + 1);
    expect(spellSaveDC(stone)! - spellSaveDC(wiz)!).toBe(1);
    const prof = wiz.savingThrows[0];
    expect(saveBonus(stone, prof) - saveBonus(wiz, prof)).toBe(1);
    const printed = toOceanAbyss(stone, lib.beasts) as unknown as { combat: Record<string, string> };
    expect(printed.combat.proficiencyBonus).toBe('+4');
  });
});

describe('Hit Points, Speed, death saves and Hit Dice', () => {
  it('Berserker Axe adds 1 HP per level, and taking it off removes it', () => {
    const ch = premade('barbarian', 7);
    const axe = weapon('greataxe', 'berserker-axe');
    const on = wear(ch, [axe]);
    expect(on.hp.max - ch.hp.max).toBe(7);
    const off = refreshCharacter({ ...on, inventory: on.inventory.filter((i) => i.id !== axe.id) }, lib);
    expect(off.hp.max).toBe(ch.hp.max);
  });

  it('Boots of Striding and Springing: Speed 30 even in Heavy Armor without the Strength', () => {
    const wiz = premade('wizard', 3);
    const plate = item('plate-armor');
    const slowed = wear(wiz, [plate]);
    expect(slowed.speed).toBe(wiz.speed - 10);
    const booted = wear(wiz, [plate, item('boots-of-striding-and-springing')]);
    expect(booted.speed).toBe(Math.max(30, wiz.speed));
  });

  it('Periapt of Wound Closure: a death save of 9 or lower counts as 10, and Hit Dice heal double', () => {
    const ch = wear(premade('fighter', 5), [item('periapt-of-wound-closure')], true);
    const dying = { ...ch, hp: { ...ch.hp, current: 0 }, deathSaves: { successes: 0, failures: 0 } };
    expect(deathSave(dying, 4, DEFAULT_RULES).character.deathSaves.successes).toBe(1);
    expect(deathSave(dying, 1, DEFAULT_RULES).character.deathSaves.failures).toBe(0);
    const hurt = { ...ch, hp: { ...ch.hp, current: 1 } };
    const healed = spendHitDie(hurt, 5, DEFAULT_RULES)!.character.hp.current;
    expect(healed - 1).toBe(2 * (5 + abilityModifier(ch.abilities.con)));
  });

  it('Ashen Band of Wisdom: a Hit Die of 1 counts as 2', () => {
    const ch = wear(premade('cleric', 5), [item('ashen-band-of-wisdom')], true);
    const hurt = { ...ch, hp: { ...ch.hp, current: 1 } };
    expect(spendHitDie(hurt, 1, DEFAULT_RULES)!.character.hp.current - 1).toBe(Math.max(1, 2 + abilityModifier(ch.abilities.con)));
  });
});

describe('feature save DCs', () => {
  it('a Monk feature with a save DC, raised by a Dragonhide Belt', () => {
    const monk = premade('monk', 6);
    const f = monk.features.find((x) => featureSaveDc(monk, x));
    expect(f, 'a monk feature with a save DC').toBeDefined();
    const base = featureSaveDc(monk, f!)!;
    expect(base.dc).toBe(8 + pbOf(monk) + abilityModifier(monk.abilities.wis));
    const belted = wear(monk, [item('dragonhide-belt-plus-2')], true);
    expect(featureSaveDc(belted, belted.features.find((x) => x.id === f!.id)!)!.dc).toBe(base.dc + 2);
  });

  it('a species feature uses its own ability (Dragonborn breath: CON)', () => {
    const pal = premade('paladin', 5);
    const breath = pal.features.find((x) => /breath weapon/i.test(x.name));
    expect(breath).toBeDefined();
    expect(featureSaveDc(pal, breath!)?.dc).toBe(8 + pbOf(pal) + abilityModifier(pal.abilities.con));
  });
});

describe('weapon riders', () => {
  it('Vicious Weapon: an extra 2d6 of the weapon’s own type', () => {
    const w = weapon('longsword', 'vicious-weapon');
    expect(row(wear(premade('fighter', 5), [w]), w)?.extra).toEqual([{ dice: '2d6', type: 'Slashing' }]);
  });

  it('Dwarven Thrower: a thrown row with 1d8 Force; the melee row has none', () => {
    const w = weapon('warhammer', 'dwarven-thrower');
    const ch = wear(premade('cleric', 5), [w]);
    expect(row(ch, w)?.extra).toBeUndefined();
    expect(row(ch, w, ':thrown')?.extra).toEqual([{ dice: '1d8', type: 'Force' }]);
    expect(row(ch, w, ':thrown')?.range).toBe('20/60 ft');
  });

  it('Bloodshed Blade adds the CON modifier (at least +1) to its damage', () => {
    const plain = item('longsword');
    const w = weapon('longsword', 'bloodshed-blade');
    const ch = premade('fighter', 5);
    const flat = (d: string) => Number(/^\d+d\d+([+-]\d+)?/.exec(d)![1] ?? 0);
    expect(flat(row(wear(ch, [w]), w)!.damage) - flat(row(wear(ch, [plain]), plain)!.damage)).toBe(Math.max(1, abilityModifier(ch.abilities.con)));
  });

  it('Demon Armor: Unarmed Strikes deal 1d8 Slashing with +1', () => {
    const ch = wear(premade('fighter', 5), [weapon('plate-armor', 'demon-armor')]);
    const ua = ch.attacks.find((a) => a.id === `${WEAPON_ATTACK_PREFIX}unarmed`)!;
    const str = abilityModifier(ch.abilities.str);
    expect(ua.damage).toBe(`1d8+${str + 1} Slashing`);
  });

  it('Ashen Band of Endless Might: melee damage dice of 1 count as 2', () => {
    const w = item('longsword');
    const ch = wear(premade('fighter', 5), [w, item('ashen-band-of-endless-might')]);
    expect(row(ch, w)?.rolls?.minDie).toBe(2);
  });
});

describe('paired items and Darkvision', () => {
  it('Hammer of Thunderbolts adds 4 Strength (max 30) with a Belt of Giant Strength', () => {
    const ch = premade('fighter', 5);
    const belt = item('belt-of-giant-strength-hill');
    const hammer = weapon('maul', 'hammer-of-thunderbolts');
    expect(wear(ch, [belt]).abilities.str).toBe(21);
    expect(wear(ch, [belt, hammer]).abilities.str).toBe(25);
    // The 2014 hammer needs both the belt and the gauntlets.
    const old = weapon('maul', 'hammer-of-thunderbolts-2014');
    expect(wear(ch, [belt, old]).abilities.str).toBe(21);
    expect(wear(ch, [belt, item('gauntlets-of-ogre-power'), old]).abilities.str).toBe(25);
  });

  it('Goggles of Night: Darkvision 60 ft, or 60 ft farther for an Elf', () => {
    const elf = premade('wizard', 3);
    const have = Number(/Darkvision (\d+)/.exec(elf.senses)![1]);
    expect(wear(elf, [item('goggles-of-night')], true).senses).toContain(`Darkvision ${have + 60} ft (Goggles of Night)`);
    const human = premade('fighter', 3);
    expect(wear(human, [item('goggles-of-night')], true).senses).toMatch(/Darkvision 60 ft \(Goggles of Night\)/);
  });

  it('Axe of the Dwarvish Lords (2014): a dwarf gains Poison Immunity, others do not', () => {
    const axe = () => weapon('battleaxe', 'axe-of-the-dwarvish-lords-2014');
    expect(wear(premade('cleric', 5), [axe()]).defenses.immunities).toContain('poison');
    expect(wear(premade('fighter', 5), [axe()]).defenses.immunities).not.toContain('poison');
  });
});

describe('spell riders', () => {
  it('Ashen Band of Unmatched Destruction: spell damage dice of 1 count as 2', () => {
    const ch = wear(premade('wizard', 5), [item('ashen-band-of-unmatched-destruction')], true);
    const n = spellNumbers(ch, spellOf('fireball'), 3).find((x) => x.kind === 'damage')!;
    expect(n.minDie).toBe(2);
    expect(n.min).toBe(16);
    const r = rollNumbersDetailed(n, zero)[0];
    expect(r.dice.every((d) => d === 2)).toBe(true);
    expect(r.total).toBe(16);
  });

  it('Ashen Band of Endless Destruction: +3 to a spell’s damage', () => {
    const wiz = premade('wizard', 5);
    const ch = wear(wiz, [item('ashen-band-of-endless-destruction')], true);
    const before = spellNumbers(wiz, spellOf('fireball'), 3).find((x) => x.kind === 'damage')!;
    const after = spellNumbers(ch, spellOf('fireball'), 3).find((x) => x.kind === 'damage')!;
    expect(after.flat - before.flat).toBe(3);
  });

  it('Staff of Light and Shadow (Benediction): healing spells as if one slot higher', () => {
    const cleric = premade('cleric', 5);
    const staff = item('staff-of-light-and-shadow', { choice: 'radiant', switchedOn: true });
    const ch = wear(cleric, [staff], true);
    const plain = spellNumbers(cleric, spellOf('cure-wounds'), 2).find((x) => x.kind === 'heal')!;
    const raised = spellNumbers(ch, spellOf('cure-wounds'), 1).find((x) => x.kind === 'heal')!;
    expect(raised.dice).toEqual(plain.dice);
  });

  it('Imbued Wood Focus: +1 to spell damage of the chosen type only', () => {
    const wiz = premade('wizard', 5);
    const ch = wear(wiz, [item('imbued-wood-focus', { choice: 'fire' })], true);
    const fire = (c: Character) => spellNumbers(c, spellOf('fire-bolt')).find((x) => x.kind === 'damage')!.flat;
    const cold = (c: Character) => spellNumbers(c, spellOf('ray-of-frost')).find((x) => x.kind === 'damage')!.flat;
    expect(fire(ch) - fire(wiz)).toBe(1);
    expect(cold(ch)).toBe(cold(wiz));
  });

  it('Dragon-Touched Focus (chromatic, stirring): +1d6 to slot spells of its types', () => {
    const wiz = premade('wizard', 5);
    const ch = wear(wiz, [item('dragon-touched-focus-stirring', { switchedOn: true })], true);
    expect(spellNumbers(ch, spellOf('fireball'), 3).find((x) => x.kind === 'damage')!.extraDice).toEqual([{ count: 1, sides: 6 }]);
    expect(spellNumbers(ch, spellOf('fire-bolt')).find((x) => x.kind === 'damage')!.extraDice).toBeUndefined();
  });
});

describe('amalgams', () => {
  it('fusing items keeps every effect key', () => {
    // Required<ItemEffects>: the typecheck fails here when a new key is added and not listed.
    const all: Required<ItemEffects> = {
      bonus: 1,
      ac: 1,
      acWhen: 'noArmor',
      saves: 1,
      spellAttack: 1,
      spellDc: 1,
      healDice: '1d4',
      initiative: 1,
      setScore: { str: 19 },
      scoreBonus: { con: 2 },
      scoreMax: 22,
      speed: 10,
      fly: 30,
      swim: 30,
      climb: 30,
      darkvision: 60,
      resistances: ['fire'],
      immunities: ['poison'],
      vulnerabilities: ['cold'],
      conditionImmunities: ['charmed'],
      baseAc: 13,
      castingScore: { bonus: 2, max: 30 },
      chooseResistance: [],
      exhaustionImmunity: true,
      noStrength: true,
      noStealthPenalty: true,
      notes: ['x'],
      damageType: 'force',
      noAmmo: true,
      shots: [{ id: 'x', name: 'x' }],
      usedUp: true,
      makesAmmo: { name: 'arrow', count: 1 },
      mods: [{ target: 'ac', value: 1 }],
      toggle: { label: 'x', effects: { bonus: 1 } },
      spellClasses: ['warlock'],
      spellDamage: { flat: 1 },
      spellMinDie: { damage: 2 },
      weaponMinDie: { melee: 2 },
      healUpcast: 1,
      pb: 1,
      hpPerLevel: 1,
      minSpeed: 30,
      deathSaveMin: 10,
      hitDiceDouble: true,
      featureDc: { bonus: 1, classes: ['monk'] },
      damageAbility: 'con',
      unarmed: { die: '1d8' },
      paired: { items: ['belt-of-giant-strength'], ability: 'str', bonus: 4, max: 30 },
      speciesEffects: { species: ['dwarf'], effects: { pb: 1 } },
      darkvisionPlus: 60,
    };
    const merged = mergeEffects([all, { notes: ['y'] }])!;
    // An empty chooseResistance list (any type) is kept as an empty list.
    const missing = Object.keys(all).filter((k) => !(k in merged));
    expect(missing).toEqual([]);
  });
});
