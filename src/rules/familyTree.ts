/**
 * Lays out a family tree on a grid, as boxes joined by straight lines: a spouse line between two
 * partners, and a line from a couple (or a single parent) down to a bar over their children.
 * Pure geometry, so the tree screen only draws it and the numbers can be tested.
 */

export interface TreeNode {
  id: string;
  col: number;
  row: number;
}

export interface TreeUnion {
  a: string;
  b?: string;
  kids: string[];
  /** Made, not born (drawn dashed). */
  forged?: boolean;
  /** Where between the generations the line to the children splits (0–1, default ½). */
  split?: number;
  /** Counted as family but not drawn (a child shown apart, like Kimerin and the Hist). */
  hidden?: boolean;
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Everyone this line joins. */
  ids: string[];
  spouse?: boolean;
  forged?: boolean;
}

export const BOX_W = 144;
export const BOX_H = 58;
const COL_W = 162;
const ROW_H = 200;
const LEFT = 60;
const TOP = 70;

export const boxX = (col: number) => LEFT + (col + 1) * COL_W;
export const boxY = (row: number) => TOP + row * ROW_H;
/** Centre of a column. */
const cx = (col: number) => boxX(col) + BOX_W / 2;

export function treeSegments(nodes: TreeNode[], unions: TreeUnion[]): Segment[] {
  const by = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const out: Segment[] = [];
  for (const u of unions) {
    const A = by[u.a];
    const B = u.b ? by[u.b] : undefined;
    if (!A || u.hidden) continue;
    let ux: number;
    let uy: number;
    if (B) {
      const [l, r] = A.col < B.col ? [A, B] : [B, A];
      const my = boxY(A.row) + BOX_H / 2;
      out.push({ x1: boxX(l.col) + BOX_W, y1: my, x2: boxX(r.col), y2: my, ids: [u.a, u.b!], spouse: true });
      ux = (cx(l.col) + cx(r.col)) / 2;
      uy = my;
    } else {
      ux = cx(A.col);
      uy = boxY(A.row) + BOX_H;
    }
    const kids = u.kids.map((k) => by[k]).filter((k): k is TreeNode => !!k);
    if (!kids.length) continue;
    const ky = boxY(kids[0].row);
    const bar = ky - (ROW_H - BOX_H) * (u.split ?? 0.5);
    const ids = [u.a, ...(u.b ? [u.b] : []), ...u.kids];
    const xs = kids.map((k) => cx(k.col));
    const forged = u.forged || undefined;
    out.push({ x1: ux, y1: uy, x2: ux, y2: bar, ids, forged });
    const lo = Math.min(ux, ...xs);
    const hi = Math.max(ux, ...xs);
    if (hi > lo) out.push({ x1: lo, y1: bar, x2: hi, y2: bar, ids, forged });
    kids.forEach((k, i) => out.push({ x1: xs[i], y1: bar, x2: xs[i], y2: ky, ids: [...(u.b ? [u.a, u.b] : [u.a]), k.id], forged }));
  }
  return out;
}

/** Parents, spouses and children of one member. */
export function relatives(unions: TreeUnion[], id: string): { parents: string[]; spouses: string[]; children: string[]; forged: boolean } {
  const parents: string[] = [];
  const spouses: string[] = [];
  const children: string[] = [];
  let forged = false;
  for (const u of unions) {
    const pair = [u.a, u.b].filter((x): x is string => !!x);
    if (u.kids.includes(id)) {
      parents.push(...pair.filter((p) => !parents.includes(p)));
      forged ||= !!u.forged;
    }
    if (pair.includes(id)) {
      const other = pair.find((x) => x !== id);
      if (other && !spouses.includes(other)) spouses.push(other);
      children.push(...u.kids.filter((k) => !children.includes(k)));
    }
  }
  return { parents, spouses, children, forged };
}

/** A line lights up when it joins the picked member to one of their family. */
export function segmentLit(s: Segment, picked: string, family: Set<string>): boolean {
  return s.ids.includes(picked) && s.ids.some((x) => x !== picked && family.has(x));
}

/** The whole tree's size. */
export function treeSize(nodes: TreeNode[]): { width: number; height: number } {
  const maxCol = Math.max(...nodes.map((n) => n.col));
  const maxRow = Math.max(...nodes.map((n) => n.row));
  return { width: boxX(maxCol) + BOX_W + 50, height: boxY(maxRow) + BOX_H + 40 };
}

/** Cut a line into dashes (6 on, 5 off), for lines drawn dashed. */
export function dashes(s: Segment, on = 6, off = 5): Segment[] {
  const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
  if (!len) return [s];
  const out: Segment[] = [];
  for (let d = 0; d < len; d += on + off) {
    const e = Math.min(len, d + on);
    out.push({ ...s, x1: s.x1 + ((s.x2 - s.x1) * d) / len, y1: s.y1 + ((s.y2 - s.y1) * d) / len, x2: s.x1 + ((s.x2 - s.x1) * e) / len, y2: s.y1 + ((s.y2 - s.y1) * e) / len });
  }
  return out;
}
