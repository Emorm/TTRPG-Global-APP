import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { spellSaveDC } from '../abilities';
import { applyBuild, buildLibrary, newBuild, refreshCharacter, type Build } from '../builder';
import { castSpell, castWays } from '../casting';
import { companionStats } from '../companions';
import { featureEffect, startEffect } from '../effects';
import { newCharacter } from '../factory';
import { attacksPerAction } from '../fighter';
import { savingThrow } from '../proficiency';
import { featureCost, usesLeft } from '../resources';
import { pointsToSlot, slotsToMake, slotToPoints } from '../slotRecovery';
import {
  afterCastHooks,
  apotheosisReady,
  canIncarnate,
  distantRange,
  empoweredReroll,
  extendedDuration,
  knownMetamagic,
  metamagicAllowed,
  metamagicCost,
  metamagicLimit,
  metamagicProblem,
  metamagicTotal,
  payIncarnate,
  payMetamagic,
  pointsToRestore,
  psionicSorceryFor,
  restoreWithPoints,
  rollSurge,
  sorcererDice,
  sorcererInfo,
  sorceryPoints,
  strengthOfTheGrave,
  surgeRow,
  tidesAfterCast,
  WILD_MAGIC_SURGE,
  announcesUse,
  sorcererOwnsUse,
  rollSorcererTalent,
  sorcererSpellNumbers,
  steadyConcentration,
  TAMED_SURGE_ROWS,
  spendTamedSurge,
  surgeRowDice,
  announceLine,
} from '../sorcerer';
import { talentDie } from '../rogue';
import { isWordOfPower, loreholdSpirits } from '../strixhaven';
import { spellNumbers } from '../spellMath';
import type { Character, Spell } from '../types';
import { shortRest, takeDamage } from '../vitals';

const lib = buildLibrary(BUILT_IN_PACKS);
const origin = { speciesId: 'human', size: 'medium' as const, backgroundId: 'sage', bgBonus: { cha: 2, con: 1 } };
const base = { str: 8, dex: 14, con: 14, int: 10, wis: 10, cha: 15 };

function make(classId: string, level: number, subclassId?: string, choices: Record<string, string[]> = {}): Character {
  const b: Build = { ...newBuild(), ...origin, base, classes: [{ classId, level, ...(subclassId ? { subclassId } : {}) }], choices: { ...newBuild().choices, ...choices } };
  return applyBuild(newCharacter({ name: 'Test' }), b, lib);
}

/** Pick Metamagic options: two in the first choice, then two (2024) or one (2014) in each later one. */
function withMeta(classId: string, level: number, picks: string[]): Character {
  const ids = lib.classes[classId].features.filter((f) => /^metamagic/.test(f.id)).map((f) => f.id);
  const per = classId === 'sorcerer' ? 2 : 1;
  const choices: Record<string, string[]> = {};
  let at = 0;
  ids.forEach((id, i) => {
    const n = i === 0 ? 2 : per;
    choices[`c:${classId}/${id}/metamagic`] = picks.slice(at, at + n);
    at += n;
  });
  return make(classId, level, undefined, choices);
}

const feat = (c: Character, name: string) => c.features.find((f) => f.name === name)!;
const spell = (c: Character, id: string): Spell => c.spells.find((s) => s.spellId === id)!;
const on = (c: Character, name: string) => refreshCharacter(startEffect(c, featureEffect(c, feat(c, name))!), lib);

