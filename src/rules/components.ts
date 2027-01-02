/**
 * Spell components when casting (2024 rules): a Material component is covered by the item itself, by a
 * Component Pouch, or by a Spellcasting Focus the spell's class can use; a component with a GP cost
 * needs that very item, worth at least the cost, and a "consumed" one is used up. A Verbal component
 * can't be spoken while Silenced. Pure functions; the sheet asks before casting without them.
 *
 * Also the catalogue's component items, made from the spells' own material texts (Bat guano and sulfur,
 * Diamond (300 GP)), so every component can be bought and carried.
 */
import { ARTISANS_TOOLS } from '../content/srd/equipment';
import type { ItemDef, SpellDef } from '../content/types';
import { spendWorth } from './measured';
import { materialOf } from './spellInfo';
import type { Character, Feature, Item, Spell } from './types';

/** "Smith's Tools (2014)" → "Smith's Tools". */
const unversionedName = (name: string) => name.replace(/\s*\((?:2014|UA)\)\s*$/, '');

// ---- The catalogue's component items ----

const LEAD = /^(?:a|an|one|some|the|tiny|small|little|short|few|bit|pinch|drop|dash|piece|handful|scrap|sliver|chip|flake|sprinkling|sprinkle|dab|smear|tuft|length|strand|bead|lump|bunch|ball|sprig|speck|shaving|measure|quantity|amount|cube|square|vial|strip)(?:\s+of)?\s+/i;

/** The material's cost in GP (SP and CP too: Booming Blade's weapon worth 1+ SP), and whether it is used up. */
export function materialCost(text: string): { gp?: number; consumed: boolean } {
  const m = /([\d,]+)\+?\s*(GP|SP|CP)\b/i.exec(text);
  const per = m ? ({ gp: 1, sp: 0.1, cp: 0.01 } as Record<string, number>)[m[2].toLowerCase()] : 0;
  return { gp: m ? Number(m[1].replace(/,/g, '')) * per : undefined, consumed: materialOf(text)?.consumed ?? false };
}

/** Materials that are no item of their own: coins, and a weapon or ammunition you already carry. */
const NOT_AN_ITEM = /^(?:[\d,]+\s*(?:cp|sp|gp)\b|\d+\s+(?:copper|silver|gold|platinum) pieces?\b)|\b(?:coins?|weapons?|ammunition)\b|^(?:unspecified|material focus)$/i;

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** What the component is, without articles, measures and "which the spell consumes". */
function cleanMaterial(text: string): string {
  let s = text
    .replace(/^[\d,]+\s*gp worth of\s+/i, '')
    .replace(/^for each (?:creature|corpse)[^,]*,\s*(?:you must provide\s+)?/i, '')
    .replace(/\s*\((?:consumed|which the spell consumes)\)/gi, '')
    // Drop "which the spell consumes" and "which you must place on your head…", keeping what follows.
    .replace(/,?\s+(?:which|that|all of which|both of which|each of which)\s+(?:the spell\s+)?(?:consumes?\b|you must\b[^,]*|must\b[^,]*|is\b[^,]*|are\b[^,]*)/gi, '')
    .replace(/,?\s*consumed\.?$/i, '')
    .trim();
  for (let i = 0; i < 4 && LEAD.test(s); i++) s = s.replace(LEAD, '');
  return s.replace(/^(\w+), (\w+ rod)\b/i, '$1 $2').trim();
}

/** The material's main object, lower case: "diamond", "diamond dust", "gilded skull". */
export function materialNoun(text: string): string {
  const before = cleanMaterial(text).split(/\s+worth\b|\s+with a total value\b|\s+that costs\b/i)[0];
  // What holds the rest is what costs the money: "air, a pebble, ash and water in a gold-inlaid vial".
  const holder = /\b(?:in|inside|within)\s+(?:a|an)\s+([^,]+)$/i.exec(before);
  // "clay, ash and mandrake root, …, and a jewel-encrusted dagger": the last thing named costs the money.
  const last = /,\s*and\s+(?:a|an)\s+([^,]+)$/i.exec(before);
  const s = (holder ? holder[1] : last ? last[1] : before.split(',')[0])
    .replace(/^(?:for each (?:creature|corpse)[^,]*,\s*)/i, '');
  return s.replace(LEAD, '').trim().toLowerCase();
}

