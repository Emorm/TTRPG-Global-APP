/**
 * Artificer features (2024 and 2014, with their subclasses) that the content can't make work on its
 * own: numbers worked out from the character for the feature card, and buttons (Arcane Firearm's d8,
 * Improved Defender's jolt back, the 2014 Soul of Artifice's drop to 1 HP). Replicate Magic Item and
 * Cheat Death are in replicate.ts, Spell-Storing Item in spellStoring.ts, the Steel Defender in
 * companions.ts. Pure functions, no React.
 */
import { pbOf } from './abilities';
import { fromClass, isLegacy, lineKey, modOf, type ClassButton, type ClassLine } from './classLines';
import { attacksPerAction } from './fighter';
import { attunedCount, maxAttuned } from './inventory';
import type { Character, Feature } from './types';

const own = (c: Character, f: Feature): boolean => fromClass(c, f, /^artificer/);

/** 2014 Soul of Artifice: +1 to every saving throw per attuned magic item. */
export function soulOfArtificeSaves(c: Character): number {
  const f = c.features.find((x) => x.name === 'Soul of Artifice' && /\+1 to all saving throws/i.test(x.description ?? ''));
  return f ? attunedCount(c) : 0;
}

/** Lines worked out from the character for an Artificer feature (keys of `classLines`). */
export function artificerLines(c: Character, f: Feature): ClassLine[] {
  if (!own(c, f)) return [];
  const int = modOf(c, 'int');
  const one = (key: string, params?: ClassLine['params']): ClassLine[] => [{ key, params }];
  switch (lineKey(f.name)) {
    case 'magic-item-adept':
    case 'magic-item-savant':
    case 'magic-item-master':
      return one('attune', { count: maxAttuned(c), now: attunedCount(c) });
    case 'advanced-artifice':
      return [...one('attune', { count: maxAttuned(c), now: attunedCount(c) }), { key: 'refreshedGenius' }];
    case 'soul-of-artifice':
      return isLegacy(f) ? one('soul2014', { bonus: soulOfArtificeSaves(c) }) : one('soul');
    case 'magical-tinkering':
      return one('tinkering', { max: Math.max(1, int) });
    case 'the-right-tool-for-the-job':
      return one('rightTool');
    case 'tool-expertise':
      return one('toolExpertise', { pb: 2 * pbOf(c) });
    case 'spell-storing-item':
      return one('spellStoring', { uses: Math.max(2, 2 * int) });
    case 'arcane-armor':
    case 'power-armor':
      return one('arcaneArmor');
    case 'armor-modifications':
      return one('armorMods');
    case 'perfected-armor':
      return one('perfectedArmor');
    case 'extra-attack':
      return one('extraAttack', { count: attacksPerAction(c) });
    case 'arcane-firearm':
      return one('arcaneFirearm');
    case 'fortified-position':
      return one('fortified');
    case 'steel-defender':
      return one('steelDefender');
    case 'improved-defender':
      return one('improvedDefender', { damage: `1d4+${int}` });
    case 'guided-precision':
      return one('guidedPrecision', { int });
    case 'ingenious-movement':
      return one('ingeniousMovement');
    case 'improved-reanimation':
      return one('improvedReanimation');
    default:
      return [];
  }
}

/** Buttons an Artificer feature gets on its card. */
export function artificerButtons(c: Character, f: Feature): ClassButton[] {
  if (!own(c, f)) return [];
  const int = modOf(c, 'int');
  switch (lineKey(f.name)) {
    case 'arcane-firearm':
      return [{ kind: 'roll', dice: '1d8', label: 'firearm' }];
    case 'improved-defender':
      return [{ kind: 'roll', dice: `1d4+${int}`, label: 'force' }];
    case 'soul-of-artifice':
      // 2014: a Reaction at 0 HP ends an infusion and leaves you at 1 HP.
      return isLegacy(f) ? [{ kind: 'heal', amount: 1 }] : [];
    case 'magical-tinkering':
    case 'the-right-tool-for-the-job':
    case 'ingenious-movement':
    case 'arcane-armor':
    case 'power-armor':
      return [{ kind: 'announce' }];
    default:
      return [];
  }
}
