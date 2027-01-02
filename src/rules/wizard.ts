/**
 * Wizard features (2024, 2014 and their schools, extended sources and UA) that the content can't make
 * work on its own: numbers worked out from the character for the feature card, and buttons (Grim
 * Harvest's healing, Projected Ward, Overchannel's Necrotic damage, Convergent Future's Exhaustion,
 * dice of their own). Arcane Ward, Portent and Expert Divination live in wizardSchools.ts.
 * Pure functions, no React.
 */
import { pbOf, spellSaveDC } from './abilities';
import { fromClass, isLegacy, levelIn, lineKey, modOf, type ClassButton, type ClassLine } from './classLines';
import { attacksPerAction } from './fighter';
import type { Character, Feature, Spell } from './types';
import { portentDice, wardHp } from './wizardSchools';

export const wizardLevel = (c: Pick<Character, 'classes' | 'className' | 'level'>): number => levelIn(c, /^wizard/);

const own = (c: Character, f: Feature): boolean => fromClass(c, f, /^wizard/);

/** 2014 School Savant: the school whose spells cost half to copy ("Evocation Savant" → 'evocation'). */
export function savantSchool(f: Pick<Feature, 'name' | 'description'>): string | undefined {
  const m = /^(Abjuration|Conjuration|Divination|Enchantment|Evocation|Illusion|Necromancy|Transmutation) Savant$/.exec(f.name);
  return m && /half/i.test(f.description ?? '') ? m[1].toLowerCase() : undefined;
}

/**
 * Copying a spell into the spellbook at half the gold and time: a 2014 School Savant for its school;
 * Order of Scribes' Wizardly Quill (UA) and Technomancy's Technological Savant for every spell.
 */
export function halfCopyCost(c: Pick<Character, 'features'>, school: string | undefined): boolean {
  const s = (school ?? '').toLowerCase();
  return c.features.some((f) => (!!s && savantSchool(f) === s) || (/^(?:Wizardly Quill|Technological Savant)$/.test(f.name) && /\bhal(?:f|ves)\b/i.test(f.description ?? '')));
}

/** Grim Harvest (2014 Necromancy): HP back when a slot spell kills, twice its level (three times for Necromancy). */
export const grimHarvest = (spell: Pick<Spell, 'level' | 'school'>): number => (spell.level < 1 ? 0 : spell.level * ((spell.school ?? '').toLowerCase() === 'necromancy' ? 3 : 2));

