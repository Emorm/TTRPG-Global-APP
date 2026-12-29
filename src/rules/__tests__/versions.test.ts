import { describe, expect, it } from 'vitest';

import { isOlderSource, newerVersion, otherVersionOf, versionBase } from '../versions';

describe('versions', () => {
  it('strips version tags', () => {
    expect(versionBase('Bless (2014)')).toBe('bless');
    expect(versionBase('Psionic Blast (UA 2014)')).toBe('psionic blast');
    expect(versionBase('Hunter’s Mark')).toBe('hunter’s mark');
    expect(isOlderSource('xge2014')).toBe(true);
    expect(isOlderSource('phb2024')).toBe(false);
  });

  it('finds the 2024 version and versions you already have', () => {
    const all = {
      bless: { id: 'bless', name: 'Bless', source: 'srd' },
      'bless-2014': { id: 'bless-2014', name: 'Bless (2014)', source: 'phb2014' },
    };
    expect(newerVersion(all['bless-2014'], all)?.id).toBe('bless');
    expect(newerVersion(all.bless, all)).toBeUndefined();
    expect(otherVersionOf(all['bless-2014'], [{ id: 'bless', name: 'Bless' }])?.name).toBe('Bless');
    expect(otherVersionOf(all.bless, [{ id: 'bless', name: 'Bless' }])).toBeUndefined();
    expect(otherVersionOf(all.bless, [{ name: 'Bless' }])).toBeUndefined();
  });
});
