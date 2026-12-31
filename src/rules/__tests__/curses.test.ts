import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS } from '../../content';
import { newCharacter, type Item } from '..';
import { buildLibrary } from '../builder';
import { breakCurse, curseActive, curseBlocks, CURSES, setCurseActive } from '../curses';
import { toggleAttunement } from '../inventory';
import { itemFromDef } from '../items';

const lib = buildLibrary(BUILT_IN_PACKS);
const make = (id: string, more: Partial<Item> = {}): Item => ({ ...itemFromDef(lib.items[id]), ...more });
const withItem = (item: Item) => ({ ...newCharacter({ name: 'Cursed' }), inventory: [item] });

/** Items whose text speaks of a curse or a hold, but whose curse binds nobody to the item. */
const NOT_BINDING: Record<string, string> = {
  'goading-ammunition': 'no curse; "can\'t take Reactions"',
  'secret-keepers-circlet': 'memory loss, no hold on the owner',
  'silencing-satchel': 'curses its target, not the owner',
  'axe-of-the-dwarvish-lords-2014': 'the curse changes your looks only',
  'deck-of-many-things-2014': 'cards may curse; the deck holds nobody',
  'tentacle-rod-2014': "the target can't take reactions",
  'crook-of-rao': 'Iggwilv cursed the crook; no hold on the owner',
  'shadowfell-shard': 'curses a spell target',
  'murgaxor-s-orb': 'curses creatures you touch',
  'scissors-of-shadow-snipping': 'curses the shadowless target',
  'amulet-of-the-black-skull': 'a mishap curse, not a hold on the amulet',
  'blood-of-the-lycanthrope-antidote': 'ends a curse',
  'the-velvet-contract': 'Ocean Abyss: no attunement; the curse is a story hook the GM runs',
  'the-drowned-rosary': 'Ocean Abyss: no attunement; the curse marks Luna, it holds nothing',
  'mirror-of-the-ninth-tail': 'Ocean Abyss: no attunement; each Echo costs a memory',
  'bracelet-of-rock-magic': 'a petrifying backlash, no hold',
  'crown-of-lies': 'no curse',
  'soul-coin': 'frees a soul',
  'staff-of-the-forgotten-one': 'curses a target',
  'stone-of-golorr': 'memory loss after attunement ends',
  'deck-of-wonder': 'brief curses from cards',
  'animated-shield': '"until you die" ends the animation',
  'quaals-feather-token-whip': '"until you die" ends the whip',
  'sword-of-kas': 'no hold on the owner',
};

describe('cursed items', () => {
  it('every curse belongs to a real item', () => {
    for (const id of Object.keys(CURSES)) expect(lib.items[id], id).toBeDefined();
  });

  it('every item whose text speaks of a curse or of not letting go is covered', () => {
    const re = /curse|won.t part|refuse to part|will not part|can.t (remove|discard|end)|cannot end|won.t (remove|take it off|let)|until you die|removing it kills/i;
    const missing = Object.values(lib.items).filter((d) => re.test(d.text) && !CURSES[d.id] && !NOT_BINDING[d.id]).map((d) => d.id);
    expect(missing).toEqual([]);
  });

  it('a Berserker Axe you are attuned to keeps the attunement and the axe', () => {
    const axe = make('berserker-axe', { attuned: true, equipped: true });
    expect(curseActive(axe)).toBe(true);
    expect(curseBlocks(axe, 'unattune')?.binds).toEqual(['unattune']);
    expect(curseBlocks(axe, 'discard')?.binds).toEqual(['discard', 'unattune']);
    expect(curseBlocks(axe, 'drop')?.binds).toEqual(['discard']);
    expect(curseBlocks(axe, 'remove')).toBeUndefined();
    // Not attuned yet: the curse has no hold.
    expect(curseBlocks(make('berserker-axe'), 'discard')).toBeUndefined();
  });

  it('Remove Curse ends the attunement, and attuning again brings the curse back', () => {
    const axe = make('berserker-axe', { attuned: true });
    let ch = breakCurse(withItem(axe), axe.id, 'remove-curse');
    const freed = ch.inventory[0];
    expect(freed.attuned).toBe(false);
    expect(freed.curse).toBe('broken');
    expect(curseBlocks(freed, 'discard')).toBeUndefined();
    ch = toggleAttunement(ch, axe.id)!;
    expect(ch.inventory[0].curse).toBeUndefined();
    expect(curseActive(ch.inventory[0])).toBe(true);
  });

  it('Demon Armor will not come off; Armor of Vulnerability comes off but keeps you attuned', () => {
    const demon = make('demon-armor', { attuned: true, equipped: true });
    expect(curseBlocks(demon, 'remove')?.binds).toEqual(['remove']);
    const vuln = make('armor-of-vulnerability', { attuned: true, equipped: true });
    expect(curseBlocks(vuln, 'remove')).toBeUndefined();
    expect(curseBlocks(vuln, 'unattune')).toBeDefined();
    expect(curseBlocks(vuln, 'drop')).toBeUndefined();
  });

  it('Banishment drives the spirit out of a Sword of Vengeance for good', () => {
    const sword = make('sword-of-vengeance', { attuned: true });
    const ch = breakCurse(withItem(sword), sword.id, 'banishment');
    expect(ch.inventory[0].curse).toBe('gone');
    expect(ch.inventory[0].attuned).toBe(true);
    expect(curseBlocks(ch.inventory[0], 'unattune')).toBeUndefined();
  });

  it('a Loadstone holds you only once its curse wakes', () => {
    const stone = make('loadstone');
    expect(curseBlocks(stone, 'discard')).toBeUndefined();
    const ch = setCurseActive(withItem(stone), stone.id, true);
    expect(curseBlocks(ch.inventory[0], 'discard')?.binds).toEqual(['discard']);
  });

  it('Scorpion Armor warns when it goes on or comes off', () => {
    expect(curseBlocks(make('scorpion-armor'), 'equip')?.harmOnly).toBe(true);
    expect(curseBlocks(make('scorpion-armor', { equipped: true }), 'remove')?.harmOnly).toBe(true);
  });

  it('the Eye of Vecna kills you if removed and no spell frees you', () => {
    const eye = make('eye-of-vecna', { attuned: true, equipped: true });
    const b = curseBlocks(eye, 'discard')!;
    expect(b.curse.deadly).toBe(true);
    expect(b.curse.endedBy).toEqual([]);
  });

  it('a custom item made from a cursed one is cursed too', () => {
    const item: Item = { ...make('berserker-axe'), itemId: undefined, parts: ['battleaxe', 'berserker-axe'], attuned: true };
    expect(curseActive(item)).toBe(true);
  });
});
