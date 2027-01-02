import { describe, expect, it } from 'vitest';

import type { OceanAbyssItemsFile } from '../../../items/item';
import sourceJson from '../../../items/ocean-abyss-custom-items.json';
import schemaJson from '../../../items/item.schema.json';
import { BUILT_IN_PACKS } from '../../content';
import { OCEAN_ABYSS_ITEMS } from '../../content/oceanAbyssItems';
import { newCharacter, type Character } from '..';
import { castFromItem, hitExtras, isOnHitSpell, itemSpells } from '../attacks';
import { buildLibrary } from '../builder';
import { toItemDef } from '../customItemDefs';
import { containerSpec, fitsIn, moveItem, weighsNothing } from '../containers';
import { curseBlocks } from '../curses';
import { chooseAmmo, spendAmmo } from '../ammo';
import { normalizeCharacter } from '../factory';
import { itemFromDef, resolveItems, summarizeItems, WEAPON_ATTACK_PREFIX } from '../items';
import { translate } from '../../i18n/translate';
import {
  canEditCounter,
  characterCounters,
  counterEvents,
  counterOn,
  CUSTOM_ITEMS,
  customItem,
  chooseShot,
  dawn,
  giveCustomItem,
  hauntingRolls,
  itemActions,
  itemHitExtras,
  madeFor,
  mergeSheet,
  removeCustomItem,
  saveDc,
  setCounter,
  sheetFragment,
  shotChoices,
  shotResult,
  spendItemAction,
  stepCounter,
  unmergeSheet,
  withShot,
} from '../customItems';
import { playerCopy, validateItemsFile, type SchemaNode } from '../itemImport';

const SOURCE = sourceJson as unknown as OceanAbyssItemsFile;
const SCHEMA = schemaJson as unknown as SchemaNode;

const lib = buildLibrary(BUILT_IN_PACKS);

function hero(name: string, ids: string[], more: Partial<Character> = {}): Character {
  let c: Character = { ...newCharacter({ name }), ...more };
  for (const id of ids) c = giveCustomItem(c, lib, id);
  return c;
}
const inv = (c: Character, id: string) => c.inventory.find((i) => i.itemId === id)!;
const withCounter = (c: Character, id: string, counter: string, n: number) => setCounter(c, inv(c, id).id, counter, n, true)!;
/** An Rng that always gives the same roll fraction (0 = every die shows 1, 0.999 = every die its maximum). */
const fixed = (x: number) => () => x;