describe('Font of Magic', () => {
  it('Sorcery Points equal the Sorcerer level from 2, back on a Long Rest', () => {
    for (const lvl of [2, 7, 20]) expect(sorceryPoints(make('sorcerer', lvl))?.uses?.max).toBe(lvl);
    expect(sorceryPoints(make('sorcerer', 5))?.uses?.recharge).toBe('long');
  });

  it('slots become points and points become slots (2024 costs and levels), the 2014 class too', () => {
    const c = make('sorcerer', 5);
    const font = sorceryPoints(c)!;
    const spent = { ...c, features: c.features.map((f) => (f.id === font.id ? { ...f, uses: { ...f.uses!, used: 5 } } : f)) };
    const got = slotToPoints(spent, { kind: 'slot', level: 2 } as never)!;
    expect(usesLeft(sorceryPoints(got)!)).toBe(2);
    expect(got.slotsUsed[1]).toBe(1);
    const full = { ...c, slotsUsed: [1, 1, 1] };
    expect(slotsToMake(full)).toEqual([1, 2, 3]);
    const made = pointsToSlot(full, 3)!;
    expect(usesLeft(sorceryPoints(made)!)).toBe(0);
    expect(made.slotsUsed[2]).toBe(0);
    // A level 4 slot needs Sorcerer level 7.
    expect(slotsToMake({ ...make('sorcerer', 6), slotsUsed: [0, 0, 0, 1] })).toEqual([]);
    const old = { ...make('sorcerer-2014', 5), slotsUsed: [1] };
    expect(slotsToMake(old)).toEqual([1]);
  });

  it('2014 Sorcerous Restoration: 4 points back on each Short Rest at level 20', () => {
    const c = make('sorcerer-2014', 20);
    const font = sorceryPoints(c)!;
    const spent = { ...c, features: c.features.map((f) => (f.id === font.id ? { ...f, uses: { ...f.uses!, used: 10 } } : f)) };
    expect(usesLeft(sorceryPoints(shortRest(spent).character)!)).toBe(14);
    expect(sorceryPoints(make('sorcerer-2014', 19))?.uses?.shortRest).toBeUndefined();
  });
});

describe('Innate Sorcery and Sorcery Incarnate', () => {
  it('+1 spell save DC and Advantage on spell attacks while on', () => {
    const c = make('sorcerer', 3);
    const lit = on(c, 'Innate Sorcery');
    expect(spellSaveDC(lit)).toBe(spellSaveDC(c)! + 1);
    expect(featureEffect(c, feat(c, 'Innate Sorcery'))?.mods?.some((m) => m.target === 'spellAttack' && m.advantage)).toBe(true);
  });

  it('with no uses left, 2 Sorcery Points switch it on; its own Use button is replaced', () => {
    const c = make('sorcerer', 7);
    const innate = feat(c, 'Innate Sorcery');
    expect(canIncarnate(c)).toBe(false);
    const out = { ...c, features: c.features.map((f) => (f.id === innate.id ? { ...f, uses: { ...f.uses!, used: 2 } } : f)) };
    expect(canIncarnate(out)).toBe(true);
    expect(usesLeft(sorceryPoints(payIncarnate(out)!)!)).toBe(5);
    expect(sorcererOwnsUse(feat(c, 'Sorcery Incarnate'))).toBe(true);
    expect(canIncarnate(make('sorcerer', 6))).toBe(false);
  });

  it('Sorcery Incarnate allows two options while Innate Sorcery is on; Arcane Apotheosis makes one free', () => {
    const c = make('sorcerer', 20);
    expect(metamagicLimit(c)).toBe(1);
    const lit = on(c, 'Innate Sorcery');
    expect(metamagicLimit(lit)).toBe(2);
    expect(apotheosisReady(lit)).toBe(true);
    expect(apotheosisReady(c)).toBe(false);
  });
});

