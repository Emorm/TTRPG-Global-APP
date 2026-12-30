import { describe, expect, it } from 'vitest';

import { FACILITIES } from '../../content/bastions';
import {
  addFacility,
  armoryStockCost,
  attackDice,
  defenderCapacity,
  enlargeBasicRoom,
  eventFor,
  facilityProblem,
  newBastion,
  removeFacility,
  rollBastionEvent,
  specialFacilityCount,
  takeBastionTurn,
  type Bastion,
  type TurnResult,
} from '../bastions';
import { newCharacter } from '../factory';
import type { Character } from '../types';

/** Rng that returns the given dice faces in order (for dice of the given sides). */
const faces = (pairs: [number, number][]) => {
  let i = 0;
  return () => {
    const [face, sides] = pairs[i++ % pairs.length];
    return (face - 0.5) / sides;
  };
};

const hero = (level: number, bastion?: Bastion): Character => ({ ...newCharacter({ name: 'B' }), level, bastion });
const ok = (r: TurnResult | string): TurnResult => {
  if (typeof r === 'string') throw new Error(r);
  return r;
};

describe('bastion facilities', () => {
  it('every facility has a unique id and at least one order option', () => {
    expect(new Set(FACILITIES.map((f) => f.id)).size).toBe(FACILITIES.length);
    expect(FACILITIES.every((f) => f.options.length > 0 && [5, 9, 13, 17].includes(f.level))).toBe(true);
  });

  it('special facility count grows at 5, 9, 13 and 17', () => {
    expect([4, 5, 8, 9, 13, 17, 20].map(specialFacilityCount)).toEqual([0, 2, 2, 4, 5, 6, 6]);
  });

  it('checks level, room and duplicates', () => {
    let b = newBastion();
    expect(facilityProblem(b, 5, 'archive')).toBe('level');
    b = addFacility(b, 5, 'barrack');
    expect(facilityProblem(b, 5, 'barrack')).toBe('duplicate');
    b = addFacility(b, 5, 'garden');
    expect(facilityProblem(b, 5, 'garden')).toBe('full');
    expect(facilityProblem(b, 9, 'garden')).toBeUndefined();
    b = addFacility(b, 9, 'garden');
    expect(b.facilities.map((f) => f.key)).toEqual(['barrack-1', 'garden-1', 'garden-2']);
  });

  it('a Barrack houses 12 defenders, 25 enlarged; removing it sends them away', () => {
    let b = addFacility(newBastion(), 5, 'barrack');
    expect(defenderCapacity(b)).toBe(12);
    b = { ...b, facilities: [{ ...b.facilities[0], enlarged: true }], defenders: 20 };
    expect(defenderCapacity(b)).toBe(25);
    expect(removeFacility(b, 'barrack-1').defenders).toBe(0);
  });

  it('enlarges a basic room one step', () => {
    const b = enlargeBasicRoom(newBastion(), 'b1');
    expect(b.basic[0].size).toBe('roomy');
    expect(enlargeBasicRoom(enlargeBasicRoom(b, 'b1'), 'b1').basic[0].size).toBe('vast');
  });

  it('Armory stock costs 100 + 100 per defender, half with a Smithy', () => {
    const b = { ...addFacility(newBastion(), 5, 'armory'), defenders: 4 };
    expect(armoryStockCost(b)).toBe(500);
    expect(armoryStockCost(addFacility(b, 5, 'smithy'))).toBe(250);
  });
});

