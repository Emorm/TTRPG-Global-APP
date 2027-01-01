import { describe, expect, it, vi } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { hitExtras } from '../attacks';
import { applyBuild, applyStartingEquipment, buildLibrary, fillChoices, premadeBuild, refreshCharacter, setOptionalEnabled, setOptionalTaken, type Build } from '../builder';
import { castSpell, castWays } from '../casting';
import { primalCompanion } from '../companions';
import { featureEffect, spellEffect, startEffect } from '../effects';
import { featureSaveDc } from '../featureDc';
import { newCharacter } from '../factory';
import { WEAPON_ATTACK_PREFIX } from '../items';
import { sumMods } from '../modifiers';
import { damageReactions } from '../damageReactions';
import { attacksPerAction } from '../fighter';
import { dropsExhaustionOnShortRest, huntersMarkActive, huntersMarkDie, keepsConcentrationOnDamage, markCastTempHp, markHitExtras, markNotes, rangerAfterRoll, rangerAttackNotes, rangerClassLevel, rangerInitiativeNotes, rangerReport, sharesSpell } from '../ranger';
import { featureCost, slotCost, spendFeature } from '../resources';
import type { Attack, Character } from '../types';
import { pactSlots, spellSlots } from '../spellcasting';
import { shortRest, takeDamage } from '../vitals';

// Level 20 premade builds take a second or two each.
vi.setConfig({ testTimeout: 60000 });

const lib = buildLibrary(BUILT_IN_PACKS);
const premade = PREMADES.find((x) => x.id === 'ranger')!;

/** The Ranger premade (John Naga) with another class version, subclass, level and optional features. */
function ranger(level: number, opts: { classId?: string; sub?: string; optional?: boolean; decline?: string[]; multi?: { classId: string; level: number }[] } = {}): Character {
  const p = { ...premade, classId: opts.classId ?? 'ranger', subclassId: opts.sub ?? 'hunter' };
  let b: Build = premadeBuild(p, lib, level);
  if (opts.multi) b = fillChoices({ ...b, classes: [...b.classes, ...opts.multi] }, lib, p.prefer);
  b = setOptionalEnabled(b, !!opts.optional);
  for (const id of opts.decline ?? []) b = setOptionalTaken(b, id, false);
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: 'R', premade: p.id }), b, lib), lib);
}
const feat = (c: Character, name: string) => {
  const f = c.features.find((x) => x.name === name);
  if (!f) throw new Error(`${name} missing: ${c.features.map((x) => x.name).join(', ')}`);
  return f;
};
const has = (c: Character, name: string) => c.features.some((x) => x.name === name);
const weapon = (c: Character): Attack => c.attacks.find((a) => a.id.startsWith(WEAPON_ATTACK_PREFIX) && a.id !== `${WEAPON_ATTACK_PREFIX}unarmed`)!;
const markLines = (c: Character) => hitExtras(c, weapon(c)).filter((x) => x.name.startsWith("Hunter's Mark"));

/** Cast Hunter's Mark with a Favored Enemy use, as the Spells tab does (the effect comes with it). */
function mark(c: Character, concentrate = true): Character {
  const hm = c.spells.find((s) => s.spellId === 'hunters-mark')!;
  const way = castWays(c, hm).find((w) => w.kind === 'free')!;
  const res = castSpell(c, hm.id, way, { concentrate })!;
  const e = spellEffect(res.character, hm)!;
  return refreshCharacter(startEffect(res.character, concentrate ? e : { ...e, concentration: undefined, lasts: 'short' }), lib);
}

