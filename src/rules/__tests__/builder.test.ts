import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS } from '../../content';
import {
  addClass,
  baseClassId,
  subclassesOf,
  applyBuild,
  applyStartingEquipment,
  backgroundBonusComplete,
  backgroundBonusProblem,
  buildLibrary,
  canRaisePointBuy,
  maxSpellLevelFor,
  newBuild,
  pointBuySpent,
  resolve,
  dropGrantedPicks,
  setBackgroundBonus,
  setChoice,
  setClassLevel,
  setStartingClass,
  setSubclass,
  validPointBuy,
  validStandardArray,
  assignStandardArray,
  groupChoices,
  grantsAtLevel,
  isTopFeature,
  togglePick,
  pendingByStep,
  setAbilityMethod,
  setOptionalEnabled,
  setOptionalTaken,
  setSourceEnabled,
  stepOfChoice,
  type BackgroundBonus,
  type Build,
} from '../builder';
import { canSkipConcentration, castSpell, castWays } from '../casting';
import { newCharacter } from '../factory';
import { multiclassCasterLevel, pactSlots, spellSlots } from '../spellcasting';
import { changeExhaustion } from '../vitals';
import type { Ability } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const choice = (res: ReturnType<typeof resolve>, key: string) => res.choices.find((c) => c.key === key);

/** A level 1 human fighter, soldier, standard array: every choice made. */
function fighterBuild(): Build {
  let b: Build = {
    ...newBuild(),
    speciesId: 'human',
    size: 'medium',
    backgroundId: 'soldier',
    bgBonus: { str: 2, con: 1 },
    base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
    classes: [{ classId: 'fighter', level: 1 }],
  };
  b = setChoice(b, 'sp/skillful/skill', ['perception']);
  b = setChoice(b, 'sp/versatile/feat', ['alert']);
  b = setChoice(b, 'bg/tool', ['Dice Set']);
  b = setChoice(b, 'origin/languages', ['Dwarvish', 'Elvish']);
  b = setChoice(b, 'c:fighter/skills', ['acrobatics', 'insight']);
  b = setChoice(b, 'c:fighter/fighting-style/style', ['defense']);
  b = setChoice(b, 'c:fighter/weapon-mastery/mastery', ['Longsword', 'Greatsword', 'Longbow']);
  return b;
}

describe('ability scores', () => {
  it('prices Point Buy by the 2024 table', () => {
    expect(pointBuySpent({ str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 })).toBe(27);
    expect(validPointBuy({ str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 })).toBe(true);
    expect(validPointBuy({ str: 15, dex: 15, con: 15, int: 9, wis: 8, cha: 8 })).toBe(false);
    expect(canRaisePointBuy({ str: 15, dex: 8, con: 8, int: 8, wis: 8, cha: 8 }, 'str')).toBe(false);
    expect(canRaisePointBuy({ str: 14, dex: 14, con: 14, int: 8, wis: 8, cha: 8 }, 'str')).toBe(true);
  });

  it('accepts the Standard Array only once each', () => {
    expect(validStandardArray({ str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 })).toBe(true);
    expect(validStandardArray({ str: 15, dex: 15, con: 13, int: 12, wis: 10, cha: 8 })).toBe(false);
  });
});

describe('background ability increase', () => {
  const allowed: Ability[] = ['str', 'dex', 'con'];

  it('allows only +2/+1 or +1/+1/+1 among the background abilities', () => {
    expect(backgroundBonusComplete({ str: 2, dex: 1 }, allowed)).toBe(true);
    expect(backgroundBonusComplete({ str: 1, dex: 1, con: 1 }, allowed)).toBe(true);
    expect(backgroundBonusProblem({ str: 3 }, allowed)).toBe('badSplit');
    expect(backgroundBonusProblem({ str: 2, dex: 2 }, allowed)).toBe('badSplit');
    expect(backgroundBonusProblem({ str: 2, dex: 1, con: 1 }, allowed)).toBe('badSplit');
    expect(backgroundBonusProblem({ wis: 2, str: 1 }, allowed)).toBe('notInBackground');
  });

  it('never lets one ability get more than +2, whatever is clicked', () => {
    // Click every button in every order: the result is always legal.
    const values = [0, 1, 2] as const;
    let states: BackgroundBonus[] = [{}];
    for (let step = 0; step < 4; step++) {
      const next: BackgroundBonus[] = [];
      for (const s of states) for (const a of allowed) for (const v of values) next.push(setBackgroundBonus(s, allowed, a, v));
      states = next;
      for (const s of states) {
        expect(backgroundBonusProblem(s, allowed)).toBeUndefined();
        expect(Math.max(0, ...Object.values(s).map((x) => x ?? 0))).toBeLessThanOrEqual(2);
      }
    }
  });

  it('moves the +1 when +2 is put on the same ability', () => {
    expect(setBackgroundBonus({ str: 2, dex: 1 }, allowed, 'dex', 2)).toEqual({ dex: 2, str: 1 });
    expect(setBackgroundBonus({ str: 1, dex: 1, con: 1 }, allowed, 'str', 2)).toEqual({ str: 2, dex: 1 });
    expect(setBackgroundBonus({ str: 2, dex: 1 }, allowed, 'con', 1)).toEqual({ str: 2, con: 1 });
    expect(setBackgroundBonus({}, allowed, 'wis' as Ability, 2)).toEqual({});
  });

  it('ignores an illegal stored bonus instead of applying it', () => {
    const b = { ...fighterBuild(), bgBonus: { str: 3 } };
    const res = resolve(b, lib);
    expect(res.abilities.str).toBe(15);
    expect(res.problems.some((p) => p.kind === 'bgBonus')).toBe(true);
  });
});

