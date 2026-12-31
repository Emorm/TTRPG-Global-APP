/**
 * The print must not change or lose anything on its way to the sheet. Every spell in the library goes
 * through the same steps as a character's: its card (or cards) must say what the content says, and every
 * value the character JSON holds must land in a field of the printed sheet.
 */
import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { newCharacter, type Spell } from '../../rules';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter, spellFields } from '../../rules/builder';
import { getPath } from '../ocean/fill';
import { isPlainRoll, toOceanAbyss } from '../ocean/toOcean';
import { buildSheetHtml, defaultPrintOptions, presetOptions } from '../sheet';
import { classListSpells } from '../classSpells';

const lib = buildLibrary(BUILT_IN_PACKS);
const words = (s: string) => s.split(/\s+/).filter(Boolean);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

describe('every spell prints as the content says', () => {
  const caster = newCharacter({ name: 'Audit', className: 'wizard', level: 20, abilities: { str: 10, dex: 10, con: 10, int: 20, wis: 10, cha: 10 } });

  for (const [layout, per] of [['12 cards', 12], ['8 cards', 8]] as const) {
    it(`no field is changed or lost (${layout} a page)`, () => {
      const problems: string[] = [];
      for (const def of Object.values(lib.spells)) {
        const sp: Spell = { ...spellFields(def), id: def.id, prepared: true, notes: def.text, origin: 'class' } as Spell;
        const data = toOceanAbyss({ ...caster, spells: [sp] }, {}, { spellCards: per });
        const cards = (data.spells ?? []).filter((c) => c.name);
        const card = cards[0];
        const same = (field: string, ours: unknown, want: unknown) => {
          if ((ours ?? '') !== (want ?? '')) problems.push(`${def.id}: ${field} "${String(ours)}" ≠ "${String(want)}"`);
        };
        // The name carries its version tag, "(UA)" or "(2014)", as everywhere in the app.
        same('name', card.name, spellFields(def).name);
        same('level', card.level, String(def.level));
        same('castingTime', card.castingTime, def.castingTime || undefined);
        same('range', card.range, def.range || undefined);
        same('duration', card.duration, def.duration || undefined);
        same('attackOrSave', card.attackOrSave, def.attackOrSave || undefined);
        same('concentration', !!card.concentration, !!def.concentration);
        same('ritual', !!card.ritual, !!def.ritual);
        same('verbal', !!card.verbal, !!def.components?.v);
        same('somatic', !!card.somatic, !!def.components?.s);
        same('material', !!card.material, !!def.components?.m);
        // The text, over the card and any "(continued)" cards, keeps every word of the content.
        const text = cards.map((c) => c.description ?? '').join(' ');
        const missing = words(def.text).filter((w) => !text.includes(w));
        if (missing.length) problems.push(`${def.id}: text loses ${missing.slice(0, 5).join(' ')}`);
        // The upcast rule is on the card or in its text.
        if (def.upcast && card.upcast !== def.upcast && !text.includes(def.upcast)) problems.push(`${def.id}: upcast lost`);
        // The effect is as written, or worked out from a plain roll; a richer one is never cut down.
        if (def.effect && card.effect !== def.effect && !isPlainRoll(def.effect)) problems.push(`${def.id}: effect "${card.effect}" ≠ "${def.effect}"`);
        if (cards.slice(1).some((c) => c.name !== `${card.name} (continued)`)) problems.push(`${def.id}: stray card`);
      }
      expect(problems).toEqual([]);
    });
  }

  it('a rich effect keeps every part, with the worked-out numbers in the text', () => {
    const dirge = lib.spells['dirge'];
    const sp = { ...spellFields(dirge), id: 'dirge', prepared: true, notes: dirge.text, origin: 'class' } as Spell;
    const card = toOceanAbyss({ ...caster, spells: [sp] }).spells![0];
    expect(card.effect).toBe(dirge.effect);
    expect(card.effect).toContain('Prone');
    expect(card.description).toMatch(/^Now: /);
  });
});

describe('every value of a character lands on the printed sheet', () => {
  // The leaves of the character JSON (text written into the sheet), with their paths.
  const leaves = (o: unknown, path = ''): [string, string][] => {
    if (o === undefined || o === null || o === '' || typeof o === 'boolean' || typeof o === 'number') return [];
    if (typeof o === 'string') return [[path, o]];
    if (Array.isArray(o)) return o.every((x) => typeof x === 'string') ? [] : o.flatMap((x, i) => leaves(x, `${path}[${i}]`));
    return Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  };

  for (const p of PREMADES) {
    for (const level of [3, 20]) {
      it(`${p.id} ${level}: every written value is printed (all presets and layouts)`, () => {
        const ch = refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
        const d = defaultPrintOptions(ch);
        for (const opts of [d, presetOptions(ch, d, 'full'), { ...presetOptions(ch, d, 'full'), spellCards: 8 as const, featureCards: 6 as const, statBlocks: true }]) {
          const list = opts.allClassSpells ? classListSpells(ch, lib) : [];
          const data = toOceanAbyss(ch, lib.beasts, { ...opts, listSpells: list, items: lib.items, classes: lib.classes, statBlocks: opts.statBlocks, spellCards: opts.spellCards, featureCards: opts.featureCards });
          const html = buildSheetHtml(ch, opts, lib.beasts, list, lib);
          const fields = new Set([...html.matchAll(/data-field="([^"]+)"/g)].map((m) => m[1]));
          const lost: string[] = [];
          for (const [path, value] of leaves(data)) {
            if (path === 'schema' || path === 'profile.portrait') continue;
            if (!fields.has(path)) lost.push(`${path} (no field)`);
            else if (!html.includes(esc(value).split('\n')[0])) lost.push(`${path} (not written)`);
          }
          expect(lost).toEqual([]);
          // It really looked: a whole character is well over a hundred written values.
          expect(leaves(data).length).toBeGreaterThan(100);
          expect(getPath(data, 'identity.name')).toBe(ch.name);
          // Always an even number of pages, at least 26, so it prints double-sided.
          const pages = html.match(/<div class="page"/g)!.length;
          expect(pages % 2).toBe(0);
          expect(pages).toBeGreaterThanOrEqual(26);
        }
      }, 30_000);
    }
  }
});
