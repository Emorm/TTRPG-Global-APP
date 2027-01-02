import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { druid as druidClass } from '../../content/srd/classes/druid';
import { PREMADES } from '../../content/premades';
import type { BeastDef } from '../../content/types';
import { abilityModifier, spellSaveDC } from '../abilities';
import { damageTypeChoices, featureRollExpression, hitExtras } from '../attacks';
import { applyBuild, applyStartingEquipment, buildLibrary, newBuild, premadeBuild, refreshCharacter, setChoice, type Build } from '../builder';
import { castingBlocked, castSpell, castWays, concentrationSaveBonus } from '../casting';
import { regainOwner, regainWithFeature } from '../cleric';
import { companionStats, familiarForms, familiarFromWildCompanion, restCompanions, suggestedCompanions, wildCompanionHours } from '../companions';
import { featureFoci } from '../components';
import {
  canShapeForSlot,
  cosmicOmen,
  druidButtons,
  druidLines,
  natureMagician,
  natureMagicianOptions,
  naturalRecoveryFor,
  potentRange,
  resurgenceSlots,
  slotForWildShape,
  wildShapeForSlot,
} from '../druid';
import { endEffectsOnAttack, featureEffect, startEffect } from '../effects';
import { newCharacter } from '../factory';
import { FORM_ATTACK_PREFIX, WEAPON_ATTACK_PREFIX } from '../items';
import { activeMods, sumMods } from '../modifiers';
import { buildRuleSet } from '../modules';
import { slotRestoreLevel } from '../paladin';
import { concentrationSave, saveBonus, skillBonus, skillCheck } from '../proficiency';
import { featureCost, onInitiative, spendFeature, spendFeatureWithSlot, usesLeft } from '../resources';
import { featureSaveDc } from '../featureDc';
import { recoverSlots, slotRecoveries } from '../slotRecovery';
import { spellSlots } from '../spellcasting';
import { spellNumbers } from '../spellMath';
import type { Character } from '../types';
import { longRest, shortRest } from '../vitals';
import { transform, wildShapeLimits, wildShapeUsesLeft } from '../wildShape';
import { auditSubclasses, textOnlyFeatures } from './featureAudit';

const lib = buildLibrary(BUILT_IN_PACKS);

