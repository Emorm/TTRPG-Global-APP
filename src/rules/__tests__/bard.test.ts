import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { abilityModifier, pbOf } from '../abilities';
import { hitExtras } from '../attacks';
import {
  bardCastNotes,
  bardInitiativeNotes,
  bardicDie,
  creationInfo,
  dancingItem,
  giveInspiration,
  giveRiders,
  inspirationFeature,
  inspirationMinutes,
  isMantleOfInspiration2024,
  isSpiritTable,
  mantleOfInspiration,
  nextVersatility,
  refundInspiration,
  refundsWhenFailed,
  regainInspirationWithSlot,
  rollSpiritTable,
  tableLines,
  usedDieRiders,
} from '../bard';
import { applyBuild, buildLibrary, newBuild, refreshCharacter, type Build } from '../builder';
import { castSpell, castWays } from '../casting';
import { featureEffect, startEffect } from '../effects';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { slotRestoreLevel } from '../paladin';
import { initiativeBonus, savingThrow, skillCheck } from '../proficiency';
import { featureCost, onInitiative, slotCost } from '../resources';
import { slotsAvailable } from '../spellcasting';
import type { Character, Spell } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const origin = { speciesId: 'human', size: 'medium' as const, backgroundId: 'entertainer', bgBonus: { cha: 2, dex: 1 } };
const base = { str: 8, dex: 14, con: 14, int: 10, wis: 10, cha: 15 };

function make(level: number, subclassId?: string, classId = 'bard', items: string[] = []): Character {
  const b: Build = { ...newBuild(), ...origin, base, classes: [{ classId, level, ...(subclassId ? { subclassId } : {}) }] };
  const c = newCharacter({ name: 'Test' });
  return applyBuild({ ...c, inventory: items.map((id) => ({ ...itemFromDef(lib.items[id]), equipped: true })) }, b, lib);
}

const feat = (c: Character, name: string) => c.features.find((f) => f.name === name)!;
const rng = (v: number) => () => v;
const withUsed = (c: Character, name: string, used: number): Character => ({ ...c, features: c.features.map((f) => (f.name === name && f.uses ? { ...f, uses: { ...f.uses, used } } : f)) });

describe('Bardic Inspiration', () => {
  it('die by level (both editions), CHA uses, Short Rest recharge from level 5', () => {
    expect(bardicDie(make(1))).toBe('d6');
    expect(bardicDie(make(5))).toBe('d8');
    expect(bardicDie(make(10))).toBe('d10');
    expect(bardicDie(make(15))).toBe('d12');
    expect(bardicDie(make(10, undefined, 'bard-2014'))).toBe('d10');
    const c = make(4);
    const bi = inspirationFeature(c)!;
    expect(bi.uses!.max).toBe(abilityModifier(c.abilities.cha));
    expect(bi.uses!.recharge).toBe('long');
    expect(inspirationFeature(make(5))!.uses!.recharge).toBe('short');
    expect(inspirationMinutes(c)).toBe(60);
    expect(inspirationMinutes(make(3, undefined, 'bard-2014'))).toBe(10);
  });

  it('giving spends a use; a refund gives it back', () => {
    const c = make(3);
    const given = giveInspiration(c)!;
    expect(inspirationFeature(given)!.uses!.used).toBe(1);
    expect(inspirationFeature(refundInspiration(given))!.uses!.used).toBe(0);
    const empty = withUsed(c, 'Bardic Inspiration', inspirationFeature(c)!.uses!.max);
    expect(giveInspiration(empty)).toBeUndefined();
  });

  it('Font of Inspiration (2024): a spell slot gives one use back; the 2014 one has no slot trade', () => {
    const c = withUsed(make(5), 'Bardic Inspiration', 2);
    const r = regainInspirationWithSlot(c)!;
    expect(r.level).toBe(1);
    expect(inspirationFeature(r.character)!.uses!.used).toBe(1);
    expect(slotsAvailable(r.character, 1)).toBe(slotsAvailable(c, 1) - 1);
    expect(regainInspirationWithSlot(make(5))).toBeUndefined();
    expect(regainInspirationWithSlot(withUsed(make(5, undefined, 'bard-2014'), 'Bardic Inspiration', 2))).toBeUndefined();
  });

  it('Superior Inspiration: up to two on Initiative (2024); one from none (2014)', () => {
    const c = make(18);
    const max = inspirationFeature(c)!.uses!.max;
    const none = onInitiative(withUsed(c, 'Bardic Inspiration', max)).character;
    expect(max - inspirationFeature(none)!.uses!.used).toBe(2);
    expect(onInitiative(withUsed(c, 'Bardic Inspiration', max - 3)).refills).toHaveLength(0);
    const old = make(20, undefined, 'bard-2014');
    const oldNone = onInitiative(withUsed(old, 'Bardic Inspiration', inspirationFeature(old)!.uses!.max)).character;
    expect(inspirationFeature(oldNone)!.uses!.max - inspirationFeature(oldNone)!.uses!.used).toBe(1);
  });

  it('subclass riders when a die is given or used', () => {
    expect(usedDieRiders(make(3, 'valor'))).toContain('combatInspiration');
    expect(giveRiders(make(3, 'moon-bard'))).toContain('inspiredEclipse');
    expect(giveRiders(make(3, 'dance'))).toContain('agileStrikes');
    expect(usedDieRiders(make(6, 'eloquence'))).toContain('unfailingInspiration');
    expect(usedDieRiders(make(3, 'creation-2014'))).toContain('moteOfPotential');
  });
});