const fmtGp = (n: number) => n.toLocaleString('en-US');
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

/** The catalogue item for a material text: "Diamond (300 GP)", "Bat guano and sulfur". */
export function componentItemName(text: string): string {
  const m = materialCost(text);
  if (m.gp && m.gp >= 1) return `${cap(materialNoun(text))} (${fmtGp(m.gp)} GP)`;
  const s = cleanMaterial(text);
  const short = s.length > 64 ? `${s.slice(0, s.lastIndexOf(' ', 62))}…` : s;
  return cap(short);
}

export const componentItemId = (text: string) => `component-${slug(componentItemName(text))}`;

/**
 * One catalogue item for each different material component the spells use, naming the spells. None for
 * a thing the catalogue already has (`existing`: a Holy Symbol, a Quiver), so lookups by name still find it.
 */
export function componentItems(spells: SpellDef[], existing: ItemDef[] = []): ItemDef[] {
  const base = (n: string) => n.replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase();
  const known = new Set(existing.flatMap((d) => [d.name.toLowerCase(), base(d.name)]));
  // The dearest catalogue item of each name: a costly component is made only if that one isn't worth enough.
  const worth = new Map<string, number>();
  for (const d of existing) for (const k of [d.name.toLowerCase(), base(d.name)]) worth.set(k, Math.max(worth.get(k) ?? 0, d.cost ?? 0));
  const out = new Map<string, { def: ItemDef; spells: string[] }>();
  for (const s of spells) {
    const text = s.components.m;
    if (!text) continue;
    if (NOT_AN_ITEM.test(materialNoun(text))) continue;
    const name = componentItemName(text);
    const gp = materialCost(text).gp ?? 0;
    if (gp >= 1 ? (worth.get(base(name)) ?? -1) >= gp : known.has(name.toLowerCase()) || known.has(base(name))) continue;
    const id = componentItemId(text);
    const seen = out.get(id);
    if (seen) {
      if (!seen.spells.includes(s.name)) seen.spells.push(s.name);
      continue;
    }
    const m = materialCost(text);
    out.set(id, {
      def: { id, name: componentItemName(text), source: s.source, category: 'component', cost: m.gp, weight: 0, consumable: m.consumed || undefined, text: cap(text) },
      spells: [s.name],
    });
  }
  return [...out.values()].map(({ def, spells: names }) => ({ ...def, text: `${def.text}. Material component for ${names.join(', ')}.` }));
}

// ---- Spellcasting focuses ----

const CLASS_NAMES = ['artificer', 'bard', 'cleric', 'druid', 'fighter', 'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard'];

/** The focus kinds each class can use (Eldritch Knights and Arcane Tricksters an Arcane Focus). */
const CLASS_FOCUS: Record<string, string[]> = {
  artificer: ['tool'],
  bard: ['instrument'],
  cleric: ['holy'],
  paladin: ['holy'],
  druid: ['druidic'],
  ranger: ['druidic'],
  sorcerer: ['arcane'],
  warlock: ['arcane'],
  wizard: ['arcane'],
  fighter: ['arcane'],
  rogue: ['arcane'],
};

const KIND_WORDS: [RegExp, string][] = [
  [/druidic focus/i, 'druidic'],
  [/holy symbol/i, 'holy'],
  [/arcane focus/i, 'arcane'],
  [/musical instrument|instrument/i, 'instrument'],
  [/thieves|tinker|artisan|tools?\b/i, 'tool'],
];

