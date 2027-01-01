/**
 * Save DCs written in a feature's text ("the save DC is 8 + your Wisdom modifier + your Proficiency
 * Bonus", "against your spell save DC"), worked out for the character, with item bonuses that raise
 * those DCs (Dragonhide Belt: the Monk's features).
 */
import { abilityModifier, pbOf, spellSaveDC } from './abilities';
import { hasClass, unversioned } from './items';
import type { Ability, Character, Feature } from './types';

const ABILITY_WORDS: [RegExp, Ability][] = [
  [/\b(?:Strength|STR)\b/i, 'str'],
  [/\b(?:Dexterity|DEX)\b/i, 'dex'],
  [/\b(?:Constitution|CON)\b/i, 'con'],
  [/\b(?:Intelligence|INT)\b/i, 'int'],
  [/\b(?:Wisdom|WIS)\b/i, 'wis'],
  [/\b(?:Charisma|CHA)\b/i, 'cha'],
];

export interface FeatureDcPart {
  kind: 'base' | 'pb' | 'ability' | 'spell' | 'item';
  value: number;
  ability?: Ability;
  label?: string;
}

export interface FeatureDc {
  dc: number;
  parts: FeatureDcPart[];
  /** The text offered a choice of abilities ("STR or DEX"): the best one is used. */
  choice?: boolean;
}

/** Item bonuses to this feature's save DC: the item names the classes whose features it helps. */
function itemBonus(c: Character, f: Feature): FeatureDcPart[] {
  if (f.origin && f.origin !== 'class' && f.origin !== 'subclass') return [];
  const source = f.source.trim().toLowerCase();
  const single = (c.classes ?? []).length <= 1;
  return (c.itemEffects?.featureDc ?? []).flatMap((b) => {
    if (!hasClass(c, b.classes)) return [];
    const named = b.classes.some((k) => source.startsWith(k) || unversioned(source.split(/\s+\d/)[0] ?? '') === k);
    return named || single ? [{ kind: 'item' as const, value: b.bonus, label: b.label }] : [];
  });
}

const ABILITY_NAME = '(?:STR|DEX|CON|INT|WIS|CHA|Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)';
/** "makes a WIS save", "make a Strength saving throw", "makes a STR or DEX save": the feature forces a save. */
/** …or "on a failed WIS save" (Arcane Shot options). */
const SAVE_FORCED = new RegExp(`\\b(?:makes? (?:a |an )?|on a failed )${ABILITY_NAME}(?: or ${ABILITY_NAME})? sav(?:e|ing throw)\\b`, 'i');

/** The feature spends a Channel Divinity use (Abjure Foes, Nature's Wrath, Turn the Unholy). */
const isChannelDivinity = (c: Character, f: Feature): boolean => {
  if (f.cost) return c.features.some((x) => x.id === f.cost!.featureId && /^channel divinity\b/i.test(x.name));
  return /\b(?:ex|s)pend(?:s|ing)? (?:a|one) (?:use of (?:your )?)?channel divinity\b/i.test(f.description ?? '') || /^Channel Divinity\b/.test(f.description ?? '');
};

/** The save DC a feature's text describes, or undefined when it names none the sheet can work out. */
export function featureSaveDc(c: Character, f: Feature, seen: Set<string> = new Set()): FeatureDc | undefined {
  // "STR or DEX modifier (your choice)": the aside would cut the formula short.
  const text = (f.description ?? '').replace(/\s*\((?:your|its|their) choice\)/gi, '');
  const m = /\bDC\)?(?:\s+(?:is|equals|=))?\s+8\s*\+\s*([^.;)]*)/i.exec(text);
  const extra = itemBonus(c, f);
  if (m) {
    const expr = m[1].replace(/,\s+(?:and|on|or a|which)\b.*$/i, '');
    if (!/\b(?:proficiency|PB)\b/i.test(expr) || /\braised\b/i.test(expr)) return undefined;
    const found = ABILITY_WORDS.filter(([re]) => re.test(expr)).map(([, a]) => a);
    if (!found.length) return undefined;
    const ability = found.reduce((best, a) => (abilityModifier(c.abilities[a]) > abilityModifier(c.abilities[best]) ? a : best));
    const parts: FeatureDcPart[] = [
      { kind: 'base', value: 8 },
      { kind: 'pb', value: pbOf(c) },
      { kind: 'ability', value: abilityModifier(c.abilities[ability]), ability },
      ...extra,
    ];
    return { dc: parts.reduce((n, p) => n + p.value, 0), parts, ...(found.length > 1 ? { choice: true } : {}) };
  }
  // Monk features that use the Monk's Focus DC ("against your Focus save DC").
  if (/\b(?:your )?(?:Monk's )?Focus (?:save )?DC\b/i.test(text) && !/^(?:monk's focus|ki)\b/i.test(f.name)) {
    const focus = c.features.find((x) => /^(?:monk's focus|ki)\b/i.test(x.name) && x !== f);
    if (focus) return featureSaveDc(c, focus);
  }
  // Channel Divinity options that force a save use the spell save DC (2024 and 2014 rule), written or not.
  if (/\bspell save DC\b|\byour spell DC\b/i.test(text) || (SAVE_FORCED.test(text) && isChannelDivinity(c, f))) {
    const dc = spellSaveDC(c);
    if (dc === undefined) return undefined;
    const parts: FeatureDcPart[] = [{ kind: 'spell', value: dc }, ...extra];
    return { dc: parts.reduce((n, p) => n + p.value, 0), parts };
  }
  // A maneuver, Arcane Shot or rune that forces a save uses the DC its subclass feature states.
  if (SAVE_FORCED.test(text)) {
    const parent = dcParent(c, f);
    if (parent && !seen.has(parent.id)) return featureSaveDc(c, parent, new Set([...seen, f.id]));
  }
  return undefined;
}

const HAS_DC = /\bDC\)?(?:\s+(?:is|equals|=))?\s+8\s*\+/i;

/**
 * Where a feature that forces a save without naming a DC gets it: the feature it spends (a maneuver:
 * Combat Superiority), the feature it was picked from ("Arcane Shot: Grasping Shot"), or the one
 * feature of the same subclass that states a DC (a rune learned later: Rune Carver).
 */
function dcParent(c: Character, f: Feature): Feature | undefined {
  const others = c.features.filter((x) => x.id !== f.id && HAS_DC.test(x.description ?? ''));
  if (f.cost) {
    const payer = others.find((x) => x.id === f.cost!.featureId);
    if (payer) return payer;
  }
  const prefix = /^(.+?):\s/.exec(f.name)?.[1];
  const named = prefix ? others.find((x) => x.name === prefix) : undefined;
  if (named) return named;
  if (f.origin !== 'subclass') return undefined;
  const sub = f.source.replace(/\s+\d+$/, '');
  const same = others.filter((x) => x.origin === 'subclass' && x.source.replace(/\s+\d+$/, '') === sub);
  return same.length === 1 ? same[0] : undefined;
}
