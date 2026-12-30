import { describe, expect, it } from 'vitest';

import { newCharacter } from '../factory';
import { costAmount, costMax, featureCost, slotCost, spendFeature } from '../resources';
import type { Feature } from '../types';

const pool: Feature = { id: 'font', name: 'Font of Magic', source: 'Sorcerer', description: '', uses: { max: 10, used: 0, recharge: 'long' } };
const bastion: Feature = { id: 'bastion', name: 'Bastion of Law', source: 'Clockwork', activation: 'action', description: 'As a Magic action, spend 1 to 5 Sorcery Points to ward yourself.' };
const flesh: Feature = { id: 'flesh', name: 'Revelation in Flesh', source: 'Aberrant', activation: 'bonus', description: 'As a Bonus Action, spend 1+ Sorcery Points to transform.' };
const song: Feature = { id: 'song', name: 'Song of Defense', source: 'Bladesinger', activation: 'reaction', description: 'Take a Reaction and spend a spell slot to reduce the damage.' };
const tinker: Feature = { id: 'tinker', name: 'Tinker', source: 'Artificer', activation: 'bonus', description: 'Bonus Action: touch an item and expend a level 1+ spell slot.' };

describe('variable and slot costs', () => {
  const c = { ...newCharacter({ name: 'S' }), features: [pool, bastion, flesh, song, tinker] };

  it('"1 to 5 Sorcery Points" lets the player pick, within the pool', () => {
    const cost = featureCost(c, bastion)!;
    expect(cost).toMatchObject({ featureId: 'font', amount: 1, upTo: 5 });
    expect(costMax(cost)).toBe(5);
    expect(costAmount(cost, 3)).toBe(3);
    expect(costAmount(cost, 9)).toBe(5);
    const next = spendFeature(c, bastion, 3)!;
    expect(next.features.find((f) => f.id === 'font')!.uses!.used).toBe(3);
  });

  it('"1+ Sorcery Points" goes up to what is left', () => {
    const cost = featureCost(c, flesh)!;
    expect(cost.upTo).toBe(0);
    expect(costMax(cost)).toBe(10);
  });

  it('features paid with a spell slot', () => {
    expect(slotCost(song)).toBe(1);
    expect(slotCost(tinker)).toBe(1);
    expect(slotCost(bastion)).toBeUndefined();
  });
});
