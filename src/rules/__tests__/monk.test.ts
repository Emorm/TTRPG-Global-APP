import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { damageTypeChoices, hitExtras, rollHitExtras, withDamageType } from '../attacks';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { castLevel, castSpell, castWays } from '../casting';
import { componentCheck } from '../components';
import { featureSaveDc } from '../featureDc';
import { newCharacter } from '../factory';
import { summarizeItems } from '../items';
import { flurryStrikes } from '../monk';
import { featureEffect, startEffect } from '../effects';
import { castOptions } from '../spellcasting';
import { focusSlotsToRecover, focusToSlot, slotToFocus } from '../slotRecovery';
import { featureCost, initiativeRefill, onInitiative, refillOnUse, spendFeature, spendUses, usesLeft } from '../resources';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const monk = (subclassId: string, level: number): Character => {
  const p = { ...PREMADES.find((x) => x.id === 'monk')!, subclassId };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const feat = (c: Character, name: string) => c.features.find((f) => f.name === name)!;
const focus = (c: Character) => feat(c, "Monk's Focus");
const monkAs = (classId: string, subclassId: string, level: number): Character => {
  const p = { ...PREMADES.find((x) => x.id === 'monk')!, classId, subclassId };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const unarmedOf = (c: Character) => summarizeItems(c, lib).attacks.find((a) => a.name === 'Unarmed Strike')!;
const attune = (c: Character) => startEffect(c, featureEffect(c, feat(c, 'Elemental Attunement'))!);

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

  it('Perfect Focus: rolling Initiative with 3 or fewer Focus Points tops them up to 4', () => {
    const c = monk('warrior-of-the-open-hand', 15);
    const low = spendUses(c, focus(c).id, 14)!;
    expect(usesLeft(focus(low))).toBe(1);
    const r = initiativeRefill(low, feat(low, 'Perfect Focus'))!;
    expect(r).toMatchObject({ from: 1, to: 4 });
    const after = onInitiative(low);
    expect(usesLeft(focus(after.character))).toBe(4);
    expect(after.refills).toHaveLength(1);
    // 4 or more: nothing happens.
    const four = spendUses(c, focus(c).id, 11)!;
    expect(initiativeRefill(four, feat(four, 'Perfect Focus'))).toBeUndefined();
    expect(onInitiative(four).character).toBe(four);
    // Before Monk 15 nothing refills.
    const l14 = monk('warrior-of-the-open-hand', 14);
    expect(onInitiative(spendUses(l14, focus(l14).id, 14)!).refills).toEqual([]);
  });

  it('Perfect Self (2014): Initiative with no ki left gives 4 ki back', () => {
    const c = monkAs('monk-2014', 'shadow-2014', 20);
    const ki = feat(c, 'Ki');
    expect(onInitiative(spendUses(c, ki.id, 19)!).refills).toEqual([]);
    const empty = spendUses(c, ki.id, 20)!;
    expect(usesLeft(feat(onInitiative(empty).character, 'Ki'))).toBe(4);
  });

  it('Empowered Strikes: the Unarmed Strike can deal Force damage', () => {
    const l5 = monk('warrior-of-the-open-hand', 5);
    expect(damageTypeChoices(l5, unarmedOf(l5))).toEqual([]);
    const c = monk('warrior-of-the-open-hand', 6);
    const unarmed = unarmedOf(c);
    expect(unarmed.damage).toMatch(/Bludgeoning$/);
    expect(damageTypeChoices(c, unarmed)).toEqual(['Force']);
    expect(withDamageType(unarmed, 'Force').damage).toBe(unarmed.damage.replace(/Bludgeoning$/, 'Force'));
    const weapon = summarizeItems(c, lib).attacks.find((a) => a.name !== 'Unarmed Strike');
    if (weapon) expect(damageTypeChoices(c, weapon)).toEqual([]);
  });

  it('Elemental Attunement adds the five elements to the Unarmed Strike while it is on', () => {
    const c = monk('elements', 6);
    expect(damageTypeChoices(c, unarmedOf(c))).toEqual(['Force']);
    const on = attune(c);
    expect(damageTypeChoices(on, unarmedOf(on))).toEqual(['Force', 'Acid', 'Cold', 'Fire', 'Lightning', 'Thunder']);
  });

  it('Elemental Epitome’s extra die only while Elemental Attunement is on', () => {
    const c = monk('elements', 17);
    const name = (x: { name: string }) => /Empowered Strikes \(attuned/.test(x.name);
    expect(hitExtras(c, unarmedOf(c)).some(name)).toBe(false);
    const on = attune(c);
    const extra = hitExtras(on, unarmedOf(on)).find(name)!;
    expect(extra).toMatchObject({ dice: '1d12', oncePerTurn: true });
  });

  it('Flurry of Blows: two Unarmed Strikes, three from Monk level 10', () => {
    const l9 = monk('warrior-of-the-open-hand', 9);
    const l10 = monk('warrior-of-the-open-hand', 10);
    expect(flurryStrikes(l9, feat(l9, 'Flurry of Blows'))).toBe(2);
    expect(flurryStrikes(l10, feat(l10, 'Flurry of Blows'))).toBe(3);
    expect(flurryStrikes(l10, feat(l10, 'Patient Defense'))).toBeUndefined();
  });

  it('Mystic Focus: a slot gives Focus Points equal to its level; Focus Points recover a slot', () => {
    const c = monk('mystic-arts', 7);
    const tired = spendUses(c, focus(c).id, 5)!;
    const slot = castOptions(tired, 1)[0];
    expect(slot.level).toBe(1);
    const gained = slotToFocus(tired, slot)!;
    expect(usesLeft(focus(gained))).toBe(3);
    expect(gained.slotsUsed[0]).toBe(1);
    // Level 2 slots need Monk level 7; a level 1 slot costs 2 points.
    expect(focusSlotsToRecover(gained)).toEqual([1]);
    const back = focusToSlot(gained, 1)!;
    expect(back.slotsUsed[0]).toBe(0);
    expect(usesLeft(focus(back))).toBe(1);
    expect(focusToSlot(back, 1)).toBeUndefined();
    // Full Focus: nothing to regain.
    expect(slotToFocus(c, castOptions(c, 1)[0])).toBeUndefined();
  });

  it('2014 Way of Shadow: its spells cost 2 ki each, no slots, no material', () => {
    for (const classId of ['monk', 'monk-2014']) {
      const c = monkAs(classId, 'shadow-2014', 5);
      const pool = classId === 'monk' ? focus(c) : feat(c, 'Ki');
      for (const id of ['darkness', 'darkvision', 'pass-without-trace', 'silence']) {
        const s = c.spells.find((x) => x.spellId === id || x.spellId === `${id}-2014`)!;
        const ways = castWays(c, s);
        // No slots (Silence may also go as a ritual).
        expect(ways.filter((w) => w.kind !== 'ritual').map((w) => w.kind)).toEqual(['free']);
        expect(ways[0]).toMatchObject({ left: 2 });
        // Its material is waived (Silence has none).
        if (lib.spells[s.spellId!].components.m) expect(componentCheck(c, s, lib.spells[s.spellId!], lib.items).exempt).toBe('feature');
        const cast = castSpell(c, s.id, ways[0])!;
        expect(usesLeft(cast.character.features.find((f) => f.id === pool.id)!)).toBe(3);
      }
    }
  });

  it('2014 Four Elements: discipline spells cost their ki, no slots', () => {
    const p = { ...PREMADES.find((x) => x.id === 'monk')!, classId: 'monk-2014', subclassId: 'four-elements-2014' };
    const b = premadeBuild(p, lib, 6);
    const key = Object.keys(b.choices).find((k) => k.endsWith('/disciplines'))!;
    b.choices[key] = ['fist-of-four-thunders'];
    const c = refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), b, lib), lib);
    const s = c.spells.find((x) => x.spellId?.startsWith('thunderwave'))!;
    const ways = castWays(c, s);
    // Monk 6: up to 3 ki per discipline spell, so Thunderwave also goes at level 2 for 3 ki.
    expect(ways).toEqual([
      { kind: 'free', left: 3, max: 3 },
      { kind: 'free', level: 2, cost: 3, left: 2, max: 2 },
    ]);
    const cast = castSpell(c, s.id, ways[0])!;
    expect(usesLeft(feat(cast.character, 'Ki'))).toBe(4);
    const raised = castSpell(c, s.id, ways[1])!;
    expect(usesLeft(feat(raised.character, 'Ki'))).toBe(3);
    expect(castLevel(s, ways[1])).toBe(2);
    expect(raised.events[0]).toMatchObject({ level: 2 });
  });
});
