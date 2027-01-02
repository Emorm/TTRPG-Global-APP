/**
 * Feats on the feature card (2024 PHB and SRD, the extended sources, 2014 and playtest printings).
 * Most feats are plain content grants (scores, proficiencies, spells, modifiers, uses, dice); what the
 * engine reads on its own is in featHooks.ts (Heavy Armor Master in the damage box, Elemental Adept's
 * dice, Boon of the Iron Mind, the feat effect switches). This module adds the rest:
 *
 * - featLines: numbers worked out for the character (a save DC from the raised score, the Temporary
 *   HP Inspiring Leader gives, the weapons a feat works with and their numbers).
 * - featButtons: what a plain Use can't do (roll the feat's dice, gain Temporary HP, spend a Hit Point
 *   Die, gain Exhaustion or Heroic Inspiration, end a condition), and a Use button for feats that are
 *   a Reaction, a Bonus Action or a once-per-turn rider.
 *
 * Everything keys on the feat feature (origin 'feat', or an option under one), never on a class.
 */
import { abilityModifier, pbOf, spellAttackBonus, spellcastingAbility, spellSaveDC } from './abilities';
import { roll, rollDie, type Rng } from './dice';
import { featKey, featPicks, isFeat, isLegacyFeat, raisedAbility } from './featHooks';
import { WEAPON_ATTACK_PREFIX } from './items';
import { skillBonus } from './proficiency';
import { psionicTalentDie } from './sorcerer';
import { spellSlots } from './spellcasting';
import type { Ability, Attack, Character, Condition, Feature } from './types';
import { heal, hitDicePools, hitDiceAvailable, isDead, type VitalsResult } from './vitals';
import type { RuleSet } from './modules';

/** A line of numbers for the feature card (`feats.lines.<key>` in the strings). */
export interface FeatLine {
  key: string;
  params?: Record<string, string | number>;
}

export type FeatButton =
  /** Nothing to spend: the button says the feat was used (a Reaction, a Bonus Action, a once-per-turn rider). */
  | { kind: 'announce' }
  /** Roll these dice and report the total (`feats.dice.<label>`). */
  | { kind: 'roll'; dice: string; label: string }
  /** Gain this many Temporary Hit Points. */
  | { kind: 'tempHp'; amount: number }
  /** Spend one of your Hit Point Dice and regain the roll (+ CON modifier with `addCon`). */
  | { kind: 'hitDie'; addCon: boolean }
  /** Spend up to `count` Hit Point Dice and roll them for damage (Spellfire Adept). */
  | { kind: 'hitDiceDamage'; count: number }
  /** Gain 1 Exhaustion level (Will to Survive). */
  | { kind: 'exhaustion' }
  /** Gain Heroic Inspiration (Raised By Cultists). */
  | { kind: 'heroic' }
  /** End one of these conditions on yourself (Boon of the Unfettered). */
  | { kind: 'endCondition'; conditions: Condition[] };

const ABILITY_LIST: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const mod = (c: Pick<Character, 'abilities'>, a: Ability) => abilityModifier(c.abilities[a]);
/** The ability with the best modifier among these. */
const best = (c: Pick<Character, 'abilities'>, from: Ability[]) => from.reduce((b, a) => (mod(c, a) > mod(c, b) ? a : b));
const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

/** The feat a feature belongs to: itself, or the feat an option of it was picked under ("Strike of the Giants: Fire Strike"). */
export function featOf(c: Pick<Character, 'features'>, f: Pick<Feature, 'id' | 'name' | 'origin'>): Feature | undefined {
  const parent = c.features.find((g) => isFeat(g) && g.id !== f.id && f.id.startsWith(`${g.id}/`) && f.name.startsWith(`${g.name}: `));
  return parent ?? (isFeat(f) ? (f as Feature) : undefined);
}

/** Abilities named in the feat's "Increase X, Y or Z by 1" (all six when it says "one ability score"). */
function offered(text: string): Ability[] {
  const m = /Increase ((?:(?:STR|DEX|CON|INT|WIS|CHA)(?:, | or )?)+) by 1/.exec(text);
  return m ? ABILITY_LIST.filter((a) => m[1].includes(a.toUpperCase())) : ABILITY_LIST;
}

