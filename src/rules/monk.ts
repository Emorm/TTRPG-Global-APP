/**
 * Monk numbers the feature text can't hold on its own: how many Unarmed Strikes Flurry of Blows makes
 * at this level (two; three once Heightened Focus, Monk level 10, is on the sheet), and for the other
 * Monk features (2024, 2014 and their subclasses) lines worked out from the character and buttons
 * (Self-Restoration ending a condition, the astral arms' Deflect Energy roll, Toxic Blood's die).
 */
import { pbOf } from './abilities';
import { fromClass, isLegacy, levelIn, lineKey, modOf, type ClassButton, type ClassLine } from './classLines';
import { attacksPerAction } from './fighter';
import type { Character, Feature } from './types';

/** Unarmed Strikes one Flurry of Blows makes, or undefined when the feature isn't Flurry of Blows. */
export function flurryStrikes(c: Pick<Character, 'features'>, feature: Pick<Feature, 'name'>): number | undefined {
  if (!/^flurry of blows\b/i.test(feature.name)) return undefined;
  // Heightened Focus (2024 Monk 10): three strikes. The 2014 Flurry always makes two.
  return c.features.some((f) => /^heightened focus\b/i.test(f.name)) ? 3 : 2;
}

export const monkLevel = (c: Pick<Character, 'classes' | 'className' | 'level'>): number => levelIn(c, /^monk/);

const own = (c: Character, f: Feature): boolean => fromClass(c, f, /^monk/);

/** The Martial Arts die ('1d8'), from the Unarmed Strike the builder worked out. */
export const martialArtsDie = (c: Pick<Character, 'unarmed'>): string => c.unarmed?.die ?? '1d4';

/** Bloodied: at half your Hit Point maximum or less. */
const bloodied = (c: Pick<Character, 'hp'>): boolean => c.hp.current > 0 && c.hp.current <= Math.floor(c.hp.max / 2);

/** Monk save DC: 8 + WIS modifier + Proficiency Bonus. */
export const monkDc = (c: Character): number => 8 + modOf(c, 'wis') + pbOf(c);

/** Lines worked out from the character for a Monk feature (keys of `classLines`). */
export function monkLines(c: Character, f: Feature): ClassLine[] {
  if (!own(c, f)) return [];
  const lvl = monkLevel(c) || c.level;
  const wis = modOf(c, 'wis');
  const one = (key: string, params?: ClassLine['params']): ClassLine[] => [{ key, params }];
  switch (lineKey(f.name)) {
    case 'martial-arts-bonus-unarmed-strike':
      return one('bonusStrike', { die: martialArtsDie(c) });
    case 'slow-fall':
      return one('slowFall', { amount: 5 * lvl });
    case 'extra-attack':
      return one('extraAttack', { count: attacksPerAction(c) });
    case 'empowered-strikes':
      return one('empoweredStrikes');
    case 'ki-empowered-strikes':
      return one('kiStrikes');
    case 'evasion':
      return one('evasion');
    case 'acrobatic-movement':
    case 'unarmored-movement-improvement':
      return one('wallRun');
    case 'self-restoration':
      return one('selfRestoration');
    case 'stillness-of-mind':
      return one('stillness');
    case 'deflect-energy':
      return one('deflectEnergy');
    case 'tongue-of-the-sun-and-moon':
      return one('tongue');
    case 'timeless-body':
      return one('timeless');
    case 'fleet-step':
      return one('fleetStep');
    case 'physicians-touch':
      return one('physician');
    case 'healing-technique':
      return one('healingTechnique');
    case 'flurry-of-healing-and-harm':
      return one('flurryHealing');
    case 'shadow-step':
      return one('shadowStep');
    case 'stride-of-the-elements':
      return one('stride');
    case 'drunken-technique':
      return one(/Patient Defense/.test(f.description) ? 'drunkenPatient' : 'drunkenFlurry');
    case 'wizened-brewer':
    case 'master-brewer':
      return one('brews');
    case 'intoxicated-frenzy': {
      const m = /\((\w+) (?:in )?total\)/.exec(f.description);
      return m ? one('frenzy', { total: m[1] }) : one('frenzyMove', { dc: monkDc(c) });
    }
    case 'mystic-fighting-style':
    case 'improved-mystic-fighting-style':
      return one('mysticStyle');
    case 'focused-strike':
      return one('focusedStrike');
    case 'toxic-touch':
      return one('toxicTouch', { dc: monkDc(c) });
    case 'toxic-blood':
      return one('toxicBlood', { die: bloodied(c) ? martialArtsDie(c) : '1d6' });
    case 'opportunist':
      return one('opportunist');
    case 'unerring-accuracy':
      return one('unerring');
    case 'sun-shield':
      return one('sunShield', { damage: 5 + wis });
    case 'body-of-the-astral-self':
    case 'awakening-of-the-astral-self':
      return one('astralBody', { die: martialArtsDie(c) });
    case 'hour-of-reaping':
      return one('reaping', { dc: monkDc(c) });
    case 'path-of-the-kensei':
      return one('kensei');
    default:
      return [];
  }
}

/** Buttons a Monk feature gets on its card. */
export function monkButtons(c: Character, f: Feature): ClassButton[] {
  if (!own(c, f)) return [];
  const lvl = monkLevel(c) || c.level;
  const wis = modOf(c, 'wis');
  switch (lineKey(f.name)) {
    case 'self-restoration':
      return [{ kind: 'endCondition', conditions: ['charmed', 'frightened', 'poisoned'] }];
    case 'stillness-of-mind':
      return [{ kind: 'endCondition', conditions: ['charmed', 'frightened'] }];
    case 'physicians-touch':
      return [{ kind: 'endCondition', conditions: ['blinded', 'deafened', 'paralyzed', 'poisoned', 'stunned'] }];
    case 'healing-technique':
      return [{ kind: 'endCondition', conditions: ['blinded', 'deafened', 'paralyzed', 'poisoned'] }];
    case 'toxic-blood':
      return [{ kind: 'roll', dice: bloodied(c) ? martialArtsDie(c) : '1d6', label: 'poison' }];
    case 'body-of-the-astral-self':
      return [
        { kind: 'roll', dice: `1d10+${wis}`, label: 'reduce' },
        { kind: 'roll', dice: martialArtsDie(c), label: 'arms' },
      ];
    case 'awakening-of-the-astral-self':
      return [
        { kind: 'roll', dice: `1d10+${wis + lvl}`, label: 'reduce' },
        { kind: 'roll', dice: martialArtsDie(c), label: 'arms' },
      ];
    case 'path-of-the-kensei':
      return [{ kind: 'roll', dice: '1d4', label: 'kensei' }];
    case 'shadow-step':
    case 'sun-shield':
    case 'fleet-step':
    case 'opportunist':
    case 'unerring-accuracy':
    case 'hour-of-reaping':
      return [{ kind: 'announce' }];
    case 'drunken-technique':
    case 'intoxicated-frenzy':
      return isLegacy(f) ? [] : [{ kind: 'announce' }];
    default:
      return [];
  }
}
