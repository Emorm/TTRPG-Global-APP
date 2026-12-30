/**
 * Bastions (2024 rules): a home base that grows with the character from level 5. Special facilities
 * come free with level; basic rooms and walls are bought. Every 7 days is a Bastion turn: each
 * facility carries out an order, or the whole Bastion is maintained, which rolls a Bastion event.
 */
import { BASIC_FACILITIES, FACILITIES, type BasicFacility, type BastionOrder, type FacilityDef, type FacilitySpace } from '../content/bastions';
import { rollDie, type Rng } from './dice';
import type { Character } from './types';

export interface BastionFacility {
  /** Unique within the Bastion (a second Garden needs its own). */
  key: string;
  /** FacilityDef id. */
  id: string;
  enlarged?: boolean;
  /** Chosen kind (Garden type, Workshop tools, guild...), free text. */
  note?: string;
  /** Shut by an event until this turn number has passed. */
  shutUntil?: number;
}

export interface BasicRoom {
  key: string;
  kind: BasicFacility;
  size: FacilitySpace;
}

export interface BastionOrderPick {
  facility: string; // BastionFacility.key
  option: string; // FacilityDef option name
}

export type BastionEventKind =
  | 'allIsWell'
  | 'attack'
  | 'criminalHireling'
  | 'opportunity'
  | 'friendlyVisitors'
  | 'guest'
  | 'lostHirelings'
  | 'magicalDiscovery'
  | 'refugees'
  | 'requestForAid'
  | 'treasure';

export type GuestKind = 'renowned' | 'sanctuary' | 'mercenary' | 'monster';

export interface BastionEvent {
  kind: BastionEventKind;
  roll: number;
  /** Gold gained (added to the character's GP). */
  gold?: number;
  /** Gold the event asks for (a bribe, an investment), paid only if the player wants to. */
  cost?: number;
  defendersLost?: number;
  defendersGained?: number;
  /** A facility shut for the next turn. */
  shut?: string;
  guest?: GuestKind;
  refugees?: number;
  /** Attack dice rolled, for the log. */
  dice?: number[];
}

export interface BastionTurnLog {
  turn: number;
  maintain: boolean;
  orders: BastionOrderPick[];
  event?: BastionEvent;
  /** Costs the orders call for (Armory stock), reported, not paid. */
  cost?: number;
  recruited?: number;
}

export interface Bastion {
  name?: string;
  basic: BasicRoom[];
  facilities: BastionFacility[];
  defenders: number;
  /** Bastion turns taken so far. */
  turn: number;
  /** Defensive walls fully enclose the Bastion (Attack rolls 2 fewer dice). */
  walled?: boolean;
  /** 5-ft. squares of wall built. */
  wallSquares?: number;
  armoryStocked?: boolean;
  /** Turns in a row with no orders and no maintenance. */
  idleTurns: number;
  log: BastionTurnLog[];
}

/** Level a character must reach to have a Bastion. */
export const BASTION_LEVEL = 5;
export const BASTION_TURN_DAYS = 7;
export const BASIC_SPACE_SQUARES: Record<FacilitySpace, number> = { cramped: 4, roomy: 16, vast: 36 };
export const BASIC_ADD_COST: Record<FacilitySpace, { gp: number; days: number }> = {
  cramped: { gp: 500, days: 20 },
  roomy: { gp: 1000, days: 45 },
  vast: { gp: 3000, days: 125 },
};
export const BASIC_ENLARGE_COST: Partial<Record<FacilitySpace, { gp: number; days: number; to: FacilitySpace }>> = {
  cramped: { gp: 500, days: 25, to: 'roomy' },
  roomy: { gp: 2000, days: 80, to: 'vast' },
};
export const WALL_COST = { gp: 250, days: 10 };
export const ENLARGE_SPECIAL_COST = 2000;

export function facilityDef(id: string): FacilityDef | undefined {
  return FACILITIES.find((f) => f.id === id);
}

/** Special facilities a character of this level may have. */
export function specialFacilityCount(level: number): number {
  if (level >= 17) return 6;
  if (level >= 13) return 5;
  if (level >= 9) return 4;
  if (level >= BASTION_LEVEL) return 2;
  return 0;
}

/** Facilities that may appear more than once. */
const REPEATABLE = new Set(['garden']);

export function newBastion(name?: string): Bastion {
  return {
    name,
    basic: [
      { key: 'b1', kind: 'bedroom', size: 'cramped' },
      { key: 'b2', kind: 'courtyard', size: 'roomy' },
    ],
    facilities: [],
    defenders: 0,
    turn: 0,
    idleTurns: 0,
    log: [],
  };
}

export type AddProblem = 'level' | 'full' | 'duplicate' | 'unknown';

/** Why a facility can't be added, or undefined when it can. */
export function facilityProblem(b: Bastion, level: number, id: string): AddProblem | undefined {
  const def = facilityDef(id);
  if (!def) return 'unknown';
  if (level < def.level) return 'level';
  if (b.facilities.length >= specialFacilityCount(level)) return 'full';
  if (!REPEATABLE.has(id) && b.facilities.some((f) => f.id === id)) return 'duplicate';
  return undefined;
}

