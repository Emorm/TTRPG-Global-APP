import type { SpellDef } from '../content/types';
import { spellFields } from './builder/apply';
import { roll, type Rng } from './dice';
import { startEffect, type EffectBody } from './effects';
import { newId } from './factory';
import type { Character, Spell } from './types';
import { takeDamage } from './vitals';

/**
 * Deck of Wonder (The Book of Many Things, 2014 era): what a drawn card does to the sheet. Cards
 * that change numbers start an effect; Lock, Chancellor and Crown add their spell; End deals its
 * damage. The rest (GM picks, treasure, items) stay with the card's text.
 */
export interface WonderOutcome {
  effect?: EffectBody;
  /** Necrotic damage taken (End). */
  damage?: number;
  /** A spell added to the sheet (Crown: Friends; Lock: Knock 1d3 times; Chancellor: Augury once). */
  spell?: { spellId: string; times?: number };
}

const SHORT = ['acid', 'cold', 'fire', 'lightning', 'thunder'] as const;
const ODD = ['force', 'necrotic', 'poison', 'psychic', 'radiant'] as const;

export function wonderCard(name: string, rng: Rng = Math.random, hpMax = 100): WonderOutcome {
  switch (name) {
    case 'Beginning':
      return { effect: { maxHp: roll('2d10', rng).total, duration: '8 hours', lasts: 'long' } };
    case 'Champion':
      return { effect: { mods: [{ target: 'attack', value: 1, weapon: 'any' }, { target: 'damage', value: 1, weapon: 'any' }], duration: '8 hours', lasts: 'long' } };
    case 'Chancellor':
      return { spell: { spellId: 'augury', times: 1 } };
    case 'Chaos':
      return { effect: { pickResistance: [...SHORT], duration: `${roll('1d12', rng).total} days`, lasts: 'untilEnded' } };
    case 'Order':
      return { effect: { pickResistance: [...ODD], duration: `${roll('1d12', rng).total} days`, lasts: 'untilEnded' } };
    case 'Crown':
      return { spell: { spellId: 'friends' } };
    case 'Dawn':
      return { effect: { mods: [{ target: 'initiative', value: 'pb' }], duration: '8 hours', lasts: 'long' } };
    case 'Day':
      return { effect: { mods: [{ target: 'save', value: 1 }], lasts: 'long' } };
    case 'Destiny':
      return { effect: { notes: ['destiny'], lasts: 'untilEnded' } };
    case 'Dusk':
      return { effect: { mods: [{ target: 'initiative', value: 0, disadvantage: true }], notes: ['initiativeDisadvantage'], lasts: 'long' } };
    case 'End': {
      const n = roll('2d10', rng).total;
      // The maximum can't go below 10.
      return { damage: n, effect: { maxHp: -Math.max(0, Math.min(n, hpMax - 10)), lasts: 'long' } };
    }
    case 'Justice':
      return { effect: { notes: ['justice'], duration: '8 hours', lasts: 'long' } };
    case 'Lock':
      return { spell: { spellId: 'knock', times: roll('1d3', rng).total } };
    case 'Monster':
      return { effect: { mods: [{ target: 'save', value: '-1d4' }], notes: ['savePenaltyD4'], lasts: 'long' } };
    case 'Mystery':
      return { effect: { mods: [{ target: 'save', value: 0, ability: 'int', disadvantage: true }], notes: ['intSaveDisadvantage'], duration: '1 hour' } };
    case 'Night':
      return { effect: { notes: ['darkvision300'], duration: '8 hours', lasts: 'long' } };
    default:
      return {};
  }
}

/** The sheet spell a card gives: cast without a slot, `times` times (never coming back), or known for good. */
export function wonderSpell(def: SpellDef, times?: number): Spell {
  return {
    ...spellFields(def),
    id: newId(),
    prepared: true,
    alwaysPrepared: true,
    from: 'Deck of Wonder',
    ...(times ? { cast: { mode: 'free', slots: false, free: { max: times, used: 0, recharge: 'long', once: true } } } : {}),
  };
}

export type WonderEvent = { type: 'effect'; name: string } | { type: 'damage'; amount: number } | { type: 'spell'; name: string; times?: number } | { type: 'knownSpell'; name: string };

/** Apply a drawn card to the character: its effect, damage and spell. Cards without one change nothing. */
export function applyWonderCard(c: Character, spells: Record<string, SpellDef>, card: string, rng: Rng = Math.random): { character: Character; events: WonderEvent[] } {
  const out = wonderCard(card, rng, c.hp.max);
  const events: WonderEvent[] = [];
  let next = c;
  if (out.damage) {
    next = takeDamage(next, out.damage).character;
    events.push({ type: 'damage', amount: out.damage });
  }
  if (out.effect) {
    const name = `Deck of Wonder: ${card}`;
    next = startEffect(next, { id: `deck-of-wonder:${card}`, name, source: 'Deck of Wonder', ...out.effect });
    events.push({ type: 'effect', name });
  }
  const def = out.spell ? spells[out.spell.spellId] : undefined;
  if (out.spell && def) {
    // Crown: nothing happens if you already know Friends.
    if (!out.spell.times && next.spells.some((s) => s.spellId === def.id)) events.push({ type: 'knownSpell', name: def.name });
    else {
      next = { ...next, spells: [...next.spells, wonderSpell(def, out.spell.times)], updatedAt: Date.now() };
      events.push({ type: 'spell', name: def.name, times: out.spell.times });
    }
  }
  return { character: next, events };
}
