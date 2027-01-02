import { describe, expect, it, vi } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { hitExtras, rollHitExtras } from '../attacks';
import { applyStartingEquipment, buildLibrary, fillChoices, premadeBuild, refreshCharacter, type Build } from '../builder';
import { afterReactions, damageReactions } from '../damageReactions';
import { featureEffect, startEffect } from '../effects';
import { newCharacter } from '../factory';
import { attacksPerAction } from '../fighter';
import { maxAttuned } from '../inventory';
import { WEAPON_ATTACK_PREFIX } from '../items';
import { skillCheck } from '../proficiency';
import {
  absorbSpell,
  borrowedToolEffect,
  ignoresItemRequirements,
  shuntDamage,
  afterHitExtras,
  psionicRegainUsed,
  regainPsionic,
  applyCunningStrike,
  borrowedSkillEffect,
  cunningStrikeDc,
  cunningStrikeMax,
  cunningStrikeOptions,
  ghostWalkWithTrinket,
  psionicDie,
  regainRendMind,
  regainWithTalent,
  replenishTalent,
  rogueAttackNotes,
  rogueAttackSpecs,
  rogueButtons,
  rogueLevel,
  rollPsionicDie,
  rollTalent,
  secondTurnInitiative,
  setTrinkets,
  shrinkTalent,
  sneakAttackDice,
  spendGold,
  spendPsionic,
  talentDie,
  toggleCunning,
  trinkets,
  wailsWithTrinket,
} from '../rogue';
import { spellSlots } from '../spellcasting';
import { toolEntries } from '../tools';
import type { Attack, Character, Item } from '../types';
import { currentSpeed, longRest, shortRest } from '../vitals';
import { buildRuleSet } from '../modules';

// Level 20 builds take a second or two each.
vi.setConfig({ testTimeout: 60000 });

const lib = buildLibrary(BUILT_IN_PACKS);
const premade = PREMADES.find((x) => x.id === 'rogue')!;

type Multi = { classId: string; level: number; subclassId?: string }[];

/** The Rogue premade (Luna) at a Rogue level, with a subclass, class version and other classes after it. */
function rogue(level: number, opts: { classId?: string; sub?: string; multi?: Multi; prefer?: string[] } = {}): Character {
  const p = { ...premade, classId: opts.classId ?? 'rogue', subclassId: opts.sub ?? 'thief' };
  let b: Build = premadeBuild(p, lib, level);
  if (opts.multi) b = fillChoices({ ...b, classes: [...b.classes, ...opts.multi] }, lib, [...(opts.prefer ?? []), ...p.prefer]);
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: 'R', premade: p.id }), b, lib), lib);
}

/** Another class's premade first, with Rogue levels after it (multiclassing into Rogue). */
function into(premadeId: string, level: number, multi: Multi): Character {
  const p = PREMADES.find((x) => x.id === premadeId)!;
  let b: Build = premadeBuild(p, lib, level);
  b = fillChoices({ ...b, classes: [...b.classes, ...multi] }, lib, [...p.prefer, ...premade.prefer]);
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: 'M', premade: p.id }), b, lib), lib);
}

const feat = (c: Character, name: string) => {
  const f = c.features.find((x) => x.name === name);
  if (!f) throw new Error(`${name} missing: ${c.features.map((x) => x.name).join(', ')}`);
  return f;
};
const has = (c: Character, name: string) => c.features.some((x) => x.name === name);
const row = (c: Character, re: RegExp): Attack => {
  const a = c.attacks.find((x) => re.test(x.name));
  if (!a) throw new Error(`no ${re} row: ${c.attacks.map((x) => x.name).join(', ')}`);
  return a;
};
const dagger = (c: Character) => row(c, /^Dagger$/);
const sneakOn = (c: Character, a: Attack) => hitExtras(c, a).some((x) => x.name === 'Sneak Attack');
const refresh = (c: Character) => refreshCharacter(c, lib);
const withEffect = (c: Character, name: string) => {
  const e = featureEffect(c, feat(c, name));
  if (!e) throw new Error(`${name} has no effect`);
  return refresh(startEffect(c, e));
};
const kit: Item = { id: 'kit', name: "Poisoner's Kit", quantity: 1, weight: 2 } as Item;