describe("Hunter's Mark", () => {
  it('adds one Force line only while it is on, and no untyped dice to the weapon row', () => {
    const c = ranger(5);
    expect(markLines(c)).toEqual([]);
    const marked = mark(c);
    expect(huntersMarkActive(marked)).toBe(true);
    expect(markLines(marked).map((x) => `${x.dice} ${x.label}`)).toEqual(['1d6 Force']);
    expect(weapon(marked).damage).toBe(weapon(c).damage);
    expect(feat(marked, 'Favored Enemy').uses?.used).toBe(1);
  });

  it('Favored Enemy (Remastered) cast without Concentration still marks, and keeps the old Concentration', () => {
    const c = { ...ranger(5, { optional: true }), concentration: { spellId: 'x', name: 'Bless' } };
    expect(has(c, 'Favored Enemy')).toBe(false);
    const marked = mark(c, false);
    expect(marked.concentration?.name).toBe('Bless');
    expect(markLines(marked)).toHaveLength(1);
    expect(feat(marked, 'Favored Enemy (Remastered)').uses?.used).toBe(1);
  });

  it('is a d10 with Foe Slayer (2024) and Master of the Hunt, not with the 2014 Foe Slayer', () => {
    expect(huntersMarkDie(ranger(19))).toBe('1d6');
    expect(markLines(mark(ranger(20))).map((x) => x.dice)).toEqual(['1d10']);
    const sax = ranger(20, { optional: true });
    expect(has(sax, 'Foe Slayer')).toBe(false);
    expect(markLines(mark(sax)).map((x) => x.dice)).toEqual(['1d10']);
    const old = ranger(20, { classId: 'ranger-2014', optional: true });
    expect(huntersMarkDie(old)).toBe('1d6');
    // The 2014 Foe Slayer adds the Wisdom modifier once per turn.
    const fs = hitExtras(old, weapon(old)).find((x) => x.name.startsWith('Foe Slayer'))!;
    expect(fs).toMatchObject({ oncePerTurn: true, dice: String(Math.max(1, Math.floor((old.abilities.wis - 10) / 2))) });
  });

  it('Relentless Hunter asks for no Concentration save on it; Resilient Hunter (in its place) does', () => {
    const c = mark(ranger(13));
    expect(keepsConcentrationOnDamage(c)).toBe(true);
    expect(takeDamage(c, 12).character.concentration?.checkDC).toBeUndefined();
    const sax = mark(ranger(13, { optional: true }));
    expect(has(sax, 'Relentless Hunter')).toBe(false);
    expect(takeDamage(sax, 12).character.concentration?.checkDC).toBe(10);
    // Other spells still need the save.
    const bless = { ...ranger(13), concentration: { spellId: 'b', name: 'Bless' } };
    expect(takeDamage(bless, 12).character.concentration?.checkDC).toBe(10);
  });

  it("Hunter's Rime gives Temporary Hit Points when it is cast", () => {
    const ww = ranger(5, { sub: 'winter-walker' });
    const hm = ww.spells.find((s) => s.spellId === 'hunters-mark')!;
    expect(markCastTempHp(ww, hm)).toEqual({ dice: '1d10+5', name: "Hunter's Rime" });
    expect(markCastTempHp(ww, { spellId: 'bless', name: 'Bless' })).toBeUndefined();
    expect(markCastTempHp(ranger(5), hm)).toBeUndefined();
  });
});

describe('rests', () => {
  const tired = (c: Character): Character => ({ ...c, exhaustion: 2, features: c.features.map((f) => (/^Favored Enemy/.test(f.name) && f.uses ? { ...f, uses: { ...f.uses, used: f.uses.max } } : f)) });
  const fe = (c: Character) => c.features.find((f) => /^Favored Enemy/.test(f.name))!.uses!;

  it('Tireless lowers Exhaustion on a Short Rest; the Remastered one also gives back a Favored Enemy use', () => {
    const official = shortRest(tired(ranger(10))).character;
    expect(official.exhaustion).toBe(1);
    expect(fe(official).used).toBe(fe(official).max);
    const sax = shortRest(tired(ranger(10, { optional: true }))).character;
    expect(sax.exhaustion).toBe(1);
    expect(fe(sax).used).toBe(fe(sax).max - 1);
    expect(shortRest(tired(ranger(9))).character.exhaustion).toBe(2);
    // Tasha's Deft Explorer: Tireless for the 2014 Ranger.
    expect(dropsExhaustionOnShortRest(ranger(10, { classId: 'ranger-2014', optional: true }))).toBe(true);
    expect(dropsExhaustionOnShortRest(ranger(10, { classId: 'ranger-2014' }))).toBe(false);
  });

  it('Dread Ambusher (Remastered) gives one use back on a Short Rest, the official one none', () => {
    const spend = (c: Character) => ({ ...c, features: c.features.map((f) => (f.name.startsWith('Dread Ambusher') && f.uses ? { ...f, uses: { ...f.uses, used: f.uses.max } } : f)) });
    const left = (c: Character) => { const u = c.features.find((f) => f.name.startsWith('Dread Ambusher'))!.uses!; return u.max - u.used; };
    expect(left(shortRest(spend(ranger(5, { sub: 'gloom-stalker' }))).character)).toBe(0);
    expect(left(shortRest(spend(ranger(5, { sub: 'gloom-stalker', optional: true }))).character)).toBe(1);
  });
});

