/**
 * Amalgam items: one custom item made by fusing several catalogue items (a returning trident that
 * also commands fish and calls lightning). The result is an ordinary item the owner can edit further.
 *
 * How parts combine: the first weapon or armor gives the item's shape; spells, resistances, notes and
 * charges add up; flat bonuses (AC, saves, Speed…) stack as if worn together; a weapon's "+N", Darkvision
 * and set scores take the best part; rarity is the highest; it needs attunement if any part does.
 */
import { RARITIES, type ItemDef, type ItemEffects } from '../content/types';

const SUMMED = ['ac', 'saves', 'spellAttack', 'spellDc', 'initiative', 'speed', 'pb', 'hpPerLevel', 'healUpcast'] as const;
const BEST = ['bonus', 'darkvision', 'baseAc', 'scoreMax', 'minSpeed', 'deathSaveMin', 'darkvisionPlus'] as const;
const LISTS = ['resistances', 'immunities', 'vulnerabilities', 'conditionImmunities', 'chooseResistance', 'notes', 'mods', 'spellClasses'] as const;
const FLAGS = ['exhaustionImmunity', 'noStrength', 'noStealthPenalty', 'noAmmo', 'hitDiceDouble', 'usedUp'] as const;
/** One part decides these: the first part that has one. */
const FIRST = ['acWhen', 'castingScore', 'damageType', 'makesAmmo', 'shots', 'toggle', 'spellDamage', 'spellMinDie', 'weaponMinDie', 'featureDc', 'damageAbility', 'unarmed', 'paired', 'speciesEffects'] as const;
const MOVES = ['fly', 'swim', 'climb'] as const;

export function mergeEffects(all: ItemEffects[]): ItemEffects | undefined {
  if (!all.length) return undefined;
  const out: ItemEffects = {};
  const o = out as Record<string, unknown>;
  for (const k of SUMMED) {
    const n = all.reduce((sum, e) => sum + (e[k] ?? 0), 0);
    if (n) o[k] = n;
  }
  for (const k of BEST) {
    const vals = all.map((e) => e[k]).filter((v): v is number => typeof v === 'number');
    if (vals.length) o[k] = Math.max(...vals);
  }
  for (const k of LISTS) {
    const vals = [...new Set(all.flatMap((e) => (e[k] ?? []) as unknown[]))];
    if (vals.length) o[k] = vals;
  }
  for (const k of FLAGS) if (all.some((e) => e[k])) o[k] = true;
  for (const k of MOVES) {
    const vals = all.map((e) => e[k]).filter((v) => v !== undefined);
    if (vals.length) o[k] = vals.includes('walk') ? 'walk' : Math.max(...(vals as number[]));
  }
  // One part decides these (a +1 Energy Bow still deals Force damage and makes its own arrows).
  for (const k of FIRST) {
    const v = all.find((e) => e[k] !== undefined)?.[k];
    if (v !== undefined) o[k] = v;
  }
  // Extra healing dice add up (two parts that each add 1d4: '1d4+1d4').
  const healDice = all.map((e) => e.healDice).filter(Boolean);
  if (healDice.length) out.healDice = healDice.join('+');
  // A resistance of the owner's choice: an empty list (any type) on one part leaves every type open.
  if (all.some((e) => e.chooseResistance && !e.chooseResistance.length)) out.chooseResistance = [];
  // A part whose spell bonus works for every class keeps the merged bonus open to every class.
  if (all.some((e) => (e.spellAttack || e.spellDc) && !e.spellClasses)) delete out.spellClasses;
  for (const k of ['setScore', 'scoreBonus'] as const) {
    const merged: Record<string, number> = {};
    for (const e of all)
      for (const [a, v] of Object.entries(e[k] ?? {})) merged[a] = k === 'setScore' ? Math.max(merged[a] ?? 0, v ?? 0) : (merged[a] ?? 0) + (v ?? 0);
    if (Object.keys(merged).length) o[k] = merged;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Fuse `parts` (two or more catalogue items) into one new item called `name`. */
export function amalgamate(parts: ItemDef[], id: string, name: string, source: string): ItemDef {
  const shaped = parts.find((p) => p.weapon || p.armor || p.baseItem) ?? parts[0];
  const rarityRank = (p: ItemDef) => (p.rarity && p.rarity !== 'varies' ? RARITIES.indexOf(p.rarity) : -1);
  const rarest = [...parts].sort((a, b) => rarityRank(b) - rarityRank(a))[0];
  const withCharges = parts.filter((p) => p.charges);
  const spells = [...new Map(parts.flatMap((p) => p.spells ?? []).map((s) => [s.id, s])).values()];
  const effects = mergeEffects(parts.map((p) => p.effects).filter((e): e is ItemEffects => !!e));
  const attunement = parts.find((p) => p.attunement && p.attunement !== true)?.attunement ?? (parts.some((p) => p.attunement) ? true : undefined);
  const text = [`Made from: ${parts.map((p) => p.name).join(', ')}.`, ...parts.map((p) => `${p.name}. ${p.text}`.trim())].join('\n\n');
  const item: ItemDef = {
    id,
    name: name.trim() || parts.map((p) => p.name).join(' + '),
    source,
    category: shaped.category,
    weight: Math.max(0, ...parts.map((p) => p.weight ?? 0)),
    text,
  };
  if (shaped.weapon) item.weapon = shaped.weapon;
  if (shaped.armor) item.armor = shaped.armor;
  if (shaped.baseItem) item.baseItem = shaped.baseItem;
  const slot = parts.find((p) => p.slot)?.slot;
  if (slot) item.slot = slot;
  if (rarest.rarity) item.rarity = rarest.rarity;
  if (attunement) item.attunement = attunement;
  if (withCharges.length) {
    const first = withCharges[0].charges!;
    const regain = withCharges.map((p) => p.charges!.regain).filter(Boolean);
    item.charges = { max: withCharges.reduce((n, p) => n + p.charges!.max, 0), recharge: first.recharge, ...(regain.length ? { regain: regain.join('; ') } : {}) };
  }
  if (spells.length) item.spells = spells;
  if (effects) item.effects = effects;
  if (parts.every((p) => p.consumable)) item.consumable = true;
  return item;
}

/**
 * A name for a custom item made on the sheet: "+1 Frost Brand Maul", "+1 Trident of Fish Command and
 * Lightning". "+N" parts give the prefix, "X of Y" parts the "of Y" ending, the rest go before the base.
 */
export function customItemName(base: ItemDef, magic: ItemDef[]): string {
  let plus = 0;
  const before: string[] = [];
  const of: string[] = [];
  for (const m of magic) {
    const p = /^(?:Weapon|Armor|Shield|Ammunition), \+(\d)/.exec(m.name);
    if (p) {
      plus = Math.max(plus, Number(p[1]));
      continue;
    }
    const name = m.name.replace(/\s*\(2014\)$/, '');
    const o = / of (?:the )?(.+)$/.exec(name);
    if (o) of.push(o[1]);
    else if (!name.toLowerCase().includes(base.name.toLowerCase())) before.push(name);
  }
  return [plus ? `+${plus}` : '', ...before, base.name, of.length ? `of ${of.join(' and ')}` : ''].filter(Boolean).join(' ');
}