/** Classes a focus text names ("A Druid or Ranger can use it", "for your Warlock spells"); none = all. */
function classesIn(text: string): string[] {
  const t = text.toLowerCase();
  return CLASS_NAMES.filter((c) => new RegExp(`\\b${c}s?\\b`).test(t));
}

/** The classes whose spells may be cast through this item, or undefined if it is no focus. */
export function focusClasses(item: Item, def: ItemDef | undefined): string[] | undefined {
  const own = ownFocusClasses(item, def);
  // Replicate Magic Item: a Wand or weapon an Artificer made can be their Spellcasting Focus.
  if (item.quantity > 0 && item.replicated && (def?.category === 'wand' || !!def?.weapon || !!item.baseItemId)) return [...new Set([...(own ?? []), 'artificer'])];
  return own;
}

function ownFocusClasses(item: Item, def: ItemDef | undefined): string[] | undefined {
  if (item.quantity <= 0) return undefined;
  if (item.pact) return ['warlock'];
  // Artillerist: the item with the Arcane Firearm sigils is a focus for Artificer spells.
  if (item.arcaneFirearm) return ['artificer'];
  // A Wizard can use the spellbook as a Spellcasting Focus (2024).
  if (/\bspellbook\b/i.test(def?.name ?? item.name) && def?.category !== 'focus') return ['wizard'];
  const text = def?.text ?? item.notes ?? '';
  if (def?.category === 'focus') {
    const named = classesIn(text);
    if (named.length) return named;
    const kind = KIND_WORDS.find(([re]) => re.test(def.name))?.[1];
    return kind ? Object.keys(CLASS_FOCUS).filter((c) => CLASS_FOCUS[c].includes(kind)) : CLASS_NAMES;
  }
  if (def?.category === 'tool') {
    if (/musical instrument/i.test(text)) return ['bard'];
    // Artificer: Thieves' Tools or any Artisan's Tools (Smith's Tools, Alchemist's Supplies…).
    if (/thieves|artisan/i.test(def.name) || ARTISANS_TOOLS.includes(unversionedName(def.name))) return ['artificer'];
    return undefined;
  }
  // A magic item that says so (Moon Sickle, Wand of the War Mage, Rod of the Pact Keeper); attuned if it needs it.
  if (def && /spellcasting focus/i.test(text)) {
    if (item.requiresAttunement && !item.attuned) return undefined;
    const sentence = text.split(/(?<=\.)\s/).find((x) => /spellcasting focus/i.test(x)) ?? text;
    const named = classesIn(sentence);
    return named.length ? named : CLASS_NAMES;
  }
  // A magic item that works as one kind of focus ("Works as an Arcane Focus"): that kind's classes.
  const kindFocus = def?.rarity ? /\b(?:(?:works|serves|use it|used|be used) as (?:[\w ]+ and )?|It is )an? (Arcane Focus|Holy Symbol|Druidic Focus)\b/i.exec(text) : null;
  if (kindFocus) {
    if (item.requiresAttunement && !item.attuned) return undefined;
    const kind = KIND_WORDS.slice(0, 3).find(([re]) => re.test(kindFocus[1]))![1];
    return Object.keys(CLASS_FOCUS).filter((c) => CLASS_FOCUS[c].includes(kind));
  }
  // Hand-made items: an orb, wand, staff, holy symbol and the like.
  if (!def && /\b(focus|holy symbol|orb|wand|staff|rod|amulet|emblem|reliquary|totem|mistletoe)\b/i.test(item.name)) {
    const kind = KIND_WORDS.slice(0, 3).find(([re]) => re.test(item.name))?.[1];
    return kind ? Object.keys(CLASS_FOCUS).filter((c) => CLASS_FOCUS[c].includes(kind)) : CLASS_NAMES;
  }
  return undefined;
}

