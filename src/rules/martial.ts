/**
 * Worked-out lines and buttons for the Fighter, Warlock, Barbarian and Ranger features that have no
 * switch, uses or dice of their own: the numbers they give you (a DC, an AC, a die size, a bonus), a
 * Use button that reports the rule with those numbers for reactions and actions, a Roll button for
 * their dice, and a Wild Surge reroll. Keys are `martial.<key>` in the strings. Pure functions.
 */
import { abilityModifier, proficiencyBonus, spellSaveDC } from './abilities';
import { barbarianLevel } from './barbarian';
import { lineKey } from './classLines';
import { fighterLevel } from './fighter';
import type { Ability, Character, Feature } from './types';
import { celestialTempHp, warlockLevel } from './warlock';

export interface MartialLine {
  /** `martial.<key>` in the strings. */
  key: string;
  params?: Record<string, string | number>;
  /** Dice the Roll button rolls (resolved for this character). */
  dice?: string;
  /** A Use button that reports the line (reactions, actions and Bonus Actions). */
  use?: boolean;
  /** A button that rolls again on the Wild Surge table (Unstable Backlash, Chaotic Fury). */
  surge?: boolean;
}

type C = Pick<Character, 'features' | 'abilities' | 'level' | 'classes' | 'className'>;
type F = Pick<Feature, 'id' | 'name' | 'description' | 'activation' | 'source'>;

const mod = (c: Pick<Character, 'abilities'>, a: Ability) => abilityModifier(c.abilities[a]);
const pb = (c: Pick<Character, 'level'>) => proficiencyBonus(c.level);
const text = (f: F) => f.description ?? '';
const acts = (f: F) => !!f.activation && f.activation !== 'always';

/** The die a pool feature rolls now ("Combat Superiority" → '1d10' at Fighter 10), by the first name found. */
function poolDie(c: C, names: string[]): { name: string; dice: string } | undefined {
  for (const n of names) {
    const p = c.features.find((x) => x.name === n && x.roll?.dice);
    if (p?.roll) return { name: p.name, dice: p.roll.dice };
  }
  return undefined;
}

const SUPERIORITY = ['Combat Superiority', 'Unwavering Mark'];
/** "Your Superiority Dice become d10s": the die the pool rolls now, read from its table. */
const DIE_UPGRADES: Record<string, string[]> = {
  'improved-combat-superiority': SUPERIORITY,
  'ultimate-combat-superiority': SUPERIORITY,
  'ferocious-charger': SUPERIORITY,
  'monster-slayer': SUPERIORITY,
  'indomitable-teleport': ['Arcane Shot'],
  'masterful-shots': ['Arcane Shot'],
  'deadly-arrow': ['Arcane Arrow'],
  'mighty-swarm': ['Gathered Swarm'],
};

type Maker = (c: C, f: F) => MartialLine[];
const line =
  (key: string, params?: (c: C, f: F) => Record<string, string | number>, extra?: Partial<MartialLine>): Maker =>
  (c, f) => [{ key, ...(params ? { params: params(c, f) } : {}), ...(acts(f) ? { use: true } : {}), ...extra }];

