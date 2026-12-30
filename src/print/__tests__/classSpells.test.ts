import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { newCharacter } from '../../rules';
import { applyBuild, buildLibrary, fillChoices, newBuild, type Build } from '../../rules/builder';
import { classListSpells } from '../classSpells';
import { buildSheetHtml, defaultPrintOptions, presetOptions } from '../sheet';

const lib = buildLibrary(BUILT_IN_PACKS);

describe('printing every class spell', () => {
  const b: Build = fillChoices({ ...newBuild(), speciesId: 'human', size: 'medium', backgroundId: 'acolyte', bgBonus: { wis: 2, cha: 1 }, base: { str: 13, dex: 8, con: 14, int: 10, wis: 15, cha: 12 }, classes: [{ classId: 'cleric', level: 9, subclassId: 'life-domain' }] }, lib, []);
  const ch = applyBuild(newCharacter({ name: 'Cleric' }), b, lib);

  it('a level 9 Cleric gets every Cleric spell of every level, not the ones already on the sheet', () => {
    const list = classListSpells(ch, lib);
    const names = list.map((s) => s.name);
    expect(names).toContain('True Resurrection');
    expect(list.every((s) => !s.prepared && s.level >= 1)).toBe(true);
    const own = new Set(ch.spells.map((s) => s.spellId));
    expect(list.some((s) => own.has(s.spellId))).toBe(false);
  });

  it('the Spells preset prints them, with the save DC and attack left empty', () => {
    const opts = presetOptions(ch, defaultPrintOptions(ch, 'en'), 'spells');
    expect(opts.allClassSpells).toBe(true);
    expect(opts.blankNumbers).toBe(true);
    const html = buildSheetHtml(ch, opts, lib.beasts, classListSpells(ch, lib));
    expect(html).toContain('True Resurrection');
  });

  it('class spells start on the third spell page: 8 cards, then 12, then the class pages', () => {
    const opts = presetOptions(ch, defaultPrintOptions(ch, 'en'), 'spells');
    const html = buildSheetHtml(ch, opts, lib.beasts, classListSpells(ch, lib));
    const pages = html.split('<section class="page">').slice(1);
    const spellPages = pages.filter((p) => p.includes('class="card"') && /Spell|spell/.test(p));
    const count = (p: string) => (p.match(/<div class="card">/g) ?? []).length;
    expect(count(spellPages[0])).toBe(8);
    expect(count(spellPages[1])).toBe(12);
    expect(spellPages[2]).toContain('Bless');
    expect(spellPages[0]).not.toContain('Bless');
    expect(spellPages[1]).not.toContain('Bless');
  });
});
