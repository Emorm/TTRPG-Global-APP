import { describe, expect, it } from 'vitest';

import { selfNecrotic, projectWard } from '../classLines';
import { featureEffect, startEffect } from '../effects';
import { refreshCharacter } from '../builder';
import { copyPlan } from '../spellbook';
import type { Character } from '../types';
import { takeDamage } from '../vitals';
import { grimHarvest, halfCopyCost, wizardButtons, wizardLines } from '../wizard';
import { feedWard, keepsConcentrationBySchool } from '../wizardSchools';
import { build, lib, subclassesOf, textOnly } from './wamAudit';

const feat = (c: Character, name: string) => c.features.find((f) => f.name === name)!;

describe('Audit: no Wizard feature stays text only', { timeout: 60_000 }, () => {
  for (const cls of ['wizard', 'wizard-2014']) {
    it(`${cls} (base), levels 5 and 20`, () => {
      expect(textOnly(cls, 5)).toEqual([]);
      expect(textOnly(cls, 20)).toEqual([]);
    });
    for (const sub of subclassesOf('wizard')) {
      it(`${cls} ${sub.id}`, () => expect(textOnly(cls, 20, sub.id)).toEqual([]));
    }
  }
});

describe('Wizard mechanics that used to be text only', () => {
  it('2014 School Savant halves the gold and time to copy spells of its school only', () => {
    const c = { ...build('wizard', 5, 'evocation-2014'), currency: { cp: 0, sp: 0, ep: 0, gp: 1000, pp: 0 } };
    expect(halfCopyCost(c, 'evocation')).toBe(true);
    expect(halfCopyCost(c, 'illusion')).toBe(false);
    expect(copyPlan(c, lib, 'fireball', 3).gp).toBe(75);
    expect(copyPlan(c, lib, 'fireball', 3).hours).toBe(3);
  });

  it('Focused Conjuration: no Concentration save for a Conjuration spell', () => {
    const base = build('wizard', 10, 'conjurer');
    const mk = (id: string, school: string) => ({ id, spellId: id, name: id, level: 1, school, concentration: true }) as never;
    const c = { ...base, spells: [...base.spells, mk('cloud', 'conjuration'), mk('hold', 'enchantment')] };
    const on = { ...c, concentration: { spellId: 'cloud', name: 'cloud' } } as Character;
    expect(keepsConcentrationBySchool(on)).toBe(true);
    expect(takeDamage(on, 5).events.some((e) => e.type === 'concentrationCheck')).toBe(false);
    const off = { ...c, concentration: { spellId: 'hold', name: 'hold' } } as Character;
    expect(keepsConcentrationBySchool(off)).toBe(false);
    expect(takeDamage(off, 5).events.some((e) => e.type === 'concentrationCheck')).toBe(true);
    expect(keepsConcentrationBySchool({ ...build('wizard', 10, 'evoker'), spells: c.spells, concentration: { spellId: 'cloud', name: 'cloud' } } as Character)).toBe(false);
  });

  it('2014 Song of Victory adds INT to melee damage while Bladesong is on', () => {
    const c = build('wizard', 14, 'bladesinging-2014');
    const bs = c.features.find((f) => /^Bladesong/.test(f.name))!;
    const e = featureEffect(c, bs)!;
    expect(e.mods?.some((m) => m.target === 'damage' && m.value === 'mod:int' && m.weapon === 'melee')).toBe(true);
    const faerun = build('wizard', 14, 'bladesinger');
    const e2 = featureEffect(faerun, faerun.features.find((f) => /^Bladesong/.test(f.name))!)!;
    expect(e2.mods?.some((m) => m.target === 'damage')).toBe(false);
    expect(refreshCharacter(startEffect(c, e), lib)).toBeDefined();
  });

  it('Spell Resistance: Advantage on saves against spells', () => {
    const c = build('wizard', 14, 'abjurer');
    expect(c.mods?.some((m) => m.label === 'Spell Resistance' || (m.vs === 'spells' && m.advantage))).toBe(true);
  });

  it('Grim Harvest: twice the spell level, three times for Necromancy; buttons for both', () => {
    expect(grimHarvest({ level: 3, school: 'evocation' } as never)).toBe(6);
    expect(grimHarvest({ level: 3, school: 'necromancy' } as never)).toBe(9);
    expect(grimHarvest({ level: 0, school: 'necromancy' } as never)).toBe(0);
    const c = build('wizard', 3, 'necromancy-2014');
    expect(wizardButtons(c, feat(c, 'Grim Harvest')).map((b) => (b.kind === 'heal' ? b.perLevel : 0))).toEqual([2, 3]);
  });

  it('Overchannel: 2d12 Necrotic per spell level to you', () => {
    const c = build('wizard', 14, 'evocation-2014');
    expect(wizardButtons(c, feat(c, 'Overchannel'))).toEqual([{ kind: 'selfDamage', perLevel: 2 }]);
    const r = selfNecrotic(c, 2, 3, () => 0);
    expect(r.dice).toBe('6d12');
    expect(r.total).toBe(6);
    expect(r.result.character.hp.current).toBe(c.hp.current - 6);
  });

  it('Projected Ward: the ward soaks the damage, the rest goes to the creature', () => {
    const c = build('wizard', 6, 'abjurer');
    expect(projectWard(c, 5)).toBeUndefined();
    const up = feedWard(c, 1)!.character;
    const max = feat(up, 'Arcane Ward').uses!.max;
    const r = projectWard(up, max + 4)!;
    expect(r.absorbed).toBe(max);
    expect(r.rest).toBe(4);
  });

  it('numbers: Harvest Undead heals the Wizard level, Durable Summons 2 × level, Deflecting Shroud half', () => {
    const n = build('wizard', 10, 'necromancer');
    expect(wizardButtons(n, feat(n, 'Harvest Undead'))).toEqual([{ kind: 'heal', amount: 10 }]);
    const cj = build('wizard', 6, 'conjurer');
    expect(wizardLines(cj, feat(cj, 'Durable Summons'))[0].params).toEqual({ temp: 12 });
    const w = build('wizard', 14, 'war-magic');
    expect(wizardLines(w, feat(w, 'Deflecting Shroud'))[0].params).toEqual({ damage: 7 });
    const ch = build('wizard', 14, 'chronurgy');
    expect(wizardButtons(ch, feat(ch, 'Convergent Future'))).toEqual([{ kind: 'exhaustion' }]);
  });
});
