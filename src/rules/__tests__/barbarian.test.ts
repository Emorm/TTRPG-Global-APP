import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { abilityModifier } from '../abilities';
import { hitExtras } from '../attacks';
import {
  applyRelentlessRage,
  brutalCriticalDice,
  brutalStrikeInfo,
  canBrutalStrike,
  endRage,
  indomitableMinD20,
  rageBlocked,
  rageChoices,
  relentlessRageDc,
  setRageOption,
  wildSurgeLine,
  rageUnlimited,
  fanaticalFocusBonus,
  fanaticalFocusReady,
  markFanaticalFocus,
  stormAuraRoll,
  ragingElementsRoll,
  consumingRage,
  regainAllWithRage,
  retaliationRow,
  retaliationDamage,
} from '../barbarian';
import { applyBuild, buildLibrary, newBuild, refreshCharacter, type Build } from '../builder';
import { castingBlocked } from '../casting';
import { endEffect, featureEffect, startEffect } from '../effects';
import { newCharacter, toggleCondition } from '../factory';
import { itemFromDef } from '../items';
import { abilityCheck, savingThrow, skillCheck } from '../proficiency';
import { initiativeRefill, onInitiative } from '../resources';
import type { Character } from '../types';
import { shortRest } from '../vitals';

const lib = buildLibrary(BUILT_IN_PACKS);
const origin = { speciesId: 'human', size: 'medium' as const, backgroundId: 'soldier', bgBonus: { str: 2, con: 1 } };
const base = { str: 15, dex: 14, con: 14, int: 8, wis: 10, cha: 10 };

function make(classId: string, level: number, subclassId?: string, items: string[] = []): Character {
  const b: Build = { ...newBuild(), ...origin, base, classes: [{ classId, level, ...(subclassId ? { subclassId } : {}) }] };
  const c = newCharacter({ name: 'Test' });
  return applyBuild({ ...c, inventory: items.map((id) => ({ ...itemFromDef(lib.items[id]), equipped: true })) }, b, lib);
}

const feat = (c: Character, name: string) => c.features.find((f) => f.name === name)!;
/** Switch a feature's effect on, as the sheet's toggle does (the use is not spent here). */
const on = (c: Character, name: string) => refreshCharacter(startEffect(c, featureEffect(c, feat(c, name))!), lib);
const row = (c: Character, name: string) => c.attacks.find((a) => a.name === name)!;

