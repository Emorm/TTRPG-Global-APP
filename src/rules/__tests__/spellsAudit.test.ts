/**
 * The spell audit: no spell in the 2024 core, the extended sources, the playtest or the 2014 lists is
 * text only on the sheet. Each one rolls dice, starts an effect, summons, shows an area, or has a
 * worked-out line (save DC or attack bonus, targets and duration at the slot, its own reminder).
 * Then the spells tables use most, checked number by number.
 */
import { describe, expect, it } from 'vitest';

import { SPELLS_0_3 } from '../../content/srd/spells-0-3';
import { SPELLS_4_9 } from '../../content/srd/spells-4-9';
import { EXTRA_SPELLS_0_1 } from '../../content/extra/spells-0-1';
import { EXTRA_SPELLS_2_3 } from '../../content/extra/spells-2-3';
import { EXTRA_SPELLS_4_9 } from '../../content/extra/spells-4-9';
import { UA_SPELLS } from '../../content/extra/spells-ua';
import { SPELLS_2014_A } from '../../content/legacy/spells-0-3';
import { SPELLS_2014_B } from '../../content/legacy/spells-4-9';
import { PREMADES } from '../../content/premades';
import type { SpellDef } from '../../content/types';
import en from '../../i18n/en';
import tr from '../../i18n/tr';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter, spellFields } from '../builder';
import { BUILT_IN_PACKS } from '../../content';
import { callingForSpell } from '../callings';
import { effectTurnTempHp, rollSpellEffect, spellEffectOptions } from '../spellEffects';
import { castSpell, concentrationAtSlot, noConcentrationFrom } from '../casting';
import { spellEffect, startEffect } from '../effects';
import { newCharacter } from '../factory';
import { isOnHitSpell } from '../attacks';
import { spellArea } from '../spellArea';
import { spellCreatures } from '../spellCreatures';
import { spellAttackFor, spellDcFor, spellLines, type LineParam, type SpellLine } from '../spellLines';
import { spellNumbers } from '../spellMath';
import { summonForSpell } from '../summons';
import type { Character, Spell } from '../types';
import { adjustDamage, liveDefenses, setTempHp } from '../vitals';

const lib = buildLibrary(BUILT_IN_PACKS);
const made = (id: string, level = 20): Character => {
  const p = PREMADES.find((x) => x.id === id)!;
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const druid = made('druid');
const spellOf = (def: SpellDef): Spell => ({ id: def.id, ...spellFields(def), prepared: true }) as Spell;
const byId = (id: string): Spell => spellOf(lib.spells[id]!);
const keys = (c: Character, id: string, slot?: number) => spellLines(c, byId(id), slot).map((l) => l.key);
const line = (c: Character, id: string, key: string, slot?: number) => spellLines(c, byId(id), slot).find((l) => l.key === key);

const SCOPE: Record<string, SpellDef[]> = {
  core: [...SPELLS_0_3, ...SPELLS_4_9],
  extended: [...EXTRA_SPELLS_0_1, ...EXTRA_SPELLS_2_3, ...EXTRA_SPELLS_4_9, ...UA_SPELLS],
  legacy: [...SPELLS_2014_A, ...SPELLS_2014_B],
};

/** Spells that do nothing on the sheet but show their text. */
function textOnly(defs: SpellDef[]): string[] {
  const bad: string[] = [];
  for (const def of defs) {
    const s = spellOf(def);
    const real =
      spellNumbers(druid, s, Math.max(1, def.level)).length > 0 ||
      !!spellEffect(druid, s) ||
      !!(summonForSpell(def.id) || callingForSpell(def.id) || spellCreatures(def.id)) ||
      !!spellArea(s.range, s.notes, s.effect) ||
      spellLines(druid, s).length > 0;
    if (!real) bad.push(def.id);
  }
  return bad;
}

/** The string at a dotted path, or undefined. */
function lookup(strings: object, path: string): unknown {
  return path.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), strings);
}

