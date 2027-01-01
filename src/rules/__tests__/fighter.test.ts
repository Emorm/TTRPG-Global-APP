import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { FIGHTING_STYLES_TCE } from '../../content/legacy/classes-1';
import { fighter as fighterClass } from '../../content/srd/classes/fighter';
import { PREMADES } from '../../content/premades';
import { abilityModifier, pbOf } from '../abilities';
import { critOn, featureRollExpression, hitExtras, masteryAfterRoll, rollHitExtras } from '../attacks';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { regainOwner, regainWithFeature } from '../cleric';
import { featureEffect, startEffect } from '../effects';
import { featureSaveDc } from '../featureDc';
import { newCharacter } from '../factory';
import {
  afterCritNotes,
  afterMissNotes,
  attackActionNotes,
  attacksPerAction,
  deathSaveCritOn,
  gainHeroicInspiration,
  givesHeroicInspiration,
  masteryOptions,
  triggeredBy,
  withMastery,
} from '../fighter';
import { WEAPON_ATTACK_PREFIX } from '../items';
import { buildRuleSet } from '../modules';
import { sumMods } from '../modifiers';
import { deathSaveTest, initiativeTest, saveBonus } from '../proficiency';
import { featureCost, onInitiative, refillOnUse, spendFeature, usesLeft } from '../resources';
import { spellSlots } from '../spellcasting';
import type { Attack, Character } from '../types';
import { deathSave } from '../vitals';

const lib = buildLibrary(BUILT_IN_PACKS);