describe('effects and costs', () => {
  it("Nature's Veil and Hide in Plain Sight (Remastered) make you Invisible; Hide in Plain Sight (2014) +10 Stealth", () => {
    const c = ranger(14);
    expect(featureEffect(c, feat(c, "Nature's Veil"))?.mods?.[0]).toMatchObject({ target: 'attack', advantage: true });
    const sax = ranger(14, { optional: true });
    expect(has(sax, "Nature's Veil")).toBe(false);
    expect(featureEffect(sax, feat(sax, 'Hide in Plain Sight'))?.notes).toEqual(['attackersDisadvantage']);
    const old = ranger(10, { classId: 'ranger-2014' });
    expect(featureEffect(old, feat(old, 'Hide in Plain Sight'))?.mods?.[0]).toMatchObject({ target: 'check', skill: 'stealth', value: 10 });
    const tasha = ranger(10, { classId: 'ranger-2014', optional: true });
    expect(has(tasha, 'Hide in Plain Sight')).toBe(false);
    expect(featureEffect(tasha, feat(tasha, "Nature's Veil"))?.mods?.[0]).toMatchObject({ advantage: true });
  });

  it('Wrath of the Wild spends a Favored Enemy use, official or Remastered, for +1 AC (+2 from level 11)', () => {
    for (const optional of [false, true]) {
      const c = ranger(5, { sub: 'hollow-warden', optional });
      const wrath = feat(c, 'Wrath of the Wild');
      expect(featureCost(c, wrath)?.owner.name, `optional ${optional}`).toBe(optional ? 'Favored Enemy (Remastered)' : 'Favored Enemy');
      const paid = spendFeature(c, wrath)!;
      expect(paid.features.find((f) => /^Favored Enemy/.test(f.name))!.uses!.used).toBe(1);
      expect(featureEffect(c, wrath)?.mods?.[0]).toMatchObject({ target: 'ac', value: 1 });
    }
    const c11 = ranger(11, { sub: 'hollow-warden' });
    expect(featureEffect(c11, feat(c11, 'Wrath of the Wild'))?.mods?.[0].value).toBe(2);
    expect(featureSaveDc(c11, feat(c11, 'Wrath of the Wild'))).toBeDefined();
  });

  it('Hungering Might adds WIS to CON saves; Ancient Might: immune to Exhaustion', () => {
    const c = ranger(15, { sub: 'hollow-warden' });
    const wis = Math.floor((c.abilities.wis - 10) / 2);
    expect(sumMods(c, 'save', { ability: 'con' }).flat).toBeGreaterThanOrEqual(Math.max(1, wis));
    expect(c.defenses.exhaustionImmune).toBe(true);
    expect(ranger(14, { sub: 'hollow-warden' }).defenses.exhaustionImmune).toBeFalsy();
  });

  it('Frozen Haunt is an effect, so its aura roll does not spend the once-a-day use', () => {
    const c = ranger(15, { sub: 'winter-walker' });
    expect(featureEffect(c, feat(c, 'Frozen Haunt'))?.notes).toEqual(['frozenHaunt']);
    expect(featureSaveDc(c, feat(c, 'Chilling Retribution'))).toBeDefined();
  });

  it('Beguiling Twist: Advantage against Charmed and Frightened, spell save DC; Beguiling Strikes (Remastered) rides on the hit', () => {
    const c = ranger(7, { sub: 'fey-wanderer' });
    const rem = sumMods(c, 'save', { ability: 'wis' }).reminders ?? [];
    expect(rem.filter((r) => r.vs === 'charmed' && r.advantage).length).toBeGreaterThanOrEqual(1);
    expect(rem.filter((r) => r.vs === 'frightened' && r.advantage).length).toBeGreaterThanOrEqual(1);
    expect(featureSaveDc(c, feat(c, 'Beguiling Twist'))).toBeDefined();
    const sax = ranger(7, { sub: 'fey-wanderer', optional: true });
    expect(has(sax, 'Dreadful Strikes')).toBe(false);
    const x = hitExtras(sax, weapon(sax)).find((h) => h.name.startsWith('Beguiling Strikes'))!;
    expect(x).toMatchObject({ oncePerTurn: true });
    expect(x.rider).toMatch(/^DC \d+ WIS save/);
  });

  it("Stalker's Flurry (official and Remastered) uses the spell save DC", () => {
    for (const optional of [false, true]) {
      const c = ranger(11, { sub: 'gloom-stalker', optional });
      const f = c.features.find((x) => x.name.startsWith("Stalker's Flurry"))!;
      expect(featureSaveDc(c, f), `optional ${optional}`).toBeDefined();
    }
  });

  it('Soul Fragments cast Feather Fall and Jump; Illidari Knowledge casts Counterspell for two', () => {
    const c = ranger(11, { sub: 'demon-hunter' });
    const frags = feat(c, 'Soul Fragments');
    const ff = c.spells.find((s) => s.spellId === 'feather-fall')!;
    expect(castWays(c, ff).map((w) => w.kind)).toEqual(['free']);
    const cast = castSpell(c, ff.id, castWays(c, ff)[0])!;
    expect(cast.character.features.find((f) => f.id === frags.id)!.uses!.used).toBe(1);
    const cs = c.spells.find((s) => s.spellId === 'counterspell')!;
    const way = castWays(c, cs).find((w) => w.kind === 'free')!;
    expect(way).toMatchObject({ left: Math.floor(frags.uses!.max / 2) });
    expect(castSpell(c, cs.id, way)!.character.features.find((f) => f.id === frags.id)!.uses!.used).toBe(2);
    expect(featureSaveDc(c, frags)).toBeDefined();
  });

  it('Primeval Awareness (2014) is paid with a spell slot', () => {
    const c = ranger(3, { classId: 'ranger-2014' });
    expect(slotCost(feat(c, 'Primeval Awareness'))).toBe(1);
  });

  it('attack reminders: Master of the Hunt and Horde Breaker', () => {
    expect(rangerAttackNotes(ranger(20, { optional: true }))).toContain('masterOfTheHunt');
    expect(rangerAttackNotes(ranger(20))).not.toContain('masterOfTheHunt');
    const hb = refreshCharacter(
      applyStartingEquipment(newCharacter({ name: 'H' }), setOptionalEnabled(fillChoices(premadeBuild({ ...premade, prefer: ['horde-breaker', ...premade.prefer] }, lib, 3), lib, ['horde-breaker']), false), lib),
      lib,
    );
    expect(rangerAttackNotes(hb)).toEqual(['hordeBreaker']);
  });
});