describe('bastion events', () => {
  it('maps the d100', () => {
    expect([1, 50, 51, 56, 59, 64, 73, 77, 80, 84, 92, 99, 100].map(eventFor)).toEqual([
      'allIsWell', 'allIsWell', 'attack', 'criminalHireling', 'opportunity', 'friendlyVisitors', 'guest',
      'lostHirelings', 'magicalDiscovery', 'refugees', 'requestForAid', 'treasure', 'treasure',
    ]);
  });

  it('an Attack kills a defender per 1; walls take away two dice', () => {
    const b = { ...addFacility(newBastion(), 5, 'barrack'), defenders: 5 };
    expect(attackDice(b)).toBe(6);
    expect(attackDice({ ...b, walled: true }, 1)).toBe(3);
    const rng = faces([[60, 100], [1, 6], [1, 6], [3, 6], [6, 6], [2, 6], [1, 6]]);
    const e = rollBastionEvent(b, rng, 'attack');
    expect(e.dice).toEqual([1, 1, 3, 6, 2, 1]);
    expect(e.defendersLost).toBe(3);
  });

  it('with no defenders an Attack shuts a facility', () => {
    const b = addFacility(newBastion(), 5, 'garden');
    const e = rollBastionEvent(b, faces([[1, 6]]), 'attack');
    expect(e.shut).toBe('garden-1');
    expect(e.defendersLost).toBeUndefined();
  });

  it('Request for Aid pays in full on 10 or more, else half and a defender', () => {
    const b = { ...newBastion(), defenders: 2 };
    const good = rollBastionEvent(b, faces([[95, 100], [6, 6], [5, 6], [4, 6]]), 'requestForAid');
    expect(good).toMatchObject({ gold: 400, dice: [6, 5] });
    const bad = rollBastionEvent(b, faces([[95, 100], [2, 6], [3, 6], [3, 6]]), 'requestForAid');
    expect(bad).toMatchObject({ gold: 150, defendersLost: 1 });
  });
});

describe('bastion turns', () => {
  it('needs a Bastion and level 5', () => {
    expect(takeBastionTurn(hero(5), { maintain: true, orders: [] })).toBe('noBastion');
    expect(takeBastionTurn(hero(4, newBastion()), { maintain: true, orders: [] })).toBe('level');
  });

  it('Recruit fills the Barrack 4 at a time; Armory stock is reported', () => {
    let b = addFacility(newBastion(), 5, 'barrack');
    b = addFacility(b, 5, 'armory');
    const r = ok(
      takeBastionTurn(hero(5, b), {
        maintain: false,
        orders: [
          { facility: 'barrack-1', option: 'Recruit Defenders' },
          { facility: 'armory-1', option: 'Stock Armory' },
        ],
      }),
    );
    expect(r.character.bastion).toMatchObject({ defenders: 4, armoryStocked: true, turn: 1, idleTurns: 0 });
    expect(r.log).toMatchObject({ recruited: 4, cost: 500 });
  });

  it('maintaining rolls an event and pays gold into GP', () => {
    const c = hero(5, newBastion());
    const r = ok(takeBastionTurn(c, { maintain: true, orders: [], forcedEvent: 'friendlyVisitors' }, faces([[70, 100], [3, 6]])));
    expect(r.log.event).toMatchObject({ kind: 'friendlyVisitors', gold: 300 });
    expect(r.character.currency.gp).toBe(c.currency.gp + 300);
  });

  it('a shut facility sits out the next turn', () => {
    const b = addFacility(newBastion(), 5, 'barrack');
    const r1 = ok(takeBastionTurn(hero(5, b), { maintain: true, orders: [], forcedEvent: 'lostHirelings' }, faces([[78, 100], [1, 1]])));
    const order = { facility: 'barrack-1', option: 'Recruit Defenders' };
    const r2 = ok(takeBastionTurn(r1.character, { maintain: false, orders: [order] }));
    expect(r2.log.orders).toEqual([]);
    const r3 = ok(takeBastionTurn(r2.character, { maintain: false, orders: [order] }));
    expect(r3.log.orders).toEqual([order]);
  });

  it('a Bastion left idle for as many turns as the level is lost', () => {
    let c = hero(5, newBastion());
    for (let i = 0; i < 4; i++) c = ok(takeBastionTurn(c, { maintain: false, orders: [] })).character;
    expect(c.bastion?.idleTurns).toBe(4);
    const last = ok(takeBastionTurn(c, { maintain: false, orders: [] }));
    expect(last.lost).toBe(true);
    expect(last.character.bastion).toBeUndefined();
  });
});
