import { describe, expect, it } from 'vitest';

import {
  autoFailsSave,
  buildRuleSet,
  canAttune,
  carriedWeight,
  carryingCapacity,
  castOptions,
  changeCoin,
  currentSpeed,
  deathSave,
  isDead,
  isDying,
  longRest,
  newCharacter,
  newId,
  normalizeCharacter,
  OCEAN_ABYSS,
  pactSlots,
  passivePerception,
  savingThrow,
  shortRest,
  skillBonus,
  skillCheck,
  spellSlots,
  spendSlot,
  takeDamage,
  toggleAttunement,
  toggleCondition,
  upsertItem,
  wealthInGp,
  type Character,
  type Item,
} from '../index';

const core = buildRuleSet();
const oa = buildRuleSet([OCEAN_ABYSS.id]);

function item(partial: Partial<Item> & { name: string }): Item {
  return { id: newId(), quantity: 1, weight: 0, equipped: false, requiresAttunement: false, attuned: false, notes: '', ...partial };
}

describe('skills and saves', () => {
  const rogue = newCharacter({
    name: 'Rogue',
    className: 'rogue',
    level: 5,
    abilities: { str: 8, dex: 18, con: 12, int: 13, wis: 14, cha: 10 },
    skills: { stealth: 2, perception: 1 },
  });

  it('uses class saving throw proficiencies', () => {
    expect(rogue.savingThrows).toEqual(['dex', 'int']);
    expect(savingThrow(rogue, 'dex').modifier).toBe(4 + 3);
    expect(savingThrow(rogue, 'str').modifier).toBe(-1);
  });

  it('adds proficiency and Expertise to skills', () => {
    expect(skillBonus(rogue, 'stealth')).toBe(4 + 6);
    expect(skillBonus(rogue, 'perception')).toBe(2 + 3);
    expect(skillBonus(rogue, 'athletics')).toBe(-1);
    expect(passivePerception(rogue)).toBe(15);
  });

  it('applies Exhaustion and conditions to D20 Tests', () => {
    const tired = { ...rogue, exhaustion: 2 };
    expect(skillCheck(tired, 'stealth').modifier).toBe(10 - 4);
    expect(passivePerception(tired)).toBe(11);

    const poisoned = toggleCondition(rogue, 'poisoned');
    expect(skillCheck(poisoned, 'stealth')).toMatchObject({ mode: 'disadvantage', reasons: ['poisoned'] });
    expect(savingThrow(poisoned, 'con').mode).toBe('normal');

    const restrained = toggleCondition(rogue, 'restrained');
    expect(savingThrow(restrained, 'dex').mode).toBe('disadvantage');
    expect(savingThrow(restrained, 'wis').mode).toBe('normal');
  });

  it('knows which saves fail automatically', () => {
    const stunned = toggleCondition(rogue, 'stunned');
    expect(autoFailsSave(stunned, 'dex')).toBe('stunned');
    expect(autoFailsSave(stunned, 'wis')).toBeUndefined();
  });

  it('computes speed with Exhaustion and conditions', () => {
    expect(currentSpeed({ ...rogue, exhaustion: 3 })).toBe(15);
    expect(currentSpeed(toggleCondition(rogue, 'grappled'))).toBe(0);
  });
});

