import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS } from '../../content';
import { applyBuild, buildLibrary, newBuild, setChoice, type Build } from '../builder';
import { castSpell, castWays, concentrationDC, endConcentration, rechargeSpellUses, spellCasting } from '../casting';
import { newCharacter } from '../factory';
import { cantripTier, parseEffect, spellNumbers } from '../spellMath';
import type { Character, Spell } from '../types';
import { shortRest, takeDamage } from '../vitals';

const lib = buildLibrary(BUILT_IN_PACKS);

function build(classId: string, level: number, subclassId?: string, choices: Record<string, string[]> = {}): Build {
  let b: Build = {
    ...newBuild(),
    speciesId: 'human',
    size: 'medium',
    backgroundId: 'acolyte',
    base: { str: 8, dex: 14, con: 14, int: 16, wis: 16, cha: 16 },
    classes: [{ classId, level, subclassId }],
  };
  for (const [k, v] of Object.entries(choices)) b = setChoice(b, k, v);
  return b;
}
const make = (b: Build): Character => applyBuild(newCharacter({ name: 'Test' }), b, lib);
const spell = (c: Character, id: string): Spell => {
  const s = c.spells.find((x) => (x.spellId ?? x.id) === id);
  if (!s) throw new Error(`no spell ${id}`);
  return s;
};
const mod = (score: number) => Math.floor((score - 10) / 2);

describe('spell math parsing', () => {
  it('reads heal and damage effects', () => {
    expect(parseEffect('Heal 2d8 + mod').heal).toMatchObject({ count: 2, sides: 8, addsMod: true });
    expect(parseEffect('Heal 70').heal).toMatchObject({ count: 0, flat: 70 });
    expect(parseEffect('8d6 Fire').damage).toMatchObject({ count: 8, sides: 6, type: 'fire' });
    expect(parseEffect('1d10 Force per beam').damage).toMatchObject({ count: 1, sides: 10, type: 'force' });
  });

  it('scales cantrips by character level', () => {
    expect([1, 5, 11, 17].map(cantripTier)).toEqual([1, 2, 3, 4]);
  });
});

describe('Life Domain healing', () => {
  const cleric = make(build('cleric', 17, 'life'));
  const wis = mod(cleric.abilities.wis);

  it('adds Disciple of Life (2 + slot level) and Supreme Healing (max dice) to Cure Wounds', () => {
    const [heal] = spellNumbers(cleric, spell(cleric, 'cure-wounds'), 1);
    expect(heal.kind).toBe('heal');
    // 2d8 maxed = 16, + WIS, + Disciple of Life 3.
    expect(heal.maxDice).toBe(true);
    expect(heal.average).toBe(16 + wis + 3);
    expect(heal.parts.map((p) => p.label)).toEqual(expect.arrayContaining(['Disciple of Life', 'Supreme Healing']));
    expect(heal.selfHeal).toEqual({ amount: 3, label: 'Blessed Healer' });
  });

  it('upcasts: +2d8 per slot level and a bigger Disciple of Life bonus', () => {
    const [heal] = spellNumbers(cleric, spell(cleric, 'cure-wounds'), 3);
    expect(heal.dice).toEqual({ count: 6, sides: 8 });
    expect(heal.max).toBe(48 + wis + 5);
  });

  it('a low-level Life cleric rolls normally', () => {
    const c = make(build('cleric', 3, 'life'));
    const [heal] = spellNumbers(c, spell(c, 'cure-wounds'), 1);
    expect(heal.maxDice).toBe(false);
    expect(heal.formula).toBe(`2d8 + ${mod(c.abilities.wis) + 3}`);
    expect(heal.selfHeal).toBeUndefined();
  });
});

describe('damage bonuses', () => {
  it("adds Agonizing Blast's CHA to each Eldritch Blast beam and fires more beams with level", () => {
    const c = make(
      build('warlock', 5, undefined, {
        'c:warlock/cantrips': ['eldritch-blast', 'poison-spray'],
        'c:warlock/eldritch-invocations/invocations': ['agonizing-blast', 'armor-of-shadows'],
        'c:warlock/eldritch-invocations/invocations:agonizing-blast/cantrip': ['eldritch-blast'],
      }),
    );
    const [dmg] = spellNumbers(c, spell(c, 'eldritch-blast'));
    expect(dmg.times).toBe(2);
    expect(dmg.flat).toBe(mod(c.abilities.cha));
    expect(dmg.parts.some((p) => p.label === 'Agonizing Blast')).toBe(true);
    // Poison Spray was not picked for Agonizing Blast.
    const [spray] = spellNumbers(c, spell(c, 'poison-spray'));
    expect(spray.flat).toBe(0);
    expect(spray.dice.count).toBe(2);
  });

  it('upcasts Fireball by 1d6 per slot level', () => {
    const c = make(build('wizard', 5, undefined, { 'c:wizard/cantrips': ['fire-bolt', 'light', 'mage-hand'] }));
    const fireball = { ...spell(c, 'fire-bolt'), id: 'fb', spellId: 'fireball', level: 3, effect: '8d6 Fire', upcast: '+1d6 damage for each slot level above 3.', school: 'evocation' };
    expect(spellNumbers(c, fireball, 5)[0].dice).toEqual({ count: 10, sides: 6 });
  });
});