describe('resolve', () => {
  it('builds a complete level 1 fighter with nothing pending', () => {
    const res = resolve(fighterBuild(), lib);
    expect(res.pending).toBe(0);
    expect(res.problems).toEqual([]);
    expect(res.abilities).toMatchObject({ str: 17, con: 15 });
    expect(res.maxHp).toBe(10 + 2);
    expect([...res.grants.skills].sort()).toEqual(['acrobatics', 'athletics', 'insight', 'intimidation', 'perception']);
    expect([...res.grants.saves]).toEqual(['str', 'con']);
    expect(res.feats.map((f) => f.feat.id).sort()).toEqual(['alert', 'defense', 'savage-attacker']);
    expect(res.grants.languages).toEqual(new Set(['Common', 'Dwarvish', 'Elvish']));
  });

  it('does not offer skills the character already has', () => {
    const res = resolve(fighterBuild(), lib);
    const skills = choice(res, 'c:fighter/skills')!;
    expect(skills.available).not.toContain('athletics'); // from Soldier
    expect(skills.available).not.toContain('perception'); // from Human Skillful
    expect(choice(res, 'sp/versatile/feat')!.available).not.toContain('savage-attacker'); // background's feat
  });

  it('takes back a pick when a background chosen later gives it anyway', () => {
    let b: Build = { ...newBuild(), speciesId: 'elf', size: 'medium', classes: [{ classId: 'ranger', level: 1 }] };
    b = setChoice(b, 'sp/keen-senses/skill', ['survival']);
    b = setChoice(b, 'c:ranger/skills', ['athletics', 'stealth', 'nature']);
    b = { ...b, backgroundId: 'guide' };
    const flagged = resolve(b, lib).problems.filter((p) => p.kind === 'duplicate');
    expect(flagged).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: 'sp/keen-senses/skill', value: 'survival', grantedBy: 'Guide' }),
      expect.objectContaining({ key: 'c:ranger/skills', value: 'stealth', grantedBy: 'Guide' }),
    ]));
    const out = dropGrantedPicks(b, lib);
    expect(out.dropped.map((d) => d.value).sort()).toEqual(['stealth', 'survival']);
    expect(out.build.choices['sp/keen-senses/skill'] ?? []).toEqual([]);
    expect(out.build.choices['c:ranger/skills']).toEqual(['athletics', 'nature']);
    const after = resolve(out.build, lib);
    expect(after.problems.filter((p) => p.kind === 'duplicate')).toEqual([]);
    expect(choice(after, 'sp/keen-senses/skill')!.available).not.toContain('survival');
    // Nothing to take back leaves the build as it was.
    expect(dropGrantedPicks(out.build, lib).build).toBe(out.build);
  });

  it('counts pending picks', () => {
    const b = setChoice(fighterBuild(), 'c:fighter/skills', ['acrobatics']);
    expect(resolve(b, lib).pending).toBe(1);
  });

  it('opens a subclass slot at level 3 and adds its features', () => {
    let b = setClassLevel(fighterBuild(), 'fighter', 3);
    let res = resolve(b, lib);
    expect(res.problems).toContainEqual({ kind: 'missing', what: 'subclass', classId: 'fighter' });
    b = setSubclass(b, 'fighter', 'champion');
    res = resolve(b, lib);
    expect(res.features.some((f) => f.id === 'improved-critical')).toBe(true);
    expect(res.maxHp).toBe(12 + 2 * (6 + 2));
  });

  it('gives an ASI feat at 4 that raises scores up to 20', () => {
    let b = setClassLevel(fighterBuild(), 'fighter', 4);
    b = setSubclass(b, 'fighter', 'champion');
    b = setChoice(b, 'c:fighter/asi-4/feat', ['ability-score-improvement']);
    b = setChoice(b, 'c:fighter/asi-4/feat=ability-score-improvement/ability', ['str', 'str']);
    const res = resolve(b, lib);
    expect(res.abilities.str).toBe(19);
    const b2 = setChoice({ ...b, base: { ...b.base, str: 16 } }, 'c:fighter/asi-4/feat=ability-score-improvement/ability', ['str', 'str']);
    expect(resolve(b2, lib).abilities.str).toBe(20);
  });

  it('drops nested picks when the parent pick changes', () => {
    let b = setChoice(fighterBuild(), 'c:fighter/asi-4/feat', ['ability-score-improvement']);
    b = setChoice(b, 'c:fighter/asi-4/feat=ability-score-improvement/ability', ['str', 'str']);
    b = setChoice(b, 'c:fighter/asi-4/feat', ['grappler']);
    expect(b.choices['c:fighter/asi-4/feat=ability-score-improvement/ability']).toBeUndefined();
  });

  it('scales weapon mastery and resource columns with level', () => {
    const b = setSubclass(setClassLevel(fighterBuild(), 'fighter', 10), 'fighter', 'champion');
    const res = resolve(b, lib);
    expect(choice(res, 'c:fighter/weapon-mastery/mastery')!.def.count).toBe(5);
    expect(res.features.find((f) => f.id === 'second-wind')!.uses).toEqual({ max: 4, recharge: 'long', shortRest: 1 });
  });

  it('gives a wizard cantrips, a spellbook and prepared spells from it', () => {
    let b: Build = { ...fighterBuild(), classes: [{ classId: 'wizard', level: 1 }], choices: {} };
    const res0 = resolve(b, lib);
    expect(choice(res0, 'c:wizard/cantrips')!.def.count).toBe(3);
    expect(choice(res0, 'c:wizard/spellbook')!.def.count).toBe(6);
    expect(choice(res0, 'c:wizard/spellbook')!.available.every((id) => lib.spells[id].level === 1)).toBe(true);
    b = setChoice(b, 'c:wizard/spellbook', ['magic-missile', 'shield', 'sleep']);
    const prepared = choice(resolve(b, lib), 'c:wizard/prepared')!;
    expect(prepared.available.sort()).toEqual(['magic-missile', 'shield', 'sleep']);
  });

  it('knows the highest spell level for each caster type', () => {
    expect(maxSpellLevelFor('full', 1)).toBe(1);
    expect(maxSpellLevelFor('full', 17)).toBe(9);
    expect(maxSpellLevelFor('half', 1)).toBe(1);
    expect(maxSpellLevelFor('half', 5)).toBe(2);
    expect(maxSpellLevelFor('half', 17)).toBe(5);
    expect(maxSpellLevelFor('pact', 9)).toBe(5);
    expect(maxSpellLevelFor('third', 2, 3)).toBe(0);
  });

  it('applies a lineage spell with the chosen spellcasting ability', () => {
    let b: Build = { ...fighterBuild(), speciesId: 'elf' };
    b = setChoice(b, 'sp/elven-lineage/lineage', ['high-elf']);
    b = setChoice(b, 'sp/elven-lineage/spell-ability', ['int']);
    b = setClassLevel(b, 'fighter', 5);
    const res = resolve(b, lib);
    const ids = res.spells.map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(['prestidigitation', 'detect-magic', 'misty-step']));
    expect(res.spells.find((s) => s.id === 'misty-step')!.ability).toBe('int');
  });

  it('checks multiclass prerequisites', () => {
    let b = addClass(fighterBuild(), 'wizard');
    expect(resolve(b, lib).problems).toContainEqual({ kind: 'multiclass', classId: 'wizard', requires: ['int'] });
    b = { ...b, base: { ...b.base, int: 13 } };
    expect(resolve(b, lib).problems.filter((p) => p.kind === 'multiclass')).toEqual([]);
  });

  it('gives a second class only its multiclass proficiencies', () => {
    const b = addClass({ ...fighterBuild(), base: { ...fighterBuild().base, int: 13 } }, 'wizard');
    const res = resolve(b, lib);
    expect([...res.grants.saves]).toEqual(['str', 'con']);
    expect(res.level).toBe(2);
    expect(res.maxHp).toBe(12 + (4 + 2));
  });

  it('removes a class and its picks when the starting class changes', () => {
    const b = setStartingClass(fighterBuild(), 'barbarian');
    expect(b.classes).toEqual([{ classId: 'barbarian', level: 1 }]);
    expect(Object.keys(b.choices).some((k) => k.startsWith('c:fighter/'))).toBe(false);
  });
});

