/**
 * Things an item lets you do that are written only in its text: "As a Bonus Action, make the cloak
 * billow dramatically for 1 minute", "As a Magic action, you can expend 1 charge to…". Each becomes
 * a Use button: it checks the item works, spends charges or the once-a-day use, and starts a timed
 * effect so the sheet shows it is on.
 */
import type { ItemDef } from '../content/types';
import { startEffect } from './effects';
import { findItemDef, resolveItems, type ItemLib } from './items';
import { activationEffect } from './itemLines';
import type { Character } from './types';

/** 'free': no action of its own, used when something happens ("Once per dawn, when you miss…"). */
export type ItemActivationKind = 'action' | 'bonus' | 'reaction' | 'free';

export interface ItemActivation {
  /** Position among the item's activations (stable key for once-a-day tracking). */
  index: number;
  kind: ItemActivationKind;
  /** The sentence that describes it. */
  text: string;
  /** Charges it spends. */
  cost?: number;
  /** Once until a Long Rest / dawn. */
  once?: boolean;
  /** How long it lasts ("1 minute"), when it does. */
  duration?: string;
  /** On until you turn it off (Boots of Speed, a Flame Tongue set ablaze). */
  toggle?: boolean;
}

const NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const KIND = /(?:\b(?:as|take|takes|use|uses|is|each|with) (?:an?|your|a single) |\(|, a |: a |^\s*a |^\s*)(Bonus Action|Magic action|Utilize action|Reaction|action|bonus action|reaction)\b(?!s)(?=[\s,:.;)]|$)/i;
/**
 * A property used once a day that the sentence opens with: "Once per dawn, when you miss…",
 * "Fold Space (once per dawn): …", "Misdirect (once per dawn, Reaction): …". Group 1: what is in the
 * brackets after the comma (the action it takes, if any).
 */
