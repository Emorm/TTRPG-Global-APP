import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter, resolve } from '../builder';
import { castWays } from '../casting';
import { newCharacter } from '../factory';
import { itemFromDef } from '../items';
import { highestSlotLevel } from '../scrolls';
import { copyFromScroll, copyPlan, copySpell, spellbookClass, spellbookSpells } from '../spellbook';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const wizard = (level: number, gp = 500): Character => {
  const p = PREMADES.find((x) => x.id === 'wizard')!;
  const c = refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
  return { ...c, currency: { cp: 0, sp: 0, ep: 0, gp, pp: 0 } };
};
/** A level 1 Wizard spell not in the book yet. */
const newSpell = (c: Character) => Object.values(lib.spells).find((s) => s.level === 1 && s.classes.includes('wizard') && !spellbookSpells(c, 'wizard').includes(s.id))!.id;

describe('Wizard spellbook (2024)', () => {
  it('the premade Wizard has a full spellbook and prepares from it', () => {
    const c = wizard(3);
    expect(spellbookClass(c, lib)).toBe('wizard');
    // Ten by level (6 + 2 + 2) and two free Evocation spells (Evocation Savant).
    expect(spellbookSpells(c, 'wizard')).toHaveLength(12);
    const book = c.spells.filter((s) => s.classId === 'wizard' && s.level > 0);
    expect(book.filter((s) => s.prepared).length).toBe(6);
    expect(c.spells.filter((s) => s.classId === 'wizard' && s.level > 0).length).toBe(12);
    // An unprepared book spell can't be cast with a slot.
    const unprepared = book.find((s) => !s.prepared && !s.alwaysPrepared)!;
    expect(castWays(c, unprepared).some((w) => w.kind === 'slot')).toBe(false);
  });

  it("preparing a book spell isn't flagged as having it twice", () => {
    const p = PREMADES.find((x) => x.id === 'wizard')!;
    const r = resolve(premadeBuild(p, lib, 5), lib);
    expect(r.warnings.filter((w) => w.kind === 'choice' && w.note.kind === 'alreadyHave')).toEqual([]);
  });

  it('caster premades prepare spells of their highest slot level, not only level 1 ones', () => {
    for (const p of PREMADES) {
      for (const level of [5, 11]) {
        const c = refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
        const top = highestSlotLevel(c);
        if (!top) continue;
        const chosen = c.spells.filter((s) => s.prepared && !s.alwaysPrepared && s.level > 0);
        if (!chosen.length) continue;
        expect({ id: p.id, level, top: Math.max(...chosen.map((s) => s.level)) }).toEqual({ id: p.id, level, top });
      }
    }
  }, 60_000);

  it('copies a found spell for 50 GP and 2 hours per level; it can then be prepared', () => {
    const c = wizard(3);
    const id = newSpell(c);
    expect(copyPlan(c, lib, id, highestSlotLevel(c))).toEqual({ gp: 50, hours: 2, problems: [] });
    const copied = copySpell(c, lib, id, highestSlotLevel(c))!;
    expect(copied.currency.gp).toBe(450);
    expect(spellbookSpells(copied, 'wizard')).toContain(id);
    expect(copied.spells.find((s) => s.spellId === id)).toMatchObject({ prepared: false, classId: 'wizard' });
    // The copy is on the prepared list's options.
    expect(copyPlan(copied, lib, id, highestSlotLevel(copied)).problems).toContain('inBook');
  });

  it('refuses cantrips, spells too high, other classes and empty purses', () => {
    const c = wizard(1, 10);
    expect(copyPlan(c, lib, 'fire-bolt', 1).problems).toContain('cantrip');
    expect(copyPlan(c, lib, 'fireball', 1).problems).toContain('tooHigh');
    expect(copyPlan(c, lib, 'cure-wounds', 1).problems).toContain('notWizard');
    expect(copyPlan(c, lib, newSpell(c), 1).problems).toEqual(['noMoney']);
  });

  it('from a scroll: an Arcana check against DC 10 + level; the scroll is used up either way', () => {
    const base = wizard(3);
    const id = newSpell(base);
    const scroll = { ...itemFromDef(lib.items['spell-scroll-1']), id: 'sc', scrollSpellId: id, quantity: 1 };
    const c = { ...base, inventory: [...base.inventory, scroll] };
    const win = copyFromScroll(c, lib, 'sc', highestSlotLevel(c), () => 0.999)!;
    expect(win).toMatchObject({ success: true, dc: 11, roll: 20 });
    expect(spellbookSpells(win.character, 'wizard')).toContain(id);
    expect(win.character.inventory.some((i) => i.id === 'sc')).toBe(false);
    const lose = copyFromScroll(c, lib, 'sc', highestSlotLevel(c), () => 0)!;
    expect(lose.success).toBe(false);
    expect(spellbookSpells(lose.character, 'wizard')).not.toContain(id);
    expect(lose.character.inventory.some((i) => i.id === 'sc')).toBe(false);
    expect(lose.character.currency.gp).toBe(500);
  });
});

describe('premade starting kits', () => {
  it('the Bard packs real instruments it is trained with, no "(your choice)" placeholder', () => {
    const p = PREMADES.find((x) => x.id === 'bard')!;
    const c = refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, 1), lib), lib);
    expect(c.inventory.some((i) => /your choice/i.test(i.name))).toBe(false);
    const trained = c.training.tools.split(', ');
    const instruments = c.inventory.filter((i) => trained.includes(i.name));
    expect(instruments.length).toBeGreaterThanOrEqual(2);
  });
});