describe('importing the custom items file', () => {
  it('the file follows item.schema.json and its links hold', () => {
    expect(validateItemsFile(SOURCE, SCHEMA)).toEqual([]);
  });

  it('catches a broken file', () => {
    const bad = JSON.parse(JSON.stringify(SOURCE));
    delete bad.items[0].name;
    bad.items[1].surprise = true;
    bad.items[2].rarity = 'Mythic';
    bad.items[5].shotOptions[0].cost.counter = 'no-such-counter';
    const errors = validateItemsFile(bad, SCHEMA);
    expect(errors.some((e) => e.includes('items[0]: missing name'))).toBe(true);
    expect(errors.some((e) => e.includes('items[1]: unknown property surprise'))).toBe(true);
    expect(errors.some((e) => e.includes('items[2].rarity'))).toBe(true);
    const linkOnly = JSON.parse(JSON.stringify(SOURCE));
    linkOnly.items[5].shotOptions[0].cost.counter = 'no-such-counter';
    expect(validateItemsFile(linkOnly, SCHEMA)).toEqual([expect.stringContaining('missing counter no-such-counter')]);
  });

  it('the app ships the player copy of the current file (run scripts/import-items.mjs after editing it)', () => {
    expect(OCEAN_ABYSS_ITEMS).toEqual(playerCopy(SOURCE));
  });

  it("a player's copy of any item has no gmOnly", () => {
    for (const it of OCEAN_ABYSS_ITEMS.items) expect(it).not.toHaveProperty('gmOnly');
    // The secrets are stripped whatever the file holds (the full Drive file has them).
    const withSecret = { ...SOURCE, items: SOURCE.items.map((it, i) => (i === 0 ? { ...it, gmOnly: { hidden: 'TOP SECRET WORDS' } } : it)) };
    expect(JSON.stringify(playerCopy(withSecret))).not.toContain('TOP SECRET WORDS');
    expect(JSON.stringify(playerCopy(withSecret))).not.toContain('gmOnly');
  });

  it('the items file in the public repository holds no GM secrets (scripts/import-items.mjs moves them out)', () => {
    expect(SOURCE.items.filter((it) => it.gmOnly).map((it) => it.id)).toEqual([]);
  });

  it('every homebrew item is in the catalogue; the Energy Bow stays the DMG item it is', () => {
    for (const it of CUSTOM_ITEMS) expect(lib.items[it.id], it.id).toBeDefined();
    expect(lib.items['energy-bow'].source).not.toBe('oceanAbyss');
    expect(lib.items['crown-of-the-drowned-choir'].source).toBe('oceanAbyss');
    expect(lib.items['hoardgleam-plate'].baseItem).toEqual({ kind: 'armor', options: ['plate-armor'] });
    expect(lib.items['plate-armor']).toBeDefined();
    expect(lib.items['hoardgleam-plate'].effects?.bonus).toBe(1);
  });

  it('the Crown casts Hunter\'s Mark and Command at will, the Mirror Image once per Long Rest', () => {
    expect(lib.items['crown-of-the-drowned-choir'].spells).toEqual([{ id: 'command', atWill: true }, { id: 'hunters-mark', atWill: true }]);
    expect(lib.items['mirror-of-the-ninth-tail'].spells).toEqual([{ id: 'disguise-self', atWill: true }, { id: 'mirror-image' }]);
    for (const s of lib.items['crown-of-the-drowned-choir'].spells!) expect(lib.spells[s.id], s.id).toBeDefined();
    const c = hero('Atilla', ['crown-of-the-drowned-choir']);
    const crown = { ...inv(c, 'crown-of-the-drowned-choir'), spellsUsed: { 'hunters-mark': 1 } };
    expect(itemSpells(lib, crown).find((s) => s.spellId === 'hunters-mark')?.left).toBe(1);
  });
});

describe('giving and removing', () => {
  it('giving the same item twice holds one; removing takes it and its counters away', () => {
    let c = hero('Hertta', ['quiver-of-elements', 'quiver-of-elements']);
    expect(c.inventory.filter((i) => i.itemId === 'quiver-of-elements')).toHaveLength(1);
    expect(giveCustomItem(c, lib, 'quiver-of-elements')).toBe(c);
    c = removeCustomItem(c, 'quiver-of-elements');
    expect(c.inventory.some((i) => i.itemId === 'quiver-of-elements')).toBe(false);
  });

  it('knows whom each item was made for', () => {
    const it = (id: string) => customItem(id)!;
    expect(madeFor(it('the-drowned-rosary'), { name: 'Luna', species: 'Human', className: 'Cleric' })).toBe(true);
    expect(madeFor(it('the-velvet-contract'), { name: 'Mara', species: 'Tiefling', className: 'Warlock' })).toBe(true);
    expect(madeFor(it('mirror-of-the-ninth-tail'), { name: 'Yuki', species: 'Kitsune', className: 'Druid' })).toBe(true);
    expect(madeFor(it('mirror-of-the-ninth-tail'), { name: 'Rick', species: 'Human', className: 'Fighter' })).toBe(false);
  });

  it('Luna, the Warlock and the Druid lose no attunement slot for these items', () => {
    const luna = hero('Luna', ['the-drowned-rosary']);
    const warlock = hero('Mara', ['the-velvet-contract']);
    const druid = hero('Yuki', ['mirror-of-the-ninth-tail']);
    for (const c of [luna, warlock, druid]) {
      expect(c.inventory).toHaveLength(1);
      expect(c.inventory[0].requiresAttunement).toBe(false);
      expect(c.inventory[0].attuned).toBe(false);
    }
    // Only the items that say so need attunement.
    const needs = CUSTOM_ITEMS.filter((it) => lib.items[it.id].attunement).map((it) => it.id).sort();
    expect(needs).toEqual(['crown-of-the-drowned-choir', 'hoardgleam-plate']);
    expect(hero('Hertta', ['quiver-of-elements']).inventory[0].requiresAttunement).toBe(false);
  });

  it('only a naga can attune to the Crown', () => {
    expect(lib.items['crown-of-the-drowned-choir'].attunement).toEqual({ species: ['naga'], text: 'a naga' });
    const wear = (c: Character) => ({ ...c, inventory: c.inventory.map((i) => ({ ...i, attuned: true, equipped: true })) });
    const naga = wear(hero('Atilla', ['crown-of-the-drowned-choir'], { species: 'Naga' }));
    const human = wear(hero('Rick', ['crown-of-the-drowned-choir'], { species: 'Human' }));
    const ruleWarnings = (c: Character) => summarizeItems(c, lib).warnings.filter((w) => w.type === 'attuneRule');
    expect(ruleWarnings(naga)).toEqual([]);
    expect(ruleWarnings(human)).toHaveLength(1);
  });

  it('Hoardgleam Plate is +1 Plate Armor: AC 18 + 1', () => {
    const c = hero('Rick', ['hoardgleam-plate']);
    const r = resolveItems({ ...c, inventory: c.inventory.map((i) => ({ ...i, attuned: true, equipped: true })) }, lib)[0];
    expect(r.armor).toMatchObject({ category: 'heavy', ac: 18 });
    expect(r.active).toBe(true);
    expect(r.effects?.bonus).toBe(1);
  });
});

