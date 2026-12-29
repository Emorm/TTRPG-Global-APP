/**
 * Bonuses read from rules text that the content doesn't tag: "you have Advantage on saving throws to
 * avoid or end the Charmed condition", Advantage on Death Saving Throws, Halfling Luck's reroll of a 1,
 * Precise Hunter. Conditional ones become reminders shown with the roll (see Modifier.vs).
 */
import type { Modifier, VsKey } from './types';

const VS_WORDS: [RegExp, VsKey][] = [
  [/charm/i, 'charmed'],
  [/frighten/i, 'frightened'],
  [/poison/i, 'poisoned'],
  [/paralyz/i, 'paralyzed'],
  [/grappl/i, 'grappled'],
  [/prone/i, 'prone'],
  [/illusion/i, 'illusions'],
  [/trap/i, 'traps'],
  [/disease/i, 'disease'],
  [/sleep/i, 'sleep'],
];

/** Modifiers this text describes for the one who has it. */
export function textMods(text: string | undefined): Modifier[] {
  if (!text) return [];
  const out: Modifier[] = [];
  const seen = new Set<string>();
  const add = (m: Modifier) => {
    const key = `${m.target}:${m.vs ?? ''}:${m.rerollOnes ? 'r' : ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(m);
  };
  // "You have Advantage on saving throws to avoid or end the Charmed and Frightened conditions."
  const saves = /\byou (?:have|gain) Advantage on (?:saving throws|saves)\s+(to avoid or end|against|to avoid|to end)\s+([^.;]+)/gi;
  for (const m of text.matchAll(saves)) {
    const phrase = m[2];
    if (/\bspells?\b/i.test(phrase)) add({ target: 'save', value: 0, advantage: true, vs: /magic(al)? effects/i.test(phrase) ? 'magic' : 'spells' });
    for (const [rx, vs] of VS_WORDS) if (rx.test(phrase)) add({ target: 'save', value: 0, advantage: true, vs });
  }
  if (/\byou have Advantage on Death Saving Throws\b/i.test(text)) add({ target: 'deathSave', value: 0, advantage: true });
  if (/roll a 1 on the d20 of a D20 Test, you can reroll the die/i.test(text)) {
    for (const target of ['attack', 'check', 'save'] as const) add({ target, value: 0, rerollOnes: true });
  }
  // "You have Advantage on Initiative rolls", "The wearer has Advantage on Initiative" (not "when you roll Initiative").
  if (/\b(?:have|has) Advantage on (?:Wisdom \(Perception\) checks and )?Initiative\b/i.test(text)) add({ target: 'initiative', value: 0, advantage: true });
  if (/Advantage on attack rolls against the creature currently marked by your Hunter's Mark/i.test(text)) add({ target: 'attack', value: 0, advantage: true, vs: 'marked' });
  return out;
}
