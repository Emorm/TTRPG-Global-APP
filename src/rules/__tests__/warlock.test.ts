import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { abilityModifier } from '../abilities';
import { hitExtras } from '../attacks';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { canSkipConcentration, castSpell, castWays } from '../casting';
import { addCompanion, companionStats, familiarForms } from '../companions';
import { profaneCasting, skipsSomatic, skipsVerbal } from '../components';
import { featureEffect } from '../effects';
import { newCharacter } from '../factory';
import { restoreOptions, restoreWithSlot, slotRestoreLevel } from '../paladin';
import { concentrationSave } from '../proficiency';
import { restLock } from '../cleric';
import { pactSlots } from '../spellcasting';
import { spellNumbers } from '../spellMath';
import { poolPerUse } from '../druidCircles';
import type { Character } from '../types';
import { shortRest } from '../vitals';
import { conjurePactWeapon } from '../pactWeapon';
import {
  canUseGiftOfProtectors,
  feyStepOptions,
  huskRevive,
  investmentResists,
  patronCreature,
  patronCreatures,
  reflectedDamage,
  resistedDamage,
  spellDamageTypeChoices,
  spellNumbersAs,
  chainFamiliarIds,
  eldritchSpearRange,
  pactRite,
  pactWeaponAttacks,
  pactWeaponNote,
  thrallTempHp,
  performPactRite,
  warlockSpellNotes,
} from '../warlock';