describe('counters', () => {
  it('start where the item says, or wait for a number', () => {
    const c = hero('Luna', ['the-drowned-rosary', 'crown-of-the-drowned-choir', 'quiver-of-elements']);
    expect(counterOn(c, 'the-drowned-rosary', 'beads')).toBe(4);
    expect(counterOn(c, 'crown-of-the-drowned-choir', 'pearls')).toBeUndefined();
    expect(counterOn(c, 'quiver-of-elements', 'elemental-arrows')).toBeUndefined();
    // The quiver's elemental arrows are real ammunition, not a counter.
    expect(characterCounters(c).map((x) => x.counter.id)).toEqual(['beads', 'pearls']);
  });

  it('stay inside min and max', () => {
    let c = hero('Luna', ['the-drowned-rosary']);
    const id = inv(c, 'the-drowned-rosary').id;
    c = stepCounter(c, id, 'beads', 1)!;
    expect(counterOn(c, 'the-drowned-rosary', 'beads')).toBe(4);
    c = setCounter(c, id, 'beads', -3)!;
    expect(counterOn(c, 'the-drowned-rosary', 'beads')).toBe(0);
  });

  it('only the GM changes the pearls', () => {
    const c = hero('Atilla', ['crown-of-the-drowned-choir']);
    const id = inv(c, 'crown-of-the-drowned-choir').id;
    const pearls = customItem('crown-of-the-drowned-choir')!.counters![0];
    expect(canEditCounter(pearls, false)).toBe(false);
    expect(setCounter(c, id, 'pearls', 3, false)).toBeUndefined();
    expect(stepCounter(c, id, 'pearls', 1, false)).toBeUndefined();
    expect(counterOn(setCounter(c, id, 'pearls', 3, true)!, 'crown-of-the-drowned-choir', 'pearls')).toBe(3);
  });

  it('every third dead debtor brings a task', () => {
    const k = customItem('the-velvet-contract')!.counters![0];
    expect(counterEvents(k, 2, 3)).toBe(1);
    expect(counterEvents(k, 3, 5)).toBe(0);
    expect(counterEvents(k, 0, 6)).toBe(2);
  });
});

