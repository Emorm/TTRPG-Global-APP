import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { abilityModifier } from '../abilities';
import { featureRollExpression } from '../attacks';
import { applyStartingEquipment, buildLibrary, pendingByStep, PREMADE_LEVELS, premadeBuild, refreshCharacter, resetToPremade, resolve } from '../builder';
import { newCharacter } from '../factory';
import { pactSlots, spellSlots } from '../spellcasting';
import type { Character } from '../types';
import { isOlderSource } from '../versions';

const lib = buildLibrary(BUILT_IN_PACKS);
const make = (id: string, level: number): Character => {
  const p = PREMADES.find((x) => x.id === id)!;
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const feature = (c: Character, name: string) => c.features.find((f) => f.name === name || f.name.endsWith(`: ${name}`));
const mod = (c: Character, a: keyof Character['abilities']) => abilityModifier(c.abilities[a]);

describe('premade characters', () => {
  it('cover every 2024 class', () => {
    const classes = Object.keys(lib.classes).filter((id) => !/-(2014|ua|revised)/.test(id) && !lib.classes[id].source?.includes('ua'));
    expect(PREMADES.map((p) => p.classId).sort()).toEqual(classes.sort());
  });
  it('put their Ability Score Improvements into their main ability', () => {
    for (const p of PREMADES) {
      const main = p.prefer[p.prefer.indexOf('ability-score-improvement') + 1] as keyof Character['abilities'];
      expect(make(p.id, 8).abilities[main], p.id).toBeGreaterThan(make(p.id, 1).abilities[main]);
    }
  }, 60000);
  it('pick no 2014 or playtest spells and feats on their own', () => {
    for (const p of PREMADES) {
      const b = premadeBuild(p, lib, 20);
      const old = Object.values(b.choices).flat().filter((v) => {
        const s = lib.spells[v]?.source ?? lib.feats[v]?.source;
        return s && isOlderSource(s);
      });
      expect(old, p.id).toEqual([]);
    }
  }, 60000);
  it('give the Fiend warlock Agonizing Blast on Eldritch Blast', () => {
    const b = premadeBuild(PREMADES.find((x) => x.classId === 'warlock')!, lib, 5);
    expect(b.choices['c:warlock/invocations-2/invocations']).toContain('agonizing-blast');
    // Thirsting Blade needs level 5: it goes in the level-5 slot and shows at level 5 anyway.
    expect(b.choices['c:warlock/invocations-5/invocations']).toContain('thirsting-blade');
    const tb = resolve({ ...b, choices: { ...b.choices, 'c:warlock/invocations-2/invocations': ['agonizing-blast', 'thirsting-blade'] } }, lib).features.find((f) => f.name.endsWith('Thirsting Blade'));
    expect(tb?.level).toBe(5);
    expect(tb?.source).toBe('Warlock 5');
    expect(b.choices['c:warlock/invocations-2/invocations:agonizing-blast/cantrip']).toEqual(['eldritch-blast']);
  }, 60000);
  for (const p of PREMADES) {
    it(`${p.id} is ready to play at every offered level, with its subclass from level 3`, () => {
      for (const level of PREMADE_LEVELS) {
        const b = premadeBuild(p, lib, level);
        const res = resolve(b, lib);
        const where = `${p.id} ${level}`;
        expect(res.choices.filter((c) => c.remaining > 0).map((c) => c.key), where).toEqual([]);
        expect(res.problems.filter((x) => x.kind !== 'abilityCap'), where).toEqual([]);
        expect(Object.values(pendingByStep(b, res)).reduce((a, n) => a + n, 0), where).toBe(0);
        expect(b.classes[0].subclassId, where).toBe(level >= 3 ? p.subclassId : undefined);
        const ch = make(p.id, level);
        expect(ch.level, where).toBe(level);
        expect(ch.premade, where).toBe(p.id);
        expect(ch.inventory.length, where).toBeGreaterThan(0);
      }
    }, 60000);
  }
  it('resets to the defaults at its level, keeping name, id and story', () => {
    const ch = make('warlock', 5);
    const played: Character = { ...ch, name: 'Hex', hp: { ...ch.hp, current: 1 }, inventory: [], profile: { ...ch.profile, backstory: 'Made a deal.' } };
    const back = resetToPremade(played, PREMADES.find((p) => p.id === 'warlock')!, lib);
    expect(back.id).toBe(ch.id);
    expect(back.name).toBe('Hex');
    expect(back.profile.backstory).toBe('Made a deal.');
    expect(back.level).toBe(5);
    expect(back.hp.current).toBe(back.hp.max);
    expect(back.inventory.length).toBeGreaterThan(0);
  });
});

describe('every class’s main features are there and counted (2024)', () => {
  it('Barbarian: Rage uses, Unarmored Defense, Fast Movement, Goliath Fire’s Burn', () => {
    const c = make('barbarian', 5);
    expect(feature(c, 'Rage')?.uses?.max).toBe(3);
    expect(c.armorClass).toBe(10 + mod(c, 'dex') + mod(c, 'con'));
    expect(c.speed).toBe(45);
    expect(feature(c, 'Giant Ancestry')?.uses?.max).toBe(3);
    expect(feature(c, "Fire's Burn")?.cost?.featureId).toBe(feature(c, 'Giant Ancestry')?.id);
    expect(feature(make('barbarian', 20), 'Rage')?.uses?.max).toBe(6);
  });
  it('Bard: Bardic Inspiration dice and short-rest recharge from level 5', () => {
    const c = make('bard', 5);
    const bi = feature(c, 'Bardic Inspiration')!;
    expect(bi.uses?.max).toBe(Math.max(1, mod(c, 'cha')));
    expect(bi.uses?.recharge).toBe('short');
    expect(featureRollExpression(c, bi.roll!)).toBe('1d8');
    expect(spellSlots(c)).toEqual([4, 3, 2]);
  });
  it('Cleric: Channel Divinity and Divine Spark', () => {
    const c = make('cleric', 6);
    expect(feature(c, 'Channel Divinity')?.uses?.max).toBe(3);
    const spark = featureRollExpression(c, feature(c, 'Divine Spark')!.roll!);
    expect(spark).toBe(`1d8+${mod(c, 'wis')}`);
  });
  it('Druid: Wild Shape uses', () => {
    expect(feature(make('druid', 2), 'Wild Shape')?.uses?.max).toBe(2);
    expect(feature(make('druid', 8), 'Wild Shape')?.uses?.max).toBe(3);
    expect(feature(make('druid', 20), 'Wild Shape')?.uses?.max).toBe(4);
  });
  it('Fighter: Second Wind, Action Surge, Indomitable', () => {
    const c = make('fighter', 20);
    expect(feature(c, 'Second Wind')?.uses?.max).toBe(4);
    expect(feature(c, 'Action Surge')?.uses?.max).toBe(2);
    expect(feature(c, 'Indomitable')?.uses?.max).toBe(3);
  });
  it('Monk: Focus, Martial Arts die, Unarmored Defense and Movement', () => {
    const c = make('monk', 5);
    expect(feature(c, "Monk's Focus")?.uses?.max).toBe(5);
    expect(c.attacks.find((a) => a.name === 'Unarmed Strike')?.damage).toMatch(/^1d8/);
    expect(c.armorClass).toBe(10 + mod(c, 'dex') + mod(c, 'wis'));
    expect(c.speed).toBe(40);
  });
  it('Paladin: Lay on Hands pool, half-caster slots, Channel Divinity', () => {
    const c = make('paladin', 5);
    expect(feature(c, 'Lay on Hands')?.uses?.max).toBe(25);
    expect(spellSlots(c)).toEqual([4, 2]);
    expect(feature(c, 'Channel Divinity')?.uses?.max).toBe(2);
  });
  it('Ranger: Favored Enemy (free Hunter’s Mark) uses and slots', () => {
    const c = make('ranger', 5);
    expect(feature(c, 'Favored Enemy')?.uses?.max).toBe(3);
    expect(spellSlots(c)).toEqual([4, 2]);
  });
  it('Rogue: Sneak Attack dice', () => {
    expect(featureRollExpression(make('rogue', 5), feature(make('rogue', 5), 'Sneak Attack')!.roll!)).toBe('3d6');
    expect(featureRollExpression(make('rogue', 11), feature(make('rogue', 11), 'Sneak Attack')!.roll!)).toBe('6d6');
  });
  it('Sorcerer: Sorcery Points and Innate Sorcery', () => {
    const c = make('sorcerer', 5);
    expect(feature(c, 'Font of Magic')?.uses?.max).toBe(5);
    expect(feature(c, 'Innate Sorcery')?.uses?.max).toBe(2);
  });
  it('Warlock: Pact Magic, Pact of the Blade and Dark One’s Blessing', () => {
    const c = make('warlock', 5);
    expect(pactSlots(c)).toEqual({ count: 2, level: 3 });
    expect(c.features.some((f) => /Pact of the Blade$/.test(f.name))).toBe(true);
    const blessing = featureRollExpression(c, feature(c, "Dark One's Blessing")!.roll!);
    expect(blessing).toBe(`${mod(c, 'cha')}+5`.replace('+-', '-'));
  });
  it('Wizard: full-caster slots and Arcane Recovery', () => {
    const c = make('wizard', 5);
    expect(spellSlots(c)).toEqual([4, 3, 2]);
    expect(feature(c, 'Arcane Recovery')?.uses?.max).toBe(1);
  });
  it('Artificer: half-caster slots rounded up', () => {
    expect(spellSlots(make('artificer', 1))).toEqual([2]);
    expect(spellSlots(make('artificer', 5))).toEqual([4, 2]);
  });
});

describe('premade ability increases', () => {
  it('raise the main ability to 20 by level 20 and never past it', () => {
    for (const p of PREMADES) {
      const main = p.prefer[p.prefer.indexOf('ability-score-improvement') + 1] as keyof Character['abilities'];
      const b = premadeBuild(p, lib, 20);
      const res = resolve(b, lib);
      expect(res.abilities[main], p.id).toBeGreaterThanOrEqual(20);
      expect(res.problems.filter((x) => x.kind === 'abilityCap'), p.id).toEqual([]);
    }
  }, 60000);
});