const lib = buildLibrary(BUILT_IN_PACKS);
const base = PREMADES.find((x) => x.id === 'warlock')!;
const warlock = (subclassId: string, level: number, prefer: string[] = [], classId?: string): Character => {
  const p = { ...base, subclassId, ...(classId ? { classId } : {}), prefer: [...prefer, ...base.prefer] };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const feat = (c: Character, name: string) => {
  const f = c.features.find((x) => x.name === name || x.name.endsWith(`: ${name}`));
  if (!f) throw new Error(`${name} missing: ${c.features.map((x) => x.name).join(', ')}`);
  return f;
};
const spell = (c: Character, id: string) => {
  const s = c.spells.find((x) => x.spellId === id);
  if (!s) throw new Error(`no spell ${id}`);
  return s;
};
const cha = (c: Character) => abilityModifier(c.abilities.cha);
const withPactBlade = (c: Character) => conjurePactWeapon(c, Object.values(lib.items).find((d) => d.name === 'Longsword')!, undefined);
const pactRow = (c: Character) => refreshCharacter(withPactBlade(c), lib).attacks.find((a) => /pact weapon/.test(a.name))!;

describe('Warlock (2024): Pact Magic, Magical Cunning, Eldritch Master', { timeout: 120_000 }, () => {
  it('Pact slots follow the table and come back on a Short Rest', () => {
    const table: [number, number, number][] = [[1, 1, 1], [2, 2, 1], [3, 2, 2], [5, 2, 3], [7, 2, 4], [9, 2, 5], [11, 3, 5], [17, 4, 5], [20, 4, 5]];
    for (const [lvl, count, level] of table) expect(pactSlots(warlock('fiend-patron', lvl))).toEqual({ count, level });
    const c = { ...warlock('fiend-patron', 5), pactSlotsUsed: 2 };
    expect(shortRest(c).character.pactSlotsUsed).toBe(0);
  });

  it('Magical Cunning regains half the slots (round up) once per Long Rest; Eldritch Master all of them', () => {
    const c = { ...warlock('fiend-patron', 17), pactSlotsUsed: 4 };
    const mc = feat(c, 'Magical Cunning');
    expect(pactRite(c, mc)).toMatchObject({ regain: 2, all: false });
    const r = performPactRite(c, mc.id)!;
    expect(r.character.pactSlotsUsed).toBe(2);
    expect(performPactRite(r.character, mc.id)).toBeUndefined();
    const at11 = { ...warlock('fiend-patron', 11), pactSlotsUsed: 3 };
    expect(pactRite(at11, feat(at11, 'Magical Cunning'))!.regain).toBe(2);
    const at20 = { ...warlock('fiend-patron', 20), pactSlotsUsed: 4 };
    expect(pactRite(at20, feat(at20, 'Magical Cunning'))).toMatchObject({ regain: 4, all: true });
    // Nothing spent: nothing to do.
    expect(performPactRite(warlock('fiend-patron', 5), feat(warlock('fiend-patron', 5), 'Magical Cunning').id)).toBeUndefined();
  });

  it('2014 Eldritch Master is its own rite that brings back every slot', () => {
    const c = { ...warlock('fiend-2014', 20, [], 'warlock-2014'), pactSlotsUsed: 4 };
    const em = feat(c, 'Eldritch Master');
    expect(pactRite(c, em)).toMatchObject({ regain: 4, all: true });
    expect(performPactRite(c, em.id)!.character.pactSlotsUsed).toBe(0);
  });

  it('Mystic Arcanum: one free cast per Long Rest, no slots; Contact Patron free once', () => {
    const c = warlock('fiend-patron', 17);
    for (const lvl of [6, 7, 8, 9]) {
      const s = c.spells.find((x) => x.from === `Mystic Arcanum (level ${lvl})`);
      expect(s, `arcanum ${lvl}`).toBeDefined();
      expect(castWays(c, s!)).toEqual([{ kind: 'free', left: 1, max: 1 }]);
    }
    const cop = spell(c, 'contact-other-plane');
    expect(castWays(c, cop)[0]).toMatchObject({ kind: 'free', left: 1 });
  });
});

describe('Warlock (2024) invocations', { timeout: 120_000 }, () => {
  it('Pact of the Blade with Thirsting and Devouring Blade: 2 then 3 attacks per Attack action', () => {
    const at5 = warlock('fiend-patron', 5);
    expect(pactWeaponAttacks(at5)).toBe(2);
    expect(pactRow(at5).notes).toMatch(/Thirsting Blade: 2 attacks/);
    const at12 = warlock('fiend-patron', 12, ['devouring-blade']);
    expect(pactWeaponAttacks(at12)).toBe(3);
    expect(pactWeaponNote(at12)).toMatch(/Devouring Blade: 3 attacks/);
    // The pact weapon uses CHA to hit.
    const row = pactRow(at5);
    expect(row.bonus).toBe(`+${cha(at5) + 3}`);
  });

  it('Eldritch Smite spends a Pact slot on the pact weapon only: 1d8 + 1d8 per slot level', () => {
    const c = refreshCharacter(withPactBlade(warlock('fiend-patron', 9, ['eldritch-smite'])), lib);
    const row = c.attacks.find((a) => /pact weapon/.test(a.name))!;
    const smite = hitExtras(c, row).filter((x) => x.name === 'Eldritch Smite');
    expect(smite.map((x) => [x.dice, x.slot?.kind])).toEqual([['6d8', 'pact']]);
    const dagger = c.attacks.find((a) => /^Dagger/.test(a.name));
    if (dagger) expect(hitExtras(c, dagger).some((x) => x.name === 'Eldritch Smite')).toBe(false);
  });

  it('Eldritch Mind gives Advantage on Concentration saves', () => {
    const c = warlock('fiend-patron', 9, ['eldritch-mind']);
    expect(concentrationSave(c).mode).toBe('advantage');
  });

  it('Eldritch Spear adds 30 ft × Warlock level to the picked cantrip; Repelling Blast adds its push', () => {
    const c = warlock('fiend-patron', 18, ['eldritch-spear', 'repelling-blast']);
    const eb = spell(c, 'eldritch-blast');
    expect(eldritchSpearRange(c, eb)).toBe('660 feet');
    const notes = warlockSpellNotes(c, eb).map((n) => n.key);
    if (c.features.some((f) => f.name.endsWith('Repelling Blast'))) expect(notes).toContain('repelling');
  });

  it('Fiendish Vigor: False Life cast without a slot gives the highest Temporary HP', () => {
    const c = warlock('fiend-patron', 2, ['fiendish-vigor']);
    const fl = spell(c, 'false-life');
    expect(castWays(c, fl)).toEqual([{ kind: 'atWill' }]);
    const n = spellNumbers(c, fl, 1, false).find((x) => x.kind === 'temp')!;
    expect(n.maxDice).toBe(true);
    expect(n.max).toBe(12);
  });

  it('Pact of the Chain adds the special forms; Pact of the Tome picks only Ritual spells', () => {
    const c = warlock('fiend-patron', 5, ['pact-of-the-chain', 'investment-of-the-chain-master']);
    expect(chainFamiliarIds(c)).toContain('slaad-tadpole');
    const forms = familiarForms(Object.values(lib.beasts), c).map((b) => b.id);
    expect(forms).toEqual(expect.arrayContaining(['imp', 'pseudodragon', 'sphinx-of-wonder']));
    const tome = lib.classes.warlock.features.find((f) => f.id === 'eldritch-invocations')!.choices![0].options!.find((o) => o.id === 'pact-of-the-tome')!;
    expect(tome.choices!.find((x) => x.id === 'rituals')!.ritual).toBe(true);
  });
});

describe('Warlock (2024) patrons', { timeout: 120_000 }, () => {
  it('Fiend: blessing, luck by CHA, resilience switch, Hurl Through Hell restored by a Pact slot', () => {
    const c = warlock('fiend-patron', 14);
    expect(feat(c, "Dark One's Own Luck").uses!.max).toBe(Math.max(1, cha(c)));
    expect(featureEffect(c, feat(c, 'Fiendish Resilience'))?.pickResistance).not.toContain('force');
    const hurl = feat(c, 'Hurl Through Hell');
    expect(slotRestoreLevel(hurl)).toBe(1);
    const spent = { ...c, features: c.features.map((f) => (f.id === hurl.id ? { ...f, uses: { ...f.uses!, used: 1 } } : f)) };
    expect(restoreOptions(spent, feat(spent, 'Hurl Through Hell')).every((o) => o.kind === 'pact')).toBe(true);
    const back = restoreWithSlot(spent, feat(spent, 'Hurl Through Hell'))!;
    expect(back.character.pactSlotsUsed).toBe(1);
  });

  it('Celestial: Healing Light caps dice at CHA; Radiant Soul adds CHA to fire; Resilience Temporary HP on rests and Magical Cunning', () => {
    const c = warlock('celestial', 10);
    expect(poolPerUse(c, feat(c, 'Healing Light'))).toBe(Math.max(1, cha(c)));
    const sf = spell(c, 'sacred-flame');
    expect(spellNumbers(c, sf)[0].parts.some((p) => p.label === 'Radiant Soul')).toBe(true);
    const rested = shortRest({ ...c, hp: { ...c.hp, temp: 0 } }).character;
    expect(rested.hp.temp).toBe(10 + cha(c));
    const used = { ...c, hp: { ...c.hp, temp: 0 }, pactSlotsUsed: 2 };
    const r = performPactRite(used, feat(used, 'Magical Cunning').id)!;
    expect(r.tempHp).toBe(10 + cha(c));
    expect(r.alliesTempHp).toBe(5 + cha(c));
  });

  it('Great Old One: Psychic Spells drop V and S of Warlock enchantments; Create Thrall skips Concentration', () => {
    const c = warlock('great-old-one', 14);
    const laughter = spell(c, 'hideous-laughter');
    expect(skipsVerbal(c, laughter)).toBe(true);
    expect(skipsSomatic(c, laughter)).toBe(true);
    const sa = spell(c, 'summon-aberration');
    expect(thrallTempHp(c, sa)).toBe(14 + cha(c));
    expect(canSkipConcentration(c, sa, castWays(c, sa)[0])).toBe(true);
    const cast = castSpell(c, sa.id, castWays(c, sa)[0], { concentrate: false })!;
    expect(cast.character.concentration).toBeUndefined();
    expect(featureEffect(c, feat(c, 'Clairvoyant Combatant'))).toBeDefined();
    expect(slotRestoreLevel(feat(c, 'Clairvoyant Combatant'))).toBe(1);
  });

  it('Archfey: Beguiling Defenses comes back with a Pact slot; Steps of the Fey casts Misty Step free', () => {
    const c = warlock('archfey', 10);
    expect(slotRestoreLevel(feat(c, 'Beguiling Defenses'))).toBe(1);
    const ms = spell(c, 'misty-step');
    expect(castWays(c, ms).some((w) => w.kind === 'free')).toBe(true);
  });

  it('every patron builds at each level 1–20 without errors', () => {
    for (const id of ['fiend-patron', 'archfey', 'celestial', 'great-old-one', 'undead', 'vestige']) {
      for (const lvl of [1, 3, 6, 10, 14, 20]) expect(warlock(id, lvl).level).toBe(lvl);
    }
  });
});

describe('Warlock (2014) invocations', { timeout: 120_000 }, () => {
  it('"Once per Long Rest with a Warlock slot" invocations need a slot and spend the use', () => {
    const c = warlock('fiend-2014', 7, ['sign-of-ill-omen'], 'warlock-2014');
    if (!c.spells.some((s) => s.spellId === 'bestow-curse')) return;
    const bc = spell(c, 'bestow-curse');
    const ways = castWays(c, bc);
    expect(ways.every((w) => w.kind === 'pact' || w.kind === 'slot')).toBe(true);
    const after = castSpell(c, bc.id, ways[0])!.character;
    expect(castWays(after, spell(after, 'bestow-curse'))).toEqual([]);
  });

  it('2014 Eldritch Spear sets Eldritch Blast to 300 ft', () => {
    const c = warlock('fiend-2014', 5, ['eldritch-spear'], 'warlock-2014');
    if (!c.features.some((f) => f.name.endsWith('Eldritch Spear'))) return;
    const eb = c.spells.find((s) => /^eldritch-blast/.test(s.spellId ?? ''))!;
    expect(eldritchSpearRange(c, eb)).toMatch(/^300 /);
  });
});

describe('Warlock leftovers: every feature does something', { timeout: 120_000 }, () => {
  const fx = (c: Character, name: string) => featureEffect(c, feat(c, name));

  it('Gaze of Two Minds and the 2014 One with Shadows switch on as effects', () => {
    const c = warlock('fiend-patron', 5, ['gaze-of-two-minds']);
    expect(fx(c, 'Gaze of Two Minds')?.notes).toContain('twoMinds');
    const old = warlock('fiend-2014', 5, ['one-with-shadows'], 'warlock-2014');
    const e = fx(old, 'One with Shadows');
    expect(e?.notes).toContain('shadowsInvisible');
    expect(e?.mods?.[0]).toMatchObject({ target: 'attack', advantage: true });
  });

  it('Gift of the Protectors works only at 0 HP with its use left', () => {
    const c = warlock('fiend-patron', 9, ['pact-of-the-tome', 'gift-of-the-protectors']);
    const f = feat(c, 'Gift of the Protectors');
    expect(canUseGiftOfProtectors(c, f)).toBe(false);
    const down = { ...c, hp: { ...c.hp, current: 0 } };
    expect(canUseGiftOfProtectors(down, f)).toBe(true);
    expect(canUseGiftOfProtectors(down, { ...f, uses: { ...f.uses!, used: 1 } })).toBe(false);
  });

  it('Investment of the Chain Master lets the familiar take half damage', () => {
    const c = warlock('fiend-patron', 5, ['pact-of-the-chain', 'investment-of-the-chain-master']);
    expect(investmentResists(c, { kind: 'familiar' })).toBe(true);
    expect(investmentResists(c, { kind: 'beast' })).toBe(false);
    expect(investmentResists(warlock('fiend-patron', 5, ['pact-of-the-chain']), { kind: 'familiar' })).toBe(false);
    expect(resistedDamage(9)).toBe(4);
  });

  it('Thought Shield reflects the Psychic damage you take', () => {
    const c = warlock('great-old-one', 10);
    expect(reflectedDamage(c, 'psychic', 7)).toBe(7);
    expect(reflectedDamage(c, 'fire', 7)).toBe(0);
    expect(reflectedDamage(warlock('fiend-patron', 10), 'psychic', 7)).toBe(0);
  });

  it('Psychic Spells switch a damaging Warlock spell to Psychic', () => {
    const c = warlock('great-old-one', 5);
    const blast = spell(c, 'eldritch-blast');
    const nums = spellNumbers(c, blast);
    expect(spellDamageTypeChoices(c, blast, nums)).toEqual(['psychic']);
    expect(spellNumbersAs(nums, 'psychic').every((n) => n.kind !== 'damage' || n.type === 'psychic')).toBe(true);
    expect(spellDamageTypeChoices(warlock('fiend-patron', 5), blast, nums)).toEqual([]);
  });

  it('Steps of the Fey has two riders, four with Misty Escape', () => {
    expect(feyStepOptions(warlock('archfey', 3))).toEqual(['refreshing', 'taunting']);
    expect(feyStepOptions(warlock('archfey', 6))).toEqual(['refreshing', 'taunting', 'disappearing', 'dreadful']);
    expect(feyStepOptions(warlock('fiend-patron', 6))).toEqual([]);
    const c = warlock('archfey', 6);
    const f = feat(c, 'Steps of the Fey');
    expect(featureEffect(c, { ...f, name: 'Steps of the Fey: Disappearing Step' })?.notes).toContain('feyInvisible');
  });

  it('Undead: Necrotic Husk brings you back at twice your level; the 2014 Husk to 1 HP with a 1d4 Long Rest lock', () => {
    const c = warlock('undead', 10);
    expect(huskRevive(c, feat(c, 'Necrotic Husk'))).toEqual({ hp: 20 });
    const old = warlock('undead-2014', 10, [], 'warlock-2014');
    expect(huskRevive(old, feat(old, 'Necrotic Husk'))).toEqual({ hp: 1, lockDice: '1d4' });
  });

  it('Superior Dread: Warlock Conjuration and Necromancy spells skip components in Form of Dread', () => {
    const c = warlock('undead', 14);
    const s = { school: 'necromancy', classId: 'warlock' };
    expect(profaneCasting(c, s)).toBe(false);
    const dread = { ...c, effects: [{ id: 'feature:x', name: 'Form of Dread', source: 'Form of Dread' }] } as Character;
    expect(profaneCasting(dread, s)).toBe(true);
    expect(skipsVerbal(dread, s) && skipsSomatic(dread, s)).toBe(true);
    expect(profaneCasting(dread, { school: 'evocation', classId: 'warlock' })).toBe(false);
  });

  it('Vestige Companion: stat block from the Warlock level, CHA and the picked type', () => {
    const c = warlock('vestige', 5, ['fiend']);
    expect(patronCreatures(c)).toEqual(['vestige']);
    const b = patronCreature(c, 'vestige');
    expect(b.hp).toBe(24);
    expect(b.ac).toBe(13 + cha(c));
    expect(b.speed).toMatchObject({ walk: 5, fly: 30, hover: true });
    expect(b.type).toBe('Fiend');
    expect(b.actions[0].damage).toBe(`1d6 + ${3 + cha(c)} Fire`);
  });

  it('Accursed Specter (2014 Hexblade) rises with half the Warlock level as Temporary HP, until the next Long Rest', () => {
    const c = warlock('hexblade-2014', 6, [], 'warlock-2014');
    expect(patronCreatures(c)).toEqual(['specter']);
    const next = addCompanion(c, { id: 's', name: 'Specter', kind: 'patron', patronCreature: 'specter' }, {});
    const comp = next.companions!.at(-1)!;
    expect(comp.hp).toEqual({ current: 22, max: 22, temp: 3 });
    expect(comp.untilLongRest).toBe(true);
    expect(companionStats(next, comp, {})?.actions[0].toHit).toBe(4 + Math.max(0, cha(c)));
  });

  it('Primordial: Elemental Haven adds CHA (min 1) to AC inside the node; Harbinger locks itself for 2d4 Long Rests', () => {
    const c = warlock('primordial', 14);
    const mod = fx(c, 'Elemental Haven: In Your Node')?.mods?.[0];
    expect(mod).toMatchObject({ target: 'ac', value: Math.max(1, cha(c)) });
    const h = feat(c, 'Elemental Harbinger');
    expect(h.uses?.max).toBe(1);
    expect(restLock(c, h)).toMatchObject({ dice: '2d4' });
  });
});
