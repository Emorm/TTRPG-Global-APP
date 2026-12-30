import { describe, expect, it } from 'vitest';
import type { BeastDef } from '../../content/types';
import { callingChoices, callingCount, callingForSpell, callingMaxCr } from '../callings';

const beast = (id: string, type: string, cr: number, tags?: string[]): BeastDef => ({
  id, name: id, source: 'mm2024', size: 'large', type, cr, ac: 12, hp: 20, speed: { walk: 30 },
  abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, senses: '', actions: [], tags,
});
const lib: Record<string, BeastDef> = Object.fromEntries(
  [
    beast('barlgura', 'Fiend', 5, ['demon']),
    beast('vrock', 'Fiend', 6, ['demon']),
    beast('dretch', 'Fiend', 0.25, ['demon']),
    beast('imp', 'Fiend', 1, ['devil']),
    beast('wolf', 'Beast', 0.25),
    beast('brown-bear', 'Beast', 1),
    beast('skeleton', 'Undead', 0.25),
    beast('zombie', 'Undead', 0.25),
    beast('ghoul', 'Undead', 1),
    beast('venomous-snake', 'Beast', 0.125),
  ].map((b) => [b.id, b]),
);

describe('spells that call creatures from a list', () => {
  it('Sticks to Snakes: four Venomous Snakes, two more per slot level above 4', () => {
    const def = callingForSpell('sticks-to-snakes')!;
    expect(callingChoices(def, 4, lib).map((x) => x.beast.id)).toEqual(['venomous-snake']);
    expect([callingCount(def, 0.125, 4), callingCount(def, 0.125, 6)]).toEqual([4, 8]);
  });

  it('Summon Greater Demon: one demon, CR 5 rising with the slot', () => {
    const def = callingForSpell('summon-greater-demon')!;
    expect(callingMaxCr(def, 4)).toBe(5);
    expect(callingChoices(def, 4, lib).map((x) => x.beast.id)).toEqual(['barlgura', 'dretch']);
    expect(callingChoices(def, 5, lib).map((x) => x.beast.id)).toEqual(['vrock', 'barlgura', 'dretch']);
  });

  it('Conjure Animals (2014): the CR table, doubled at level 5', () => {
    const def = callingForSpell('conjure-animals-2014')!;
    expect(callingCount(def, 0.25, 3)).toBe(8);
    expect(callingCount(def, 1, 3)).toBe(2);
    expect(callingCount(def, 1, 5)).toBe(4);
    expect(callingChoices(def, 3, lib).map((x) => x.beast.id)).toEqual(['brown-bear', 'wolf']);
  });

  it('Animate Dead: skeletons or zombies, two more per slot level', () => {
    const def = callingForSpell('animate-dead')!;
    expect(callingChoices(def, 3, lib).map((x) => x.beast.id).sort()).toEqual(['skeleton', 'zombie']);
    expect(callingCount(def, 0.25, 5)).toBe(5);
  });
});
