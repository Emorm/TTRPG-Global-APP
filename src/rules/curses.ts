/**
 * Cursed magic items: what the curse stops you doing (ending attunement, taking the item off, parting
 * with it) and what ends its hold on you.
 *
 * The rules (2014 and 2024 DMG): you can't end attunement to a cursed item by choice. Remove Curse
 * breaks the owner's attunement to a cursed item so it can be taken off or discarded, but the curse
 * stays on the item; Greater Restoration can end one curse, including attunement to a cursed item; Wish
 * can do what Remove Curse does. Attuning to the item again brings the curse back. Some items name
 * their own way out (Banishment on a Sword of Vengeance, Harkon Lukas, Wish only).
 *
 * Every item here was read one by one; src/rules/__tests__/curses.test.ts makes sure no item whose
 * text speaks of a curse is left out.
 */
import type { Character, Item } from './types';

/** unattune: you can't end attunement; remove: you can't take it off; discard: you won't part with it. */
export type CurseBind = 'unattune' | 'remove' | 'discard';
/** What ends the curse's hold: spells by id. Banishment works only where the item says so. */
export const CURSE_ENDS = ['remove-curse', 'greater-restoration', 'wish', 'banishment'] as const;
export type CurseEnd = (typeof CURSE_ENDS)[number];
/** Ways out the app can't cast: shown as text. */
export type CurseOther = 'harkon' | 'myrkul' | 'xeluan' | 'dm' | 'death';

export interface CurseDef {
  /**
   * attune (default): it takes hold when you attune. manual: something the app can't see wakes it (a
   * failed save, a Dash while carrying it), so the player marks it.
   */
  trigger?: 'attune' | 'manual';
  binds: CurseBind[];
  endedBy: CurseEnd[];
  other?: CurseOther;
  /** Removing it kills you (the Eye and Hand of Vecna). */
  deadly?: boolean;
  /** Putting it on or taking it off hurts (Scorpion Armor). */
  donDoff?: boolean;
  /** The hold ends while this counter of the item (customItems.ts) is 0: the Crown with no pearls left. */
  freeAtZero?: string;
}

/** Remove Curse "or similar magic": the usual three. */
const USUAL: CurseEnd[] = ['remove-curse', 'greater-restoration', 'wish'];
const keep = (binds: CurseBind[], endedBy: CurseEnd[] = USUAL, more: Partial<CurseDef> = {}): CurseDef => ({ binds, endedBy, ...more });
const PART: CurseBind[] = ['unattune', 'discard'];
const WORN: CurseBind[] = ['unattune', 'remove'];
const BONDED: CurseBind[] = ['unattune', 'remove', 'discard'];

export const CURSES: Record<string, CurseDef> = {
  // 2024 Dungeon Master's Guide
  'armor-of-vulnerability': keep(['unattune']),
  'berserker-axe': keep(PART),
  'demon-armor': keep(WORN),
  'shield-of-missile-attraction': keep(['unattune']),
  'sword-of-vengeance': keep(PART, [...USUAL, 'banishment']),
  'orb-of-dragonkind': keep(['unattune'], ['greater-restoration', 'wish'], { trigger: 'manual' }),
  'eye-of-vecna': keep(BONDED, [], { deadly: true }),
  'hand-of-vecna': keep(BONDED, [], { deadly: true }),
  moonblade: keep(['unattune'], [], { other: 'death' }),
  // Other 2024-era books
  'crown-of-the-ogre-king': keep(['unattune']),
  'helm-of-domination': keep(WORN),
  'staff-of-the-lost': keep(PART),
  'crown-of-horns': keep(WORN, ['wish'], { other: 'myrkul' }),
  'harkon-s-bite': keep(['unattune'], [], { other: 'harkon' }),
  // 2014 books
  'armor-of-vulnerability-2014': keep(['unattune']),
  'berserker-axe-2014': keep(PART),
  'demon-armor-2014': keep(WORN),
  'orb-of-dragonkind-2014': keep(['unattune'], ['greater-restoration', 'wish'], { trigger: 'manual' }),
  'shield-of-missile-attraction-2014': keep(PART),
  'sword-of-vengeance-2014': keep(PART, [...USUAL, 'banishment']),
  'eye-of-vecna-2014': keep(BONDED, [], { deadly: true }),
  'hand-of-vecna-2014': keep(BONDED, [], { deadly: true }),
  'teeth-of-dahlver-nar': keep(['unattune'], [], { other: 'dm' }),
  'orb-of-the-veil': keep(PART),
  'harkon-s-bite-2014': keep(WORN, USUAL, { other: 'harkon' }),
  'belashyrras-beholder-crown': keep(BONDED),
  'dyrrns-tentacle-whip': keep(BONDED),
  earworm: keep(BONDED),
  'kyrzin-s-ooze': keep(BONDED),
  'living-armor': keep(BONDED),
  'living-gloves': keep(BONDED),
  'blade-of-the-medusa': keep(PART),
  'cursed-luckstone': keep(PART),
  'gamblers-blade': keep(PART),
  'hell-hound-cloak': keep(PART),
  'leather-golem-armor': keep(PART),
  loadstone: keep(['discard'], USUAL, { trigger: 'manual' }),
  'polymorph-blade': keep(PART),
  ruinblade: keep(PART),
  'scorpion-armor': keep([], ['wish'], { donDoff: true }),
  'shard-of-xeluan': keep(['unattune'], USUAL, { other: 'xeluan' }),
  'spear-of-backbiting': keep(PART),
  'stone-of-ill-luck': keep(PART),
  'blasted-goggles': keep(WORN),
  'shield-of-the-tortoise': keep(PART),
  'shrieking-greaves': keep(WORN),
  'voidwalker-armor': keep(PART),
  // Ocean Abyss custom items (items/ocean-abyss-custom-items.json). How their curses end is the GM's
  // secret, so the app names no spell. The other cursed custom items need no attunement and bind nothing
  // the app can stop: their curse is in their text.
  'crown-of-the-drowned-choir': keep(WORN, [], { other: 'dm', freeAtZero: 'pearls' }),
  'hoardgleam-plate': keep(['unattune'], [], { other: 'dm' }),
};