/** The score the feat raised, or the best of those it offers when not picked yet. */
function raised(c: Character, f: Feature): Ability {
  return raisedAbility(c, f) ?? best(c, offered(f.description ?? ''));
}

/** Weapon rows on the Actions tab that match. */
function weaponRows(c: Character, test: (a: Attack) => boolean): Attack[] {
  return (c.attacks ?? []).filter((a) => a.id.startsWith(WEAPON_ATTACK_PREFIX) && test(a));
}
const rowList = (rows: Attack[]) => rows.map((a) => `${a.name} ${a.bonus} (${a.damage})`).join('; ');
/** "Rapier +7 (1d8+4 Piercing); Dagger …", or '—' when none. */
const listOf = (rows: Attack[]) => rowList(rows) || '—';
const typed = (type: string) => (a: Attack) => new RegExp(`\\b${type}\\b`, 'i').test(a.damage);
const melee = (a: Attack) => !/\d+\s*\/\s*\d+/.test(a.range) || /reach|5 ft|10 ft/i.test(a.range);
const ranged = (a: Attack) => /\d+\s*\/\s*\d+/.test(a.range) && !/thrown/i.test(a.name);
const named = (re: RegExp) => (a: Attack) => re.test(a.name);
/** The first die of a damage text ("1d8+4 Piercing" → '1d8'). */
const firstDie = (a: Attack | undefined) => /\d+d\d+/.exec(a?.damage ?? '')?.[0];

/** The Psionic Talent die as dice (playtest Wild Talent): d6, d8 at 5, d10 at 11, d12 at 17. */
const talentDie = (level: number): string => `1d${psionicTalentDie(level)}`;

/** The casting ability for feat spells and familiars: the class's, or the raised score. */
function castMod(c: Character, f: Feature): number {
  const a = spellcastingAbility(c) ?? raised(c, f);
  return mod(c, a);
}

interface Ctx {
  c: Character;
  f: Feature;
  legacy: boolean;
  pb: number;
}

interface Spec {
  lines?: (x: Ctx) => FeatLine[];
  buttons?: (x: Ctx) => FeatButton[];
}

const line = (key: string, params?: FeatLine['params']): FeatLine => ({ key, ...(params ? { params } : {}) });
const ANNOUNCE: FeatButton = { kind: 'announce' };
const announce: Spec = { buttons: () => [ANNOUNCE] };
/** Intuition dice of the Greater Dragonmark feats: now a d6. */
const greaterMark: Spec = { lines: () => [line('intuitionD6')], buttons: () => [{ kind: 'roll', dice: '1d6', label: 'intuition' }] };
const opportunity = (x: Ctx): FeatLine => {
  const row = weaponRows(x.c, melee)[0];
  return row ? line('opportunity', { weapon: `${row.name} ${row.bonus} (${row.damage})` }) : line('opportunityNone');
};

/** The familiar at your side, with its Hit Points, or a reminder to cast Find Familiar. */
function familiarLine(c: Character): FeatLine {
  const fam = (c.companions ?? []).find((x) => x.kind === 'familiar');
  return fam ? line('familiar', { name: fam.name, hp: fam.hp.current, max: fam.hp.max }) : line('noFamiliar');
}

