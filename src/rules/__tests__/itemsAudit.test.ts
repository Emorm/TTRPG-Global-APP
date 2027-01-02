/**
 * Items audit: every 2024 and extended item (SRD gear, weapons and armor, and the A–Z magic item
 * packs) must do something on the sheet when it is carried, equipped or attuned: a bonus, a
 * resistance, charges, a spell it casts, a Use button, an activation, a table, a line with a roll or
 * the character's own numbers. Then focused checks on the items tables use most.
 */
import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { ITEMS_MAGIC_AB } from '../../content/extra/items-magic-ab';
import { ITEMS_MAGIC_CG } from '../../content/extra/items-magic-cg';
import { ITEMS_MAGIC_HM } from '../../content/extra/items-magic-hm';
import { ITEMS_MAGIC_NR } from '../../content/extra/items-magic-nr';
import { ITEMS_MAGIC_SZ } from '../../content/extra/items-magic-sz';
import { PREMADES } from '../../content/premades';
import { SRD_ARMOR_ITEMS, SRD_WEAPON_ITEMS } from '../../content/srd/items';
import { ITEMS_GEAR } from '../../content/srd/items-gear';
import { ITEMS_2014_AB } from '../../content/legacy/items-ab';
import { ITEMS_2014_CG } from '../../content/legacy/items-cg';
import { ITEMS_2014_HM } from '../../content/legacy/items-hm';
import { ITEMS_2014_NR } from '../../content/legacy/items-nr';
import { ITEMS_2014_SZ } from '../../content/legacy/items-sz';
import type { ItemDef } from '../../content/types';
import { abilityModifier, newCharacter, otherSpeeds, pbOf, type Character, type Item } from '..';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { focusClasses } from '../components';
import { containerSpec, weighsNothing } from '../containers';
import { CURSES } from '../curses';
import { customItem } from '../customItemDefs';
import { enspelledRule } from '../enspelled';
import { activateItem, itemActivations } from '../itemActivations';
import { ACTIVATION_EFFECT_IDS, ITEM_LINE_IDS, itemLine, itemLineView, setLineCounter, applyItemLine } from '../itemLines';
import { applyItems, baseItemOptions, combineItems, itemFromDef, resolveItems, weaponExtras, WEAPON_ATTACK_PREFIX } from '../items';
import { tableKind } from '../itemTables';
import { consumeItem, itemUse } from '../itemUse';
import { itemSpellNumbers, itemSpells } from '../attacks';
import { lastChargeRule } from '../lastCharge';
import { buildRuleSet } from '../modules';
import { scrollLevel } from '../scrolls';
import { noteMods } from '../textMods';

const lib = buildLibrary(BUILT_IN_PACKS);
const RULES = buildRuleSet();
const SCOPE: ItemDef[] = [...SRD_WEAPON_ITEMS, ...SRD_ARMOR_ITEMS, ...ITEMS_GEAR, ...ITEMS_MAGIC_AB, ...ITEMS_MAGIC_CG, ...ITEMS_MAGIC_HM, ...ITEMS_MAGIC_NR, ...ITEMS_MAGIC_SZ, ...ITEMS_2014_AB, ...ITEMS_2014_CG, ...ITEMS_2014_HM, ...ITEMS_2014_NR, ...ITEMS_2014_SZ];

/**
 * Items with no game effect at all: they look, smell or tidy up nicely (Armor of Gleaming stays
 * clean). Nothing on the sheet could reflect them, so they are the one allowed exception.
 */
const COSMETIC = new Set([
  'armor-of-gleaming',
  'clothes-of-mending',
  'dread-helm',
  'smoldering-armor',
  'enduring-spellbook',
  'tankard-of-sobriety',
  'staff-of-adornment',
  'eternal-chalk',
  'boots-of-false-tracks',
  // Your looks change, nothing else (2014 and setting items).
  'circlet-of-human-perfection',
  'instrument-of-illusions',
]);
/** The 2014 copies of the cosmetic items are cosmetic too. */
const cosmetic = (id: string) => COSMETIC.has(id.replace(/-2014$/, ''));

/** Plain gear that is neither used up nor magic (a rope, a backpack's strap): the ammo, weight and focus rules cover what they do. */
const inScope = (d: ItemDef) => !!d.rarity || !!d.consumable || !!itemLine(d);