/** What features let a character use as a focus: any weapon or shield, or an object they always have. */
export function featureFoci(features: Feature[]): { weapon: Feature[]; granted: Feature[]; armor: Feature[] } {
  const weapon: Feature[] = [];
  const granted: Feature[] = [];
  const armor: Feature[] = [];
  for (const f of features) {
    const sentences = (f.description ?? '').split(/(?<=[.;])\s/).filter((s) => /spellcasting focus/i.test(s));
    for (const s of sentences) {
      if (/\byou cast \w+ spells using\b/i.test(s)) continue; // the class's own Spellcasting line
      // The weapon itself is the focus ("any weapon you are proficient with can be your Spellcasting Focus",
      // "a proficient Melee weapon as a Spellcasting Focus"), not "touch a weapon or a Spellcasting Focus".
      if (/\b(weapons?|shields?|blade)\b[^.;]*\b(?:as|be|is|serves? as) (?:a |an |your )?Spellcasting Focus/i.test(s)) weapon.push(f);
      // Arcane Armor: the armor you wear "works as a Spellcasting Focus".
      else if (/\barmor\b[^.;]*\bworks as a Spellcasting Focus/i.test(s)) armor.push(f);
      // Arcane Firearm's carved item: "It is a Spellcasting Focus for Artificer spells".
      else if (/^It is a Spellcasting Focus\b/i.test(s)) granted.push(f);
      else if (/\b(you (have|get|own|make|gain)|your patron gives|the book|your spellbook|spellbook|deck of cards|card deck|playing cards|star (chart|map)|vessel|stone|pot|candle|crystal ball|tarokka deck|talking board)\b/i.test(s)) granted.push(f);
    }
  }
  return { weapon: [...new Set(weapon)], granted: [...new Set(granted)], armor: [...new Set(armor)] };
}

/** Choose the focus in hand (undefined = none chosen). */
export function setFocus(c: Character, itemId: string | undefined): Character {
  return { ...c, focusItemId: itemId, updatedAt: Date.now() };
}

/** Attuning to a magic item that is a Spellcasting Focus (a staff, Moon Sickle) makes it the focus in hand. */
export function focusAfterAttuning(c: Character, itemId: string, items: Record<string, ItemDef>): Character {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item?.attuned || !item.itemId) return c;
  return focusClasses(item, items[item.itemId]) ? setFocus(c, itemId) : c;
}

// ---- Checking a spell ----

export interface ComponentCheck {
  /** The table skips component checks (house rule), or a feature casts it without material components. */
  exempt?: 'rule' | 'feature';
  /** Verbal component but Silenced (Silence, gagged). */
  silenced?: boolean;
  /** Both hands are full (these equipped items) and the spell needs one for its Somatic or Material part. */
  handsFull?: string[];
  /** The weapons filling those hands, which can be dropped (free) or stowed (the free object interaction). */
  heldWeapons?: { id: string; name: string }[];
  material?: {
    text: string;
    gp?: number;
    consumed: boolean;
    /** What covers it: the item itself, a pouch, a focus or a feature. */
    by?: { kind: 'item' | 'pouch' | 'focus' | 'feature'; name: string };
    /** Items that would each do on their own (the player may pick one; the cheapest is the default). */
    options?: { itemId: string; name: string; gp: number }[];
    /** Inventory items the cast uses up (consumed components with a cost). */
    /** `gp`: taken from an amount held by value (diamond dust worth 2,300 GP gives 100). */
    use?: { itemId: string; name: string; count: number; gp?: number }[];
    missing: boolean;
  };
}

const GEMS = /\b(diamond|ruby|sapphire|emerald|pearl|opal|onyx|jacinth|agate|jade|moonstone|amethyst|topaz|garnet|bloodstone|jet|peridot|tourmaline|zircon|aquamarine|chrysoberyl|spinel|gem|jewel|crystal)s?\b/i;

