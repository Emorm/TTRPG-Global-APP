import { describe, expect, it } from 'vitest';

import { filterFeatures } from '../featureFilter';
import type { Feature } from '../types';

const f = (name: string, extra: Partial<Feature> = {}): Feature => ({ id: name, name, source: '', description: '', ...extra });
const list = [
  f('Second Wind', { activation: 'bonus', level: 1, origin: 'class', uses: { max: 2, used: 0, recharge: 'short' } }),
  f('Action Surge', { activation: 'free' as never, level: 2, origin: 'class', description: 'Take one more action.' }),
  f('Darkvision', { activation: 'always', origin: 'species' }),
  f('Riposte', { activation: 'reaction', level: 3, origin: 'subclass', source: 'Battle Master' }),
];

describe('filterFeatures', () => {
  it('keeps everything with no filter, in sheet order', () => {
    expect(filterFeatures(list, {}).map((x) => x.name)).toEqual(['Second Wind', 'Action Surge', 'Darkvision', 'Riposte']);
  });
  it('filters by activation, uses and origin', () => {
    expect(filterFeatures(list, { use: 'reaction' }).map((x) => x.name)).toEqual(['Riposte']);
    expect(filterFeatures(list, { use: 'limited' }).map((x) => x.name)).toEqual(['Second Wind']);
    expect(filterFeatures(list, { origin: 'species' }).map((x) => x.name)).toEqual(['Darkvision']);
  });
  it('searches name, source and description, ignoring case and accents', () => {
    expect(filterFeatures(list, { text: 'battle' }).map((x) => x.name)).toEqual(['Riposte']);
    expect(filterFeatures(list, { text: 'MORE ACTION' }).map((x) => x.name)).toEqual(['Action Surge']);
    expect(filterFeatures([f('Élan')], { text: 'elan' })).toHaveLength(1);
  });
  it('sorts by name or level (no level last)', () => {
    expect(filterFeatures(list, { sort: 'name' }).map((x) => x.name)).toEqual(['Action Surge', 'Darkvision', 'Riposte', 'Second Wind']);
    expect(filterFeatures(list, { sort: 'level' }).map((x) => x.name)).toEqual(['Second Wind', 'Action Surge', 'Riposte', 'Darkvision']);
  });
});
