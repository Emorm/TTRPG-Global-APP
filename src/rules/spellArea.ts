/**
 * Spell areas on a battle map of 5-foot squares (D&D 2024): which squares a Cone, Cube, Line, Sphere,
 * Cylinder or Emanation covers, from where it starts and which way it is aimed.
 *
 * Rules used: a square counts when at least half of it is covered (Dungeon Master's Guide); a Sphere or
 * Cylinder is centred on a corner where squares meet; Cone, Cube, Line and Emanation leave out the
 * caster's own square. Two table methods for Cones aimed straight are offered besides the book's corner
 * start: starting in the middle of your side (left and right match) and the quick 1, 2, 3 count
 * (each row one square wider). Emanations count diagonals as one square.
 */

export type AreaShape = 'cone' | 'cube' | 'line' | 'sphere' | 'cylinder' | 'emanation';
export const AREA_SHAPES: AreaShape[] = ['cone', 'cube', 'line', 'sphere', 'cylinder', 'emanation'];

export interface SpellArea {
  shape: AreaShape;
  /** Feet: a Cone's or Line's length, a Cube's side, a Sphere's or Cylinder's radius, an Emanation's distance. */
  size: number;
  /** A Line's width in feet (usually 5). */
  width?: number;
  /** A Cylinder's height in feet. */
  height?: number;
}

const SHAPE_WORD = '(sphere|cylinder|cone|cube|emanation|line)';

/** The area in a spell's range and text ("Self (15-foot cone)", "a 20-foot-radius Sphere", "100-foot-long, 5-foot-wide Line"). */
export function spellArea(...texts: (string | undefined)[]): SpellArea | undefined {
  for (const text of texts) {
    if (!text) continue;
    // "20-foot-radius, 40-foot-high Cylinder"
    const cyl = /(\d+)-foot-radius,?\s*(\d+)-foot-(?:high|tall)\s+cylinder/i.exec(text);
    if (cyl) return { shape: 'cylinder', size: +cyl[1], height: +cyl[2] };
    // "100-foot-long, 5-foot-wide Line", "5-foot-wide, 60-foot Line", "60-foot, 10-foot-wide line"
    const line =
      /(\d+)-foot(?:-long)?,?\s*(\d+)-foot-wide\s+line/i.exec(text) ?? (/(\d+)-foot-wide,?\s*(\d+)-foot(?:-long)?\s+line/i.exec(text) as RegExpExecArray | null);
    if (line) {
      const wideFirst = /^\d+-foot-wide/i.test(line[0]);
      return { shape: 'line', size: wideFirst ? +line[2] : +line[1], width: wideFirst ? +line[1] : +line[2] };
    }
    const any = new RegExp(`(\\d+)-foot(?:-radius|-long)?\\s+${SHAPE_WORD}\\b`, 'i').exec(text);
    if (any) {
      const shape = any[2].toLowerCase() as AreaShape;
      return { shape, size: +any[1], ...(shape === 'line' ? { width: 5 } : {}) };
    }
  }
  return undefined;
}

/** The eight aiming directions: left, up, down, right, then the diagonals. */
export const DIRECTIONS: [number, number][] = [
  [-1, 0],
  [0, -1],
  [0, 1],
  [1, 0],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];

export type ConeStart = 'even' | 'half' | 'quick';

export interface AreaPlacement {
  shape: AreaShape;
  /** Size in feet, as in SpellArea. */
  size: number;
  /** Line width in feet (5 if not given). */
  width?: number;
  /** Index into DIRECTIONS (Cone, Cube, Line). */
  dir: number;
  /** Which side an even-width row leans to when aimed straight: 1 or -1. */
  lean: 1 | -1;
  /** How a Cone aimed straight starts (diagonal Cones always start at your corner). */
  cone: ConeStart;
  /** Your square. */
  you: [number, number];
  /** A Sphere's or Cylinder's centre: a corner between squares. */
  centre: [number, number];
}

const round = (s: AreaShape) => s === 'sphere' || s === 'cylinder';

/** The share (0–1) of square (x, y) where `inside` holds, sampled 30 × 30. */
function share(x: number, y: number, inside: (px: number, py: number) => boolean): number {
  let n = 0;
  for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) if (inside(x + (i + 0.5) / 30, y + (j + 0.5) / 30)) n++;
  return n / 900;
}

/** A Cone as a triangle: its start point and a test for points inside. */
export function coneShape(p: AreaPlacement, squares: number): { points: [number, number][]; has: (x: number, y: number) => boolean } {
  const [a, b] = DIRECTIONS[p.dir];
  const h = Math.hypot(a, b);
  const u = [a / h, b / h];
  const v = [-u[1], u[0]];
  const side = (a && b) || p.cone !== 'half' ? 0 : p.lean / 2;
  const start: [number, number] = [p.you[0] + 0.5 + a / 2 + (a ? 0 : side), p.you[1] + 0.5 + b / 2 + (b ? 0 : side)];
  const at = (d: number, w: number): [number, number] => [start[0] + u[0] * d + v[0] * w, start[1] + u[1] * d + v[1] * w];
  return {
    points: [start, at(squares, squares / 2), at(squares, -squares / 2)],
    has: (x, y) => {
      const px = x - start[0];
      const py = y - start[1];
      const d = px * u[0] + py * u[1];
      return d >= 0 && d <= squares && Math.abs(px * v[0] + py * v[1]) <= d / 2 + 1e-9;
    },
  };
}

/** Whether square (x, y) is in the area. */
export function inArea(p: AreaPlacement, x: number, y: number): boolean {
  const n = p.size / 5;
  const dx = x - p.you[0];
  const dy = y - p.you[1];
  const [a, b] = DIRECTIONS[p.dir];
  if (p.shape === 'emanation') return Math.max(Math.abs(dx), Math.abs(dy)) <= n && !!(dx || dy);
  if (round(p.shape)) return share(x, y, (px, py) => Math.hypot(px - p.centre[0], py - p.centre[1]) <= n) >= 0.5;
  if (p.shape === 'cone' && p.cone !== 'quick') return share(x, y, coneShape(p, n).has) >= 0.49;
  const lineW = Math.max(1, Math.round((p.width ?? 5) / 5));
  if (a && b) {
    const i = dx * a - 1;
    const j = dy * b - 1;
    if (i < 0 || j < 0) return false;
    if (p.shape === 'cone') return i + j < n;
    if (p.shape === 'cube') return i < n && j < n;
    return Math.abs(i - j) < lineW && Math.max(i, j) < n;
  }
  const forward = dx * a + dy * b;
  const across = a ? dy : dx;
  if (forward < 1 || forward > n) return false;
  const w = p.shape === 'cone' ? forward : p.shape === 'cube' ? n : lineW;
  const lo = w % 2 ? -(w - 1) / 2 : p.lean > 0 ? 1 - w / 2 : -w / 2;
  return across >= lo && across < lo + w;
}

/** Every square of a `size` × `size` map: true where the area is. */
export function areaGrid(p: AreaPlacement, size: number): boolean[][] {
  return Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => inArea(p, x, y)));
}

/** Squares across the map an area needs to be seen whole (a Sphere of 20-foot radius: 8). */
export function areaSquares(area: Pick<SpellArea, 'shape' | 'size'>): number {
  const n = area.size / 5;
  return round(area.shape) || area.shape === 'emanation' ? 2 * n + 1 : n + 1;
}