describe('applyBuild', () => {
  it('writes the build onto the sheet and keeps hand-made entries', () => {
    const ch = newCharacter({ name: 'Ada' });
    ch.features = [{ id: 'mine', name: 'Lucky charm', source: 'Me', description: '' }];
    const out = applyStartingEquipment(ch, { ...fighterBuild(), equipment: { classPick: 'items', backgroundPick: 'items' } }, lib);
    expect(out.className).toBe('Fighter');
    expect(out.species).toBe('Human');
    expect(out.background).toBe('Soldier');
    expect(out.hp.max).toBe(12);
    expect(out.skills.perception).toBe(1);
    expect(out.features.find((f) => f.id === 'mine')).toBeDefined();
    expect(out.features.find((f) => f.name === 'Second Wind')!.uses).toEqual({ max: 2, used: 0, recharge: 'long', shortRest: 1 });
    // Chain Mail 16 + Defense fighting style 1.
    expect(out.armorClass).toBe(17);
    // The breakdown names each part and adds up to the AC.
    const parts = out.itemEffects?.acParts ?? [];
    expect(parts.map((p) => p.kind)).toEqual(['armor', 'defense']);
    expect(parts[0].name).toBe('Chain Mail');
    expect(parts.reduce((n, p) => n + p.value, 0)).toBe(17);
    expect(out.attacks.some((a) => a.name === 'Greatsword')).toBe(true);
    expect(out.build?.equipment.applied).toBe(true);
    expect(out.inventory.some((i) => i.name === 'Dice Set')).toBe(true);
    expect(out.inventory.some((i) => /same as above/i.test(i.name))).toBe(false);
    // Applying again doesn't add the items twice.
    const again = applyStartingEquipment(out, out.build!, lib);
    expect(again.inventory.length).toBe(out.inventory.length);
  });

  it("puts a Ranger's starting Arrows in the Quiver", () => {
    const out = applyStartingEquipment(newCharacter({ name: 'R' }), { ...fighterBuild(), classes: [{ classId: 'ranger', level: 1 }], equipment: { classPick: 'items', backgroundPick: 'items' } }, lib);
    const quiver = out.inventory.find((i) => i.name === 'Quiver')!;
    expect(out.inventory.find((i) => i.name === 'Arrows')?.containerId).toBe(quiver.id);
  });

  it('keeps spent uses and damage across re-applies', () => {
    const b = fighterBuild();
    let ch = applyBuild(newCharacter({ name: 'Ada' }), b, lib);
    const sw = ch.features.find((f) => f.name === 'Second Wind')!;
    ch = { ...ch, features: ch.features.map((f) => (f.id === sw.id ? { ...f, uses: { ...f.uses!, used: 1 } } : f)), hp: { ...ch.hp, current: 5 } };
    const up = applyBuild(ch, setClassLevel(b, 'fighter', 2), lib);
    expect(up.features.find((f) => f.id === sw.id)!.uses!.used).toBe(1);
    expect(up.hp.max - up.hp.current).toBe(7);
  });

  it('uses Unarmored Defense for a barbarian without armor', () => {
    const b: Build = { ...fighterBuild(), classes: [{ classId: 'barbarian', level: 1 }], choices: {}, base: { str: 15, dex: 14, con: 14, int: 8, wis: 10, cha: 8 }, bgBonus: { str: 2, con: 1 } };
    const grog = applyBuild(newCharacter({ name: 'Grog' }), b, lib);
    expect(grog.armorClass).toBe(10 + 2 + 2);
    const parts = grog.itemEffects?.acParts ?? [];
    expect(parts.map((p) => p.kind)).toEqual(['unarmored', 'dex', 'ability']);
    expect(parts.reduce((n, p) => n + p.value, 0)).toBe(14);
  });
});

describe('multiclass spell slots', () => {
  it('adds full, half (round up) and third (round down) levels', () => {
    expect(multiclassCasterLevel([{ level: 3, caster: 'full' }, { level: 3, caster: 'half' }])).toBe(5);
    expect(multiclassCasterLevel([{ level: 5, caster: 'third' }, { level: 2, caster: 'full' }])).toBe(3);
  });

  it('keeps Pact Magic separate', () => {
    const c = {
      className: 'Wizard',
      level: 5,
      classes: [
        { classId: 'wizard', name: 'Wizard', level: 3, hitDie: 6 as const, caster: 'full' as const },
        { classId: 'warlock', name: 'Warlock', level: 2, hitDie: 8 as const, caster: 'pact' as const },
      ],
    };
    expect(spellSlots(c)).toEqual([4, 2]);
    expect(pactSlots(c)).toEqual({ count: 2, level: 1 });
  });
});

describe('builder steps', () => {
  it('sorts choices into steps', () => {
    expect(stepOfChoice('c:fighter/skills')).toBe('class');
    expect(stepOfChoice('sp/versatile/feat=skilled/skills')).toBe('species');
    expect(stepOfChoice('bg/feat=magic-initiate-cleric/cantrips')).toBe('background');
    expect(stepOfChoice('origin/languages')).toBe('background');
  });

  it('swaps Standard Array values so each is used once', () => {
    const base = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
    expect(assignStandardArray(base, 'cha', 15)).toEqual({ str: 8, dex: 14, con: 13, int: 12, wis: 10, cha: 15 });
  });

  it('resets scores when the method changes', () => {
    const b = setAbilityMethod(newBuild(), 'pointBuy');
    expect(b.base.str).toBe(8);
    expect(setAbilityMethod(b, 'manual').base.str).toBe(8);
  });

  it('counts what is left on each step', () => {
    const done = fighterBuild();
    expect(pendingByStep(done, resolve(done, lib))).toEqual({ class: 0, background: 0, species: 0, abilities: 0, equipment: 2, finish: 0 });
    const fresh = newBuild();
    const p = pendingByStep(fresh, resolve(fresh, lib));
    expect(p.class).toBe(1);
    expect(p.species).toBe(1);
    expect(p.background).toBeGreaterThanOrEqual(2); // background + languages
  });
});