describe('Sneak Attack', () => {
  it('rolls by Rogue level, only with Finesse or ranged weapons, once per turn', () => {
    const c = rogue(5);
    expect(rogueLevel(c)).toBe(5);
    expect(sneakAttackDice(c)).toBe('3d6');
    const sa = hitExtras(c, dagger(c)).find((x) => x.name === 'Sneak Attack')!;
    expect(sa.dice).toBe('3d6');
    expect(sa.oncePerTurn).toBe(true);
    expect(sneakOn(c, row(c, /^Shortbow$/))).toBe(true);
    // No Sneak Attack with an Unarmed Strike (neither Finesse nor ranged).
    expect(sneakOn(c, row(c, /^Unarmed Strike$/))).toBe(false);
    expect(sneakAttackDice(rogue(20))).toBe('10d6');
  });

  it('Dread Incarnate treats 1s and 2s on Sneak Attack dice as 3s', () => {
    const c = rogue(17, { sub: 'scion-of-the-three' });
    const sa = hitExtras(c, dagger(c)).find((x) => x.name === 'Sneak Attack')!;
    expect(sa.minDie).toBe(3);
    const r = rollHitExtras(c, [sa], false, () => 0);
    expect(r.rolls[0].total).toBe(9 * 3);
  });
});

describe('Cunning Strike', () => {
  it('offers Poison, Trip and Withdraw at DC 8 + DEX + PB, one at a time until Rogue 11', () => {
    const c = rogue(5);
    const dex = Math.floor((c.abilities.dex - 10) / 2);
    expect(cunningStrikeDc(c)).toBe(8 + dex + 3);
    const opts = cunningStrikeOptions(c);
    expect(opts.map((o) => o.key)).toEqual(['poison', 'trip', 'withdraw']);
    expect(opts.find((o) => o.key === 'poison')).toMatchObject({ cost: 1, save: 'con', dc: 8 + dex + 3, missingKit: true });
    expect(opts.find((o) => o.key === 'trip')?.save).toBe('dex');
    expect(cunningStrikeMax(c)).toBe(1);
    expect(toggleCunning(['poison'], 'trip', 1)).toEqual(['trip']);
    expect(cunningStrikeOptions({ ...c, inventory: [...c.inventory, kit] }).find((o) => o.key === 'poison')?.missingKit).toBeUndefined();
  });

  it('gives up Sneak Attack dice for each option and reports the save', () => {
    const c = rogue(11);
    expect(cunningStrikeMax(c)).toBe(2);
    const extras = hitExtras(c, dagger(c)).filter((x) => x.name === 'Sneak Attack');
    expect(extras[0].dice).toBe('6d6');
    const r = applyCunningStrike(c, extras, ['trip', 'withdraw']);
    expect(r.extras[0].dice).toBe('4d6');
    expect(r.lines.map((l) => l.key)).toEqual(['trip', 'withdraw']);
    expect(r.lines[0]).toMatchObject({ save: 'dex', dc: cunningStrikeDc(c) });
  });

  it('adds Devious Strikes at 14 and skips options that cost more dice than are left', () => {
    const c = rogue(14);
    expect(cunningStrikeOptions(c).map((o) => o.key)).toEqual(expect.arrayContaining(['daze', 'knockOut', 'obscure']));
    const sneak = [{ name: 'Sneak Attack', dice: '7d6' }];
    const r = applyCunningStrike(c, sneak, ['knockOut', 'obscure']);
    // Knock Out costs 6 of 7; Obscure (3) no longer fits.
    expect(r.lines.map((l) => l.key)).toEqual(['knockOut']);
    expect(r.extras[0].dice).toBe('1d6');
    // All the dice spent: no Sneak Attack roll is left.
    expect(applyCunningStrike(c, [{ name: 'Sneak Attack', dice: '6d6' }], ['knockOut']).extras).toEqual([]);
  });

  it('adds subclass options: Stealth Attack, Terrify, Goad and Awe, Magical Sabotage; Envenom Weapons rolls 2d6', () => {
    expect(cunningStrikeOptions(rogue(9)).some((o) => o.key === 'stealthAttack')).toBe(true);
    expect(cunningStrikeOptions(rogue(9, { sub: 'scion-of-the-three' })).find((o) => o.key === 'terrify')?.save).toBe('wis');
    expect(cunningStrikeOptions(rogue(13, { sub: 'swashbuckler' })).map((o) => o.key)).toEqual(expect.arrayContaining(['goad', 'awe', 'invigorate', 'parry']));
    expect(cunningStrikeOptions(rogue(9, { sub: 'magic-stealer' })).map((o) => o.key)).toEqual(expect.arrayContaining(['susceptibility', 'disrupt', 'stealResistance']));
    const a = rogue(13, { sub: 'assassin' });
    const r = applyCunningStrike(a, [{ name: 'Sneak Attack', dice: '7d6' }], ['poison'], () => 0.99);
    expect(r.lines[0].roll).toEqual({ what: 'envenom', total: 12, dice: '2d6' });
  });

  it('works for a 2024 subclass on the 2014 Rogue, without the base options', () => {
    const c = rogue(9, { classId: 'rogue-2014', sub: 'scion-of-the-three' });
    expect(cunningStrikeOptions(c).map((o) => o.key)).toEqual(['terrify']);
  });
});

