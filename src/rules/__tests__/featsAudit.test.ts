import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import type { ChoiceDef, FeatDef, OptionDef } from '../../content/types';
import { attackTest } from '../attacks';
import { applyBuild, buildLibrary, newBuild, type Build } from '../builder';
import { damageReactions } from '../damageReactions';
import { featureEffect, startEffect } from '../effects';
import { featureSaveDc } from '../featureDc';
import { featHitDie, featKeepsConcentration, featSpellMinDie } from '../featHooks';
import { featButtons, featHitDiceDamage, featHitDieHeal, featLines } from '../feats';
import { newCharacter } from '../factory';
import { buildRuleSet } from '../modules';
import { spellNumbers } from '../spellMath';
import type { Character, Feature } from '../types';
import { castOptions, slotsAvailable, spellSlots, spendSlot } from '../spellcasting';
import { longRest, setTempHp, spendHitDie, takeDamage } from '../vitals';

const lib = buildLibrary(BUILT_IN_PACKS);
const RULES = buildRuleSet();
const base = { str: 15, dex: 14, con: 14, int: 12, wis: 12, cha: 12 };

/** A character with the feat added on the sheet (no prerequisites), its choices under extra/feat=<id>/…. */
function make(featId: string, picks: Record<string, string[]> = {}, level = 10, classId = 'fighter', extra: Record<string, string[]> = {}): Character {
  const k = (id: string) => `extra/feat=${featId}/${id}`;
  const choices = Object.fromEntries(Object.entries(picks).map(([id, v]) => [k(id), v]));
  const b: Build = { ...newBuild(), base, speciesId: 'human', size: 'medium', backgroundId: 'sage', bgBonus: { int: 2, con: 1 }, classes: [{ classId, level }], bonusFeats: [featId], choices: { ...choices, ...extra } };
  return applyBuild(newCharacter({ name: 'Test' }), b, lib);
}
const featFeature = (c: Character, name: string): Feature => c.features.find((f) => f.origin === 'feat' && f.name === name)!;

// ---- The audit: every feat, at every option of every choice ----

/** Picks that are the builder's job: the plain Ability Score Improvement. */
const BUILDER_ONLY = /^Ability Score Improvement$/;

function optionDef(feat: FeatDef, name: string): OptionDef | undefined {
  for (const ch of feat.choices ?? []) for (const o of ch.options ?? []) if (`${feat.name}: ${o.name}` === name) return o;
  return undefined;
}

function textOnly(c: Character, feat: FeatDef): string[] {
  const bad: string[] = [];
  for (const f of c.features) {
    const top = f.name === feat.name;
    if (!top && !(f.name.startsWith(`${feat.name}: `) && optionDef(feat, f.name))) continue;
    if (BUILDER_ONLY.test(f.name)) continue;
    const def: { grants?: object; choices?: ChoiceDef[] } | undefined = top ? feat : optionDef(feat, f.name);
    const real =
      !!f.uses ||
      !!f.cost ||
      !!f.roll ||
      !!(def?.grants && Object.keys(def.grants).length) ||
      !!def?.choices?.some((x) => x.kind !== 'ability') ||
      !!featureEffect(c, f) ||
      !!featureSaveDc(c, f) ||
      (c.mods ?? []).some((m) => m.label === f.name) ||
      c.spells.some((s) => s.from === f.name) ||
      featLines(c, f).length > 0 ||
      featButtons(c, f).length > 0;
    if (!real) bad.push(`${feat.id}: ${f.name}`);
  }
  return bad;
}

function variants(feat: FeatDef): Record<string, string[]>[] {
  const out: Record<string, string[]>[] = [{}];
  for (const ch of feat.choices ?? []) {
    if (ch.kind !== 'option' || ch.id === 'spell-ability') continue;
    for (const o of ch.options ?? []) out.push({ [ch.id]: [o.id] });
  }
  return out;
}

