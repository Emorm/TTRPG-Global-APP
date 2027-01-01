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

/** An amount: a number, or a range the player picks from ("1 to 5", "1+", "up to 3"). */
const NUM = '(?:up to (?:\\d+|one|two|three|four|five|six)|\\d+ to \\d+|\\d+\\+|a|an|one|two|three|four|five|six|\\d+)';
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

/** "When you spend a FP on Patient Defense": a feature that changes another's spending, not a cost of its own. */
const modifiesOther = (text: string, m: RegExpExecArray) => /^\s+on\s+[A-Z]/.test(text.slice(m.index + m[0].length, m.index + m[0].length + 6)) || /\bwhen you\s*$/i.test(text.slice(Math.max(0, m.index - 12), m.index));

const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

const numberOf = (w: string) => WORDS[w.toLowerCase()] ?? (parseInt(w, 10) || 1);

/** The amount spent, and the most the player may choose to spend (0 = no limit but the pool). */
function amountIn(match: string): { amount: number; upTo?: number } {
  const text = match.replace(/^\w+\s/, '');
  const range = /\b(\d+) to (\d+)\b/.exec(text);
  if (range) return { amount: Number(range[1]), upTo: Number(range[2]) };
  const plus = /\b(\d+)\+/.exec(text);
  if (plus) return { amount: Number(plus[1]), upTo: 0 };
  const upTo = /\bup to (\w+)/i.exec(text);
  if (upTo) return { amount: 1, upTo: numberOf(upTo[1]) };
  const m = new RegExp(`\\b(${NUM})\\b`, 'i').exec(text);
  return { amount: m ? numberOf(m[1]) : 1 };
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
    if (!m || negated(feature.description, m.index) || modifiesOther(feature.description, m)) continue;
    const owner = c.features.find((f) => f !== feature && f.uses && r.owner.test(f.name));
    if (owner) return { featureId: owner.id, ...amountIn(m[0]), owner };
  }
  const g = GENERIC.exec(feature.description);
  const named = (g?.[1] ?? g?.[2])?.toLowerCase().trim();
  if (g && named && !negated(feature.description, g.index) && !modifiesOther(feature.description, g)) {
    // The owner's name without a version tag: "Favored Enemy (Remastered)" pays a "Favored Enemy use".
    const bare = (n: string) => n.toLowerCase().replace(/\s*\([^)]*\)\s*$/, '');
    const owner = c.features.find((f) => f !== feature && f.uses && named.startsWith(f.name.toLowerCase())) ?? c.features.find((f) => f !== feature && f.uses && bare(f.name).length > 2 && named.startsWith(bare(f.name)));
    if (owner) return { featureId: owner.id, ...amountIn(g[0]), owner };
  }
  return undefined;
}

/**
 * Features that give a pool back when used ("you can regain all expended Focus Points": Uncanny
 * Metabolism). Returns the character with that pool refilled, or unchanged.
 */
export function refillOnUse(c: Character, feature: Feature): Character {
  const text = feature.description ?? '';
  const m = /\bregain(?:s)? all (?:expended |spent |of your )?(focus points|ki points|sorcery points|superiority dice|psionic energy dice)\b/i.exec(text);
  // "regain one expended Psionic Energy Die" (Psionic Recovery, 2014 Psi Warrior): one back.
  const one = m ? undefined : /\bregain(?:s)? one (?:expended |spent )?(focus point|ki point|sorcery point|superiority die|psionic energy die)\b/i.exec(text);
  const what = m?.[1] ?? one?.[1];
  if (!what) return c;
  const r = RESOURCES.find((x) => x.spend.test(`spend 1 ${what}`));
  const owner = r && c.features.find((f) => f !== feature && f.uses && r.owner.test(f.name));
  if (!owner?.uses || owner.uses.used === 0) return c;
  const used = m ? 0 : owner.uses.used - 1;
  return { ...c, features: c.features.map((f) => (f === owner ? { ...f, uses: { ...owner.uses!, used } } : f)), updatedAt: Date.now() };
}