describe('Crown of the Drowned Choir', () => {
  const haunted = customItem('crown-of-the-drowned-choir')!.curse!.find((p) => p.name === 'Haunted sleep')!;

  it('pearls at 12: the DC shows 20 and the table is rolled twice', () => {
    expect(saveDc(haunted.save!, { pearls: 12 })).toBe(20);
    expect(saveDc(haunted.save!, { pearls: 4 })).toBe(14);
    expect(hauntingRolls(12)).toBe(2);
    expect(hauntingRolls(9)).toBe(1);
    let c = hero('Atilla', ['crown-of-the-drowned-choir']);
    c = withCounter(c, 'crown-of-the-drowned-choir', 'pearls', 12);
    c = { ...c, inventory: c.inventory.map((i) => ({ ...i, attuned: true, equipped: true })) };
    const out = dawn(c, fixed(0));
    const save = out.lines.find((l) => l.kind === 'save');
    expect(save).toMatchObject({ kind: 'save', dc: 20, success: false });
    expect(save?.kind === 'save' && save.table).toHaveLength(2);
  });

  it('a made save rolls no table; with fewer than ten pearls a failure rolls it once', () => {
    let c = hero('Atilla', ['crown-of-the-drowned-choir']);
    c = withCounter(c, 'crown-of-the-drowned-choir', 'pearls', 3);
    c = { ...c, inventory: c.inventory.map((i) => ({ ...i, attuned: true, equipped: true })) };
    const fail = dawn(c, fixed(0)).lines.find((l) => l.kind === 'save');
    expect(fail?.kind === 'save' && fail.table).toHaveLength(1);
    const made = dawn(c, fixed(0.999)).lines.find((l) => l.kind === 'save');
    expect(made).toMatchObject({ success: true, table: [] });
  });

  it("can't come off while a pearl remains, and can at 0", () => {
    let c = hero('Atilla', ['crown-of-the-drowned-choir']);
    c = withCounter(c, 'crown-of-the-drowned-choir', 'pearls', 2);
    const worn = { ...inv(c, 'crown-of-the-drowned-choir'), attuned: true, equipped: true };
    expect(curseBlocks(worn, 'remove')?.binds).toEqual(['remove']);
    expect(curseBlocks(worn, 'unattune')?.curse.other).toBe('dm');
    expect(curseBlocks({ ...worn, counters: { pearls: 0 } }, 'remove')).toBeUndefined();
  });
});