describe('optional features switched on and off', () => {
  const official = ['favored-enemy', 'roving', 'tireless', 'relentless-hunter', 'natures-veil', 'foe-slayer'];
  const keyIds = (c: Character) => c.features.map((f) => f.id);

  it('every 2024 subclass, every level: no feature twice, one Favored Enemy, replacements exact', () => {
    const subs = Object.values(lib.subclasses).filter((s) => s.classId === 'ranger' && !/2014/.test(s.source));
    expect(subs.map((s) => s.id).sort()).toEqual(['beast-master', 'demon-hunter', 'fey-wanderer', 'gloom-stalker', 'hollow-warden', 'hunter', 'winter-walker']);
    for (const sub of subs) {
      // The picks of a level 20 build; lower levels keep only the ones they reach.
      const b20 = premadeBuild({ ...premade, subclassId: sub.id }, lib, 20);
      for (const level of [1, 3, 5, 6, 10, 11, 13, 14, 17, 20]) {
        for (const optional of [false, true]) {
          const b = setOptionalEnabled({ ...b20, classes: [{ classId: 'ranger', level, subclassId: level >= 3 ? sub.id : undefined }] }, optional);
          const c = applyBuild(newCharacter({ name: 'R' }), b, lib);
          const tag = `${sub.id} ${level} ${optional}`;
          const keys = keyIds(c);
          expect(new Set(keys).size, tag).toBe(keys.length);
          expect(c.features.filter((f) => /^Favored Enemy/.test(f.name) && f.uses), tag).toHaveLength(1);
          const classKeys = c.features.filter((f) => f.id.startsWith('b:c:ranger/')).map((f) => f.id.slice(2));
          for (const id of official) expect(classKeys.includes(`c:ranger/${id}`), `${tag} ${id}`).toBe(optional ? false : (lib.classes.ranger.features.find((f) => f.id === id)?.level ?? 99) <= level);
          // Hunter's Mark stays castable for free.
          const hm = c.spells.filter((s) => s.spellId === 'hunters-mark');
          expect(hm, tag).toHaveLength(1);
          expect(castWays(c, hm[0]).some((w) => w.kind === 'free'), tag).toBe(true);
          for (const f of c.features) expect(f.uses?.max ?? 1, `${tag} ${f.name}`).toBeGreaterThanOrEqual(1);
        }
      }
    }
  }, 120000);

  it('declining one Remastered feature brings the official one back, and only that one', () => {
    const c = ranger(14, { optional: true, decline: ['sax-hide-in-plain-sight', 'sax-favored-enemy'] });
    expect(has(c, "Nature's Veil")).toBe(true);
    expect(has(c, 'Hide in Plain Sight')).toBe(false);
    expect(has(c, 'Favored Enemy')).toBe(true);
    expect(has(c, 'Favored Enemy (Remastered)')).toBe(false);
    expect(has(c, 'Keen Rover')).toBe(true);
    expect(has(c, 'Roving')).toBe(false);
    expect(markLines(mark(c))).toHaveLength(1);
  });

  it("the 2014 Ranger with Tasha's options: Favored Foe and Deft Explorer in place of the old features, no Remastered ones", () => {
    const off = ranger(10, { classId: 'ranger-2014' });
    const on = ranger(10, { classId: 'ranger-2014', optional: true });
    expect(has(off, 'Natural Explorer')).toBe(true);
    expect(has(on, 'Natural Explorer')).toBe(false);
    expect(on.features.filter((f) => f.name === 'Favored Enemy')).toHaveLength(0);
    expect(has(on, 'Favored Foe')).toBe(true);
    expect(on.features.some((f) => /Remastered|Keen Rover/.test(f.name))).toBe(false);
    expect(hitExtras(on, weapon(on)).filter((x) => x.name === 'Favored Foe')).toHaveLength(1);
  });

  it('Remastered subclass features follow their subclass only', () => {
    const gloom = ranger(11, { sub: 'gloom-stalker', optional: true });
    expect(gloom.features.filter((f) => f.name.startsWith('Dread Ambusher'))).toHaveLength(1);
    expect(has(gloom, 'Dread Ambusher (Remastered)')).toBe(true);
    const spells = gloom.spells.map((s) => s.spellId);
    expect(spells).toEqual(expect.arrayContaining(['bane', 'disguise-self', 'darkness', 'rope-trick', 'fear', 'hunger-of-hadar']));
    expect(ranger(11, { sub: 'hunter', optional: true }).spells.some((s) => s.spellId === 'bane')).toBe(false);
  });
});

