import { describe, expect, it } from 'vitest';

import { isOlderSource, newerVersion, otherVersionOf, versionBase, withVersionTag } from '../versions';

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

describe('version tags', () => {
  it('tags 2014 and playtest names once', () => {
    expect(withVersionTag('Oath of Conquest', 'xge2014')).toBe('Oath of Conquest (2014)');
    expect(withVersionTag('Life Siphon', 'ua')).toBe('Life Siphon (UA)');
    expect(withVersionTag('Bless (2014)', 'phb2014')).toBe('Bless (2014)');
    expect(withVersionTag('Ranger (Revised, UA 2014)', 'ua2014')).toBe('Ranger (Revised, UA 2014)');
    expect(withVersionTag("Quaal's Feather Token (Anchor, 2014)", 'dmg2014')).toBe("Quaal's Feather Token (Anchor, 2014)");
    expect(withVersionTag('Bless', 'srd')).toBe('Bless');
    expect(withVersionTag('Naga', 'oceanAbyss')).toBe('Naga');
  });
});