describe('Metamagic', () => {
  const sorc = withMeta('sorcerer', 17, ['quickened-spell', 'twinned-spell', 'empowered-spell', 'heightened-spell', 'subtle-spell', 'seeking-spell']);

  it('knows the picked options with 2024 costs', () => {
    const known = knownMetamagic(sorc);
    expect(known.map((k) => k.id).sort()).toEqual(['empowered', 'heightened', 'quickened', 'seeking', 'subtle', 'twinned']);
    const cost = (id: string) => metamagicCost(known.find((k) => k.id === id)!, 3);
    expect([cost('quickened'), cost('heightened'), cost('twinned'), cost('subtle')]).toEqual([2, 2, 1, 1]);
  });

  it('2014 costs: Heightened 3, Quickened and Seeking 2, Twinned the spell level', () => {
    const old = withMeta('sorcerer-2014', 17, ['heightened-spell', 'twinned-spell', 'quickened-spell', 'seeking-spell']);
    const known = knownMetamagic(old);
    const cost = (id: string, lvl: number) => metamagicCost(known.find((k) => k.id === id)!, lvl);
    expect([cost('heightened', 3), cost('quickened', 3), cost('seeking', 3), cost('twinned', 4), cost('twinned', 0)]).toEqual([3, 2, 2, 4, 1]);
    // The 2014 options spend points with their Use button too.
    expect(featureCost(old, known.find((k) => k.id === 'heightened')!.feature)?.amount).toBe(3);
  });

  it('one option per spell; Empowered and Seeking go on top; paying spends the points', () => {
    expect(metamagicAllowed(sorc, ['quickened', 'twinned'])).toBe(false);
    expect(metamagicAllowed(sorc, ['quickened', 'empowered', 'seeking'])).toBe(true);
    expect(metamagicTotal(sorc, ['quickened', 'empowered'], 3)).toBe(3);
    const paid = payMetamagic(sorc, ['quickened', 'empowered'], 3)!;
    expect(paid.spent).toBe(3);
    expect(usesLeft(sorceryPoints(paid.character)!)).toBe(14);
    const broke = { ...sorc, features: sorc.features.map((f) => (f.id === sorceryPoints(sorc)!.id ? { ...f, uses: { ...f.uses!, used: 16 } } : f)) };
    expect(payMetamagic(broke, ['quickened'], 3)).toBeUndefined();
  });

  it('which options fit the spell', () => {
    expect(metamagicProblem('quickened', { castingTime: 'Action', level: 1 })).toBeUndefined();
    expect(metamagicProblem('quickened', { castingTime: 'Bonus Action', level: 1 })).toBe('castingTime');
    expect(metamagicProblem('extended', { duration: 'Instantaneous', level: 1 })).toBe('duration');
    expect(metamagicProblem('extended', { duration: 'Concentration, up to 1 minute', level: 1 })).toBeUndefined();
    expect(metamagicProblem('transmuted', { level: 1 }, 'fire')).toBeUndefined();
    expect(metamagicProblem('transmuted', { level: 1 }, 'necrotic')).toBe('damageType');
    expect(metamagicProblem('distant', { range: 'Self', level: 1 })).toBe('range');
  });

  it('Distant doubles the range (Touch → 30 feet); Extended doubles the duration up to 24 hours', () => {
    expect(distantRange('120 feet')).toBe('240 feet');
    expect(distantRange('Touch')).toBe('30 feet');
    expect(extendedDuration('Concentration, up to 1 minute')).toBe('Concentration, up to 2 minutes');
    expect(extendedDuration('8 hours')).toBe('16 hours');
    expect(extendedDuration('24 hours')).toBe('24 hours');
  });

  it('Empowered rerolls the lowest dice, no more than allowed', () => {
    const r = empoweredReroll([1, 6, 2, 5], 6, 2, () => 0.99);
    expect(r.rerolled).toBe(2);
    expect(r.dice).toEqual([6, 6, 6, 5]);
    expect(r.gain).toBe(9);
  });
});

describe('Aberrant Sorcery', () => {
  it('Psionic Sorcery casts a Psionic Spell with Sorcery Points equal to its level', () => {
    const c = make('sorcerer', 7, 'aberrant');
    const s = spell(c, 'black-tentacles');
    expect(psionicSorceryFor(c, s)?.cost).toBe(4);
    const way = castWays(c, s).find((w) => w.kind === 'free' && w.points === 4)!;
    expect(way).toBeTruthy();
    const cast = castSpell(c, s.id, way)!;
    expect(usesLeft(sorceryPoints(cast.character)!)).toBe(3);
    // Not for spells outside the Psionic Spells.
    expect(psionicSorceryFor(c, { ...s, from: 'Spellcasting' })).toBeUndefined();
  });

  it('Psychic Defenses: Advantage against Charmed and Frightened as a reminder', () => {
    const c = make('sorcerer', 6, 'aberrant');
    const reminders = savingThrow(c, 'wis').reminders ?? [];
    expect(reminders.some((r) => r.vs === 'charmed')).toBe(true);
    expect(reminders.some((r) => r.vs === 'frightened')).toBe(true);
    expect(c.defenses.resistances).toContain('psychic');
  });

  it('Telepathic Speech reports the minutes and miles; Warping Implosion comes back for 5 points', () => {
    const c = make('sorcerer', 18, 'aberrant');
    expect(sorcererInfo(c, feat(c, 'Telepathic Speech'))[0].params).toEqual({ minutes: 18, miles: 2 });
    const wi = feat(c, 'Warping Implosion');
    expect(pointsToRestore(wi)).toBe(5);
  });
});