/** An item's value in GP: "(500 GP)" in its name, else the catalogue price. */
export function itemValue(item: Item, def: ItemDef | undefined): number {
  if (item.gpAmount !== undefined) return item.gpAmount;
  const m = /\(([\d,]+)\s*GP\)/i.exec(item.name);
  return m ? Number(m[1].replace(/,/g, '')) : (def?.cost ?? 0);
}

const nounOf = (name: string) =>
  name
    .replace(/\s*\(.*\)\s*$/, '')
    .trim()
    .toLowerCase();

/** The material's object fits this item: Diamond for "diamond dust", any gem for "a gem worth 50 GP". */
function sameThing(materialText: string, itemText: string): boolean {
  // "Platinum inlaid vial" and "platinum-inlaid vial" are the same thing.
  const material = materialText.replace(/-/g, ' ');
  const item = itemText.replace(/-/g, ' ');
  if (!item) return false;
  const one = (s: string) => s.replace(/\b(\w+?)s\b/g, '$1');
  // A whole item may be ground or broken up for the spell (a diamond for "diamond dust"), never the other way:
  // Revivify's diamond can't be powdered diamond.
  if (one(material).includes(one(item))) return true;
  if (one(item).includes(one(material)) && material.length > 3 && !/\b(dust|powder|powdered|shards?|fragments?|chips?|flakes?|crushed)\b/.test(item)) return true;
  return /\b(gem|jewel|crystal)s?\b/.test(material) && GEMS.test(item);
}

/**
 * A free cast paid by a feature that says it needs no Material components (Mind Magic, Divine
 * Intervention): that way of casting skips the Material component.
 */
export function freeCastSkipsMaterial(c: Pick<Character, 'features'>, spell: Pick<Spell, 'cast'>): boolean {
  const id = spell.cast?.mode === 'free' ? spell.cast.featureId : undefined;
  const f = id ? c.features.find((x) => x.id === id) : undefined;
  return !!f && /\b(?:no|without)\b[^.]{0,60}\bMaterial components?\b/i.test(f.description ?? '');
}

/**
 * Illusionist (2024) Improved Illusions: your Illusion spells need no Verbal component. Great Old One
 * (2024) Psychic Spells: your Warlock Enchantment and Illusion spells need neither Verbal nor Somatic.
 */
export function skipsVerbal(c: Pick<Character, 'features'> & Partial<Pick<Character, 'effects'>>, spell: Pick<Spell, 'school'> & Partial<Pick<Spell, 'classId'>>): boolean {
  if ((spell.school ?? '').toLowerCase() === 'illusion' && c.features.some((f) => f.name === 'Improved Illusions' && /no Verbal components?/i.test(f.description))) return true;
  return psychicSpellsFree(c, spell) || profaneCasting(c, spell);
}

/** Psychic Spells (Great Old One 2024): Somatic components too. */
export const skipsSomatic = (c: Pick<Character, 'features'> & Partial<Pick<Character, 'effects'>>, spell: Pick<Spell, 'school'> & Partial<Pick<Spell, 'classId'>>): boolean => psychicSpellsFree(c, spell) || profaneCasting(c, spell);

/**
 * Superior Dread (Undead Patron, Ravenloft): while Form of Dread is on, your Warlock Conjuration and
 * Necromancy spells need no components but costly or consumed Materials.
 */
export function profaneCasting(c: Pick<Character, 'features'> & Partial<Pick<Character, 'effects'>>, spell: Pick<Spell, 'school'> & Partial<Pick<Spell, 'classId'>>): boolean {
  const school = (spell.school ?? '').toLowerCase();
  if (school !== 'conjuration' && school !== 'necromancy') return false;
  if (spell.classId && !/^warlock/.test(spell.classId)) return false;
  if (!(c.effects ?? []).some((e) => /^form of dread$/i.test(e.name))) return false;
  return c.features.some((f) => f.name === 'Superior Dread' && /need no components except costly/i.test(f.description ?? ''));
}