const MAKERS: Record<string, Maker> = {
  // ---- Fighter ----
  'war-bond': line('weaponBond'),
  'weapon-bond': line('weaponBond'),
  'eldritch-strike': line('eldritchStrike', (c) => ({ dc: spellSaveDC(c as Character) ?? 8 + pb(c) + mod(c, 'int') })),
  'team-tactics': line('teamTactics'),
  // New Despairing Strike effects: the DC is the Despairing Strikes one (8 + WIS + PB).
  'unsettled-strikes': line('unsettledStrikes', (c) => ({ dc: 8 + mod(c, 'wis') + pb(c) })),
  'born-to-the-saddle': line('bornToTheSaddle'),
  'unwavering-mark': line('unwaveringMark'),
  'hold-the-line': (c, f) =>
    /half your Fighter level/i.test(text(f)) ? [{ key: 'holdTheLineUa', params: { damage: Math.floor(fighterLevel(c) / 2) }, use: true }] : [{ key: 'holdTheLine' }],
  'vigilant-defender': line('vigilantDefender'),
  'defenders-blade': line('defendersBlade'),
  'flourish-parry': line('flourishParry', (c) => ({ ac: Math.max(1, mod(c, 'cha')) })),
  'bolder-brutalities': line('bolderBrutalities', (c) => ({ cha: Math.max(1, mod(c, 'cha')) })),
  'advanced-wounds': line('advancedWounds', (c) => ({ con: mod(c, 'con') })),
  'infernal-equipment': line('infernalEquipment'),
  'devils-misfortune': (c) => [{ key: 'devilsMisfortune', dice: poolDie(c, ['Infernal Wound'])?.dice ?? '1d6', use: true }],
  'infernal-bargain': (c) => [{ key: 'infernalBargain', params: { level: fighterLevel(c) }, dice: `3d6+${fighterLevel(c)}` }],
  'amethyst-pinnacle': line('amethystPinnacle'),
  'know-your-enemy': line('knowYourEnemy'),
  'magic-arrow': (_, f) => [{ key: /\+1/.test(text(f)) ? 'magicArrowPlus' : 'magicArrow' }],
  'rapid-strike': line('rapidStrike'),
  'manifest-echo': line('manifestEcho', (c) => ({ ac: 14 + pb(c) })),
  'echo-avatar': line('echoAvatar'),
  'conjure-arrows': line('conjureArrows'),
  'ever-ready-arrow': line('everReadyArrow'),
  'brutish-durability': () => [{ key: 'brutishDurability', dice: '1d6' }],
  'devastating-critical': line('devastatingCritical', (c) => ({ damage: fighterLevel(c) })),
  'psionic-armament': (c) => {
    const big = fighterLevel(c) >= 10;
    return [
      { key: 'augmentedDefenses', dice: big ? '1d12' : '1d10', use: true },
      { key: 'augmentedStrikes', dice: big ? '1d6' : '1d4' },
    ];
  },
  'close-quarters-shooting': line('closeQuartersShooting'),
  'snap-shot': line('snapShot'),
  // Scout (playtest): the Ranger's favored terrain benefits (the Ranger's own Natural Explorer has its picks).
  'natural-explorer': (_, f) => (/scout/i.test(f.source ?? '') ? [{ key: 'naturalExplorer' }] : []),

  // ---- Warlock ----
  'malign-brutality': line('malignBrutality'),
  'absolute-tyranny': line('absoluteTyranny'),
  'primeval-protection': (c, f) => {
    const own = c.features.find((x) => x.id !== f.id && x.name === f.name && /^Resistance to (\w+) damage/.test(x.description ?? ''));
    const type = own ? /^Resistance to (\w+)/.exec(own.description ?? '')![1] : undefined;
    return [type ? { key: 'primevalProtection', params: { type } } : { key: 'primevalProtectionPick' }];
  },
  'celestial-resistance': (c) => restTemp(c as Character),
  'radiant-resistance': (c) => restTemp(c as Character),
  'master-of-hexes': (_, f) => [/without resting/i.test(text(f)) ? { key: 'masterOfHexesUa' } : { key: 'masterOfHexes', use: true }],
  'sanctuary-vessel': line('sanctuaryVessel', (c) => ({ pb: pb(c) })),
  'undying-nature': line('undyingNature'),
  'personal-encryption': line('personalEncryption'),
  'shadow-hound': line('shadowHound'),
  'scion-of-the-deep': line('scionOfTheDeep'),
  'protective-wish': line('protectiveWish'),
  'sentinel-raven': line('sentinelRaven', (c) => ({ cha: mod(c, 'cha') })),
  'soul-of-the-raven': line('soulOfTheRaven'),
  'astral-refuge': line('astralRefuge'),

  // ---- Ranger ----
  // 2014 Ranger: the Druid's Land's Stride has its own line (druid.ts).
  'lands-stride': (_, f) => (/ranger/i.test(f.source ?? '') ? [{ key: 'landsStride' }] : []),

  // ---- Barbarian ----
  'spirits-fury': line('extraAttack1820'),
  'vengeful-spirits': line('extraAttack1820'),
  'piercing-irradiance': line('piercingIrradiance'),
  'shielding-storm': line('shieldingStorm'),
  'warrior-of-the-gods': line('warriorOfTheGods'),
  'bestial-soul': line('bestialSoul'),
  'unstable-backlash': () => [{ key: 'unstableBacklash', surge: true }],
  'chaotic-fury': () => [{ key: 'chaoticFury', surge: true }],
  'magic-reserves': (c) => {
    const die = barbarianLevel(c) >= 14 ? '1d6' : '1d4';
    return [{ key: 'magicReserves', dice: die }];
  },
};

function restTemp(c: Character): MartialLine[] {
  const t = celestialTempHp(c);
  return [{ key: 'restTempHp', params: { self: t?.self ?? Math.max(0, warlockLevel(c) + mod(c, 'cha')), allies: t?.allies ?? 0 } }];
}

/** Lines (and buttons) for one feature; empty for features this file doesn't cover. */
export function martialLines(c: C, f: F): MartialLine[] {
  const key = lineKey(f.name);
  const out: MartialLine[] = [];
  const pool = DIE_UPGRADES[key];
  if (pool) {
    const p = poolDie(c, pool);
    if (p) out.push({ key: 'dieNow', params: { name: p.name, dice: p.dice } });
    // Masterful Shots is also a reaction.
    if (key === 'masterful-shots') out.push({ key: 'masterfulShots', use: true });
    return out;
  }
  return MAKERS[key]?.(c, f) ?? [];
}
