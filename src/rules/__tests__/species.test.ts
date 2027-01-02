import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import type { ChoiceDef, FeatureDef, OptionDef, SpeciesDef } from '../../content/types';
import { spellSaveDC } from '../abilities';
import { applyBuild, buildLibrary, newBuild, resolve, type Build } from '../builder';
import { castWays } from '../casting';
import { featureEffect, startEffect } from '../effects';
import { featureSaveDc } from '../featureDc';
import { newCharacter } from '../factory';
import { gorgingFeatureProblem } from '../gorging';
import { carryingCapacity } from '../inventory';
import { savingThrow, skillCheck } from '../proficiency';
import {
  canRelentlessEndurance,
  powerfulBuild,
  revelationEffect,
  speciesAnnounces,
  speciesDice,
  speciesForms,
  speciesHitDie,
  speciesKin,
  speciesNotes,
  applyRelentlessEndurance,
} from '../species';
import type { Character, Feature } from '../types';
import { longRest, otherSpeeds, spendHitDie, takeDamage } from '../vitals';
import { buildRuleSet } from '../modules';

const DEFAULT_RULES = buildRuleSet();

const lib = buildLibrary(BUILT_IN_PACKS);
const base = { str: 14, dex: 14, con: 14, int: 10, wis: 12, cha: 10 };

function make(speciesId: string, level: number, choices: Record<string, string[]> = {}, classId = 'fighter'): Character {
  const sp = lib.species[speciesId];
  const b: Build = { ...newBuild(), base, speciesId, size: sp.sizes[sp.sizes.length - 1], backgroundId: 'sage', bgBonus: { int: 2, con: 1 }, classes: [{ classId, level }], choices };
  return applyBuild(newCharacter({ name: 'Test' }), b, lib);
}
const trait = (c: Character, name: string): Feature => c.features.find((f) => f.origin === 'species' && f.name === name)!;
const on = (c: Character, name: string) => startEffect(c, featureEffect(c, trait(c, name))!);

// ---- The audit: every trait of every species, lineage and option, at levels 1, 3, 5 and 10 ----

/** Every option choice of a species with its build key, and the option picks it needs above it. */
interface OptionChoice {
  key: string;
  def: ChoiceDef;
  above: Record<string, string>;
}
function optionChoices(sp: SpeciesDef): OptionChoice[] {
  const out: OptionChoice[] = [];
  const walk = (key: string, def: ChoiceDef, above: Record<string, string>) => {
    if (def.kind !== 'option') return;
    out.push({ key, def, above });
    for (const o of def.options ?? []) {
      const here = { ...above, [key]: o.id };
      for (const cc of o.choices ?? []) walk(`${key}:${o.id}/${cc.id}`, cc, here);
      for (const f of o.features ?? []) for (const cc of f.choices ?? []) walk(`${key}:${o.id}/${f.id}/${cc.id}`, cc, here);
    }
  };
  for (const f of sp.features) for (const c of f.choices ?? []) walk(`sp/${f.id}/${c.id}`, c, {});
  return out;
}

/** Build choices: the overrides, the first option everywhere else, Wisdom for spell abilities. */
function picks(sp: SpeciesDef, over: Record<string, string>): Record<string, string[]> {
  const all = optionChoices(sp);
  const out: Record<string, string[]> = {};
  for (const oc of all) {
    const reachable = Object.entries(oc.above).every(([k, v]) => (out[k]?.[0] ?? over[k]) === v);
    if (!reachable) continue;
    out[oc.key] = [over[oc.key] ?? (oc.def.id === 'spell-ability' ? 'wis' : oc.def.options![0].id)];
  }
  return out;
}

/** Trait definitions by the name the sheet shows (options are "Owner: Option"). */
function defs(sp: SpeciesDef): Map<string, FeatureDef | OptionDef> {
  const m = new Map<string, FeatureDef | OptionDef>();
  const visitF = (f: FeatureDef) => {
    m.set(f.name, f);
    (f.choices ?? []).forEach((c) => visitC(c, f.name));
  };
  const visitC = (c: ChoiceDef, owner: string) =>
    (c.options ?? []).forEach((o) => {
      m.set(`${owner}: ${o.name}`, o);
      (o.choices ?? []).forEach((cc) => visitC(cc, `${owner}: ${o.name}`));
      (o.features ?? []).forEach(visitF);
    });
  sp.features.forEach(visitF);
  return m;
}

