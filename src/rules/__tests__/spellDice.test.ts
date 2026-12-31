/**
 * Every spell in the library: the dice in its short effect are what the app rolls, damage and healing
 * each found, and casting it higher adds dice where its upcast text says so.
 */
import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { newCharacter, type Character, type Spell } from '..';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter, spellFields } from '../builder';
import { PREMADES } from '../../content/premades';
import { combineItems } from '../items';
import { parseEffect, rollNumbers, spellNumbers } from '../spellMath';

const lib = buildLibrary(BUILT_IN_PACKS);
const p = PREMADES.find((x) => x.id === 'druid')!;
const druid = refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, 20), lib), lib);
const spellOf = (id: string): Spell => ({ id, ...spellFields(lib.spells[id]!), prepared: true }) as Spell;

describe('spell dice', () => {
  const defs = Object.values(lib.spells);

  it('every effect with healing and damage dice gives both rolls', () => {
    const bad: string[] = [];
    for (const def of defs) {
      const e = def.effect ?? '';
      const healDice = /heal\s+\d+d\d+/i.test(e);
      const damageDice = /\d+d\d+\s+(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)/i.test(e);
      const n = spellNumbers(druid, spellOf(def.id));
      if (healDice && !n.some((x) => x.kind === 'heal')) bad.push(`${def.id}: no heal roll from "${e}"`);
      if (damageDice && !n.some((x) => x.kind === 'damage')) bad.push(`${def.id}: no damage roll from "${e}"`);
    }
    expect(bad).toEqual([]);
  });

  it('casting higher adds dice to each roll the upcast text names', () => {
    const bad: string[] = [];
    for (const def of defs) {
      if (def.level === 0 || def.level >= 9 || !def.upcast) continue;
      const s = spellOf(def.id);
      const step = /every two/i.test(def.upcast) ? 2 : 1;
      if (def.level + step > 9) continue;
      const at = spellNumbers(druid, s, def.level);
      const up = spellNumbers(druid, s, def.level + step);
      const u = def.upcast;
      const says = (kind: 'heal' | 'damage') =>
        kind === 'heal'
          ? /(\d+d\d+)[^.;]*(heal|hit points|healing)|(heal|healing|hit points)[^.;]*(\d+d\d+)|damage (and|or) healing|healing (and|or) damage/i.test(u)
          : /(\d+d\d+)[^.;]*damage|damage[^.;]*(\d+d\d+)|damage (and|or) healing|healing (and|or) damage/i.test(u);
      for (const kind of ['heal', 'damage'] as const) {
        const a = at.find((x) => x.kind === kind);
        const b = up.find((x) => x.kind === kind);
        if (!a || !b || !says(kind) || /temporary/i.test(u)) continue;
        if (b.max <= a.max) bad.push(`${def.id} ${kind}: ${a.formula} at level ${def.level}, still ${b.formula} one level higher ("${u}")`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('Holy Nova rolls 5d6 Radiant damage and 3d6 healing, each 1d6 more per level above 4', () => {
    const s = spellOf('holy-nova');
    expect(parseEffect(s.effect).heal).toBeTruthy();
    const at4 = spellNumbers(druid, s, 4);
    const at6 = spellNumbers(druid, s, 6);
    expect(at4.find((x) => x.kind === 'damage')?.formula).toBe('5d6');
    expect(at4.find((x) => x.kind === 'heal')?.formula).toBe('3d6');
    expect(at6.find((x) => x.kind === 'damage')?.formula).toBe('7d6');
    expect(at6.find((x) => x.kind === 'heal')?.formula).toBe('5d6');
  });

  it('a Moon Sickle adds 1d4 to healing spells only, and +N to the spell DC and attack', () => {
    const sickle = combineItems(lib, 'sickle', ['moon-sickle-plus-2']) ?? { id: 'x', itemId: 'moon-sickle-plus-2', name: 'Moon Sickle, +2', kind: 'gear', quantity: 1, weight: 2, equipped: true, requiresAttunement: true, attuned: true, notes: '' };
    const armed = refreshCharacter({ ...druid, inventory: [...druid.inventory, { ...sickle, equipped: true, attuned: true }] } as Character, lib);
    const cure = spellOf('cure-wounds');
    const before = spellNumbers(druid, cure).find((x) => x.kind === 'heal')!;
    const after = spellNumbers(armed, cure).find((x) => x.kind === 'heal')!;
    expect(after.formula).toBe(before.formula.replace(/^(\d+d\d+)/, '$1 + 1d4'));
    expect(after.max).toBe(before.max + 4);
    expect(after.min).toBe(before.min + 1);
    for (let i = 0; i < 50; i++) {
      const [total] = rollNumbers(after);
      expect(total).toBeGreaterThanOrEqual(after.min);
      expect(total).toBeLessThanOrEqual(after.max);
    }
    const flame = spellNumbers(armed, spellOf('produce-flame')).find((x) => x.kind === 'damage')!;
    expect(flame.formula).not.toContain('1d4');
    expect(armed.itemEffects?.spellDc).toBe(2);
    expect(armed.itemEffects?.spellAttack).toBe(2);
  });
});
