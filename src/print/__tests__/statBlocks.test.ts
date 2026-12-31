import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS } from '../../content';
import type { Spell } from '../../rules';
import { CALLINGS, CHAIN_FAMILIARS, newCharacter, SPELL_CREATURES, SUMMONS } from '../../rules';
import { buildLibrary, spellFields } from '../../rules/builder';
import { statBlocks } from '../sheet';

const lib = buildLibrary(BUILT_IN_PACKS);
const ch = newCharacter({ name: 'Tester' });
const blocksFor = (id: string) => statBlocks(ch, [{ ...spellFields(lib.spells[id]), id, spellId: id } as Spell], lib.beasts);

/**
 * Spells that make something but print no stat block, and why: their cards already give the few
 * numbers they need, the creatures are an area effect, or the caster picks any creature at all.
 */
const TEXT_ONLY: Record<string, string> = {
  'conjure-animals': 'area effect (2024)',
  'conjure-minor-elementals': 'area effect (2024)',
  'conjure-woodland-beings': 'area effect (2024)',
  'conjure-elemental': 'area effect (2024)',
  'conjure-fey': 'one attack, no stat block (2024)',
  'conjure-celestial': 'area effect (2024)',
  'conjure-constructs': 'area effect',
  'conjure-vermin': 'area effect',
  'conjure-barrage': 'an attack',
  'conjure-barrage-2014': 'an attack',
  'conjure-volley': 'an attack',
  'conjure-volley-2014': 'an attack',
  'create-magen': 'the magen kind is a long table; the card carries it',
  'find-vehicle-ua2014': 'a vehicle, no creature',
  'find-the-path': 'not a creature',
  'find-the-path-2014': 'not a creature',
  'find-traps-2014': 'not a creature',
  'find-traps': 'not a creature',
  'conjure-tools': 'not a creature',
  'create-spelljamming-helm': 'not a creature',
  'conjure-knowbot-ua2014': 'a computer program, no stat block',
  'create-food-and-water': 'not a creature',
  'create-food-and-water-2014': 'not a creature',
  'create-or-destroy-water': 'not a creature',
  'create-or-destroy-water-2014': 'not a creature',
  'create-bonfire': 'not a creature',
  'create-bonfire-2014': 'not a creature',
  'animate-objects': 'covered by the Animated Object template',
};

describe('stat blocks for every creature spell', () => {
  it('every template, calling and creature spell in the library prints its creatures', () => {
    const ids = [...SUMMONS.flatMap((s) => s.spells), ...CALLINGS.flatMap((c) => c.spells), ...Object.keys(SPELL_CREATURES)].filter((id) => lib.spells[id]);
    expect(ids.length).toBeGreaterThan(60);
    const empty = ids.filter((id) => blocksFor(id).length === 0);
    expect(empty).toEqual([]);
  });

  it('every creature they name is in the library', () => {
    const named = [...CALLINGS.flatMap((c) => c.ids ?? []), ...Object.values(SPELL_CREATURES).flatMap((s) => s.ids ?? [])];
    expect(named.filter((id) => !Object.keys(lib.beasts).some((b) => b === id || b.startsWith(`${id}-`)))).toEqual([]);
    expect(CHAIN_FAMILIARS.filter((id) => lib.beasts[id]).length).toBeGreaterThanOrEqual(4);
  });

  it('no summoning-style spell is left without stat blocks or a reason', () => {
    const missing = Object.values(lib.spells)
      .filter((d) => /^(summon|conjure|find|animate|create|spirit-of)-/.test(d.id) || /stat block|Find Familiar rules/i.test(d.text ?? ''))
      .filter((d) => !TEXT_ONLY[d.id] && d.id !== 'antimagic-field-2014')
      .filter((d) => blocksFor(d.id).length === 0)
      .map((d) => d.id);
    expect(missing).toEqual([]);
  });

  it('writes the new templates, steeds, familiars and the playtest demons', () => {
    expect(blocksFor('summon-shadowspawn').join('\n')).toMatch(/Fury[\s\S]*Chilling Rend[\s\S]*Despair[\s\S]*Fear/);
    expect(blocksFor('spirit-of-death')[0]).toMatch(/Reaper Spirit|Reaping Scythe/);
    expect(blocksFor('summon-warrior-spirit-ua2014')).toHaveLength(3);
    expect(blocksFor('find-steed')).toHaveLength(3);
    expect(blocksFor('find-steed-2014').join('\n')).toMatch(/Warhorse/);
    expect(blocksFor('create-homunculus')[0]).toMatch(/Homunculus[\s\S]*Bite/);
    expect(blocksFor('conjure-lesser-demon-ua2014')).toHaveLength(2);
    const fam = blocksFor('find-familiar').join('\n');
    expect(fam).toMatch(/Bat: Tiny Beast/);
    expect(fam).not.toMatch(/Bat \(2014\)/);
    expect(fam).toMatch(/Pact of the Chain/);
    expect(blocksFor('animate-dead').join('\n')).toMatch(/Skeleton[\s\S]*Zombie/);
    expect(blocksFor('summon-greater-demon')[0]).toMatch(/choose from/);
  });
});