/** Picks that only choose a printing, a story or an ability (the picked traits do the work). */
const BUILDER_ONLY = /^(?:Rules Version|Clan|Philosophy): /;
const NOTHING = /Story only\.|^No (?:further traits|Darkvision)|only trait was|^Use (?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) for/;

function textOnly(c: Character, sp: SpeciesDef): string[] {
  const info = defs(sp);
  const bad: string[] = [];
  for (const f of c.features) {
    if (f.origin !== 'species') continue;
    const d = info.get(f.name);
    if (BUILDER_ONLY.test(f.name) || NOTHING.test(d?.text ?? '')) continue;
    const header = !!d && 'features' in d && !!(d.features?.length || d.choices?.length);
    const real =
      header ||
      !!f.uses ||
      !!f.cost ||
      !!f.roll ||
      !!(d?.grants && Object.keys(d.grants).length) ||
      !!d?.choices?.length ||
      !!featureEffect(c, f) ||
      !!featureSaveDc(c, f) ||
      (c.mods ?? []).some((m) => m.label === f.name) ||
      c.spells.some((s) => s.from === f.name) ||
      speciesNotes(c, f).length > 0 ||
      speciesAnnounces(f) ||
      speciesDice(c, f).length > 0 ||
      speciesForms(c, f).length > 0 ||
      gorgingFeatureProblem({ ...c, effects: [] }, f) !== undefined;
    if (!real) bad.push(`${sp.id}: ${f.name}`);
  }
  return bad;
}

describe('Audit: no species trait stays text only', () => {
  for (const sp of Object.values(lib.species)) {
    it(sp.id, () => {
      const variants: Record<string, string>[] = [{}];
      for (const oc of optionChoices(sp)) if (oc.def.id !== 'spell-ability') for (const o of oc.def.options ?? []) variants.push({ ...oc.above, [oc.key]: o.id });
      const bad = new Set<string>();
      for (const v of variants) for (const level of [1, 3, 5, 10]) textOnly(make(sp.id, level, picks(sp, v)), sp).forEach((x) => bad.add(x));
      expect([...bad]).toEqual([]);
    });
  }
});

// ---- Rules checks ----

describe('innate spells', () => {
  it('Elf lineage spells unlock at 3 and 5, free once per Long Rest, can use slots, with the picked ability', () => {
    const choose = (lvl: number) => make('elf', lvl, { 'sp/elven-lineage/lineage': ['drow'], 'sp/elven-lineage/spell-ability': ['cha'] }, 'wizard');
    expect(choose(1).spells.some((s) => s.spellId === 'faerie-fire')).toBe(false);
    const c = choose(5);
    const fire = c.spells.find((s) => s.spellId === 'faerie-fire')!;
    const dark = c.spells.find((s) => s.spellId === 'darkness')!;
    expect(fire && dark).toBeTruthy();
    expect(fire.notes).toMatch(/^Casts with CHA\./);
    const ways = castWays(c, fire);
    expect(ways.some((w) => w.kind === 'free')).toBe(true);
    expect(ways.some((w) => w.kind === 'slot')).toBe(true);
  });

  it("Tiefling's Thaumaturgy uses the ability picked for Fiendish Legacy", () => {
    const c = make('tiefling', 1, { 'sp/fiendish-legacy/legacy': ['infernal'], 'sp/fiendish-legacy/spell-ability': ['int'] });
    expect(c.spells.find((s) => s.spellId === 'thaumaturgy')?.notes).toMatch(/^Casts with INT\./);
  });

  it('Forest Gnome: Speak with Animals free a Proficiency Bonus number of times', () => {
    const c = make('gnome', 5, { 'sp/gnomish-lineage/lineage': ['forest'], 'sp/gnomish-lineage/spell-ability': ['int'] });
    const s = c.spells.find((x) => x.spellId === 'speak-with-animals')!;
    expect(s.cast).toMatchObject({ mode: 'free', free: { max: 3 }, slots: true });
  });
});