describe('spell audit: nothing is text only', () => {
  for (const [name, defs] of Object.entries(SCOPE)) {
    it(`${name} spells (${defs.length})`, () => {
      expect(defs.length).toBeGreaterThan(100);
      expect(textOnly(defs)).toEqual([]);
    });
  }

  it('every line and every translated parameter has an English and a Turkish string', () => {
    const missing = new Set<string>();
    const check = (key: string) => {
      for (const [lang, strings] of [['en', en], ['tr', tr]] as const) if (typeof lookup(strings, key) !== 'string') missing.add(`${lang}:${key}`);
    };
    const param = (p: LineParam) => {
      if (typeof p === 'object') check(p.tk);
    };
    for (const defs of Object.values(SCOPE)) {
      for (const def of defs) {
        for (let slot = def.level; slot <= Math.max(def.level, 9); slot++) {
          for (const l of spellLines(druid, spellOf(def), slot) as SpellLine[]) {
            check(`spellLines.${l.key}`);
            Object.values(l.params ?? {}).forEach(param);
          }
        }
      }
    }
    expect([...missing]).toEqual([]);
  });

  it('every effect note a spell effect uses has its strings', () => {
    const missing: string[] = [];
    for (const defs of Object.values(SCOPE)) {
      for (const def of defs) {
        for (const n of spellEffect(druid, spellOf(def))?.notes ?? []) {
          if (typeof lookup(en, `effects.notes.${n}`) !== 'string' || typeof lookup(tr, `effects.notes.${n}`) !== 'string') missing.push(`${def.id}: ${n}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});

describe('spells tables use a lot', () => {
  const wis = Math.floor((druid.abilities.wis - 10) / 2);
  const num = (id: string, slot?: number) => spellNumbers(druid, byId(id), slot ?? lib.spells[id]!.level);

  it('healing: Cure Wounds 2d8, Healing Word 2d4, Mass Healing Word 2d4, plus the modifier and upcast dice', () => {
    expect(num('cure-wounds')[0]).toMatchObject({ kind: 'heal', dice: { count: 2, sides: 8 } });
    expect(num('cure-wounds', 3)[0].dice).toEqual({ count: 6, sides: 8 });
    expect(num('healing-word', 2)[0].dice).toEqual({ count: 4, sides: 4 });
    expect(num('mass-healing-word')[0].dice).toEqual({ count: 2, sides: 4 });
    expect(num('mass-healing-word', 5)[0].dice).toEqual({ count: 4, sides: 4 });
    expect(num('cure-wounds')[0].parts).toContainEqual({ label: 'ability', value: wis });
  });

  it('damage: Fireball 8d6 (+1d6 a level), Magic Missile darts, Eldritch Blast beams, cantrips at 5/11/17', () => {
    expect(num('fireball')[0]).toMatchObject({ dice: { count: 8, sides: 6 }, type: 'fire' });
    expect(num('fireball', 5)[0].dice.count).toBe(10);
    expect(num('magic-missile')[0]).toMatchObject({ times: 3, dice: { count: 1, sides: 4 }, flat: 1 });
    expect(num('magic-missile', 3)[0].times).toBe(5);
    const c5 = { ...druid, level: 5 };
    const c11 = { ...druid, level: 11 };
    expect(spellNumbers(c5, byId('eldritch-blast'))[0].times).toBe(2);
    expect(spellNumbers(c11, byId('eldritch-blast'))[0].times).toBe(3);
    expect(spellNumbers(druid, byId('eldritch-blast'))[0].times).toBe(4);
    expect(spellNumbers(c11, byId('sacred-flame'))[0].dice).toEqual({ count: 3, sides: 8 });
    expect(spellNumbers(c5, byId('vicious-mockery'))[0]).toMatchObject({ dice: { count: 2, sides: 6 }, type: 'psychic' });
    expect(spellNumbers(c5, byId('chill-touch'))[0]).toMatchObject({ dice: { count: 2, sides: 10 }, type: 'necrotic' });
    expect(spellNumbers(c11, byId('toll-the-dead'))[0].dice).toEqual({ count: 3, sides: 8 });
    expect(line(c11, 'toll-the-dead', 's.tollTheDead')?.params).toEqual({ dice: '3d12' });
    expect(num('spiritual-weapon', 4)[0]).toMatchObject({ dice: { count: 3, sides: 8 }, type: 'force' });
    expect(num('spirit-guardians', 5)[0].dice.count).toBe(5);
  });

  it("Hunter's Mark and Hex add their damage on each hit, and their duration grows with the slot", () => {
    expect(isOnHitSpell('hunters-mark')).toBe(true);
    expect(isOnHitSpell('hex-2014')).toBe(true);
    const dur = (id: string, slot: number) => (line(druid, id, 'durationAt', slot)?.params?.duration as { p: { n: number } } | undefined)?.p.n;
    expect(dur('hunters-mark', 1)).toBeUndefined();
    expect(dur('hunters-mark', 3)).toBe(8);
    expect(dur('hunters-mark', 5)).toBe(24);
    expect(dur('hex', 2)).toBe(4);
  });

  it('buffs start effects with their real numbers', () => {
    expect(spellEffect(druid, byId('shield'))?.mods).toContainEqual({ target: 'ac', value: 5 });
    expect(spellEffect(druid, byId('bless'))?.mods).toContainEqual({ target: 'attack', value: '1d4' });
    expect(spellEffect(druid, byId('shield-of-faith'))?.mods).toContainEqual({ target: 'ac', value: 2 });
    expect(spellEffect(druid, byId('mage-armor'))?.baseAc).toBe(13);
    expect(spellEffect(druid, byId('aid'), 4)?.maxHp).toBe(15);
    expect(spellEffect(druid, byId('haste'))?.mods).toContainEqual({ target: 'ac', value: 2 });
    // Heroism: immune to Frightened, Temporary HP = the spellcasting modifier now and each turn.
    const hero = spellEffect(druid, byId('heroism'))!;
    expect(hero).toMatchObject({ conditionImmunities: ['frightened'], tempHp: wis, turnTempHp: wis });
    let c = startEffect({ ...druid, hp: { ...druid.hp, temp: 0 } }, hero);
    expect(c.hp.temp).toBe(wis);
    c = { ...c, hp: { ...c.hp, temp: 1 } };
    expect(setTempHp(c, effectTurnTempHp(c, hero.id)!).character.hp.temp).toBe(wis);
    // Enlarge, Beacon of Hope, Protection from Poison, Gaseous Form, Mind Blank.
    expect(spellEffect(druid, byId('enlarge-reduce'))?.mods).toContainEqual({ target: 'damage', value: '1d4', weapon: 'any' });
    expect(spellEffect(druid, byId('beacon-of-hope'))?.mods).toContainEqual({ target: 'deathSave', value: 0, advantage: true });
    expect(spellEffect(druid, byId('protection-from-poison'))?.resistances).toEqual(['poison']);
    expect(spellEffect(druid, byId('gaseous-form'))?.resistances).toEqual(['bludgeoning', 'piercing', 'slashing']);
    expect(spellEffect(druid, byId('mind-blank'))?.conditionImmunities).toEqual(['charmed']);
    expect(spellEffect(druid, byId('darkvision'))?.notes).toEqual(['darkvision150']);
    expect(spellEffect(druid, byId('darkvision-2014'))?.notes).toEqual(['darkvision60']);
    expect(spellEffect(druid, byId('sanctuary'))?.notes).toEqual(['sanctuary']);
  });

  it('save DC and attack bonus lines use the spell’s own ability', () => {
    const dc = spellDcFor(druid, byId('fireball'))!;
    expect(dc).toBe(8 + 6 + wis);
    expect(line(druid, 'sacred-flame', 'save')?.params).toMatchObject({ dc, ability: { tk: 'abilities.dex' } });
    expect(line(druid, 'fire-bolt', 'attack')?.params).toEqual({ bonus: `+${spellAttackFor(druid, byId('fire-bolt'))}` });
    expect(line(druid, 'sanctuary', 's.sanctuary')?.params).toEqual({ dc });
    // A spell cast with another ability (Magic Initiate's note) uses that one.
    const cha = { ...byId('fireball'), notes: 'Casts with CHA.' };
    expect(spellDcFor(druid, cha)).toBe(8 + 6 + Math.floor((druid.abilities.cha - 10) / 2));
  });

  it('Counterspell and Dispel Magic follow the 2024 rules at the slot', () => {
    expect(keys(druid, 'counterspell')).toEqual(['save', 's.counterspell']);
    expect(line(druid, 'counterspell', 'save')?.params?.ability).toEqual({ tk: 'abilities.con' });
    expect(line(druid, 'dispel-magic', 's.dispelMagic', 5)?.params).toEqual({ slot: 5, mod: `+${wis}` });
    expect(line(druid, 'counterspell-2014', 's.counterspell2014', 4)?.params).toMatchObject({ slot: 4 });
  });

  it('targets, durations and counts at the slot', () => {
    expect(line(druid, 'bless', 'targets', 3)?.params).toEqual({ n: 3 });
    expect(line(druid, 'hold-person', 'targets', 2)?.params).toEqual({ n: 1 });
    expect(line(druid, 'catnap', 'targets', 4)?.params).toEqual({ n: 4 });
    expect(line(druid, 'animal-messenger', 's.animalMessenger', 4)?.params).toEqual({ duration: { tk: 'spellLines.unit.hours', p: { n: 120 } } });
    expect(line(druid, 'dominate-person', 'durationAt', 7)?.params).toEqual({ duration: { tk: 'spellLines.unit.hour', p: { n: 1 } } });
    expect(line(druid, 'bestow-curse', 's.bestowCurse', 5)?.params).toEqual({ duration: { tk: 'spellLines.unit.hours', p: { n: 8 } } });
    expect(keys(druid, 'bestow-curse', 5)).toContain('s.noConcentration');
    expect(line(druid, 'aid', 's.aid', 3)?.params).toEqual({ n: 10 });
    expect(line({ ...druid, level: 11 }, 'spare-the-dying', 's.spareTheDying')?.params).toEqual({ range: 60 });
    expect(line(druid, 'tashas-bubbling-cauldron', 's.bubblingCauldron')?.params).toEqual({ n: wis });
    expect(line(druid, 'mordenkainens-lucubration', 's.lucubration', 8)?.params).toEqual({ level: 4 });
    expect(line(druid, 'melfs-minute-meteors', 'extra', 5)?.params).toEqual({ n: 4, what: { tk: 'spellLines.things.meteor' } });
    expect(line(druid, 'arcane-vigor', 'extra', 4)?.params).toEqual({ n: 2, what: { tk: 'spellLines.things.hit_die' } });
    expect(line(druid, 'flame-arrows', 'extra', 4)?.params).toEqual({ n: 2, what: { tk: 'spellLines.things.piece_of_ammunition' } });
    expect(line({ ...druid, level: 1 }, 'green-flame-blade', 's.greenFlameBlade1')).toBeDefined();
  });
});

describe('spell choices and rules that were reminders before', () => {
  // Concentration effects last only while you concentrate on their spell.
  const concentrating = (e: { spellId?: string; name: string }): Character => ({ ...druid, concentration: { spellId: e.spellId!, name: e.name } });
  const wis = Math.floor((druid.abilities.wis - 10) / 2);

  it('Bestow Curse needs no Concentration with a level 5+ slot (2024 and 2014)', () => {
    expect(noConcentrationFrom(byId('bestow-curse'))).toBe(5);
    expect(noConcentrationFrom(byId('bestow-curse-2014'))).toBe(5);
    expect(noConcentrationFrom(byId('bless'))).toBeUndefined();
    expect(concentrationAtSlot(byId('bestow-curse'), 4)).toBe(true);
    expect(concentrationAtSlot(byId('bestow-curse'), 5)).toBe(false);
    const curse = byId('bestow-curse');
    const c = { ...druid, spells: [...druid.spells, curse], concentration: { spellId: 'x', name: 'Bless' }, slotsUsed: [] };
    const at5 = castSpell(c, curse.id, { kind: 'slot', level: 5, left: 1 })!;
    expect(at5.character.concentration?.name).toBe('Bless');
    expect(at5.events.some((e) => e.type === 'concentrating')).toBe(false);
    const at3 = castSpell(c, curse.id, { kind: 'slot', level: 3, left: 1 })!;
    expect(at3.character.concentration?.name).toBe(curse.name);
  });

  it('Enlarge or Reduce, the Enhance Ability ability and the Alter Self form are picked', () => {
    expect(spellEffectOptions(byId('enlarge-reduce'))).toEqual(['enlarge', 'reduce']);
    expect(spellEffectOptions(byId('enhance-ability-2014'))).toHaveLength(6);
    const reduce = spellEffect(druid, byId('enlarge-reduce'), 2, ['reduce'])!;
    expect(reduce).toMatchObject({ notes: ['reduced'], options: ['reduce'] });
    expect(reduce.mods).toContainEqual({ target: 'save', value: 0, ability: 'str', disadvantage: true });
    expect(reduce.mods).toContainEqual({ target: 'damage', value: '-1d4', weapon: 'any' });
    expect(spellEffect(druid, byId('enlarge-reduce'), 2, ['enlarge'])!.mods).toContainEqual({ target: 'save', value: 0, ability: 'str', advantage: true });
    expect(spellEffect(druid, byId('enhance-ability'), 2, ['dex'])!.mods).toEqual([{ target: 'check', value: 0, ability: 'dex', advantage: true }]);
    expect(spellEffect(druid, byId('alter-self'), 2, ['aquatic'])!.notes).toEqual(['alterAquatic']);
    // Natural weapons: attack and damage with the spellcasting ability (WIS for the Druid).
    const weapons = spellEffect(druid, byId('alter-self'), 2, ['weapons'])!;
    const c = refreshCharacter(startEffect(concentrating(weapons), weapons), lib);
    const a = c.attacks.find((x) => x.name === 'Natural Weapon')!;
    expect(a.bonus).toBe(`+${6 + wis}`);
    expect(a.damage).toBe(`1d6+${wis} Slashing`);
  });

  it('Invulnerability gives Immunity: the damage box takes none', () => {
    const e = spellEffect(druid, byId('invulnerability'))!;
    expect(e.immunities).toContain('fire');
    const c = refreshCharacter(startEffect(concentrating(e), e), lib);
    expect(adjustDamage(30, 'fire', liveDefenses(c))).toBe(0);
    expect(adjustDamage(30, 'force', liveDefenses(c))).toBe(0);
  });

  it("Heroes' Feast rolls 2d10 once when cast and raises the Hit Point maximum by it", () => {
    const e = spellEffect(druid, byId('heroes-feast'))!;
    expect(e.maxHp).toBeUndefined();
    const rolled = rollSpellEffect(e, byId('heroes-feast'), () => 0.99);
    expect(rolled.rolled).toEqual({ dice: '2d10', total: 20 });
    const c = startEffect(druid, rolled.effect);
    expect(c.hp.max).toBe(druid.hp.max + 20);
    expect(rollSpellEffect(spellEffect(druid, byId('bless'))!, byId('bless')).rolled).toBeUndefined();
  });

  it('Tree of Life raises the spell save DC by 1', () => {
    const before = spellDcFor(druid, byId('fireball'))!;
    const c = startEffect(druid, spellEffect(druid, byId('tree-of-life'))!);
    expect(spellDcFor(c, byId('fireball'))).toBe(before + 1);
  });
});