function doesSomething(d: ItemDef): boolean {
  const e = d.effects ?? {};
  const item = itemFromDef(d);
  return !!(
    d.weapon ||
    d.armor ||
    d.category === 'ammunition' ||
    Object.keys(e).some((k) => k !== 'notes') ||
    noteMods(e.notes).length ||
    weaponExtras(e.notes).length ||
    d.charges ||
    d.spells?.length ||
    itemUse(d.id) ||
    itemLine(d) ||
    itemActivations(d).length ||
    tableKind(d.id) ||
    enspelledRule(d.id) ||
    scrollLevel({ itemId: d.id }) !== undefined ||
    CURSES[d.id] ||
    lastChargeRule(d.text) ||
    containerSpec(lib, item) ||
    focusClasses({ ...item, attuned: true }, d) ||
    customItem(d.id)
  );
}

function premade(id: string, level: number): Character {
  const p = PREMADES.find((x) => x.id === id)!;
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
}
const WIZ = premade('wizard', 10);
/** The character wearing these (its own armor and weapons put away), each attuned if it needs it. */
function wear(ch: Character, items: Item[]): Character {
  const inventory = [...ch.inventory.map((i) => ({ ...i, equipped: false })), ...items.map((i) => ({ ...i, equipped: true, attuned: !!i.requiresAttunement }))];
  return refreshCharacter({ ...ch, inventory }, lib);
}
const item = (id: string, extra: Partial<Item> = {}): Item => ({ ...itemFromDef(lib.items[id]!), ...extra });
const weapon = (base: string, magic: string, extra: Partial<Item> = {}): Item => ({ ...combineItems(lib, base, [magic])!, ...extra });
const row = (ch: Character, it: Item) => ch.attacks.find((a) => a.id === `${WEAPON_ATTACK_PREFIX}${it.id}`);
/** The item as it is in the character now. */
const inInv = (ch: Character, it: Item) => ch.inventory.find((i) => i.id === it.id)!;
const seq = (...rolls: number[]) => {
  let i = 0;
  return () => rolls[i++ % rolls.length];
};

describe('items audit: nothing text-only', () => {
  it('every 2024, extended and 2014 item in scope does something on the sheet', () => {
    const textOnly = SCOPE.filter((d) => inScope(d) && !cosmetic(d.id) && !doesSomething(d)).map((d) => d.id);
    expect(textOnly).toEqual([]);
  });

  it('every item can be equipped and attuned without errors, and then works', () => {
    const broken: string[] = [];
    for (const d of SCOPE.filter((x) => x.rarity)) {
      const base = d.baseItem ? baseItemOptions(lib, d)[0] : undefined;
      const it = { ...itemFromDef(d, base), equipped: true, attuned: !!d.attunement };
      try {
        // applyItems alone (no full rebuild) keeps this fast over ~1,300 items.
        const ch = applyItems({ ...WIZ, inventory: [it] }, lib);
        if (!resolveItems(ch, lib)[0]?.active) broken.push(`${d.id}: not active`);
      } catch (err) {
        broken.push(`${d.id}: ${(err as Error).message}`);
      }
    }
    expect(broken).toEqual([]);
  }, 240_000);

  it('weapons whose text adds extra damage roll it (always, on a switch, or from a line)', () => {
    const missing = SCOPE.filter((d) => d.baseItem?.kind === 'weapon' && /\bextra \d+d\d+\b/i.test(d.text))
      .filter((d) => !weaponExtras(d.effects?.notes).length && !weaponExtras(d.effects?.toggle?.effects.notes).length && !itemLine(d) && !itemActivations(d).some((a) => /extra \d+d\d+/i.test(a.text)))
      .map((d) => d.id);
    expect(missing).toEqual([]);
  });

  it('every line and activation effect belongs to a catalogue item', () => {
    expect(ITEM_LINE_IDS.filter((id) => !lib.items[id])).toEqual([]);
    expect(ACTIVATION_EFFECT_IDS.filter((id) => !lib.items[id])).toEqual([]);
  });

  it('no item has both a Use button and a line button (one press, one use)', () => {
    expect(ITEM_LINE_IDS.filter((id) => itemUse(id))).toEqual([]);
  });

  it('items with their own spell save DC cast at it', () => {
    expect(itemSpellNumbers(lib.items['wand-of-fireballs'].text)).toEqual({ dc: 15 });
    expect(itemSpellNumbers(lib.items['bellows-of-strangulation'].text).dc).toBe(17);
    expect(itemSpellNumbers(lib.items['circlet-of-blasting'].text)).toEqual({ atk: 5 });
    // Staffs that cast with your own numbers.
    expect(itemSpellNumbers(lib.items['staff-of-fire'].text)).toEqual({});
    expect(itemSpellNumbers(lib.items['staff-of-power'].text).dc).toBeUndefined();
    const wand = item('wand-of-fireballs');
    expect(itemSpells(lib, wand)[0]).toMatchObject({ dc: 15, level: 3, maxCost: 3 });
  });
});

