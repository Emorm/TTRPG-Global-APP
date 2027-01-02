import type { SpellDef } from '../content/types';
import { abilityModifier } from './abilities';
import type { Rng } from './dice';
import { rollDie } from './dice';
import { skillBonus } from './proficiency';
import { pactSlots, spellSlots } from './spellcasting';
import type { Ability, Character, Item } from './types';

/** Save DC and attack bonus a Spell Scroll uses, by spell level (2024 table). */
const SCROLL_NUMBERS: { dc: number; atk: number }[] = [
  { dc: 13, atk: 5 },
  { dc: 13, atk: 5 },
  { dc: 13, atk: 5 },
  { dc: 15, atk: 7 },
  { dc: 15, atk: 7 },
  { dc: 17, atk: 9 },
  { dc: 17, atk: 9 },
  { dc: 18, atk: 10 },
  { dc: 18, atk: 10 },
  { dc: 19, atk: 11 },
];

/** The spell level a generic Spell Scroll item holds (0 = cantrip), or undefined if it is not one. */
export function scrollLevel(item: Pick<Item, 'itemId'>): number | undefined {
  const m = /^spell-scroll-(cantrip|\d)(?:-2014)?$/.exec(item.itemId ?? '');
  if (!m) return undefined;
  return m[1] === 'cantrip' ? 0 : Number(m[1]);
}

export function scrollNumbers(level: number): { dc: number; atk: number } {
  return SCROLL_NUMBERS[Math.min(Math.max(level, 0), 9)];
}

/** Highest spell level the character can cast with a slot (Pact Magic included); 0 = none. */
export function highestSlotLevel(c: Character): number {
  const slots = spellSlots(c);
  let top = 0;
  slots.forEach((n, i) => {
    if (n > 0) top = i + 1;
  });
  return Math.max(top, pactSlots(c).level);
}

/** Spells that fit the scroll: the right level (any class list). */
export function scrollSpellChoices(spells: Record<string, SpellDef>, level: number): SpellDef[] {
  return Object.values(spells)
    .filter((s) => s.level === level)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export interface ScrollReading {
  /** The spell is on one of your class lists (or you have Use Magic Device). */
  readable: boolean;
  /** The check needed before casting a spell above what you can cast; undefined when none. */
  check?: { dc: number; bonus: number; ability: Ability; arcana?: boolean };
}

/**
 * Whether you can read a Spell Scroll of `spell` (2024): it must be on your class's spell list,
 * and a spell of a level higher than your slots needs a spellcasting ability check (DC 10 + level).
 * A Thief's Use Magic Device reads any scroll and uses an Intelligence (Arcana) check above level 1.
 */
export function readScroll(c: Character, spell: SpellDef): ScrollReading {
  const umd = c.features.some((f) => /^Use Magic Device\b/i.test(f.name));
  const lists = c.classes?.length ? c.classes : [];
  const own = lists.filter((x) => spell.classes.includes(x.classId) && x.spellAbility);
  const single = !lists.length && spell.classes.includes(c.className.toLowerCase());
  const dc = 10 + spell.level;
  if (own.length || single) {
    if (spell.level <= highestSlotLevel(c)) return { readable: true };
    // The best of your class spellcasting abilities that can read it.
    const abilities = own.map((x) => x.spellAbility!);
    const ability = abilities.sort((a, b) => abilityModifier(c.abilities[b]) - abilityModifier(c.abilities[a]))[0] ?? 'int';
    return { readable: true, check: { dc, bonus: abilityModifier(c.abilities[ability]), ability } };
  }
  if (umd) return spell.level <= 1 ? { readable: true } : { readable: true, check: { dc, bonus: skillBonus(c, 'arcana'), ability: 'int', arcana: true } };
  return { readable: false };
}

/** Roll the scroll check; a natural roll from `rng`. */
export function rollScrollCheck(check: NonNullable<ScrollReading['check']>, rng: Rng = Math.random): { roll: number; total: number; success: boolean } {
  const roll = rollDie(20, rng);
  const total = roll + check.bonus;
  return { roll, total, success: total >= check.dc };
}

/** Use up one scroll from the stack (the item goes when none are left). */
export function consumeScroll(c: Character, itemId: string): Character {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item) return c;
  const inventory = item.quantity > 1 ? c.inventory.map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i)) : c.inventory.filter((i) => i.id !== itemId);
  return { ...c, inventory, updatedAt: Date.now() };
}