describe('elemental arrows with any bow', () => {
  /** Hertta with the quiver and a bow (any catalogue bow: a Longbow, or the DMG Energy Bow). */
  const hertta = (bowId = 'longbow') => {
    const c = hero('Hertta', ['quiver-of-elements']);
    const def = lib.items[bowId];
    const base = def.baseItem?.options?.[0];
    const bow = { ...itemFromDef(def, base ? lib.items[base] : undefined), id: 'bow', equipped: true, attuned: true };
    return { ...c, inventory: [...c.inventory, bow] };
  };
  const BOW = `${WEAPON_ATTACK_PREFIX}bow`;
  const arrowsIn = (c: Character) => c.inventory.filter((i) => i.itemId === 'elemental-arrows');
  const base = { id: BOW, name: 'Bow', bonus: '+8', damage: '1d8+5 Force', range: '', notes: '' };

  it('the Energy Bow is the catalogue\'s DMG item, not an Ocean Abyss one, with its own two shots', () => {
    expect(CUSTOM_ITEMS.map((it) => it.id)).not.toContain('energy-bow');
    expect(customItem('energy-bow')).toBeUndefined();
    expect(lib.items['energy-bow'].effects?.shots?.map((s) => s.id)).toEqual(['golden', 'restraint']);
    expect(lib.items['elemental-arrows']).toMatchObject({ category: 'ammunition', source: 'oceanAbyss', effects: { usedUp: true } });
  });

  it('dawn puts 2d4 + 2 arrows inside the quiver, never more than 10 in it', () => {
    const c = hertta();
    const quiver = inv(c, 'quiver-of-elements');
    const day1 = dawn(c, fixed(0)).character;
    expect(arrowsIn(day1)).toEqual([expect.objectContaining({ quantity: 4, containerId: quiver.id, madeBy: quiver.id, name: 'Elemental arrows' })]);
    const day2 = dawn(day1, fixed(0.999));
    expect(arrowsIn(day2.character)[0].quantity).toBe(10);
    expect(day2.lines.find((l) => l.kind === 'restore')).toMatchObject({ gained: 6, value: 10, max: 10, ammo: true });
    // Arrows taken out of the quiver don't count against its 10.
    const out = { ...day2.character, inventory: day2.character.inventory.map((i) => (i.itemId === 'elemental-arrows' ? { ...i, containerId: undefined } : i)) };
    expect(arrowsIn(dawn(out, fixed(0)).character).map((i) => i.quantity)).toEqual([10, 4]);
    // They are ammunition now, not a counter on the quiver.
    expect(characterCounters(day1)).toEqual([]);
  });

  it('a plain Longbow fires them: pick the element, the arrow is used up hit or miss, nothing to recover', () => {
    let c = dawn(hertta(), fixed(0)).character;
    const stack = arrowsIn(c)[0];
    c = chooseAmmo(c, 'bow', stack.id);
    const s = shotChoices(c, lib, BOW);
    expect(s.shots.map((x) => x.id)).toEqual(['acid', 'fire', 'frost', 'lightning', 'poison']);
    expect(s.shots.find((x) => x.id === 'frost')?.name).toBe('Frost arrow');
    c = chooseShot(c, 'bow', 'fire');
    const fire = shotChoices(c, lib, BOW).selected!;
    expect(fire.id).toBe('fire');
    const fired = spendAmmo(c, lib, BOW)!;
    expect(fired.item).toMatchObject({ quantity: 3, ammoSpent: undefined });
    // A miss: no damage and no burning. A hit: +1d6 Fire and the burning.
    expect(shotResult(fire, false)).toEqual({ noWeaponDamage: false });
    expect(shotResult(fire, true)).toMatchObject({ extraDamage: { dice: '1d6', type: 'Fire' }, ongoing: { dice: '1d4', type: 'Fire' } });
    expect(withShot(base, fire).extra).toEqual([{ dice: '1d6', type: 'Fire' }]);
  });

  it('every element fires: one arrow each, its own damage type; the Frost arrow deals Cold and slows', () => {
    let c = dawn(hertta(), fixed(0.999)).character; // 10 arrows
    c = chooseAmmo(c, 'bow', arrowsIn(c)[0].id);
    const types: Record<string, string> = { acid: 'Acid', fire: 'Fire', frost: 'Cold', lightning: 'Lightning', poison: 'Poison' };
    let left = arrowsIn(c)[0].quantity;
    for (const [id, type] of Object.entries(types)) {
      c = chooseShot(c, 'bow', id);
      const shot = shotChoices(c, lib, BOW).selected!;
      expect(shot.id).toBe(id);
      expect(withShot(base, shot)).toMatchObject({ damage: '1d8+5 Force', extra: [{ dice: '1d6', type }] });
      expect(shotResult(shot, true)).toMatchObject({ extraDamage: { dice: '1d6', type } });
      c = spendAmmo(c, lib, BOW)!.character;
      expect(arrowsIn(c)[0].quantity).toBe(--left);
    }
    const frost = shotChoices(c, lib, BOW).shots.find((x) => x.id === 'frost')!;
    expect(frost.name).toBe('Frost arrow');
    expect(frost.effect?.text).toMatch(/Speed drops by 20 feet/);
    expect(customItem('quiver-of-elements')!.appearance).toContain('white for Frost');
  });

  it('with ordinary arrows too, an elemental arrow is only fired when picked', () => {
    let c = dawn(hertta(), fixed(0)).character;
    c = { ...c, inventory: [...c.inventory, { ...itemFromDef(lib.items.arrows), id: 'plain' }] };
    expect(spendAmmo(c, lib, BOW)?.item?.id).toBe('plain');
    expect(shotChoices(c, lib, BOW).shots).toEqual([]);
  });

  it('out of the quiver, or with no quiver at all, they keep their elements', () => {
    let c = dawn(hertta(), fixed(0)).character;
    c = { ...c, inventory: c.inventory.map((i) => (i.itemId === 'elemental-arrows' ? { ...i, containerId: undefined } : i)) };
    c = chooseAmmo(c, 'bow', arrowsIn(c)[0].id);
    expect(shotChoices(c, lib, BOW).shots).toHaveLength(5);
    const given = { ...c, inventory: c.inventory.filter((i) => i.itemId !== 'quiver-of-elements') };
    expect(shotChoices(given, lib, BOW).selected?.id).toBe('acid');
  });

  it('the Energy Bow: its own arrow (golden or restraint), or an elemental arrow on top of its Force damage', () => {
    let c = dawn(hertta('energy-bow'), fixed(0)).character;
    const own = shotChoices(c, lib, BOW);
    expect(own.shots.map((x) => x.id)).toEqual(['golden', 'restraint']);
    expect(withShot(base, own.selected)).toEqual(base);
    expect(spendAmmo(c, lib, BOW)).toMatchObject({ conjured: true, character: c });
    const restraint = own.shots[1];
    expect(withShot(base, restraint).damage).toBe('');
    expect(shotResult(restraint, true)).toMatchObject({ noWeaponDamage: true, save: { ability: 'STR', dc: 15 }, condition: 'Restrained' });
    c = chooseAmmo(c, 'bow', arrowsIn(c)[0].id);
    const elements = shotChoices(c, lib, BOW);
    expect(elements.selected?.id).toBe('acid');
    expect(withShot(base, elements.selected)).toMatchObject({ damage: '1d8+5 Force', extra: [{ dice: '1d6', type: 'Acid' }] });
  });

  it('arrows saved as a number on the quiver become arrows inside it when the character loads', () => {
    const c = hertta();
    const quiver = inv(c, 'quiver-of-elements');
    const old = { ...c, inventory: c.inventory.map((i) => (i.id === quiver.id ? { ...i, counters: { 'elemental-arrows': 7 } } : i)) };
    const loaded = normalizeCharacter(old);
    expect(arrowsIn(loaded)).toEqual([expect.objectContaining({ quantity: 7, containerId: quiver.id })]);
    expect(inv(loaded, 'quiver-of-elements').counters).toBeUndefined();
    expect(normalizeCharacter(loaded).inventory).toEqual(loaded.inventory);
  });
});