describe('spell slots', () => {
  const at = (className: string, level: number, extra: Partial<Character> = {}) => newCharacter({ name: 'x', className, level, ...extra });

  it('full casters follow the SRD table', () => {
    expect(spellSlots(at('wizard', 1))).toEqual([2]);
    expect(spellSlots(at('cleric', 5))).toEqual([4, 3, 2]);
    expect(spellSlots(at('druid', 20))).toEqual([4, 3, 3, 3, 3, 2, 2, 1, 1]);
  });

  it('half casters (2024) have slots from level 1, rounding up', () => {
    expect(spellSlots(at('ranger', 1))).toEqual([2]);
    expect(spellSlots(at('paladin', 5))).toEqual([4, 2]);
    expect(spellSlots(at('paladin', 6))).toEqual([4, 2]);
    expect(spellSlots(at('paladin', 9))).toEqual([4, 3, 2]);
  });

  it('third casters start at level 3', () => {
    expect(spellSlots(at('fighter', 2, { casterType: 'third' }))).toEqual([]);
    expect(spellSlots(at('fighter', 3, { casterType: 'third' }))).toEqual([2]);
    expect(spellSlots(at('fighter', 4, { casterType: 'third' }))).toEqual([3]);
    expect(spellSlots(at('fighter', 7, { casterType: 'third' }))).toEqual([4, 2]);
    expect(spellSlots(at('fighter', 19, { casterType: 'third' }))).toEqual([4, 3, 3, 1]);
  });

  it('non-casters have none', () => {
    expect(spellSlots(at('fighter', 10))).toEqual([]);
  });

  it('Warlocks use Pact Magic', () => {
    expect(spellSlots(at('warlock', 5))).toEqual([]);
    expect(pactSlots(at('warlock', 1))).toEqual({ count: 1, level: 1 });
    expect(pactSlots(at('warlock', 5))).toEqual({ count: 2, level: 3 });
    expect(pactSlots(at('warlock', 11))).toEqual({ count: 3, level: 5 });
    expect(pactSlots(at('warlock', 17))).toEqual({ count: 4, level: 5 });
  });

  it('casting spends a slot of the chosen level or higher', () => {
    let c = at('wizard', 3);
    expect(castOptions(c, 1)).toEqual([
      { kind: 'slot', level: 1 },
      { kind: 'slot', level: 2 },
    ]);
    expect(castOptions(c, 0)).toEqual([]);
    c = spendSlot(c, { kind: 'slot', level: 2 })!;
    c = spendSlot(c, { kind: 'slot', level: 2 })!;
    expect(spendSlot(c, { kind: 'slot', level: 2 })).toBeUndefined();
    expect(castOptions(c, 2)).toEqual([]);
  });

  it('Pact slots come back on a Short Rest; all slots on a Long Rest', () => {
    let w = spendSlot(at('warlock', 5), { kind: 'pact', level: 3 })!;
    expect(w.pactSlotsUsed).toBe(1);
    w = shortRest(w).character;
    expect(w.pactSlotsUsed).toBe(0);

    let wiz = spendSlot(at('wizard', 5), { kind: 'slot', level: 3 })!;
    wiz = shortRest(wiz).character;
    expect(wiz.slotsUsed[2]).toBe(1);
    const r = longRest(wiz, core, { place: 'standard' });
    if (!r.ok) throw new Error(r.reason);
    expect(r.result.character.slotsUsed).toEqual([]);
  });
});

describe('features', () => {
  it('recharge on the right rest', () => {
    const c = newCharacter({
      name: 'Fighter',
      features: [
        { id: 'a', name: 'Second Wind', source: 'Fighter 1', description: '', uses: { max: 2, used: 2, recharge: 'short' } },
        { id: 'b', name: 'Indomitable', source: 'Fighter 9', description: '', uses: { max: 1, used: 1, recharge: 'long' } },
      ],
    });
    const short = shortRest(c).character;
    expect(short.features.map((f) => f.uses!.used)).toEqual([0, 1]);
    const long = longRest(short, oa, { place: 'haven' });
    if (!long.ok) throw new Error(long.reason);
    expect(long.result.character.features.map((f) => f.uses!.used)).toEqual([0, 0]);
  });
});

describe('death saves', () => {
  const down = () => ({ ...newCharacter({ name: 'Down', className: 'cleric', level: 3 }), hp: { max: 20, current: 0, temp: 0 } });

  it('tracks successes and failures', () => {
    let c = down();
    expect(isDying(c)).toBe(true);
    c = deathSave(c, 12, core).character;
    c = deathSave(c, 5, core).character;
    expect(c.deathSaves).toEqual({ successes: 1, failures: 1 });
    c = deathSave(c, 1, core).character;
    expect(c.deathSaves.failures).toBe(3);
    expect(isDead(c)).toBe(true);
  });

  it('three successes stabilize', () => {
    let c = down();
    for (let i = 0; i < 3; i++) c = deathSave(c, 15, core).character;
    expect(isDying(c)).toBe(false);
    expect(isDead(c)).toBe(false);
  });

  it('a natural 20 brings you back with 1 HP (and Exhaustion in Ocean Abyss)', () => {
    expect(deathSave(down(), 20, core).character.hp.current).toBe(1);
    const oaResult = deathSave(down(), 20, oa).character;
    expect(oaResult).toMatchObject({ hp: { current: 1 }, exhaustion: 1, deathSaves: { successes: 0, failures: 0 } });
  });

  it('damage at 0 HP is a failure, a critical hit two', () => {
    expect(takeDamage(down(), 3).character.deathSaves.failures).toBe(1);
    expect(takeDamage(down(), 3, true).character.deathSaves.failures).toBe(2);
  });

  it('massive damage kills outright', () => {
    const c = { ...down(), hp: { max: 20, current: 5, temp: 0 } };
    const r = takeDamage(c, 25);
    expect(isDead(r.character)).toBe(true);
    expect(r.events).toContainEqual({ type: 'massiveDamage' });
    expect(isDead(takeDamage(c, 24).character)).toBe(false);
  });
});

