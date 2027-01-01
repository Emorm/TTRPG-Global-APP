import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { hitExtras, rollHitExtras } from '../attacks';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { castSpell, castWays } from '../casting';
import { componentCheck } from '../components';
import { featureSaveDc } from '../featureDc';
import { newCharacter } from '../factory';
import { summarizeItems } from '../items';
import { featureCost, refillOnUse, spendFeature, usesLeft } from '../resources';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const monk = (subclassId: string, level: number): Character => {
  const p = { ...PREMADES.find((x) => x.id === 'monk')!, subclassId };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const feat = (c: Character, name: string) => c.features.find((f) => f.name === name)!;
const focus = (c: Character) => feat(c, "Monk's Focus");

describe('Monk', { timeout: 60_000 }, () => {
  it('Deflect Attacks reduces damage for free; redirecting costs 1 Focus Point', () => {
    const c = monk('warrior-of-the-open-hand', 5);
    expect(featureCost(c, feat(c, 'Deflect Attacks'))).toBeUndefined();
    expect(featureCost(c, feat(c, 'Deflect Attacks: Redirect'))?.amount).toBe(1);
    expect(feat(c, 'Deflect Attacks: Redirect').roll?.dice).toBe('1d8+1d8+{mod:dex}');
  });

  it('features that only change another feature’s spending cost nothing (Heightened Focus)', () => {
    const c = monk('warrior-of-the-open-hand', 10);
    expect(featureCost(c, feat(c, 'Heightened Focus'))).toBeUndefined();
    expect(feat(c, 'Heightened Focus').roll?.kind).toBe('temp');
  });

  it('save DCs: Stunning Strike and Quivering Palm use the Focus DC', () => {
    const c = monk('warrior-of-the-open-hand', 17);
    const dc = featureSaveDc(c, focus(c))!.dc;
    expect(featureSaveDc(c, feat(c, 'Stunning Strike'))?.dc).toBe(dc);
    expect(featureSaveDc(c, feat(c, 'Quivering Palm'))?.dc).toBe(dc);
  });

  it('Uncanny Metabolism gives all Focus Points back', () => {
    const c = monk('warrior-of-the-open-hand', 5);
    const tired = spendFeature(c, feat(c, 'Flurry of Blows'))!;
    expect(usesLeft(focus(tired))).toBe(4);
    expect(usesLeft(focus(refillOnUse(tired, feat(tired, 'Uncanny Metabolism'))))).toBe(5);
  });

  it('Hand of Ultimate Mercy spends its daily use and 5 Focus Points', () => {
    const c = monk('mercy', 17);
    const f = feat(c, 'Hand of Ultimate Mercy');
    const after = spendFeature(c, f)!;
    expect(usesLeft(focus(after))).toBe(12);
    expect(usesLeft(feat(after, 'Hand of Ultimate Mercy'))).toBe(0);
    expect(spendFeature(after, feat(after, 'Hand of Ultimate Mercy'))).toBeUndefined();
    expect(f.roll?.kind).toBe('other');
    expect(feat(c, 'Hand of Healing').roll?.touch).toBe(true);
  });

  it('Shadow Arts: Darkness costs 1 Focus Point, no slots, no components', () => {
    const c = monk('shadow-monk', 5);
    const dark = c.spells.find((s) => s.spellId === 'darkness')!;
    const ways = castWays(c, dark);
    expect(ways.map((w) => w.kind)).toEqual(['free']);
    expect(ways[0]).toMatchObject({ left: 5 });
    expect(componentCheck(c, dark, lib.spells['darkness'], lib.items).exempt).toBe('feature');
    const cast = castSpell(c, dark.id, ways[0])!;
    expect(usesLeft(focus(cast.character))).toBe(4);
  });

  it('Hand of Harm is offered on Unarmed Strikes only', () => {
    const c = monk('mercy', 5);
    const attacks = summarizeItems(c, lib).attacks;
    const unarmed = attacks.find((a) => a.name === 'Unarmed Strike')!;
    expect(hitExtras(c, unarmed).some((x) => /Hand of Harm/.test(x.name))).toBe(true);
    const weapon = attacks.find((a) => a.name !== 'Unarmed Strike');
    if (weapon) expect(hitExtras(c, weapon).some((x) => /Hand of Harm/.test(x.name))).toBe(false);
  });

  it('Improved Shadow Step’s Focus Point is optional', () => {
    const c = monk('shadow-monk', 11);
    expect(featureCost(c, feat(c, 'Improved Shadow Step'))?.optional).toBe(true);
  });

  it('Stunning Strike is offered on a hit with its DC and spends 1 Focus Point', () => {
    const c = monk('warrior-of-the-open-hand', 5);
    const unarmed = summarizeItems(c, lib).attacks.find((a) => a.name === 'Unarmed Strike')!;
    const stun = hitExtras(c, unarmed).find((x) => x.name === 'Stunning Strike')!;
    expect(stun.rider).toBe(`DC ${featureSaveDc(c, focus(c))!.dc} CON save or Stunned`);
    const out = rollHitExtras(c, [stun]);
    expect(out.rolls[0]).toMatchObject({ rider: true, total: 0 });
    expect(usesLeft(focus(out.character))).toBe(4);
  });
});