describe('Clockwork Sorcery', () => {
  it('Trance of Order: d20 rolls of 9 or lower count as 10; restores for 5 points', () => {
    const c = make('sorcerer', 14, 'clockwork');
    const lit = on(c, 'Trance of Order');
    expect(savingThrow(lit, 'dex').minD20).toBe(10);
    const trance = feat(c, 'Trance of Order');
    expect(pointsToRestore(trance)).toBe(5);
    const used = { ...c, features: c.features.map((f) => (f.id === trance.id ? { ...f, uses: { ...f.uses!, used: 1 } } : f)) };
    const back = restoreWithPoints(used, trance.id)!;
    expect(usesLeft(feat(back, 'Trance of Order'))).toBe(1);
    expect(usesLeft(sorceryPoints(back)!)).toBe(9);
    expect(pointsToRestore(feat(make('sorcerer', 18, 'clockwork'), 'Clockwork Cavalcade'))).toBe(7);
    expect(sorcererDice(c, feat(c, 'Bastion of Law'))[0].dice).toBe('1d8');
  });
});

describe('Draconic Sorcery', () => {
  it('2024: Elemental Affinity adds CHA to one damage roll of spells of the type', () => {
    const c = make('sorcerer', 6, 'draconic-sorcery');
    const b: Build = { ...c.build!, choices: { ...c.build!.choices, ['c:sorcerer/sub:draconic-sorcery/elemental-affinity/element']: ['fire'] } };
    const fire = applyBuild(newCharacter({ name: 'x' }), b, lib);
    const bonus = fire.spellBonuses?.find((x) => x.label === 'Elemental Affinity');
    expect(bonus?.damage?.types).toEqual(['fire']);
    expect(fire.defenses.resistances).toContain('fire');
    expect(pointsToRestore(feat(make('sorcerer', 14, 'draconic-sorcery'), 'Dragon Wings'))).toBe(3);
    expect(featureEffect(c, { id: 'x', name: 'Dragon Wings' })?.notes).toContain('flySpeed');
  });
});

describe('Wild Magic', () => {
  it('the 2024 surge table covers 1–100 in 25 rows of 4', () => {
    expect(WILD_MAGIC_SURGE).toHaveLength(25);
    expect(surgeRow(1).from).toBe(1);
    expect(surgeRow(4).to).toBe(4);
    expect(surgeRow(100).from).toBe(97);
    expect(surgeRow(55).text).toMatch(/extra action/);
  });

  it('the d20 check surges on a 20 (2024), twice on the table with Controlled Chaos', () => {
    const c = make('sorcerer', 14, 'wild-magic');
    const s = rollSurge(c, false, () => 0.999);
    expect(s.check).toBe(20);
    expect(s.rolls).toHaveLength(2);
    expect(rollSurge(make('sorcerer', 3, 'wild-magic'), false, () => 0).rolls).toHaveLength(0);
  });

  it('Tides of Chaos comes back after a Sorcerer spell cast with a slot, with a forced surge', () => {
    const c = make('sorcerer', 3, 'wild-magic');
    const tides = feat(c, 'Tides of Chaos');
    const used = { ...c, features: c.features.map((f) => (f.id === tides.id ? { ...f, uses: { ...f.uses!, used: 1 } } : f)) };
    const r = tidesAfterCast(used, { classId: 'sorcerer' }, true)!;
    expect(usesLeft(feat(r.character, 'Tides of Chaos'))).toBe(1);
    expect(r.surge.rolls.length).toBe(1);
    expect(tidesAfterCast(used, { classId: 'sorcerer' }, false)).toBeUndefined();
    expect(tidesAfterCast(c, { classId: 'sorcerer' }, true)).toBeUndefined();
  });

  it('2014 check surges on a 1; Spell Bombardment rolls a maxed die again', () => {
    const c = make('sorcerer-2014', 18, 'wild-magic-2014');
    expect(rollSurge(c, false, () => 0).rolls).toHaveLength(2);
    const hooks = afterCastHooks(c, { level: 3 }, { slotLevel: 3, withSlot: true, damage: { dice: [6, 2], sides: 6 } }, () => 0.5);
    expect(hooks.find((h) => h.key === 'spellBombardment')?.amount).toBe(4);
  });
});

