import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { featureEffect, pickEffectResistance, startEffect } from '../effects';
import { newCharacter } from '../factory';
import { summarizeItems } from '../items';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('effects with a picked Resistance', () => {
  it('Aura of Elemental Shielding gives Resistance to the picked type, switchable', () => {
    const base = newCharacter({ name: 'P' });
    const feature = { id: 'f1', name: 'Aura of Elemental Shielding', source: 'Noble Genies', description: '' };
    const c = { ...base, features: [feature] };
    const e = featureEffect(c, feature)!;
    expect(e.pickResistance).toEqual(['acid', 'cold', 'fire', 'lightning', 'thunder']);
    const on = startEffect(c, e);
    expect(summarizeItems(on, lib).resistances).not.toContain('fire');
    const fire = pickEffectResistance(on, e.id, 'fire');
    expect(summarizeItems(fire, lib).resistances).toContain('fire');
    const cold = pickEffectResistance(fire, e.id, 'cold');
    expect(summarizeItems(cold, lib).resistances).toContain('cold');
    expect(summarizeItems(cold, lib).resistances).not.toContain('fire');
    expect(pickEffectResistance(cold, e.id, 'psychic')).toEqual({ ...cold, updatedAt: expect.any(Number) });
  });
});