describe('PHB traits', () => {
  it('Breath Weapon: PB uses, damage by level, DC 8 + CON + PB', () => {
    const at = (lvl: number) => trait(make('dragonborn', lvl, { 'sp/draconic-ancestry/dragon': ['red'] }), 'Breath Weapon');
    expect(at(1).roll?.dice).toBe('1d10');
    expect(at(5).roll?.dice).toBe('2d10');
    expect(at(11).roll?.dice).toBe('3d10');
    expect(at(17).roll?.dice).toBe('4d10');
    expect(at(5).uses?.max).toBe(3);
    const c = make('dragonborn', 5, { 'sp/draconic-ancestry/dragon': ['red'] });
    expect(featureSaveDc(c, trait(c, 'Breath Weapon'))?.dc).toBe(8 + 3 + 2);
    expect(speciesNotes(c, trait(c, 'Damage Resistance'))[0]).toEqual({ key: 'resistanceFrom', params: { types: 'fire' } });
    const flying = on(c, 'Draconic Flight');
    expect(otherSpeeds(flying).find((s) => s.kind === 'fly')?.feet).toBe(30);
  });

  it('Dwarf: Toughness HP, Stonecunning Tremorsense switch, poison save Advantage', () => {
    const c = make('dwarf', 5);
    const human = make('human', 5);
    expect(c.hp.max - human.hp.max).toBe(5);
    expect(featureEffect(c, trait(c, 'Stonecunning'))?.notes).toContain('tremorsense60');
    expect(savingThrow(c, 'con').reminders?.length ?? 0).toBeGreaterThan(0);
  });

  it("Elf: Trance note, Fey Ancestry Advantage against Charmed", () => {
    const c = make('elf', 1, { 'sp/elven-lineage/lineage': ['high-elf'], 'sp/elven-lineage/spell-ability': ['int'] });
    expect(speciesNotes(c, trait(c, 'Trance'))).toEqual([{ key: 'trance', params: { hours: 4 } }]);
    expect((c.mods ?? []).some((m) => m.label === 'Fey Ancestry' && m.vs === 'charmed')).toBe(true);
  });

  it('Goliath: Large Form switch and Powerful Build carrying capacity', () => {
    const c = make('goliath', 5, { 'sp/giant-ancestry/giant': ['stone'] });
    expect(powerfulBuild(c)).toBe(true);
    expect(carryingCapacity(c)).toBe(c.abilities.str * 15 * 2);
    const big = on(c, 'Large Form');
    expect(big.effects?.[0].size).toBe('Large');
    expect(big.effects?.[0].mods?.some((m) => m.target === 'speed' && m.value === 10)).toBe(true);
    expect(carryingCapacity(big)).toBe(c.abilities.str * 15 * 4);
  });

  it('Halfling Luck rerolls 1s on D20 Tests', () => {
    const c = make('halfling', 1);
    expect(skillCheck(c, 'stealth').rerollOnes).toBe(true);
    expect(savingThrow(c, 'wis').rerollOnes).toBe(true);
  });

  it('Human Resourceful: Heroic Inspiration after a Long Rest', () => {
    const c = { ...make('human', 1), heroicInspiration: false };
    const r = longRest(c, DEFAULT_RULES, { place: 'standard' });
    expect(r.ok && r.result.character.heroicInspiration).toBe(true);
  });

  it('Orc: Adrenaline Rush gives PB Temporary HP with PB uses; Relentless Endurance at 0 HP once', () => {
    const c = make('orc', 5);
    const rush = trait(c, 'Adrenaline Rush');
    expect(rush.roll).toMatchObject({ kind: 'temp', dice: '{pb}' });
    expect(rush.uses?.max).toBe(3);
    expect(canRelentlessEndurance(c)).toBe(false);
    const down = takeDamage(c, c.hp.current).character;
    expect(canRelentlessEndurance(down)).toBe(true);
    const up = applyRelentlessEndurance(down)!;
    expect(up.hp.current).toBe(1);
    expect(up.conditions).not.toContain('unconscious');
    expect(canRelentlessEndurance(takeDamage(up, 1).character)).toBe(false);
  });

  it('Aasimar: three Celestial Revelation forms, the wings fly', () => {
    const c = make('aasimar', 3);
    const f = trait(c, 'Celestial Revelation');
    expect(speciesForms(c, f)).toEqual(['wings', 'radiance', 'shroud']);
    const lit = startEffect(c, revelationEffect(f, 'wings'));
    expect(otherSpeeds(lit).some((s) => s.kind === 'fly')).toBe(true);
    expect(speciesDice(c, f)[0].dice).toBe('2');
  });
});

