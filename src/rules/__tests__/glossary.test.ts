import { describe, expect, it } from 'vitest';

import en from '../../i18n/en';
import tr from '../../i18n/tr';
import { GLOSSARY, glossaryId, splitTerms } from '../glossary';

const get = (dict: unknown, key: string) => key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], dict);

describe('glossary', () => {
  it('has a name and an explanation for every term, in English and Turkish', () => {
    for (const [id, g] of Object.entries(GLOSSARY)) {
      for (const dict of [en, tr]) {
        expect(typeof get(dict, g.name), `${id} name`).toBe('string');
        expect(typeof get(dict, g.text), `${id} text`).toBe('string');
      }
    }
  });
  it('finds terms in rules text and gives the text back', () => {
    const text = 'As a Bonus Action you knock it Prone; it has Disadvantage until a Short Rest. Advantage, not Disadvantage.';
    const pieces = splitTerms(text);
    expect(pieces.map((p) => p.text).join('')).toBe(text);
    expect(pieces.filter((p) => p.term).map((p) => p.term)).toEqual(['bonusAction', 'condition-prone', 'disadvantage', 'shortRest', 'advantage', 'disadvantage']);
  });
  it('links weapon properties only in property lists', () => {
    expect(splitTerms('Bright Light and Heavy rain').some((p) => p.term)).toBe(false);
    expect(splitTerms('1d8 Slashing, Finesse, Light, mastery Nick', true).filter((p) => p.term).map((p) => p.term)).toEqual(['finesse', 'light', 'mastery-nick']);
  });
  it('names whole terms', () => {
    expect(glossaryId('Prone')).toBe('condition-prone');
    expect(glossaryId('Reaction')).toBe('reaction');
    expect(glossaryId('Wisdom saving throw')).toBeUndefined();
  });
});
