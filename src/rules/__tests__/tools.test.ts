import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { newCharacter } from '../factory';
import { toolCheck, toolEntries } from '../tools';

const lib = buildLibrary(BUILT_IN_PACKS);
const tools = Object.values(lib.items).filter((d) => d.category === 'tool');

describe('tool checks (2024)', () => {
  it('finds the ability each trained tool uses', () => {
    const c = newCharacter({ name: 'T' });
    const entries = toolEntries({ training: { ...c.training, tools: "Thieves’ Tools, Lute, Gaming Set (dice), Mystery Kit" } }, tools);
    expect(entries).toEqual([
      { name: 'Thieves’ Tools', ability: 'dex' },
      { name: 'Lute', ability: 'cha' },
      { name: 'Gaming Set (dice)', ability: 'wis' },
      { name: 'Mystery Kit', ability: undefined },
    ]);
  });

  it('adds the Proficiency Bonus to the ability check', () => {
    const c = { ...newCharacter({ name: 'T' }), level: 5 };
    const dex = { ...c, abilities: { ...c.abilities, dex: 16 } };
    expect(toolCheck(dex, 'dex').modifier).toBe(3 + 3);
  });
});