describe('Rogue features on the sheet', () => {
  it('Steady Aim gives Advantage and Speed 0; Infiltration Expertise keeps the Speed', () => {
    const c = rogue(3);
    const on = withEffect(c, 'Steady Aim');
    expect(currentSpeed(on)).toBe(0);
    expect(on.effects?.[0].endsOnAttack).toBe(true);
    expect(on.effects?.[0].mods?.[0]).toMatchObject({ target: 'attack', advantage: true });
    const a = withEffect(rogue(9, { sub: 'assassin' }), 'Steady Aim');
    expect(currentSpeed(a)).toBeGreaterThan(0);
  });

  it('Reliable Talent counts a d20 below 10 as 10 on proficient checks', () => {
    const c = rogue(7);
    expect(skillCheck(c, 'stealth').minD20).toBe(10);
    const unskilled = (['athletics', 'medicine', 'nature', 'religion', 'animalHandling'] as const).find((s) => !c.skills[s])!;
    expect(skillCheck(c, unskilled).minD20).toBeUndefined();
  });

  it('Stroke of Luck is once per Short Rest; Slippery Mind adds WIS and CHA saves', () => {
    const c = rogue(20);
    expect(feat(c, 'Stroke of Luck').uses).toMatchObject({ max: 1, recharge: 'short' });
    expect(c.savingThrows).toEqual(expect.arrayContaining(['dex', 'int', 'wis', 'cha']));
  });

  it('Evasion and Uncanny Dodge go in the damage box; Evasion is off while Incapacitated', () => {
    const c = rogue(7);
    const r = damageReactions(c);
    expect(r.map((x) => `${x.name}:${x.kind}`)).toEqual(expect.arrayContaining(['Evasion:none', 'Evasion:halve', 'Uncanny Dodge:halve']));
    expect(afterReactions(20, r.filter((x) => x.kind === 'none'))).toBe(0);
    expect(damageReactions({ ...c, conditions: ['stunned'] }).some((x) => x.name === 'Evasion')).toBe(false);
    // The 2014 Uncanny Dodge halves too.
    expect(damageReactions(rogue(5, { classId: 'rogue-2014' })).some((x) => x.name === 'Uncanny Dodge')).toBe(true);
  });

  it('Cunning Action reports the Dash distance and rolls Hide; Elusive follows Incapacitated', () => {
    const c = rogue(18);
    expect(rogueButtons(c, feat(c, 'Cunning Action'), 30)).toEqual(expect.arrayContaining([{ kind: 'report', key: 'dash', values: { speed: 30 } }, { kind: 'skill', key: 'hide', skill: 'stealth' }]));
    expect(rogueButtons(c, feat(c, 'Elusive'), 30)).toEqual([{ kind: 'elusive', on: true }]);
    expect(rogueButtons({ ...c, conditions: ['unconscious'] }, feat(c, 'Elusive'), 30)).toEqual([{ kind: 'elusive', on: false }]);
  });

  it('Thief: jumps with DEX, four attunements, a charge roll and a second turn at Initiative − 10', () => {
    const c = rogue(17);
    const jump = rogueButtons(c, feat(c, 'Second-Story Work'), 30)[0];
    expect(jump).toMatchObject({ kind: 'report', key: 'jump', values: { long: c.abilities.dex } });
    expect(maxAttuned(c)).toBe(4);
    expect(rogueButtons(c, feat(c, 'Use Magic Device'), 30).map((b) => b.kind)).toEqual(['charge', 'skill']);
    expect(secondTurnInitiative(18)).toBe(8);
  });

  it('Assassin: Assassinate adds the Rogue level to Sneak Attack; Death Strike asks for a CON save', () => {
    const c = rogue(17, { sub: 'assassin', multi: [{ classId: 'fighter', level: 3 }] });
    expect(hitExtras(c, dagger(c)).some((x) => x.name === 'Assassinate')).toBe(false);
    const on = withEffect(c, 'Assassinate');
    const extras = hitExtras(on, dagger(on));
    expect(extras.find((x) => x.name === 'Assassinate')?.dice).toBe('17');
    expect(extras.find((x) => x.name === 'Death Strike')?.rider).toMatch(/^DC \d+ CON$/);
    expect(on.effects?.[0].mods?.[0]).toMatchObject({ target: 'attack', advantage: true });
  });

  it('Arcane Trickster: Mage Hand, third-caster slots', () => {
    const c = rogue(7, { sub: 'arcane-trickster' });
    expect(c.spells.some((s) => s.spellId === 'mage-hand')).toBe(true);
    expect(spellSlots(c)).toEqual([4, 2]);
  });

  it('Soulknife: Psychic Blade rows with Sneak Attack, Psionic dice spent only on a success, Rend Mind', () => {
    const c = rogue(17, { sub: 'soulknife' });
    const blade = row(c, /^Psychic Blade$/);
    expect(blade.id).toBe(`${WEAPON_ATTACK_PREFIX}rogue:psychic-blade`);
    expect(blade.damage).toMatch(/^1d6\+\d+ Psychic$/);
    expect(blade.mastery?.kind).toBe('vex');
    expect(row(c, /Bonus Action/).damage).toMatch(/^1d4/);
    expect(sneakOn(c, blade)).toBe(true);
    const rend = hitExtras(c, blade).find((x) => x.name === 'Rend Mind')!;
    expect(rend).toMatchObject({ spends: true, left: 1 });
    expect(hitExtras(c, dagger(c)).some((x) => x.name === 'Rend Mind')).toBe(false);
    expect(psionicDie(c)).toBe('1d12');
    expect(rollPsionicDie(c, () => 0.5)).toBe(7);
    expect(feat(spendPsionic(c)!, 'Psionic Power').uses?.used).toBe(1);
    // Rend Mind back for three dice.
    const spent = { ...c, features: c.features.map((f) => (f.name === 'Rend Mind' ? { ...f, uses: { ...f.uses!, used: 1 } } : f)) };
    const back = regainRendMind(spent, feat(spent, 'Rend Mind'))!;
    expect(feat(back, 'Rend Mind').uses?.used).toBe(0);
    expect(feat(back, 'Psionic Power').uses?.used).toBe(3);
  });

  it('2014 Soulknife: Psionic Power is a dice pool with a die; blades without Vex', () => {
    const c = rogue(5, { classId: 'rogue-2014', sub: 'soulknife-2014' });
    expect(feat(c, 'Psionic Power').uses?.pool).toBe('dice');
    expect(psionicDie(c)).toBe('1d8');
    expect(row(c, /^Psychic Blade$/).mastery).toBeUndefined();
  });

  it('the revisited Soulknife: the Psionic Talent die shrinks, grows and resets', () => {
    const c = rogue(13, { classId: 'rogue-2014', sub: 'soulknife-v2-ua2014' });
    expect(talentDie(c)).toMatchObject({ sides: 10, start: 10, gone: false });
    const down = rollTalent(c, () => 0.99)!;
    expect(down.change).toBe('down');
    expect(talentDie(down.character)?.sides).toBe(8);
    const up = rollTalent(down.character, () => 0)!;
    expect(talentDie(up.character)?.sides).toBe(10);
    const gone = shrinkTalent(shrinkTalent(shrinkTalent(shrinkTalent(c)!)!)!)!;
    expect(talentDie(gone)?.gone).toBe(true);
    expect(shrinkTalent(gone)).toBeUndefined();
    expect(talentDie(replenishTalent(gone, feat(gone, 'Psi Replenishment'))!)?.sides).toBe(10);
    const veilSpent = { ...c, features: c.features.map((f) => (f.name === 'Psionic Veil' ? { ...f, uses: { ...f.uses!, used: 1 } } : f)) };
    const veil = regainWithTalent(veilSpent, feat(veilSpent, 'Psionic Veil'))!;
    expect(feat(veil, 'Psionic Veil').uses?.used).toBe(0);
    expect(talentDie(veil)?.sides).toBe(8);
  });

  it('Phantom: soul trinkets give Advantage on CON and death saves and pay for Wails and Ghost Walk', () => {
    const c = rogue(13, { sub: 'phantom' });
    const two = setTrinkets(c, 5);
    expect(trinkets(two)).toBe(3);
    expect(two.effects?.[0].mods).toEqual(expect.arrayContaining([expect.objectContaining({ target: 'deathSave', advantage: true })]));
    const w = wailsWithTrinket(two)!;
    expect(trinkets(w.character)).toBe(2);
    expect(w.dice).toBe('4d6');
    const spent = { ...two, features: two.features.map((f) => (f.name === 'Ghost Walk' ? { ...f, uses: { ...f.uses!, used: 1 } } : f)) };
    expect(feat(ghostWalkWithTrinket(spent)!, 'Ghost Walk').uses?.used).toBe(0);
    expect(trinkets(setTrinkets(c, 0))).toBe(0);
  });

  it('Whispers of the Dead: the picked skill gets the Proficiency Bonus', () => {
    const c = rogue(3, { sub: 'phantom' });
    const skill = (['medicine', 'nature', 'religion', 'animalHandling', 'history'] as const).find((s) => !c.skills[s])!;
    const before = skillCheck(c, skill).modifier;
    const on = refresh(startEffect(c, borrowedSkillEffect(feat(c, 'Whispers of the Dead'), skill)));
    expect(skillCheck(on, skill).modifier).toBe(before + 2);
  });

  it('Magic Stealer: an absorbed spell adds its level in d6 Force to the next Sneak Attack', () => {
    const c = rogue(3, { sub: 'magic-stealer' });
    const next = absorbSpell(c, feat(c, 'Empower Sneak Attack'), 3)!;
    expect(feat(next, 'Empower Sneak Attack').uses?.used).toBe(1);
    expect(hitExtras(next, dagger(next)).find((x) => x.name === 'Empower Sneak Attack')).toMatchObject({ dice: '3d6', label: 'Force' });
  });

  it('tracks by itself: Empower Sneak Attack ends once rolled, trinkets refill, the 2014 die comes back once per rest', () => {
    const m = absorbSpell(rogue(3, { sub: 'magic-stealer' }), feat(rogue(3, { sub: 'magic-stealer' }), 'Empower Sneak Attack'), 2)!;
    expect(afterHitExtras(m, ['Sneak Attack']).effects?.length).toBe(1);
    expect(afterHitExtras(m, ['Sneak Attack', 'Empower Sneak Attack']).effects).toBeUndefined();
    const p = rogue(13, { sub: 'phantom' });
    const rested = longRest(setTrinkets(p, 1), buildRuleSet(), { place: 'standard' });
    expect(rested.ok && trinkets(rested.result.character)).toBe(2);
    const k = spendPsionic(spendPsionic(rogue(5, { classId: 'rogue-2014', sub: 'soulknife-2014' }))!)!;
    const once = regainPsionic(k)!;
    expect(psionicRegainUsed(once)).toBe(true);
    expect(regainPsionic(once)).toBeUndefined();
    expect(psionicRegainUsed(shortRest(once).character)).toBe(false);
  });

  it('Scout Sudden Strike, 2014 Use Magic Device, Ethereal Jaunt, Insightful Manipulator, borrowed tools', () => {
    const s = rogue(17, { classId: 'rogue-2014', sub: 'scout' });
    expect(hitExtras(s, dagger(s)).find((x) => x.name === 'Sudden Strike')?.dice).toBe('9d6');
    expect(ignoresItemRequirements(rogue(13, { classId: 'rogue-2014', sub: 'thief-2014' }))).toBe(true);
    expect(ignoresItemRequirements(rogue(13))).toBe(false);
    expect(shuntDamage(15)).toBe(30);
    const r = rogue(17, { classId: 'rogue-2014', sub: 'revived-ua2014' });
    expect(rogueButtons(r, feat(r, 'Ethereal Jaunt'), 30).map((b) => b.kind)).toEqual(['report', 'shunt']);
    const m = rogue(9, { classId: 'rogue-2014', sub: 'mastermind' });
    expect(rogueButtons(m, feat(m, 'Insightful Manipulator'), 30)[0]).toMatchObject({ values: { int: m.abilities.int, levels: 9 } });
    const p = rogue(3, { sub: 'phantom' });
    const on = startEffect(p, borrowedToolEffect(feat(p, 'Whispers of the Dead'), 'Herbalism Kit'));
    expect(toolEntries(on, []).map((x) => x.name)).toContain('Herbalism Kit');
    expect(toolEntries(p, []).map((x) => x.name)).not.toContain('Herbalism Kit');
  });

  it('attack reminders: Fancy Footwork on melee rolls, not on a shortbow', () => {
    const c = rogue(3, { sub: 'swashbuckler' });
    expect(rogueAttackNotes(c, dagger(c))).toEqual(expect.arrayContaining(['fancyFootwork', 'rakishAudacity']));
    expect(rogueAttackNotes(c, row(c, /^Shortbow$/))).not.toContain('fancyFootwork');
  });

  it('The Revived: Bolts from the Grave is a row dealing the Sneak Attack dice as Necrotic, without Sneak Attack on it', () => {
    const c = rogue(5, { classId: 'rogue-2014', sub: 'revived-ua2014' });
    const bolts = row(c, /^Bolts from the Grave$/);
    expect(bolts.damage).toBe('3d6 Necrotic');
    expect(sneakOn(c, bolts)).toBe(false);
    expect(rogueAttackSpecs(c).some((s) => s.key === 'bolts-from-the-grave')).toBe(true);
  });

  it('2014 Assassin: Infiltration Expertise spends 25 GP', () => {
    const c = rogue(9, { classId: 'rogue-2014', sub: 'assassin-2014' });
    expect(rogueButtons(c, feat(c, 'Infiltration Expertise'), 30)).toEqual([{ kind: 'gold', amount: 25 }]);
    const rich = { ...c, currency: { ...c.currency, gp: 30 } };
    expect(spendGold(rich, 25)?.currency.gp).toBe(5);
    expect(spendGold({ ...c, currency: { ...c.currency, gp: 10 } }, 25)).toBeUndefined();
  });
});