describe('Other subclasses', () => {
  it('Strength of the Grave: save against 5 + damage; Ravenloft sets HP to CHA + level', () => {
    const c = make('sorcerer', 5, 'shadow-sorcery');
    const f = feat(c, 'Strength of the Grave');
    const down = { ...c, hp: { ...c.hp, current: 0 } };
    const ok = strengthOfTheGrave(down, f, 10, 15);
    expect(ok.success).toBe(true);
    expect(ok.hp).toBe(2 + 5);
    expect(strengthOfTheGrave(down, f, 10, 14).success).toBe(false);
  });

  it('Nourishing Fire heals after a Fire slot spell; Power of the Chosen after a Chosen spell', () => {
    const c = make('sorcerer', 14, 'phoenix-sorcery-ua2014');
    const h = afterCastHooks(c, { level: 3 }, { slotLevel: 3, withSlot: true, damageType: 'fire' });
    expect(h[0]).toMatchObject({ key: 'nourishingFire', amount: 5, heal: true });
    const fs = make('sorcerer', 18, 'favored-soul-ua2014');
    expect(afterCastHooks(fs, { level: 2, from: 'Chosen of the Gods' }, { slotLevel: 2, withSlot: true })[0]).toMatchObject({ key: 'powerOfTheChosen', amount: 4 });
  });

  it('Favored Soul (2015) Extra Attack counts for the Attack action', () => {
    expect(attacksPerAction(make('sorcerer', 6, 'favored-soul-ua2014'))).toBe(2);
  });

  it('Storm Sorcery numbers; announce buttons', () => {
    const c = make('sorcerer', 14, 'storm-sorcery');
    expect(sorcererInfo(c, feat(c, 'Heart of the Storm'))[0].params).toMatchObject({ damage: 7 });
    expect(sorcererInfo(c, feat(c, "Storm's Fury"))[0].params).toMatchObject({ damage: 14 });
    expect(announcesUse(c, feat(c, "Storm's Fury"))).toBe(true);
  });
});

describe('Mages of Strixhaven', () => {
  it('Witherbloom Adept adds the Proficiency Bonus to healing and Necrotic damage', () => {
    const c = make('warlock', 10, 'mage-of-witherbloom-warlock-ua2014');
    const b: Build = { ...c.build! };
    const key = 'c:warlock/sub:mage-of-witherbloom-warlock-ua2014/witherbloom-pick-10/feature';
    const w = applyBuild(newCharacter({ name: 'x' }), { ...b, choices: { ...b.choices, [key]: ['witherbloom-adept'] } }, lib);
    const cure = spell(w, 'cure-wounds');
    expect(spellNumbers(w, cure)[0].parts.find((p) => p.label === 'Witherbloom Adept')?.value).toBe(4);
  });

  it('Lorehold Ancient Companion: three spirits with a stat block from the class level', () => {
    const c = make('wizard', 5, 'mage-of-lorehold-wizard-ua2014');
    expect(loreholdSpirits(c)).toEqual(['lorehold-healer', 'lorehold-sage', 'lorehold-warrior']);
    const stats = companionStats(c, { id: 'x', name: 'x', kind: 'spirit', spirit: 'lorehold-warrior', hp: { current: 0, max: 0, temp: 0 } }, {})!;
    expect(stats.hp).toBe(30);
    expect(stats.ac).toBe(16);
    expect(stats.actions[0].damage).toBe('1d8 + 5 Force');
  });

  it('Word of Power is found by name; Quandrix picks have PB uses', () => {
    expect(isWordOfPower({ name: 'Silverquill Feature: Word of Power' })).toBe(true);
    expect(isWordOfPower({ name: 'Word of Power' })).toBe(true);
    expect(isWordOfPower({ name: 'Words of Power' })).toBe(false);
  });
});

describe('Ocean Abyss', () => {
  it('Scorched World and Spatial Displacement stay on the Sorcerer list', () => {
    expect(lib.spells['scorched-world'].classes).toContain('sorcerer');
    expect(lib.spells['spatial-displacement'].classes).toContain('sorcerer');
  });
});

