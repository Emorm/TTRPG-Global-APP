/**
 * Using up an item: drinking a potion (healing, Giant Strength, Heroism…) or studying a Manual or
 * Tome (a permanent +2 to a score). Using spends one of the stack.
 */
import { pbOf } from './abilities';
import { roll, type Rng } from './dice';
import { startEffect, type EffectBody } from './effects';
import { removeItem, upsertItem } from './inventory';
import type { Ability, ActiveEffect, Character, Condition, DamageType, Item } from './types';
import { heal, setTempHp } from './vitals';
import { activationEffect } from './itemLines';
import { REDUCE_MODS } from './spellEffects';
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
  /** One spent spell slot of this level or lower comes back (the highest spent one): Potion of Mana. */
  slot?: number;
  /** Conditions it ends on you. */
  cures?: Condition[];
  /** It removes every Exhaustion level (Potion of Vitality). */
  exhaustion?: boolean;
}

const EVERY_DAMAGE: DamageType[] = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
const giant = (str: number): ItemUse => ({ effect: { setScores: { str }, duration: '1 hour' } });
const book = (ability: Ability): ItemUse => ({ boost: { ability, amount: 2, max: 30 } });
/** A potion that gives a spell's effect for a while (no Concentration): shown as a timed effect. */
const spellLike = (duration: string): ItemUse => ({ effect: { notes: ['itemSpellLike'], duration } });
const troll = (hp: number): ItemUse => ({ heal: String(hp), effect: { notes: ['itemRegen'], duration: '1 minute' } });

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
  // The drinker picks the type on the effect (the potion's type, as the GM says).
  'potion-of-resistance': { effect: { pickResistance: EVERY_DAMAGE, notes: ['resistanceType'], duration: '1 hour' } },
  'potion-of-speed': { effect: { mods: [{ target: 'ac', value: 2 }], notes: ['hasteSpeed', 'hasteAction'], duration: '1 minute' } },
  // 2024: a Fly Speed equal to your Speed (the 2014 potion: 60 feet).
  'potion-of-flying': { effect: { notes: ['flyWalk'], duration: '1 hour' } },
  'potion-of-flying-2014': { effect: { notes: ['flySpeed'], duration: '1 hour' } },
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
  // Gear you use up.
  antitoxin: { effect: { mods: [{ target: 'save', value: 0, advantage: true, vs: 'poisoned' }], duration: '1 hour' } },
  perfume: { effect: { mods: [{ target: 'check', value: 0, skill: 'persuasion', advantage: true }], duration: '1 hour' } },
  'basic-poison': { effect: { mods: [{ target: 'damage', value: '1d4', damageType: 'poison', weapon: 'any' }], duration: '1 minute' } },
  paper: {},
  parchment: {},
  feed: {},
  'vehicle-fuel': {},
  'bead-of-nourishment': {},
  'bead-of-refreshment': {},
  'evergreen-fertilizer': {},
  // More potions and oils.
  'elixir-of-health': { cures: ['blinded', 'deafened', 'paralyzed', 'poisoned'] },
  'flask-of-the-titans': { effect: { maxHp: 30, duration: '1 hour' } },
  'oil-of-etherealness': { effect: { notes: ['itemEthereal'], duration: '1 hour' } },
  'oil-of-sharpness': { effect: { mods: [{ target: 'attack', value: 3, weapon: 'melee' }, { target: 'damage', value: 3, weapon: 'melee' }], duration: '1 hour' } },
  'oil-of-slipperiness': { effect: { notes: ['itemFreedom'], duration: '8 hours' } },
  'perfume-of-bewitching': { effect: { mods: [{ target: 'check', value: 0, skill: 'deception', advantage: true }, { target: 'check', value: 0, skill: 'persuasion', advantage: true }], duration: '1 hour' } },
  'philter-of-love': { effect: { notes: ['itemCharmed'], duration: '1 hour' } },
  'potion-of-clairvoyance': spellLike('10 minutes'),
  'potion-of-comprehension': spellLike('1 hour'),
  // The Reduce effect of Enlarge/Reduce.
  'potion-of-diminution': { effect: { size: 'Small', mods: REDUCE_MODS, notes: ['itemReduced'], duration: '1d4 hours' } },
  'potion-of-gaseous-form': { effect: { notes: ['itemGaseous'], duration: '1 hour' } },
  'potion-of-mana': { slot: 1 },
  'potion-of-mana-greater': { slot: 3 },
  'potion-of-mana-superior': { slot: 5 },
  'potion-of-pugilism': { effect: { mods: [{ target: 'damage', value: '1d6', damageType: 'force', weapons: ['Unarmed Strike'] }], duration: '10 minutes' } },
  'potion-of-rejuvenation': { heal: '3d4+3', slot: 1 },
  'potion-of-rejuvenation-greater': { heal: '6d4+6', slot: 3 },
  'potion-of-rejuvenation-superior': { heal: '9d4+9', slot: 5 },
  'potion-of-tirelessness': { effect: { notes: ['itemNoSleep'], duration: '24 hours', lasts: 'untilEnded' } },
  'potion-of-vitality': { exhaustion: true, cures: ['poisoned'], effect: { notes: ['itemHitDiceMax'], duration: '24 hours', lasts: 'untilEnded' } },
  'trolls-blood-elixir': troll(2),
  'trolls-blood-elixir-greater': troll(4),
  'trolls-blood-elixir-superior': troll(6),
  'trolls-blood-elixir-supreme': troll(8),
  // 2014 and setting books: potions, antidotes and one-use medals.
  'blood-of-the-lycanthrope-antidote': {},
  'mummy-rot-antidote': {},
  'thessaltoxin-antidote': {},
  'pressure-capsule': { effect: { notes: ['waterBreathing'], duration: '1 hour' } },
  'potion-of-advantage': { effect: { notes: ['itemAdvantageOnce'], duration: '1 hour' } },
  'potion-of-aqueous-form': { effect: { mods: [{ target: 'save', value: 0, ability: ['str', 'dex', 'con'], advantage: true }], notes: ['itemAqueous', 'itemSwimWalk'], duration: '10 minutes' } },
  'potion-of-dragons-majesty': { effect: { notes: ['itemDragon'], duration: '1 hour' } },
  'potion-of-giant-size': { effect: { setScores: { str: 25 }, size: 'Huge', notes: ['itemGiant'], duration: '24 hours', lasts: 'untilEnded' } },
  'potion-of-maximum-power': { effect: { notes: ['itemMaxPower'], duration: '1 minute' } },
  'potion-of-polychromy': { effect: { mods: [{ target: 'check', value: 0, skill: 'stealth', advantage: true }], duration: '1 hour' } },
  'potion-of-possibility': { effect: { notes: ['itemPossibility'], duration: '8 hours', lasts: 'untilEnded' } },
  'potion-of-psionic-fortitude': { effect: { mods: [{ target: 'save', value: 0, advantage: true, vs: 'charmed' }], duration: '1 hour' } },
  'potion-of-watchful-rest': { effect: { notes: ['itemNoSleep'], duration: '8 hours', lasts: 'untilEnded' } },
  'medal-of-muscle': { effect: { mods: [{ target: 'check', value: 0, ability: 'str', advantage: true }, { target: 'save', value: 0, ability: 'str', advantage: true }], duration: '1 hour' } },
  'medal-of-wit': { effect: { mods: [{ target: 'check', value: 0, ability: 'int', advantage: true }, { target: 'save', value: 0, ability: 'int', advantage: true }], duration: '1 hour' } },
  'medal-of-the-maze': { effect: { mods: [{ target: 'check', value: 0, ability: 'wis', advantage: true }], duration: '1 hour' } },
  'medal-of-the-conch': { effect: { notes: ['itemSwimWalk'], duration: '1 hour' } },
  'medal-of-the-wetlands': { effect: { notes: ['itemNoDifficult'], duration: '1 hour' } },
  'moodmark-paint': { effect: { duration: '8 hours', lasts: 'untilEnded' } },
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
  /** The spell slot level that came back. */
  slot?: number;
  /** Conditions ended, and Exhaustion levels removed. */
  cured?: Condition[];
  exhaustion?: number;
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
    out.temp = use.temp === 'pb' ? pbOf(ch) : use.temp;
    ch = setTempHp(ch, out.temp).character;
  }
  if (use.effect) {
    const { duration, ...body } = use.effect;
    // What depends on the drinker (Potion of Speed: Speed doubled), the same hook as worn items' activations.
    const extra = activationEffect({ id: item.itemId! }, ch);
    const mods = [...(body.mods ?? []), ...(extra?.mods ?? [])];
    const notes = [...new Set([...(body.notes ?? []), ...(extra?.notes ?? [])])];
    const e: ActiveEffect = { id: `item:${item.itemId}`, name: item.name, source: item.name, duration, ...body, ...extra, ...(mods.length ? { mods } : {}), ...(notes.length ? { notes } : {}) };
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
  if (use.slot) {
    for (let lvl = use.slot; lvl >= 1; lvl--) {
      if ((ch.slotsUsed[lvl - 1] ?? 0) > 0) {
        ch = { ...ch, slotsUsed: ch.slotsUsed.map((n, i) => (i === lvl - 1 ? n - 1 : n)) };
        out.slot = lvl;
        break;
      }
    }
  }
  if (use.cures?.length) {
    const cured = ch.conditions.filter((x) => use.cures!.includes(x));
    if (cured.length) out.cured = cured;
    ch = { ...ch, conditions: ch.conditions.filter((x) => !use.cures!.includes(x)) };
  }
  if (use.exhaustion && ch.exhaustion > 0) {
    out.exhaustion = ch.exhaustion;
    ch = { ...ch, exhaustion: 0 };
  }
  out.character = ch;
  return out;
}