function psychicSpellsFree(c: Pick<Character, 'features'>, spell: Pick<Spell, 'school'> & Partial<Pick<Spell, 'classId'>>): boolean {
  const school = (spell.school ?? '').toLowerCase();
  return (school === 'enchantment' || school === 'illusion') && /^warlock/.test(spell.classId ?? '') && c.features.some((f) => f.name === 'Psychic Spells' && /no Verbal or Somatic components?/i.test(f.description));
}

/** Can `spell` be cast now as far as its components go? `items` is the content library's. */
/**
 * `subtle`: cast with no Verbal or Somatic component, and no Material one unless it has a cost or is
 * used up (Subtle Spell; a Psionic Sorcery cast).
 */
export function componentCheck(c: Character, spell: Spell, def: SpellDef | undefined, items: Record<string, ItemDef>, opts: { skip?: boolean; pick?: string; noMaterial?: boolean; subtle?: boolean } = {}): ComponentCheck {
  if (opts.skip) return { exempt: 'rule' };
  // A feature that casts it with no components at all (Shadow Arts: Darkness).
  const from = spell.from ? c.features.find((f) => f.name === spell.from) : undefined;
  if (from && /\b(?:no|without)\b[^.]{0,40}?(?<!material |verbal |somatic )components\b/i.test(from.description ?? '')) return { exempt: 'feature' };
  const comp = def?.components;
  const out: ComponentCheck = {};
  const verbal = (comp ? comp.v : !!spell.components?.v) && !skipsVerbal(c, spell) && !opts.subtle;
  if (verbal && (c.conditions.includes('silenced') || (c.effects ?? []).some((e) => /\b(silence|silenced|gagged)\b/i.test(e.name)))) out.silenced = true;
  // A way of casting without a Material component (Divine Intervention).
  // Superior Dread skips a Material with no cost that isn't used up.
  const freeMaterial = !!comp?.m && (profaneCasting(c, spell) || !!opts.subtle) && !materialCost(comp.m).gp && !materialCost(comp.m).consumed;
  const text = opts.noMaterial || freeMaterial ? undefined : comp?.m;
  const res = materialPart(c, spell, def, items, opts, out, text);
  const hands = handsFull(c, items, verbal, (comp ? comp.s : !!spell.components?.s) && !skipsSomatic(c, spell) && !opts.subtle, res);
  return hands ? { ...res, handsFull: hands.names, heldWeapons: hands.weapons } : res;
}

/**
 * Hands (2024): a Somatic component needs a hand to gesture, a Material one a free hand to reach it
 * (the same hand will do). Equipped weapons and shields fill hands (Two-Handed weapons both). A focus
 * held in one of them (a pact weapon, a staff, a Holy Symbol borne on the Shield) frees that hand for
 * the gestures and for a material it replaces; War Caster lets you gesture with your hands full, but a
 * costly component still needs a hand to reach it.
 */