describe('Audit: no feat stays text only', () => {
  it('every feat of every source, each option, at levels 4 and 20', () => {
    const bad = new Set<string>();
    for (const feat of Object.values(lib.feats)) for (const v of variants(feat)) for (const level of [4, 20]) textOnly(make(feat.id, v, level), feat).forEach((x) => bad.add(x));
    expect([...bad]).toEqual([]);
  }, 300_000);
});

// ---- Rules checks ----

describe('2024 feats tables use a lot', () => {
  it('Inspiring Leader: Temporary HP = level + the raised score modifier, for the raised WIS or CHA', () => {
    const c = make('inspiring-leader', { ability: ['cha'] }, 8);
    const f = featFeature(c, 'Inspiring Leader');
    // CHA 12 + 1 = 13 → +1.
    expect(featButtons(c, f)).toEqual([{ kind: 'tempHp', amount: 9 }]);
    expect(featLines(c, f)[0]).toEqual({ key: 'inspiring', params: { amount: 9 } });
  });

  it('Heavy Armor Master: a damage box reduction of PB, only in Heavy armor; 2014: 3', () => {
    const c = make('heavy-armor-master', { ability: ['str'] }, 9);
    expect(damageReactions(c).some((r) => r.name === 'Heavy Armor Master')).toBe(false);
    const heavy = { ...c, itemEffects: { ...c.itemEffects!, armor: 'heavy' as const } };
    expect(damageReactions(heavy).find((r) => r.name === 'Heavy Armor Master')).toMatchObject({ kind: 'reduce', amount: 4 });
    const old = make('heavy-armor-master-2014', { ability: ['str'] }, 9);
    const oldHeavy = { ...old, itemEffects: { ...old.itemEffects!, armor: 'heavy' as const } };
    expect(damageReactions(oldHeavy).find((r) => r.name === 'Heavy Armor Master (2014)')).toMatchObject({ kind: 'reduce', amount: 3 });
  });

  it('Shield Master: no damage on a made DEX save while a Shield is held', () => {
    const c = make('shield-master', { ability: ['str'] }, 4);
    const held = { ...c, itemEffects: { ...c.itemEffects!, shield: true } };
    expect(damageReactions(held).find((r) => r.name === 'Shield Master')?.kind).toBe('none');
  });

  it('Elemental Adept: 1s count as 2s on the picked type only', () => {
    const c = make('elemental-adept', { ability: ['int'], element: ['fire'] }, 5, 'wizard', { 'c:wizard/cantrips': ['fire-bolt', 'ray-of-frost', 'light'] });
    expect(featSpellMinDie(c, 'fire')?.min).toBe(2);
    expect(featSpellMinDie(c, 'cold')).toBeUndefined();
    const bolt = c.spells.find((s) => s.spellId === 'fire-bolt')!;
    const n = spellNumbers(c, bolt)[0];
    expect(n.minDie).toBe(2);
    expect(n.minDieLabel).toBe('Elemental Adept');
    const frost = c.spells.find((s) => s.spellId === 'ray-of-frost')!;
    expect(spellNumbers(c, frost)[0].minDie).toBeUndefined();
  });

  it('Healer: roll buttons of each Hit Die size + PB', () => {
    const c = make('healer', {}, 5);
    const f = featFeature(c, 'Healer');
    expect(featButtons(c, f).map((b) => (b.kind === 'roll' ? b.dice : b.kind))).toEqual(['1d6+3', '1d8+3', '1d10+3', '1d12+3']);
  });

  it('Defensive Duelist: the switch adds PB to AC', () => {
    const c = make('defensive-duelist', { ability: ['dex'] }, 5);
    const e = featureEffect(c, featFeature(c, 'Defensive Duelist'))!;
    expect(e.mods).toEqual([{ target: 'ac', value: 'pb' }]);
  });

  it('Sentinel and Polearm Master: a Use button for the Reaction and Bonus Action attacks', () => {
    for (const [id, name] of [['sentinel', 'Sentinel'], ['polearm-master', 'Polearm Master']]) {
      const c = make(id, { ability: ['str'] }, 5);
      expect(featButtons(c, featFeature(c, name))).toContainEqual({ kind: 'announce' });
    }
  });

  it('Lucky keeps its own uses and gets no second Use button', () => {
    const c = make('lucky', {}, 5);
    const f = featFeature(c, 'Lucky');
    expect(f.uses?.max).toBe(3);
    expect(featButtons(c, f)).toEqual([]);
  });

  it('Telekinetic: save DC from the raised score', () => {
    const c = make('telekinetic', { ability: ['wis'] }, 5);
    // WIS 12 + 1 = 13 → +1; 8 + 3 + 1.
    expect(featLines(c, featFeature(c, 'Telekinetic'))).toContainEqual({ key: 'dc', params: { dc: 12 } });
  });

  it('Fey Touched, Shadow Touched, Telepathic: the raised score casts the spells', () => {
    const fey = make('fey-touched', { ability: ['cha'], spell: ['bless'] }, 5);
    expect(fey.spells.filter((s) => s.from === 'Fey Touched').map((s) => s.notes?.slice(0, 15))).toEqual(['Casts with CHA.', 'Casts with CHA.']);
    expect(make('shadow-touched', { ability: ['int'] }, 5).spells.find((s) => s.spellId === 'invisibility')?.notes).toMatch(/^Casts with INT\./);
    expect(make('telepathic', { ability: ['wis'] }, 5).spells.find((s) => s.spellId === 'detect-thoughts')?.notes).toMatch(/^Casts with WIS\./);
  });

  it('Savage Attacker (2014) rolls weapon damage twice too', () => {
    expect(make('savage-attacker-2014').attackRules?.savage).toBe(true);
  });
});