describe('builder choice helpers', () => {
  it('toggles picks and replaces a single pick', () => {
    const def = { id: 'x', kind: 'skill' as const, count: 2 };
    expect(togglePick({ def, picks: ['a'] }, 'b')).toEqual(['a', 'b']);
    expect(togglePick({ def, picks: ['a', 'b'] }, 'c')).toEqual(['a', 'b']);
    expect(togglePick({ def, picks: ['a', 'b'] }, 'a')).toEqual(['b']);
    expect(togglePick({ def: { ...def, count: 1 }, picks: ['a'] }, 'c')).toEqual(['c']);
    const asi = { id: 'ability', kind: 'ability' as const, count: 2, allowRepeat: true };
    expect(togglePick({ def: asi, picks: ['str'] }, 'str')).toEqual(['str', 'str']);
  });

  it('lists only top features and groups nested choices under them', () => {
    expect(isTopFeature('c:fighter/fighting-style')).toBe(true);
    expect(isTopFeature('c:fighter/sub:champion/improved-critical')).toBe(true);
    expect(isTopFeature('c:fighter/fighting-style/style=defense')).toBe(false);
    expect(isTopFeature('sp/versatile/feat=alert')).toBe(false);
    expect(isTopFeature('bg/feat=alert')).toBe(true);
    let b = { ...fighterBuild(), classes: [{ classId: 'paladin', level: 2 }], choices: {} } as Build;
    b = setChoice(b, 'c:paladin/fighting-style/style', ['blessed-warrior']);
    const res = resolve(b, lib);
    const { byFeature } = groupChoices(res.features, res.choices);
    const keys = (byFeature.get('c:paladin/fighting-style') ?? []).map((c) => c.key);
    expect(keys[0]).toBe('c:paladin/fighting-style/style');
    expect(keys.length).toBeGreaterThan(1);
  });
});

describe('rules that used to be text only', () => {
  const caster = (classId: string, level: number, subclassId?: string): Build => ({
    ...fighterBuild(),
    classes: [{ classId, level, subclassId }],
    choices: {},
  });
  const spellIds = (res: ReturnType<typeof resolve>) => new Set(res.spells.map((s) => s.id));

  it('gives Circle of the Land its higher spells and Nature’s Ward resistance by druid level', () => {
    let b = setChoice(caster('druid', 5, 'land'), 'c:druid/sub:land/circle-spells/land', ['arid']);
    let ids = spellIds(resolve(b, lib));
    expect(ids.has('fire-bolt')).toBe(true);
    expect(ids.has('fireball')).toBe(true);
    expect(ids.has('blight')).toBe(false);
    b = setClassLevel(b, 'druid', 10);
    const res = resolve(b, lib);
    ids = spellIds(res);
    expect(['blight', 'wall-of-stone'].every((id) => ids.has(id))).toBe(true);
    expect(res.grants.resistances.has('fire')).toBe(true);
    // The level 5+ spells are not listed as separate features.
    expect(res.features.some((f) => f.id === 'arid-5')).toBe(false);
  });

  it('checks invocation level and pact prerequisites', () => {
    const lvl1 = resolve(caster('warlock', 1), lib);
    const first = choice(lvl1, 'c:warlock/eldritch-invocations/invocations')!;
    expect(first.available).toContain('armor-of-shadows');
    expect(first.available).not.toContain('devils-sight');
    expect(first.available).not.toContain('agonizing-blast'); // needs level 2 and a damaging cantrip

    let b = caster('warlock', 5);
    let res = resolve(b, lib);
    expect(choice(res, 'c:warlock/invocations-5/invocations')!.available).not.toContain('thirsting-blade');
    b = setChoice(b, 'c:warlock/eldritch-invocations/invocations', ['pact-of-the-blade']);
    res = resolve(b, lib);
    expect(choice(res, 'c:warlock/invocations-5/invocations')!.available).toContain('thirsting-blade');
    b = setChoice(b, 'c:warlock/invocations-5/invocations', ['thirsting-blade']);
    expect(resolve(b, lib).problems).toEqual(expect.not.arrayContaining([expect.objectContaining({ kind: 'optionPrerequisite' })]));
    // Dropping the pact leaves Thirsting Blade without its prerequisite.
    b = setChoice(b, 'c:warlock/eldritch-invocations/invocations', ['armor-of-shadows']);
    expect(resolve(b, lib).problems).toContainEqual(expect.objectContaining({ kind: 'optionPrerequisite', value: 'thirsting-blade' }));
  });

  it('lets repeatable invocations be taken again, each on a different cantrip', () => {
    let b = setChoice(caster('warlock', 2), 'c:warlock/cantrips', ['eldritch-blast', 'poison-spray']);
    let res = resolve(b, lib);
    expect(choice(res, 'c:warlock/eldritch-invocations/invocations')!.available).toContain('agonizing-blast');
    b = setChoice(b, 'c:warlock/eldritch-invocations/invocations', ['agonizing-blast']);
    b = setChoice(b, 'c:warlock/eldritch-invocations/invocations:agonizing-blast/cantrip', ['eldritch-blast']);
    res = resolve(b, lib);
    const second = choice(res, 'c:warlock/invocations-2/invocations')!;
    expect(second.available).toContain('agonizing-blast'); // repeatable
    b = setChoice(b, 'c:warlock/invocations-2/invocations', ['agonizing-blast', 'devils-sight']);
    res = resolve(b, lib);
    const which = choice(res, 'c:warlock/invocations-2/invocations:agonizing-blast/cantrip')!;
    expect(which.available).toEqual(['poison-spray']); // Eldritch Blast already has it; Prestidigitation deals no damage
    // Picking a known cantrip doesn't teach a new spell.
    expect(res.spells.filter((s) => s.id === 'eldritch-blast')).toHaveLength(1);
    // A non-repeatable invocation still can't be taken twice.
    b = setChoice(b, 'c:warlock/invocations-2/invocations', ['agonizing-blast']);
    b = setChoice(b, 'c:warlock/eldritch-invocations/invocations', ['devils-sight']);
    res = resolve(b, lib);
    expect(choice(res, 'c:warlock/invocations-2/invocations')!.available).not.toContain('devils-sight');
  });

  it('opens the Cleric, Druid and Wizard lists with Magical Secrets and Magical Discoveries', () => {
    const at9 = choice(resolve(caster('bard', 9), lib), 'c:bard/prepared')!;
    expect(at9.available).not.toContain('guiding-bolt');
    const at10 = choice(resolve(caster('bard', 10), lib), 'c:bard/prepared')!;
    expect(at10.available).toContain('guiding-bolt'); // Cleric
    expect(at10.available).toContain('fireball'); // Wizard
    const disc = choice(resolve(caster('bard', 6, 'lore'), lib), 'c:bard/sub:lore/magical-discoveries/spells')!;
    expect(disc.available).toContain('sacred-flame'); // a Cleric cantrip
    expect(disc.available).toContain('fireball'); // level 3: a bard 6 has level 3 slots
    expect(disc.available).not.toContain('ice-storm'); // level 4
    expect(disc.available).not.toContain('vicious-mockery'); // Bard only
  });
});