describe('Beast Master', () => {
  it('the Primal Companion learns Exceptional Training at 7 and Bestial Fury at 11', () => {
    const names = (c: Character) => primalCompanion(c, 'land').traits?.map((x) => x.name) ?? [];
    expect(names(ranger(5, { sub: 'beast-master' }))).not.toContain('Exceptional Training');
    expect(names(ranger(7, { sub: 'beast-master' }))).toContain('Exceptional Training');
    const c = ranger(11, { sub: 'beast-master' });
    expect(names(c)).toEqual(expect.arrayContaining(['Exceptional Training', 'Bestial Fury']));
    expect(primalCompanion(ranger(20, { sub: 'beast-master' }), 'sky').traits?.find((x) => x.name === 'Bestial Fury')?.text).toMatch(/1d10 Force/);
  });
});

describe('multiclass', () => {
  it('Ranger features scale with the Ranger level, not the character level', () => {
    const c = ranger(10, { sub: 'hollow-warden', optional: true, multi: [{ classId: 'fighter', level: 3 }] });
    expect(c.level).toBe(13);
    expect(rangerClassLevel(c)).toBe(10);
    expect(featureEffect(c, feat(c, 'Wrath of the Wild'))?.mods?.[0].value).toBe(1);
    expect(feat(c, 'Tireless (Remastered)').roll?.dice).toBe('10');
    expect(has(c, 'Resilient Hunter')).toBe(false);
    expect(feat(c, 'Favored Enemy (Remastered)').uses?.max).toBe(4);
  });
});

