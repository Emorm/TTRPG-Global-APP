import { describe, expect, it } from 'vitest';

import en from '../../i18n/en';
import { MONSTER_NAMES } from '../extra/monsterNames';

describe('monster names for Gorging', () => {
  it('lists the 2024 Monster Manual with size, type and CR', () => {
    expect(MONSTER_NAMES.length).toBe(503);
    expect(MONSTER_NAMES.find((m) => m.name === 'Adult Red Dragon')).toMatchObject({ size: 'huge', type: 'dragon', cr: '17' });
    expect(MONSTER_NAMES.find((m) => m.name === 'Goblin Warrior')).toMatchObject({ size: 'small', type: 'fey' });
  });
  it('has a word for every creature type', () => {
    const types = en.gorging.types as Record<string, string>;
    for (const m of MONSTER_NAMES) expect(types[m.type], m.name).toBeTruthy();
  });
});