const SPECS: Record<string, Spec> = {
  // ---- 2024 PHB and SRD ----
  'savage-attacker': { lines: ({ c }) => [line('savage', { list: listOf(weaponRows(c, () => true)) })] },
  grappler: { lines: ({ c, pb }) => [line('grappleDc', { dc: 8 + pb + mod(c, 'str') })] },
  defense: { lines: ({ c }) => [line('defense', { ac: c.armorClass })] },
  // 2024: PB on every Heavy weapon hit made with the Attack action on your turn (no once-per-turn cap; in
  // the rows already). Hew, or the 2014 Bonus Action attack: a Use button. 2014's −5/+10 is a switch (effects.ts).
  'great-weapon-master': {
    lines: ({ c, pb, legacy }) => (legacy ? [line('gwm2014')] : [line('gwm', { pb, list: listOf(weaponRows(c, (a) => /\bHeavy\b/.test(a.notes))) })]),
    buttons: () => [ANNOUNCE],
  },
  'great-weapon-fighting': { lines: ({ c }) => [line('gwf', { list: listOf(weaponRows(c, (a) => !!a.rolls?.minDie || !!a.rolls?.rerollLow)) })] },
  'two-weapon-fighting': { lines: ({ c }) => [line('twf', { list: listOf(weaponRows(c, named(/\(Light\)$/))) })] },
  'boon-of-combat-prowess': announce,
  'boon-of-dimensional-travel': announce,
  'boon-of-irresistible-offense': { lines: ({ c, f, legacy }) => (legacy ? [line('ignoreResistance')] : [line('irresistible', { damage: c.abilities[raised(c, f)] })]) },
  // A creature spends one of its Hit Point Dice: the die's roll + PB (2014: 1d6 + 4 + its number of Hit Dice).
  healer: {
    lines: ({ pb, legacy }) => [legacy ? line('healer2014') : line('healer', { pb })],
    buttons: ({ pb, legacy }) => (legacy ? [{ kind: 'roll', dice: '1d6+4', label: 'healer2014' }] : [6, 8, 10, 12].map((d) => ({ kind: 'roll' as const, dice: `1d${d}+${pb}`, label: 'healer' }))),
  },
  protection: announce,
  'crossbow-expert': { lines: ({ c }) => [line('crossbows', { list: listOf(weaponRows(c, named(/crossbow/i))) })], buttons: ({ legacy }) => (legacy ? [ANNOUNCE] : []) },
  crusher: { lines: ({ c }) => [line('crusher', { list: listOf(weaponRows(c, typed('Bludgeoning'))) })], buttons: () => [ANNOUNCE] },
  piercer: {
    lines: ({ c }) => [line('piercer', { list: listOf(weaponRows(c, typed('Piercing'))) })],
    buttons: ({ c }) => {
      const die = firstDie(weaponRows(c, typed('Piercing'))[0]);
      return die ? [{ kind: 'roll', dice: `1d${die.split('d')[1]}`, label: 'reroll' }] : [ANNOUNCE];
    },
  },
  slasher: { lines: ({ c }) => [line('slasher', { list: listOf(weaponRows(c, typed('Slashing'))) })], buttons: () => [ANNOUNCE] },
  'defensive-duelist': { lines: ({ c, pb }) => [line('duelist', { pb, ac: c.armorClass + pb })] },
  'dual-wielder': { lines: ({ c, legacy }) => (legacy ? [line('dualWielder2014', { ac: c.armorClass + 1 })] : [line('dualWielder', { list: listOf(weaponRows(c, named(/\(Light\)$/))) })]), buttons: ({ legacy }) => (legacy ? [] : [ANNOUNCE]) },
  'heavy-armor-master': { lines: ({ c, pb, legacy }) => [line(c.itemEffects?.armor === 'heavy' ? 'ham' : 'hamOff', { amount: legacy ? 3 : pb })] },
  // Temporary HP for up to six creatures: level + the raised score's modifier (2014: + CHA).
  'inspiring-leader': {
    lines: ({ c, f, legacy }) => [line('inspiring', { amount: Math.max(0, c.level + mod(c, legacy ? 'cha' : raised(c, f))) })],
    buttons: ({ c, f, legacy }) => [{ kind: 'tempHp', amount: Math.max(0, c.level + mod(c, legacy ? 'cha' : raised(c, f))) }],
  },
  'mounted-combatant': { buttons: () => [ANNOUNCE] },
  'polearm-master': {
    lines: ({ c }) => [line('polearm', { dice: `1d4${signed(mod(c, best(c, ['str', 'dex'])))}`, list: listOf(weaponRows(c, named(/quarterstaff|spear|glaive|halberd|pike/i))) })],
    buttons: () => [ANNOUNCE],
  },
  sentinel: { lines: (x) => [opportunity(x)], buttons: () => [ANNOUNCE] },
  sharpshooter: { lines: ({ c, legacy }) => (legacy ? [] : [line('sharpshooter', { list: listOf(weaponRows(c, ranged).map((a) => ({ ...a, damage: `${a.range}` }))) })]) },
  'spell-sniper': { lines: ({ c }) => [line('spellSniper', { bonus: signed(spellAttackBonus(c) ?? 0) })] },
  'will-to-survive': { buttons: () => [{ kind: 'exhaustion' }] },
  // Short Rest meal for 4 + PB creatures (the feat's roll); PB treats, each PB Temporary HP.
  chef: { lines: ({ pb }) => [line('chef', { creatures: 4 + pb, treats: pb })], buttons: ({ pb }) => [{ kind: 'tempHp', amount: pb }] },
  // Spells ignore Resistance to the picked type; its 1s count as 2s (featHooks.ts, spell math).
  'elemental-adept': { lines: ({ c, f }) => [line('elementalAdept', { types: featPicks(c, f, 'element').join(', ') || '—' })] },

  // ---- World of Warcraft ----
  clearcasting: { lines: () => [line('clearcasting')], buttons: () => [ANNOUNCE] },
  'enveloping-mist': announce,
  'fingers-of-frost': { buttons: ({ pb }) => [{ kind: 'roll', dice: `${pb}d4`, label: 'cold' }] },
  'fists-of-fury': { lines: ({ c }) => [line('fists', { die: c.unarmed?.die ?? '1' })] },
  'hot-streak': { buttons: () => [{ kind: 'roll', dice: '1d4', label: 'burn' }] },
  'stagger-and-sway': { lines: ({ c }) => [line('stagger', { reduce: Math.max(1, mod(c, 'dex')), remove: Math.max(0, mod(c, 'wis')) })], buttons: () => [{ kind: 'roll', dice: '1d6', label: 'delayed' }] },

  // ---- Arcana Unleashed, Heroes of Faerûn, Eberron and other extended sources ----
  'boon-of-the-iron-mind': { lines: () => [line('ironMind')] },
  'elemental-familiar': {
    lines: ({ c, f, pb }) => [line('dc', { dc: 8 + pb + castMod(c, f) })],
    buttons: () => [{ kind: 'roll', dice: '2d4', label: 'burst' }],
  },
  'otherworldly-familiar': { lines: ({ c }) => [line('otherworldlyFamiliar'), familiarLine(c)] },
  'soothing-familiar': { lines: ({ c }) => [line('soothingFamiliar'), familiarLine(c)] },
  'spell-subterfuge': { lines: ({ c, f }) => [line('timesPerLongRest', { n: Math.max(1, mod(c, raised(c, f))) })], buttons: () => [ANNOUNCE] },
  'greater-mark-of-detection': greaterMark,
  'greater-mark-of-finding': greaterMark,
  'greater-mark-of-making': greaterMark,
  'greater-mark-of-passage': greaterMark,
  'greater-mark-of-sentinel': greaterMark,
  'greater-mark-of-shadow': greaterMark,
  'greater-mark-of-storm': greaterMark,
  'lords-alliance-agent': { buttons: () => [ANNOUNCE] },
  'tyro-of-the-gauntlet': announce,
  'zhentarim-ruffian': { lines: (x) => [opportunity(x)], buttons: () => [ANNOUNCE] },
  'boon-of-bloodshed': { lines: ({ c, pb }) => [line(c.hp.current <= c.hp.max / 2 ? 'bloodshedOn' : 'bloodshedOff', { pb })] },
  'boon-of-bountiful-health': { lines: () => [line('bountifulHealth')] },
  'boon-of-fortunes-favor': announce,
  'harper-teamwork': announce,
  'spellfire-adept': { buttons: () => [{ kind: 'hitDiceDamage', count: 2 }] },
  'street-justice': { lines: ({ pb }) => [line('streetJustice', { pb })] },
  'zhentarim-tactics': { lines: (x) => [opportunity(x)], buttons: () => [ANNOUNCE] },
  'pack-fighting': { lines: ({ pb }) => [line('pack', { half: Math.floor(pb / 2), full: pb })] },
  'prone-fighting': { lines: () => [line('proneFighting')] },
  'shifting-combatant': { lines: ({ c, f, pb }) => [line('dc', { dc: 8 + pb + mod(c, raised(c, f)) })], buttons: () => [{ kind: 'roll', dice: '1d10', label: 'bludgeoning' }] },
  'tactical-combatant': { buttons: () => [{ kind: 'roll', dice: '1d6', label: 'check' }, ANNOUNCE] },
  'shadow-trapper': {
    lines: ({ c, f, pb }) => {
      const m = mod(c, raised(c, f));
      return [line('dc', { dc: 8 + pb + m }), line('sorrowfulEmbrace', { damage: Math.max(0, Math.floor(c.level / 2) + m) })];
    },
  },
  // Playtest villainous options (UA).
  'atoners-grace': announce,
  'raised-by-cultists': { buttons: () => [{ kind: 'heroic' }, ANNOUNCE] },
  trapper: { lines: ({ pb }) => [line('trapper', { pb })], buttons: () => [ANNOUNCE] },
  underhanded: announce,
  'boon-of-the-hunters-eye': announce,
  'lich-initiate': {
    lines: ({ c, f }) => [line('spiritJar', { ac: spellSaveDC(c) ?? 8 + pbOf(c) + castMod(c, f), hp: castMod(c, f) + c.level })],
    buttons: ({ c, f }) => [{ kind: 'roll', dice: `1d6${signed(castMod(c, f))}`, label: 'necrotic' }],
  },
  'transfer-life': { lines: ({ c, f, pb }) => [line('transferLife', { amount: Math.max(1, pb + castMod(c, f)) })] },
  bomber: { lines: ({ c }) => [line('bomber', { list: listOf(weaponRows(c, named(/thrown|flask|vial/i))) })] },

  // ---- 2014 printings ----
  actor: { lines: ({ c, legacy }) => (legacy ? [line('actor2014', { dc: 10 + skillBonus(c, 'deception') })] : []) },
  athlete: { lines: ({ c, legacy }) => (legacy ? [line('athlete2014', { speed: c.speed })] : []) },
  charger: { lines: ({ legacy }) => (legacy ? [line('charger2014')] : []), buttons: ({ legacy }) => (legacy ? [ANNOUNCE] : []) },
  'dungeon-delver': { lines: () => [line('dungeonDelver')] },
  // 2024: a Bonus Action spends one Hit Point Die and regains its roll. 2014: each Hit Point Die heals at least 2 × CON.
  durable: { lines: ({ c, legacy }) => (legacy ? [line('durable2014', { min: Math.max(2, 2 * mod(c, 'con')) })] : []), buttons: ({ legacy }) => (legacy ? [] : [{ kind: 'hitDie', addCon: false }]) },
  'keen-mind': { lines: ({ legacy }) => (legacy ? [line('keenMind2014')] : []) },
  'shield-master': { lines: ({ c }) => [line(c.itemEffects?.shield ? 'shieldMaster' : 'shieldMasterOff')], buttons: ({ legacy }) => (legacy ? [ANNOUNCE] : []) },
  skulker: { lines: ({ c }) => [line('skulker', { stealth: signed(skillBonus(c, 'stealth')) })] },
  // One more level 9 slot, added to the slot table (featHooks.ts featSlots).
  'boon-of-high-magic': { lines: ({ c }) => [line('highMagic', { slots: spellSlots(c)[8] ?? 0 })] },
  'boon-of-immortality': { lines: () => [line('immortality')] },
  // The level 1–3 spells with an action casting time the boon can pick from.
  'boon-of-quick-casting': { lines: ({ c }) => [line('quickCasting', { list: c.spells.filter((x) => x.level >= 1 && x.level <= 3 && /^(?:1 )?action$/i.test(x.castingTime ?? '')).map((x) => x.name).join(', ') || '—' })] },
  'boon-of-the-unfettered': { buttons: () => [{ kind: 'endCondition', conditions: ['grappled', 'restrained'] }] },
  'bountiful-luck': announce,
  'dwarven-fortitude': { buttons: () => [{ kind: 'hitDie', addCon: true }] },
  'elven-accuracy': { lines: ({ c }) => [line('elvenAccuracy', { list: listOf(weaponRows(c, (a) => !/str/i.test(a.notes))) })] },
  'flames-of-phlegethos': { lines: () => [line('phlegethos')], buttons: () => [{ kind: 'roll', dice: '1d4', label: 'fire' }] },
  'vigor-of-the-hill-giant': { lines: ({ c, pb, legacy }) => (legacy ? [] : [line('ironStomach', { amount: mod(c, 'con') + pb })]), buttons: () => [ANNOUNCE] },
  'vigor-of-the-hill-giant-revised': announce,
  // Cloudy Escape: Resistance to the hit (damage box switch), half the PB (rounded up) times per Long Rest.
  'guile-of-the-cloud-giant-revised': { lines: ({ pb }) => [line('cloudyEscape', { n: Math.ceil(pb / 2) })] },
  'cohort-of-chaos': { buttons: () => [{ kind: 'roll', dice: '1d4', label: 'flare' }, { kind: 'roll', dice: '1d8', label: 'force' }] },
  'planar-wanderer': { buttons: ({ legacy }) => [{ kind: 'roll', dice: '3d8', label: legacy ? 'force' : 'psychic' }] },
  // Playtest (UA) feats.
  'spear-mastery': { buttons: () => [ANNOUNCE] },
  'orcish-aggression': announce,
  'wonder-maker': { lines: ({ pb }) => [line('tinker', { bonus: signed(2 * pb) })] },
  'tandem-tactician': announce,
  'wild-talent': { lines: ({ c }) => [line('psionicTalent', { die: talentDie(c.level) })], buttons: ({ c }) => [{ kind: 'roll', dice: talentDie(c.level), label: 'talent' }] },
  'metabolic-control': { lines: ({ c }) => [line('psionicTalent', { die: talentDie(c.level) })], buttons: () => [ANNOUNCE] },
  'tower-of-iron-will': { buttons: ({ c }) => [{ kind: 'roll', dice: talentDie(c.level), label: 'talent' }] },
  'rune-carver-adept': { lines: ({ pb }) => [line('runeObjects', { n: pb })] },
  'grudge-bearer': { lines: ({ pb }) => [line('grudgeLore', { bonus: signed(2 * pb) })] },
  'blade-mastery': { buttons: () => [ANNOUNCE] },
  'fell-handed': { lines: ({ c }) => [line('fellHanded', { damage: Math.max(0, mod(c, 'str')) })] },
};

