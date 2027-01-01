import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter, resolve } from '../builder';
import { castSpell } from '../casting';
import { focusClasses, skipsVerbal } from '../components';
import { damageReactions } from '../damageReactions';
import { activateItem, activationProblem, itemActivations } from '../itemActivations';
import { itemFromDef } from '../items';
import { slotRecoveries } from '../slotRecovery';
import { startEffect, featureEffect } from '../effects';
import { buildRuleSet } from '../modules';
import { newCharacter } from '../factory';
import { spellbookSpells } from '../spellbook';
import type { Character, Spell } from '../types';
import { longRest, takeDamage } from '../vitals';
import { portentDice, rollPortent, spendSlotOnWard, spendPortent, wardAbsorb, wardHp } from '../wizardSchools';

const lib = buildLibrary(BUILT_IN_PACKS);
const wizard = (subclassId: string, level: number): Character => {
  const p = { ...PREMADES.find((x) => x.id === 'wizard')!, subclassId };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
/** A prepared spell of the school, cast with a slot of its level. */
const castOf = (c: Character, school: string, minLevel = 1) => {
  const s = c.spells.find((x) => x.school === school && x.level >= minLevel && (x.prepared || x.alwaysPrepared))!;
  return castSpell(c, s.id, { kind: 'slot', level: s.level, left: 1 } as never)!;
};
const withSpell = (c: Character, school: string, level: number): Character => {
  const def = Object.values(lib.spells).find((s) => s.school === school && s.level === level && s.classes.includes('wizard') && s.source === 'srd')!;
  const spell: Spell = { id: `t-${def.id}`, spellId: def.id, name: def.name, school: def.school, level, prepared: true, concentration: false, ritual: false, notes: '', castingTime: 'Action', range: '', duration: '', components: { v: true, s: false, m: false } } as Spell;
  return { ...c, spells: [...c.spells, spell] };
};

describe('Wizard school features', { timeout: 60_000 }, () => {
  it('Savant: two free school spells at level 3, one more per new slot level, all in the spellbook', () => {
    const c = wizard('diviner', 9);
    const r = resolve(c.build!, lib);
    const savant = r.choices.filter((x) => /divination-savant/.test(x.key));
    expect(savant.map((x) => x.def.count)).toEqual([2, 1, 1, 1]);
    const free = savant.flatMap((x) => x.picks);
    expect(free).toHaveLength(5);
    for (const id of free) {
      expect(lib.spells[id].school).toBe('divination');
      expect(spellbookSpells(c, 'wizard')).toContain(id);
    }
    // Book spells, not prepared by themselves (unless picked for the prepared list).
    const prepared = new Set(r.choices.find((x) => x.key === 'c:wizard/prepared')!.picks);
    for (const id of free) if (!prepared.has(id)) expect(c.spells.find((s) => s.spellId === id)?.prepared).toBe(false);
  });

  it('Arcane Ward: raised by an Abjuration spell with a slot, absorbs damage first, restored by slots, down after a Long Rest', () => {
    let c = withSpell(wizard('abjurer', 6), 'abjuration', 1);
    const w0 = wardHp(c)!;
    expect(w0.up).toBe(false);
    expect(w0.max).toBe(12 + Math.floor((c.abilities.int - 10) / 2));
    // Damage doesn't touch a ward that isn't raised.
    expect(wardAbsorb(c, 5).absorbed).toBe(0);
    const cast = castOf(c, 'abjuration');
    expect(cast.events).toContainEqual({ type: 'wardRaised', hp: w0.max });
    c = cast.character;
    const hit = wardAbsorb(c, w0.max + 3);
    expect(hit).toMatchObject({ absorbed: w0.max, rest: 3 });
    c = takeDamage(hit.character, hit.rest).character;
    expect(wardHp(c)!.hp).toBe(0);
    expect(c.hp.current).toBe(c.hp.max - 3);
    // A level 2 slot spent as a Bonus Action: +4.
    c = spendSlotOnWard(c, 2)!;
    expect(wardHp(c)!.hp).toBe(4);
    expect(c.slotsUsed[1]).toBe(1);
    // Another Abjuration spell with a level 1 slot: +2.
    const again = castOf(c, 'abjuration');
    expect(again.events).toContainEqual({ type: 'wardRestored', amount: 2, hp: 6 });
    const rested = longRest(again.character, buildRuleSet(), { place: 'standard' });
    if (!rested.ok) throw new Error('rest refused');
    expect(wardHp(rested.result.character)!.up).toBe(false);
  });

  it('Expert Divination: a Divination spell with a level 2+ slot gives back a lower expended slot (no higher than 5)', () => {
    let c = withSpell(wizard('diviner', 6), 'divination', 2);
    c = { ...c, slotsUsed: [2, 0, 0] };
    const res = castOf(c, 'divination', 2);
    expect(res.events).toContainEqual({ type: 'slotRegained', level: 1 });
    expect(res.character.slotsUsed).toEqual([1, 1, 0]);
    // Nothing lower expended: nothing back. A level 1 slot never gives one back.
    const none = castOf({ ...c, slotsUsed: [] }, 'divination', 2);
    expect(none.events.some((e) => e.type === 'slotRegained')).toBe(false);
  });

  it('Portent: two d20s after a Long Rest, three with Greater Portent; each number is used once', () => {
    expect(portentDice(wizard('diviner', 3))).toBe(2);
    expect(portentDice(wizard('diviner', 14))).toBe(3);
    expect(portentDice(wizard('abjurer', 14))).toBe(0);
    const c = rollPortent(wizard('diviner', 3), () => 0.5);
    expect(c.portent).toEqual([11, 11]);
    expect(spendPortent(c, 0).portent).toEqual([11]);
    const rested = longRest(c, buildRuleSet(), { place: 'standard' });
    if (!rested.ok) throw new Error('rest refused');
    expect(rested.result.character.portent).toBeUndefined();
  });

  it('the spellbook is a Spellcasting Focus for Wizard spells (2024)', () => {
    const book = wizard('evoker', 1).inventory.find((i) => /spellbook/i.test(i.name))!;
    expect(focusClasses(book, undefined)).toEqual(['wizard']);
  });

  it('Bladesong: INT for weapon attacks; Song of Defense spends a slot for 5 × its level, only during Bladesong', () => {
    const c = wizard('bladesinger', 10);
    const song = c.features.find((f) => f.name === 'Bladesong')!;
    expect(featureEffect(c, song)?.attackAbility).toBe('int');
    expect(damageReactions(c).some((r) => r.kind === 'slot')).toBe(false);
    const on = startEffect(c, featureEffect(c, song)!);
    expect(damageReactions(on).find((r) => r.kind === 'slot')).toMatchObject({ name: 'Song of Defense', perLevel: 5 });
  });

  it('Improved Illusions: Illusion spells need no Verbal component', () => {
    const ill = wizard('illusionist', 3);
    expect(skipsVerbal(ill, { school: 'illusion' })).toBe(true);
    expect(skipsVerbal(ill, { school: 'evocation' })).toBe(false);
    expect(skipsVerbal(wizard('evoker', 3), { school: 'illusion' })).toBe(false);
  });

  it('Pearl of Power recovers a spent slot of level 3 or lower, once per dawn', () => {
    const base = wizard('evoker', 5);
    const pearl = { ...itemFromDef(lib.items['pearl-of-power']), id: 'pp', equipped: true, attuned: true };
    let c: Character = { ...base, inventory: [...base.inventory, pearl], slotsUsed: [1, 0, 1] };
    const a = itemActivations(lib.items['pearl-of-power']).find((x) => /recover/.test(x.text))!;
    expect(a.once).toBe(true);
    c = activateItem(c, lib, 'pp', a)!;
    expect(c.slotsUsed).toEqual([1, 0, 0]);
    expect(activationProblem(c, lib, 'pp', a)).toBe('used');
    expect(activationProblem({ ...c, slotsUsed: [], inventory: [...base.inventory, pearl] }, lib, 'pp', a)).toBe('noSlotSpent');
  });

  it('an attuned Arcane Grimoire adds a level to Arcane Recovery and is a Spellcasting Focus', () => {
    const base = wizard('evoker', 6);
    const def = Object.values(lib.items).find((d) => /^Arcane Grimoire/.test(d.name))!;
    const grim = { ...itemFromDef(def), id: 'g', equipped: true, attuned: true };
    expect(slotRecoveries(base)[0].budget).toBe(3);
    expect(slotRecoveries({ ...base, inventory: [...base.inventory, grim] })[0].budget).toBe(4);
    expect(focusClasses(grim, def)).toEqual(['wizard']);
  });
});