/** The Fighter premade (Daeran) with another subclass, class version and preferences, at a level. */
const fighter = (subclassId: string, level: number, opts: { classId?: string; prefer?: string[]; base?: Partial<Character['abilities']> } = {}): Character => {
  const base = PREMADES.find((x) => x.id === 'fighter')!;
  const p = { ...base, subclassId, base: { ...base.base, ...opts.base }, ...(opts.classId ? { classId: opts.classId } : {}), prefer: [...(opts.prefer ?? []), 'Javelin', 'Greatsword', ...base.prefer] };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const legacy = (subclassId: string, level: number, prefer: string[] = [], base: Partial<Character['abilities']> = {}) => fighter(subclassId, level, { classId: 'fighter-2014', prefer, base });
const feat = (c: Character, name: string) => {
  const f = c.features.find((x) => x.name === name);
  if (!f) throw new Error(`${name} missing: ${c.features.map((x) => x.name).join(', ')}`);
  return f;
};
const has = (c: Character, name: string) => c.features.some((x) => x.name === name);
const ending = (c: Character, suffix: string) => {
  const f = c.features.find((x) => x.name.endsWith(suffix));
  if (!f) throw new Error(`…${suffix} missing: ${c.features.map((x) => x.name).join(', ')}`);
  return f;
};
const spendAll = (c: Character, name: string): Character => ({ ...c, features: c.features.map((f) => (f.name === name && f.uses ? { ...f, uses: { ...f.uses, used: f.uses.max } } : f)) });
const mod = (c: Character, a: keyof Character['abilities']) => abilityModifier(c.abilities[a]);
const weapon = (c: Character) => c.attacks.find((a) => a.id.startsWith(WEAPON_ATTACK_PREFIX) && a.id !== `${WEAPON_ATTACK_PREFIX}unarmed` && a.mastery)!;
/** A melee weapon row (the 2014 Fighter has no Weapon Mastery). */
const melee = (c: Character) => c.attacks.find((a) => a.id.startsWith(WEAPON_ATTACK_PREFIX) && a.id !== `${WEAPON_ATTACK_PREFIX}unarmed` && !/Ammunition/.test(a.notes))!;
const unarmed = (c: Character) => c.attacks.find((a) => a.id === `${WEAPON_ATTACK_PREFIX}unarmed`)!;
const ranged = (c: Character): Attack => ({ id: `${WEAPON_ATTACK_PREFIX}bow`, name: 'Longbow', bonus: '+7', damage: '1d8+3 Piercing', range: '150/600', notes: 'Ammunition (150/600), Heavy, Two-Handed' });
const turnOn = (c: Character, name: string): Character => {
  const f = feat(c, name);
  const paid = f.uses ? spendFeature(c, f)! : c;
  return refreshCharacter(startEffect(paid, featureEffect(paid, f)!), lib);
};

describe('Fighter (2024) class table and core features', { timeout: 120_000 }, () => {
  it('Second Wind: 2, 3 at level 4, 4 at level 10; 1d10 + Fighter level; one back on a Short Rest', () => {
    for (const [level, uses] of [[1, 2], [3, 2], [4, 3], [9, 3], [10, 4], [20, 4]] as const) {
      const c = fighter('champion', level);
      expect(feat(c, 'Second Wind').uses).toMatchObject({ max: uses, recharge: 'long', shortRest: 1 });
      expect(featureRollExpression(c, feat(c, 'Second Wind').roll!)).toBe(`1d10+${level}`);
      expect(feat(c, 'Second Wind').activation).toBe('bonus');
    }
  });

  it('Action Surge 1 from level 2, 2 from 17 (Short Rest); Indomitable 1/2/3 at 9/13/17 rolls with +Fighter level', () => {
    expect(has(fighter('champion', 1), 'Action Surge')).toBe(false);
    for (const [level, uses] of [[2, 1], [16, 1], [17, 2]] as const) expect(feat(fighter('champion', level), 'Action Surge').uses).toMatchObject({ max: uses, recharge: 'short' });
    expect(has(fighter('champion', 8), 'Indomitable')).toBe(false);
    for (const [level, uses] of [[9, 1], [12, 1], [13, 2], [17, 3]] as const) {
      const c = fighter('champion', level);
      expect(feat(c, 'Indomitable').uses).toMatchObject({ max: uses, recharge: 'long' });
      expect(featureRollExpression(c, feat(c, 'Indomitable').roll!)).toBe(`1d20+${level}`);
    }
  });

  it('Weapon Mastery: 3 weapons, 4 at level 4, 5 at 10, 6 at 16', () => {
    expect(fighterClass.columns?.find((x) => x.id === 'weapon-mastery')?.values).toEqual([3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6]);
    for (const [level, n] of [[1, 3], [4, 4], [10, 5], [16, 6]] as const) expect(fighter('champion', level).training.masteries?.length).toBe(n);
  });

  it('Tactical Mind spends a Second Wind use for 1d10 on a failed check', () => {
    const c = fighter('champion', 2);
    const tm = feat(c, 'Tactical Mind');
    expect(featureCost(c, tm)?.owner.name).toBe('Second Wind');
    expect(featureRollExpression(c, tm.roll!)).toBe('1d10');
    expect(usesLeft(feat(spendFeature(c, tm)!, 'Second Wind'))).toBe(1);
  });

  it('Tactical Shift is named when Second Wind is used (from level 5)', () => {
    expect(triggeredBy(fighter('champion', 4), feat(fighter('champion', 4), 'Second Wind'))).toEqual([]);
    const c = fighter('champion', 5);
    expect(triggeredBy(c, feat(c, 'Second Wind')).map((f) => f.name)).toEqual(['Tactical Shift']);
  });

  it('Extra Attack: 1, 2 at level 5, 3 at 11, 4 at 20 attacks per Attack action', () => {
    for (const [level, n] of [[4, 1], [5, 2], [10, 2], [11, 3], [19, 3], [20, 4]] as const) expect(attacksPerAction(fighter('champion', level))).toBe(n);
  });

  it('Tactical Master (level 9) offers Push, Sap or Slow in place of the weapon mastery', () => {
    expect(masteryOptions(fighter('champion', 8), weapon(fighter('champion', 8)))).toEqual([]);
    const c = fighter('champion', 9);
    const row = weapon(c);
    const opts = masteryOptions(c, row);
    expect(opts.length).toBeGreaterThanOrEqual(2);
    expect(opts.every((k) => ['push', 'sap', 'slow'].includes(k))).toBe(true);
    expect(masteryAfterRoll(withMastery(row, 'push'), 'hit')?.key).toBe('push');
    expect(withMastery(row, 'sap').mastery?.dc).toBe(row.mastery?.dc);
  });

  it('Studied Attacks (level 13) is a reminder after a miss', () => {
    expect(afterMissNotes(fighter('champion', 12), weapon(fighter('champion', 12)))).toEqual([]);
    expect(afterMissNotes(fighter('champion', 13), weapon(fighter('champion', 13)))).toEqual(['studiedAttacks']);
  });
});

describe('Champion', { timeout: 120_000 }, () => {
  it('crits on 19 from level 3 and 18 from 15, with weapons and Unarmed Strikes', () => {
    expect(critOn(fighter('champion', 2), weapon(fighter('champion', 2)).id)).toBe(20);
    const c3 = fighter('champion', 3);
    expect(critOn(c3, weapon(c3).id)).toBe(19);
    expect(critOn(c3, unarmed(c3).id)).toBe(19);
    expect(critOn(c3, 'spell:fire-bolt')).toBe(20);
    expect(critOn(fighter('champion', 15), weapon(fighter('champion', 15)).id)).toBe(18);
  });

  it('Remarkable Athlete: Advantage on Initiative and Athletics, a half-Speed move after a crit', () => {
    const c = fighter('champion', 3);
    expect(initiativeTest(c).mode).toBe('advantage');
    expect(afterCritNotes(c)).toEqual(['remarkableAthlete']);
    expect(afterCritNotes(fighter('champion-2014', 7, { classId: 'fighter-2014' }))).toEqual([]);
  });

  it('Heroic Warrior (10) takes Heroic Inspiration when you lack it', () => {
    const c = { ...fighter('champion', 10), heroicInspiration: false };
    expect(givesHeroicInspiration(feat(c, 'Heroic Warrior'))).toBe(true);
    expect(gainHeroicInspiration(c).heroicInspiration).toBe(true);
  });

  it('Survivor (18): Advantage on Death Saves, 18 counts as a 20, Heroic Rally heals 5 + CON', () => {
    const c = fighter('champion', 18);
    expect(deathSaveTest(c).mode).toBe('advantage');
    expect(deathSaveCritOn(c)).toBe(18);
    expect(deathSaveCritOn(fighter('champion', 17))).toBe(20);
    const dying: Character = { ...c, hp: { ...c.hp, current: 0 } };
    expect(deathSave(dying, 18, buildRuleSet()).character.hp.current).toBe(1);
    expect(featureRollExpression(c, feat(c, 'Survivor').roll!)).toBe(`5+${mod(c, 'con')}`);
  });
});

describe('Battle Master', { timeout: 120_000 }, () => {
  const picks = ['trip-attack', 'parry', 'rally', 'precision-attack', 'menacing-attack', 'riposte', 'goading-attack'];
  it('Superiority Dice: four d8s, five at 7, d10s at 10, six at 15, d12s at 18', () => {
    for (const [level, n, die] of [[3, 4, '1d8'], [7, 5, '1d8'], [10, 5, '1d10'], [15, 6, '1d10'], [18, 6, '1d12']] as const) {
      const c = fighter('battle-master', level, { prefer: picks });
      expect(feat(c, 'Combat Superiority').uses).toMatchObject({ max: n, recharge: 'short' });
      expect(featureRollExpression(c, feat(c, 'Combat Superiority').roll!)).toBe(die);
    }
  });

  it('maneuver DC is 8 + PB + STR or DEX; a damage maneuver is offered on the hit with its DC and spends a die', () => {
    const c = fighter('battle-master', 3, { prefer: picks });
    const dc = 8 + pbOf(c) + Math.max(mod(c, 'str'), mod(c, 'dex'));
    expect(featureSaveDc(c, feat(c, 'Combat Superiority'))?.dc).toBe(dc);
    const trip = ending(c, 'Trip Attack');
    expect(featureSaveDc(c, trip)?.dc).toBe(dc);
    const x = hitExtras(c, weapon(c)).find((e) => e.name === 'Trip Attack')!;
    expect(x).toMatchObject({ dice: '1d8', dc, spends: true });
    const after = rollHitExtras(c, [x], false, () => 0.5);
    expect(usesLeft(feat(after.character, 'Combat Superiority'))).toBe(3);
    expect(after.rolls[0].dc).toBe(dc);
  });

  it('Parry adds STR or DEX, Rally half the Fighter level; each roll spends a die', () => {
    const c = fighter('battle-master', 10, { prefer: picks });
    const parry = ending(c, 'Parry');
    expect(featureRollExpression(c, parry.roll!)).toBe(`1d10+${Math.max(mod(c, 'str'), mod(c, 'dex'))}`);
    expect(parry.activation).toBe('reaction');
    expect(featureCost(c, parry)?.owner.name).toBe('Combat Superiority');
    expect(featureRollExpression(c, ending(c, 'Rally').roll!)).toBe('1d10+5');
    expect(afterMissNotes(c, weapon(c))).toContain('precisionAttack');
  });

  it('Know Your Enemy comes back for a Superiority Die; Relentless rolls a free d8', () => {
    const c = spendAll(fighter('battle-master', 15, { prefer: picks }), 'Know Your Enemy');
    const kye = feat(c, 'Know Your Enemy');
    expect(regainOwner(c, kye)?.name).toBe('Combat Superiority');
    const back = regainWithFeature(c, kye)!;
    expect(usesLeft(feat(back, 'Know Your Enemy'))).toBe(1);
    expect(usesLeft(feat(back, 'Combat Superiority'))).toBe(5);
    expect(feat(c, 'Relentless').roll?.dice).toBe('1d8');
  });
});

describe('Eldritch Knight', { timeout: 120_000 }, () => {
  it('casts as a third caster from level 3; War Magic and Improved War Magic go with the attack count', () => {
    expect(spellSlots(fighter('eldritch-knight', 2))[0] ?? 0).toBe(0);
    expect(spellSlots(fighter('eldritch-knight', 3))).toEqual([2]);
    expect(spellSlots(fighter('eldritch-knight', 7))).toEqual([4, 2]);
    expect(spellSlots(fighter('eldritch-knight', 19))).toEqual([4, 3, 3, 1]);
    expect(attackActionNotes(fighter('eldritch-knight', 6))).toEqual([]);
    expect(attackActionNotes(fighter('eldritch-knight', 7))).toEqual(['warMagic']);
    expect(attackActionNotes(fighter('eldritch-knight', 18))).toEqual(['improvedWarMagic']);
    expect(feat(fighter('eldritch-knight', 3), 'War Bond').activation).toBe('bonus');
  });

  it('Arcane Charge is named when Action Surge is used (level 15)', () => {
    const c = fighter('eldritch-knight', 15);
    expect(triggeredBy(c, feat(c, 'Action Surge')).map((f) => f.name)).toEqual(['Arcane Charge']);
  });
});

describe('Psi Warrior', { timeout: 120_000 }, () => {
  const psi = (level: number) => fighter('psi-warrior', level, { base: { int: 14 } });
  it('Psionic Energy Dice: 4d6, 6d8 at 5, 8d8 at 9, 8d10 at 11, 10d10 at 13, 12d12 at 17; one back on a Short Rest', () => {
    for (const [level, n, die] of [[3, 4, '1d6'], [5, 6, '1d8'], [9, 8, '1d8'], [11, 8, '1d10'], [13, 10, '1d10'], [17, 12, '1d12']] as const) {
      const c = psi(level);
      expect(feat(c, 'Psionic Power').uses).toMatchObject({ max: n, recharge: 'long', shortRest: 1 });
      expect(featureRollExpression(c, feat(c, 'Psionic Power').roll!)).toBe(`${die}+${mod(c, 'int')}`);
    }
  });

  it('Psionic Strike once per turn on a hit, Protective Field and Guarded Mind spend a die', () => {
    const c = psi(10);
    const x = hitExtras(c, weapon(c)).find((e) => e.name === 'Psionic Strike')!;
    expect(x).toMatchObject({ oncePerTurn: true, spends: true, label: 'Force' });
    expect(featureCost(c, feat(c, 'Protective Field'))?.owner.name).toBe('Psionic Power');
    expect(featureCost(c, feat(c, 'Guarded Mind'))?.owner.name).toBe('Psionic Power');
    expect(c.defenses.resistances).toContain('psychic');
    expect(featureSaveDc(c, feat(c, 'Telekinetic Adept'))?.dc).toBe(8 + pbOf(c) + mod(c, 'int'));
  });

  it('Telekinetic Movement, Bulwark of Force and Telekinetic Master come back for a die; Telekinesis is free once', () => {
    const c = psi(18);
    for (const name of ['Telekinetic Movement', 'Telekinetic Adept', 'Bulwark of Force', 'Telekinetic Master']) expect(regainOwner(c, feat(c, name))?.name).toBe('Psionic Power');
    const tk = c.spells.find((s) => s.spellId === 'telekinesis')!;
    expect(tk.cast).toMatchObject({ mode: 'free', featureId: feat(c, 'Telekinetic Master').id });
    const on = turnOn(c, 'Bulwark of Force');
    expect(on.armorClass).toBe(c.armorClass + 2);
  });
});

describe('Fighter (2014) and its archetypes', { timeout: 120_000 }, () => {
  it('Second Wind once per Short Rest; Extra Attack 2/3/4 at 5/11/20', () => {
    const c = legacy('champion-2014', 20);
    expect(feat(c, 'Second Wind').uses).toMatchObject({ max: 1, recharge: 'short' });
    for (const [level, n] of [[4, 1], [5, 2], [11, 3], [20, 4]] as const) expect(attacksPerAction(legacy('champion-2014', level))).toBe(n);
    expect(featureRollExpression(c, feat(c, 'Indomitable').roll!)).toBe('1d20');
  });

  it('Battle Master (2014): maneuvers spend a die, Trip Attack on the hit, Relentless refills one on Initiative', () => {
    const c = legacy('battle-master-2014', 15, ['trip-attack', 'parry', 'rally']);
    expect(c.features.some((f) => /^Maneuver: /.test(f.name))).toBe(false);
    const trip = hitExtras(c, melee(c)).find((e) => e.name === 'Trip Attack')!;
    expect(trip).toMatchObject({ spends: true, dc: 8 + pbOf(c) + Math.max(mod(c, 'str'), mod(c, 'dex')) });
    expect(featureRollExpression(c, ending(c, 'Rally').roll!)).toBe(mod(c, 'cha') ? `1d10${mod(c, 'cha') > 0 ? '+' : ''}${mod(c, 'cha')}` : '1d10');
    const empty = spendAll(c, 'Combat Superiority');
    expect(usesLeft(feat(onInitiative(empty).character, 'Combat Superiority'))).toBe(1);
    expect(usesLeft(feat(onInitiative(c).character, 'Combat Superiority'))).toBe(6);
  });

  it('Psi Warrior (2014): dice equal twice PB, Psionic Recovery gives one back', () => {
    const c = legacy('psi-warrior-2014', 15, [], { int: 14 });
    expect(feat(c, 'Psionic Power').uses?.max).toBe(2 * pbOf(c));
    const spent = spendAll(c, 'Psionic Power');
    const rec = feat(spent, 'Psionic Recovery');
    expect(usesLeft(feat(refillOnUse(spendFeature(spent, rec)!, rec), 'Psionic Power'))).toBe(1);
    expect(regainOwner(c, feat(c, 'Bulwark of Force'))?.name).toBe('Psionic Power');
    expect(featureCost(c, feat(c, 'Guarded Mind'))?.owner.name).toBe('Psionic Power');
  });

  it("Rune Knight: Giant's Might makes you Large with STR Advantage; its die only while on; runes invoke once (twice at 15)", () => {
    const c = legacy('rune-knight', 15, ['fire-rune', 'frost-rune', 'hill-rune', 'stone-rune', 'cloud-rune'], { con: 16 });
    expect(hitExtras(c, melee(c)).some((e) => e.name === "Giant's Might")).toBe(false);
    const big = turnOn(c, "Giant's Might");
    expect(big.effects?.find((e) => e.name === "Giant's Might")?.size).toBe('Large');
    expect(featureEffect(legacy('rune-knight', 18), feat(legacy('rune-knight', 18), "Giant's Might"))?.size).toBe('Huge');
    expect(sumMods(big, 'save', { ability: 'str' }).advantage).toBe(true);
    expect(sumMods(c, 'save', { ability: 'str' }).advantage).toBeFalsy();
    expect(hitExtras(big, melee(big)).find((e) => e.name === "Giant's Might")?.dice).toBe('1d8');
    const fire = hitExtras(c, melee(c)).find((e) => e.name === 'Fire Rune')!;
    expect(fire).toMatchObject({ dice: '2d6', spends: true, dc: 8 + pbOf(c) + mod(c, 'con') });
    expect(ending(c, 'Fire Rune').uses?.max).toBe(2);
    expect(ending(legacy('rune-knight', 14, ['fire-rune', 'frost-rune']), 'Fire Rune').uses?.max).toBe(1);
    const frost = turnOn(c, ending(c, 'Frost Rune').name);
    expect(saveBonus(frost, 'con')).toBe(saveBonus(c, 'con') + 2);
    expect(sumMods(c, 'check', { skill: 'insight' }).advantage).toBe(true);
  });

  it('Samurai: Fighting Spirit gives Advantage and 5/10/15 Temporary HP; Tireless Spirit refills one', () => {
    for (const [level, temp] of [[3, 5], [10, 10], [15, 15]] as const) {
      const c = legacy('samurai', level);
      expect(turnOn(c, 'Fighting Spirit').hp.temp).toBe(temp);
    }
    const ua = turnOn(legacy('samurai-ua2014', 3), 'Fighting Spirit');
    expect(ua.hp.temp).toBe(0);
    expect(ua.defenses.resistances).toContain('slashing');
    const c = spendAll(legacy('samurai', 10), 'Fighting Spirit');
    expect(usesLeft(feat(onInitiative(c).character, 'Fighting Spirit'))).toBe(1);
  });

  it('Arcane Archer (2014): Beguiling Arrow on a ranged hit spends an Arcane Shot, 4d6 at 18; Ever-Ready Shot refills', () => {
    const c = legacy('arcane-archer-2014', 18, ['beguiling-arrow', 'banishing-arrow', 'piercing-arrow']);
    const bow = ranged(c);
    const beg = hitExtras(c, bow).find((e) => e.name === 'Beguiling Arrow')!;
    expect(beg).toMatchObject({ dice: '4d6', spends: true, oncePerTurn: true, dc: 8 + pbOf(c) + mod(c, 'int') });
    expect(hitExtras(c, melee(c)).some((e) => e.name === 'Beguiling Arrow')).toBe(false);
    // Banishing Arrow: 2d6 Force at 18 with the CHA save; only the save (a rider) before that.
    expect(hitExtras(c, bow).find((e) => e.name === 'Banishing Arrow')).toMatchObject({ dice: '2d6', dc: 8 + pbOf(c) + mod(c, 'int') });
    const low = legacy('arcane-archer-2014', 3, ['banishing-arrow']);
    expect(hitExtras(low, ranged(low)).find((e) => e.name === 'Banishing Arrow')?.rider).toContain('CHA');
    const empty = spendAll(c, 'Arcane Shot');
    expect(usesLeft(feat(onInitiative(empty).character, 'Arcane Shot'))).toBe(1);
    expect(featureRollExpression(legacy('arcane-archer-2014', 3, ['beguiling-arrow']), ending(legacy('arcane-archer-2014', 3, ['beguiling-arrow']), 'Beguiling Arrow').roll!)).toBe('2d6');
  });

  it('Cavalier (2014): the Unwavering Mark attack adds half the Fighter level; Echo Knight: Legion of One refills', () => {
    const cav = legacy('cavalier-2014', 10);
    expect(featureRollExpression(cav, feat(cav, 'Unwavering Mark').roll!)).toBe('5');
    const echo = spendAll(legacy('echo-knight', 18), 'Unleash Incarnation');
    expect(usesLeft(feat(onInitiative(echo).character, 'Unleash Incarnation'))).toBe(1);
  });

  it('Banneret (2014): Rallying Cry is named with Second Wind; Inspiring Surge with Action Surge', () => {
    const c = legacy('banneret-2014', 10);
    expect(triggeredBy(c, feat(c, 'Second Wind')).map((f) => f.name)).toEqual(['Rallying Cry']);
    expect(triggeredBy(c, feat(c, 'Action Surge')).map((f) => f.name)).toEqual(['Inspiring Surge']);
  });
});

describe('Fighter archetypes from the extended books', { timeout: 120_000 }, () => {
  it('Arcane Archer (Arcana Unleashed): options spend Arcane Shot on a ranged hit; Ever-Ready Shot adds one on Initiative', () => {
    const c = fighter('arcane-archer', 10, { prefer: ['beguiling-shot', 'banishing-shot', 'bursting-shot', 'enfeebling-shot'], base: { int: 14 } });
    const x = hitExtras(c, ranged(c)).find((e) => e.name === 'Beguiling Shot')!;
    expect(x).toMatchObject({ dice: '2d8', spends: true, dc: 8 + pbOf(c) + mod(c, 'int') });
    const one = { ...c, features: c.features.map((f) => (f.name === 'Arcane Shot' && f.uses ? { ...f, uses: { ...f.uses, used: 1 } } : f)) };
    expect(usesLeft(feat(onInitiative(one).character, 'Arcane Shot'))).toBe(feat(c, 'Arcane Shot').uses!.max);
  });

  it('Banneret (Heroes of Faerûn): Group Recovery heals allies only and is named with Second Wind', () => {
    const c = fighter('banneret', 3);
    expect(feat(c, 'Group Recovery').roll?.kind).toBe('other');
    expect(triggeredBy(c, feat(c, 'Second Wind')).map((f) => f.name)).toContain('Group Recovery');
  });

  it('Sorrow Knight: Despairing Strikes on a hit with the WIS DC', () => {
    const c = fighter('sorrow-knight', 10);
    expect(hitExtras(c, weapon(c)).find((e) => e.name === 'Despairing Strike')).toMatchObject({ dice: '1d10', spends: true, dc: 8 + pbOf(c) + mod(c, 'wis') });
  });
});

describe('Fighting Styles', { timeout: 120_000 }, () => {
  it('Unarmed Fighting: 1d6, 1d8 with no weapon or Shield held; Interception rolls 1d10 + PB', () => {
    const c = fighter('champion', 1, { prefer: ['unarmed-fighting'] });
    expect(unarmed(c).damage).toMatch(/^1d6/);
    const bare = refreshCharacter({ ...c, inventory: c.inventory.map((i) => ({ ...i, equipped: false })) }, lib);
    expect(unarmed(bare).damage).toMatch(/^1d8/);
    const i = fighter('champion', 1, { prefer: ['interception'] });
    expect(featureRollExpression(i, feat(i, 'Interception').roll!)).toBe(`1d10+${pbOf(i)}`);
  });

  it('Superior Technique (2014): one maneuver of your choice, paid with its own d6', () => {
    const style = FIGHTING_STYLES_TCE.find((o) => o.id === 'superior-technique')!;
    const options = style.choices?.[0].options ?? [];
    expect(options.length).toBeGreaterThan(10);
    const trip = options.find((o) => o.id === 'trip-attack')!;
    expect(trip).toMatchObject({ cost: { feature: 'superior-technique' }, roll: { dice: '1d6' } });
    expect(options.every((o) => !o.roll?.dice.includes('{at:'))).toBe(true);
  });
});