describe('leftovers that now do something', () => {
  it('Soul Fragments: WIS uses, +1 at 13 and +2 at 17', () => {
    const at = (l: number) => feat(ranger(l, { sub: 'demon-hunter' }), 'Soul Fragments').uses!.max;
    // The premade raises WIS at 12 and 16, so compare with the level before.
    expect(at(13)).toBe(at(12) + 1);
    expect(at(17)).toBe(at(16) + 1);
  });

  it('Throw Glaive: one fragment for the free cast, slots still work, the spell once', () => {
    const c = ranger(11, { sub: 'demon-hunter' });
    const frags = feat(c, 'Soul Fragments');
    const tg = c.spells.filter((s) => s.spellId === 'throw-glaive');
    expect(tg).toHaveLength(1);
    const ways = castWays(c, tg[0]);
    expect(ways.some((w) => w.kind !== 'free')).toBe(true);
    const free = ways.find((w) => w.kind === 'free')!;
    expect(castSpell(c, tg[0].id, free)!.character.features.find((f) => f.id === frags.id)!.uses!.used).toBe(1);
  });

  it('Ancient Might adds WIS on a hit against the Frightened without spending Undying', () => {
    const c = ranger(17, { sub: 'hollow-warden' });
    const line = hitExtras(c, weapon(c)).find((x) => x.name.startsWith('Ancient Might'));
    expect(line).toBeDefined();
    expect(feat(c, 'Ancient Might').uses).toBeUndefined();
    expect(feat(c, 'Ancient Might: Undying').uses?.max).toBe(1);
  });

  it('Iron Mind gives INT or CHA saves when WIS saves are already held', () => {
    // Ranger saves are STR and DEX, so Iron Mind (7) gives WIS.
    expect(ranger(6, { sub: 'gloom-stalker' }).savingThrows).not.toContain('wis');
    expect(ranger(7, { sub: 'gloom-stalker' }).savingThrows).toContain('wis');
    // A Druid first: WIS and INT saves from the Druid, so Iron Mind gives CHA.
    const p = { ...premade, classId: 'druid', subclassId: undefined as unknown as string };
    let b = premadeBuild(p, lib, 1);
    b = fillChoices({ ...b, classes: [...b.classes, { classId: 'ranger', level: 7, subclassId: 'gloom-stalker' }] }, lib, premade.prefer);
    const d = refreshCharacter(applyStartingEquipment(newCharacter({ name: 'D' }), b, lib), lib);
    expect(d.savingThrows).toEqual(expect.arrayContaining(['wis', 'int', 'cha']));
  });

  it('the 2014 Favored Enemy and Natural Explorer give Advantage reminders', () => {
    const c = ranger(6, { classId: 'ranger-2014' });
    const vs = (c.mods ?? []).map((m) => m.vs);
    expect(vs).toContain('favoredEnemy');
    expect(vs).toContain('favoredTerrain');
  });

  it("Hunter's Lore note and Superior Hunter's Prey line ride on Hunter's Mark", () => {
    const c = ranger(11);
    expect(markNotes(c)).toContain('huntersLore');
    expect(markHitExtras(c)).toEqual([]);
    const marked = mark(c);
    expect(markHitExtras(marked).map((x) => `${x.name} ${x.dice} ${x.label}`)).toEqual(["Superior Hunter's Prey (another creature) 1d6 Force"]);
  });

  it('after-roll and initiative reminders', () => {
    expect(rangerAfterRoll(ranger(11, { sub: 'hollow-warden' }), 'hit')).toContain('rotAndViolence');
    expect(rangerAfterRoll(ranger(11, { sub: 'gloom-stalker-2014', classId: 'ranger-2014' }), 'miss')).toContain('stalkersFlurry');
    expect(rangerInitiativeNotes(ranger(3, { sub: 'gloom-stalker' }))).toEqual(['dreadAmbusher']);
    expect(rangerInitiativeNotes(ranger(3, { sub: 'gloom-stalker-2014', classId: 'ranger-2014' }))).toContain('dreadAmbusherAttack');
    expect(sharesSpell(ranger(15, { sub: 'beast-master' }), { range: 'Self' })).toBe(true);
    expect(sharesSpell(ranger(14, { sub: 'beast-master' }), { range: 'Self' })).toBe(false);
  });

  it('table choices become buttons: Shadowy Dodge, Vanish, Beast Master command', () => {
    const gs = ranger(15, { sub: 'gloom-stalker' });
    expect(rangerReport(gs, feat(gs, 'Shadowy Dodge'))?.key).toBe('shadowyDodge');
    const old = ranger(14, { classId: 'ranger-2014' });
    expect(rangerReport(old, feat(old, 'Vanish'))).toMatchObject({ key: 'vanish', test: { skill: 'stealth' } });
    const bm = ranger(3, { sub: 'beast-master', optional: true });
    expect(rangerReport(bm, feat(bm, "Beast Master's Command"))).toMatchObject({ key: 'beastMastersCommand', companion: true });
  });
});