describe('Quiver of Elements as a quiver', () => {
  it('stores arrows like the Quiver of Ehlonna it is based on, and they weigh nothing inside', () => {
    let c = hero('Hertta', ['quiver-of-elements']);
    const quiver = inv(c, 'quiver-of-elements');
    expect(containerSpec(lib, quiver)).toMatchObject({ count: 84, weightless: true });
    const arrows = itemFromDef(lib.items.arrows);
    const rope = itemFromDef(lib.items[Object.keys(lib.items).find((k) => k.startsWith('rope'))!]);
    c = { ...c, inventory: [...c.inventory, arrows, rope] };
    expect(fitsIn(c, lib, quiver, arrows)).toBe(true);
    expect(fitsIn(c, lib, quiver, rope)).toBe(false);
    c = moveItem(c, arrows.id, quiver.id);
    expect(weighsNothing(c, c.inventory.find((i) => i.id === arrows.id)!, lib)).toBe(true);
  });
});

describe('texts', () => {
  it('shot chips, counters and dawn lines come out filled in, in both languages', () => {
    for (const lang of ['en', 'tr'] as const) {
      const lines = [
        translate(lang, 'shots.fired', { name: 'Fire arrow' }),
        translate(lang, 'attacks.ammoLeft', { name: 'Elemental arrows', left: 4 }),
        translate(lang, 'shots.save', { dc: 15, ability: 'STR' }),
        translate(lang, 'oaItems.dc', { name: 'Haunted sleep', dc: 20, ability: 'WIS' }),
        translate(lang, 'oaItems.dawnRestore', { item: 'Quiver', counter: 'Elemental arrows', gained: 2, value: 10 }),
      ];
      for (const l of lines) expect(l, l).not.toMatch(/[{}]/);
      expect(lines[0]).toContain('Fire arrow');
    }
  });
});

