/**
 * Colour coding for rules text, after the table's own Google Docs ("Ocean Abyss All Spells" and the
 * class docs): rolls and saves red, action types teal, conditions blue, damage orange, Concentration
 * purple, healing green (spell names gold, done by the screens). Works on English text and on Turkish
 * text that keeps the English terms in brackets.
 */
import { CONDITIONS } from './types';

export type HighlightKind = 'roll' | 'action' | 'condition' | 'damage' | 'concentration' | 'healing';
export interface TextPiece {
  text: string;
  kind?: HighlightKind;
}

const ABILITY = '(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)';
const DICE = String.raw`\d+d\d+(?:\s*[+−-]\s*(?:\d+|your [\w ]+? modifier))?`;
const CONDITION = `(?:${CONDITIONS.map((c) => c[0].toUpperCase() + c.slice(1)).join('|')})(?: condition)?`;
const PATTERNS: [HighlightKind, string][] = [
  // "regain 2d8 + your spellcasting ability modifier Hit Points", "5 Temporary Hit Points"
  ['healing', String.raw`\b(?:regains?\s+(?:${DICE}\s+|\d+\s+)?Hit Points|${DICE}\s+Hit Points|\d+\s+Temporary Hit Points|Temporary Hit Points|Geçici Can Puanı)`],
  // "3d6 Fire damage", "1d10 + 4 Piercing damage", "2d8 ateş hasarı"
  ['damage', String.raw`\b${DICE}(?:\s+[A-Za-zÇĞİÖŞÜçğıöşü]+){0,2}?\s+(?:damage|hasar\w*)`],
  // "a DC 15 Dexterity saving throw", "Wisdom (Perception) check", "ranged spell attack", "attack roll"
  ['roll', String.raw`\b(?:(?:DC \d+ )?${ABILITY}(?: \([A-Za-z ]+\))?\s+(?:saving throws?|saves?|checks?)|(?:melee|ranged)\s+(?:spell|weapon)\s+attack(?:\s+roll)?|spell attack(?:\s+roll)?|attack rolls?|kurtarma zarı)`],
  ['concentration', String.raw`\b(?:Concentration|Konsantrasyon|Yoğunlaşma)\b`],
  ['action', String.raw`\b(?:Bonus Action|Reaction|Magic action|(?:Attack|Dash|Disengage|Dodge|Help|Hide|Ready|Search|Study|Utilize|Influence) action|Bonus Eylem|Tepki)\b`],
  ['condition', String.raw`\b${CONDITION}\b`],
  // Bare dice that aren't damage or healing: "roll 1d4", "Roll 5d8"
  ['damage', String.raw`\b\d+d\d+\b`],
];
const RX = new RegExp(PATTERNS.map(([, p]) => `(${p})`).join('|'), 'g');

/** Split rules text into plain and highlighted pieces (joined, they give the text back). */
export function highlightRules(text: string): TextPiece[] {
  const out: TextPiece[] = [];
  let last = 0;
  for (const m of text.matchAll(RX)) {
    const at = m.index ?? 0;
    if (!m[0]) continue;
    if (at > last) out.push({ text: text.slice(last, at) });
    const group = m.slice(1).findIndex((g) => g !== undefined);
    out.push({ text: m[0], kind: PATTERNS[group][0] });
    last = at + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
