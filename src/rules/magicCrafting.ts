import type { ItemDef } from '../content/types';
import { craftPlan, payCoins } from './crafting';
import { newId } from './factory';
import type { Character } from './types';

/**
 * Crafting magic items (DMG 2024, in our own words): you need proficiency in Arcana and the right tool
 * for the kind of item; materials and days go by rarity (potions and scrolls take half). A magic weapon
 * or armor starts from the plain item. An item that casts spells needs each spell on a Spell Scroll
 * (or the crafter able to cast it); the app reminds you of that.
 */

const WOOD = /\b(club|greatclub|quarterstaff|shortbow|longbow|crossbow|blowgun|javelin|spear|dart)\b/i;
const LEATHER = /\b(whip|sling)\b/i;

/** The tools that can make this item (Magic Item Tools table); empty when it can't be crafted. */
export function magicCraftTools(def: ItemDef, base?: ItemDef): string[] {
  if (!def.rarity || def.rarity === 'artifact' || def.rarity === 'varies') return [];
  const name = (base ?? def).name;
  switch (def.category) {
    case 'armor':
      if (/padded/i.test(name)) return ["Weaver's Tools"];
      if (/leather|hide/i.test(name)) return ["Leatherworker's Tools"];
      return ["Smith's Tools"];
    case 'shield':
      return ["Smith's Tools", "Woodcarver's Tools"];
    case 'ammunition':
      return ["Leatherworker's Tools", "Smith's Tools", "Woodcarver's Tools"];
    case 'weapon':
      if (!base && def.baseItem) return ["Leatherworker's Tools", "Smith's Tools", "Woodcarver's Tools"];
      return WOOD.test(name) ? ["Woodcarver's Tools"] : LEATHER.test(name) ? ["Leatherworker's Tools"] : ["Smith's Tools"];
    case 'potion':
      return ["Alchemist's Supplies", 'Herbalism Kit'];
    case 'ring':
      return ["Jeweler's Tools"];
    case 'rod':
    case 'staff':
    case 'wand':
      return ["Woodcarver's Tools"];
    case 'scroll':
      return ["Calligrapher's Supplies"];
    default:
      // Wondrous items: Tinker's Tools, or the artisan's tool that fits what it is made of.
      return ["Tinker's Tools", "Jeweler's Tools", "Leatherworker's Tools", "Weaver's Tools", "Woodcarver's Tools", "Smith's Tools", "Glassblower's Tools", "Cobbler's Tools", "Potter's Tools"];
  }
}

/** Materials and days for a magic item: by rarity, half for potions and scrolls. */
export function magicCraftPlan(def: ItemDef, crafters = 1): { gp: number; days: number } | undefined {
  const plan = craftPlan(def, 1);
  if (!plan || !def.rarity) return undefined;
  const half = def.category === 'potion' || def.category === 'scroll';
  const days = half ? plan.days / 2 : plan.days;
  return { gp: half ? plan.gp / 2 : plan.gp, days: Math.max(1, Math.ceil(days / Math.max(1, crafters))) };
}

export type MagicCraftRefusal = 'noArcana' | 'noTool' | 'noBase' | 'noMoney' | 'noPlan';

/**
 * Start a magic item: checks Arcana and the tool (one of `tools`, trained and carried, is passed in by
 * the sheet), then pays for the materials. `base` is the plain weapon or armor it starts from.
 */
export function startMagicCraft(c: Character, def: ItemDef, tool: string, opts: { base?: ItemDef; crafters?: number } = {}): Character | MagicCraftRefusal {
  if (!((c.skills.arcana ?? 0) > 0)) return 'noArcana';
  if (def.baseItem && !opts.base) return 'noBase';
  if (!magicCraftTools(def, opts.base).includes(tool)) return 'noTool';
  const plan = magicCraftPlan(def, opts.crafters);
  if (!plan) return 'noPlan';
  const currency = payCoins(c.currency, plan.gp);
  if (!currency) return 'noMoney';
  const name = opts.base ? `${def.name} (${opts.base.name})` : def.name;
  return {
    ...c,
    currency,
    crafting: [...(c.crafting ?? []), { id: newId(), itemId: def.id, name, tool, gp: plan.gp, daysNeeded: plan.days, daysDone: 0, ...(opts.base ? { baseItemId: opts.base.id } : {}) }],
    updatedAt: Date.now(),
  };
}

/** The spells an item casts, which the crafter needs on Spell Scrolls (or must be able to cast). */
export function spellsNeeded(def: ItemDef): string[] {
  return (def.spells ?? []).map((s) => s.id);
}
