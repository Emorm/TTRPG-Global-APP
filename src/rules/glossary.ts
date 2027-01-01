/**
 * Game terms that explain themselves when tapped: conditions, action types, weapon properties and
 * masteries, senses, rests and the like. Each term points at i18n keys for its name and a short
 * explanation in our own words. Works on English text and on Turkish text that keeps the English
 * terms in brackets.
 */
import { CONDITIONS } from './types';

export interface GlossaryEntry {
  /** i18n key of the term's name. */
  name: string;
  /** i18n key of the explanation. */
  text: string;
  /** What it looks like in text (a regex source, matched whole-word, case as written). */
  words: string;
  /** Only matched in lists of weapon properties ("Finesse, Light, Thrown"), where "Light" can't mean daylight. */
  property?: boolean;
}

const ref = (id: string, words: string): GlossaryEntry => ({ name: `print.ref.${id}Name`, text: `print.ref.${id}`, words });
const own = (id: string, words: string, property?: boolean): GlossaryEntry => ({ name: `glossary.${id}.name`, text: `glossary.${id}.text`, words, property });
const spellRule = (id: string, words: string): GlossaryEntry => ({ name: `print.spellRules.${id}Title`, text: `print.spellRules.${id}`, words });

export const GLOSSARY: Record<string, GlossaryEntry> = {
  ...Object.fromEntries(
    CONDITIONS.map((c) => [`condition-${c}`, { name: `conditions.${c}.name`, text: `conditions.${c}.summary`, words: `${c[0].toUpperCase()}${c.slice(1)}(?: condition)?` }]),
  ),
  exhaustion: own('exhaustion', 'Exhaustion'),
  // Action types and the basic actions.
  bonusAction: own('bonusAction', 'Bonus Actions?|Bonus Eylem'),
  reaction: own('reaction', 'Reactions?|Tepki'),
  magicAction: ref('magic', 'Magic action'),
  attackAction: ref('attack', 'Attack action'),
  dash: ref('dash', 'Dash(?: action)?'),
  disengage: ref('disengage', 'Disengage(?: action)?'),
  dodge: ref('dodge', 'Dodge(?: action)?'),
  help: ref('help', 'Help action'),
  hide: ref('hide', 'Hide action'),
  ready: ref('ready', 'Ready action'),
  search: ref('search', 'Search action'),
  study: ref('study', 'Study action'),
  utilize: ref('utilize', 'Utilize action'),
  influence: ref('influence', 'Influence action'),
  opportunityAttack: ref('opportunity', 'Opportunity Attacks?'),
  // Weapon masteries.
  ...Object.fromEntries(['cleave', 'graze', 'nick', 'push', 'sap', 'slow', 'topple', 'vex'].map((m) => [`mastery-${m}`, { ...ref(m, `${m[0].toUpperCase()}${m.slice(1)}`), property: true }])),
  // Weapon properties.
  finesse: own('finesse', 'Finesse', true),
  heavy: own('heavy', 'Heavy', true),
  light: own('light', 'Light', true),
  versatile: own('versatile', 'Versatile', true),
  thrown: own('thrown', 'Thrown', true),
  reach: own('reach', 'Reach', true),
  ammunition: own('ammunition', 'Ammunition', true),
  loading: own('loading', 'Loading', true),
  twoHanded: own('twoHanded', 'Two-Handed', true),
  // Senses and light.
  darkvision: ref('darkvision', 'Darkvision'),
  blindsight: own('blindsight', 'Blindsight'),
  tremorsense: own('tremorsense', 'Tremorsense'),
  truesight: own('truesight', 'Truesight'),
  dimLight: ref('dim', 'Dim Light'),
  darkness: ref('dark', 'Darkness'),
  // Moving and fighting.
  difficultTerrain: ref('difficult', 'Difficult Terrain'),
  cover: ref('cover', '(?:Half|Three-Quarters|Total) Cover'),
  advantage: own('advantage', 'Advantage'),
  disadvantage: own('disadvantage', 'Disadvantage'),
  criticalHit: own('criticalHit', 'Critical Hits?'),
  temporaryHitPoints: own('temporaryHitPoints', 'Temporary Hit Points'),
  resistance: own('resistance', 'Resistance'),
  vulnerability: own('vulnerability', 'Vulnerability'),
  immunity: own('immunity', 'Immunity'),
  // Rests, inspiration, gear.
  shortRest: ref('shortRest', 'Short Rests?'),
  longRest: ref('longRest', 'Long Rests?'),
  hitDice: own('hitDice', 'Hit (?:Point )?Dice'),
  heroicInspiration: ref('inspiration', 'Heroic Inspiration'),
  attunement: own('attunement', 'Attunement'),
  proficiency: own('proficiency', 'Proficiency Bonus'),
  // Spells.
  concentration: spellRule('concentration', 'Concentration|Konsantrasyon|Yoğunlaşma'),
  ritual: spellRule('ritual', 'Ritual'),
  spellSlot: spellRule('slots', 'spell slots?'),
  spellSaveDc: own('spellSaveDc', 'spell save DC'),
};

const IDS = Object.keys(GLOSSARY);
const regex = (properties: boolean) => {
  const ids = IDS.filter((id) => properties || !GLOSSARY[id].property);
  // Whole words only: "Advantage" is not found inside "Disadvantage".
  return { ids, rx: new RegExp(ids.map((id) => `\\b(${GLOSSARY[id].words})\\b`).join('|'), 'g') };
};
const PLAIN = regex(false);
const WITH_PROPERTIES = regex(true);

export interface TermPiece {
  text: string;
  /** A GLOSSARY id when this piece is a term. */
  term?: string;
}

/**
 * Split text into plain pieces and glossary terms (joined, they give the text back). `properties`
 * also matches weapon properties and masteries, for property lists only.
 */
export function splitTerms(text: string, properties = false): TermPiece[] {
  const { ids, rx } = properties ? WITH_PROPERTIES : PLAIN;
  const out: TermPiece[] = [];
  let last = 0;
  for (const m of text.matchAll(rx)) {
    const at = m.index ?? 0;
    if (!m[0]) continue;
    if (at > last) out.push({ text: text.slice(last, at) });
    const group = m.slice(1).findIndex((g) => g !== undefined);
    out.push({ text: m[0], term: ids[group] });
    last = at + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** The glossary id for a whole word or phrase ("Prone", "Bonus Action"), if it is one. */
export function glossaryId(text: string, properties = false): string | undefined {
  const pieces = splitTerms(text.trim(), properties);
  return pieces.length === 1 ? pieces[0].term : undefined;
}