describe('ability score caps', () => {
  /** A level 8 cleric with WIS 17 from the start (15 + 2 from the background). */
  function luna(): Build {
    return {
      ...fighterBuild(),
      backgroundId: 'acolyte',
      bgBonus: { wis: 2, int: 1 },
      base: { str: 10, dex: 13, con: 14, int: 12, wis: 15, cha: 8 },
      classes: [{ classId: 'cleric', level: 8 }],
      choices: {},
    };
  }
  const asi4 = 'c:cleric/asi-4/feat';
  const asi8 = 'c:cleric/asi-8/feat';

  it('stops offering an ability once its increases would pass 20', () => {
    let b = setChoice(luna(), asi4, ['ability-score-improvement']);
    b = setChoice(b, `${asi4}=ability-score-improvement/ability`, ['wis', 'wis']); // 17 → 19
    b = setChoice(b, asi8, ['ability-score-improvement']);
    const res = resolve(b, lib);
    expect(res.abilities.wis).toBe(19);
    const second = choice(res, `${asi8}=ability-score-improvement/ability`)!;
    expect(second.available).toContain('wis'); // one more point fits
    b = setChoice(b, second.key, ['wis']);
    const after = choice(resolve(b, lib), second.key)!;
    expect(after.available).not.toContain('wis'); // 20 reached: no second +1
    expect(after.available).toContain('con');
  });

  it('flags a pick that would go past the cap and does not apply it', () => {
    let b = setChoice(luna(), asi4, ['ability-score-improvement']);
    b = setChoice(b, `${asi4}=ability-score-improvement/ability`, ['wis', 'wis']);
    b = setChoice(b, asi8, ['ability-score-improvement']);
    b = setChoice(b, `${asi8}=ability-score-improvement/ability`, ['wis', 'wis']); // 19 → 21?
    const res = resolve(b, lib);
    expect(res.abilities.wis).toBe(20);
    expect(res.problems).toContainEqual(expect.objectContaining({ kind: 'abilityCap', ability: 'wis', max: 20 }));
  });

  it('keeps manual scores between 3 and 18', () => {
    const b: Build = { ...luna(), method: 'manual', base: { str: 20, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } };
    expect(resolve(b, lib).problems).toContainEqual({ kind: 'scores' });
    expect(resolve({ ...b, base: { ...b.base, str: 18 } }, lib).problems).not.toContainEqual({ kind: 'scores' });
  });
});

describe('optional class features', () => {
  function ranger(level: number): Build {
    return { ...fighterBuild(), classes: [{ classId: 'ranger', level, subclassId: level >= 3 ? 'hunter' : undefined }], choices: {} };
  }
  const ids = (b: Build) => resolve(b, lib).features.map((f) => f.id);

  it('are off unless the character turns them on', () => {
    const b = ranger(10);
    expect(ids(b)).toContain('roving');
    expect(ids(b)).not.toContain('sax-keen-rover');
  });

  it('replace the official features they stand in for, at their level', () => {
    const on = setOptionalEnabled(ranger(10), true);
    const res = resolve(on, lib);
    const got = res.features.map((f) => f.id);
    expect(got).toEqual(expect.arrayContaining(['sax-keen-rover', 'sax-tireless', 'sax-reflexive-hunter', 'sax-natures-veil', 'sax-favored-enemy']));
    expect(got).not.toContain('roving');
    expect(got).not.toContain('tireless');
    expect(got).not.toContain('favored-enemy');
    expect(got).not.toContain('sax-resilient-hunter'); // level 13
    expect(res.features.find((f) => f.id === 'sax-keen-rover')).toMatchObject({ optional: true, key: 'c:ranger/opt:sax-keen-rover' });
    expect(res.spells.map((s) => s.id)).toEqual(expect.arrayContaining(['hunters-mark', 'pass-without-trace']));
    expect(res.mods).toEqual(expect.arrayContaining([expect.objectContaining({ target: 'initiative', advantage: true })]));
  });

  it("cast Hunter's Mark free with Favored Enemy uses, and the Remastered one may skip Concentration", () => {
    const official = applyBuild(newCharacter({ name: 'R' }), ranger(1), lib);
    const mark = official.spells.find((x) => x.spellId === 'hunters-mark')!;
    const fe = official.features.find((f) => f.name === 'Favored Enemy')!;
    const free = castWays(official, mark).find((w) => w.kind === 'free');
    expect(free).toMatchObject({ left: 2, max: 2 });
    const cast = castSpell(official, mark.id, free!)!;
    expect(cast.character.features.find((f) => f.id === fe.id)!.uses!.used).toBe(1);
    expect(cast.character.concentration?.name).toBe(mark.name);
    expect(canSkipConcentration(official, mark, free!)).toBe(false);

    const sax = applyBuild(newCharacter({ name: 'S' }), setOptionalEnabled(ranger(5), true), lib);
    const m2 = sax.spells.find((x) => x.spellId === 'hunters-mark')!;
    const free2 = castWays(sax, m2).find((w) => w.kind === 'free')!;
    expect(canSkipConcentration(sax, m2, free2)).toBe(true);
    const busy = { ...sax, concentration: { spellId: 'other', name: 'Bless' } };
    const kept = castSpell(busy, m2.id, free2, { concentrate: false })!;
    expect(kept.character.concentration?.name).toBe('Bless');
    expect(kept.events.some((e) => e.type === 'concentrationEnded')).toBe(false);
    // A slot cast always concentrates.
    const slot = castWays(busy, m2).find((w) => w.kind === 'slot')!;
    expect(canSkipConcentration(busy, m2, slot)).toBe(false);
    // Pass without Trace (Nature's Veil, Remastered) spends its own use too.
    const pwt = sax.spells.find((x) => x.spellId === 'pass-without-trace')!;
    expect(castWays(sax, pwt).find((w) => w.kind === 'free')).toMatchObject({ left: 1 });
  });

  it('can be declined one by one', () => {
    const b = setOptionalTaken(setOptionalEnabled(ranger(10), true), 'sax-keen-rover', false);
    expect(ids(b)).toContain('roving');
    expect(ids(b)).not.toContain('sax-keen-rover');
    expect(ids(b)).toContain('sax-tireless');
    expect(ids(setOptionalTaken(b, 'sax-keen-rover', true))).toContain('sax-keen-rover');
  });

  it('add single spells to the class list (Find Familiar for a Ranger)', () => {
    const prepared = (b: Build) => choice(resolve(b, lib), 'c:ranger/prepared')!.available;
    expect(prepared(ranger(1))).not.toContain('find-familiar');
    expect(prepared(setOptionalEnabled(ranger(1), true))).toContain('find-familiar');
  });

  it('grant saving throws (Resilient Hunter)', () => {
    expect(resolve(setOptionalEnabled(ranger(13), true), lib).grants.saves.has('con')).toBe(true);
    expect(resolve(ranger(13), lib).grants.saves.has('con')).toBe(false);
  });
});

