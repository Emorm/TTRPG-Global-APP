import type { ItemDef } from '../content/types';
import { pbOf } from './abilities';
import { abilityCheck, type D20TestInfo } from './proficiency';
import type { Ability, Character, Item } from './types';

const ABILITY_WORDS: Record<string, Ability> = { strength: 'str', dexterity: 'dex', constitution: 'con', intelligence: 'int', wisdom: 'wis', charisma: 'cha' };

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").trim();

/** Kinds named without the exact tool ("Musical Instrument (any)", "Gaming Set"). */
const GENERIC: { re: RegExp; ability: Ability }[] = [
  { re: /instrument/i, ability: 'cha' },
  { re: /gaming set|dice|cards|chess/i, ability: 'wis' },
];

export interface ToolEntry {
  /** As written in the character's tool training. */
  name: string;
  /** The ability its checks use, when known. */
  ability?: Ability;
  /** What it can make (from the tool's Craft list). */
  crafts?: string[];
  /** Carried but not trained with: checks get no Proficiency Bonus, and it can't craft. */
  untrained?: boolean;
}

/** A Craft list split into names; "any Melee weapon except Club, Greatclub…" stays one entry. */
export function craftList(text: string): string[] {
  return text
    .split(';')
    .flatMap((chunk) => {
      const cat = /(?:any\s+)?(?:melee|ranged)\s+weapons?\s+except\s+.+$/i.exec(chunk);
      const head = cat ? chunk.slice(0, cat.index) : chunk;
      return [...head.split(','), ...(cat ? [cat[0]] : [])];
    })
    .map((x) => x.trim())
    .filter(Boolean);
}

/** The tools the character is trained with ("Thieves' Tools, Lute"), each with the ability its checks use. */
export function toolEntries(c: Pick<Character, 'training'> & Partial<Pick<Character, 'effects'>>, tools: ItemDef[]): ToolEntry[] {
  // A tool borrowed for a while (Whispers of the Dead, Tokens of Past Lives: an effect's 'tool:' option).
  const borrowed = (c.effects ?? []).flatMap((e) => (e.options ?? []).filter((o) => o.startsWith('tool:')).map((o) => o.slice(5)));
  return [...c.training.tools.split(/[,;\n]/), ...borrowed]
    .map((s) => s.trim())
    .filter(Boolean)
    .map((name) => {
      const n = norm(name);
      const def = tools.find((d) => n.includes(norm(d.name))) ?? tools.find((d) => norm(d.name).includes(n));
      const word = def ? /Ability: (\w+)/.exec(def.text)?.[1]?.toLowerCase() : undefined;
      const ability = (word && ABILITY_WORDS[word]) || GENERIC.find((g) => g.re.test(name))?.ability;
      const list = def ? /Craft: ([^.]+)/.exec(def.text)?.[1] : undefined;
      const crafts = list ? craftList(list) : undefined;
      return crafts?.length ? { name, ability, crafts } : { name, ability };
    });
}

/**
 * Crafting a mundane item (2024): raw materials cost half its price, and the work takes a day
 * (8 hours) per 10 GP of its price, rounded up. Several trained crafters split the days.
 */
export function craftCost(priceGp: number, crafters = 1): { gp: number; days: number } {
  return { gp: Math.round((priceGp / 2) * 100) / 100, days: Math.max(1, Math.ceil(priceGp / 10 / Math.max(1, crafters))) };
}

/** Craft list names the catalogue spells another way. */
const CRAFT_ALIASES: Record<string, string> = { 'firearm bullets': 'bullets, firearm', 'sling bullets': 'bullets, sling' };

const listOf = (s: string) =>
  s
    .split(/,|\band\b/)
    .map((x) => norm(x))
    .filter(Boolean);

/**
 * Every catalogue item a Craft list entry means: one item ("Arrows" → "Arrows (20)"), all its kinds
 * ("Arcane Focus" → Crystal, Orb, Rod, Staff, Wand), or a class of gear ("any Melee weapon except
 * Club…", "Medium armor except Hide", "Heavy armor"). Only mundane gear: magic items have a rarity.
 */
export function craftItems(name: string, items: ItemDef[]): ItemDef[] {
  const weapon = /^(?:any\s+)?(melee|ranged)\s+weapons?(?:\s+except\s+(.+))?$/i.exec(name.trim());
  if (weapon) {
    const not = listOf(weapon[2] ?? '');
    return items.filter((d) => d.category === 'weapon' && d.weapon && !d.rarity && d.weapon.ranged === (weapon[1].toLowerCase() === 'ranged') && !not.includes(norm(d.name)));
  }
  const armor = /^(light|medium|heavy)\s+armou?r(?:\s+except\s+(.+))?$/i.exec(name.trim());
  if (armor) {
    const not = listOf(armor[2] ?? '');
    return items.filter((d) => d.armor?.category === armor[1].toLowerCase() && !d.rarity && !not.some((x) => norm(d.name).startsWith(x)));
  }
  const one = craftItem(name, items);
  if (!one) return [];
  const n = CRAFT_ALIASES[norm(name)] ?? norm(name);
  const kinds = items.filter((d) => norm(d.name).startsWith(`${n} (`) && !d.rarity);
  return kinds.length > 1 && norm(one.name) !== n ? kinds : [one];
}