/** A refill that happens when you roll Initiative: the feature, the pool it fills, and the points before and after. */
export interface InitiativeRefill {
  feature: Feature;
  owner: Feature;
  from: number;
  to: number;
  /** It spends the feature's own use (Persistent Rage: once per Long Rest). */
  spendsOwn?: boolean;
}

/**
 * What a feature gives back when you roll Initiative, if anything: Perfect Focus (2024, "regain Focus
 * Points until you have 4": 3 or fewer go up to 4), Perfect Self (2014, "with no ki points left,
 * you regain 4") and Evergreen Wild Shape (Archdruid: one Wild Shape use when none are left). Never past the pool's maximum. Undefined when it gives nothing now.
 */
/**
 * `manual`: the player taps the feature's button. Persistent Rage (2024: all Rage uses back, once per
 * Long Rest) goes by itself only with no Rage left, and by the button whenever some are spent.
 */
export function initiativeRefill(c: Character, feature: Feature, manual = false): InitiativeRefill | undefined {
  const rule = initiativeRefillRule(feature);
  if (!rule) return undefined;
  const { m, fromEmpty, plus, all, once } = rule;
  if (once && (!feature.uses || usesLeft(feature) < 1)) return undefined;
  const owner = poolOwner(c, feature, m[1]);
  if (!owner?.uses) return undefined;
  const from = usesLeft(owner);
  if (fromEmpty && from > 0 && !(manual && once)) return undefined;
  const to = all ? owner.uses.max : Math.min(owner.uses.max, plus ? from + 1 : Math.max(from, numberOf(m[2])));
  return to > from ? { feature, owner, from, to, ...(once ? { spendsOwn: true } : {}) } : undefined;
}

/** The feature that holds a pool named in text: a known resource ("Superiority Dice") or a feature by name ("Arcane Shot"). */
function poolOwner(c: Pick<Character, 'features'>, feature: Feature, named: string): Feature | undefined {
  const r = RESOURCES.find((x) => x.spend.test(`spend 1 ${named}`));
  const byResource = r && c.features.find((f) => f !== feature && f.uses && r.owner.test(f.name));
  if (byResource) return byResource;
  const name = named.toLowerCase().trim();
  // By name ("Arcane Shot"), or a pool that says it holds them (the playtest Cavalier's Superiority Dice sit in Unwavering Mark).
  return c.features.find((f) => f !== feature && f.uses && f.name.toLowerCase() === name) ?? c.features.find((f) => f !== feature && f.uses && f.description.toLowerCase().includes(`you have four ${name}`));
}

/** Give the points of a refill (Perfect Focus) back: the pool ends with `to` points left. */
export function applyRefill(c: Character, r: Pick<InitiativeRefill, 'owner' | 'to'> & Partial<Pick<InitiativeRefill, 'feature' | 'spendsOwn'>>): Character {
  const own = r.spendsOwn ? r.feature?.id : undefined;
  return {
    ...c,
    features: c.features.map((x) =>
      x.id === r.owner.id && x.uses ? { ...x, uses: { ...x.uses, used: Math.max(0, x.uses.max - r.to) } } : x.id === own && x.uses ? { ...x, uses: { ...x.uses, used: Math.min(x.uses.max, x.uses.used + 1) } } : x,
    ),
    updatedAt: Date.now(),
  };
}

/**
 * The feature's text gives points back when you roll Initiative (Perfect Focus), whether or not it would
 * now. `fromEmpty`: only with none left (Relentless 2014, Tireless Spirit); `plus`: one more each time
 * (Ever-Ready Shot: "you regain one expended use of Arcane Shot").
 */