describe('dawn', () => {
  it('the Rosary gets 1d4 beads back, never past 4', () => {
    let c = hero('Luna', ['the-drowned-rosary']);
    c = withCounter(c, 'the-drowned-rosary', 'beads', 1);
    expect(counterOn(dawn(c, fixed(0)).character, 'the-drowned-rosary', 'beads')).toBe(2);
    expect(counterOn(dawn(c, fixed(0.999)).character, 'the-drowned-rosary', 'beads')).toBe(4);
  });

  it('Hoardgleam warns of empty pockets only below 1,000 GP, and only while attuned', () => {
    let c = hero('Rick', ['hoardgleam-plate']);
    c = { ...c, inventory: c.inventory.map((i) => ({ ...i, attuned: true, equipped: true })) };
    const poor = dawn({ ...c, currency: { ...c.currency, gp: 200 } }).lines;
    expect(poor.some((l) => l.kind === 'reminder' && l.property === 'Empty pockets')).toBe(true);
    const rich = dawn({ ...c, currency: { ...c.currency, gp: 1500 } }).lines;
    expect(rich.some((l) => l.kind === 'reminder')).toBe(false);
    const unattuned = hero('Rick', ['hoardgleam-plate'], { currency: { ...c.currency, gp: 0 } });
    expect(dawn(unattuned).lines).toEqual([]);
  });
});

describe('sheet fragments', () => {
  it('append to the printed character, never twice, and come off again', () => {
    const c = hero('Atilla', ['crown-of-the-drowned-choir']);
    const frag = sheetFragment({ ...inv(c, 'crown-of-the-drowned-choir'), attuned: true })!;
    const start = { features: [{ name: 'Dash' }], magicItems: [{ name: 'Cloak' }] };
    const once = mergeSheet(start, frag);
    expect(once.features[0]).toEqual({ name: 'Dash' });
    expect(once.features.length).toBeGreaterThan(1);
    expect(once.magicItems).toEqual([{ name: 'Cloak' }, { name: 'Crown of the Drowned Choir', attuned: true }]);
    const twice = mergeSheet(once, frag);
    expect(twice).toEqual(once);
    expect(unmergeSheet(twice, frag)).toMatchObject(start);
    expect(unmergeSheet(twice, frag).magicItems).toEqual(start.magicItems);
  });

  it('shows the attunement the character really has; the quiver\'s arrows are printed as ammunition', () => {
    const c = hero('Atilla', ['crown-of-the-drowned-choir', 'quiver-of-elements']);
    expect(sheetFragment(inv(c, 'crown-of-the-drowned-choir'))?.magicItems).toEqual([{ name: 'Crown of the Drowned Choir', attuned: undefined }]);
    expect(sheetFragment(inv(c, 'quiver-of-elements'))?.consumables).toBeUndefined();
  });
});

describe('item damage on a hit', () => {
  const wear = (c: Character) => ({ ...c, inventory: c.inventory.map((i) => ({ ...i, attuned: i.requiresAttunement, equipped: true })) });
  const attack = { id: 'manual', name: 'Bite', bonus: '+7', damage: '1d10+4 Piercing', range: '', notes: '' };

  it('the Crown adds The Choir Roars while attuned, not on top of Hunter\'s Mark', () => {
    expect(itemHitExtras(hero('Atilla', ['crown-of-the-drowned-choir']))).toEqual([]);
    const c = wear(hero('Atilla', ['crown-of-the-drowned-choir']));
    expect(itemHitExtras(c)).toEqual([
      expect.objectContaining({ name: 'The Choir Roars', dice: '1d6', type: 'Force', condition: '2+ hostile creatures within reach', notWith: ["Hunter's Mark"] }),
    ]);
    expect(hitExtras(c, attack).map((x) => x.name)).toContain('The Choir Roars');
  });

  it('the Contract adds Infernal Interest to creatures that owe her', () => {
    expect(itemHitExtras(hero('Mara', ['the-velvet-contract']))).toEqual([expect.objectContaining({ name: 'Infernal Interest', dice: '1d8', type: 'Fire', condition: 'target owes her' })]);
  });

  it('Hoardgleam adds 1 Psychic per full 1,000 GP in coins, at most 5, and nothing below 1,000', () => {
    const rick = (gp: number) => wear(hero('Rick', ['hoardgleam-plate'], { currency: { cp: 0, sp: 0, ep: 0, gp, pp: 0 } }));
    expect(itemHitExtras(rick(2300))).toEqual([expect.objectContaining({ name: 'Hoard Strength', dice: '2', type: 'Psychic' })]);
    expect(itemHitExtras(rick(9000))[0].dice).toBe('5');
    expect(itemHitExtras(rick(900))).toEqual([]);
  });

  it('the quiver\'s elements stay in the shot picker, not here', () => {
    expect(itemHitExtras(hero('Hertta', ['quiver-of-elements']))).toEqual([]);
  });
});

