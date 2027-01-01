import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS } from '../../content';
import { applyBuild, buildLibrary, newBuild, setChoice, type Build } from '../builder';
import { castSpell, castWays, concentrationDC, endConcentration, rechargeSpellUses, spellCasting } from '../casting';
import { newCharacter, toggleCondition } from '../factory';
import { cantripTier, parseEffect, rollNumbersDetailed, spellNumbers } from '../spellMath';
import type { Character, Spell } from '../types';
import { shortRest, takeDamage } from '../vitals';
import { polymorphProblems, revertShape, setFormHp, toggleKnownForm, transform, wildShapeLimits, wildShapeProblems, wildShapeUsesLeft } from '../wildShape';
import { CREATURE_SIZES } from '../../content/types';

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

  it('reads darts, untyped and two-part damage, and skips roll buffs', () => {
    expect(parseEffect('3 × (1d4+1) Force').damage).toMatchObject({ count: 1, sides: 4, flat: 1, times: 3, type: 'force' });
    expect(parseEffect('3d8 chosen type').damage).toMatchObject({ count: 3, sides: 8 });
    expect(parseEffect('4d4 + 2d4 Acid').damage).toMatchObject({ count: 4, sides: 4, flat: 0, type: 'acid' });
    expect(parseEffect('1d8 (1d12 if hurt) Necrotic').damage).toMatchObject({ count: 1, sides: 8, type: 'necrotic' });
    expect(parseEffect('2d10 Bludg. + 4d6 Cold').damage).toMatchObject({ count: 2, sides: 10, type: 'bludgeoning' });
    expect(parseEffect('+3d8 Radiant, Blinded').damage).toMatchObject({ count: 3, sides: 8, type: 'radiant' });
    expect(parseEffect('Buff +1d4').damage).toBeUndefined();
    expect(parseEffect('2d4+4 Temp HP').damage).toBeUndefined();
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

  it('rolls each die and keeps the bonuses (Disciple of Life) in the total', () => {
    const low = make(build('cleric', 3, 'life'));
    const [heal] = spellNumbers(low, spell(low, 'cure-wounds'), 1);
    let i = 0;
    const seq = [0.5, 0.0]; // a 5 and a 1 on d8
    const [r] = rollNumbersDetailed(heal, () => seq[i++ % 2]);
    expect(r.dice).toEqual([5, 1]);
    expect(r.total).toBe(6 + heal.flat);
    expect(heal.parts.some((p) => p.label === 'Disciple of Life' && p.value === 3)).toBe(true);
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

  it('ends concentration when the character becomes Incapacitated', () => {
    const c = castSpell(withSpells, 'entangle', { kind: 'slot', level: 1, left: 4 })!.character;
    expect(toggleCondition(c, 'poisoned').concentration?.name).toBe('Entangle');
    expect(toggleCondition(c, 'stunned').concentration).toBeUndefined();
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

describe('beasts', () => {
  const all = Object.values(lib.beasts);
  it('has sane stat blocks with unique ids', () => {
    expect(all.length).toBeGreaterThan(150);
    for (const b of all) {
      expect(b.hp, b.id).toBeGreaterThan(0);
      expect(b.ac, b.id).toBeGreaterThan(0);
      expect(b.cr, b.id).toBeGreaterThanOrEqual(0);
      expect(CREATURE_SIZES, b.id).toContain(b.size);
      expect(b.speed.walk, b.id).toBeGreaterThanOrEqual(0);
      expect(Array.isArray(b.actions), b.id).toBe(true);
      for (const v of Object.values(b.abilities)) expect(v, b.id).toBeGreaterThan(0);
    }
  });
});

describe('Wild Shape', () => {
  const druid = (level: number, sub?: string) => make(build('druid', level, sub));
  const wolf = lib.beasts['wolf'];
  const eagle = lib.beasts['hawk'];
  const bear = lib.beasts['brown-bear'];

  it('follows the 2024 limits by Druid level', () => {
    const l2 = wildShapeLimits(druid(2))!;
    expect(l2).toMatchObject({ maxCr: 0.25, fly: false, knownForms: 4, tempHp: 2 });
    expect(wildShapeProblems(wolf, l2)).toEqual([]);
    expect(wildShapeProblems(bear, l2)).toEqual(['cr']);
    expect(wildShapeProblems(eagle, wildShapeLimits(druid(8))!)).toEqual([]);
    expect(wildShapeProblems(eagle, wildShapeLimits(druid(4))!)).toContain('fly');
    expect(wildShapeLimits(druid(1))).toBeUndefined();
  });

  it('gives Circle of the Moon bigger forms and more Temporary Hit Points', () => {
    const moon = wildShapeLimits(druid(9, 'moon'))!;
    expect(moon).toMatchObject({ moon: true, maxCr: 3, tempHp: 27 });
  });

  it('uses the 2014 rules for the 2014 Druid', () => {
    const l = wildShapeLimits(make(build('druid-2014', 2)))!;
    expect(l).toMatchObject({ edition: '2014', maxCr: 0.25, swim: false, replacesHp: true });
  });

  it('learns forms up to the limit, transforms and reverts', () => {
    let c = druid(2);
    const l = wildShapeLimits(c)!;
    for (const id of ['wolf', 'cat', 'rat', 'owl', 'frog']) c = toggleKnownForm(c, id, l);
    expect(c.wildShape?.known).toEqual(['wolf', 'cat', 'rat', 'owl']);
    const before = wildShapeUsesLeft(c)!;
    c = transform(c, wolf, 'wildShape', l);
    expect(c.wildShape?.active?.name).toBe(wolf.name);
    expect(c.hp.temp).toBe(2);
    expect(wildShapeUsesLeft(c)!.left).toBe(before.left - 1);
    // Reverting keeps the forms and the Long Rest swap bookkeeping; only the active form goes.
    expect(revertShape(c).wildShape).toEqual({ known: ['wolf', 'cat', 'rat', 'owl'], learnedSinceRest: ['wolf', 'cat', 'rat', 'owl'] });
  });

  it('2024 Polymorph gives Temporary Hit Points equal to the form\'s HP', () => {
    const c = transform(druid(7), bear, 'polymorph');
    expect(c.hp.temp).toBe(bear.hp);
    expect(c.wildShape?.active?.formHp).toBeUndefined();
  });

  it('tracks the form HP for 2014 Polymorph and ends the form at 0', () => {
    const d = druid(7);
    let c = transform({ ...d, spells: [...d.spells, { id: 'p', name: 'Polymorph (2014)', spellId: 'polymorph-2014', level: 4, prepared: true, notes: '' }] }, bear, 'polymorph');
    expect(c.wildShape?.active?.formHp).toEqual({ current: bear.hp, max: bear.hp });
    c = setFormHp(c, 5);
    expect(c.wildShape?.active?.formHp?.current).toBe(5);
    expect(setFormHp(c, 0).wildShape?.active).toBeUndefined();
    expect(polymorphProblems(lib.beasts['tyrannosaurus-rex'], 7)).toEqual(['cr']);
  });

  it('True Polymorph takes any creature up to the target level, with its HP as Temporary Hit Points', () => {
    const fiend = Object.values(lib.beasts).find((b) => b.type.toLowerCase() !== 'beast' && b.cr <= 5)!;
    expect(polymorphProblems(fiend, 5)).toContain('notBeast');
    expect(polymorphProblems(fiend, 5, true)).toEqual([]);
    const c = transform(druid(17), fiend, 'polymorph', undefined, 'true-polymorph');
    expect(c.wildShape?.active?.how).toBe('polymorph');
    expect(c.hp.temp).toBe(fiend.hp);
  });
});
