/**
 * Features that spend something: their own uses, points from a pool (Lay on Hands), or another
 * feature's uses (Land's Aid spends a Wild Shape use, Preserve Life a Channel Divinity use, Shadow
 * Arts a Focus Point). The cost comes from the content (Feature.cost) or, failing that, from the
 * feature's text, so homebrew written the usual way works too.
 */
import { parseDice, rollDie, type Rng } from './dice';
import { castOptions, spendSlot } from './spellcasting';
import type { Character, Feature, FeatureCost } from './types';

/** A resource other features spend, and how to recognise its owner and the text that spends it. */
interface Resource {
  /** The feature that holds the uses (matched on its name). */
  owner: RegExp;
  /** Text that spends it; the first number (or number word) in the match is the amount. */
  spend: RegExp;
}

const NUM = '(?:a|an|one|two|three|four|five|six|\\d+)';
const SPEND = '(?:ex|s)pend(?:s|ing)?';

/** Resources found in the 2024 and 2014 classes. Add one here and every feature naming it can spend it. */
export const RESOURCES: Resource[] = [
  { owner: /^wild shape\b/i, spend: new RegExp(`${SPEND} ${NUM} (?:use[s]? of (?:your )?)?wild shape(?: uses?)?`, 'i') },
  { owner: /^channel divinity\b/i, spend: new RegExp(`${SPEND} ${NUM} (?:use[s]? of (?:your )?channel divinity|channel divinity(?: uses?)?)`, 'i') },
  { owner: /^(?:monk's focus|focus|ki)\b/i, spend: new RegExp(`${SPEND} ${NUM} (?:(?:focus|ki)(?: points?)?|fp)\\b`, 'i') },
  { owner: /^(?:font of magic|sorcery points)\b/i, spend: new RegExp(`${SPEND} ${NUM} sorcery points?`, 'i') },
  { owner: /^(?:combat superiority|superiority dice)\b/i, spend: new RegExp(`${SPEND} ${NUM} (?:more )?superiority di(?:e|ce)`, 'i') },
  { owner: /^psionic power\b/i, spend: new RegExp(`${SPEND} ${NUM} (?:more )?psionic energy di(?:e|ce)`, 'i') },
  { owner: /^psi points\b/i, spend: new RegExp(`${SPEND} ${NUM} psi points?`, 'i') },
  { owner: /^bardic inspiration\b/i, spend: new RegExp(`${SPEND} ${NUM} (?:uses? of (?:your )?bardic inspiration|bardic inspiration(?: uses?| di(?:e|ce))?)`, 'i') },
  { owner: /^rage\b/i, spend: new RegExp(`${SPEND} ${NUM} (?:uses? of (?:your )?rage|rage uses?)`, 'i') },
];

/**
 * Any other "expend a use of your Second Wind" or "spend one Runic Empowerment use": the feature is
 * found by its name, so homebrew written the same way spends correctly too.
 */
const GENERIC = new RegExp(`(?:[Ee]xpend|[Ss]pend)(?:s|ing)? ${NUM} (?:uses? of (?:your |the )?([A-Z][\\w'’ -]{2,40})|([A-Z][\\w'’ -]{2,40}?) uses?\\b)`);

/** "instead of expending a Superiority Die", "without spending Ki": the text says it costs nothing. */
const negated = (text: string, at: number) => /(?:instead of|without|rather than|no need to)\s*$/i.test(text.slice(Math.max(0, at - 20), at));

const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

function amountIn(match: string): number {
  const m = new RegExp(`\\b(${NUM})\\b`, 'i').exec(match.replace(/^\w+\s/, ''));
  if (!m) return 1;
  const w = m[1].toLowerCase();
  return WORDS[w] ?? (parseInt(w, 10) || 1);
}

/**
 * What using this feature spends from another feature, if anything. A feature with its own uses
 * pays with those, so only features without uses get a cost from their text.
 */
export function featureCost(c: Pick<Character, 'features'>, feature: Feature): (FeatureCost & { owner: Feature }) | undefined {
  if (feature.cost) {
    const owner = c.features.find((f) => f.id === feature.cost!.featureId);
    return owner?.uses ? { ...feature.cost, owner } : undefined;
  }
  if (feature.uses) return undefined;
  for (const r of RESOURCES) {
    if (r.owner.test(feature.name)) continue;
    const m = r.spend.exec(feature.description);
    if (!m || negated(feature.description, m.index)) continue;
    const owner = c.features.find((f) => f !== feature && f.uses && r.owner.test(f.name));
    if (owner) return { featureId: owner.id, amount: amountIn(m[0]), owner };
  }
  const g = GENERIC.exec(feature.description);
  const named = (g?.[1] ?? g?.[2])?.toLowerCase().trim();
  if (g && named && !negated(feature.description, g.index)) {
    const owner = c.features.find((f) => f !== feature && f.uses && named.startsWith(f.name.toLowerCase()));
    if (owner) return { featureId: owner.id, amount: amountIn(g[0]), owner };
  }
  return undefined;
}

/** Uses or points left. */
export const usesLeft = (f: Feature): number => (f.uses ? Math.max(0, f.uses.max - f.uses.used) : 0);

/** Spend `amount` uses of a feature; undefined when there aren't enough. */
export function spendUses(c: Character, featureId: string, amount: number): Character | undefined {
  const f = c.features.find((x) => x.id === featureId);
  if (!f?.uses || amount <= 0 || usesLeft(f) < amount) return undefined;
  return { ...c, features: c.features.map((x) => (x === f ? { ...x, uses: { ...f.uses!, used: f.uses!.used + amount } } : x)), updatedAt: Date.now() };
}

/** Use a feature that spends another's uses (Land's Aid → Wild Shape). Undefined when none are left. */
export function spendFeature(c: Character, feature: Feature): Character | undefined {
  const cost = featureCost(c, feature);
  if (cost) return spendUses(c, cost.featureId, cost.amount);
  return feature.uses ? spendUses(c, feature.id, 1) : undefined;
}

/** Pay a feature's cost with a spell slot instead (Wild Companion): the lowest free slot it allows. */
export function spendFeatureWithSlot(c: Character, feature: Feature): Character | undefined {
  const min = feature.cost?.orSlot;
  if (!min) return undefined;
  const option = castOptions(c, min)[0];
  return option ? spendSlot(c, option) : undefined;
}

/** Large counts (Lay on Hands, Sorcery Points at high level) read better as a number than as pips. */
export const showsAsPool = (f: Feature): boolean => !!f.uses && (!!f.uses.pool || f.uses.max > 12);

/**
 * Spend points from a pool. For healing yourself (Lay on Hands) only what can heal is spent: the
 * points stop at your missing Hit Points. Returns the character and the points spent.
 */
export function spendPool(c: Character, featureId: string, amount: number, healSelf = false): { character: Character; spent: number } | undefined {
  const want = healSelf ? Math.min(amount, Math.max(0, c.hp.max - c.hp.current)) : amount;
  const character = spendUses(c, featureId, want);
  return character ? { character, spent: want } : undefined;
}

/**
 * Spend `count` dice from a dice pool (Healing Light, Balm of the Summer Court) and roll them: the
 * die comes from the feature's roll ('1d6'). Undefined when there aren't enough.
 */
export function rollPoolDice(c: Character, feature: Feature, count: number, rng: Rng = Math.random): { character: Character; total: number; dice: number[]; expression: string } | undefined {
  const die = feature.roll ? parseDice(feature.roll.dice.replace(/\s+/g, '')).find((t) => t.kind === 'dice') : undefined;
  if (!die || die.kind !== 'dice') return undefined;
  const character = spendUses(c, feature.id, count);
  if (!character) return undefined;
  const dice = Array.from({ length: count * die.count }, () => rollDie(die.sides, rng));
  return { character, total: dice.reduce((a, b) => a + b, 0), dice, expression: `${count * die.count}d${die.sides}` };
}