export function initiativeRefillRule(feature: Pick<Feature, 'description'>): { m: RegExpExecArray; fromEmpty: boolean; plus?: boolean; all?: boolean; once?: boolean } | undefined {
  const text = feature.description ?? '';
  // Persistent Rage (2024): "you can regain all expended uses of Rage", then not again until a Long Rest.
  const allBack = /\bwhen you roll initiative, you can regain all expended (?:uses of (?:your )?(rage)|(rage) uses)\b/i.exec(text);
  if (allBack) {
    const m = Object.assign([allBack[0], allBack[1] ?? allBack[2], 'all'], { index: allBack.index, input: allBack.input }) as unknown as RegExpExecArray;
    return { m, fromEmpty: true, all: true, once: true };
  }
  const upTo = /\bregain(?:s)? (focus points|ki points)(?: \w+)? until you have (\d+|four)\b/i.exec(text);
  if (upTo) return { m: upTo, fromEmpty: false };
  // Superior Inspiration (2024 Bard 18): "you regain expended Bardic Inspiration uses until you have two".
  const bardic = /\bregain(?:s)? expended (bardic inspiration) uses until you have (\d+|two)\b/i.exec(text);
  if (bardic) return { m: bardic, fromEmpty: false };
  // Evergreen Wild Shape (Archdruid): "with no Wild Shape uses left, you regain one"; Relentless (2014):
  // "with no Superiority Dice left"; Tireless Spirit, Legion of One, Ever-Ready Shot (2014) the same way.
  const empty = /\bwith no ([a-z][\w'’ ]+?)(?: uses)?(?: left)?, you regain (\d+|four|one)\b/i.exec(text);
  if (empty) return { m: empty, fromEmpty: true };
  const plus = /\bwhen you roll initiative, you regain (one) expended use of (?:your )?([a-z][\w'’ ]+?)[.,;]/i.exec(text);
  if (!plus) return undefined;
  // Keep m[1] the pool's name and m[2] the amount, like the other rules.
  const m = Object.assign([plus[0], plus[2], plus[1]], { index: plus.index, input: plus.input }) as unknown as RegExpExecArray;
  return { m, fromEmpty: false, plus: true };
}

/** Roll Initiative: every refill that applies (Perfect Focus), with the character after them. */
export function onInitiative(c: Character): { character: Character; refills: InitiativeRefill[] } {
  let character = c;
  const refills: InitiativeRefill[] = [];
  for (const f of c.features) {
    const r = initiativeRefill(character, character.features.find((x) => x.id === f.id) ?? f);
    if (!r) continue;
    refills.push(r);
    character = applyRefill(character, r);
  }
  return { character, refills };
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
export function spendFeature(c: Character, feature: Feature, amount?: number): Character | undefined {
  const cost = featureCost(c, feature);
  // A feature with its own uses and a cost pays both (Hand of Ultimate Mercy: once per Long Rest and 5 FP).
  if (cost && feature.uses && cost.featureId !== feature.id) {
    const own = spendUses(c, feature.id, 1);
    return own ? spendUses(own, cost.featureId, costAmount(cost, amount)) : undefined;
  }
  if (cost) return spendUses(c, cost.featureId, costAmount(cost, amount));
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

/** The most a variable cost may spend ("1 to 5 Sorcery Points"; "1+" is up to what is left). */
export function costMax(cost: FeatureCost & { owner: Feature }): number {
  if (cost.upTo === undefined) return cost.amount;
  const left = usesLeft(cost.owner);
  return cost.upTo ? Math.min(cost.upTo, left) : left;
}

/** The amount a variable cost spends for the player's pick (the fixed amount otherwise). */
export function costAmount(cost: FeatureCost & { owner: Feature }, pick?: number): number {
  if (cost.upTo === undefined || pick === undefined) return cost.amount;
  return Math.max(cost.amount, Math.min(pick, costMax(cost)));
}

/**
 * Features paid with a spell slot ("take a Reaction and spend a spell slot", "expend a level 1+ spell
 * slot"): the lowest slot level allowed, or undefined. Not for spells, nor for "instead of a slot".
 */
export function slotCost(feature: Pick<Feature, 'description' | 'cost' | 'uses'>): number | undefined {
  if (feature.cost || feature.uses) return undefined;
  const m = /\b(?:ex|s)pend(?:s|ing)? (?:a|one) (?:level (\d)\+ )?spell slot\b/i.exec(feature.description);
  if (!m || negated(feature.description, m.index)) return undefined;
  return m[1] ? Number(m[1]) : 1;
}

/** Pay with the lowest free spell slot of at least `min` (Song of Defense); undefined when none is left. */
export function spendSlotFor(c: Character, min: number): { character: Character; level: number } | undefined {
  const option = castOptions(c, min)[0];
  const character = option ? spendSlot(c, option) : undefined;
  return option && character ? { character, level: option.level } : undefined;
}