describe('feats the engine reads', () => {
  it('Boon of the Iron Mind: damage asks for no Concentration save', () => {
    const c = { ...make('boon-of-the-iron-mind', { ability: ['con'] }, 19), concentration: { spellId: 'x', name: 'Bless' } };
    expect(featKeepsConcentration(c)).toBe(true);
    const r = takeDamage(c, 5);
    expect(r.events.some((e) => e.type === 'concentrationCheck')).toBe(false);
    expect(r.character.concentration?.name).toBe('Bless');
  });

  it('Prone Fighting: Prone gives attacks no Disadvantage', () => {
    const plain = { ...make('alert'), conditions: ['prone' as const] };
    const styled = { ...make('prone-fighting'), conditions: ['prone' as const] };
    expect(attackTest(plain, { bonus: '+5' })?.mode).toBe('disadvantage');
    expect(attackTest(styled, { bonus: '+5' })?.mode).toBe('normal');
  });

  it('Boon of Bountiful Health: Hit Point Dice count their maximum, Temporary HP +5', () => {
    const c = make('boon-of-bountiful-health', { ability: ['con'] }, 19);
    expect(featHitDie(c, 1, 10).roll).toBe(10);
    const hurt = { ...c, hp: { ...c.hp, current: 1 } };
    const r = spendHitDie(hurt, 1, RULES)!;
    // d10 max 10 + CON modifier.
    expect(r.character.hp.current).toBe(1 + 10 + Math.floor((c.abilities.con - 10) / 2));
    expect(setTempHp(c, 7).character.hp.temp).toBe(12);
  });

  it('Durable (2014): a Hit Point Die heals at least twice the CON modifier', () => {
    const c = make('durable-2014', { ability: ['con'] }, 5);
    const con = Math.floor((c.abilities.con - 10) / 2);
    expect(featHitDie(c, 1, 10).min).toBe(Math.max(2, 2 * con));
    const hurt = { ...c, hp: { ...c.hp, current: 1 } };
    expect(spendHitDie(hurt, 1, RULES)!.character.hp.current).toBe(1 + Math.max(2, 2 * con, 1 + con));
  });

  it('Dwarven Fortitude spends a Hit Point Die and heals roll + CON', () => {
    const c = make('dwarven-fortitude', { ability: ['con'] }, 5);
    const hurt = { ...c, hp: { ...c.hp, current: 1 } };
    const r = featHitDieHeal(hurt, RULES, true, () => 0.99)!;
    expect(r.roll).toBe(10);
    expect(r.result.character.hitDice.spent).toBe(1);
    expect(r.result.character.hp.current).toBe(1 + r.amount);
  });

  it('Spellfire Adept spends up to two Hit Point Dice for the damage roll', () => {
    const c = make('spellfire-adept', { ability: ['cha'] }, 5);
    const r = featHitDiceDamage(c, 2, () => 0)!;
    expect(r.dice).toBe('1d10 + 1d10');
    expect(r.total).toBe(2);
    expect(r.character.hitDice.spent).toBe(2);
  });

  it('Boon of Desperate Resilience: a switch for Resistance to all but Force', () => {
    const c = make('boon-of-desperate-resilience', { ability: ['con'] }, 19);
    const on = startEffect(c, featureEffect(c, featFeature(c, 'Boon of Desperate Resilience'))!);
    const e = on.effects![0];
    expect(e.resistances).toContain('fire');
    expect(e.resistances).not.toContain('force');
  });
});

