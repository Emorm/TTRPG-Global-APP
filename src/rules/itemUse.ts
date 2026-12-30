/**
 * Using up an item: drinking a potion (healing, Giant Strength, Heroism…) or studying a Manual or
 * Tome (a permanent +2 to a score). Using spends one of the stack.
 */
import { proficiencyBonus } from './abilities';
import { roll, type Rng } from './dice';
import { startEffect, type EffectBody } from './effects';
import { removeItem, upsertItem } from './inventory';
import type { Ability, ActiveEffect, Character, DamageType, Item } from './types';
import { heal, setTempHp } from './vitals';
import type { RuleSet } from './modules';

export interface ItemUse {
  /** Hit Points regained (dice). */
  heal?: string;
  /** Temporary Hit Points ('pb': the user's Proficiency Bonus). */
  temp?: number | 'pb';
  /** An effect that starts, with how long it lasts as text. */
  effect?: EffectBody & { duration: string };
  /** A permanent increase to a score (Manuals and Tomes), up to `max`. */
  boost?: { ability: Ability; amount: number; max: number };
}

const EVERY_DAMAGE: DamageType[] = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
const giant = (str: number): ItemUse => ({ effect: { setScores: { str }, duration: '1 hour' } });
const book = (ability: Ability): ItemUse => ({ boost: { ability, amount: 2, max: 30 } });

/** What using each item does, by content id (2014 copies share the id with "-2014"). */
const USES: Record<string, ItemUse> = {
  // Chef's treats (cooking): Temporary Hit Points equal to your Proficiency Bonus.
  'chefs-treat': { temp: 'pb' },
  // Food: eating one just uses it up.
  rations: {},
  'rations-2014': {},
  'potion-of-healing': { heal: '2d4+2' },
  'potion-of-healing-greater': { heal: '4d4+4' },
  'potion-of-healing-superior': { heal: '8d4+8' },
  'potion-of-healing-supreme': { heal: '10d4+20' },
  'potion-of-giant-strength-hill': giant(21),
  'potion-of-giant-strength-frost': giant(23),
  'potion-of-giant-strength-stone': giant(23),
  'potion-of-giant-strength-fire': giant(25),
  'potion-of-giant-strength-cloud': giant(27),
  'potion-of-giant-strength-storm': giant(29),
  'potion-of-heroism': { temp: 10, effect: { mods: [{ target: 'attack', value: '1d4' }, { target: 'save', value: '1d4' }], duration: '1 hour' } },
  'potion-of-invulnerability': { effect: { resistances: EVERY_DAMAGE, duration: '1 minute' } },
  'potion-of-resistance': { effect: { notes: ['resistanceType'], duration: '1 hour' } },
  'potion-of-speed': { effect: { mods: [{ target: 'ac', value: 2 }], notes: ['hasteSpeed', 'hasteAction'], duration: '1 minute' } },
  'potion-of-flying': { effect: { notes: ['flySpeed'], duration: '1 hour' } },
  'potion-of-climbing': { effect: { mods: [{ target: 'check', value: 0, skill: 'athletics', advantage: true }], notes: ['climbSpeed'], duration: '1 hour' } },
  'potion-of-invisibility': { effect: { mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['invisibleEnds'], duration: '1 hour' } },
  'potion-of-greater-invisibility': { effect: { mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['attackersDisadvantage'], duration: '1 hour' } },
  'potion-of-growth': {
    effect: {
      mods: [
        { target: 'check', value: 0, ability: 'str', advantage: true },
        { target: 'save', value: 0, ability: 'str', advantage: true },
        { target: 'damage', value: '1d4' },
      ],
      notes: ['enlarged'],
      duration: '10 minutes',
    },
  },
  'potion-of-water-breathing': { effect: { notes: ['waterBreathing'], duration: '24 hours', lasts: 'untilEnded' } },
  'manual-of-bodily-health': book('con'),
  'manual-of-gainful-exercise': book('str'),
  'manual-of-quickness-of-action': book('dex'),
  'tome-of-clear-thought': book('int'),
  'tome-of-leadership-and-influence': book('cha'),
  'tome-of-understanding': book('wis'),
};

export function itemUse(itemId: string | undefined): ItemUse | undefined {
  if (!itemId) return undefined;
  return USES[itemId] ?? USES[itemId.replace(/-2014$/, '')];
}

export interface UseResult {
  character: Character;
  healed?: number;
  temp?: number;
  effect?: string;
  boost?: { ability: Ability; to: number };
}

/** Use one of `item` (it must have a use). Returns undefined when it has none. */
export function consumeItem(c: Character, item: Item, rules: RuleSet, rng?: Rng): UseResult | undefined {
  const use = itemUse(item.itemId);
  if (!use) return undefined;
  let ch = item.quantity > 1 ? upsertItem(c, { ...item, quantity: item.quantity - 1 }) : removeItem(c, item.id);
  const out: UseResult = { character: ch };
  if (use.heal) {
    out.healed = roll(use.heal, rng).total;
    ch = heal(ch, out.healed, rules).character;
  }
  if (use.temp) {
    out.temp = use.temp === 'pb' ? proficiencyBonus(ch.level) : use.temp;
    ch = setTempHp(ch, Math.max(ch.hp.temp, out.temp)).character;
  }
  if (use.effect) {
    const { duration, ...body } = use.effect;
    const e: ActiveEffect = { id: `item:${item.itemId}`, name: item.name, source: item.name, duration, ...body };
    ch = startEffect(ch, e);
    out.effect = item.name;
  }
  if (use.boost) {
    const { ability, amount, max } = use.boost;
    const have = ch.scoreBoosts?.[ability] ?? 0;
    // The cap is on the score itself: the boost stops once the base score plus boosts reach the max.
    const natural = c.abilities[ability] - (c.itemEffects?.abilities[ability] ?? 0) + have;
    const add = Math.max(0, Math.min(amount, max - natural));
    ch = { ...ch, scoreBoosts: { ...ch.scoreBoosts, [ability]: have + add } };
    out.boost = { ability, to: natural + add };
  }
  out.character = ch;
  return out;
}
