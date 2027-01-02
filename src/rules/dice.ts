/**
 * Dice expressions: "d20", "1d20+5", "2d6 + 1d4 - 1", "4d6kh3" (keep highest 3), "2d20kl1" (keep lowest 1).
 * The random source is injectable so rolls are testable.
 */

export type Rng = () => number; // returns [0, 1)

export interface DiceTerm {
  kind: 'dice';
  sign: 1 | -1;
  count: number;
  sides: number;
  keep?: { mode: 'kh' | 'kl'; count: number };
}
export interface ConstantTerm {
  kind: 'const';
  sign: 1 | -1;
  value: number;
}
export type Term = DiceTerm | ConstantTerm;

export interface TermResult {
  term: Term;
  /** Every die rolled, in order. Empty for constants. */
  rolls: number[];
  /** Indexes into `rolls` that count toward the total. */
  kept: number[];
  subtotal: number;
}

export interface RollResult {
  expression: string;
  terms: TermResult[];
  total: number;
}

export class DiceParseError extends Error {}

const MAX_DICE = 100;
const MAX_SIDES = 1000;
const TERM_RE = /^(\d*)d(\d+)(?:(kh|kl)(\d+))?$|^(\d+)$/i;

export function parseDice(expression: string): Term[] {
  const src = expression.replace(/\s+/g, '').toLowerCase();
  if (!src) throw new DiceParseError('empty');
  const parts = src.match(/[+-]?[^+-]+/g);
  if (!parts || parts.join('') !== src) throw new DiceParseError(`invalid: ${expression}`);

  return parts.map((part) => {
    const sign: 1 | -1 = part.startsWith('-') ? -1 : 1;
    const body = part.replace(/^[+-]/, '');
    const m = TERM_RE.exec(body);
    if (!m) throw new DiceParseError(`invalid term: ${part}`);
    if (m[5] !== undefined) return { kind: 'const', sign, value: Number(m[5]) };

    const count = m[1] === '' ? 1 : Number(m[1]);
    const sides = Number(m[2]);
    if (count < 1 || count > MAX_DICE) throw new DiceParseError(`dice count out of range: ${part}`);
    if (sides < 2 || sides > MAX_SIDES) throw new DiceParseError(`die size out of range: ${part}`);
    const term: DiceTerm = { kind: 'dice', sign, count, sides };
    if (m[3]) {
      const keepCount = Number(m[4]);
      if (keepCount < 1 || keepCount > count) throw new DiceParseError(`keep out of range: ${part}`);
      term.keep = { mode: m[3] as 'kh' | 'kl', count: keepCount };
    }
    return term;
  });
}

export function rollDie(sides: number, rng: Rng = Math.random): number {
  return Math.floor(rng() * sides) + 1;
}

export function roll(expression: string, rng: Rng = Math.random): RollResult {
  const terms = parseDice(expression).map((term): TermResult => {
    if (term.kind === 'const') {
      return { term, rolls: [], kept: [], subtotal: term.sign * term.value };
    }
    const rolls = Array.from({ length: term.count }, () => rollDie(term.sides, rng));
    let kept = rolls.map((_, i) => i);
    if (term.keep) {
      const order = [...kept].sort((a, b) => (term.keep!.mode === 'kh' ? rolls[b] - rolls[a] : rolls[a] - rolls[b]));
      kept = order.slice(0, term.keep.count).sort((a, b) => a - b);
    }
    const sum = kept.reduce((s, i) => s + rolls[i], 0);
    return { term, rolls, kept, subtotal: term.sign * sum };
  });
  return { expression, terms, total: terms.reduce((s, t) => s + t.subtotal, 0) };
}

export type D20Mode = 'normal' | 'advantage' | 'disadvantage';

/** A D20 Test with a flat modifier, e.g. an attack roll or a saving throw. */
export function rollD20(modifier: number, mode: D20Mode = 'normal', rng: Rng = Math.random, extraDice: string[] = []): RollResult {
  const die = mode === 'advantage' ? '2d20kh1' : mode === 'disadvantage' ? '2d20kl1' : '1d20';
  const mod = modifier === 0 ? '' : modifier > 0 ? `+${modifier}` : `${modifier}`;
  // Bless, Guidance and the like add their dice to the roll; Bane and Reduce take theirs away ('-1d4').
  return roll(die + extraDice.map((d) => (d.startsWith('-') ? d : `+${d}`)).join('') + mod, rng);
}

/** The natural d20 that counted (for crit / fumble highlighting), if the roll has a d20 term. */
export function naturalD20(result: RollResult): number | undefined {
  const t = result.terms.find((x) => x.term.kind === 'dice' && x.term.sides === 20);
  return t && t.kept.length === 1 ? t.rolls[t.kept[0]] : undefined;
}

/** The dice on the dice tray: how many of each die, by number of sides. */
export type DicePool = Partial<Record<number, number>>;

/** Turn a dice tray into an expression, biggest die first: { 20: 1, 6: 2 }, +3 → "1d20+2d6+3". Empty → "". */
export function poolExpression(pool: DicePool, modifier = 0): string {
  const dice = Object.entries(pool)
    .map(([sides, count]) => [Number(sides), count ?? 0] as const)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[0] - a[0])
    .map(([sides, count]) => `${count}d${sides}`);
  if (dice.length === 0) return '';
  const mod = modifier > 0 ? `+${modifier}` : modifier < 0 ? `${modifier}` : '';
  return dice.join('+') + mod;
}