describe('2014 and playtest subclasses', () => {
  it('Bond of Fang and Scale is an effect; Guardian Soul brings its later features along', () => {
    const c = ranger(15, { classId: 'ranger-2014', sub: 'drakewarden' });
    const bond = featureEffect(c, feat(c, 'Bond of Fang and Scale'));
    expect(bond).toBeDefined();
    const g = ranger(15, { classId: 'ranger-2014', sub: 'primeval-guardian-ua2014' });
    const soul = featureEffect(g, feat(g, 'Guardian Soul'))!;
    expect(soul.notes).toEqual(expect.arrayContaining(['guardianSoul', 'rootedDefense', 'guardianAura']));
  });

  it('Mighty Swarm makes the swarm a d8; playtest dice ride on hits', () => {
    const lineOf = (c: Character, name: string) => hitExtras(c, weapon(c)).find((x) => x.name.startsWith(name));
    expect(lineOf(ranger(10, { classId: 'ranger-2014', sub: 'swarmkeeper' }), 'Gathered Swarm')?.dice).toBe('1d6');
    expect(lineOf(ranger(11, { classId: 'ranger-2014', sub: 'swarmkeeper' }), 'Gathered Swarm')?.dice).toBe('1d8');
    expect(lineOf(ranger(3, { classId: 'ranger-2014', sub: 'monster-slayer-ua2014' }), "Slayer's Eye")?.dice).toBe('1d6');
  });

  it('Spectral Defense, Swarming Dispersal and Perfected Bond are damage reactions', () => {
    const names = (c: Character) => damageReactions(c).map((r) => r.name);
    expect(names(ranger(15, { classId: 'ranger-2014', sub: 'horizon-walker' }))).toContain('Spectral Defense');
    expect(names(ranger(15, { classId: 'ranger-2014', sub: 'swarmkeeper' }))).toContain('Swarming Dispersal');
    expect(names(ranger(15, { classId: 'ranger-2014', sub: 'drakewarden-ua2014' }))).toContain('Perfected Bond');
  });

  it('every 2014 and playtest subclass at 20: no feature twice, nothing throws', () => {
    for (const s of Object.values(lib.subclasses).filter((x) => /ranger/.test(x.classId) && /2014/.test(x.source))) {
      const c = ranger(20, { classId: s.classId, sub: s.id });
      const ids = c.features.map((f) => f.id);
      expect(new Set(ids).size, s.id).toBe(ids.length);
      for (const f of c.features) {
        featureEffect(c, f);
        rangerReport(c, f);
        featureCost(c, f);
      }
    }
  }, 120000);
});

