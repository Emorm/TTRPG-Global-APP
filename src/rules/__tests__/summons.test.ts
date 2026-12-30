import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary, refreshCharacter } from '../builder';
import { endConcentration } from '../casting';
import { addCompanion, companionStats, damageCompanion, empowerFamiliar, suggestedCompanions } from '../companions';
import { newCharacter } from '../factory';
import { summonForSpell, summonStats } from '../summons';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('summoned creatures', () => {
  const c = { ...newCharacter({ name: 'S' }), spells: [{ id: 'sf', name: 'Summon Fiend', spellId: 'summon-fiend', level: 6, prepared: true, notes: '', concentration: true }] };

  it('Summon Fiend: a demon grows with the slot level', () => {
    expect(summonForSpell('summon-fiend-2014')?.id).toBe('fiend'); expect(summonForSpell('summon-astral-entity')?.id).toBe('astral-entity');
    const six = summonStats(c, 'fiend', 'demon', 6)!;
    const eight = summonStats(c, 'fiend', 'demon', 8)!;
    expect([six.ac, six.hp]).toEqual([18, 50]);
    expect([eight.ac, eight.hp]).toEqual([20, 80]);
    expect(six.actions[0].text).toContain('3 attacks');
    expect(eight.actions.find((a) => a.name === 'Bite')?.damage).toBe('1d12 + 11 Necrotic');
    expect(suggestedCompanions(c)).toContain('summon');
  });

  it('Giant Insect (2024): AC 11 + level, 30 HP + 10 per level above 4, Poison Jab + the level', () => {
    expect(summonForSpell('giant-insect')?.id).toBe('giant-insect');
    const five = summonStats(c, 'giant-insect', 'spider', 5)!;
    expect([five.ac, five.hp, five.speed.climb]).toEqual([16, 40, 40]);
    expect(five.actions.find((a) => a.name === 'Web Bolt')?.damage).toBe('1d10 + 8 Bludgeoning');
    expect(five.actions[0].text).toContain('2 attacks');
    expect(summonStats(c, 'giant-insect', 'wasp', 4)!.speed.fly).toBe(40);
  });

  it('Animate Objects (2024): fixed AC and HP by size, Slam dice grow with the slot', () => {
    const caster = { ...c, level: 9, abilities: { ...c.abilities, int: 18 }, className: 'Wizard', classes: [{ classId: 'wizard', name: 'Wizard', level: 9, hitDie: 6 as const, caster: 'full' as const, spellAbility: 'int' as const }] };
    const huge = summonStats(caster, 'animated-object', 'huge', 7)!;
    expect([huge.ac, huge.hp]).toEqual([15, 40]);
    expect(huge.actions).toHaveLength(1);
    expect(huge.actions[0].damage).toBe('4d12 + 7 Force');
    expect(summonStats(caster, 'animated-object', 'medium', 5)!.actions[0].damage).toBe('1d4 + 3 Force');
  });

  it('Battle Familiar: a new creature, or your familiar empowered until its Temporary HP run out', () => {
    const brute = summonStats(c, 'battle-familiar', 'brute', 4)!;
    expect([brute.ac, brute.hp]).toEqual([17, 40]);
    expect(brute.actions.find((a) => a.name === 'Rend')?.damage).toBe('1d8 + 7 Force');
    const owl = Object.values(lib.beasts).find((b) => b.id === 'owl')!;
    let f = addCompanion(c, { id: 'f', name: 'Hoot', kind: 'familiar', beastId: owl.id }, lib.beasts);
    f = empowerFamiliar(f, 'f', 'battle-familiar', 'flyer', 2);
    const hoot = f.companions![0];
    expect(hoot.hp).toEqual({ current: owl.hp, max: owl.hp, temp: 20 });
    expect(companionStats(f, hoot, lib.beasts)).toMatchObject({ name: 'Hoot', hp: owl.hp, ac: 13 });
    const hit = damageCompanion(f, 'f', 20);
    expect(hit.companions![0].empowered).toBeUndefined();
    expect(companionStats(hit, hit.companions![0], lib.beasts)?.id).toBe('owl');
  });

  it('Summon Plant, Summon Dinosaur and Homunculus Servant follow their slot level', () => {
    const tree = summonStats(c, 'plant', 'tree', 6)!;
    expect([tree.ac, tree.hp]).toEqual([19, 60]);
    expect(tree.actions.find((a) => a.name === 'Slam')?.damage).toBe('1d10 + 9 Bludgeoning');
    const rex = summonStats(c, 'dinosaur', 'tyrannosaur', 6)!;
    expect([rex.ac, rex.hp]).toEqual([17, 60]);
    expect(rex.actions.find((a) => a.name === 'Bite')?.damage).toBe('2d10 + 11 Piercing');
    const hom = summonStats(c, 'homunculus-servant', undefined, 3)!;
    expect([hom.ac, hom.hp, hom.actions.length]).toEqual([13, 20, 1]);
    expect(hom.actions[0].damage).toBe('1d6 + 3 Force');
  });

  it('Summon Astral Entity (Psion UA): a Psionic Spirit, Crystal gets +2 AC', () => {
    const crystal = summonStats(c, 'astral-entity', 'crystal', 4)!;
    expect([crystal.ac, crystal.hp]).toEqual([17, 50]);
    expect(crystal.actions.find((a) => a.name === 'Crystal Strike')?.damage).toBe('1d10 + 7 Piercing');
    expect(summonStats(c, 'astral-entity', 'ghostly', 3)!.speed.fly).toBe(30);
  });

  it('leaves when Concentration on its spell ends', () => {
    const conc = { ...c, concentration: { spellId: 'sf', name: 'Summon Fiend' } };
    const withDemon = addCompanion(conc, { id: 'd', name: 'Demon', kind: 'summon', summonId: 'fiend', summonForm: 'demon', slotLevel: 6, concentrationSpellId: 'sf' }, lib.beasts);
    expect(companionStats(withDemon, withDemon.companions![0], lib.beasts)?.hp).toBe(50);
    expect(refreshCharacter(withDemon, lib).companions).toHaveLength(1);
    expect(refreshCharacter(endConcentration(withDemon), lib).companions).toHaveLength(0);
  });
});
