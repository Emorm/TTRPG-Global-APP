import { describe, expect, it } from 'vitest';

import { artificerButtons, artificerLines, soulOfArtificeSaves } from '../artificer';
import { featureEffect } from '../effects';
import type { Character } from '../types';
import { keepsConcentrationBySchool } from '../wizardSchools';
import { build, subclassesOf, textOnly } from './wamAudit';

const feat = (c: Character, name: string) => c.features.find((f) => f.name === name)!;

describe('Audit: no Artificer feature stays text only', { timeout: 60_000 }, () => {
  for (const cls of ['artificer', 'artificer-2014']) {
    it(`${cls} (base), levels 5 and 20`, () => {
      expect(textOnly(cls, 5)).toEqual([]);
      expect(textOnly(cls, 20)).toEqual([]);
    });
    for (const sub of subclassesOf('artificer')) {
      it(`${cls} ${sub.id}`, () => expect(textOnly(cls, 20, sub.id)).toEqual([]));
    }
  }
});

describe('Artificer mechanics that used to be text only', () => {
  it('Fortified Position switches on Half Cover: +2 AC and DEX saves', () => {
    const c = build('artificer', 15, 'artillerist');
    const e = featureEffect(c, feat(c, 'Fortified Position'))!;
    expect(e.mods).toEqual([{ target: 'ac', value: 2 }, { target: 'save', value: 2, ability: 'dex' }]);
  });

  it('attunement lines follow the limit; Arcane Firearm and Improved Defender roll', () => {
    const c = build('artificer', 18);
    expect(artificerLines(c, feat(c, 'Magic Item Master'))[0].params?.count).toBe(6);
    const a = build('artificer', 5, 'artillerist');
    expect(artificerButtons(a, feat(a, 'Arcane Firearm'))).toEqual([{ kind: 'roll', dice: '1d8', label: 'firearm' }]);
    const b = build('artificer', 15, 'battle-smith');
    expect(artificerButtons(b, feat(b, 'Improved Defender'))[0]).toMatchObject({ kind: 'roll', dice: '1d4+3' });
  });

  it('2014 Soul of Artifice: +1 to saves per attuned item, and a 1 HP button', () => {
    const c = build('artificer-2014', 20);
    const f = feat(c, 'Soul of Artifice');
    const attuned = { ...c, inventory: [{ id: 'x', name: 'Ring', quantity: 1, attuned: true }, { id: 'y', name: 'Cloak', quantity: 1, attuned: true }] } as unknown as Character;
    expect(soulOfArtificeSaves(attuned)).toBe(2);
    expect(artificerButtons(c, f)).toEqual([{ kind: 'heal', amount: 1 }]);
  });

  it('Guided Precision: damage never breaks Concentration on Faerie Fire', () => {
    const base = build('artificer', 5, 'cartographer');
    const ff = { id: 'ff', spellId: 'faerie-fire', name: 'Faerie Fire', level: 1, school: 'evocation', concentration: true } as never;
    const c = { ...base, spells: [...base.spells, ff], concentration: { spellId: 'ff', name: 'Faerie Fire' } } as Character;
    expect(keepsConcentrationBySchool(c)).toBe(true);
  });
});
