import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { ITEM_TABLES } from '../../content/extra/itemTables';
import { buildLibrary } from '../builder';
import { itemFromDef } from '../items';
import {
  addDraws,
  beansLeft,
  cardsLeft,
  countBeans,
  declareDraws,
  drawCard,
  drawIllusion,
  drawsLeft,
  plantBean,
  pullTrick,
  resetDeck,
  rollItemTable,
  rollPatches,
  tableKind,
  tipOutBeans,
} from '../itemTables';
import type { Item } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const item = (id: string) => itemFromDef(lib.items[id]);
/** An rng that always returns `v`. */
const fixed = (v: number) => () => v;

describe('Item tables', () => {
  it('every table covers its die exactly, and every table item exists in the catalogue', () => {
    for (const [id, table] of Object.entries(ITEM_TABLES)) {
      for (let n = 1; n <= table.die; n++) expect(table.rows.filter((r) => n >= r.min && n <= r.max), `${id} ${n}`).toHaveLength(1);
      for (const r of table.rows) expect(r.en && r.tr && r.name && r.nameTr, id).toBeTruthy();
    }
    for (const id of ['bag-of-beans', 'bag-of-tricks', 'deck-of-many-things', 'deck-of-illusions', 'wand-of-wonder', 'robe-of-useful-items', 'hat-of-many-spells', 'iron-flask']) {
      expect(lib.items[id], id).toBeDefined();
      expect(tableKind(id), id).toBeDefined();
    }
  });

  it('Bag of Beans: count 3d4, plant one (d100), tip the rest out', () => {
    const bag = countBeans(item('bag-of-beans'), fixed(0.99));
    expect(beansLeft(bag)).toBe(12);
    const planted = plantBean(bag, fixed(0))!;
    expect(beansLeft(planted.item)).toBe(11);
    expect(planted.result.roll).toBe(1);
    const tipped = tipOutBeans(planted.item, fixed(0))!;
    expect(tipped).toMatchObject({ beans: 11, damage: 5 });
    expect(beansLeft(tipped.item)).toBe(0);
    expect(plantBean(tipped.item)).toBeUndefined();
  });

  it('Bag of Tricks: three pulls a day from the chosen colour', () => {
    const def = lib.items['bag-of-tricks'];
    let bag: Item = { ...item('bag-of-tricks'), choice: 'rust' };
    for (let i = 0; i < 3; i++) {
      const res = pullTrick(bag, def, fixed(0))!;
      expect(res.result.row.name).toBe(ITEM_TABLES['bag-of-tricks-rust'].rows[0].name);
      bag = res.item;
    }
    expect(pullTrick(bag, def)).toBeUndefined();
  });

  it('Deck of Many Things: 13 cards, declared draws, Fool and Jester leave, Void stops', () => {
    const deck = item('deck-of-many-things');
    expect(cardsLeft(deck)).toHaveLength(13);
    expect(cardsLeft({ ...deck, choice: '22' })).toHaveLength(22);
    expect(drawCard(deck)).toBeUndefined();
    const ready = declareDraws(deck, 3);
    expect(drawsLeft(ready)).toBe(3);
    const rows = ITEM_TABLES['deck-of-many-things'].rows;
    const pick = (name: string) => {
      const left = cardsLeft(ready);
      const n = rows.find((r) => r.name === name)!.min;
      return (left.indexOf(n) + 0.5) / left.length;
    };
    const jester = drawCard(ready, fixed(pick('Jester')))!;
    expect(cardsLeft(jester.item)).toHaveLength(12);
    expect(drawsLeft(jester.item)).toBe(2);
    expect(jester.optionalDraws).toBe(2);
    expect(drawsLeft(addDraws(jester.item, 2))).toBe(4);
    const voided = drawCard(ready, fixed(pick('Void')))!;
    expect(drawsLeft(voided.item)).toBe(0);
    expect(cardsLeft(voided.item)).toHaveLength(13);
    expect(cardsLeft(resetDeck(jester.item))).toHaveLength(13);
  });

  it('Deck of Illusions: each card works once', () => {
    let deck = item('deck-of-illusions');
    expect(cardsLeft(deck)).toHaveLength(34);
    const seen = new Set<number>();
    for (let i = 0; i < 34; i++) {
      const res = drawIllusion(deck, fixed(0))!;
      seen.add(res.result.roll);
      deck = res.item;
    }
    expect(seen.size).toBe(34);
    expect(drawIllusion(deck)).toBeUndefined();
  });

  it('one-roll tables and the robe patches', () => {
    expect(rollItemTable('wand-of-wonder', fixed(0))?.roll).toBe(1);
    expect(rollItemTable('iron-flask', fixed(0.999))?.roll).toBe(100);
    expect(rollPatches(fixed(0))).toHaveLength(4);
    expect(rollPatches(fixed(0.999))).toHaveLength(16);
  });
});