describe('content the audit asked for', () => {
  it('Boon of High Magic: one more level 9 slot that spends and comes back on a Long Rest', () => {
    const plain = make('alert', {}, 20, 'wizard');
    const boon = make('boon-of-high-magic', {}, 20, 'wizard');
    expect(spellSlots(plain)[8]).toBe(1);
    expect(spellSlots(boon)[8]).toBe(2);
    // No level 9 slots yet: nothing added.
    expect(spellSlots(make('boon-of-high-magic', {}, 15, 'wizard'))[8] ?? 0).toBe(0);
    let c = boon;
    for (let i = 0; i < 2; i++) c = spendSlot(c, castOptions(c, 9).find((o) => o.level === 9)!)!;
    expect(slotsAvailable(c, 9)).toBe(0);
    const r = longRest(c, RULES, { place: 'standard' });
    if (!r.ok) throw new Error('no rest');
    expect(slotsAvailable(r.result.character, 9)).toBe(2);
  });

  it('Weapon Master (2014): four picked weapons count as trained in attack math', () => {
    const c = make('weapon-master-2014', { ability: ['str'], weapons: ['Longsword', 'Rapier', 'Whip', 'Longbow'] }, 4, 'wizard');
    const other = c.training.otherWeapons.toLowerCase();
    for (const w of ['longsword', 'rapier', 'whip', 'longbow']) expect(other).toContain(w);
    const without = make('alert', {}, 4, 'wizard');
    expect(without.training.otherWeapons.toLowerCase()).not.toContain('longsword');
  });


  it('Boon of Magic School Mastery: the picked school offers its two spells', () => {
    const c = make('boon-of-magic-school-mastery', { ability: ['int'], school: ['evocation'], 'school:evocation/level-1': ['magic-missile'], 'school:evocation/level-7': ['fireball'] }, 19, 'wizard');
    const from = 'Boon of Magic School Mastery: Evocation';
    expect(c.spells.filter((s) => s.from === from).map((s) => s.spellId).sort()).toEqual(['fireball', 'magic-missile']);
  });

  it('Playtest weapon feats: +1 to attack rolls with their weapons', () => {
    const c = make('spear-mastery-ua2014');
    expect((c.mods ?? []).find((m) => m.label === 'Spear Mastery (UA 2014)')).toMatchObject({ target: 'attack', value: 1, weapons: ['Spear'] });
  });

  it('Strike of the Giants: the picked strike rolls its dice, with the save DC', () => {
    const c = make('strike-of-the-giants', { strike: ['frost'] }, 8);
    const f = c.features.find((x) => x.name === 'Strike of the Giants: Frost Strike')!;
    expect(featButtons(c, f)).toEqual([{ kind: 'roll', dice: '1d6', label: 'strike' }]);
    // 8 + PB 3 + the better of STR (15 → +2) and CON (14 + 1 = 15 → +2).
    expect(featLines(c, f)).toEqual([{ key: 'dc', params: { dc: 13 } }]);
  });
});