describe('Rage', () => {
  it('2024: Rage Damage on STR weapon and Unarmed Strike damage only, by level; B/P/S Resistance; Advantage on STR checks and saves', () => {
    const c = make('barbarian', 9, undefined, ['greataxe', 'shortbow']);
    const raging = on(c, 'Rage');
    const str = abilityModifier(c.abilities.str);
    expect(row(raging, 'Greataxe').damage).toBe(`1d12+${str + 3} Slashing`);
    expect(row(raging, 'Shortbow').damage).toBe(row(c, 'Shortbow').damage);
    expect(row(raging, 'Unarmed Strike').damage).not.toBe(row(c, 'Unarmed Strike').damage);
    expect(raging.defenses.resistances).toEqual(expect.arrayContaining(['bludgeoning', 'piercing', 'slashing']));
    expect(abilityCheck(raging, 'str').mode).toBe('advantage');
    expect(savingThrow(raging, 'str').mode).toBe('advantage');
    expect(savingThrow(raging, 'dex').mode).toBe('advantage'); // Danger Sense
    const low = on(make('barbarian', 1, undefined, ['greataxe']), 'Rage');
    expect(row(low, 'Greataxe').damage).toBe(`1d12+${abilityModifier(low.abilities.str) + 2} Slashing`);
    const high = on(make('barbarian', 16, undefined, ['greataxe']), 'Rage');
    expect(row(high, 'Greataxe').damage).toBe(`1d12+${abilityModifier(high.abilities.str) + 4} Slashing`);
  });

  it('no spells and no Concentration while raging; it will not start in Heavy armor', () => {
    const c = make('barbarian', 3);
    const concentrating: Character = { ...c, concentration: { spellId: 'x', name: 'Bless' } };
    const raging = startEffect(concentrating, featureEffect(c, feat(c, 'Rage'))!);
    expect(raging.concentration).toBeUndefined();
    expect(castingBlocked(raging)).toBe('rage');
    expect(rageBlocked({ itemEffects: { armor: 'heavy' } as Character['itemEffects'] }, { name: 'Rage' })).toBe(true);
    expect(rageBlocked({ itemEffects: { armor: 'medium' } as Character['itemEffects'] }, { name: 'Rage' })).toBe(false);
  });

  it('Incapacitated ends it (2024); with Persistent Rage only Unconscious does', () => {
    const c = on(make('barbarian', 5), 'Rage');
    expect(toggleCondition(c, 'stunned').effects).toBeUndefined();
    const p = on(make('barbarian', 15), 'Rage');
    expect(toggleCondition(p, 'stunned').effects).toHaveLength(1);
    expect(toggleCondition(p, 'unconscious').effects).toBeUndefined();
    expect(featureEffect(p, feat(p, 'Rage'))!.notes).toContain('ragePersistent');
  });

  it('Persistent Rage brings every Rage use back on Initiative, once per Long Rest', () => {
    const c = make('barbarian', 15);
    const rage = feat(c, 'Rage');
    const empty: Character = { ...c, features: c.features.map((f) => (f.id === rage.id ? { ...f, uses: { ...f.uses!, used: f.uses!.max } } : f)) };
    const r = onInitiative(empty);
    expect(feat(r.character, 'Rage').uses!.used).toBe(0);
    expect(feat(r.character, 'Persistent Rage').uses!.used).toBe(1);
    expect(onInitiative({ ...r.character, features: r.character.features.map((f) => (f.id === rage.id ? { ...f, uses: { ...f.uses!, used: f.uses!.max } } : f)) }).refills).toHaveLength(0);
    // With some Rage left it waits for the button.
    const some: Character = { ...c, features: c.features.map((f) => (f.id === rage.id ? { ...f, uses: { ...f.uses!, used: 1 } } : f)) };
    expect(onInitiative(some).refills).toHaveLength(0);
    expect(initiativeRefill(some, feat(some, 'Persistent Rage'), true)?.to).toBe(rage.uses!.max);
  });

  it('Primal Knowledge: raging Stealth rolls as a STR check with Advantage', () => {
    const c = make('barbarian', 3);
    const raging = on(c, 'Rage');
    expect(skillCheck(c, 'stealth').mode).toBe('normal');
    expect(skillCheck(raging, 'stealth').mode).toBe('advantage');
    const gain = abilityModifier(c.abilities.str) - abilityModifier(c.abilities.dex);
    expect(skillCheck(raging, 'stealth').modifier - skillCheck(c, 'stealth').modifier).toBe(gain);
  });

  it('Relentless Rage: DC 10, +5 each use, back to 10 after a rest; success leaves twice the Barbarian level', () => {
    const c = on(make('barbarian', 11), 'Rage');
    const down: Character = { ...c, hp: { ...c.hp, current: 0 }, conditions: ['unconscious'] };
    expect(relentlessRageDc(down)).toBe(10);
    const up = applyRelentlessRage(down, 12);
    expect(up.success).toBe(true);
    expect(up.character.hp.current).toBe(22);
    expect(up.character.conditions).not.toContain('unconscious');
    expect(relentlessRageDc(up.character)).toBe(15);
    const fail = applyRelentlessRage({ ...up.character, hp: { ...up.character.hp, current: 0 } }, 14);
    expect(fail.success).toBe(false);
    expect(fail.character.effects).toBeUndefined();
    expect(relentlessRageDc(fail.character)).toBe(20);
    expect(relentlessRageDc(shortRest(fail.character).character)).toBe(10);
  });

  it('Indomitable Might: a STR check or save totals at least the STR score', () => {
    const c = make('barbarian', 18);
    expect(indomitableMinD20(c, 'check', 'str', 5)).toBe(c.abilities.str - 5);
    expect(indomitableMinD20(c, 'save', 'str', 5)).toBe(c.abilities.str - 5);
    expect(indomitableMinD20(c, 'check', 'dex', 5)).toBeUndefined();
    expect(abilityCheck(c, 'str').minD20).toBeGreaterThan(1);
  });

  it('Primal Champion: STR and CON +4, up to 25', () => {
    const c19 = make('barbarian', 19);
    const c20 = make('barbarian', 20);
    expect(c20.abilities.str - c19.abilities.str).toBe(4);
    expect(c20.abilities.con - c19.abilities.con).toBe(4);
    expect(c20.abilities.str).toBeLessThanOrEqual(25);
  });

  it('Danger Sense stops while Incapacitated', () => {
    const c = make('barbarian', 2);
    expect(savingThrow(c, 'dex').mode).toBe('advantage');
    expect(savingThrow({ ...c, conditions: ['incapacitated'] }, 'dex').mode).toBe('normal');
  });
});