function handsFull(c: Character, items: Record<string, ItemDef>, _verbal: boolean, somatic: boolean, res: ComponentCheck): { names: string[]; weapons: { id: string; name: string }[] } | undefined {
  const m = res.material;
  if (!somatic && !m) return undefined;
  const defOf = (i: Item) => (i.itemId ? items[i.itemId] : undefined) ?? (i.baseItemId ? items[i.baseItemId] : undefined);
  // In hand: an equipped Shield (strapped on), weapons marked "in hand", and the focus in hand.
  const held = (c.inventory ?? []).filter(
    (i) => i.quantity > 0 && ((i.equipped && defOf(i)?.category === 'shield') || (i.inHand && (!!defOf(i)?.weapon || !!i.pact)) || i.id === c.focusItemId),
  );
  const used = held.reduce((n, i) => n + (defOf(i)?.weapon?.properties.some((p) => /^two-handed/i.test(p)) ? 2 : 1), 0);
  if (used < 2) return undefined;
  const emblem = (c.inventory ?? []).some((i) => i.quantity > 0 && /holy symbol.*emblem|emblem.*holy symbol/i.test(i.name));
  // A focus in hand: the item that covered the material, a pact weapon, a weapon a feature makes a focus, or the Shield with an emblem.
  const focusInHand =
    (m?.by?.kind === 'focus' && held.some((i) => i.name === m.by!.name)) ||
    held.some((i) => !!i.pact || (i.id === c.focusItemId && !!focusClasses(i, defOf(i)))) ||
    (featureFoci(c.features).weapon.length > 0 && held.length > 0) ||
    (emblem && held.some((i) => defOf(i)?.category === 'shield'));
  // A feature-made weapon focus only counts for a weapon in hand.
  const warCaster = c.features.some((f) => /^war caster\b/i.test(f.name));
  const somaticOk = !somatic || warCaster || focusInHand;
  // A material the focus replaces is fine with the focus hand; anything else needs a hand to reach it.
  const materialOk = !m || m.missing || (focusInHand && !m.gp) || m.by?.kind === 'feature';
  if (somaticOk && materialOk) return undefined;
  return { names: held.map((i) => i.name), weapons: held.filter((i) => i.inHand).map((i) => ({ id: i.id, name: i.name })) };
}