/** Lines worked out from the character for a Wizard feature (keys of `classLines`). */
export function wizardLines(c: Character, f: Feature): ClassLine[] {
  if (!own(c, f)) return [];
  const lvl = wizardLevel(c) || c.level;
  const int = modOf(c, 'int');
  const half = Math.floor(lvl / 2);
  const dc = spellSaveDC(c) ?? 8 + pbOf(c) + int;
  const legacy = isLegacy(f);
  const one = (key: string, params?: ClassLine['params']): ClassLine[] => [{ key, params }];
  const school = savantSchool(f);
  if (school) return one('savant', { school: f.name.replace(/ Savant$/, '') });
  switch (lineKey(f.name)) {
    case 'ritual-adept':
      return one('ritualAdept');
    case 'memorize-spell':
      return one('memorize');
    case 'potent-cantrip':
      return one('potentCantrip');
    case 'sculpt-spells':
      return one('sculpt');
    case 'overchannel':
      return one('overchannel');
    case 'projected-ward': {
      const w = wardHp(c);
      return one('projectedWard', { hp: w?.up ? w.hp : 0 });
    }
    case 'spell-resistance':
      return one('spellResistance');
    case 'improved-abjuration':
      return one('improvedAbjuration', { pb: pbOf(c) });
    case 'portent':
    case 'greater-portent':
      return one('portent', { count: portentDice(c) });
    case 'expert-divination':
      return one('expertDivination');
    case 'illusory-reality':
      return one('illusoryReality');
    case 'malleable-illusions':
      return one('malleable');
    case 'durable-summons':
      return one('durableSummons', { temp: legacy ? 30 : 2 * lvl });
    case 'focused-conjuration':
      return one('focusedConjuration');
    case 'minor-conjuration':
      return one('minorConjuration');
    case 'alter-memories':
      return one('alterMemories', { hours: Math.max(1, 1 + (legacy ? modOf(c, 'cha') : int)), dc });
    case 'split-enchantment':
      return one('splitEnchantment');
    case 'grave-power':
      return one('gravePower');
    case 'harvest-undead':
      return one('harvestUndead', { hp: lvl });
    case 'grim-harvest':
      return one('grimHarvest');
    case 'transmuters-stone':
      return one(legacy ? 'stone2014' : 'stone');
    case 'potent-stone':
      return one('potentStone');
    case 'master-transmuter':
      return one('masterTransmuter');
    case 'minor-alchemy':
      return one('minorAlchemy');
    case 'extra-attack':
      return one('extraAttack', { count: attacksPerAction(c) });
    case 'song-of-victory':
      return /Bladesong/.test(f.description) ? one('songOfVictory2014', { int: Math.max(1, int) }) : one('songOfVictory');
    case 'irradiance-adept':
      return one('irradiance');
    case 'arcane-deflection':
      return one('arcaneDeflection');
    case 'power-surge':
      return one('powerSurge', { damage: half, max: Math.max(1, int) });
    case 'deflecting-shroud':
      return one('deflectingShroud', { damage: half });
    case 'wizardly-quill':
      return one('quill');
    case 'awakened-spellbook':
      return one('awakenedSpellbook');
    case 'master-scrivener':
      return one('masterScrivener');
    case 'convergent-future':
      return one('convergentFuture');
    case 'adjust-density':
      return one('adjustDensity', { size: lvl >= 10 ? 'Huge' : 'Large' });
    case 'gravity-well':
      return one('gravityWell');
    case 'ancient-companion':
      return one('ancientCompanion');
    case 'infuse-potions':
      return one('infusePotions');
    case 'infuse-scrolls':
      return one('infuseScrolls');
    case 'infuse-weapons-and-armor':
      return one('infuseWeapons');
    case 'superior-artificer':
      return one('superiorArtificer');
    case 'master-artificer':
      return one('masterArtificer');
    case 'reckless-casting':
      return one('reckless');
    case 'controlled-chaos':
      return one('recklessHigher');
    case 'alchemical-casting':
      return one(/attuned armor/.test(f.description) ? 'alchemicalInvention' : 'alchemicalLore');
    case 'lore-mastery':
      return one('loreMastery', { int: int });
    case 'relentless-naming':
      return one('relentlessNaming');
    case 'psionic-focus':
      return one('psionicFocus');
    case 'empowered-psionics':
      return one('empoweredPsionics', { int });
    case 'thought-travel':
      return one('thoughtTravel');
    case 'rune-maven':
      return one('runeMaven', { count: Math.max(1, Math.ceil(int / 2)) });
    case 'technological-savant':
      return one('techSavant');
    case 'arcane-initiate':
      return one('theurgyInitiate');
    case 'arcane-acolyte':
      return one('theurgyLevel', { level: 1 });
    case 'arcane-priest':
      return one('theurgyLevel', { level: 6 });
    case 'arcane-high-priest':
      return one('theurgyLevel', { level: 17 });
    default:
      return [];
  }
}

/** Buttons a Wizard feature gets on its card. */
export function wizardButtons(c: Character, f: Feature): ClassButton[] {
  if (!own(c, f)) return [];
  const lvl = wizardLevel(c) || c.level;
  const announce: ClassButton = { kind: 'announce' };
  switch (lineKey(f.name)) {
    case 'projected-ward':
      return [{ kind: 'ward' }];
    case 'overchannel':
      return [{ kind: 'selfDamage', perLevel: 2 }];
    case 'harvest-undead':
      return [{ kind: 'heal', amount: lvl }];
    case 'grim-harvest':
      return [
        { kind: 'heal', amount: 0, perLevel: 2 },
        { kind: 'heal', amount: 0, perLevel: 3 },
      ];
    case 'convergent-future':
      return [{ kind: 'exhaustion' }];
    case 'master-transmuter':
      return [announce, { kind: 'roll', dice: '3d10', label: 'years' }];
    case 'reckless-casting':
      return [{ kind: 'roll', dice: '1d10', label: 'table' }];
    case 'thought-travel':
      return [{ kind: 'roll', dice: '1d10', label: 'force' }];
    case 'illusory-reality':
    case 'malleable-illusions':
    case 'minor-conjuration':
    case 'minor-alchemy':
    case 'arcane-deflection':
    case 'power-surge':
    case 'wizardly-quill':
    case 'adjust-density':
    case 'infuse-potions':
    case 'infuse-scrolls':
    case 'infuse-weapons-and-armor':
    case 'alter-memories':
      return [announce];
    case 'song-of-victory':
      return /Bladesong/.test(f.description) ? [] : [announce];
    default:
      return [];
  }
}