describe('Reckless Attack and Brutal Strike', () => {
  it('Reckless Attack gives STR attacks Advantage; Brutal Strike shows only while it is on', () => {
    const c = make('barbarian', 9, undefined, ['greataxe', 'shortbow']);
    expect(hitExtras(c, row(c, 'Greataxe')).some((x) => x.name === 'Brutal Strike')).toBe(false);
    const reckless = on(c, 'Reckless Attack');
    expect(row(reckless, 'Greataxe').advantage).toBe(true);
    expect(row(reckless, 'Shortbow').advantage).toBeFalsy();
    expect(hitExtras(reckless, row(reckless, 'Greataxe')).find((x) => x.name === 'Brutal Strike')?.dice).toBe('1d10');
    expect(canBrutalStrike(reckless, row(reckless, 'Greataxe'))?.effects).toEqual(['forceful', 'hamstring']);
    expect(canBrutalStrike(reckless, row(reckless, 'Shortbow'))).toBeUndefined();
  });

  it('Improved Brutal Strike: four effects at 13, two of them and 2d10 at 17', () => {
    expect(brutalStrikeInfo(make('barbarian', 13))).toMatchObject({ effects: ['forceful', 'hamstring', 'staggering', 'sundering'], count: 1 });
    const c = make('barbarian', 17, undefined, ['greataxe']);
    expect(brutalStrikeInfo(c)?.count).toBe(2);
    const reckless = on(c, 'Reckless Attack');
    expect(hitExtras(reckless, row(reckless, 'Greataxe')).find((x) => x.name === 'Brutal Strike')?.dice).toBe('2d10');
  });

  it('Brutal Critical (2014): 1, 2, 3 extra weapon dice on a melee crit', () => {
    const c = make('barbarian-2014', 13, undefined, ['greataxe', 'shortbow']);
    expect(brutalCriticalDice(c, row(c, 'Greataxe'))).toBe('2d12');
    expect(brutalCriticalDice(c, row(c, 'Shortbow'))).toBeUndefined();
    expect(brutalCriticalDice(make('barbarian', 13, undefined, ['greataxe']), { damage: '1d12+3 Slashing', notes: '' })).toBeUndefined();
  });

  it('2014 Rage and Reckless Attack are for melee weapons', () => {
    const c = make('barbarian-2014', 5, undefined, ['handaxe']);
    const e = featureEffect(c, feat(c, 'Rage'))!;
    expect(e.mods?.find((m) => m.target === 'damage')?.weapon).toBe('melee');
    expect(e.notes).toContain('rageLasts2014');
    expect(featureEffect(c, feat(c, 'Reckless Attack'))!.mods?.[0].weapon).toBe('melee');
  });
});