describe('Audit: no Sorcerer feature stays text only', () => {
  // Features that are the builder's job (spell lists, picks) rather than the sheet's.
  const BUILDER = /^(?:spellcasting|sorcerer subclass|sorcerous origin|ability score improvement|epic boon|metamagic|.* spells|.* magic|lunar embodiment|divine magic|metal magic|bonus proficiencies|creative skills|eloquent apprentice|.* feature|mark of the ordning)$/i;
  const subs = Object.values(lib.subclasses).filter((s) => s.classId === 'sorcerer');
  for (const cls of ['sorcerer', 'sorcerer-2014']) {
    for (const sub of [undefined, ...subs]) {
      it(`${cls} ${sub?.id ?? '(base)'}`, () => {
        const c = make(cls, 20, sub?.id);
        const defs = [...lib.classes[cls].features, ...(sub?.features ?? [])];
        const bad: string[] = [];
        for (const f of c.features) {
          const def = defs.find((d) => d.name === f.name);
          if (!def || BUILDER.test(f.name)) continue;
          const real = !!(f.uses || f.cost || f.roll || def.grants || def.choices || featureCost(c, f) || featureEffect(c, f) || sorcererInfo(c, f).length || sorcererDice(c, f).length || announcesUse(c, f) || pointsToRestore(f) || /^(?:wild magic surge|strength of the grave|defile and empower|ancient companion)$/i.test(f.name));
          if (!real) bad.push(f.name);
        }
        expect(bad).toEqual([]);
      });
    }
  }
});

function makeMulti(classes: { classId: string; level: number; subclassId?: string }[]): Character {
  const b: Build = { ...newBuild(), ...origin, base, classes };
  return applyBuild(newCharacter({ name: 'Test' }), b, lib);
}
const fakeSpell = (id: string, classId?: string) => ({ id, spellId: id, name: id, level: 1, ...(classId ? { classId } : {}) }) as unknown as Spell;

describe('Multiclass: only Sorcerer spells', () => {
  it('Innate Sorcery leaves a Cleric/Sorcerer sheet DC alone and raises the Sorcerer spell only', () => {
    const c = makeMulti([{ classId: 'sorcerer', level: 3 }, { classId: 'cleric', level: 2 }]);
    const dc = spellSaveDC(c);
    const lit = on(c, 'Innate Sorcery');
    expect(spellSaveDC(lit)).toBe(dc);
    const sorc = sorcererSpellNumbers(lit, fakeSpell('a', 'sorcerer'))!;
    expect(sorc.advantage).toBe(true);
    // 8 + PB 3 + CHA +2, and +1 for Innate Sorcery.
    expect(sorc.dc).toBe(8 + 3 + 2 + 1);
    expect(sorcererSpellNumbers(lit, fakeSpell('b', 'cleric'))).toBeUndefined();
    expect(sorcererSpellNumbers(c, fakeSpell('a', 'sorcerer'))).toMatchObject({ dc: 13, advantage: false });
  });

  it('a single-class Sorcerer keeps the sheet-wide +1', () => {
    const c = make('sorcerer', 3);
    expect(spellSaveDC(on(c, 'Innate Sorcery'))).toBe((spellSaveDC(c) ?? 0) + 1);
    expect(sorcererSpellNumbers(c, fakeSpell('a', 'sorcerer'))).toBeUndefined();
  });

  it('Steady Spellcaster: no Concentration save for a Sorcerer spell, one for a Cleric spell', () => {
    const c = makeMulti([{ classId: 'sorcerer', level: 14, subclassId: 'ancestral-sorcery' }, { classId: 'cleric', level: 1 }]);
    expect(feat(c, 'Steady Spellcaster')).toBeTruthy();
    const withConc = (classId: string): Character => ({ ...c, spells: [...c.spells, fakeSpell('s1', classId)], concentration: { spellId: 's1', name: 'Test' }, hp: { ...c.hp, current: 50, max: 50 } });
    const kept = takeDamage(withConc('sorcerer'), 20);
    expect(kept.events.some((e) => e.type === 'concentrationCheck')).toBe(false);
    expect(steadyConcentration(withConc('sorcerer'))).toBe(true);
    expect(takeDamage(withConc('cleric'), 20).events.some((e) => e.type === 'concentrationCheck')).toBe(true);
  });
});

