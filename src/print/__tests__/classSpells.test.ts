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

  it('takes in the expansions the table uses, saying where each comes from, but no 2014 or playtest spells', () => {
    const druid = applyBuild(newCharacter({ name: 'D' }), fillChoices({ ...b, classes: [{ classId: 'druid', level: 9 }] }, lib, []), lib);
    const list = classListSpells(druid, lib);
    const moonfire = list.find((s) => s.name === 'Moonfire');
    expect(moonfire?.from).toMatch(/World of Warcraft/);
    expect(list.some((s) => s.from && /Arcana Unleashed/i.test(s.from))).toBe(true);
    const sources = new Set(list.map((s) => lib.spells[s.id.replace('list:', '')]?.source));
    expect([...sources].some((x) => !x || x.endsWith('2014') || x === 'ua')).toBe(false);
    // One card per spell name.
    expect(new Set(list.map((s) => s.name)).size).toBe(list.length);
  });

  it('the Spells preset prints them, with the save DC and attack left empty', () => {
    const opts = presetOptions(ch, defaultPrintOptions(ch), 'spells');
    expect(opts.allClassSpells).toBe(true);
    expect(opts.blankNumbers).toBe(true);
    const html = buildSheetHtml(ch, opts, lib.beasts, classListSpells(ch, lib));
    expect(html).toContain('True Resurrection');
  });

  it('class spells start on the third spell page: 8 cards, then 12, then the class pages', () => {
    const opts = presetOptions(ch, defaultPrintOptions(ch), 'spells');
    const html = buildSheetHtml(ch, opts, lib.beasts, classListSpells(ch, lib));
    const name = (i: number) => new RegExp(`data-field="spells\\[${i}\\]\\.name" data-type="text"><span class="oa-v">([^<]*)<`).exec(html)?.[1];
    const level = (i: number) => new RegExp(`data-field="spells\\[${i}\\]\\.level" data-type="text"><span class="oa-v">([^<]*)<`).exec(html)?.[1];
    // Cards 0–19 (pages 7 and 8) hold the cantrips and extras with room to spare; the class spells start at card 20 (page 9).
    expect(level(0)).toBe('0');
    expect(name(19)).toBeUndefined();
    expect(level(20)).toBe('1');
    const bless = [...html.matchAll(/data-field="spells\[(\d+)\]\.name" data-type="text"><span class="oa-v">Bless</g)].map((m) => Number(m[1]));
    expect(bless.length).toBeGreaterThan(0);
    expect(Math.min(...bless)).toBeGreaterThanOrEqual(20);
  });
});