/** The item's curse: its own, or one of its parts' (a custom item made from a Berserker Axe). */
export function itemCurse(item: Item): CurseDef | undefined {
  for (const id of [item.itemId, ...(item.parts ?? [])]) if (id && CURSES[id]) return CURSES[id];
  return undefined;
}

/** The curse has hold of its owner right now. */
export function curseActive(item: Item, curse = itemCurse(item)): boolean {
  if (!curse || item.curse === 'broken' || item.curse === 'gone') return false;
  if (curse.trigger === 'manual') return item.curse === 'active';
  return item.attuned;
}

export type CurseAction = 'unattune' | 'remove' | 'discard' | 'drop' | 'equip';

export interface CurseBlock {
  curse: CurseDef;
  /** What the curse stops, for the message. */
  binds: CurseBind[];
  /** Only a warning (Scorpion Armor's don-or-doff save): the action may still go ahead. */
  harmOnly?: boolean;
}

/**
 * Does the item's curse stop this? unattune = end attunement, remove = take it off, discard = drop,
 * delete, sell or give it away, drop = let go of it for now (you stay attuned), equip = put it on. Undefined when nothing stands in the way.
 */
export function curseBlocks(item: Item, action: CurseAction): CurseBlock | undefined {
  const curse = itemCurse(item);
  if (!curse || item.curse === 'gone') return undefined;
  if (curse.freeAtZero && item.counters?.[curse.freeAtZero] === 0) return undefined;
  if (curse.donDoff && (action === 'equip' || (action === 'remove' && item.equipped))) return { curse, binds: [], harmOnly: true };
  if (action === 'equip' || !curseActive(item, curse)) return undefined;
  const b = curse.binds;
  // Every cursed item you are attuned to holds the attunement, whatever else it does.
  const holds = (x: CurseBind) => b.includes(x) || (x === 'unattune' && item.attuned);
  let hit: CurseBind[] = [];
  if (action === 'unattune' && item.attuned) hit = ['unattune'];
  if (action === 'remove' && item.equipped && holds('remove')) hit = ['remove'];
  // Throwing it away fails on any hold: you would still be attuned, wearing it, or unwilling.
  if (action === 'drop' && b.includes('discard')) hit = ['discard'];
  if (action === 'discard') {
    if (b.includes('discard')) hit.push('discard');
    if (item.equipped && holds('remove')) hit.push('remove');
    if (item.attuned) hit.push('unattune');
  }
  return hit.length ? { curse, binds: hit } : undefined;
}

/**
 * Something ended the curse's hold. A spell breaks the attunement, freeing the item, but the curse stays
 * on it: attuning again brings it back. Banishment on a Sword of Vengeance drives the spirit out for good.
 */
export function breakCurse(c: Character, itemId: string, by: CurseEnd): Character {
  return {
    ...c,
    updatedAt: Date.now(),
    inventory: c.inventory.map((i) => (i.id !== itemId ? i : by === 'banishment' ? { ...i, curse: 'gone' } : { ...i, attuned: false, curse: 'broken' })),
  };
}

/** Mark a curse the app can't see wake up or fall asleep (a Loadstone after a Dash). */
export function setCurseActive(c: Character, itemId: string, on: boolean): Character {
  return { ...c, updatedAt: Date.now(), inventory: c.inventory.map((i) => (i.id === itemId ? { ...i, curse: on ? 'active' : undefined } : i)) };
}

/** Attuning again: a curse that was only broken takes hold once more. */
export function curseOnAttune(item: Item): Item {
  return item.curse === 'broken' ? { ...item, curse: undefined } : item;
}