/** The Druid premade (Hertta) with another circle and preferences, at a level. */
const druid = (subclassId: string, level: number, prefer: string[] = []): Character => {
  const base = PREMADES.find((x) => x.id === 'druid')!;
  const p = { ...base, subclassId, prefer: [...prefer, ...base.prefer] };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const feat = (c: Character, name: string) => {
  const f = c.features.find((x) => x.name === name);
  if (!f) throw new Error(`no feature ${name}: ${c.features.map((x) => x.name).join(', ')}`);
  return f;
};
const has = (c: Character, name: string) => c.features.some((x) => x.name === name);
const spell = (c: Character, id: string) => {
  const s = c.spells.find((x) => x.spellId === id);
  if (!s) throw new Error(`no spell ${id}`);
  return s;
};
const wis = (c: Character) => abilityModifier(c.abilities.wis);
const rest = (c: Character) => (longRest(c, buildRuleSet(), { place: 'standard' }) as { result: { character: Character } }).result.character;
const spendAll = (c: Character, name: string): Character => ({ ...c, features: c.features.map((f) => (f.name === name && f.uses ? { ...f, uses: { ...f.uses, used: f.uses.max } } : f)) });
const spentSlot = (c: Character, level: number): Character => {
  const slotsUsed = [...c.slotsUsed];
  while (slotsUsed.length < level) slotsUsed.push(0);
  slotsUsed[level - 1] = (slotsUsed[level - 1] ?? 0) + 1;
  return { ...c, slotsUsed };
};
const beast = (pred: (b: BeastDef) => boolean) => {
  const b = Object.values(lib.beasts).find((x) => x.source === 'srd' && /beast/i.test(x.type) && x.actions.some((a) => a.toHit !== undefined && a.damage) && pred(x));
  if (!b) throw new Error('no beast');
  return b;
};
const shape = (c: Character, b: BeastDef, how: 'wildShape' | 'polymorph' = 'wildShape') => refreshCharacter(transform(c, b, how, wildShapeLimits(c)), lib);

describe('Druid (2024) class table and core features', { timeout: 120_000 }, () => {
  it('cantrips, prepared spells and Wild Shape uses follow the class table', () => {
    expect(druidClass.spellcasting?.cantrips).toEqual([2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4]);
    expect(druidClass.spellcasting?.prepared).toEqual([4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22]);
    expect(has(druid('land', 1), 'Wild Shape')).toBe(false);
    for (const [level, uses] of [[2, 2], [5, 2], [6, 3], [16, 3], [17, 4], [20, 4]] as const) expect(feat(druid('land', level), 'Wild Shape').uses).toMatchObject({ max: uses, recharge: 'long' });
    // One use back on a Short Rest.
    const c = spendAll(druid('land', 6), 'Wild Shape');
    expect(usesLeft(feat(shortRest(c).character, 'Wild Shape'))).toBe(1);
    expect(usesLeft(feat(rest(c), 'Wild Shape'))).toBe(3);
  });

  it('Druidic: the language and Speak with Animals always prepared', () => {
    const c = druid('land', 1);
    expect(c.training.languages).toMatch(/Druidic/);
    expect(spell(c, 'speak-with-animals').alwaysPrepared).toBe(true);
  });

  it('Primal Order: Warden gives Medium armor and Martial weapons; Magician a cantrip and WIS (min +1) on Arcana and Nature', () => {
    const warden = druid('land', 1);
    expect(warden.training.armor).toContain('medium');
    expect(warden.training.weapons).toContain('martial');
    const magician = druid('land', 1, ['magician']);
    expect(magician.training.armor).not.toContain('medium');
    const bonus = Math.max(1, wis(magician));
    expect(skillBonus(magician, 'arcana') - skillBonus(warden, 'arcana')).toBe(bonus);
    expect(skillBonus(magician, 'nature') - skillBonus(warden, 'nature')).toBe(bonus);
    expect(skillBonus(magician, 'survival')).toBe(skillBonus(warden, 'survival'));
    expect(magician.spells.filter((s) => s.level === 0 && s.classId === 'druid').length).toBe(warden.spells.filter((s) => s.level === 0 && s.classId === 'druid').length + 1);
  });

  it('Druidic Focus: a Druid casts through one; the Star Map is a focus too', () => {
    const c = druid('land', 1);
    expect(c.inventory.some((i) => /druidic focus/i.test(i.name))).toBe(true);
    const stars = druid('stars', 3);
    expect(featureFoci(stars.features).granted.map((f) => f.name)).toContain('Star Map');
  });

  it('Wild Shape: 4 forms CR 1/4 without flying at 2, 6 at CR 1/2 at 4, 8 at CR 1 with flying at 8; Temporary HP = level; hours = half', () => {
    const at = (level: number) => wildShapeLimits(druid('land', level))!;
    expect(at(2)).toMatchObject({ maxCr: 0.25, fly: false, swim: true, knownForms: 4, tempHp: 2, hours: 1, replacesHp: false });
    expect(at(4)).toMatchObject({ maxCr: 0.5, fly: false, knownForms: 6, tempHp: 4, hours: 2 });
    expect(at(8)).toMatchObject({ maxCr: 1, fly: true, knownForms: 8, tempHp: 8, hours: 4 });
    expect(at(8).acFloor).toBeUndefined();
    const c = druid('land', 4);
    const wolf = beast((b) => b.cr <= 0.5 && !b.speed.fly);
    const shaped = shape(c, wolf);
    expect(usesLeft(feat(shaped, 'Wild Shape'))).toBe(1);
    expect(shaped.hp.temp).toBe(4);
    expect(shaped.hp.max).toBe(c.hp.max);
    expect(shaped.armorClass).toBe(wolf.ac);
    expect(shaped.abilities.wis).toBe(c.abilities.wis);
    expect(shaped.abilities.str).toBe(wolf.abilities.str);
    // No spells in Wild Shape before Beast Spells.
    expect(castingBlocked(shaped)).toBe('wildShape');
  });

  it('Wild Companion: a Wild Shape use or a spell slot; the familiar is offered and leaves after a Long Rest', () => {
    const c = druid('land', 2);
    const wc = feat(c, 'Wild Companion');
    expect(featureCost(c, wc)).toMatchObject({ amount: 1, orSlot: 1 });
    expect(usesLeft(feat(spendFeature(c, wc)!, 'Wild Shape'))).toBe(1);
    const paid = spendFeatureWithSlot(c, wc)!;
    expect(paid.slotsUsed[0]).toBe(1);
    expect(usesLeft(feat(paid, 'Wild Shape'))).toBe(2);
    expect(suggestedCompanions(c)).toContain('familiar');
    expect(familiarFromWildCompanion(c)).toBe(true);
    const owl = Object.values(lib.beasts).find((b) => b.id === 'owl')!;
    const withPet: Character = { ...c, companions: [{ id: 'p', name: 'Pip', kind: 'familiar', beastId: owl.id, untilLongRest: true, hp: { current: 1, max: 1, temp: 0 } }, { id: 'q', name: 'Old', kind: 'familiar', beastId: owl.id, hp: { current: 0, max: 1, temp: 0 } }] };
    expect(restCompanions(withPet).companions?.map((x) => x.name)).toEqual(['Old']);
  });

  it('Wild Resurgence: a slot for a Wild Shape use only with none left; once per Long Rest a Wild Shape use for a level 1 slot', () => {
    expect(has(druid('land', 4), 'Wild Resurgence')).toBe(false);
    const c = druid('land', 5);
    expect(feat(c, 'Wild Resurgence').uses).toMatchObject({ max: 1, recharge: 'long' });
    expect(resurgenceSlots(c)).toEqual([]);
    const empty = spendAll(c, 'Wild Shape');
    expect(resurgenceSlots(empty)[0]).toEqual({ kind: 'slot', level: 1 });
    const back = slotForWildShape(empty, { kind: 'slot', level: 3 })!;
    expect(back.slotsUsed[2]).toBe(1);
    expect(usesLeft(feat(back, 'Wild Shape'))).toBe(1);
    expect(slotForWildShape(back)).toBeUndefined();
    // A Wild Shape use for a level 1 slot: needs a spent level 1 slot; once per Long Rest.
    expect(canShapeForSlot(c)).toBe(false);
    const tired = spentSlot(c, 1);
    const slot = wildShapeForSlot(tired)!;
    expect(slot.slotsUsed[0]).toBe(0);
    expect(usesLeft(feat(slot, 'Wild Shape'))).toBe(1);
    expect(wildShapeForSlot(spentSlot(slot, 1))).toBeUndefined();
    expect(canShapeForSlot(spentSlot(rest(slot), 1))).toBe(true);
    // No stray Use or slot buttons read from its text.
    expect(featureCost(c, feat(c, 'Wild Resurgence'))).toBeUndefined();
    expect(slotRestoreLevel(feat(c, 'Wild Resurgence'))).toBeUndefined();
  });

  it('Elemental Fury: Potent Spellcasting adds WIS to Druid cantrips and 300 ft of range at 15', () => {
    const c7 = druid('land', 7, ['potent-spellcasting']);
    const flame = spell(c7, 'produce-flame');
    expect(spellNumbers(c7, flame)[0].parts.some((p) => p.label === 'Potent Spellcasting')).toBe(true);
    expect(potentRange(c7, flame)).toBeUndefined();
    const c15 = druid('land', 15, ['potent-spellcasting']);
    const wisp = { level: 0, classId: 'druid', range: '60 feet' };
    expect(potentRange(c15, wisp)).toBe('360 feet');
    // Touch, Self and 5-foot cantrips don't change, nor other classes' cantrips or leveled spells.
    expect(potentRange(c15, { level: 0, classId: 'druid', range: 'Touch' })).toBeUndefined();
    expect(potentRange(c15, { level: 0, classId: 'druid', range: '5 feet' })).toBeUndefined();
    expect(potentRange(c15, { ...wisp, classId: 'wizard' })).toBeUndefined();
    expect(potentRange(c15, { ...wisp, level: 1 })).toBeUndefined();
    expect(potentRange(druid('land', 15, ['primal-strike']), wisp)).toBeUndefined();
  });

  it('Primal Strike: 1d8 once per turn on weapon hits and Wild Shape attacks (not Polymorph), 2d8 at 15', () => {
    const c7 = druid('land', 7, ['primal-strike']);
    const weapon = c7.attacks.find((a) => a.id.startsWith(WEAPON_ATTACK_PREFIX))!;
    const strike = hitExtras(c7, weapon).find((x) => x.name === 'Primal Strike')!;
    expect(strike).toMatchObject({ dice: '1d8', oncePerTurn: true, label: 'Cold, Fire, Lightning or Thunder' });
    const c15 = druid('land', 15, ['primal-strike']);
    expect(hitExtras(c15, c15.attacks.find((a) => a.id.startsWith(WEAPON_ATTACK_PREFIX))!).find((x) => x.name === 'Primal Strike')?.dice).toBe('2d8');
    const wolf = beast((b) => b.cr <= 1 && !b.speed.fly);
    const shaped = shape(c7, wolf);
    const bite = shaped.attacks.find((a) => a.id.startsWith(FORM_ATTACK_PREFIX))!;
    expect(hitExtras(shaped, bite).map((x) => x.name)).toEqual(['Primal Strike']);
    const poly = shape(c7, wolf, 'polymorph');
    expect(hitExtras(poly, poly.attacks.find((a) => a.id.startsWith(FORM_ATTACK_PREFIX))!)).toEqual([]);
    // Potent Spellcasting has no on-hit dice.
    const potent = druid('land', 7, ['potent-spellcasting']);
    expect(hitExtras(potent, potent.attacks.find((a) => a.id.startsWith(WEAPON_ATTACK_PREFIX))!).some((x) => x.name === 'Primal Strike')).toBe(false);
  });

  it('Beast Spells (18): casting in Wild Shape, except with a costly Material component', () => {
    const wolf = beast((b) => b.cr <= 1 && !b.speed.fly);
    expect(castingBlocked(shape(druid('land', 17), wolf))).toBe('wildShape');
    const c18 = shape(druid('land', 18), wolf);
    expect(castingBlocked(c18, 'a sprig of mistletoe')).toBeUndefined();
    expect(castingBlocked(c18, 'a diamond worth 500+ GP, which the spell consumes')).toBe('wildShape');
  });

  it('Archdruid (20): Evergreen Wild Shape on Initiative with no uses; Nature Magician turns uses into one slot, 2 levels each, once per Long Rest', () => {
    const c = druid('land', 20);
    expect(has(c, 'Archdruid') && has(c, 'Evergreen Wild Shape') && has(c, 'Nature Magician')).toBe(true);
    expect(onInitiative(c).refills).toEqual([]);
    const one = { ...c, features: c.features.map((f) => (f.name === 'Wild Shape' ? { ...f, uses: { ...f.uses!, used: 3 } } : f)) };
    expect(onInitiative(one).refills).toEqual([]);
    const empty = spendAll(c, 'Wild Shape');
    const r = onInitiative(empty);
    expect(r.refills[0]).toMatchObject({ from: 0, to: 1 });
    expect(usesLeft(feat(r.character, 'Wild Shape'))).toBe(1);
    // Nature Magician: needs spent slots; 2 uses make a level 4 slot.
    expect(natureMagicianOptions(c)).toEqual([]);
    const spent = spentSlot(spentSlot(spentSlot(c, 2), 4), 8);
    expect(natureMagicianOptions(spent)).toEqual([{ level: 2, uses: 1 }, { level: 4, uses: 2 }, { level: 8, uses: 4 }]);
    const made = natureMagician(spent, 4)!;
    expect(made.slotsUsed[3]).toBe(0);
    expect(usesLeft(feat(made, 'Wild Shape'))).toBe(2);
    expect(natureMagicianOptions(made)).toEqual([]);
    expect(natureMagician(made, 2)).toBeUndefined();
  });

  it('every circle builds at every level with its features and the right Wild Shape uses', () => {
    const table = druidClass.columns![0].values as number[];
    const expected: Record<string, [string, number][]> = {
      land: [["Land's Aid", 3], ['Natural Recovery', 6], ['Natural Recovery: Free Circle Spell', 6], ["Nature's Ward", 10], ["Nature's Sanctuary", 14]],
      moon: [['Circle Forms', 3], ['Improved Circle Forms', 6], ['Moonlight Step', 10], ['Lunar Form', 14]],
      sea: [['Wrath of the Sea', 3], ['Aquatic Affinity', 6], ['Stormborn', 10], ['Oceanic Gift', 14]],
      stars: [['Star Map', 3], ['Starry Form', 3], ['Cosmic Omen', 6], ['Twinkling Constellations', 10], ['Full of Stars', 14]],
      vermin: [['Vermin Companions', 3], ['Strengthened Swarm', 6], ['Vermin Protectors', 10], ['Vermin Dominion', 14]],
    };
    const base: [string, number][] = [['Spellcasting', 1], ['Druidic', 1], ['Wild Shape', 2], ['Wild Companion', 2], ['Wild Resurgence', 5], ['Improved Elemental Fury', 15], ['Beast Spells', 18], ['Archdruid', 20]];
    for (const [sub, list] of Object.entries(expected)) {
      for (let level = 1; level <= 20; level++) {
        const c = druid(sub, level);
        for (const [name, at] of [...base, ...list]) expect(has(c, name), `${sub} ${level} ${name}`).toBe(level >= at);
        if (level >= 2) expect(feat(c, 'Wild Shape').uses?.max, `${sub} ${level}`).toBe(table[level - 1]);
        expect(spellSlots(c).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
      }
    }
    // 100 builds: slow when the whole suite runs at once.
  }, 600_000);
});

describe('Circle of the Land', { timeout: 60_000 }, () => {
  it("Land's Aid: a Wild Shape use, CON save against the spell DC, 2d6 → 3d6 → 4d6 damage and healing", () => {
    const c = druid('land', 3);
    const aid = feat(c, "Land's Aid");
    expect(featureCost(c, aid)?.owner.name).toBe('Wild Shape');
    expect(featureSaveDc(c, aid)?.dc).toBe(spellSaveDC(c));
    expect(aid.roll).toMatchObject({ dice: '2d6', kind: 'damage', also: { dice: '2d6', kind: 'heal' } });
    expect(feat(druid('land', 10), "Land's Aid").roll?.dice).toBe('3d6');
    expect(feat(druid('land', 14), "Land's Aid").roll?.also?.dice).toBe('4d6');
  });

  it('Natural Recovery: slots worth half the level after a Short Rest, and one free level 1+ Circle spell per Long Rest', () => {
    const c = druid('land', 9, ['temperate']);
    const rec = slotRecoveries(c)[0];
    expect(rec).toMatchObject({ budget: 5, maxLevel: 5 });
    expect(recoverSlots(spentSlot(spentSlot(c, 3), 2), rec.feature.id, [3, 2])?.slotsUsed.slice(0, 3)).toEqual([0, 0, 0]);
    // The free Circle spell: the land's level 1+ spells only, not its cantrip nor other Druid spells.
    const misty = spell(c, 'misty-step');
    expect(misty.from).toMatch(/^Circle of the Land Spells/);
    const free = feat(c, 'Natural Recovery: Free Circle Spell');
    expect(naturalRecoveryFor(c, misty)?.id).toBe(free.id);
    expect(naturalRecoveryFor(c, spell(c, 'tree-stride'))?.id).toBe(free.id);
    expect(naturalRecoveryFor(c, spell(c, 'shocking-grasp'))).toBeUndefined();
    expect(naturalRecoveryFor(c, spell(c, 'cure-wounds'))).toBeUndefined();
    const way = castWays(c, misty).find((w) => w.kind === 'free' && w.featureId === free.id)!;
    // A free cast, but the Material component is still needed.
    expect(way).toMatchObject({ left: 1, max: 1, featureName: 'Natural Recovery: Free Circle Spell', keepsMaterial: true });
    const cast = castSpell(c, misty.id, way)!.character;
    expect(cast.slotsUsed).toEqual(c.slotsUsed);
    expect(usesLeft(feat(cast, 'Natural Recovery: Free Circle Spell'))).toBe(0);
    expect(castWays(cast, spell(cast, 'lightning-bolt')).find((w) => w.kind === 'free')).toMatchObject({ left: 0 });
    expect(usesLeft(feat(rest(cast), 'Natural Recovery: Free Circle Spell'))).toBe(1);
    // Level 5: not yet.
    expect(naturalRecoveryFor(druid('land', 5, ['temperate']), misty)).toBeUndefined();
  });

  it("Nature's Ward: Poisoned immunity and the land's Resistance; Nature's Sanctuary: a Wild Shape use for Half Cover", () => {
    const c = druid('land', 14, ['arid']);
    expect(c.defenses.conditionImmunities).toContain('poisoned');
    expect(c.defenses.resistances).toContain('fire');
    const sanctuary = feat(c, "Nature's Sanctuary");
    expect(featureCost(c, sanctuary)?.owner.name).toBe('Wild Shape');
    const e = featureEffect(c, sanctuary)!;
    expect(e.notes).toContain('halfCover');
    const on = startEffect(c, e);
    expect(sumMods(on, 'ac').flat).toBe(sumMods(c, 'ac').flat + 2);
  });
});

describe('Circle of the Moon', { timeout: 60_000 }, () => {
  it('Circle Forms: CR = level ÷ 3, three times the level in Temporary HP, AC at least 13 + WIS', () => {
    const at = (level: number) => wildShapeLimits(druid('moon', level))!;
    expect(at(3)).toMatchObject({ maxCr: 1, tempHp: 9, fly: false });
    expect(at(6).maxCr).toBe(2);
    expect(at(9).maxCr).toBe(3);
    expect(at(18).maxCr).toBe(6);
    const c = druid('moon', 6);
    expect(at(6).acFloor).toBe(13 + wis(c));
    const weak = beast((b) => b.ac < 13 + wis(c) && b.cr <= 2 && !b.speed.fly);
    const shaped = shape(c, weak);
    expect(shaped.armorClass).toBe(13 + wis(c));
    expect(shaped.hp.temp).toBe(18);
    const tough = { ...weak, id: 'tough', ac: 20 };
    expect(shape(c, tough).armorClass).toBe(20);
  });

  it('Circle spells can be cast in Wild Shape, other spells cannot', () => {
    const c = druid('moon', 9);
    const shaped = shape(c, beast((b) => b.cr <= 3 && !b.speed.fly));
    for (const id of ['moonbeam', 'conjure-animals', 'fount-of-moonlight', 'mass-cure-wounds']) expect(castingBlocked(shaped, 'x', spell(shaped, id)), id).toBeUndefined();
    const other = shaped.spells.find((s) => s.level > 0 && s.classId === 'druid' && !/^Circle of the Moon/.test(s.from ?? ''))!;
    expect(castingBlocked(shaped, undefined, other)).toBe('wildShape');
  });

  it('Improved Circle Forms: WIS to CON saves and Radiant attacks, only in Wild Shape', () => {
    const c = druid('moon', 6);
    const wolf = beast((b) => b.cr <= 2 && !b.speed.fly);
    const shaped = shape(c, wolf);
    const formCon = abilityModifier(wolf.abilities.con) + (shaped.savingThrows.includes('con') ? 2 + Math.floor((6 - 1) / 4) : 0);
    expect(saveBonus(shaped, 'con')).toBe(formCon + wis(c));
    expect(saveBonus(c, 'con')).toBe(abilityModifier(c.abilities.con));
    const bite = shaped.attacks.find((a) => a.id.startsWith(FORM_ATTACK_PREFIX))!;
    expect(damageTypeChoices(shaped, bite)).toEqual(['Radiant']);
    expect(damageTypeChoices(shape(druid('moon', 5), wolf), bite)).toEqual([]);
    expect(activeMods(c).some((m) => m.when === 'wildShape')).toBe(true);
  });

  it('Moonlight Step: WIS uses per Long Rest, a level 2+ slot gives one back; Lunar Form 2d10 only on Wild Shape attacks', () => {
    const c = druid('moon', 14);
    const step = feat(c, 'Moonlight Step');
    expect(step.uses).toMatchObject({ max: Math.max(1, wis(c)), recharge: 'long' });
    expect(slotRestoreLevel(step)).toBe(2);
    const weapon = c.attacks.find((a) => a.id.startsWith(WEAPON_ATTACK_PREFIX))!;
    expect(hitExtras(c, weapon).some((x) => x.name === 'Lunar Form')).toBe(false);
    const shaped = shape(c, beast((b) => b.cr <= 4 && !b.speed.fly));
    const lunar = hitExtras(shaped, shaped.attacks.find((a) => a.id.startsWith(FORM_ATTACK_PREFIX))!).find((x) => x.name === 'Lunar Form')!;
    expect(lunar).toMatchObject({ dice: '2d10', label: 'Radiant', oncePerTurn: true });
  });

  it('Moonlight Step gives Advantage on attack rolls until the next attack roll', () => {
    const c = druid('moon', 10);
    const on = startEffect(c, featureEffect(c, feat(c, 'Moonlight Step'))!);
    expect(sumMods(on, 'attack').advantage).toBe(true);
    const after = endEffectsOnAttack(on);
    expect(after.effects ?? []).toHaveLength(0);
    expect(sumMods(after, 'attack').advantage).toBeFalsy();
  });
});

describe('Circle of the Sea', { timeout: 60_000 }, () => {
  it('Circle spells include Shatter; Wrath of the Sea: a Wild Shape use, CON save against the spell DC, WIS d6 Cold', () => {
    const c = druid('sea', 9);
    expect(spell(c, 'ray-of-frost').level).toBe(0);
    for (const id of ['fog-cloud', 'gust-of-wind', 'shatter', 'thunderwave', 'lightning-bolt', 'water-breathing', 'control-water', 'ice-storm', 'conjure-elemental', 'hold-monster']) expect(spell(c, id).alwaysPrepared, id).toBe(true);
    const wrath = feat(c, 'Wrath of the Sea');
    expect(featureCost(c, wrath)?.owner.name).toBe('Wild Shape');
    expect(featureSaveDc(c, wrath)?.dc).toBe(spellSaveDC(c));
    expect(featureRollExpression(c, wrath.roll!)).toBe(`${Math.max(1, wis(c))}d6`);
    expect(featureEffect(c, wrath)).toBeDefined();
  });

  it('Aquatic Affinity gives a Swim Speed; Stormborn adds flying and Cold, Lightning, Thunder Resistance while Wrath is on', () => {
    expect(druid('sea', 6).senses).toMatch(/Swim Speed/);
    const c3 = druid('sea', 3);
    expect(featureEffect(c3, feat(c3, 'Wrath of the Sea'))?.resistances).toBeUndefined();
    const c10 = druid('sea', 10);
    const on = startEffect(c10, featureEffect(c10, feat(c10, 'Wrath of the Sea'))!);
    expect(on.effects?.[0]).toMatchObject({ resistances: ['cold', 'lightning', 'thunder'], notes: ['flySpeed'] });
  });
});

describe('Circle of the Stars', { timeout: 60_000 }, () => {
  it('Cosmic Omen: even d6 = Weal, odd = Woe, set on the build choice; the sheet shows it after a rebuild', () => {
    const c = druid('stars', 6);
    const f = feat(c, 'Cosmic Omen');
    expect(cosmicOmen(f, 4)?.omen).toBe('weal');
    const o = cosmicOmen(f, 3)!;
    expect(o.omen).toBe('woe');
    const next = applyBuild(c, setChoice(c.build!, o.key!, ['woe']), lib);
    expect(JSON.stringify(next.features)).toMatch(/Woe/);
    expect(cosmicOmen(feat(c, 'Wild Shape'), 2)).toBeUndefined();
  });

  it('Star Map: Guidance and Guiding Bolt prepared, WIS free Guiding Bolts per Long Rest', () => {
    const c = druid('stars', 3);
    expect(spell(c, 'guidance').level).toBe(0);
    const bolt = spell(c, 'guiding-bolt');
    const map = feat(c, 'Star Map');
    expect(map.uses?.max).toBe(Math.max(1, wis(c)));
    const free = castWays(c, bolt).find((w) => w.kind === 'free')!;
    expect(free).toMatchObject({ left: map.uses!.max });
    const cast = castSpell(c, bolt.id, free)!.character;
    expect(usesLeft(feat(cast, 'Star Map'))).toBe(map.uses!.max - 1);
    expect(cast.slotsUsed).toEqual(c.slotsUsed);
  });

  it('Starry Form: a Wild Shape use; Archer 1d8 + WIS Radiant (2d8 at 10), Chalice heals the same, Dragon makes low d20s 10', () => {
    const archer = druid('stars', 3, ['archer']);
    const form = feat(archer, 'Starry Form');
    expect(featureCost(archer, form)?.owner.name).toBe('Wild Shape');
    expect(featureRollExpression(archer, feat(archer, 'Starry Form: Archer').roll!)).toBe(`1d8+${wis(archer)}`);
    expect(featureRollExpression(druid('stars', 10, ['archer']), feat(druid('stars', 10, ['archer']), 'Starry Form: Archer').roll!)).toMatch(/^2d8\+/);
    const chalice = druid('stars', 3, ['chalice']);
    expect(feat(chalice, 'Starry Form: Chalice').roll).toMatchObject({ kind: 'heal', touch: true });
    // The Dragon's numbers come with its own switch, used while Starry Form is on.
    const dragon = druid('stars', 3, ['dragon']);
    const on = startEffect(dragon, featureEffect(dragon, feat(dragon, 'Starry Form: Dragon'))!);
    expect(skillCheck(on, 'arcana').minD20).toBe(10);
    expect(skillCheck(on, 'athletics').minD20).toBeUndefined();
    expect(concentrationSave(on).minD20).toBe(10);
    expect(concentrationSaveBonus(on)).toBe(concentrationSaveBonus(dragon));
    // The Archer's effect has no Dragon numbers.
    expect(featureEffect(archer, form)?.mods).toBeUndefined();
  });

  it('Twinkling Constellations: the Dragon flies; Full of Stars: B/P/S Resistance in Starry Form', () => {
    const d10 = druid('stars', 10, ['dragon']);
    expect(featureEffect(d10, feat(d10, 'Starry Form: Dragon'))?.notes).toEqual(['hoverFly20']);
    const a14 = druid('stars', 14, ['archer']);
    expect(featureEffect(a14, feat(a14, 'Starry Form'))).toMatchObject({ resistances: ['bludgeoning', 'piercing', 'slashing'] });
    expect(featureEffect(druid('stars', 13, ['archer']), feat(druid('stars', 13, ['archer']), 'Starry Form'))?.resistances).toBeUndefined();
  });

  it('Cosmic Omen: a Reaction, WIS uses per Long Rest, 1d6, with Weal or Woe set on the sheet', () => {
    const c = druid('stars', 6, ['woe']);
    const omen = feat(c, 'Cosmic Omen');
    expect(omen).toMatchObject({ activation: 'reaction', uses: { max: Math.max(1, wis(c)), recharge: 'long' } });
    expect(omen.roll?.dice).toBe('1d6');
    expect(has(c, 'Cosmic Omen: Woe')).toBe(true);
  });
});

describe('Circle of Vermin', { timeout: 60_000 }, () => {
  it('swarm familiars with Strengthened Swarm; Vermin Protectors comes back for a Wild Shape use', () => {
    const c3 = druid('vermin', 3);
    const forms = familiarForms(Object.values(lib.beasts), c3).map((b) => b.id);
    expect(forms).toEqual(expect.arrayContaining(['swarm-of-rats', 'swarm-of-bats', 'swarm-of-piranhas']));
    expect(familiarForms(Object.values(lib.beasts), druid('land', 3)).some((b) => b.id === 'swarm-of-rats')).toBe(false);
    const c10 = druid('vermin', 10);
    const rats = lib.beasts['swarm-of-rats'];
    const stats = companionStats(c10, { id: 'r', name: 'Rats', kind: 'familiar', beastId: rats.id, hp: { current: 1, max: 1, temp: 0 } }, lib.beasts)!;
    expect(stats.hp).toBe(rats.hp + 30);
    expect(stats.ac).toBe(rats.ac + wis(c10));
    const prot = feat(c10, 'Vermin Protectors');
    expect(regainOwner(c10, prot)?.name).toBe('Wild Shape');
    expect(featureSaveDc(c10, prot)?.dc).toBe(spellSaveDC(c10));
    const used = spendFeature(c10, prot)!;
    const back = regainWithFeature(used, feat(used, 'Vermin Protectors'))!;
    expect(usesLeft(feat(back, 'Vermin Protectors'))).toBe(1);
    expect(usesLeft(feat(back, 'Wild Shape'))).toBe(feat(c10, 'Wild Shape').uses!.max - 1);
  });

  it('Vermin Protectors is an effect; Swarm Defense (14) adds B/P/S Resistance while it lasts', () => {
    const c10 = druid('vermin', 10);
    expect(featureEffect(c10, feat(c10, 'Vermin Protectors'))?.resistances).toBeUndefined();
    const c14 = druid('vermin', 14);
    const on = startEffect(c14, featureEffect(c14, feat(c14, 'Vermin Protectors'))!);
    expect(on.effects?.[0]).toMatchObject({ resistances: ['bludgeoning', 'piercing', 'slashing'] });
  });
});

describe('Druid (2014)', { timeout: 60_000 }, () => {
  const make2014 = (level: number): Character => {
    const b: Build = { ...newBuild(), speciesId: 'human', size: 'medium', backgroundId: 'acolyte', base: { str: 8, dex: 14, con: 14, int: 10, wis: 16, cha: 10 }, classes: [{ classId: 'druid-2014', level }] };
    return applyBuild(newCharacter({ name: 'Old' }), b, lib);
  };

  it('Wild Companion (2014): the familiar lasts half the Druid level in hours, not until a Long Rest', () => {
    const old = make2014(7);
    const withOpt = { ...old, features: [...old.features, { ...old.features[0], id: 'b:c:druid-2014/opt:druid-2014-wild-companion', name: 'Wild Companion' }] };
    expect(wildCompanionHours(withOpt)).toBe(3);
    expect(wildCompanionHours(druid('land', 7))).toBeUndefined();
  });

  it('Wild Shape: 2 uses per Short Rest, unlimited at 20; the form replaces Hit Points', () => {
    const c2 = make2014(2);
    expect(feat(c2, 'Wild Shape').uses).toMatchObject({ max: 2, recharge: 'short' });
    expect(wildShapeLimits(c2)).toMatchObject({ edition: '2014', replacesHp: true, fly: false, swim: false, maxCr: 0.25 });
    const c20 = make2014(20);
    expect(wildShapeLimits(c20)?.unlimited).toBe(true);
    expect(wildShapeUsesLeft(c20)).toBeUndefined();
    const wolf = beast((b) => b.cr <= 1 && !b.speed.fly);
    const shaped = transform(c20, wolf, 'wildShape', wildShapeLimits(c20));
    expect(usesLeft(feat(shaped, 'Wild Shape'))).toBe(usesLeft(feat(c20, 'Wild Shape')));
  });

  it('Beast Spells (18): no Material components in a form until the Archdruid (20), then only costless ones', () => {
    const wolf = beast((b) => b.cr <= 1 && !b.speed.fly);
    const c18 = transform(make2014(18), wolf, 'wildShape', wildShapeLimits(make2014(18)));
    expect(castingBlocked(c18)).toBeUndefined();
    expect(castingBlocked(c18, 'a sprig of mistletoe')).toBe('wildShape');
    const c20 = transform(make2014(20), wolf, 'wildShape', wildShapeLimits(make2014(20)));
    expect(castingBlocked(c20, 'a sprig of mistletoe')).toBeUndefined();
    expect(castingBlocked(c20, 'a diamond worth 300+ GP')).toBe('wildShape');
  });
});

describe('Druid: every feature does something (audit)', { timeout: 300_000 }, () => {
  for (const cls of ['druid', 'druid-2014']) {
    for (const sub of [undefined, ...auditSubclasses(lib, cls)]) {
      it(`${cls} ${sub ?? '(base)'} at level 20`, () => expect(textOnlyFeatures(lib, cls, sub)).toEqual([]));
    }
  }

  it('Circle Forms shows the CR, the AC floor and the Temporary HP', () => {
    const c = druid('moon', 9);
    expect(druidLines(c, feat(c, 'Circle Forms'))).toEqual([{ key: 'circleForms', params: { cr: 3, ac: 13 + wis(c), temp: 27 } }]);
  });

  it('Vermin Dominion shows the spell save DC; Sacrosanct Land halves a hit with its button', () => {
    const v = druid('vermin', 14);
    expect(druidLines(v, feat(v, 'Vermin Dominion'))).toEqual([{ key: 'verminDominion', params: { dc: spellSaveDC(v) } }]);
    const p = druid('preservation', 14);
    expect(druidButtons(p, feat(p, 'Sacrosanct Land'))).toEqual([{ kind: 'announce', line: { key: 'sacrosanctLand' } }]);
  });
});