describe('common multiclasses', () => {
  const casting = (c: Character) => ({ slots: spellSlots(c), pact: pactSlots(c) });
  const freeMark = (c: Character) => {
    const hm = c.spells.filter((s) => s.spellId === 'hunters-mark');
    expect(hm).toHaveLength(1);
    const ways = castWays(c, hm[0]);
    expect(ways.some((w) => w.kind === 'free')).toBe(true);
    expect(ways.some((w) => w.kind !== 'free')).toBe(true);
  };
  const noTwice = (c: Character) => {
    const ids = c.features.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  };

  it('Ranger/Rogue: Sneak Attack and Hunter\'s Mark on the same hit, Dread Ambusher, one Evasion switch', () => {
    for (const optional of [false, true]) {
      const c = ranger(5, { sub: 'gloom-stalker', optional, multi: [{ classId: 'rogue', level: 7 }] });
      noTwice(c);
      freeMark(c);
      const names = hitExtras(mark(c), weapon(c)).map((x) => x.name);
      expect(names.some((n) => /Sneak Attack/.test(n))).toBe(true);
      expect(names.some((n) => n.startsWith("Hunter's Mark"))).toBe(true);
      expect(rangerInitiativeNotes(c)).toHaveLength(1);
      expect(rangerClassLevel(c)).toBe(5);
      expect(damageReactions(c).filter((r) => r.name === 'Evasion')).toHaveLength(2);
    }
  });

  it('Ranger/Fighter: Extra Attack does not stack', () => {
    const c = ranger(5, { multi: [{ classId: 'fighter', level: 5 }] });
    noTwice(c);
    expect(attacksPerAction(c)).toBe(2);
    freeMark(c);
  });

  it('Ranger/Druid and Ranger/Cleric: multiclass slots, separate spell lists', () => {
    const d = ranger(5, { optional: true, multi: [{ classId: 'druid', level: 4 }] });
    noTwice(d);
    expect(casting(d).slots).toEqual([4, 3, 3, 1]);
    expect(d.spells.some((s) => s.classId === 'druid')).toBe(true);
    expect(d.spells.some((s) => s.classId === 'ranger')).toBe(true);
    freeMark(d);
    const cl = ranger(5, { multi: [{ classId: 'cleric', level: 3 }] });
    expect(casting(cl).slots).toEqual([4, 3, 3]);
    freeMark(cl);
  });

  it('Ranger/Warlock: Pact slots apart from the Ranger slots', () => {
    const c = ranger(5, { optional: true, multi: [{ classId: 'warlock', level: 3 }] });
    noTwice(c);
    expect(casting(c)).toEqual({ slots: [4, 2], pact: { count: 2, level: 2 } });
    freeMark(c);
  });

  it('Ranger/Paladin: half plus half', () => {
    const c = ranger(6, { multi: [{ classId: 'paladin', level: 6 }] });
    noTwice(c);
    expect(casting(c).slots).toEqual([4, 3, 3]);
    expect(attacksPerAction(c)).toBe(2);
    freeMark(c);
  });
});
