/**
 * Feats the engine reads while it works out numbers: Hit Point Dice (Boon of Bountiful Health, the
 * 2014 Durable), Temporary Hit Points (Bountiful Health), Concentration (Boon of the Iron Mind), the
 * Prone condition (Prone Fighting), spell damage dice (Elemental Adept, Clearcasting) and damage you
 * take (Heavy Armor Master, Shield Master, Stagger and Sway, Cloudy Escape). Kept apart from feats.ts
 * (the feature card's lines and buttons) so vitals, spell math and the d20 tests can import it
 * without an import cycle.
 */
import { abilityModifier, pbOf } from './abilities';
import type { DamageReaction } from './damageReactions';
import type { Ability, ActiveEffect, Character, DamageType, Feature } from './types';

/** "Durable (2014)" → 'durable'; "Strike of the Giants (UA 2014)" → 'strike-of-the-giants'. */
export function featKey(name: string): string {
  return name
    .replace(/\s*\((?:2014|UA[^)]*)\)/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** A feat on the sheet (not a class feature or species trait with the same name). */
export const isFeat = (f: Pick<Feature, 'origin'>): boolean => f.origin === 'feat';

/** The 2014 or playtest printing of a feat. */
export const isLegacyFeat = (f: Pick<Feature, 'name'>): boolean => /\((?:2014|UA[^)]*)\)/.test(f.name);

/** The character's feat with this key (either printing unless `legacy` says which). */
export function featNamed(c: Pick<Character, 'features'>, key: string, legacy?: boolean): Feature | undefined {
  return c.features.find((f) => isFeat(f) && featKey(f.name) === key && (legacy === undefined || isLegacyFeat(f) === legacy));
}

/** What the player picked for one of a feat's choices (`ability`, `element`…), from the build. */
export function featPicks(c: Pick<Character, 'build'>, f: Pick<Feature, 'id'>, choiceId: string): string[] {
  if (!f.id.startsWith('b:')) return [];
  return c.build?.choices?.[`${f.id.slice(2)}/${choiceId}`] ?? [];
}

const ABILITIES: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

/** The score a half-feat raised (its 'ability' pick), or undefined when not picked. */
export function raisedAbility(c: Pick<Character, 'build'>, f: Pick<Feature, 'id'>): Ability | undefined {
  const p = featPicks(c, f, 'ability')[0];
  return p && (ABILITIES as string[]).includes(p) ? (p as Ability) : undefined;
}

// ---- Concentration, Prone, Temporary Hit Points ----

/** Boon of the Iron Mind: damage never calls for a Concentration save. */
export const featKeepsConcentration = (c: Pick<Character, 'features'>): boolean => !!featNamed(c, 'boon-of-the-iron-mind');

/** Prone Fighting: being Prone gives your attack rolls no Disadvantage. */
export const featProneFighting = (c: Pick<Character, 'features'>): boolean => !!featNamed(c, 'prone-fighting');

/** Boon of Bountiful Health: 5 more Temporary Hit Points whenever you gain some. */
export const featTempHpBonus = (c: Pick<Character, 'features'>): number => (featNamed(c, 'boon-of-bountiful-health') ? 5 : 0);

// ---- Spell slots ----

/**
 * Spell slots after feats: the 2014 Boon of High Magic adds one level 9 slot when the table already
 * gives you one. Takes and returns the slot maxima (index 0 = level 1).
 */
export function featSlots(c: Partial<Pick<Character, 'features'>>, slots: number[]): number[] {
  if (!c.features || !(slots[8] > 0) || !featNamed({ features: c.features }, 'boon-of-high-magic')) return slots;
  return slots.map((n, i) => (i === 8 ? n + 1 : n));
}

// ---- Hit Point Dice ----

/**
 * A Hit Point Die rolled to heal, after feats: Boon of Bountiful Health counts the die's maximum; the
 * 2014 Durable makes the total at least twice the CON modifier (minimum 2).
 */
export function featHitDie(c: Pick<Character, 'features' | 'abilities'>, roll: number, sides: number): { roll: number; min: number } {
  const r = featNamed(c, 'boon-of-bountiful-health') ? sides : roll;
  const min = featNamed(c, 'durable', true) ? Math.max(2, 2 * abilityModifier(c.abilities.con)) : 0;
  return { roll: r, min };
}

// ---- Spell damage dice ----

/** Damage types whose 1s count as 2s on your spell damage dice (Elemental Adept picks, Clearcasting: Force). */
export function featSpellMinDie(c: Pick<Character, 'features' | 'build'>, type: string | undefined): { min: number; label: string } | undefined {
  if (!type) return undefined;
  const t = type.toLowerCase();
  for (const f of c.features) {
    if (!isFeat(f)) continue;
    const key = featKey(f.name);
    if (key === 'elemental-adept' && featPicks(c, f, 'element').some((x) => x.toLowerCase() === t)) return { min: 2, label: f.name };
    if (key === 'clearcasting' && t === 'force') return { min: 2, label: f.name };
  }
  return undefined;
}

// ---- Damage you take ----