describe('every built-in subclass', () => {
  it('resolves at every level with optional features on and off', () => {
    for (const sub of Object.values(lib.subclasses)) {
      for (const level of [3, 10, 20]) {
        for (const enabled of [false, true]) {
          const b = setOptionalEnabled({ ...fighterBuild(), classes: [{ classId: sub.classId, level, subclassId: sub.id }], choices: {} }, enabled);
          const res = resolve(b, lib);
          expect(res.problems.filter((p) => p.kind === 'missing' && p.what === 'subclass'), `${sub.id} ${level}`).toEqual([]);
          expect(res.features.some((f) => f.origin === 'subclass'), `${sub.id} ${level} has features`).toBe(true);
          for (const f of res.features) expect(f.uses?.max ?? 1, `${sub.id}/${f.id} uses`).toBeGreaterThanOrEqual(1);
        }
      }
    }
  }, 180_000);

  it('grows subclass pools by level (Psionic Energy Dice)', () => {
    const at = (level: number) => resolve({ ...fighterBuild(), classes: [{ classId: 'fighter', level, subclassId: 'psi-warrior' }], choices: {} }, lib).features.find((f) => f.id === 'psionic-power')?.uses?.max;
    expect(at(3)).toBe(4);
    expect(at(9)).toBe(8);
    expect(at(17)).toBe(12);
  });

  it('ignores a subclass that belongs to another class', () => {
    const res = resolve({ ...fighterBuild(), classes: [{ classId: 'fighter', level: 3, subclassId: 'life' }], choices: {} }, lib);
    expect(res.problems).toContainEqual(expect.objectContaining({ kind: 'missing', what: 'subclass' }));
  });
});

describe('wave 2 content rules', () => {
  const base = (): Build => ({ ...fighterBuild(), choices: {} });

  it('lets a background offer a choice of origin feats (Haunted One: Survivor or a Dark Gift)', () => {
    const b: Build = { ...base(), backgroundId: 'haunted-one' };
    const c = choice(resolve(b, lib), 'bg/feat')!;
    expect(c.available).toEqual(expect.arrayContaining(['survivor', 'mist-walker', 'touch-of-death']));
    const picked = resolve(setChoice(b, 'bg/feat', ['mist-walker']), lib);
    expect(picked.feats.map((f) => f.key)).toContain('bg/feat=mist-walker');
  });

  it('drops class features a subclass replaces (Ebon Blade: Death Coil for Lay On Hands)', () => {
    const ids = (sub?: string) => resolve({ ...base(), classes: [{ classId: 'paladin', level: 3, subclassId: sub }] }, lib).features.map((f) => f.id);
    expect(ids()).toContain('lay-on-hands');
    expect(ids('ebon-blade')).not.toContain('lay-on-hands');
    expect(ids('ebon-blade')).toContain('death-coil');
  });

  it('filters spell choices by school (Fey Touched)', () => {
    let b = setChoice({ ...base(), classes: [{ classId: 'fighter', level: 4 }] }, 'c:fighter/asi-4/feat', ['fey-touched']);
    const c = resolve(b, lib).choices.find((x) => x.key.startsWith('c:fighter/asi-4/feat=fey-touched/') && x.def.kind === 'spell')!;
    expect(c.available.length).toBeGreaterThan(3);
    for (const id of c.available) expect(['divination', 'enchantment']).toContain(lib.spells[id].school);
    b = setChoice(b, c.key, [c.available[0]]);
    expect(resolve(b, lib).spells.map((s) => s.id)).toContain(c.available[0]);
  });

  it('builds the new classes and Oath of Conquest at every level', () => {
    for (const [classId, subclassId] of [['artificer', 'armorer'], ['psion', 'telepath'], ['paladin', 'conquest']]) {
      for (const level of [1, 3, 9, 20]) {
        const res = resolve({ ...base(), classes: [{ classId, level, subclassId }] }, lib);
        expect(res.classes[0]?.def.id, classId).toBe(classId);
        if (level >= 3) expect(res.features.some((f) => f.origin === 'subclass'), `${subclassId} ${level}`).toBe(true);
      }
    }
  });
});