function materialPart(c: Character, spell: Spell, def: SpellDef | undefined, items: Record<string, ItemDef>, opts: { pick?: string }, out: ComponentCheck, text: string | undefined): ComponentCheck {
  if (!text) return out;
  const mat = materialCost(text);
  // A feature that casts it without material components (trait spells, Scion of the Outer Planes).
  const source = spell.from ? c.features.find((f) => f.name === spell.from) : undefined;
  if (source && /\b(no|without)\b[^.]{0,30}\bmaterial components?\b/i.test(source.description ?? '')) return { ...out, exempt: 'feature' };
  const inv = (c.inventory ?? []).filter((i) => i.quantity > 0);
  const defOf = (i: Item) => (i.itemId ? items[i.itemId] : undefined);
  const exactId = componentItemId(text);
  const result: NonNullable<ComponentCheck['material']> = { text, gp: mat.gp, consumed: mat.consumed, missing: false };

  if (mat.gp) {
    // A component with a cost: the item itself, worth enough (several diamonds may add up).
    const noun = materialNoun(text);
    // A weapon or ammunition worth a few coins (Booming Blade): any one you carry.
    const kindFits = (i: Item) => {
      const d = defOf(i) ?? (i.baseItemId ? items[i.baseItemId] : undefined);
      return (/\bweapon/.test(noun) && (!!d?.weapon || !!i.pact)) || (/\bammunition/.test(noun) && d?.category === 'ammunition');
    };
    const fits = inv.filter((i) => i.itemId === exactId || kindFits(i) || sameThing(noun, nounOf(i.name)));
    // A hand-made item with no price is worth what the catalogue's item of that name costs (a Holy Symbol: 5 GP).
    const price = (i: Item) => {
      const own = itemValue(i, defOf(i));
      if (own > 0 || i.itemId) return own;
      const n = nounOf(i.name);
      return Object.values(items).find((d) => d.category !== 'component' && (d.cost ?? 0) > 0 && nounOf(d.name) === n)?.cost ?? 0;
    };
    let need = mat.gp;
    const use: { itemId: string; name: string; count: number; gp?: number }[] = [];
    // An amount held by value is worth exactly that (50 GP of dust is no 100 GP component).
    const worthOf = (i: Item) => (i.gpAmount !== undefined ? i.gpAmount : i.itemId === exactId || kindFits(i) ? Math.max(price(i), mat.gp!) : price(i));
    // One item worth enough: the cheapest such (a 1,000 GP diamond does for Revivify, but a 300 GP one goes first).
    const enough = fits.filter((i) => worthOf(i) >= mat.gp!).sort((a, b) => worthOf(a) - worthOf(b));
    const single = enough.find((i) => i.id === opts.pick) ?? enough[0];
    const options = enough.length > 1 ? enough.map((i) => ({ itemId: i.id, name: i.name, gp: worthOf(i) })) : undefined;
    const order = single ? [single] : fits.sort((a, b) => worthOf(b) - worthOf(a));
    for (const i of order) {
      const each = worthOf(i);
      if (each <= 0) continue;
      if (i.gpAmount !== undefined) {
        // Take just what the spell needs from the pile.
        const take = Math.min(need, i.gpAmount);
        use.push({ itemId: i.id, name: i.name, count: 1, gp: take });
        need -= take;
        if (need <= 0) break;
        continue;
      }
      const count = Math.min(i.quantity, Math.ceil(need / each));
      use.push({ itemId: i.id, name: i.name, count });
      need -= count * each;
      if (need <= 0) break;
    }
    if (need > 0) return { ...out, material: { ...result, missing: true } };
    return { ...out, material: { ...result, by: { kind: 'item', name: use.map((u) => u.name).join(', ') }, use: mat.consumed ? use : undefined, options } };
  }

  // No cost: the item itself, a Component Pouch, or a focus the spell's class can use.
  const own = inv.find((i) => i.itemId === exactId);
  if (own) return { ...out, material: { ...result, by: { kind: 'item', name: own.name } } };
  const pouch = inv.find((i) => /component pouch/i.test(i.name) || i.itemId === 'component-pouch');
  if (pouch) return { ...out, material: { ...result, by: { kind: 'pouch', name: pouch.name } } };
  const classes = spell.classId ? [spell.classId] : (c.classes ?? []).map((x) => x.classId);
  // The focus in hand first; another one that fits the spell's class if it doesn't (no rule limits how many you own).
  const byHand = [...inv].sort((a, b) => Number(b.id === c.focusItemId) - Number(a.id === c.focusItemId));
  const focus = byHand.find((i) => focusClasses(i, defOf(i))?.some((k) => classes.includes(k)));
  if (focus) return { ...out, material: { ...result, by: { kind: 'focus', name: focus.name } } };
  const foci = featureFoci(c.features);
  const weapon = foci.weapon.length ? inv.find((i) => !!i.pact || !!defOf(i)?.weapon || defOf(i)?.category === 'shield' || (!!i.baseItemId && !!items[i.baseItemId]?.weapon)) : undefined;
  if (weapon) return { ...out, material: { ...result, by: { kind: 'focus', name: weapon.name } } };
  const worn = foci.armor.length ? inv.find((i) => i.equipped && defOf(i)?.category === 'armor') : undefined;
  if (worn) return { ...out, material: { ...result, by: { kind: 'focus', name: worn.name } } };
  if (foci.granted.length) return { ...out, material: { ...result, by: { kind: 'feature', name: foci.granted[0].name } } };
  return { ...out, material: { ...result, missing: true } };
}

/** The problems to show before casting (none = cast freely). */
export function componentProblems(check: ComponentCheck): ('silenced' | 'material' | 'hands')[] {
  return [...(check.silenced ? (['silenced'] as const) : []), ...(check.material?.missing ? (['material'] as const) : []), ...(check.handsFull ? (['hands'] as const) : [])];
}

/** Use up the consumed components the check found. */
export function spendComponents(c: Character, check: ComponentCheck): Character {
  const use = check.material?.use;
  if (!use?.length) return c;
  let inventory = (c.inventory ?? [])
    .map((i) => {
      const u = use.find((x) => x.itemId === i.id);
      return u && u.gp === undefined ? { ...i, quantity: i.quantity - u.count } : i;
    })
    .filter((i) => i.quantity > 0 || !use.some((x) => x.itemId === i.id && x.gp === undefined));
  for (const u of use) if (u.gp !== undefined) inventory = spendWorth(inventory, u.itemId, u.gp);
  return { ...c, inventory, updatedAt: Date.now() };
}