/** Switches the damage box offers for feats. */
export function featDamageReactions(c: Pick<Character, 'features' | 'level'> & Partial<Pick<Character, 'itemEffects' | 'abilities'>>): DamageReaction[] {
  const out: DamageReaction[] = [];
  const pb = pbOf({ level: c.level, itemEffects: c.itemEffects });
  for (const f of c.features) {
    if (!isFeat(f)) continue;
    const key = featKey(f.name);
    const legacy = isLegacyFeat(f);
    // Heavy Armor Master: Bludgeoning, Piercing and Slashing from each attack reduced by PB (2014: by 3, nonmagical).
    if (key === 'heavy-armor-master' && c.itemEffects?.armor === 'heavy') out.push({ id: f.id, name: f.name, kind: 'reduce', amount: legacy ? 3 : pb });
    // Shield Master: a made DEX save for half damage deals none while you hold a Shield (your Reaction).
    if (key === 'shield-master' && c.itemEffects?.shield) out.push({ id: `${f.id}:save`, name: f.name, kind: 'none' });
    // Stagger and Sway: damage you take drops by your DEX modifier (at least 1).
    if (key === 'stagger-and-sway') out.push({ id: f.id, name: f.name, kind: 'reduce', amount: Math.max(1, abilityModifier(c.abilities?.dex ?? 10)) });
    // Guile of the Cloud Giant's Cloudy Escape: Resistance to the hit's damage.
    if (key === 'guile-of-the-cloud-giant' || key === 'guile-of-the-cloud-giant-revised') out.push({ id: f.id, name: f.name, kind: 'halve' });
  }
  return out;
}

// ---- Effect switches ----

type Body = Omit<ActiveEffect, 'id' | 'name' | 'source' | 'spellId' | 'concentration'>;
const notes = (...n: string[]) => n as Body['notes'];
const ALL: DamageType[] = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
const allBut = (...x: DamageType[]): DamageType[] => ALL.filter((t) => !x.includes(t));
/** The Dodge action: attacks against you have Disadvantage, DEX saves have Advantage. */
const DODGE: Body = { mods: [{ target: 'save', value: 0, ability: 'dex', advantage: true }], notes: notes('attackersDisadvantage') };

/** Switchable feats by featKey (merged into the feature effects in effects.ts). */
export const FEAT_EFFECTS: Record<string, (x: { c: Character; legacy: boolean }) => Body | undefined> = {
  // Reaction when a melee attack hits you: + PB to AC until the start of your next turn (2014: against that attack).
  'defensive-duelist': () => ({ mods: [{ target: 'ac', value: 'pb' }] }),
  // Invisible as a Bonus Action in Dim Light or Darkness; the 2024 boon adds Resistance there.
  'boon-of-the-night-spirit': ({ legacy }) => ({ mods: [{ target: 'attack', value: 0, advantage: true }], notes: notes('invisibleEnds', 'attackersDisadvantage'), ...(legacy ? {} : { resistances: allBut('psychic', 'radiant') }) }),
  'boon-of-desperate-resilience': () => ({ resistances: allBut('force'), notes: notes('bloodiedOnly'), lasts: 'untilEnded' }),
  // Sunlight aura: 10 Temporary HP at the start of each of your turns while it shines.
  'boon-of-the-bright-sun': () => ({ tempHp: 10, lasts: 'untilEnded' }),
  // 2014: +1 AC with a melee weapon in each hand. Revenant Blade: a double-bladed scimitar in two hands.
  'dual-wielder': ({ legacy }) => (legacy ? { mods: [{ target: 'ac', value: 1 }], lasts: 'untilEnded' } : undefined),
  'revenant-blade': () => ({ mods: [{ target: 'ac', value: 1 }], lasts: 'untilEnded' }),
  // Playtest Blade Mastery: the parrying stance, +1 AC until the start of your next turn.
  'blade-mastery': () => ({ mods: [{ target: 'ac', value: 1 }] }),
  // The Dodge action as a Reaction or Bonus Action.
  'elusive-brawler': () => DODGE,
  'boon-of-looming-shadows': () => DODGE,
  // 2014 Shield Master: the Shield's +2 to DEX saves against effects that target only you.
  'shield-master': ({ legacy }) => (legacy ? { mods: [{ target: 'save', value: 2, ability: 'dex' }], lasts: 'untilEnded' } : undefined),
  // Advantage on attacks against the creature you grapple.
  grappler: () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], lasts: 'untilEnded' }),
  // Mounted: Advantage on melee attacks against smaller unmounted foes.
  'mounted-combatant': () => ({ mods: [{ target: 'attack', value: 0, advantage: true, weapon: 'melee' }], lasts: 'untilEnded' }),
  // Within 5 feet of an ally: Advantage on STR saves.
  'orders-resilience': () => ({ mods: [{ target: 'save', value: 0, ability: 'str', advantage: true }], lasts: 'untilEnded' }),
  // Playtest Grudge-Bearer: the first round against your sworn foes.
  'grudge-bearer': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }] }),
  // Lords' Alliance Agent, Boon of Bloodshed: Advantage on your next attack roll.
  'lords-alliance-agent': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], endsOnAttack: true }),
  'boon-of-bloodshed': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], endsOnAttack: true }),
  // Shadow Trapper: Advantage against creatures inside your Shroud of Shadows.
  'shadow-trapper': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], lasts: 'untilEnded' }),
  // 2014 Boon of Resilience: nonmagical weapon damage.
  'boon-of-resilience': () => ({ resistances: ['bludgeoning', 'piercing', 'slashing'], notes: notes('nonmagicalOnly'), lasts: 'untilEnded' }),
  // Planar Wanderer: a Resistance picked after each Long Rest.
  'planar-wanderer': () => ({ pickResistance: ['acid', 'cold', 'fire'], lasts: 'long' }),
};

/** The switch of a feat, or undefined (only feats are looked at, never a class feature with the same name). */
export function featEffect(c: Character, f: Pick<Feature, 'name' | 'origin'>): Body | undefined {
  if (!isFeat(f)) return undefined;
  return FEAT_EFFECTS[featKey(f.name)]?.({ c, legacy: isLegacyFeat(f) });
}