function nextKey(prefix: string, taken: string[]): string {
  let n = 1;
  while (taken.includes(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}

export function addFacility(b: Bastion, level: number, id: string): Bastion {
  if (facilityProblem(b, level, id)) return b;
  const key = nextKey(`${id}-`, b.facilities.map((f) => f.key));
  return { ...b, facilities: [...b.facilities, { key, id }] };
}

export function removeFacility(b: Bastion, key: string): Bastion {
  const facilities = b.facilities.filter((f) => f.key !== key);
  return { ...b, facilities, defenders: Math.min(b.defenders, defenderCapacity({ ...b, facilities })) };
}

export function updateFacility(b: Bastion, key: string, patch: Partial<BastionFacility>): Bastion {
  return { ...b, facilities: b.facilities.map((f) => (f.key === key ? { ...f, ...patch } : f)) };
}

export function addBasicRoom(b: Bastion, kind: BasicFacility, size: FacilitySpace): Bastion {
  if (!BASIC_FACILITIES.includes(kind)) return b;
  const key = nextKey('b', b.basic.map((r) => r.key));
  return { ...b, basic: [...b.basic, { key, kind, size }] };
}

export function enlargeBasicRoom(b: Bastion, key: string): Bastion {
  return {
    ...b,
    basic: b.basic.map((r) => {
      const up = BASIC_ENLARGE_COST[r.size];
      return r.key === key && up ? { ...r, size: up.to } : r;
    }),
  };
}

export function removeBasicRoom(b: Bastion, key: string): Bastion {
  return { ...b, basic: b.basic.filter((r) => r.key !== key) };
}

/** Bastion Defenders the Bastion can house (Barracks and other recruiting facilities). */
export function defenderCapacity(b: Pick<Bastion, 'facilities'>): number {
  return b.facilities.reduce((sum, f) => {
    const d = facilityDef(f.id)?.defenders;
    if (!d) return sum;
    return sum + (f.enlarged && d.enlargedMax ? d.enlargedMax : d.max);
  }, 0);
}

/** Dice rolled for an Attack: six, two fewer behind full walls, one fewer per War Room lieutenant or similar. */
export function attackDice(b: Bastion, lieutenants = 0): number {
  const fromFacilities = b.facilities.filter((f) => f.id === 'tournament-field').length;
  return Math.max(0, 6 - (b.walled ? 2 : 0) - lieutenants - fromFacilities);
}

export function hasFacility(b: Bastion, id: string): boolean {
  return b.facilities.some((f) => f.id === id);
}

/** Cost of stocking the Armory: 100 GP plus 100 per defender, halved with a Smithy. */
export function armoryStockCost(b: Bastion): number {
  const base = 100 + 100 * b.defenders;
  return hasFacility(b, 'smithy') ? Math.floor(base / 2) : base;
}

/** The d100 Bastion events table. */
export const BASTION_EVENTS: { upTo: number; kind: BastionEventKind }[] = [
  { upTo: 50, kind: 'allIsWell' },
  { upTo: 55, kind: 'attack' },
  { upTo: 58, kind: 'criminalHireling' },
  { upTo: 63, kind: 'opportunity' },
  { upTo: 72, kind: 'friendlyVisitors' },
  { upTo: 76, kind: 'guest' },
  { upTo: 79, kind: 'lostHirelings' },
  { upTo: 83, kind: 'magicalDiscovery' },
  { upTo: 91, kind: 'refugees' },
  { upTo: 98, kind: 'requestForAid' },
  { upTo: 100, kind: 'treasure' },
];

export function eventFor(d100: number): BastionEventKind {
  return (BASTION_EVENTS.find((e) => d100 <= e.upTo) ?? BASTION_EVENTS[BASTION_EVENTS.length - 1]).kind;
}

const hundreds = (rng: Rng) => rollDie(6, rng) * 100;

function openFacilities(b: Bastion): BastionFacility[] {
  return b.facilities.filter((f) => !(f.shutUntil !== undefined && f.shutUntil > b.turn));
}

function randomFacility(b: Bastion, rng: Rng): string | undefined {
  const list = b.facilities;
  return list.length ? list[rollDie(list.length, rng) - 1].key : undefined;
}

/** Rolls and works out one Bastion event. `forced` picks the kind (for tests and a GM's choice). */
export function rollBastionEvent(b: Bastion, rng: Rng = Math.random, forced?: BastionEventKind, lieutenants = 0): BastionEvent {
  const roll = rollDie(100, rng);
  const kind = forced ?? eventFor(roll);
  switch (kind) {
    case 'attack': {
      const sides = b.armoryStocked ? 8 : 6;
      const dice = Array.from({ length: attackDice(b, lieutenants) }, () => rollDie(sides, rng));
      const ones = dice.filter((d) => d === 1).length;
      if (b.defenders === 0) return { kind, roll, dice, shut: randomFacility(b, rng) };
      return { kind, roll, dice, defendersLost: Math.min(ones, b.defenders) };
    }
    case 'criminalHireling':
      return { kind, roll, cost: hundreds(rng) };
    case 'opportunity':
      return { kind, roll, cost: 500 };
    case 'friendlyVisitors':
      return { kind, roll, gold: hundreds(rng) };
    case 'guest': {
      const guest = (['renowned', 'sanctuary', 'mercenary', 'monster'] as const)[rollDie(4, rng) - 1];
      if (guest === 'sanctuary') return { kind, roll, guest, gold: hundreds(rng) };
      if (guest === 'mercenary') return { kind, roll, guest, defendersGained: 1 };
      return { kind, roll, guest };
    }
    case 'lostHirelings':
      return { kind, roll, shut: randomFacility(b, rng) };
    case 'refugees':
      return { kind, roll, refugees: rollDie(4, rng) + rollDie(4, rng), gold: hundreds(rng) };
    case 'requestForAid': {
      const dice = Array.from({ length: b.defenders }, () => rollDie(6, rng));
      const total = dice.reduce((a, d) => a + d, 0);
      const reward = hundreds(rng);
      if (total >= 10) return { kind, roll, dice, gold: reward };
      return { kind, roll, dice, gold: Math.floor(reward / 2), defendersLost: Math.min(1, b.defenders) };
    }
    default:
      return { kind, roll };
  }
}

export interface TurnInput {
  /** Maintain the whole Bastion (no other orders; roll an event). */
  maintain: boolean;
  orders: BastionOrderPick[];
  /** War Room lieutenants living in the Bastion. */
  lieutenants?: number;
  /** For tests and a GM's choice. */
  forcedEvent?: BastionEventKind;
}

export type TurnProblem = 'noBastion' | 'level';

export interface TurnResult {
  character: Character;
  log: BastionTurnLog;
  /** The Bastion fell to neglect this turn. */
  lost?: boolean;
}

/** Order a facility gives for a picked option ('maintain' when the option is unknown). */
export function orderFor(b: Bastion, pick: BastionOrderPick): BastionOrder | undefined {
  const f = b.facilities.find((x) => x.key === pick.facility);
  const def = f && facilityDef(f.id);
  if (!def || !def.options.some((o) => o.name === pick.option)) return undefined;
  return def.order;
}

/**
 * Takes one Bastion turn: carries out the orders (recruiting, stocking the Armory) or maintains
 * the Bastion and rolls an event, then applies gold and defender changes.
 */
export function takeBastionTurn(c: Character, input: TurnInput, rng: Rng = Math.random): TurnResult | TurnProblem {
  const b0 = c.bastion;
  if (!b0) return 'noBastion';
  if (c.level < BASTION_LEVEL) return 'level';
  const turn = b0.turn + 1;
  let b: Bastion = { ...b0, turn };
  const open = new Set(openFacilities(b0).map((f) => f.key));
  const orders = input.maintain ? [] : input.orders.filter((o) => open.has(o.facility) && orderFor(b, o));
  const log: BastionTurnLog = { turn, maintain: input.maintain, orders };

  for (const o of orders) {
    const f = b.facilities.find((x) => x.key === o.facility)!;
    const def = facilityDef(f.id)!;
    if (def.order === 'recruit' && def.defenders) {
      const room = defenderCapacity(b) - b.defenders;
      const n = Math.max(0, Math.min(def.defenders.perOrder, room));
      b = { ...b, defenders: b.defenders + n };
      log.recruited = (log.recruited ?? 0) + n;
    }
    if (f.id === 'armory') {
      log.cost = (log.cost ?? 0) + armoryStockCost(b);
      b = { ...b, armoryStocked: true };
    }
  }

  let currency = c.currency;
  if (input.maintain) {
    const event = rollBastionEvent(b, rng, input.forcedEvent, input.lieutenants);
    log.event = event;
    const lost = event.defendersLost ?? 0;
    const gained = event.defendersGained ?? 0;
    b = { ...b, defenders: Math.max(0, b.defenders - lost + gained) };
    if (event.kind === 'attack') b = { ...b, armoryStocked: false };
    if (event.shut) b = updateFacility(b, event.shut, { shutUntil: turn + 1 });
    if (event.gold) currency = { ...currency, gp: currency.gp + event.gold };
  }

  const idle = !input.maintain && orders.length === 0;
  b = { ...b, idleTurns: idle ? b.idleTurns + 1 : 0, log: [log, ...b.log].slice(0, 30) };
  if (idle && b.idleTurns >= c.level) {
    return { character: { ...c, currency, bastion: undefined }, log, lost: true };
  }
  return { character: { ...c, currency, bastion: b }, log };
}

/** Turns left before a neglected Bastion is lost. */
export function neglectLeft(c: Character): number | undefined {
  return c.bastion ? Math.max(0, c.level - c.bastion.idleTurns) : undefined;
}
