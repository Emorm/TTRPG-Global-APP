import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { ITEM_TABLES } from '../../content/extra/itemTables';
import { buildLibrary } from '../builder';
import { castSpell, castWays } from '../casting';
import { applyWonderCard } from '../deckOfWonder';
import { newCharacter } from '../factory';
import { cardsLeft, declareDraws, drawCard, tableKind } from '../itemTables';
import { itemFromDef, summarizeItems } from '../items';
import { longRest } from '../vitals';
import { buildRuleSet } from '../modules';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const deck = () => itemFromDef(lib.items['deck-of-wonder']);
const hero = (): Character => ({ ...newCharacter({ name: 'A', level: 5 }), hp: { current: 40, max: 40, temp: 0 } });
const pick = (name: string) => () => (ITEM_TABLES['deck-of-wonder'].rows.findIndex((r) => r.name === name) + 0.5) / 22;

describe('Deck of Wonder', () => {
  it('has 13 cards, or 22 in a full deck', () => {
    expect(tableKind('deck-of-wonder')).toBe('manyThings');
    expect(cardsLeft(deck())).toHaveLength(13);
    expect(cardsLeft({ ...deck(), choice: '22' })).toHaveLength(22);
  });
  it('cards return to the deck; Mystery leaves and draws again; Isolation stops', () => {
    const full = declareDraws({ ...deck(), choice: '22' }, 2);
    const night = drawCard(full, pick('Night'))!;
    expect(night.result.row.name).toBe('Night');
    expect(cardsLeft(night.item)).toHaveLength(22);
    const mystery = drawCard(full, pick('Mystery'))!;
    expect(cardsLeft(mystery.item)).toHaveLength(21);
    expect(mystery.item.counters?.toDraw).toBe(2);
    expect(drawCard(full, pick('Isolation'))!.item.counters?.toDraw).toBeUndefined();
    expect(drawCard(full, pick('Mischief'))!.optionalDraws).toBe(2);
  });
  it('applies numbers: Champion, Day, Beginning, End, Chaos', () => {
    const c = hero();
    const champ = applyWonderCard(c, lib.spells, 'Champion').character;
    expect(champ.effects?.[0].mods?.[0]).toMatchObject({ target: 'attack', value: 1 });
    const begin = applyWonderCard(c, lib.spells, 'Beginning', () => 0.5).character;
    expect(begin.hp.max).toBeGreaterThan(40);
    expect(begin.hp.current).toBe(begin.hp.max);
    const end = applyWonderCard(c, lib.spells, 'End', () => 0.5).character;
    expect(end.hp.max).toBe(28);
    expect(end.hp.current).toBe(28);
    const rested = (longRest(end, buildRuleSet(), { place: 'standard' }) as { result: { character: Character } }).result.character;
    expect(rested.hp.max).toBe(40);
    const chaos = applyWonderCard(c, lib.spells, 'Chaos').character;
    expect(chaos.effects?.[0].pickResistance).toContain('thunder');
    expect(summarizeItems(chaos, lib).resistances).toEqual([]);
  });
  it('End never takes the maximum below 10', () => {
    const low = { ...hero(), hp: { current: 14, max: 14, temp: 0 } };
    expect(applyWonderCard(low, lib.spells, 'End', () => 0.99).character.hp.max).toBe(10);
  });
  it('Lock gives Knock 1d3 times, then the spell is gone; Crown teaches Friends once', () => {
    const c = applyWonderCard(hero(), lib.spells, 'Lock', () => 0.01).character;
    const knock = c.spells.find((s) => s.spellId === 'knock')!;
    expect(knock.cast?.free).toMatchObject({ max: 1, once: true });
    const way = castWays(c, knock).find((w) => w.kind === 'free')!;
    expect(castSpell(c, knock.id, way)!.character.spells.some((s) => s.spellId === 'knock')).toBe(false);
    const friends = applyWonderCard(hero(), lib.spells, 'Crown').character;
    expect(friends.spells.filter((s) => s.spellId === 'friends')).toHaveLength(1);
    expect(applyWonderCard(friends, lib.spells, 'Crown').events[0].type).toBe('knownSpell');
  });
});
