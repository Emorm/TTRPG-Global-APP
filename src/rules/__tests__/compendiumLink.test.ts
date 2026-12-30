import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { compendiumHref, featureOrigin } from '../../builder/compendiumLink';
import { buildLibrary } from '../builder';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('featureOrigin', () => {
  it('finds the class, subclass, feat, species and background a feature comes from', () => {
    expect(featureOrigin({ name: 'Pact Magic', source: 'Warlock 1', origin: 'class' }, undefined, lib)).toEqual({ kind: 'classes', id: 'warlock' });
    expect(featureOrigin({ name: "Dark One's Blessing", source: 'Fiend Patron 3', origin: 'subclass' }, undefined, lib)?.kind).toBe('subclasses');
    expect(featureOrigin({ name: 'Alert', source: 'Alert', origin: 'feat' }, undefined, lib)).toEqual({ kind: 'feats', id: 'alert' });
    expect(featureOrigin({ name: 'Darkvision', source: 'Dwarf', origin: 'species' }, { speciesId: 'dwarf' }, lib)).toEqual({ kind: 'species', id: 'dwarf' });
    expect(featureOrigin({ name: 'Homebrew', source: 'Ocean Abyss', origin: 'other' }, undefined, lib)).toBeUndefined();
  });
  it('builds a link to one entry', () => {
    expect(compendiumHref('feats', 'alert')).toBe('/compendium?kind=feats&open=alert');
  });
});