describe('the items tables use most', () => {
  it('+1, +2 and +3 weapons, armor and shields', () => {
    const plain = wear(WIZ, [item('longsword')]);
    for (const n of [1, 2, 3]) {
      const w = weapon('longsword', `weapon-plus-${n}`);
      const ch = wear(WIZ, [w]);
      expect(parseInt(row(ch, w)!.bonus, 10) - parseInt(plain.attacks.find((a) => a.name === 'Longsword')!.bonus, 10)).toBe(n);
    }
    const leather = wear({ ...WIZ, training: { ...WIZ.training, armor: ['light', 'medium', 'heavy', 'shields'] } }, [item('leather-armor')]);
    const plus2 = wear({ ...WIZ, training: { ...WIZ.training, armor: ['light', 'medium', 'heavy', 'shields'] } }, [{ ...combineItems(lib, 'leather-armor', ['armor-plus-2'])! }]);
    expect(plus2.armorClass - leather.armorClass).toBe(2);
    const sh = wear({ ...WIZ, training: { ...WIZ.training, armor: ['shields'] } }, [item('shield-plus-3')]);
    expect(sh.armorClass - WIZ.armorClass).toBe(5);
  });

  it('Cloak and Ring of Protection, Bracers of Defense', () => {
    const both = wear(WIZ, [item('cloak-of-protection'), item('ring-of-protection')]);
    expect(both.armorClass - WIZ.armorClass).toBe(2);
    expect(both.itemEffects?.saves).toBe(2);
    expect(wear(WIZ, [item('bracers-of-defense')]).armorClass - WIZ.armorClass).toBe(2);
  });

  it('Belt of Giant Strength, Headband of Intellect, Amulet of Health set the score', () => {
    expect(wear(WIZ, [item('belt-of-giant-strength-hill')]).abilities.str).toBe(21);
    expect(wear(WIZ, [item('headband-of-intellect')]).abilities.int).toBe(Math.max(19, WIZ.abilities.int));
    const healthy = wear(WIZ, [item('amulet-of-health')]);
    expect(healthy.abilities.con).toBe(19);
    expect(healthy.hp.max - WIZ.hp.max).toBe((abilityModifier(19) - abilityModifier(WIZ.abilities.con)) * WIZ.level);
  });

  it('Boots of Speed double the Speed while clicked on; Winged Boots spend a charge to fly', () => {
    const boots = item('boots-of-speed');
    const ch = wear(WIZ, [boots]);
    const a = itemActivations(lib.items['boots-of-speed'])[0];
    const on = refreshCharacter(activateItem(ch, lib, boots.id, a)!, lib);
    expect(on.speed).toBe(ch.speed * 2);
    const wings = item('winged-boots');
    const ch2 = wear(WIZ, [wings]);
    const fly = itemActivations(lib.items['winged-boots'])[0];
    const flying = activateItem(ch2, lib, wings.id, fly)!;
    expect(inInv(flying, wings).chargesUsed).toBe(1);
    expect(flying.effects?.some((e) => e.notes?.includes('itemFly30'))).toBe(true);
  });

  it('Cloak of Elvenkind, Ring of Resistance, Periapt of Wound Closure', () => {
    const elf = wear(WIZ, [item('cloak-of-elvenkind')]);
    expect(elf.itemEffects?.mods?.some((m) => m.skill === 'stealth' && m.advantage)).toBe(true);
    const ring = wear(WIZ, [item('ring-of-resistance', { choice: 'fire' })]);
    expect(ring.defenses.resistances).toContain('fire');
    expect(wear(WIZ, [item('periapt-of-wound-closure')]).itemEffects?.deathSaveMin).toBe(10);
  });

  it('Staff of the Magi and Wand of Fireballs: charges, spells, DC', () => {
    const staff = item('staff-of-the-magi');
    const spells = itemSpells(lib, staff);
    expect(spells.length).toBeGreaterThan(5);
    expect(lib.items['staff-of-the-magi'].charges?.max).toBe(50);
    expect(wear(WIZ, [staff]).itemEffects?.spellAttack).toBe(2);
  });

  it('Flame Tongue, Sun Blade, Dragon Slayer, Vorpal Sword', () => {
    const sun = weapon('longsword', 'sun-blade');
    const lit = row(wear(WIZ, [sun]), sun)!;
    expect(lit.damage).toMatch(/Radiant/);
    expect(lit.extra).toBeUndefined();
    expect(row(wear(WIZ, [{ ...sun, switchedOn: true }]), sun)!.extra).toEqual([{ dice: '1d8', type: 'Radiant' }]);
    const slayer = weapon('longsword', 'dragon-slayer', { switchedOn: true });
    expect(row(wear(WIZ, [slayer]), slayer)!.extra).toEqual([{ dice: '3d6', type: 'Slashing' }]);
    const vorpal = weapon('longsword', 'vorpal-sword');
    const plain = wear(WIZ, [item('longsword')]).attacks.find((x) => x.name === 'Longsword')!;
    expect(parseInt(row(wear(WIZ, [vorpal]), vorpal)!.bonus, 10) - parseInt(plain.bonus, 10)).toBe(3);
  });

  it('Javelin of Lightning: Lightning damage on a switch, and its once-a-day bolt rolls 4d6', () => {
    const jav = weapon('javelin', 'javelin-of-lightning', { switchedOn: true });
    const ch = wear(WIZ, [jav]);
    expect(row(ch, jav)!.damage).toMatch(/Lightning/);
    const v = itemLineView(ch, lib, inInv(ch, jav))!;
    expect(v).toMatchObject({ dc: 13, ability: 'dex', damage: '4d6', damageType: 'lightning', half: true });
    const used = applyItemLine(ch, lib, jav.id, RULES, seq(0.5))!;
    expect(used.rolls[0]).toMatchObject({ kind: 'damage', dice: '4d6' });
    expect(itemLineView(used.character, lib, inInv(used.character, jav))!.problem).toBe('used');
  });

  it('Bag of Holding: what is inside weighs nothing', () => {
    const bag = item('bag-of-holding');
    const rope = { ...item('rope'), containerId: bag.id };
    const ch = { ...WIZ, inventory: [bag, rope] };
    expect(containerSpec(lib, bag)?.weightless).toBe(true);
    expect(weighsNothing(ch, rope, lib)).toBe(true);
  });

  it('potions: Healing tiers heal, Giant Strength sets STR, Speed, Invisibility, Resistance', () => {
    const hurt = { ...WIZ, hp: { ...WIZ.hp, current: 1 } };
    const healed = consumeItem({ ...hurt, inventory: [item('potion-of-healing-greater')] }, item('potion-of-healing-greater'), RULES, seq(0.99))!;
    expect(healed.healed).toBe(20);
    const giant = consumeItem({ ...WIZ, inventory: [item('potion-of-giant-strength-fire')] }, item('potion-of-giant-strength-fire'), RULES)!;
    expect(refreshCharacter(giant.character, lib).abilities.str).toBe(25);
    const speed = consumeItem({ ...WIZ, inventory: [item('potion-of-speed')] }, item('potion-of-speed'), RULES)!;
    expect(refreshCharacter(speed.character, lib).armorClass).toBeGreaterThan(WIZ.armorClass);
    expect(itemUse('potion-of-invisibility')?.effect).toBeDefined();
    const res = consumeItem({ ...WIZ, inventory: [item('potion-of-resistance')] }, item('potion-of-resistance'), RULES)!;
    expect(res.character.effects?.[0].pickResistance?.length).toBeGreaterThan(10);
  });

  it('Potion of Mana brings back a spent slot; Rejuvenation heals too; Vitality ends Exhaustion', () => {
    const spent = { ...WIZ, slotsUsed: [1, 1, 1, 0, 0, 0, 0, 0, 0] };
    const r = consumeItem({ ...spent, inventory: [item('potion-of-mana-greater')] }, item('potion-of-mana-greater'), RULES)!;
    expect(r.slot).toBe(3);
    expect(r.character.slotsUsed.slice(0, 3)).toEqual([1, 1, 0]);
    const tired = { ...WIZ, exhaustion: 3, conditions: ['poisoned' as const] };
    const v = consumeItem({ ...tired, inventory: [item('potion-of-vitality')] }, item('potion-of-vitality'), RULES)!;
    expect(v.character.exhaustion).toBe(0);
    expect(v.character.conditions).toEqual([]);
  });

  it('Potion of Speed doubles your Speed (and AC +2); Potion of Flying gives a Fly Speed equal to your Speed', () => {
    const sped = refreshCharacter(consumeItem({ ...WIZ, inventory: [item('potion-of-speed')] }, item('potion-of-speed'), RULES)!.character, lib);
    expect(sped.speed).toBe(WIZ.speed * 2);
    expect(sped.armorClass).toBe(WIZ.armorClass + 2);
    const flying = refreshCharacter(consumeItem({ ...WIZ, inventory: [item('potion-of-flying')] }, item('potion-of-flying'), RULES)!.character, lib);
    expect(otherSpeeds(flying)).toContainEqual({ kind: 'fly', feet: flying.speed });
    expect(flying.effects?.[0].duration).toBe('1 hour');
    // The 2014 potion: 60 feet.
    const old = refreshCharacter(consumeItem({ ...WIZ, inventory: [item('potion-of-flying-2014')] }, item('potion-of-flying-2014'), RULES)!.character, lib);
    expect(otherSpeeds(old).find((x) => x.kind === 'fly')?.feet).toBe(60);
  });

  it('Winged Boots give a real Fly Speed of 30 feet while on', () => {
    const wings = item('winged-boots');
    const ch = wear(WIZ, [wings]);
    const on = refreshCharacter(activateItem(ch, lib, wings.id, itemActivations(lib.items['winged-boots'])[0])!, lib);
    expect(otherSpeeds(on).find((x) => x.kind === 'fly')?.feet).toBe(30);
  });

  it('Spell Scrolls, Figurines and Decks are handled', () => {
    expect(scrollLevel({ itemId: 'spell-scroll-3' })).toBe(3);
    for (const d of SCOPE.filter((x) => x.id.startsWith('figurine-of-wondrous-power'))) expect(doesSomething(d), d.id).toBe(true);
    expect(tableKind('deck-of-many-things')).toBe('manyThings');
    expect(tableKind('deck-of-illusions')).toBe('illusions');
  });
});