/** The catalogue item a Craft list name means ("Arrows" → "Arrows (20)"). */
export function craftItem(name: string, items: ItemDef[]): ItemDef | undefined {
  const n = CRAFT_ALIASES[norm(name)] ?? norm(name);
  // Catalogue names put the kind first ("Lantern, Bullseye"); Craft lists say "Bullseye Lantern".
  const flip = (s: string) => s.replace(/^([^,(]+),\s*([^(]+?)(\s*\(.*)?$/, '$2 $1$3');
  return (
    items.find((d) => norm(d.name) === n) ??
    items.find((d) => norm(flip(d.name)) === n) ??
    items.find((d) => norm(d.name).startsWith(`${n} (`))
  );
}

/** A feature that doubles the Proficiency Bonus on tool checks (Rune Knight's Fire Rune). */
export const doublesToolPb = (c: Pick<Character, 'features'>): boolean =>
  c.features.some((f) => /\bdouble your proficiency bonus (?:on|for) (?:any )?(?:ability )?checks? (?:using|that uses?) (?:a |your )?tool/i.test(f.description ?? ''));

/** A tool check (2024): an ability check that adds your Proficiency Bonus for a tool you are trained with (twice with Fire Rune). */
export function toolCheck(c: Character, ability: Ability, trained = true): D20TestInfo {
  const base = abilityCheck(c, ability);
  return trained ? { ...base, modifier: base.modifier + pbOf(c) * (doublesToolPb(c) ? 2 : 1) } : base;
}

/** The tool catalogue entry a name means ("Thieves' Tools", "Lute"). */
export function toolDef(name: string, tools: ItemDef[]): ItemDef | undefined {
  const n = norm(name);
  return tools.find((d) => n.includes(norm(d.name))) ?? tools.find((d) => norm(d.name).includes(n));
}

const isInstrument = (d: ItemDef) => /play a tune/i.test(d.text);
const isGamingSet = (d: ItemDef) => /win the game/i.test(d.text);

/**
 * The inventory item that is this tool, if carried (a tool is needed to use it, 2024). "Musical
 * Instrument (any)" or "Gaming Set" training takes any instrument or gaming set you carry.
 */
export function carriedTool(c: Pick<Character, 'inventory'>, name: string, tools: ItemDef[]): Item | undefined {
  const def = toolDef(name, tools);
  const inv = (c.inventory ?? []).filter((i) => i.quantity > 0);
  const defOf = (i: Item) => (i.itemId ? tools.find((d) => d.id === i.itemId) : toolDef(i.name, tools));
  if (def) {
    const own = inv.find((i) => i.itemId === def.id || norm(i.name).includes(norm(def.name)));
    if (own) return own;
  }
  if (!def && /instrument/i.test(name)) return inv.find((i) => !!defOf(i) && isInstrument(defOf(i)!));
  if (!def && /gaming set/i.test(name)) return inv.find((i) => !!defOf(i) && isGamingSet(defOf(i)!));
  return undefined;
}

/** Tools carried but not trained with: anyone can use them, just without the Proficiency Bonus. */
export function untrainedTools(c: Pick<Character, 'training' | 'inventory'> & Partial<Pick<Character, 'effects'>>, tools: ItemDef[]): ToolEntry[] {
  const trained = toolEntries(c, tools);
  const seen = new Set<string>();
  const out: ToolEntry[] = [];
  for (const i of c.inventory ?? []) {
    if (i.quantity <= 0) continue;
    const def = i.itemId ? tools.find((d) => d.id === i.itemId) : undefined;
    if (!def || seen.has(def.id)) continue;
    const covered = trained.some((e) => {
      const td = toolDef(e.name, tools);
      if (td) return td.id === def.id;
      return (/instrument/i.test(e.name) && isInstrument(def)) || (/gaming set/i.test(e.name) && isGamingSet(def));
    });
    if (covered) continue;
    seen.add(def.id);
    const word = /Ability: (\w+)/.exec(def.text)?.[1]?.toLowerCase();
    out.push({ name: def.name, ability: word ? ABILITY_WORDS[word] : undefined, untrained: true });
  }
  return out;
}
