import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { applyStartingEquipment, buildLibrary, pendingByStep, premadeBuild, resolve } from '../builder';
import { newCharacter } from '../factory';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('premade characters', () => {
  for (const p of PREMADES) {
    it(`${p.id} is ready to play: every pick made, a legal sheet`, () => {
      const b = premadeBuild(p, lib);
      const res = resolve(b, lib);
      const pending = pendingByStep(b, res);
      const open = res.choices.filter((c) => c.remaining > 0).map((c) => c.key);
      expect(open).toEqual([]);
      expect(res.problems).toEqual([]);
      expect(Object.values(pending).reduce((a, n) => a + n, 0)).toBe(0);
      const ch = applyStartingEquipment(newCharacter({ name: p.name }), b, lib);
      expect(ch.level).toBe(1);
      expect(ch.hp.max).toBeGreaterThan(5);
      expect(ch.inventory.length).toBeGreaterThan(0);
    });
  }
});