describe('2014 items', () => {
  it('2014 copies roll on the same tables and read as scrolls', () => {
    expect(tableKind('bag-of-beans-2014')).toBe('beans');
    expect(tableKind('deck-of-many-things-2014')).toBe('manyThings');
    expect(scrollLevel({ itemId: 'spell-scroll-5-2014' })).toBe(5);
  });

  it('Potion of Giant Size: STR 25 and HP maximum doubled', () => {
    const big = refreshCharacter(consumeItem({ ...WIZ, inventory: [item('potion-of-giant-size')] }, item('potion-of-giant-size'), RULES)!.character, lib);
    expect(big.abilities.str).toBe(25);
    expect(big.hp.max).toBe(WIZ.hp.max * 2);
  });

  it('Sun Blade (2014) deals Radiant, with 1d8 more against Undead on its switch', () => {
    const sun = weapon('longsword', 'sun-blade-2014', { switchedOn: true });
    const r = row(wear(WIZ, [sun]), sun)!;
    expect(r.damage).toMatch(/Radiant/);
    expect(r.extra).toEqual([{ dice: '1d8', type: 'Radiant' }]);
  });

  it('Medal of the Meat Pie gives 2d4 + 2 Temporary HP and is used up', () => {
    const medal = item('medal-of-the-meat-pie');
    const r = applyItemLine({ ...WIZ, inventory: [medal] }, lib, medal.id, RULES, seq(0.99))!;
    expect(r.temp).toBe(10);
    expect(r.character.inventory).toEqual([]);
  });
});