describe('where spells come from and what they cost', () => {
  const warlock = make(
    build('warlock', 11, 'fiend-patron', {
      'c:warlock/cantrips': ['eldritch-blast', 'poison-spray'],
      'c:warlock/eldritch-invocations/invocations': ['armor-of-shadows', 'agonizing-blast'],
      'c:warlock/eldritch-invocations/invocations:agonizing-blast/cantrip': ['eldritch-blast'],
      'c:warlock/mystic-arcanum-6/spell': ['circle-of-death'],
    }),
  );

  it('marks invocation spells as at will and names their source', () => {
    const armor = spell(warlock, 'mage-armor');
    expect(spellCasting(warlock, armor).mode).toBe('atWill');
    expect(armor.from).toContain('Armor of Shadows');
    expect(castWays(warlock, armor)).toEqual([{ kind: 'atWill' }]);
  });

  it('casts patron spells with Pact slots', () => {
    const fireball = spell(warlock, 'fireball');
    expect(spellCasting(warlock, fireball).mode).toBe('pact');
    expect(castWays(warlock, fireball)[0]).toMatchObject({ kind: 'pact', level: 5 });
  });

  it('gives Mystic Arcanum one free cast per Long Rest and no slot casting', () => {
    const arc = spell(warlock, 'circle-of-death');
    expect(castWays(warlock, arc)).toEqual([{ kind: 'free', left: 1, max: 1 }]);
    const after = castSpell(warlock, arc.id, { kind: 'free', left: 1, max: 1 })!.character;
    expect(castWays(after, spell(after, 'circle-of-death'))).toEqual([{ kind: 'free', left: 0, max: 1 }]);
    expect(castWays(shortRest(after).character, spell(after, 'circle-of-death'))[0]).toMatchObject({ left: 0 });
    const rested = { ...after, spells: rechargeSpellUses(after.spells, 'long') };
    expect(castWays(rested, spell(rested, 'circle-of-death'))[0]).toMatchObject({ left: 1 });
  });

  it("lets a Paladin's Smite be cast free once or with a slot", () => {
    const pal = make(build('paladin', 2, undefined, { 'c:paladin/fighting-style/style': ['defense'] }));
    const ways = castWays(pal, spell(pal, 'divine-smite')).map((w) => w.kind);
    expect(ways[0]).toBe('free');
    expect(ways).toContain('slot');
  });
});

describe('concentration', () => {
  const druid = make(build('druid', 5));
  const conc = (id: string, name: string): Spell => ({ id, spellId: id, name, level: 1, concentration: true, ritual: false, prepared: true } as Spell);
  const withSpells: Character = { ...druid, spells: [...druid.spells, conc('entangle', 'Entangle'), conc('faerie-fire', 'Faerie Fire')] };

  it('starts concentration on cast and warns when a new spell replaces it', () => {
    const first = castSpell(withSpells, 'entangle', { kind: 'slot', level: 1, left: 4 })!;
    expect(first.character.concentration?.name).toBe('Entangle');
    const second = castSpell(first.character, 'faerie-fire', { kind: 'slot', level: 1, left: 3 })!;
    expect(second.events).toContainEqual({ type: 'concentrationEnded', name: 'Entangle' });
    expect(second.character.concentration?.name).toBe('Faerie Fire');
    expect(endConcentration(second.character).concentration).toBeUndefined();
  });

  it('asks for a CON save on damage and ends concentration at 0 HP', () => {
    const c = castSpell(withSpells, 'entangle', { kind: 'slot', level: 1, left: 4 })!.character;
    const hit = takeDamage(c, 24);
    expect(hit.events).toContainEqual(expect.objectContaining({ type: 'concentrationCheck', dc: 12 }));
    expect(concentrationDC(5)).toBe(10);
    expect(concentrationDC(100)).toBe(30);
    const down = takeDamage(c, c.hp.current + c.hp.temp);
    expect(down.character.concentration).toBeUndefined();
  });
});