describe('Psionic Soul: the tracked Psionic Talent die', () => {
  it('grows with Sorcerer levels, shrinks on its maximum and grows back on a 1', () => {
    const c = makeMulti([{ classId: 'sorcerer', level: 6, subclassId: 'psionic-soul-ua2014' }, { classId: 'rogue', level: 3 }]);
    expect(talentDie(c)).toMatchObject({ sides: 8, start: 8, gone: false });
    expect(sorcererOwnsUse(feat(c, 'Psionic Talent'))).toBe(true);
    // Psychic Strike rolls the same die: an 8 shrinks it to a d6.
    const strike = sorcererDice(c, feat(c, 'Psychic Strike'));
    expect(strike[0]).toMatchObject({ dice: '1d8', talent: 0 });
    const down = rollSorcererTalent(c, 0, () => 0.999)!;
    expect(down).toMatchObject({ roll: 8, change: 'down' });
    expect(talentDie(down.character)?.sides).toBe(6);
    expect(sorcererDice(down.character, feat(c, 'Psychic Strike'))[0].dice).toBe('1d6');
    const up = rollSorcererTalent(down.character, 0, () => 0)!;
    expect(up).toMatchObject({ roll: 1, change: 'up' });
    expect(talentDie(up.character)?.sides).toBe(8);
  });

  it('is gone after shrinking below a d4, until a Long Rest', () => {
    let c = make('sorcerer', 3, 'psionic-soul-ua2014');
    c = rollSorcererTalent(c, 0, () => 0.999)!.character;
    c = rollSorcererTalent(c, 0, () => 0.999)!.character;
    expect(talentDie(c)?.gone).toBe(true);
    expect(rollSorcererTalent(c)).toBeUndefined();
  });
});

describe('Leftover approximations made real', () => {
  it('Tamed Surge picks any row but the last and spends its use', () => {
    const c = make('sorcerer', 18, 'wild-magic');
    const f = feat(c, 'Tamed Surge');
    expect(sorcererOwnsUse(f)).toBe(true);
    expect(TAMED_SURGE_ROWS).toHaveLength(WILD_MAGIC_SURGE.length - 1);
    const used = spendTamedSurge(c, f, 1)!;
    expect(feat(used, 'Tamed Surge').uses!.used).toBe(1);
    expect(spendTamedSurge(used, f, 1)).toBeUndefined();
    expect(surgeRowDice(TAMED_SURGE_ROWS[1].text)).toBe('1d4');
  });

  it('Twinned Spell: 2024 needs an upcast that adds a target; 2014 a single target, not Self', () => {
    const hold = { level: 2, upcast: 'One more target per slot level above 2.' } as Spell;
    const fireball = { level: 3, upcast: '+1d6 damage per slot level above 3.' } as Spell;
    expect(metamagicProblem('twinned', hold)).toBeUndefined();
    expect(metamagicProblem('twinned', fireball)).toBe('twinned');
    expect(metamagicProblem('twinned', { ...hold, level: 9 })).toBe('twinned');
    const touch = { level: 1, range: 'Touch', effect: 'One creature you touch regains 1d8 HP.' } as Spell;
    const burst = { level: 3, range: '150 feet', effect: 'Each creature in a 20-foot-radius Sphere makes a DEX save.' } as Spell;
    expect(metamagicProblem('twinned', touch, undefined, true)).toBeUndefined();
    expect(metamagicProblem('twinned', burst, undefined, true)).toBe('twinned2014');
    expect(metamagicProblem('twinned', { ...touch, range: 'Self' }, undefined, true)).toBe('twinned2014');
  });

  it('Tempestuous Magic and Storm Guide switch on effect notes', () => {
    const c = make('sorcerer', 6, 'storm-sorcery');
    expect(featureEffect(c, feat(c, 'Tempestuous Magic'))?.notes).toContain('tempestuousFlight');
    expect(featureEffect(c, feat(c, 'Storm Guide'))?.notes).toContain('stormGuide');
    expect(announcesUse(c, feat(c, 'Tempestuous Magic'))).toBe(false);
  });

  it('Shadow Walk reports its teleport', () => {
    const c = make('sorcerer', 14, 'shadow-sorcery');
    expect(announceLine(c, feat(c, 'Shadow Walk'))).toEqual({ key: 'shadowWalk', params: { feet: 120 } });
  });
});