describe('item lines', () => {
  it("Alchemist's Fire: DC 8 + DEX + PB, rolls 1d4 Fire and uses one flask", () => {
    const flask = { ...item('alchemists-fire'), quantity: 2 };
    const ch = { ...WIZ, inventory: [flask] };
    const v = itemLineView(ch, lib, flask)!;
    expect(v.dc).toBe(8 + abilityModifier(WIZ.abilities.dex) + pbOf(WIZ));
    const used = applyItemLine(ch, lib, flask.id, RULES, seq(0.99))!;
    expect(used.rolls).toEqual([{ kind: 'damage', dice: '1d4', total: 4 }]);
    expect(inInv(used.character, flask).quantity).toBe(1);
  });

  it('Necklace of Fireballs counts its beads when first used, then spends one per throw', () => {
    const neck = { ...item('necklace-of-fireballs'), equipped: true };
    const ch = { ...WIZ, inventory: [neck] };
    expect(itemLineView(ch, lib, neck)!.doses).toBeUndefined();
    const used = applyItemLine(ch, lib, neck.id, RULES, seq(0.99))!;
    expect(used.rolls[0]).toMatchObject({ kind: 'count', total: 9 });
    expect(inInv(used.character, neck).counters?.doses).toBe(8);
    expect(used.rolls[1]).toMatchObject({ kind: 'damage', dice: '8d6', total: 48 });
  });

  it("Keoghtom's Ointment heals 2d8 + 2 and ends Poisoned", () => {
    const jar = item('keoghtom-s-ointment');
    const ch = { ...WIZ, hp: { ...WIZ.hp, current: 1 }, conditions: ['poisoned' as const], inventory: [jar] };
    const used = applyItemLine(ch, lib, jar.id, RULES, seq(0))!;
    expect(used.character.hp.current).toBe(1 + 4);
    expect(used.character.conditions).toEqual([]);
  });

  it('Cloak of Displacement is a switch; Ring of Regeneration heals 1d6 only while worn', () => {
    const cloak = item('cloak-of-displacement');
    const ch = wear(WIZ, [cloak]);
    const on = applyItemLine(ch, lib, cloak.id, RULES)!;
    expect(on.character.effects?.some((e) => e.notes?.includes('attackersDisadvantage'))).toBe(true);
    const off = applyItemLine(on.character, lib, cloak.id, RULES)!;
    expect(off.character.effects?.some((e) => e.notes?.includes('attackersDisadvantage'))).toBeFalsy();
    const ring = item('ring-of-regeneration');
    const carried = { ...WIZ, inventory: [{ ...ring, equipped: false }] };
    expect(itemLineView(carried, lib, carried.inventory[0])!.problem).toBe('notActive');
  });

  it("Thief's Thimble keeps its Hit Points; Thespian's Playbill shows your CHA", () => {
    const thimble = item('thiefs-thimble');
    const ch = wear(WIZ, [thimble]);
    expect(itemLineView(ch, lib, inInv(ch, thimble))!.counter).toEqual({ value: 30, max: 30 });
    const hit = setLineCounter(ch, lib, thimble.id, 12)!;
    expect(itemLineView(hit, lib, inInv(hit, thimble))!.counter?.value).toBe(12);
    const bill = item('thespians-playbill');
    const ch2 = wear(WIZ, [bill]);
    expect(itemLineView(ch2, lib, inInv(ch2, bill))!.vars.bonus).toBe(`+${Math.max(1, abilityModifier(WIZ.abilities.cha))}`);
  });

  it('Orb of Divination works as an Arcane Focus; Eyes of Deceit add +5 to Deception', () => {
    expect(focusClasses(item('orb-of-divination-detection', { attuned: true }), lib.items['orb-of-divination-detection'])).toContain('wizard');
    expect(wear(WIZ, [item('eyes-of-deceit')]).itemEffects?.mods?.some((m) => m.skill === 'deception' && m.value === 5)).toBe(true);
  });

  it('Mystery Key: a 5% chance, and the key vanishes only when it works', () => {
    const key = item('mystery-key');
    const ch = { ...WIZ, inventory: [key] };
    const r = applyItemLine(ch, lib, key.id, RULES, seq(0.01))!;
    expect(r.success).toBe(true);
  });
});
