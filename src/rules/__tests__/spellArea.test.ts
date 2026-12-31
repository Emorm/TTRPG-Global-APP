import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { areaGrid, inArea, spellArea, type AreaPlacement } from '../spellArea';

const count = (g: boolean[][]) => g.flat().filter(Boolean).length;
const place = (p: Partial<AreaPlacement>): AreaPlacement => ({ shape: 'cone', size: 15, dir: 1, lean: 1, cone: 'even', you: [12, 12], centre: [12, 12], ...p });

describe('reading a spell area', () => {
  it('reads each phrasing', () => {
    expect(spellArea('Self (15-foot cone)')).toEqual({ shape: 'cone', size: 15 });
    expect(spellArea('150 feet', 'A bright streak ... in a 20-foot-radius Sphere centred on that point')).toEqual({ shape: 'sphere', size: 20 });
    expect(spellArea('A 100-foot-long, 5-foot-wide line of lightning')).toEqual({ shape: 'line', size: 100, width: 5 });
    expect(spellArea('a 60-foot-long, 10-foot-wide Line of wind')).toEqual({ shape: 'line', size: 60, width: 10 });
    expect(spellArea('a 5-foot-wide, 60-foot Line')).toEqual({ shape: 'line', size: 60, width: 5 });
    expect(spellArea('a 20-foot-radius, 40-foot-high Cylinder')).toEqual({ shape: 'cylinder', size: 20, height: 40 });
    expect(spellArea('creatures in a 30-foot Emanation')).toEqual({ shape: 'emanation', size: 30 });
    expect(spellArea('one creature you can see')).toBeUndefined();
  });

  it('finds the area of the well-known spells in the library', () => {
    const lib = buildLibrary(BUILT_IN_PACKS);
    const of = (id: string) => {
      const d = lib.spells[id]!;
      return spellArea(d.range, d.text);
    };
    expect(of('burning-hands')).toEqual({ shape: 'cone', size: 15 });
    expect(of('fireball')).toEqual({ shape: 'sphere', size: 20 });
    expect(of('thunderwave')).toEqual({ shape: 'cube', size: 15 });
    expect(of('lightning-bolt')).toMatchObject({ shape: 'line', size: 100 });
    expect(of('holy-nova')).toEqual({ shape: 'emanation', size: 30 });
    expect(of('spirit-guardians')).toMatchObject({ shape: 'emanation', size: 15 });
  });
});

describe('squares an area covers', () => {
  it('Cube 15 ft: 9 squares, none of them yours', () => {
    const p = place({ shape: 'cube' });
    expect(count(areaGrid(p, 25))).toBe(9);
    expect(inArea(p, 12, 12)).toBe(false);
  });

  it('Emanation 15 ft: a 7 × 7 block around you, less your square', () => {
    expect(count(areaGrid(place({ shape: 'emanation' }), 25))).toBe(48);
  });

  it('Line 100 × 5 ft aimed right: 20 squares in a row', () => {
    const g = areaGrid(place({ shape: 'line', size: 100, dir: 3, you: [0, 12] }), 25);
    expect(count(g)).toBe(20);
    expect(g[12].slice(1, 21).every(Boolean)).toBe(true);
  });

  it('a 10-foot-wide Line is two squares wide', () => {
    expect(count(areaGrid(place({ shape: 'line', size: 30, width: 10, dir: 1 }), 25))).toBe(12);
  });

  it('Cone 15 ft, quick count: rows of 1, 2 and 3 squares', () => {
    expect(count(areaGrid(place({ cone: 'quick' }), 25))).toBe(6);
  });

  it('Cone started in the middle of your side is the same to the left and the right', () => {
    const g = areaGrid(place({ cone: 'even', you: [12, 12] }), 25);
    for (const row of g) expect(row.join()).toBe([...row].reverse().join());
    expect(count(g)).toBeGreaterThan(0);
  });

  it('a Sphere is the same in all four quarters around its corner', () => {
    const g = areaGrid(place({ shape: 'sphere', size: 20, centre: [12, 12] }), 24);
    expect(count(g) % 4).toBe(0);
    expect(g[11][11] && g[12][12] && g[11][12] && g[12][11]).toBe(true);
    // A 20-foot radius reaches 4 squares each way from the centre.
    expect(g[11][8]).toBe(true);
    expect(g[11][7]).toBe(false);
  });

  it('a diagonal Cone starts at your corner and leaves your square out', () => {
    const p = place({ dir: 7 });
    expect(inArea(p, 12, 12)).toBe(false);
    expect(inArea(p, 13, 13)).toBe(true);
    expect(inArea(p, 11, 11)).toBe(false);
  });
});