describe('the Rosary\'s Baptism', () => {
  it('spends a bead and heals 1d8 + WIS; with no beads it can\'t be used', () => {
    let c = hero('Luna', ['the-drowned-rosary']);
    c = { ...c, abilities: { ...c.abilities, wis: 16 } };
    const a = itemActions(c);
    expect(a).toEqual([expect.objectContaining({ property: 'Baptism', healing: '1d8 + WIS modifier', cost: expect.objectContaining({ left: 4, amount: 1 }) })]);
    const r = spendItemAction(c, a[0].itemId, 'Baptism', fixed(0.999))!;
    expect(r).toMatchObject({ roll: 8, bonus: 3, total: 11, left: 3 });
    expect(counterOn(r.character, 'the-drowned-rosary', 'beads')).toBe(3);
    const empty = withCounter(c, 'the-drowned-rosary', 'beads', 0);
    expect(spendItemAction(empty, a[0].itemId, 'Baptism')).toBeUndefined();
  });
});

describe("Hunter's Mark", () => {
  it('is an on-hit spell: casting it rolls no damage', () => {
    expect(isOnHitSpell('hunters-mark')).toBe(true);
    expect(isOnHitSpell('hex-2014')).toBe(true);
    expect(isOnHitSpell('fireball')).toBe(false);
  });
});

describe('Ring of Shield (homebrew)', () => {
  it('casts Shield twice with no slot, no attunement, and the charges come back at dawn', () => {
    const def = toItemDef(customItem('ring-of-shield')!);
    expect(def).toMatchObject({ category: 'ring', rarity: 'uncommon', charges: { max: 2, recharge: 'dawn' }, spells: [{ id: 'shield', cost: 1 }] });
    expect(def.attunement).toBeUndefined();
    let c = hero('Luna', ['ring-of-shield']);
    c = { ...c, inventory: c.inventory.map((i) => ({ ...i, equipped: true })) };
    const ring = inv(c, 'ring-of-shield');
    expect(ring.requiresAttunement).toBe(false);
    expect(itemSpells(lib, ring)[0]).toMatchObject({ spellId: 'shield', left: 2, cost: 1 });
    c = castFromItem(c, lib, ring.id, 'shield')!.character;
    expect(itemSpells(lib, inv(c, 'ring-of-shield'))[0].left).toBe(1);
    c = castFromItem(c, lib, ring.id, 'shield')!.character;
    expect(itemSpells(lib, inv(c, 'ring-of-shield'))[0].left).toBe(0);
    expect(castFromItem(c, lib, ring.id, 'shield')).toBeUndefined();
    // Shield's +5 AC effect turns on when cast from the ring.
    expect(c.effects?.some((e) => /shield/i.test(e.name))).toBe(true);
  });

  it('other custom spells stay once a day or at will', () => {
    const mirror = toItemDef(customItem('mirror-of-the-ninth-tail')!);
    expect(mirror.charges).toBeUndefined();
    expect(mirror.spells).toEqual([{ id: 'disguise-self', atWill: true }, { id: 'mirror-image' }]);
  });
});