describe('inventory', () => {
  it('caps attunement at 3', () => {
    let c = newCharacter({ name: 'Collector' });
    for (const name of ['Ring', 'Cloak', 'Amulet', 'Boots']) c = upsertItem(c, item({ name, requiresAttunement: true }));
    for (const it of c.inventory.slice(0, 3)) c = toggleAttunement(c, it.id)!;
    expect(c.inventory.filter((i) => i.attuned)).toHaveLength(3);
    expect(canAttune(c, c.inventory[3])).toBe(false);
    expect(toggleAttunement(c, c.inventory[3].id)).toBeUndefined();
    expect(toggleAttunement(c, c.inventory[0].id)!.inventory[0].attuned).toBe(false);
  });

  it('weighs items, coins and Supplies', () => {
    let c = newCharacter({ name: 'Mule', supplies: 4 });
    c = upsertItem(c, item({ name: 'Rope', weight: 5, quantity: 2 }));
    c = changeCoin(c, 'gp', 100);
    // Coins weigh nothing unless the Coin weight switch is on.
    expect(carriedWeight(c, false)).toBe(10);
    c = { ...c, coinWeight: true };
    expect(carriedWeight(c, false)).toBe(12);
    expect(carriedWeight(c, true)).toBe(32);
    expect(carryingCapacity(c)).toBe(15 * 15);
  });

  it('adds up wealth and never goes below 0 coins', () => {
    let c = newCharacter({ name: 'Rich' });
    c = changeCoin(changeCoin(changeCoin(c, 'pp', 1), 'gp', 2), 'sp', 5);
    expect(wealthInGp(c)).toBe(12.5);
    expect(changeCoin(c, 'sp', -99).currency.sp).toBe(0);
  });
});

describe('old saves', () => {
  it('fills in fields added after Phase 1', () => {
    const phase1 = {
      id: 'x',
      name: 'Hertta',
      species: 'human',
      className: 'ranger',
      level: 1,
      abilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      hp: { max: 11, current: 5, temp: 0 },
      hitDice: { die: 10 as const, spent: 0 },
      exhaustion: 1,
      supplies: 0,
      conditions: [],
      notes: '',
      createdAt: 1,
      updatedAt: 1,
    };
    const c = normalizeCharacter(phase1);
    expect(c).toMatchObject({ hp: { current: 5 }, exhaustion: 1, savingThrows: ['str', 'dex'], speed: 30, spells: [], currency: { gp: 0 } });
    expect(c.deathSaves).toEqual({ successes: 0, failures: 0 });
    // Fields added for the printed sheet.
    expect(c.attacks).toEqual([]);
    expect(c.training).toEqual({ armor: [], weapons: [], otherWeapons: '', tools: '', languages: '' });
    expect(c.turnNotes).toEqual({ action: '', bonus: '', reaction: '', move: '' });
    expect(c.profile).toEqual({});
    expect(c.senses).toBe('');
  });

  it('keeps partial training and profile data', () => {
    const c = normalizeCharacter({ id: 'y', name: 'Z', training: { languages: 'Common' } as never, profile: { age: '30' } });
    expect(c.training.languages).toBe('Common');
    expect(c.training.armor).toEqual([]);
    expect(c.profile.age).toBe('30');
  });
});

describe('sharing one character', () => {
  it('writes the character with the homebrew packs it uses, and reads back', async () => {
    const { makeCharacterShare, packsUsedBy, readBackup, characterShareFileName } = await import('../backup');
    const { newCharacter } = await import('../factory');
    const c = { ...newCharacter({ name: 'Ayla Storm' }), campaignId: 'camp-1', inventory: [{ id: 'i1', itemId: 'my-ring', name: 'My Ring', kind: 'gear' as const, quantity: 1, weight: 0, equipped: true, requiresAttunement: false, attuned: false, notes: '' }] };
    const used = { id: 'mine', name: 'Mine', version: 1, classes: [], subclasses: [], species: [], backgrounds: [], feats: [], spells: [], items: [{ id: 'my-ring', name: 'My Ring', source: 'mine', category: 'ring' as const, text: '' }] };
    const unused = { ...used, id: 'other', items: [] };
    const packs = packsUsedBy(c, [used, unused]);
    expect(packs.map((p) => p.id)).toEqual(['mine']);
    const read = readBackup(makeCharacterShare(c, packs));
    expect(read.ok && read.data.characters[0].name).toBe('Ayla Storm');
    expect(read.ok && read.data.characters[0].campaignId).toBeUndefined();
    expect(read.ok && read.data.packs[0].pack.id).toBe('mine');
    expect(characterShareFileName(c)).toBe('Ayla-Storm.character.json');
  });
});