/** "DC 8 + the raised score's modifier + PB" (Telekinetic, Poisoner, Shifting Combatant…): the feat's save DC. */
const RAISED_DC = /DC 8 \+ (?:(?:PB|your Proficiency Bonus|Proficiency Bonus) \+ )?(?:the |your )?raised (?:score|ability)(?:'s|’s)? modifier/i;

/** Lines for an option picked under a feat: a giant strike's dice and its DC. */
function optionLines(c: Character, f: Feature, feat: Feature): FeatLine[] {
  const text = f.description ?? '';
  // Strike of the Giants: DC 8 + PB + STR or CON modifier.
  if (/^strike-of-the-giants/.test(featKey(feat.name)) && /\bsave\b/i.test(text)) return [line('dc', { dc: 8 + pbOf(c) + mod(c, best(c, ['str', 'con'])) })];
  if (featKey(feat.name) === 'boon-of-magic-school-mastery') {
    const school = f.name.split(': ')[1] ?? '';
    const spells = c.spells.filter((s) => s.from === f.name).map((s) => s.name);
    return [line('schoolSpells', { school, list: spells.join(', ') || '—' })];
  }
  return [];
}

/** Buttons for an option picked under a feat: "+1d10 Fire damage" becomes a roll. */
function optionButtons(f: Feature): FeatButton[] {
  const m = /^\+(\d+d\d+) (?:damage of the weapon's type|(\w+))/.exec(f.description ?? '');
  if (m) return [{ kind: 'roll', dice: m[1], label: 'strike' }];
  // Brain-Seeking Tentacles: a Psionic Energy Die of Psychic damage (the die is the path's).
  if (/Psionic Energy Die/.test(f.description ?? '') && /extra Psychic damage/.test(f.description ?? '')) return [ANNOUNCE];
  return [];
}

function ctxOf(c: Character, f: Feature): Ctx {
  return { c, f, legacy: isLegacyFeat(f), pb: pbOf(c) };
}

/** Worked-out lines for a feat (or an option picked under one). Empty for other features. */
export function featLines(c: Character, f: Feature): FeatLine[] {
  const feat = featOf(c, f);
  if (!feat) return [];
  if (feat !== f) return optionLines(c, f, feat);
  const out = [...(SPECS[featKey(f.name)]?.lines?.(ctxOf(c, f)) ?? [])];
  // A save DC from the raised score that the generic DC reader leaves out.
  if (RAISED_DC.test(f.description ?? '') && !out.some((l) => l.key === 'dc')) out.push(line('dc', { dc: 8 + pbOf(c) + mod(c, raised(c, f)) }));
  return out;
}

/** Buttons for a feat (or an option picked under one). Empty for other features. */
export function featButtons(c: Character, f: Feature): FeatButton[] {
  const feat = featOf(c, f);
  if (!feat) return [];
  if (feat !== f) return optionButtons(f);
  const out = SPECS[featKey(f.name)]?.buttons?.(ctxOf(c, f)) ?? [];
  // A feat with its own uses or dice already has a Use or roll button on the card.
  return f.uses || f.cost || f.roll ? out.filter((b) => b.kind !== 'announce') : out;
}

// ---- Actions ----

/** The Hit Point Dice of the biggest size you have left. */
function biggestPool(c: Character) {
  return hitDicePools(c)
    .filter((p) => p.spent < p.count)
    .sort((a, b) => b.die - a.die)[0];
}

function spendOne(c: Character, die: number): Character {
  const pools = hitDicePools(c);
  const pool = pools.find((p) => p.die === die && p.spent < p.count);
  const nextPools = c.hitDice.pools?.length ? pools.map((p) => (p === pool ? { ...p, spent: p.spent + 1 } : p)) : undefined;
  return { ...c, hitDice: { ...c.hitDice, spent: c.hitDice.spent + 1, pools: nextPools }, updatedAt: Date.now() };
}

/**
 * Spend one Hit Point Die (the biggest left) and regain the roll, plus the CON modifier with `addCon`
 * (Dwarven Fortitude; the 2024 Durable adds nothing). Undefined with none left.
 */
export function featHitDieHeal(c: Character, rules: RuleSet, addCon: boolean, rng: Rng = Math.random): { result: VitalsResult; die: number; roll: number; amount: number } | undefined {
  if (hitDiceAvailable(c) === 0 || isDead(c)) return undefined;
  const pool = biggestPool(c);
  if (!pool) return undefined;
  const r = rollDie(pool.die, rng);
  const amount = Math.max(1, r + (addCon ? abilityModifier(c.abilities.con) : 0));
  return { result: heal(spendOne(c, pool.die), amount, rules), die: pool.die, roll: r, amount };
}

/** Spend up to `count` Hit Point Dice (the biggest first) and roll them as damage (Spellfire Adept). */
export function featHitDiceDamage(c: Character, count: number, rng: Rng = Math.random): { character: Character; dice: string; total: number } | undefined {
  let next = c;
  const rolled: number[] = [];
  const sizes: number[] = [];
  for (let i = 0; i < count; i++) {
    const pool = biggestPool(next);
    if (!pool) break;
    rolled.push(rollDie(pool.die, rng));
    sizes.push(pool.die);
    next = spendOne(next, pool.die);
  }
  if (!rolled.length) return undefined;
  return { character: next, dice: sizes.map((d) => `1d${d}`).join(' + '), total: rolled.reduce((a, b) => a + b, 0) };
}


/** Roll a feat's dice expression. */
export const rollFeatDice = (dice: string, rng: Rng = Math.random): number => roll(dice, rng).total;

