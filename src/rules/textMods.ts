/**
 * Bonuses read from rules text that the content doesn't tag: "you have Advantage on saving throws to
 * avoid or end the Charmed condition", Advantage on Death Saving Throws, Halfling Luck's reroll of a 1,
 * Precise Hunter. Conditional ones become reminders shown with the roll (see Modifier.vs).
 */
import type { Ability, Modifier, Skill, VsKey } from './types';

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
  [/plant/i, 'plants'],
];

/** Modifiers this text describes for the one who has it. */
export function textMods(text: string | undefined): Modifier[] {
  if (!text) return [];
  const out: Modifier[] = [];
  const seen = new Set<string>();
  const add = (m: Modifier) => {
    const key = `${m.target}:${m.vs ?? ''}:${m.rerollOnes ? 'r' : ''}:${m.skill ?? ''}:${m.ability ?? ''}`;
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
  // 2014 Favored Enemy: Advantage on Survival checks to track them and INT checks to recall lore about them.
  if (/Advantage on Wisdom \(Survival\) checks to track them/i.test(text)) {
    add({ target: 'check', value: 0, advantage: true, skill: 'survival', vs: 'favoredEnemy' });
    add({ target: 'check', value: 0, advantage: true, ability: 'int', vs: 'favoredEnemy' });
  }
  // Greater Favored Enemy (playtest): Advantage on saves against their spells and abilities.
  if (/Advantage on saves against the spells and abilities of greater favored enemies/i.test(text)) add({ target: 'save', value: 0, advantage: true, vs: 'favoredEnemy' });
  // 2014 Natural Explorer: double Proficiency Bonus on INT or WIS checks tied to a favored terrain.
  if (/\bINT or WIS checks tied to it with a proficient skill, your Proficiency Bonus is doubled/i.test(text)) add({ target: 'check', value: 'pb', ability: ['int', 'wis'], vs: 'favoredTerrain' });
  return out;
}

const ABILITY_WORDS: Record<string, Ability> = {
  str: 'str', strength: 'str', dex: 'dex', dexterity: 'dex', con: 'con', constitution: 'con',
  int: 'int', intelligence: 'int', wis: 'wis', wisdom: 'wis', cha: 'cha', charisma: 'cha',
};
const SKILL_WORDS: Record<string, Skill> = { stealth: 'stealth', intimidation: 'intimidation', persuasion: 'persuasion', deception: 'deception', insight: 'insight', athletics: 'athletics' };

/**
 * Modifiers from an item's short sheet notes ("Advantage on Initiative rolls", "+2 damage with ranged
 * weapons", "+1 to Intelligence saving throws"), so what the item says is added to the rolls.
 * Notes that only matter in some situations stay as notes.
 */
export function noteMods(notes: string[] | undefined): Modifier[] {
  const out: Modifier[] = [];
  for (const raw of notes ?? []) {
    const n = raw.trim();
    let m: RegExpExecArray | null;
    if (/^Advantage on Initiative( rolls)?$/i.test(n)) out.push({ target: 'initiative', value: 0, advantage: true });
    else if ((m = /^Advantage on (?:saves|saving throws) against spells( and magical effects)?$/i.exec(n))) out.push({ target: 'save', value: 0, advantage: true, vs: m[1] ? 'magic' : 'spells' });
    else if ((m = /^Advantage on saves to avoid or end (.+)$/i.exec(n))) {
      for (const [rx, vs] of VS_WORDS) if (rx.test(m[1])) out.push({ target: 'save', value: 0, advantage: true, vs });
    } else if ((m = /^Advantage on ((?:[A-Z]{3}, )*[A-Z]{3} and [A-Z]{3}) saving throws$/i.exec(n))) {
      const abilities = m[1].split(/, | and /).map((a) => ABILITY_WORDS[a.toLowerCase()]).filter(Boolean);
      if (abilities.length) out.push({ target: 'save', value: 0, advantage: true, ability: abilities });
    } else if ((m = /^Advantage on (?:\w+ \()?(Stealth|Intimidation|Persuasion|Deception|Insight|Athletics)\)? checks(?:$|;| while holding it)/i.exec(n))) {
      out.push({ target: 'check', value: 0, advantage: true, skill: SKILL_WORDS[m[1].toLowerCase()] });
    } else if ((m = /^\+(\d) damage with (melee|ranged) weapon(?:s| attacks)$/i.exec(n))) out.push({ target: 'damage', value: Number(m[1]), weapon: m[2].toLowerCase() as 'melee' | 'ranged' });
    else if ((m = /^\+(\d) to ability checks$/i.exec(n))) out.push({ target: 'check', value: Number(m[1]) });
    else if ((m = /^\+(\d) to (\w+) saving throws$/i.exec(n)) && ABILITY_WORDS[m[2].toLowerCase()]) out.push({ target: 'save', value: Number(m[1]), ability: ABILITY_WORDS[m[2].toLowerCase()] });
    else if ((m = /^Unarmed strikes: (?:magical|1d8 Slashing), \+(\d) to hit and damage$/i.exec(n))) {
      out.push({ target: 'attack', value: Number(m[1]), weapons: ['Unarmed Strike'] }, { target: 'damage', value: Number(m[1]), weapons: ['Unarmed Strike'] });
    }
  }
  return out;
}