describe('Barbarian paths', () => {
  it('Berserker: Frenzy needs both Rage and Reckless Attack', () => {
    const c = make('barbarian', 3, 'berserker', ['greataxe']);
    const frenzy = (x: Character) => hitExtras(x, row(x, 'Greataxe')).some((e) => e.name.startsWith('Frenzy'));
    expect(frenzy(on(c, 'Rage'))).toBe(false);
    const both = on(on(c, 'Rage'), 'Reckless Attack');
    expect(frenzy(both)).toBe(true);
    expect(hitExtras(both, row(both, 'Greataxe')).find((e) => e.name.startsWith('Frenzy'))?.dice).toBe('2d6');
  });

  it('Berserker: Mindless Rage ends Charmed and Frightened when the Rage starts', () => {
    const c = make('barbarian', 6, 'berserker');
    const scared: Character = { ...c, conditions: ['frightened', 'charmed', 'prone'] };
    expect(startEffect(scared, featureEffect(c, feat(c, 'Rage'))!).conditions).toEqual(['prone']);
  });

  it('Wild Heart: the Bear of this Rage resists all but Force, Necrotic, Psychic and Radiant', () => {
    const c = make('barbarian', 14, 'wild-heart');
    expect(rageChoices(c).map((x) => x.group)).toEqual(['wilds', 'power']);
    const raging = on(c, 'Rage');
    const bear = refreshCharacter(setRageOption(raging, 'wilds', 'bear'), lib);
    expect(bear.defenses.resistances).toEqual(expect.arrayContaining(['fire', 'cold', 'poison', 'slashing']));
    expect(bear.defenses.resistances).not.toContain('force');
    expect(bear.defenses.resistances).not.toContain('radiant');
    const falcon = setRageOption(bear, 'power', 'falcon');
    expect(falcon.effects?.[0].notes).toContain('powerFalcon');
    expect(refreshCharacter(setRageOption(falcon, 'wilds', undefined), lib).defenses.resistances).not.toContain('fire');
  });

  it('World Tree: Temporary HP equal to the Barbarian level with the Rage, gone when it ends', () => {
    const c = make('barbarian', 5, 'world-tree');
    const raging = on(c, 'Rage');
    expect(raging.hp.temp).toBe(5);
    const e = raging.effects!.find((x) => x.name === 'Rage')!;
    expect(endEffect(raging, e.id).hp.temp).toBe(0);
    expect(endRage(raging).hp.temp).toBe(0);
  });

  it('Zealot: Divine Fury only while raging; Rage of the Gods resists and does not block casting', () => {
    const c = make('barbarian', 14, 'zealot', ['greataxe']);
    const fury = (x: Character) => hitExtras(x, row(x, 'Greataxe')).find((e) => e.name.startsWith('Divine Fury'));
    expect(fury(c)).toBeUndefined();
    expect(fury(on(c, 'Rage'))?.dice).toBe('1d6+7');
    const gods = on(c, 'Rage of the Gods');
    expect(gods.defenses.resistances).toEqual(expect.arrayContaining(['necrotic', 'psychic', 'radiant']));
    expect(castingBlocked(gods)).toBeUndefined();
  });

  it('2014 Berserker: a Frenzy costs one Exhaustion level when the Rage ends', () => {
    const c = make('barbarian-2014', 3, 'berserker-2014');
    expect(rageChoices(c).map((x) => x.group)).toEqual(['frenzy']);
    const raging = setRageOption(on(c, 'Rage'), 'frenzy', 'frenzy');
    const e = raging.effects!.find((x) => x.name === 'Rage')!;
    expect(endEffect(raging, e.id).exhaustion).toBe(c.exhaustion + 1);
    expect(endEffect(on(c, 'Rage'), e.id).exhaustion).toBe(c.exhaustion);
  });

  it('Wild Surge: the line of the d8 table', () => {
    const f = { description: 'When you rage, roll a d8. 1: first effect. 2: second effect. 8: last effect.' };
    expect(wildSurgeLine(f, 2)).toBe('second effect.');
    expect(wildSurgeLine(f, 8)).toBe('last effect.');
  });
});

