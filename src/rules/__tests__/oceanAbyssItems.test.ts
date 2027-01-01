import { describe, expect, it } from 'vitest';

import type { OceanAbyssItemsFile } from '../../../items/item';
import sourceJson from '../../../items/ocean-abyss-custom-items.json';
import schemaJson from '../../../items/item.schema.json';
import { BUILT_IN_PACKS } from '../../content';
import { OCEAN_ABYSS_ITEMS } from '../../content/oceanAbyssItems';
import { newCharacter, type Character } from '..';
import { hitExtras, isOnHitSpell, itemSpells } from '../attacks';
import { buildLibrary } from '../builder';
import { containerSpec, fitsIn, moveItem, weighsNothing } from '../containers';
import { curseBlocks } from '../curses';
import { itemFromDef, resolveItems, summarizeItems } from '../items';
import { translate } from '../../i18n/translate';
import {
  canEditCounter,
  characterCounters,
  counterEvents,
  counterOn,
  CUSTOM_ITEMS,
  customItem,
  dawn,
  fireShot,
  giveCustomItem,
  hauntingRolls,
  itemActions,
  itemHitExtras,
  madeFor,
  mergeSheet,
  removeCustomItem,
  saveDc,
  selectedShot,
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

  it('every custom item is in the catalogue, the Energy Bow as the DMG item it is', () => {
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
    c = withCounter(c, 'quiver-of-elements', 'elemental-arrows', 6);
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
    expect(needs).toEqual(['crown-of-the-drowned-choir', 'energy-bow', 'hoardgleam-plate']);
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
    expect(characterCounters(c).map((x) => x.counter.id)).toEqual(['beads', 'pearls', 'elemental-arrows']);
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

describe('Energy Bow and Quiver of Elements', () => {
  const hertta = (arrows?: number) => {
    let c = hero('Hertta', ['energy-bow', 'quiver-of-elements']);
    if (arrows !== undefined) c = withCounter(c, 'quiver-of-elements', 'elemental-arrows', arrows);
    return c;
  };
  const bow = (c: Character) => inv(c, 'energy-bow');

  it('shows the bow\'s options and the quiver\'s', () => {
    const ids = shotChoices(hertta(5), bow(hertta(5))).map((x) => x.option.id);
    expect(ids).toEqual(['normal', 'restraint', 'acid', 'fire', 'frost', 'lightning', 'poison']);
    // Without the quiver only the bow's own.
    const alone = hero('Hertta', ['energy-bow']);
    expect(shotChoices(alone, bow(alone)).map((x) => x.option.id)).toEqual(['normal', 'restraint']);
  });

  it('with 0 elemental arrows the five elements are disabled', () => {
    const c = hertta(0);
    const choices = shotChoices(c, bow(c));
    expect(choices.filter((x) => x.disabled).map((x) => x.option.id)).toEqual(['acid', 'fire', 'frost', 'lightning', 'poison']);
    // A picked element with no arrows left falls back to a free shot.
    expect(selectedShot(c, { ...bow(c), shot: 'fire' })?.option.id).toBe('normal');
    expect(fireShot(c, bow(c).id, 'fire')).toBeUndefined();
  });

  it('Hertta fires a Fire arrow and misses: one arrow less, no damage, no burning', () => {
    const c = hertta(5);
    const shot = fireShot(c, bow(c).id, 'fire')!;
    expect(counterOn(shot.character, 'quiver-of-elements', 'elemental-arrows')).toBe(4);
    expect(shot.left).toBe(4);
    const miss = shotResult(shot.choice.option, false);
    expect(miss.extraDamage).toBeUndefined();
    expect(miss.effect).toBeUndefined();
    expect(miss.ongoing).toBeUndefined();
    // On a hit: +1d6 Fire and the burning.
    const hit = shotResult(shot.choice.option, true);
    expect(hit.extraDamage).toEqual({ dice: '1d6', type: 'Fire' });
    expect(hit.ongoing).toMatchObject({ dice: '1d4', type: 'Fire' });
  });

  it('Arrow of Restraint: no arrow used, no damage, DC 15 Strength save', () => {
    const c = hertta(5);
    const shot = fireShot(c, bow(c).id, 'restraint')!;
    expect(shot.character).toBe(c);
    expect(counterOn(shot.character, 'quiver-of-elements', 'elemental-arrows')).toBe(5);
    const hit = shotResult(shot.choice.option, true);
    expect(hit.noWeaponDamage).toBe(true);
    expect(hit.extraDamage).toBeUndefined();
    expect(hit.save).toEqual({ ability: 'STR', dc: 15 });
    const row = withShot({ id: 'w', name: 'Energy Bow', bonus: '+8', damage: '1d8+5 Force', range: '', notes: '' }, shot.choice.option);
    expect(row.damage).toBe('');
  });

  it('a normal shot is the bow\'s own damage; an element adds its die', () => {
    const base = { id: 'w', name: 'Energy Bow', bonus: '+8', damage: '1d8+5 Force', range: '', notes: '' };
    const choices = shotChoices(hertta(3), bow(hertta(3)));
    expect(withShot(base, choices.find((x) => x.option.id === 'normal')!.option)).toEqual(base);
    expect(withShot(base, choices.find((x) => x.option.id === 'acid')!.option).extra).toEqual([{ dice: '1d6', type: 'Acid' }]);
  });

  it('dawn with 8 arrows: the quiver never shows more than 10', () => {
    const out = dawn(hertta(8), fixed(0.999));
    expect(counterOn(out.character, 'quiver-of-elements', 'elemental-arrows')).toBe(10);
    expect(out.lines.find((l) => l.kind === 'restore')).toMatchObject({ gained: 2, value: 10, max: 10 });
    const low = dawn(hertta(0), fixed(0));
    expect(counterOn(low.character, 'quiver-of-elements', 'elemental-arrows')).toBe(4);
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
        translate(lang, 'shots.withLeft', { name: 'Fire arrow', left: 5 }),
        translate(lang, 'shots.firedPaid', { name: 'Fire arrow', counter: 'Elemental arrows', left: 4 }),
        translate(lang, 'shots.save', { dc: 15, ability: 'STR' }),
        translate(lang, 'oaItems.dc', { name: 'Haunted sleep', dc: 20, ability: 'WIS' }),
        translate(lang, 'oaItems.dawnRestore', { item: 'Quiver', counter: 'Elemental arrows', gained: 2, value: 10 }),
      ];
      for (const l of lines) expect(l, l).not.toMatch(/[{}]/);
      expect(lines[0]).toBe('Fire arrow (5)');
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
    const c = hero('Hertta', ['energy-bow']);
    const frag = sheetFragment({ ...inv(c, 'energy-bow'), attuned: true })!;
    const start = { attacks: [{ name: 'Dagger' }], magicItems: [{ name: 'Cloak' }] };
    const once = mergeSheet(start, frag);
    expect(once.attacks.map((a) => a.name)).toEqual(['Dagger', 'Energy Bow (longbow)']);
    expect(once.magicItems).toEqual([{ name: 'Cloak' }, { name: 'Energy Bow', attuned: true }]);
    const twice = mergeSheet(once, frag);
    expect(twice).toEqual(once);
    expect(unmergeSheet(twice, frag)).toEqual(start);
  });

  it('shows the attunement the character really has and the arrows left', () => {
    let c = hero('Hertta', ['quiver-of-elements', 'energy-bow']);
    c = withCounter(c, 'quiver-of-elements', 'elemental-arrows', 7);
    expect(sheetFragment(inv(c, 'energy-bow'))?.magicItems).toEqual([{ name: 'Energy Bow', attuned: undefined }]);
    expect(sheetFragment(inv(c, 'quiver-of-elements'))?.consumables).toEqual([{ name: 'Elemental arrows (max 10): 7' }]);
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
