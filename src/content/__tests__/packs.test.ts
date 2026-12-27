import { describe, expect, it } from 'vitest';

import { buildLibrary } from '../../rules/builder';
import { BUILT_IN_PACKS } from '../index';
import {
  copyItem,
  emptyPack,
  exportPack,
  importPack,
  newFeature,
  newItem,
  parseItemLines,
  formatItemLines,
  parseUses,
  splitList,
  removeItem,
  slugify,
  tidy,
  usablePack,
  uniqueId,
  upsertItem,
  validateItem,
  validatePack,
} from '../packs';
import type { BackgroundDef, SpeciesDef } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const known = { feats: Object.keys(lib.feats), classes: Object.keys(lib.classes), spells: Object.keys(lib.spells) };

describe('content packs', () => {
  it('makes ids from names, Turkish letters included', () => {
    expect(slugify('Circle of the Sea!')).toBe('circle-of-the-sea');
    expect(slugify('Deniz Kızı Şarkısı')).toBe('deniz-kizi-sarkisi');
    expect(slugify("Hunter's Mark")).toBe('hunters-mark');
    expect(uniqueId('Naga', ['naga', 'naga-2'])).toBe('naga-3');
    expect(uniqueId('!!!', [])).toBe('item');
  });

  it('never gives a user pack a built-in id', () => {
    expect(emptyPack('srd', []).id).not.toBe('srd');
    expect(emptyPack('My stuff', ['pack-my-stuff']).id).toBe('pack-my-stuff-2');
  });

  it('starts new items valid', () => {
    for (const kind of ['species', 'backgrounds', 'feats', 'subclasses'] as const) {
      const item = newItem(kind, 'Test thing', 'pack-x', []);
      expect(item.source).toBe('pack-x');
      expect(validateItem(kind, item, { feats: new Set(known.feats), classes: new Set(known.classes), spells: new Set(known.spells) })).toEqual([]);
    }
  });

  it('adds, renames and removes items', () => {
    let pack = emptyPack('Mine', []);
    const sp = newItem('species', 'Selkie', pack.id, []) as SpeciesDef;
    pack = upsertItem(pack, 'species', sp);
    pack = upsertItem(pack, 'species', { ...sp, speed: 35 });
    expect(pack.species).toHaveLength(1);
    expect(pack.species[0].speed).toBe(35);
    pack = upsertItem(pack, 'species', { ...sp, id: 'selkie-2' }, sp.id);
    expect(pack.species.map((s) => s.id)).toEqual(['selkie-2']);
    pack = removeItem(pack, 'species', 'selkie-2');
    expect(pack.species).toEqual([]);
  });

  it('copies built-in content so it overrides the original in the builder', () => {
    const naga = lib.species.naga;
    let pack = emptyPack('Fixes', []);
    const copy = copyItem(naga, pack.id);
    expect(copy.id).toBe('naga');
    expect(copy.source).toBe(pack.id);
    copy.features[0].name = 'Changed';
    expect(naga.features[0].name).not.toBe('Changed'); // a deep copy
    pack = upsertItem(pack, 'species', copy);
    const merged = buildLibrary([...BUILT_IN_PACKS, pack]);
    expect(merged.species.naga.source).toBe(pack.id);
  });

  it('exports and imports a pack file', () => {
    let pack = emptyPack('Sea folk', []);
    const bg = newItem('backgrounds', 'Pearl Diver', pack.id, []) as BackgroundDef;
    pack = upsertItem(pack, 'backgrounds', { ...bg, skills: ['athletics', 'survival'] });
    const text = exportPack(pack);
    const res = importPack(text);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.pack).toEqual(pack);
    expect(res.issues).toEqual([]);
  });

  it('reads bare packs, renames built-in ids and stamps the source', () => {
    const res = importPack(JSON.stringify({ id: 'srd', name: 'Sneaky', feats: [{ id: 'lucky-2', name: 'Lucky 2', category: 'origin', text: 'x', source: 'srd' }] }));
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.pack.id).not.toBe('srd');
    expect(res.pack.feats[0].source).toBe(res.pack.id);
    expect(res.pack.species).toEqual([]);
  });

  it('refuses files that are not packs', () => {
    expect(importPack('{nope')).toMatchObject({ ok: false, error: 'json' });
    expect(importPack('[1,2]')).toMatchObject({ ok: false, error: 'notPack' });
    expect(importPack('{"name":"x"}')).toMatchObject({ ok: false, error: 'notPack' });
  });

  it('lists problems with paths', () => {
    let pack = emptyPack('Broken', []);
    const bg = newItem('backgrounds', 'Bad', pack.id, []) as BackgroundDef;
    pack = upsertItem(pack, 'backgrounds', { ...bg, abilities: ['str', 'str', 'dex'], feat: 'no-such-feat' });
    const sp = newItem('species', 'Odd', pack.id, []) as SpeciesDef;
    const f = { ...newFeature('Trait', 0, []), grants: { spells: [{ id: 'no-spell' }], skills: ['flying' as never] } };
    pack = upsertItem(pack, 'species', { ...sp, features: [f] });
    const issues = validatePack(pack, known);
    const paths = issues.map((i) => `${i.path}:${i.code}`);
    expect(paths).toContain('backgrounds[0].abilities:value');
    expect(paths).toContain('backgrounds[0].feat:unknownFeat');
    expect(paths).toContain('species[0].features[0].level:value');
    expect(paths).toContain('species[0].features[0].grants.spells:unknownSpell');
    expect(paths).toContain('species[0].features[0].grants.skills:value');
  });

  it('drops empty optional fields', () => {
    expect(tidy({ id: 'a', choices: [], grants: { skills: [] }, features: [], text: '' })).toEqual({ id: 'a', choices: [], features: [] });
    expect(tidy({ skills: [], features: [{ id: 'f', choices: [], grants: { skills: [] } }] })).toEqual({ skills: [], features: [{ id: 'f' }] });
  });

  it('reads the form text fields', () => {
    expect(splitList('Torch, Rope;\nRations ,')).toEqual(['Torch', 'Rope', 'Rations']);
    const items = parseItemLines('2x Torch\nRope x3\n\nBedroll');
    expect(items).toEqual([{ name: 'Torch', quantity: 2 }, { name: 'Rope', quantity: 3 }, { name: 'Bedroll' }]);
    expect(formatItemLines(items)).toBe('2x Torch\n3x Rope\nBedroll');
    expect(parseUses('3')).toBe(3);
    expect(parseUses('PB')).toBe('pb');
    expect(parseUses('mod:wis')).toBe('mod:wis');
    expect(parseUses('col:rages')).toBe('col:rages');
    expect(parseUses('lots')).toBeUndefined();
  });

  it('keeps broken items out of the builder', () => {
    const res = importPack(JSON.stringify({ name: 'Half done', species: [{ id: 'blob', name: 'Blob' }, { ...newItem('species', 'Fine', 'x', []) }] }));
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(usablePack(res.pack).species.map((s) => s.id)).toEqual(['fine']);
  });
  it('imports and checks items', () => {
    const res = importPack(
      JSON.stringify({
        id: 'loot',
        name: 'Loot',
        items: [
          { id: 'lucky-ring', name: 'Lucky Ring', category: 'ring', rarity: 'rare', attunement: true, effects: { saves: 1 }, text: 'Shiny.' },
          { id: 'bad', name: 'Bad', category: 'spaceship', effects: { resistances: ['sparkle'] }, text: 'x' },
        ],
      }),
    );
    if (!res.ok) throw new Error('import failed');
    expect(res.pack.items.map((i) => i.source)).toEqual(['loot', 'loot']);
    expect(res.issues.map((i) => i.detail)).toEqual(expect.arrayContaining(['spaceship', 'sparkle']));
    expect(usablePack({ ...res.pack, items: undefined as never }).items).toEqual([]);
  });
});
