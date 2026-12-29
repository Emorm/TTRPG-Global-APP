import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary, refreshCharacter } from '../builder';
import { endConcentration } from '../casting';
import { addCompanion, companionStats, suggestedCompanions } from '../companions';
import { newCharacter } from '../factory';
import { summonForSpell, summonStats } from '../summons';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('summoned creatures', () => {
  const c = { ...newCharacter({ name: 'S' }), spells: [{ id: 'sf', name: 'Summon Fiend', spellId: 'summon-fiend', level: 6, prepared: true, notes: '', concentration: true }] };

  it('Summon Fiend: a demon grows with the slot level', () => {
    expect(summonForSpell('summon-fiend-2014')?.id).toBe('fiend');
    const six = summonStats(c, 'fiend', 'demon', 6)!;
    const eight = summonStats(c, 'fiend', 'demon', 8)!;
    expect([six.ac, six.hp]).toEqual([18, 50]);
    expect([eight.ac, eight.hp]).toEqual([20, 80]);
    expect(six.actions[0].text).toContain('3 attacks');
    expect(eight.actions.find((a) => a.name === 'Bite')?.damage).toBe('1d12 + 11 Necrotic');
    expect(suggestedCompanions(c)).toContain('summon');
  });

  it('leaves when Concentration on its spell ends', () => {
    const conc = { ...c, concentration: { spellId: 'sf', name: 'Summon Fiend' } };
    const withDemon = addCompanion(conc, { id: 'd', name: 'Demon', kind: 'summon', summonId: 'fiend', summonForm: 'demon', slotLevel: 6, concentrationSpellId: 'sf' }, lib.beasts);
    expect(companionStats(withDemon, withDemon.companions![0], lib.beasts)?.hp).toBe(50);
    expect(refreshCharacter(withDemon, lib).companions).toHaveLength(1);
    expect(refreshCharacter(endConcentration(withDemon), lib).companions).toHaveLength(0);
  });
});