describe('interaction checks', () => {
  /** A level 5 Infernal tiefling warlock. */
  function infernalWarlock(): Build {
    let b: Build = { ...fighterBuild(), speciesId: 'tiefling', size: 'medium', classes: [{ classId: 'warlock', level: 5 }], choices: {} };
    b = setChoice(b, 'sp/fiendish-legacy/legacy', ['infernal']);
    return b;
  }

  it('warns before and after picking a spell the species already gives (Hellish Rebuke)', () => {
    const b = infernalWarlock();
    const prepared = choice(resolve(b, lib), 'c:warlock/prepared')!;
    expect(prepared.available).toContain('hellish-rebuke');
    expect(prepared.notes['hellish-rebuke']).toMatchObject({ kind: 'alreadyHave' });
    expect(prepared.notes['darkness']).toMatchObject({ kind: 'alreadyHave' });
    expect(prepared.notes['hex']).toBeUndefined();
    const picked = resolve(setChoice(b, 'c:warlock/prepared', ['hellish-rebuke']), lib);
    expect(picked.warnings).toContainEqual(expect.objectContaining({ kind: 'choice', key: 'c:warlock/prepared', value: 'hellish-rebuke' }));
  });

  it('warns about Resilient on a save you are already proficient in', () => {
    let b: Build = { ...fighterBuild(), classes: [{ classId: 'fighter', level: 4 }] };
    b = setChoice(b, 'c:fighter/asi-4/feat', ['resilient']);
    const c = resolve(b, lib).choices.find((x) => x.key.startsWith('c:fighter/asi-4/feat=resilient/') && x.def.kind === 'option')!;
    expect(c.notes['str']).toMatchObject({ kind: 'alreadyHave', from: 'Fighter' });
    expect(c.notes['wis']).toBeUndefined();
  });

  it('flags Weapon Mastery for weapons you are not trained with', () => {
    const b: Build = { ...fighterBuild(), classes: [{ classId: 'rogue', level: 1 }], choices: {} };
    const c = choice(resolve(b, lib), 'c:rogue/weapon-mastery/mastery')!;
    expect(c.notes['Greatsword']).toEqual({ kind: 'notTrained' });
    expect(c.notes['Dagger']).toBeUndefined();
  });

  it('hides switched-off sources and flags what was already picked from them', () => {
    let b: Build = { ...fighterBuild(), classes: [{ classId: 'fighter', level: 4 }] };
    expect(choice(resolve(b, lib), 'c:fighter/asi-4/feat')!.available).toContain('clearcasting');
    b = setChoice(b, 'c:fighter/asi-4/feat', ['clearcasting']);
    b = setSourceEnabled(b, 'wow', false);
    const res = resolve(b, lib);
    const c = choice(res, 'c:fighter/asi-4/feat')!;
    expect(c.available).not.toContain('elusive-brawler');
    expect(c.notes['clearcasting']).toEqual({ kind: 'sourceOff', source: 'wow' });
    expect(res.warnings).toContainEqual(expect.objectContaining({ kind: 'choice', value: 'clearcasting' }));
    const sp = resolve({ ...b, speciesId: 'troll' }, lib);
    expect(sp.warnings).toContainEqual({ kind: 'sourceOff', what: 'species', id: 'troll', source: 'wow' });
  });

  it('rejects a size the species cannot be', () => {
    expect(resolve({ ...fighterBuild(), speciesId: 'goliath', size: 'small' }, lib).problems).toContainEqual({ kind: 'size' });
  });
});

describe('level-gated grants, HP, AC formulas, vulnerabilities and Exhaustion', () => {
  it('folds in grants from the character level they start at', () => {
    const g = { spells: [{ id: 'cure-wounds' }], atLevel: [{ level: 3, grants: { spells: [{ id: 'lesser-restoration' }] } }] };
    expect(grantsAtLevel(g, 2).spells?.map((s) => s.id)).toEqual(['cure-wounds']);
    expect(grantsAtLevel(g, 3).spells?.map((s) => s.id)).toEqual(['cure-wounds', 'lesser-restoration']);
  });

  it('gives a feat its later spell once the character level is reached (Fey Sentinel: Plant Growth at 5)', () => {
    let b: Build = { ...fighterBuild(), classes: [{ classId: 'fighter', level: 6 }] };
    b = setChoice(b, 'c:fighter/asi-4/feat', ['fey-pact']);
    b = setChoice(b, 'c:fighter/asi-6/feat', ['fey-sentinel']);
    const ids = resolve(b, lib).spells.map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(['entangle', 'plant-growth']));
  });

  it('adds flat max HP (Boon of Fortitude +40)', () => {
    const b: Build = { ...fighterBuild(), classes: [{ classId: 'fighter', level: 19 }] };
    const without = resolve(b, lib).maxHp;
    const withBoon = resolve(setChoice(b, 'c:fighter/epic-boon/feat', ['boon-of-fortitude']), lib).maxHp;
    expect(withBoon - without).toBe(40);
  });

  it('works out unarmored AC from feature formulas (Barbarian, naga Natural Armour)', () => {
    const barb: Build = { ...fighterBuild(), classes: [{ classId: 'barbarian', level: 1 }], choices: {} };
    const ch = applyBuild(newCharacter({ name: 'Brute' }), barb, lib);
    const r = resolve(barb, lib);
    const mod = (a: Ability) => Math.floor((r.abilities[a] - 10) / 2);
    expect(ch.armorClass).toBe(10 + mod('dex') + mod('con'));

    const naga: Build = { ...fighterBuild(), speciesId: 'naga', classes: [{ classId: 'paladin', level: 5 }], choices: {} };
    const n = applyBuild(newCharacter({ name: 'Naga' }), naga, lib);
    const rn = resolve(naga, lib);
    expect(n.armorClass).toBe(10 + Math.floor((rn.abilities.dex - 10) / 2) + 3);
    expect(n.defenses.vulnerabilities).toContain('fire');
  });

  it('stops Exhaustion for a character immune to it', () => {
    const c = newCharacter({ name: 'Tireless', defenses: { resistances: [], immunities: [], vulnerabilities: [], conditionImmunities: [], exhaustionImmune: true } });
    const r = changeExhaustion(c, 1);
    expect(r.character.exhaustion).toBe(0);
    expect(r.events).toEqual([{ type: 'exhaustionImmune' }]);
    expect(changeExhaustion({ ...c, defenses: { ...c.defenses, exhaustionImmune: false } }, 1).character.exhaustion).toBe(1);
  });
});

