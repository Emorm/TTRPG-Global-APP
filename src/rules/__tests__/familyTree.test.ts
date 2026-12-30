import { describe, expect, it } from 'vitest';

import { OCEAN_ABYSS_TREE } from '../../content/oceanAbyssGods';
import { dashes, relatives, segmentLit, treeSegments, treeSize } from '../familyTree';

const { gods, unions } = OCEAN_ABYSS_TREE;

describe('family tree of the gods', () => {
  it('places every god and every union member', () => {
    const ids = new Set(gods.map((g) => g.id));
    expect(gods.length).toBe(46);
    for (const u of unions) for (const id of [u.a, ...(u.b ? [u.b] : []), ...u.kids]) expect(ids.has(id), id).toBe(true);
    const spots = new Set(gods.map((g) => `${g.col},${g.row}`));
    expect(spots.size).toBe(gods.length);
  });

  it('draws only straight lines, and not Kimerin under Zeamaloth', () => {
    const segs = treeSegments(gods, unions);
    for (const s of segs) expect(s.x1 === s.x2 || s.y1 === s.y2).toBe(true);
    expect(segs.some((s) => s.ids.includes('zea') && s.ids.includes('kim'))).toBe(false);
    const { width, height } = treeSize(gods);
    for (const s of segs) for (const v of [s.x1, s.x2]) expect(v).toBeLessThanOrEqual(width);
    for (const s of segs) for (const v of [s.y1, s.y2]) expect(v).toBeLessThanOrEqual(height);
  });

  it('knows each god’s family, Kimerin included', () => {
    expect(relatives(unions, 'sot')).toMatchObject({ parents: ['cie', 'hel'], spouses: ['ael'], children: ['oss', 'ket', 'ilm'] });
    expect(relatives(unions, 'kim').parents).toEqual(['zea']);
    expect(relatives(unions, 'tal').forged).toBe(true);
    expect(relatives(unions, 'zea').spouses).toEqual(['ohr', 'aru']);
  });

  it('lights the lines between the picked god and their family', () => {
    const segs = treeSegments(gods, unions);
    const f = relatives(unions, 'tyn');
    const fam = new Set(['tyn', ...f.parents, ...f.spouses, ...f.children]);
    const lit = segs.filter((s) => segmentLit(s, 'tyn', fam));
    expect(lit.length).toBeGreaterThan(0);
    expect(lit.every((s) => s.ids.includes('tyn'))).toBe(true);
  });

  it('cuts dashed lines into short pieces', () => {
    const parts = dashes({ x1: 0, y1: 0, x2: 0, y2: 100, ids: [] });
    expect(parts.length).toBe(10);
    expect(parts[0].y2).toBe(6);
  });
});