describe('Bard base class', () => {
  it('Jack of All Trades: half PB on unproficient checks and on Initiative, not with Alert', () => {
    const c = make(5);
    const half = Math.floor(pbOf(c) / 2);
    const dex = abilityModifier(c.abilities.dex);
    expect(initiativeBonus(c)).toBe(dex + half);
    expect(initiativeBonus({ ...c, mods: [...(c.mods ?? []), { target: 'initiative', value: 'pb', label: 'Alert' }] })).toBe(dex + pbOf(c));
    const unskilled = (['arcana', 'athletics', 'history', 'nature', 'religion', 'investigation'] as const).find((s) => !c.skills[s])!;
    expect(skillCheck(c, unskilled).modifier).toBe(abilityModifier(c.abilities[unskilled === 'athletics' ? 'str' : 'int']) + half);
  });

  it('Magical Secrets adds the Cleric, Druid and Wizard lists; Words of Creation prepares the Power Words', () => {
    const c = make(20);
    expect(feat(c, 'Magical Secrets')).toBeDefined();
    expect(c.spells.filter((s) => s.alwaysPrepared).map((s) => s.spellId)).toEqual(expect.arrayContaining(['power-word-heal', 'power-word-kill']));
  });

  it('the Ocean Abyss Bard spells stay on the Bard list', () => {
    for (const id of ['gaseous-mockery', 'stinking-spotlight', 'toxique-toot', 'unholy-cheese-storm', 'emotional-detonation']) expect(lib.spells[id].classes).toContain('bard');
  });

  it('a 2014 Bard with a 2024 college rolls the right die (the table column is shared)', () => {
    const c = make(20, 'lore', 'bard-2014');
    expect(feat(c, 'Cutting Words').roll!.dice).toBe('1d12');
    expect(feat(make(6, 'spirits', 'bard-2014'), 'Spirits from Beyond').roll!.dice).toBe('1d8');
  });

  it('Font of Inspiration is no slot-paid feature of its own', () => {
    expect(slotCost(feat(make(5), 'Font of Inspiration'))).toBe(1); // FeatureControls skips it (isFontOfInspiration)
  });

  it('Words of Creation, Battle Magic, Beguiling Magic reminders after a cast', () => {
    const pw = { spellId: 'power-word-kill', name: 'Power Word Kill', school: 'enchantment', level: 9, castingTime: 'Action', classId: 'bard' } as Spell;
    expect(bardCastNotes(make(20), pw, true, []).map((n) => n.key)).toContain('wordsOfCreation');
    const valor = make(14, 'valor');
    expect(bardCastNotes(valor, { ...pw, spellId: 'fireball', name: 'Fireball', classId: 'wizard' }, true, ['damage']).map((n) => n.key)).toContain('battleMagic');
    const valor14 = make(14, 'valor-2014');
    expect(bardCastNotes(valor14, { ...pw, spellId: 'fireball', name: 'Fireball', classId: 'wizard' }, true, ['damage']).map((n) => n.key)).not.toContain('battleMagic');
    const glamour = make(3, 'glamour');
    const charm = { spellId: 'charm-person', name: 'Charm Person', school: 'enchantment', level: 1, castingTime: 'Action', classId: 'bard' } as Spell;
    expect(bardCastNotes(glamour, charm, true, []).map((n) => n.key)).toContain('beguilingMagic');
    expect(bardCastNotes(glamour, charm, false, []).map((n) => n.key)).not.toContain('beguilingMagic');
  });
});