const ONCE_LEAD = /^\s*(?:[A-Z][\w'’ -]{0,40} )?\(once per (?:dawn|day|Long Rest)(?:, ([^)]*))?\)|^\s*Once per (?:dawn|day|Long Rest)\b(?=[,\s]+\S)/i;
const ONCE = /(?:can't|cannot|can not) (?:be used|use (?:it|this property)|do so)(?: this way)? again until (?:the next dawn|you finish a Long Rest|the next Long Rest)|once per (?:day|dawn|Long Rest)|\bonce\b.*\buntil the next dawn/i;
/** Follow-up sentences about ending or steering something already started. */
const FOLLOW_UP = /\b(?:dismiss(?:es)? it|reverts? when|until you repeat|until it dies|can't take|can't use)\b/i;

function kindOf(word: string): ItemActivationKind {
  const w = word.toLowerCase();
  return w.startsWith('bonus') ? 'bonus' : w === 'reaction' ? 'reaction' : 'action';
}

/** The activated properties written in an item's text (not the spells it casts: those have their own rows). */
export function itemActivations(def: ItemDef | undefined): ItemActivation[] {
  if (!def?.text) return [];
  const spellNames = new Set((def.spells ?? []).map((s) => s.id.replace(/-/g, ' ')));
  const sentences = def.text.split(/(?<=\.)\s+(?=[A-Z])/);
  const out: ItemActivation[] = [];
  /** Where a sentence's activation comes from: its action word, or a once-a-day opening. */
  // Ocean Abyss items track their once-a-day powers on their own card (customItems.ts).
  const leads = def.source !== 'oceanAbyss';
  const start = (sentence: string): { kind: ItemActivationKind; lead: boolean } | undefined => {
    const lead = leads ? ONCE_LEAD.exec(sentence) : null;
    const inner = lead?.[1];
    if (inner) {
      const k = /bonus action|reaction|\baction\b/i.exec(inner);
      if (k) return { kind: kindOf(k[0]), lead: true };
    }
    const m = KIND.exec(sentence);
    if (m && (!lead || !inner)) return { kind: kindOf(m[1]), lead: !!lead };
    return lead ? { kind: 'free', lead: true } : undefined;
  };
  sentences.forEach((sentence, i) => {
    const st = start(sentence);
    if (!st || FOLLOW_UP.test(sentence)) return;
    // Casting one of the item's own spells is already a Cast button.
    if (/\bcast\b/i.test(sentence) && [...spellNames].some((n) => sentence.toLowerCase().includes(n))) return;
    // Drinking, eating or applying a consumable is handled by its Use button.
    if (def.consumable) return;
    // The next sentences that explain this one ("It can't be used again until the next dawn"), up to the next activation.
    const after: string[] = [];
    for (const next of sentences.slice(i + 1, i + 3)) {
      if (start(next) && !FOLLOW_UP.test(next)) break;
      after.push(next);
    }
    const rest = after.join(' ');
    const cost = /\b(?:(?:ex|s)pend(?:s|ing)?|and|using) (\d+|one|two|three|four|five|six) (?:of its )?charges?\b/i.exec(sentence);
    const toggle = /\bagain to stop\b|until you (?:repeat|press another|drop|stow)|\blasts until\b/i.test(`${sentence} ${rest}`);
    const once = st.lead || ONCE.test(`${sentence} ${rest}`);
    const duration = /\bfor (1 minute|10 minutes|1 hour|8 hours|24 hours|1 day)\b/i.exec(sentence);
    out.push({
      index: out.length,
      kind: st.kind,
      text: sentence.trim(),
      cost: cost ? (NUMBERS[cost[1].toLowerCase()] ?? Number(cost[1])) : undefined,
      once: once || undefined,
      duration: duration ? duration[1] : undefined,
      toggle: !duration && toggle ? true : undefined,
    });
  });
  return out;
}

export type ActivateProblem = 'notActive' | 'noCharges' | 'used' | 'noSlotSpent';

/** "recover one spent spell slot of level 3 or lower" (Pearl of Power): that highest level, if the activation does this. */
export function slotRecoveryLevel(a: Pick<ItemActivation, 'text'>): number | undefined {
  const m = /\b(?:recover|regain) (?:one|a|an) (?:spent|expended) spell slot of level (\d) or lower\b/i.exec(a.text);
  return m ? Number(m[1]) : undefined;
}

/** The slot the activation brings back: the highest expended one it can. */
function slotToRecover(c: Character, max: number): number | undefined {
  for (let lvl = max; lvl >= 1; lvl--) if ((c.slotsUsed[lvl - 1] ?? 0) > 0) return lvl;
  return undefined;
}

/** Whether the activation can be used now, or why not. */
export function activationProblem(c: Character, lib: ItemLib, itemId: string, a: ItemActivation): ActivateProblem | undefined {
  const r = resolveItems(c, lib).find((x) => x.item.id === itemId);
  if (!r) return 'notActive';
  // Worn or attuned items work when active; others (a wand in hand) only need to be carried.
  const needsActive = !!r.def?.attunement || !!r.def?.slot;
  if (needsActive && !r.active) return 'notActive';
  if (a.cost && r.def?.charges && r.def.charges.max - (r.item.chargesUsed ?? 0) < a.cost) return 'noCharges';
  if (a.once && r.item.spellsUsed?.[`use:${a.index}`]) return 'used';
  const recover = slotRecoveryLevel(a);
  if (recover && !slotToRecover(c, recover)) return 'noSlotSpent';
  return undefined;
}

/** Use the activation: spend its charges or daily use, and show a timed effect while it lasts. */
export function activateItem(c: Character, lib: ItemLib, itemId: string, a: ItemActivation): Character | undefined {
  if (activationProblem(c, lib, itemId, a)) return undefined;
  const item = c.inventory.find((i) => i.id === itemId)!;
  const def = findItemDef(lib, item);
  const used = {
    ...item,
    chargesUsed: a.cost && def?.charges ? (item.chargesUsed ?? 0) + a.cost : item.chargesUsed,
    spellsUsed: a.once ? { ...item.spellsUsed, [`use:${a.index}`]: 1 } : item.spellsUsed,
  };
  let next: Character = { ...c, inventory: c.inventory.map((i) => (i.id === itemId ? used : i)), updatedAt: Date.now() };
  // Pearl of Power: the spent slot comes back.
  const recover = slotRecoveryLevel(a);
  const lvl = recover ? slotToRecover(next, recover) : undefined;
  if (lvl) next = { ...next, slotsUsed: next.slotsUsed.map((n, i) => (i === lvl - 1 ? n - 1 : n)) };
  if (a.duration || a.toggle) {
    // "…deals an extra 2d6 Fire damage on a hit" (a Flame Tongue set ablaze): add it to this weapon's damage while on.
    const extra = /\bextra (\d+d\d+) ([A-Za-z]+) damage\b/.exec(a.text);
    const weapon = item.baseItemId ? lib.items[item.baseItemId]?.name : def?.weapon ? def.name : undefined;
    const mods = extra && weapon ? [{ target: 'damage' as const, value: extra[1] as `${number}d${number}`, weapons: [weapon], label: `${item.name} (${extra[2]})` }] : undefined;
    // What the item does while on (Boots of Speed: Speed doubled), when the app knows it.
    const body = activationEffect(def, c);
    const all = [...(mods ?? []), ...(body?.mods ?? [])];
    next = startEffect(next, { ...body, id: `item:${itemId}:${a.index}`, name: item.name, source: item.name, duration: a.duration, mods: all.length ? all : undefined });
  }
  return next;
}
