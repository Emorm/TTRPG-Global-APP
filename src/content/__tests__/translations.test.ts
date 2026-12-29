import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS, turkishRulesText } from '../index';
import { TR_MAPS } from '../tr';
import { applyTranslations, buildTextIndex, textEntries } from '../translations';
import type { ContentPack } from '../types';

const tiny = (): ContentPack => ({
  id: 'p',
  name: 'P',
  version: 1,
  classes: [],
  subclasses: [],
  species: [{ id: 'naga', name: 'Naga', source: 'p', summary: 'Snake elves.', creatureType: 'Humanoid', sizes: ['medium'], speed: 20, features: [{ id: 'bite', name: 'Bite', level: 1, text: 'You bite.' }] }],
  backgrounds: [],
  feats: [],
  spells: [],
  items: [],
});

describe('Turkish rules text', () => {
  it('keys entries by list names and ids', () => {
    expect(textEntries(tiny()).map(([k]) => k)).toEqual(['species/naga#summary', 'species/naga/features/bite#text']);
  });

  it('merges a map into tr fields and finds copied text by its English', () => {
    const p = applyTranslations(tiny(), { 'species/naga/features/bite#text': 'Isırırsın.' });
    const bite = p.species[0].features[0];
    expect(bite.tr?.text).toBe('Isırırsın.');
    expect(buildTextIndex([p]).get('You bite.')).toBe('Isırırsın.');
  });

  it('every Turkish text still has its English source (none left behind by content changes)', () => {
    for (const [packId, map] of Object.entries(TR_MAPS)) {
      const pack = BUILT_IN_PACKS.find((p) => p.id === packId);
      expect(pack, packId).toBeDefined();
      const keys = new Set(textEntries(pack!).map(([k]) => k));
      const stale = Object.keys(map).filter((k) => !keys.has(k));
      expect(stale, packId).toEqual([]);
    }
  });

  it('the sheet lookup works for built-in text', () => {
    if (!TR_MAPS.srd) return;
    const [key, entry, field] = textEntries(BUILT_IN_PACKS.find((p) => p.id === 'srd')!).find(([k]) => TR_MAPS.srd[k])!;
    expect(turkishRulesText(entry[field] as string)).toBe(TR_MAPS.srd[key]);
  });
});