describe('Colleges', () => {
  it('Dance: AC 10 + DEX + CHA unarmored; Unarmed Strikes roll the Bardic die with DEX; Tandem Footwork rolls and spends', () => {
    const c = make(6, 'dance');
    expect(c.armorClass).toBe(10 + abilityModifier(c.abilities.dex) + abilityModifier(c.abilities.cha));
    const unarmed = c.attacks.find((a) => a.name === 'Unarmed Strike')!;
    expect(unarmed.damage).toBe(`1d8+${abilityModifier(c.abilities.dex)} Bludgeoning`);
    const tandem = feat(c, 'Tandem Footwork');
    expect(tandem.roll!.dice).toBe('1d8');
    expect(featureCost(c, tandem)!.owner.name).toBe('Bardic Inspiration');
    expect(bardInitiativeNotes(c)).toEqual(['tandemFootwork']);
    // Dance Virtuoso: an Advantage reminder on Performance, without armor or a Shield.
    expect(skillCheck(c, 'performance').reminders?.map((r) => [r.vs, r.advantage])).toEqual([['dancing', true]]);
    expect(lib.items['leather-armor']).toBeDefined();
    expect(skillCheck(make(6, 'dance', 'bard', ['leather-armor']), 'performance').reminders ?? []).toEqual([]);
  });

  it('Glamour: while Mantle of Majesty is on, Command is a free cast that spends nothing', () => {
    const c = make(6, 'glamour');
    const command = c.spells.find((s) => s.spellId === 'command')!;
    expect(castWays(c, command).some((w) => w.kind === 'free' && w.noCost)).toBe(false);
    const on = startEffect(c, featureEffect(c, feat(c, 'Mantle of Majesty'))!);
    const way = castWays(on, command).find((w) => w.kind === 'free' && w.noCost)!;
    expect(way).toBeDefined();
    const cast = castSpell(on, command.id, way)!;
    expect(cast.character.slotsUsed).toEqual(on.slotsUsed);
    expect(feat(cast.character, 'Mantle of Majesty').uses).toEqual(feat(on, 'Mantle of Majesty').uses);
  });

  it('Glamour: Mantle of Inspiration gives twice the die to up to CHA creatures; majesty effects', () => {
    const c = make(14, 'glamour');
    const mantle = feat(c, 'Mantle of Inspiration');
    expect(isMantleOfInspiration2024(mantle)).toBe(true);
    const r = mantleOfInspiration(c, rng(0.5))!;
    expect(r.roll).toBe(6);
    expect(r.temp).toBe(12);
    expect(r.creatures).toBe(abilityModifier(c.abilities.cha));
    expect(inspirationFeature(r.character)!.uses!.used).toBe(1);
    expect(featureEffect(c, feat(c, 'Unbreakable Majesty'))!.notes).toEqual(['unbreakableMajesty']);
    expect(featureEffect(c, feat(c, 'Mantle of Majesty'))!.notes).toEqual(['mantleOfMajesty']);
    const old = make(14, 'glamour-2014');
    expect(featureEffect(old, feat(old, 'Unbreakable Majesty'))!.notes).toEqual(['unbreakableMajesty2014']);
    expect(isMantleOfInspiration2024(feat(old, 'Mantle of Inspiration'))).toBe(false);
  });

  it('Lore: Peerless Skill (2024) refunds on a failure; the 2014 one rolls the die', () => {
    expect(refundsWhenFailed(feat(make(14, 'lore'), 'Peerless Skill'))).toBe(true);
    const old = make(14, 'lore-2014');
    expect(feat(old, 'Peerless Skill').roll!.dice).toBe('1d10');
    expect(featureCost(old, feat(old, 'Peerless Skill'))!.owner.name).toBe('Bardic Inspiration');
  });

  it('spirit tables: 12 lines each; Mystical Connection rolls twice; the playtest rolls a free d6', () => {
    for (const [sub, name] of [['spirits', 'Spirits from Beyond'], ['spirits-2014', 'Tales from Beyond'], ['college-of-spirits-ua2014', 'Tales from Beyond']] as const) {
      const c = make(14, sub);
      const f = feat(c, name);
      expect(isSpiritTable(f)).toBe(true);
      expect([...tableLines(f).keys()]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    }
    const c = make(14, 'spirits');
    const r = rollSpiritTable(c, feat(c, 'Spirits from Beyond'), false, rng(0))!;
    expect(r.rolls).toEqual([1, 1]);
    expect(r.anyLine).toBe(true);
    expect(r.lines[0]).toMatch(/^1 Beloved: heals/);
    expect(inspirationFeature(r.character)!.uses!.used).toBe(1);
    const ua = make(14, 'college-of-spirits-ua2014');
    const free = rollSpiritTable(ua, feat(ua, 'Tales from Beyond'), true, rng(0.99))!;
    expect(free.rolls).toEqual([6]);
    expect(free.character).toBe(ua);
  });

  it('Spirits: Empowered Channeling rolls a d6 on slot Bard spells and pays the free Spirit Guardians', () => {
    const c = make(6, 'spirits');
    const bolt = { spellId: 'dissonant-whispers', name: 'Dissonant Whispers', school: 'enchantment', level: 1, castingTime: 'Action', classId: 'bard' } as Spell;
    const notes = bardCastNotes(c, bolt, true, ['damage'], rng(0.5));
    expect(notes.find((n) => n.key === 'extraD6')!.roll).toBe(4);
    const guardians = c.spells.find((s) => s.spellId === 'spirit-guardians')!;
    expect(guardians.cast?.featureId).toBe(feat(c, 'Empowered Channeling').id);
  });

  it('Eloquence: Silver Tongue floors Persuasion and Deception at 10; Universal Speech comes back with a slot', () => {
    const c = make(6, 'eloquence');
    expect(skillCheck(c, 'persuasion').minD20).toBe(10);
    expect(skillCheck(c, 'deception').minD20).toBe(10);
    expect(skillCheck(c, 'stealth').minD20).toBeUndefined();
    expect(slotRestoreLevel(feat(c, 'Universal Speech'))).toBe(1);
    expect(feat(c, 'Unsettling Words').roll!.dice).toBe('1d8');
  });

  it('Swords: Blade Flourish spends a die on a melee hit; Master\'s Flourish adds a free d6', () => {
    const c = make(14, 'swords', 'bard', ['rapier']);
    const rapier = c.attacks.find((a) => a.name === 'Rapier')!;
    expect(featureCost(c, feat(c, "Master's Flourish"))).toBeUndefined();
    const extras = hitExtras(c, rapier);
    expect(extras.map((x) => x.dice)).toEqual(expect.arrayContaining(['1d10', '1d6']));
  });

  it('Whispers: Mantle of Whispers gives +5 Deception while worn', () => {
    const c = make(6, 'whispers');
    const on = refreshCharacter(startEffect(c, featureEffect(c, feat(c, 'Mantle of Whispers'))!), lib);
    expect(skillCheck(on, 'deception').modifier).toBe(skillCheck(c, 'deception').modifier + 5);
  });

  it('Countercharm: the 2014 performance is an effect (Advantage against Charmed/Frightened); the 2024 one is a reroll', () => {
    const old = make(6, undefined, 'bard-2014');
    const on = refreshCharacter(startEffect(old, featureEffect(old, feat(old, 'Countercharm'))!), lib);
    expect(savingThrow(on, 'wis').reminders?.map((r) => r.vs)).toEqual(expect.arrayContaining(['charmed', 'frightened']));
    expect(featureEffect(make(7), feat(make(7), 'Countercharm'))).toBeUndefined();
  });

  it('Creation: item numbers, Creative Crescendo, the Dancing Item', () => {
    const c = make(6, 'creation-2014');
    expect(creationInfo(c, feat(c, 'Performance of Creation'))).toMatchObject({ gp: 120, size: 'Large', hours: pbOf(c), count: 1 });
    const hi = make(14, 'creation-2014');
    expect(creationInfo(hi, feat(hi, 'Performance of Creation'))).toMatchObject({ size: 'Huge', count: Math.max(2, abilityModifier(hi.abilities.cha)) });
    expect(creationInfo(hi, feat(hi, 'Performance of Creation')).gp).toBeUndefined();
    expect(dancingItem(c, feat(c, 'Animating Performance'))).toMatchObject({ ac: 16, hp: 40, damage: `1d10+${pbOf(c)} Force` });
    expect(slotRestoreLevel(feat(c, 'Animating Performance'))).toBe(3);
  });

  it('Satire and Silverquill (playtest): Fool\'s Luck rolls the die; free casts pay with the feature; Silvery Barbs back with a slot', () => {
    const sat = make(14, 'college-of-satire-ua2014');
    expect(feat(sat, "Fool's Luck").roll!.dice).toBe('1d10');
    expect(sat.spells.find((s) => s.spellId === 'detect-thoughts')!.cast?.featureId).toBe(feat(sat, "Fool's Insight").id);
    const sq = make(6, 'mage-of-silverquill-bard-ua2014');
    expect(slotRestoreLevel(feat(sq, 'Silvery Barbs'))).toBe(1);
    expect(sq.spells.find((s) => s.spellId === 'darkness')!.cast?.featureId).toBe(feat(sq, 'Inky Shroud').id);
  });

  it('Bardic Versatility (Tasha\'s) names the next swap level', () => {
    expect(nextVersatility(make(5, undefined, 'bard-2014'))).toEqual({ now: false, next: 8 });
    expect(nextVersatility(make(8, undefined, 'bard-2014'))).toEqual({ now: true, next: 12 });
  });
});