describe('Multiclass Rogues', () => {
  it('Rogue/Fighter: Sneak Attack, Cunning Strike DC and Reliable Talent follow the Rogue level; Extra Attack keeps Sneak Attack once per turn', () => {
    const c = rogue(5, { multi: [{ classId: 'fighter', level: 6, subclassId: 'battle-master' }], prefer: ['trip-attack', 'menacing-attack', 'pushing-attack'] });
    expect(c.level).toBe(11);
    expect(rogueLevel(c)).toBe(5);
    expect(sneakAttackDice(c)).toBe('3d6');
    const dex = Math.floor((c.abilities.dex - 10) / 2);
    // PB comes from the character level (11: +4).
    expect(cunningStrikeDc(c)).toBe(8 + dex + 4);
    expect(has(c, 'Reliable Talent')).toBe(false);
    expect(attacksPerAction(c)).toBe(2);
    expect(has(c, 'Action Surge')).toBe(true);
    expect(has(c, 'Cunning Action')).toBe(true);
    const extras = hitExtras(c, dagger(c));
    expect(extras.find((x) => x.name === 'Sneak Attack')?.oncePerTurn).toBe(true);
    // Battle Master maneuvers sit beside Cunning Strike: the strike only touches Sneak Attack.
    const maneuver = extras.find((x) => /Trip Attack|Menacing Attack|Pushing Attack/.test(x.name));
    expect(maneuver).toBeDefined();
    const r = applyCunningStrike(c, extras.filter((x) => x.name === 'Sneak Attack' || x === maneuver), ['trip']);
    expect(r.extras.find((x) => x.name === 'Sneak Attack')?.dice).toBe('2d6');
    expect(r.extras).toContain(maneuver);
  });

  it('Rogue/Ranger and Rogue/Warlock: Hunter’s Mark and Hex add their lines beside Sneak Attack', () => {
    const c = rogue(3, { multi: [{ classId: 'ranger', level: 3, subclassId: 'gloom-stalker' }] });
    const marked = { ...c, effects: [{ id: 'spell:x', name: "Hunter's Mark" }] };
    const names = hitExtras(marked, row(marked, /^Shortbow$/)).map((x) => x.name);
    expect(names).toEqual(expect.arrayContaining(['Sneak Attack', "Hunter's Mark"]));
    // Dread Ambusher's extra damage is offered on the same shot.
    expect(names).toContain('Dreadful Strike');
    const w = rogue(3, { multi: [{ classId: 'warlock', level: 1 }] });
    const hexed = { ...w, effects: [{ id: 'spell:h', name: 'Hex' }] };
    expect(hitExtras(hexed, dagger(hexed)).map((x) => x.name)).toEqual(expect.arrayContaining(['Sneak Attack', 'Hex']));
  });

  it('a CHA pact weapon with Finesse still qualifies for Sneak Attack', () => {
    const c = rogue(3);
    const pact: Attack = { id: `${WEAPON_ATTACK_PREFIX}pact-rapier`, name: 'Rapier', bonus: '+7', damage: '1d8+4 Piercing', range: '5 ft', notes: 'Finesse, Pact weapon' };
    expect(sneakOn(c, pact)).toBe(true);
  });

  it('Rogue/Paladin: Divine Smite and Sneak Attack both double their dice on a Critical Hit', () => {
    const c = rogue(3, { multi: [{ classId: 'paladin', level: 2 }] });
    const extras = hitExtras(c, dagger(c));
    const sneak = extras.find((x) => x.name === 'Sneak Attack')!;
    const smite = extras.find((x) => /Divine Smite/.test(x.name) && x.slot)!;
    expect(smite).toBeDefined();
    const r = rollHitExtras(c, [sneak, smite], true, () => 0.999);
    expect(r.rolls.find((x) => x.name === 'Sneak Attack')?.total).toBe(4 * 6);
    expect(r.rolls.find((x) => /Divine Smite/.test(x.name))?.total).toBe(4 * 8);
  });

  it('Rogue/Monk: Unarmed Strikes never Sneak Attack, a Finesse weapon does', () => {
    const c = rogue(3, { multi: [{ classId: 'monk', level: 3 }] });
    expect(sneakOn(c, row(c, /^Unarmed Strike$/))).toBe(false);
    expect(sneakOn(c, dagger(c))).toBe(true);
  });

  it('Evasion and Uncanny Dodge from Rogue and Monk or Ranger are one switch each', () => {
    const c = rogue(7, { multi: [{ classId: 'monk', level: 7 }] });
    const r = damageReactions(c);
    expect(r.filter((x) => x.name === 'Evasion').map((x) => x.kind).sort()).toEqual(['halve', 'none']);
    expect(r.filter((x) => x.name === 'Uncanny Dodge')).toHaveLength(1);
    const h = rogue(5, { multi: [{ classId: 'ranger', level: 15, subclassId: 'hunter' }] });
    expect(damageReactions(h).filter((x) => x.name === 'Uncanny Dodge').length).toBeLessThanOrEqual(1);
  });

  it('Expertise from Rogue and Bard never goes past double', () => {
    const c = rogue(6, { multi: [{ classId: 'bard', level: 9 }] });
    expect(Math.max(...Object.values(c.skills).map((v) => v ?? 0))).toBe(2);
    expect(Object.values(c.skills).filter((v) => v === 2).length).toBeGreaterThanOrEqual(4);
  });

  it('multiclassing into Rogue: one skill, Thieves’ Tools and Light armor', () => {
    const f1 = into('fighter', 1, []);
    const c = into('fighter', 1, [{ classId: 'rogue', level: 1 }]);
    const count = (x: Character) => Object.values(x.skills).filter((v) => (v ?? 0) > 0).length;
    expect(count(c) - count(f1)).toBe(1);
    expect(c.training.tools.toLowerCase()).toContain("thieves' tools");
    expect(c.training.armor.join(',')).toContain('light');
    expect(sneakAttackDice(c)).toBe('1d6');
  });

  it('Arcane Trickster with Wizard or Sorcerer levels: the multiclass slot table (a third caster)', () => {
    const w = rogue(3, { sub: 'arcane-trickster', multi: [{ classId: 'wizard', level: 1 }] });
    // Caster level 1 (Rogue 3 ÷ 3) + 1 = 2: three level 1 slots.
    expect(spellSlots(w)).toEqual([3]);
    const s = rogue(6, { sub: 'arcane-trickster', multi: [{ classId: 'sorcerer', level: 3 }] });
    // 2 + 3 = 5: 4, 3, 2.
    expect(spellSlots(s)).toEqual([4, 3, 2]);
  });
});