describe('2014 versions', () => {
  const cleric = lib.classes.cleric;
  const oldSub = { id: 'test-domain-2014', name: 'Test Domain (2014)', source: 'phb2014', classId: 'cleric', summary: '', features: [{ id: 'early', name: 'Early Gift', level: 1, text: 'x' }, { id: 'later', name: 'Later Gift', level: 6, text: 'y' }] };
  const cleric2014 = { ...cleric, id: 'cleric-2014', name: 'Cleric (2014)', source: 'phb2014', subclassLevel: 1, subclassesFrom: 'cleric' };
  const lib14 = buildLibrary([...BUILT_IN_PACKS, { id: 'test14', name: 'Test', version: 1, classes: [cleric2014], subclasses: [oldSub], species: [], backgrounds: [], feats: [], spells: [], items: [] }]);
  const at = (classId: string, level: number) => resolve({ ...fighterBuild(), classes: [{ classId, level, subclassId: 'test-domain-2014' }], choices: {} }, lib14);

  it('moves 2014 subclass features below the subclass level up to it on a 2024 class', () => {
    expect(at('cleric', 2).features.some((f) => f.id === 'early')).toBe(false);
    expect(at('cleric', 3).features.find((f) => f.id === 'early')?.level).toBe(3);
    expect(at('cleric', 6).features.find((f) => f.id === 'later')?.level).toBe(6);
  });

  it('lets a 2014 class use its class subclasses at its own subclass level', () => {
    expect(at('cleric-2014', 1).features.find((f) => f.id === 'early')?.level).toBe(1);
    expect(subclassesOf(lib14, 'cleric-2014').map((s) => s.id)).toEqual(expect.arrayContaining(['life', 'test-domain-2014']));
    expect(baseClassId(lib14, 'cleric-2014')).toBe('cleric');
  });

  it('hides Tasha\'s and Xanathar\'s options with their source, and checks Eldritch Blast by name', () => {
    const wl = (level: number): Build => ({ ...fighterBuild(), classes: [{ classId: 'warlock-2014', level }], choices: {} });
    const key = 'c:warlock-2014/invocations-5/invocations';
    let b = wl(5);
    expect(choice(resolve(b, lib), key)!.available).toEqual(expect.arrayContaining(['eldritch-mind', 'cloak-of-flies']));
    // Only Eldritch Blast itself unlocks the blast invocations, not another attack cantrip.
    b = setChoice(b, 'c:warlock-2014/cantrips', ['chill-touch-2014', 'poison-spray']);
    expect(choice(resolve(b, lib), key)!.available).not.toContain('eldritch-spear');
    b = setChoice(b, 'c:warlock-2014/cantrips', ['eldritch-blast-2014', 'poison-spray']);
    expect(choice(resolve(b, lib), key)!.available).toContain('eldritch-spear');
    b = setSourceEnabled(setSourceEnabled(b, 'tce2014', false), 'xge2014', false);
    const res = resolve(b, lib);
    expect(choice(res, key)!.available).not.toContain('eldritch-mind');
    expect(choice(res, key)!.available).not.toContain('cloak-of-flies');
    expect(choice(res, key)!.available).toContain('eldritch-spear');
    expect(choice(res, 'c:warlock-2014/pact-boon/pact-boon')!.available).toEqual(expect.arrayContaining(['pact-of-the-blade']));
    expect(choice(res, 'c:warlock-2014/pact-boon/pact-boon')!.available).not.toContain('pact-of-the-talisman');
  });
});

describe('2014 content', () => {
  const build14 = (patch: Partial<Build>): Build => ({ ...fighterBuild(), choices: {}, ...patch });

  it('builds 2014 classes with their own subclass levels', () => {
    expect(lib.classes['wizard-2014'].subclassLevel).toBe(2);
    const r = resolve(build14({ classes: [{ classId: 'cleric-2014', level: 1, subclassId: 'knowledge-2014' }] }), lib);
    expect(r.features.some((f) => f.id === 'blessings-of-knowledge')).toBe(true);
    // The same domain on the 2024 Cleric waits for level 3.
    const r24 = resolve(build14({ classes: [{ classId: 'cleric', level: 1, subclassId: 'knowledge-2014' }] }), lib);
    expect(r24.features.some((f) => f.id === 'blessings-of-knowledge')).toBe(false);
  });

  it('works out natural armor with a fixed base (Tortle shell 17, Dragon Hide 13 + DEX)', () => {
    const tortle = build14({ speciesId: 'tortle', classes: [{ classId: 'wizard', level: 1 }] });
    expect(applyBuild(newCharacter({ name: 'Shell' }), tortle, lib).armorClass).toBe(17);
    const sorc = build14({ speciesId: 'human', classes: [{ classId: 'sorcerer', level: 3, subclassId: 'draconic-bloodline-2014' }] });
    const r = resolve(sorc, lib);
    expect(applyBuild(newCharacter({ name: 'Scale' }), sorc, lib).armorClass).toBe(13 + Math.floor((r.abilities.dex - 10) / 2));
  });

  it("lets Custom Lineage take a general feat at level 1 (the feats' level requirement is skipped)", () => {
    const b = setChoice(build14({ speciesId: 'custom-lineage', classes: [{ classId: 'fighter', level: 1 }] }), 'sp/feat/feat', ['mobile']);
    const r = resolve(b, lib);
    expect(r.feats.map((f) => f.feat.id)).toContain('mobile');
    expect(r.problems.filter((p) => p.kind === 'featPrerequisite')).toEqual([]);
  });

  it('builds the playtest classes: Revised Ranger (with its own conclaves and the 2024 subclasses) and Mystic', () => {
    expect(subclassesOf(lib, 'ranger-revised-ua2014').map((s) => s.id)).toEqual(expect.arrayContaining(['beast-conclave-ua2014', 'hunter']));
    const rr = resolve(build14({ classes: [{ classId: 'ranger-revised-ua2014', level: 3, subclassId: 'hunter-conclave-ua2014' }] }), lib);
    expect(rr.problems.filter((p) => p.kind === 'missing' && p.what === 'subclass')).toEqual([]);
    expect(rr.features.some((f) => f.origin === 'subclass')).toBe(true);
    const mystic = resolve(build14({ classes: [{ classId: 'mystic-ua2014', level: 1, subclassId: 'order-of-the-awakened-ua2014' }] }), lib);
    expect(mystic.features.some((f) => f.origin === 'subclass')).toBe(true);
  });

  it('gives 2014 backgrounds their 2014 feat', () => {
    const r = resolve(build14({ backgroundId: 'giant-foundling' }), lib);
    expect(r.feats.map((f) => f.key)).toContain('bg/feat=strike-of-the-giants');
  });
});

describe('other versions of spells and feats', () => {
  it('warns about Bless (2014) when Life Domain gives Bless, and about older versions', () => {
    const b: Build = { ...fighterBuild(), classes: [{ classId: 'cleric', level: 3, subclassId: 'life' }], choices: {} };
    const res = resolve(b, lib);
    const prepared = res.choices.find((c) => c.def.kind === 'spell' && c.available.includes('bless-2014'))!;
    expect(prepared.notes['bless-2014']).toMatchObject({ kind: 'otherVersion', name: 'Bless' });
    expect(prepared.notes['shield-of-faith-2014']).toEqual({ kind: 'olderVersion', name: 'Shield of Faith' });
    expect(prepared.notes['shield-of-faith']).toBeUndefined();
  });
});

describe('starting above level 1 (2024)', () => {
  it('extra gold and magic items by level', async () => {
    const { higherLevelStart, rollHigherGold } = await import('../builder');
    expect(higherLevelStart(1)).toBeUndefined();
    expect(higherLevelStart(3)).toMatchObject({ gold: 0, items: { common: 1 } });
    expect(rollHigherGold(5, () => 0)).toBe(525);
    expect(rollHigherGold(12, () => 0.99)).toBe(7500);
    expect(higherLevelStart(20)?.items).toEqual({ common: 2, uncommon: 4, rare: 3, veryRare: 1 });
  });
});