describe('Barbarian leftovers made real', () => {
  it('Mindless Rage makes you immune to Charmed and Frightened while raging', () => {
    const c = make('barbarian', 6, 'berserker');
    expect(c.defenses.conditionImmunities).not.toContain('charmed');
    expect(on(c, 'Rage').defenses.conditionImmunities).toEqual(expect.arrayContaining(['charmed', 'frightened']));
  });

  it('Form of the Beast gives a Bite attack row, with the Rage Damage', () => {
    const c = make('barbarian-2014', 3, 'beast');
    const bite = refreshCharacter(setRageOption(on(c, 'Rage'), 'beast', 'bite'), lib);
    expect(row(bite, 'Bite').damage).toBe(`1d8+${abilityModifier(c.abilities.str) + 2} Piercing`);
    const tail = refreshCharacter(setRageOption(bite, 'beast', 'tail'), lib);
    expect(tail.attacks.some((a) => a.name === 'Bite')).toBe(false);
    expect(row(tail, 'Tail').range).toBe('10 ft');
  });

  it('2014 Rage is unlimited at level 20 only', () => {
    expect(rageUnlimited(make('barbarian-2014', 20), feat(make('barbarian-2014', 20), 'Rage'))).toBe(true);
    expect(rageUnlimited(make('barbarian-2014', 19), feat(make('barbarian-2014', 19), 'Rage'))).toBe(false);
    expect(rageUnlimited(make('barbarian', 20), feat(make('barbarian', 20), 'Rage'))).toBe(false);
  });

  it('Fanatical Focus: once per Rage, +Rage Damage bonus (2024)', () => {
    const c = on(make('barbarian', 6, 'zealot'), 'Rage');
    expect(fanaticalFocusBonus(c)).toBe(2);
    expect(fanaticalFocusReady(c)).toBe(true);
    expect(fanaticalFocusReady(markFanaticalFocus(c))).toBe(false);
    expect(fanaticalFocusReady(make('barbarian', 6, 'zealot'))).toBe(false);
  });

  it('Storm Aura (playtest): dice by the Rage Damage bonus, DC 8 + PB + CON', () => {
    const c = on(make('barbarian', 3, 'storm-herald'), 'Rage');
    expect(stormAuraRoll(c)).toBeUndefined();
    const sea = stormAuraRoll(setRageOption(c, 'storm', 'sea'))!;
    expect(sea).toMatchObject({ dice: '2d6', type: 'Lightning', save: 'dex', half: true, dc: 8 + 2 + abilityModifier(c.abilities.con) });
  });

  it('Raging Elements: dice by the Rage Damage bonus, with Elemental Overload at 14', () => {
    const c = make('barbarian', 14, 'elements-barbarian');
    expect(ragingElementsRoll(c, 'icefury')).toMatchObject({ dice: '3d8', type: 'Cold', more: ['icefury', 'icefuryOverload'] });
    expect(ragingElementsRoll(make('barbarian', 3, 'elements-barbarian'), 'lavaBurst').more).toEqual(['lavaBurst']);
  });

  it('Consuming Rage spends up to Rage Damage bonus Hit Dice', () => {
    const c = make('barbarian', 14, 'irradiance');
    const r = consumingRage(c, () => 0.5)!;
    expect(r.rolls).toHaveLength(3);
    expect(r.character.hitDice.spent).toBe(c.hitDice.spent + 3);
  });

  it("Banshee's Wail: all uses back for one Rage use", () => {
    const c = make('barbarian', 3, 'lament');
    const wail = feat(c, "Banshee's Wail");
    const spent: Character = { ...c, features: c.features.map((f) => (f.id === wail.id ? { ...f, uses: { ...f.uses!, used: f.uses!.max } } : f)) };
    const back = regainAllWithRage(spent, wail.id)!;
    expect(feat(back, "Banshee's Wail").uses!.used).toBe(0);
    expect(feat(back, 'Rage').uses!.used).toBe(1);
  });

  it('Retaliation attacks with a melee row; Unlight hits back with the Rage Damage bonus', () => {
    const c = make('barbarian', 10, 'berserker', ['greataxe']);
    expect(retaliationRow(c)?.name).toBe('Greataxe');
    const u = make('barbarian', 3, 'unlight');
    expect(retaliationDamage(u, feat(u, 'Radiant Rage'))).toBeUndefined();
    const ur = on(u, 'Rage');
    expect(retaliationDamage(ur, feat(ur, 'Radiant Rage'))).toEqual({ amount: 2, type: 'Radiant' });
  });
});

