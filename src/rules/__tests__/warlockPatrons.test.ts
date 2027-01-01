import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { abilityModifier, pbOf } from '../abilities';
import { featureRollExpression, hitExtras, rollHitExtras } from '../attacks';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { castWays } from '../casting';
import { lockUses, restLock } from '../cleric';
import { featureEffect, pickEffectResistance, startEffect } from '../effects';
import { newCharacter } from '../factory';
import { WEAPON_ATTACK_PREFIX } from '../items';
import { sumMods } from '../modifiers';
import { buildRuleSet } from '../modules';
import { usesLeft } from '../resources';
import { roll } from '../dice';
import type { Character } from '../types';
import { longRest, shortRest } from '../vitals';

const lib = buildLibrary(BUILT_IN_PACKS);

/** The Warlock premade (Hekta) with another patron, at a level. 2014 and 2014-playtest patrons use the 2014 class. */
const lock = (subclassId: string, level: number, prefer: string[] = []): Character => {
  const base = PREMADES.find((x) => x.id === 'warlock')!;
  const legacy = /2014/.test(lib.subclasses[subclassId].source);
  const p = { ...base, subclassId, ...(legacy ? { classId: 'warlock-2014' } : {}), prefer: [...prefer, ...base.prefer] };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const feat = (c: Character, name: string) => {
  const f = c.features.find((x) => x.name === name);
  if (!f) throw new Error(`${name} missing: ${c.features.map((x) => x.name).join(', ')}`);
  return f;
};
const has = (c: Character, name: string) => c.features.some((x) => x.name === name);
const cha = (c: Character) => abilityModifier(c.abilities.cha);
const expr = (c: Character, name: string) => featureRollExpression(c, feat(c, name).roll!);
const turnOn = (c: Character, name: string): Character => refreshCharacter(startEffect(c, featureEffect(c, feat(c, name))!), lib);
const melee = (c: Character) => c.attacks.find((a) => a.id.startsWith(WEAPON_ATTACK_PREFIX) && !/Ammunition/.test(a.notes))!;
const rest = (c: Character) => (longRest(c, buildRuleSet(), { place: 'standard' }) as { result: { character: Character } }).result.character;

const PATRONS = [
  'archfey-2014', 'celestial-2014', 'fathomless', 'fiend-2014', 'genie', 'great-old-one-2014', 'hexblade-2014', 'undead-2014', 'undying',
  'hexblade', 'sorcerer-king', 'primordial',
  'celestial-ua2014', 'genie-ua2014', 'ghost-in-the-machine-ua2014', 'hexblade-ua2014', 'lurker-in-the-deep-ua2014', 'noble-genie-ua2014', 'raven-queen-ua2014', 'seeker-ua2014', 'undead-ua2014', 'undying-light-ua2014',
];

describe('Warlock patrons (2014 and playtest)', { timeout: 300_000 }, () => {
  it('every patron exists and grants only spells the library has', () => {
    const missing: string[] = [];
    const walk = (x: { grants?: { spells?: { id: string }[] }; features?: unknown[]; choices?: { options?: unknown[] }[] }, where: string) => {
      for (const s of x.grants?.spells ?? []) if (!lib.spells[s.id]) missing.push(`${where}: ${s.id}`);
      for (const f of (x.features ?? []) as (typeof x)[]) walk(f, where);
      for (const ch of x.choices ?? []) for (const o of (ch.options ?? []) as (typeof x)[]) walk(o, where);
    };
    for (const id of PATRONS) {
      const sub = lib.subclasses[id];
      expect(sub, id).toBeDefined();
      expect(sub.classId).toBe('warlock');
      for (const f of sub.features) walk(f as never, id);
    }
    expect(missing).toEqual([]);
  });

  it("Hexblade (2014): the curse adds PB to weapon damage, crits on 19-20, heals level + CHA; Hex Warrior gives CHA to attacks; Armor of Hexes rolls a d6", () => {
    const c = lock('hexblade-2014', 5);
    expect(c.training.armor).toEqual(expect.arrayContaining(['medium', 'shields']));
    expect(c.training.weapons).toContain('martial');
    const curse = feat(c, "Hexblade's Curse");
    expect(curse.uses).toMatchObject({ max: 1, recharge: 'short' });
    expect(expr(c, "Hexblade's Curse")).toBe(`5+${cha(c)}`);
    const before = sumMods(c, 'damage').flat;
    const cursed = turnOn(c, "Hexblade's Curse");
    expect(sumMods(cursed, 'damage').flat - before).toBe(pbOf(c));
    expect(cursed.effects?.[0].notes).toEqual(['cursedTarget', 'crit19']);
    const warrior = featureEffect(c, feat(c, 'Hex Warrior'))!;
    expect(warrior).toMatchObject({ attackAbility: 'cha', lasts: 'long' });
    expect(expr(lock('hexblade-2014', 10), 'Armor of Hexes')).toBe('1d6');
    expect(feat(lock('hexblade-2014', 6), 'Accursed Specter').uses).toMatchObject({ max: 1, recharge: 'long' });
  });

  it('Hexblade (2014 playtest): the same curse; Hex Warrior always on', () => {
    const c = lock('hexblade-ua2014', 10);
    const cursed = turnOn(c, "Hexblade's Curse");
    expect(sumMods(cursed, 'damage').flat - sumMods(c, 'damage').flat).toBe(pbOf(c));
    expect(featureEffect(c, feat(c, 'Hex Warrior'))).toMatchObject({ attackAbility: 'cha', lasts: 'untilEnded' });
    expect(feat(c, 'Armor of Hexes').activation).toBe('reaction');
  });

  it('Hexblade (2024 playtest): CHA uses, one back on a Short Rest from 14; +2 AC unarmored; 19-20 crits at 14; Unyielding Will; Masterful Hex', () => {
    const c3 = lock('hexblade', 3);
    const curse3 = feat(c3, "Hexblade's Curse");
    expect(curse3.uses).toMatchObject({ max: Math.max(1, cha(c3)), recharge: 'long' });
    expect(curse3.uses?.shortRest).toBeUndefined();
    const on = featureEffect(c3, curse3)!;
    expect(on.mods).toEqual([{ target: 'ac', value: 2, when: 'unarmored' }]);
    expect(on.notes).toEqual(['hexCurseAc']);
    expect(expr(c3, 'Unyielding Will')).toBe('2d6');
    expect(feat(c3, 'Unyielding Will: Failed Save').uses).toMatchObject({ max: 1, recharge: 'long' });
    expect(expr(c3, 'Unyielding Will: Failed Save')).toBe('1d10+3');
    const c14 = lock('hexblade', 14);
    expect(feat(c14, "Hexblade's Curse").uses?.shortRest).toBe(1);
    expect(featureEffect(c14, feat(c14, "Hexblade's Curse"))!.notes).toEqual(['hexCurseAc', 'crit19']);
    expect(feat(c14, 'Masterful Hex').uses).toMatchObject({ max: 1, recharge: 'long' });
    expect(expr(c14, 'Armor of Hexes')).toBe('14');
    // All curse uses spent: a Short Rest gives one back.
    const spent: Character = { ...c14, features: c14.features.map((f) => (f.name === "Hexblade's Curse" ? { ...f, uses: { ...f.uses!, used: f.uses!.max } } : f)) };
    expect(usesLeft(feat(shortRest(spent).character, "Hexblade's Curse"))).toBe(1);
  });

  it("Genie (2014 and playtest): Genie's Wrath adds PB of the kind's type once per turn; Elemental Gift flies 30 ft; Limited Wish locks for 1d4 Long Rests", () => {
    for (const id of ['genie', 'genie-ua2014']) {
      const c = lock(id, 14, ['efreeti']);
      const wrath = hitExtras(c, melee(c)).find((x) => x.name === "Genie's Wrath");
      expect(wrath, id).toMatchObject({ dice: String(pbOf(c)), label: 'Fire', oncePerTurn: true });
      expect(c.defenses.resistances).toContain('fire');
      const gift = feat(c, 'Elemental Gift');
      expect(gift.uses).toMatchObject({ max: pbOf(c), recharge: 'long' });
      expect(featureEffect(c, gift)?.notes).toEqual(['hoverFly30']);
      expect(feat(c, 'Bottled Respite').uses).toMatchObject({ max: 1, recharge: 'long' });
      const wish = feat(c, 'Limited Wish');
      const lk = restLock(c, wish);
      expect(lk?.owner.id).toBe(wish.id);
      expect(lk?.dice).toBe('1d4');
      const locked = lockUses(c, wish.id, 3);
      expect(usesLeft(feat(rest(locked), 'Limited Wish'))).toBe(0);
      expect(usesLeft(feat(rest(rest(rest(locked))), 'Limited Wish'))).toBe(1);
    }
    // Another kind, another type.
    const dao = lock('genie', 1, ['dao']);
    expect(hitExtras(dao, melee(dao)).find((x) => x.name === "Genie's Wrath")?.label).toBe('Bludgeoning');
    expect(has(dao, 'Elemental Gift')).toBe(false);
  });

  it('Fiend (2014): Hurl Through Hell is added on a hit (10d10, spends its use); Dark One’s Own Luck once per Short Rest', () => {
    const c = lock('fiend-2014', 14);
    const hurl = hitExtras(c, melee(c)).find((x) => x.name === 'Hurl Through Hell')!;
    expect(hurl).toMatchObject({ dice: '10d10', spends: true });
    const after = rollHitExtras(c, [hurl]).character;
    expect(usesLeft(feat(after, 'Hurl Through Hell'))).toBe(0);
    expect(feat(c, "Dark One's Own Luck").uses).toMatchObject({ max: 1, recharge: 'short' });
  });

  it('Radiant Soul adds CHA to one Radiant or Fire damage roll (Celestial 2014, its playtest, Undying Light); Searing Vengeance rolls', () => {
    for (const [id, level] of [['celestial-2014', 14], ['celestial-ua2014', 14], ['undying-light-ua2014', 6]] as const) {
      const c = lock(id, level);
      const b = c.spellBonuses?.find((x) => x.label === 'Radiant Soul');
      expect(b?.damage, id).toMatchObject({ ability: 'cha', types: ['radiant', 'fire'], once: true });
      expect(c.defenses.resistances).toContain('radiant');
      expect(feat(c, 'Searing Vengeance').roll?.kind).toBe('damage');
    }
    expect(expr(lock('celestial-2014', 14), 'Searing Vengeance')).toMatch(/^2d8\+/);
    const light = lock('undying-light-ua2014', 6);
    expect(roll(expr(light, 'Searing Vengeance')).total).toBe(10 + cha(light));
  });

  it('Undead (2014 and playtest): Form of Dread, Necrotic/Mortal Husk, Spirit Projection', () => {
    for (const [id, husk] of [['undead-2014', 'Necrotic Husk'], ['undead-ua2014', 'Mortal Husk']] as const) {
      const c = lock(id, 14);
      const dread = feat(c, 'Form of Dread');
      expect(dread.uses).toMatchObject({ max: pbOf(c), recharge: 'long' });
      expect(expr(c, 'Form of Dread')).toBe('1d10+14');
      expect(featureEffect(c, dread)?.notes).toEqual(['formOfDread']);
      expect(feat(c, husk).uses).toMatchObject({ max: 1, recharge: 'long' });
      expect(expr(c, husk)).toBe('2d10+14');
      expect(c.defenses.resistances).toContain('necrotic');
      const proj = turnOn(c, 'Spirit Projection');
      expect(proj.effects?.[0].resistances).toEqual(['bludgeoning', 'piercing', 'slashing']);
    }
  });

  it('Undying: Advantage on saves against disease; Defy Death and Indestructible Life roll', () => {
    const c = lock('undying', 14);
    expect(sumMods(c, 'save').reminders?.length ?? 0).toBeGreaterThan(0);
    expect(c.spells.some((s) => s.spellId === 'spare-the-dying')).toBe(true);
    expect(expr(c, 'Indestructible Life')).toBe('1d8+14');
    expect(feat(c, 'Indestructible Life').uses).toMatchObject({ max: 1, recharge: 'short' });
    expect(feat(c, 'Defy Death').uses).toMatchObject({ max: 1, recharge: 'long' });
  });

  it('Fathomless: tentacle 1d8 then 2d8 at 10; Guardian Coil; Grasping Tentacles casts Black Tentacles free once and gives level Temporary HP', () => {
    const c1 = lock('fathomless', 1);
    expect(expr(c1, 'Tentacle of the Deeps')).toBe('1d8');
    expect(feat(c1, 'Tentacle of the Deeps').uses).toMatchObject({ max: pbOf(c1), recharge: 'long' });
    const c10 = lock('fathomless', 10);
    expect(expr(c10, 'Tentacle of the Deeps')).toBe('2d8');
    expect(expr(c10, 'Guardian Coil')).toBe('2d8');
    expect(expr(lock('fathomless', 6), 'Guardian Coil')).toBe('1d8');
    expect(c10.defenses.resistances).toContain('cold');
    expect(expr(c10, 'Grasping Tentacles')).toBe('10');
    const bt = c10.spells.find((s) => s.spellId === 'black-tentacles')!;
    expect(castWays(c10, bt).some((w) => w.kind === 'free')).toBe(true);
  });

  it('Archfey (2014): Misty Escape turns you Invisible (the 2024 one has no effect); Fey Presence and Dark Delirium once per Short Rest', () => {
    const c = lock('archfey-2014', 14);
    expect(featureEffect(c, feat(c, 'Misty Escape'))?.notes).toEqual(['invisibleEnds']);
    expect(feat(c, 'Fey Presence').uses).toMatchObject({ max: 1, recharge: 'short' });
    expect(feat(c, 'Dark Delirium').uses).toMatchObject({ max: 1, recharge: 'short' });
    expect(c.defenses.conditionImmunities).toContain('charmed');
    const fey = lock('archfey', 6);
    expect(featureEffect(fey, feat(fey, 'Misty Escape'))).toBeUndefined();
  });

  it('Great Old One (2014): Entropic Ward once per Short Rest; Thought Shield resists Psychic', () => {
    const c = lock('great-old-one-2014', 10);
    expect(feat(c, 'Entropic Ward').uses).toMatchObject({ max: 1, recharge: 'short' });
    expect(c.defenses.resistances).toContain('psychic');
    expect(c.senses).toMatch(/Telepathy 30 ft/);
  });

  it("Sorcerer-King (playtest): Tyrant's Herald casts Command with its uses; Vindictive Rebuke deals level Psychic", () => {
    const c = lock('sorcerer-king', 10);
    const cmd = c.spells.find((s) => s.spellId === 'command' && s.cast?.featureId);
    expect(cmd).toBeDefined();
    expect(castWays(c, cmd!)[0]).toMatchObject({ kind: 'free' });
    expect(expr(c, 'Vindictive Rebuke')).toBe('10');
    expect(c.skills.intimidation).toBe(2);
  });

  it('Primordial (playtest): Primeval Protection resists the element from level 10; the node scales', () => {
    expect(lock('primordial', 9, ['fire']).defenses.resistances).not.toContain('acid');
    const earth = lock('primordial', 10, ['earth']);
    expect(earth.defenses.resistances).toContain('acid');
    expect(expr(earth, 'Elemental Node')).toBe('2d6');
    expect(expr(lock('primordial', 14, ['earth']), 'Elemental Node')).toBe('3d6');
  });

  it('Noble Genie (playtest): Elemental Resistance picks Acid, Cold, Fire or Lightning until a Long Rest', () => {
    const c = lock('noble-genie-ua2014', 6);
    const e = featureEffect(c, feat(c, 'Elemental Resistance'))!;
    expect(e.pickResistance).toEqual(['acid', 'cold', 'fire', 'lightning']);
    const on = pickEffectResistance(startEffect(c, e), e.id, 'cold');
    expect(on.effects?.[0].picked).toBe('cold');
    expect(rest(on).effects).toBeUndefined();
    expect(feat(lock('noble-genie-ua2014', 14), "Collector's Call").roll?.dice).toBe('8d6');
  });

  it('Raven Queen, Seeker, Lurker, Ghost in the Machine (playtest)', () => {
    const raven = lock('raven-queen-ua2014', 14);
    expect(sumMods(raven, 'deathSave').advantage).toBe(true);
    const fod = raven.spells.find((s) => s.spellId === 'finger-of-death')!;
    expect(castWays(raven, fod)[0]).toMatchObject({ kind: 'free' });
    const seeker = lock('seeker-ua2014', 10);
    expect(featureEffect(seeker, feat(seeker, 'Shielding Aurora'))?.resistances).toContain('force');
    expect(expr(seeker, 'Shielding Aurora')).toBe(`10+${cha(seeker)}`);
    expect(seeker.spells.some((s) => s.spellId === 'augury')).toBe(true);
    const lurker = lock('lurker-in-the-deep-ua2014', 14);
    expect(expr(lurker, 'Grasp of the Deep')).toBe('2d8');
    expect(expr(lurker, 'Devouring Maw')).toBe('3d6');
    expect(expr(lurker, 'Unleash the Depths')).toBe('6d10');
    expect(expr(lock('ghost-in-the-machine-ua2014', 14), 'Technovirus')).toBe('8d10');
  });
});