describe('other sources', () => {
  it('Kin traits count for feat prerequisites: an Eladrin can take Elven Accuracy', () => {
    expect(speciesKin(lib.species.eladrin.features)).toContain('elf');
    const b: Build = { ...newBuild(), base, speciesId: 'eladrin', size: 'medium', backgroundId: 'sage', bgBonus: { int: 2, con: 1 }, classes: [{ classId: 'fighter', level: 4 }], bonusFeats: ['elven-accuracy'] };
    expect(resolve(b, lib).problems.some((p) => p.kind === 'featPrerequisite')).toBe(false);
  });

  it('2014 intuitions add a d4, Dual Mind gives save Advantage, Hare-Trigger adds PB to Initiative', () => {
    const k = make('kalashtar', 1);
    expect(savingThrow(k, 'wis').mode).toBe('advantage');
    const rabbit = make('rabbitfolk-ua2014', 5);
    expect((rabbit.mods ?? []).some((m) => m.target === 'initiative' && m.value === 'pb')).toBe(true);
  });

  it('Troll Healing maxes Hit Point Dice; Inner Peace adds 1', () => {
    const troll = make('troll', 5);
    expect(speciesHitDie(troll, 2, 10).roll).toBe(10);
    const panda = make('pandaren', 5);
    expect(speciesHitDie(panda, 4, 10)).toEqual({ roll: 4, plus: 1 });
    const hurt = { ...panda, hp: { ...panda.hp, current: 1 } };
    expect(spendHitDie(hurt, 4, DEFAULT_RULES)!.character.hp.current).toBe(1 + Math.max(1, 4 + 2) + 1);
  });

  it('Tortle Shell Defense: +4 AC switch', () => {
    const c = make('tortle', 1);
    expect(featureEffect(c, trait(c, 'Shell Defense'))?.mods?.some((m) => m.target === 'ac' && m.value === 4)).toBe(true);
  });

  it('the spell save DC is untouched by species', () => {
    const c = make('elf', 5, { 'sp/elven-lineage/lineage': ['drow'], 'sp/elven-lineage/spell-ability': ['cha'] }, 'wizard');
    expect(spellSaveDC(c)).toBeGreaterThan(0);
  });
});

describe('speciesTextMods', () => {
  it('reads the phrasings textMods does not', async () => {
    const { speciesTextMods } = await import('../species');
    expect(speciesTextMods('Advantage on saving throws against being Charmed, and magic can’t put you to sleep.')).toEqual([{ target: 'save', value: 0, advantage: true, vs: 'charmed' }]);
    expect(speciesTextMods('You have Advantage on Intelligence, Wisdom and Charisma saving throws against magic.')).toEqual([{ target: 'save', value: 0, advantage: true, ability: ['int', 'wis', 'cha'], vs: 'magic' }]);
    expect(speciesTextMods('You have Advantage on Investigation and Insight checks.').map((m) => m.skill)).toEqual(['insight', 'investigation']);
    expect(speciesTextMods('Advantage on Stealth checks to hide in rocky terrain.')).toEqual([]);
    expect(speciesTextMods('When you make a Perception or Survival check, roll a d4 and add it to the total.').map((m) => [m.skill, m.value])).toEqual([['perception', '1d4'], ['survival', '1d4']]);
    expect(speciesTextMods('Advantage on STR checks and STR saving throws, and you count as one size larger.')).toHaveLength(2);
  });
});
