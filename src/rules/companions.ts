/**
 * Companions: familiars, steeds, a Beast Master's companion and any other creature that fights at
 * the character's side. Each companion keeps its own Hit Points; its stat block comes either from a
 * Beast in the library (a familiar's form) or is built from the character (2024 Primal Companion and
 * Otherworldly Steed, which scale with the Ranger level or the spell's level).
 *
 * 2024 rules, in brief:
 * - Find Familiar: a CR 0 Beast form (Pact of the Chain adds a few special forms).
 * - Primal Companion (Beast Master 3): Beast of the Land, Sea or Sky. AC 13 + your WIS modifier;
 *   HP 5 + five times your Ranger level (Sky: 4 + four times); attacks use your spell attack bonus
 *   and add your WIS modifier to damage.
 * - Find Steed: Otherworldly Steed (Celestial, Fey or Fiend). AC 10 + the spell's level; HP 5 + ten
 *   times the spell's level; it flies from a level 4 slot; its Slam deals 1d8 + the spell's level.
 */
import type { BeastDef, StatBlockEntry } from '../content/types';
import { abilityModifier, pbOf, spellAttackBonus, spellSaveDC } from './abilities';
import { summonForSpell, summonStats } from './summons';
import { callingForSpell } from './callings';
import { huntersMarkDie } from './ranger';
import { druidLevel, druidSpirit, druidSpirits, mightySummonerHp } from './druidCircles';
import type { Character, Companion, CompanionKind } from './types';
import { hasVerminCompanions, hasWildCompanion, VERMIN_SWARMS } from './druid';
import { accursedSpecterTempHp, chainFamiliarIds, investedFamiliar, patronCreature, patronCreatures } from './warlock';
import { isLoreholdSpirit, loreholdSpirit, loreholdSpirits } from './strixhaven';

export const COMPANION_KINDS = ['familiar', 'primal', 'steed', 'construct', 'spirit', 'beast', 'summon', 'patron', 'other'] as const satisfies readonly CompanionKind[];

export type PrimalForm = 'land' | 'sea' | 'sky';
export type SteedType = 'celestial' | 'fey' | 'fiend';

/** The character's Ranger level (2024 or 2014 Ranger), or 0. */
export function rangerLevel(c: Character): number {
  return c.classes?.find((x) => x.classId === 'ranger' || x.classId === 'ranger-2014')?.level ?? (/ranger/i.test(c.className) ? c.level : 0);
}

function wisMod(c: Character): number {
  return abilityModifier(c.abilities.wis);
}

/** 2024 Beast Master: the Primal Companion's stat block for this Ranger. */
export function primalCompanion(c: Character, form: PrimalForm): BeastDef {
  const lvl = Math.max(rangerLevel(c), 3);
  const wis = wisMod(c);
  const atk = spellAttackBonus(c) ?? 0;
  const dc = spellSaveDC(c) ?? 10;
  const bond: StatBlockEntry = { name: 'Primal Bond', text: 'Adds your Proficiency Bonus to any ability check or saving throw it makes.' };
  // Exceptional Training (Beast Master 7) and Bestial Fury (11) change how it fights.
  const trained = c.features.some((f) => f.name === 'Exceptional Training' && /\bForce\b/.test(f.description ?? ''));
  const fury = c.features.some((f) => f.name === 'Bestial Fury' && /Hunter's Mark/.test(f.description ?? ''));
  const later: StatBlockEntry[] = [
    ...(trained ? [{ name: 'Exceptional Training', text: 'When you command it, it can also Dash, Disengage, Dodge or Help as a Bonus Action. Its Strike can deal Force damage instead of its usual type.' }] : []),
    ...(fury ? [{ name: 'Bestial Fury', text: `Makes Beast’s Strike twice when commanded. The first hit each turn on the creature marked by your Hunter’s Mark deals an extra ${huntersMarkDie(c)} Force.` }] : []),
  ];
  const base = { source: 'srd' as const, type: 'Beast', cr: 0, ac: 13 + wis, senses: 'Darkvision 60 ft., Passive Perception 12', languages: 'Understands the languages you know' };
  if (form === 'sky') {
    return {
      ...base,
      id: 'primal-sky',
      name: 'Beast of the Sky',
      size: 'small',
      hp: 4 + 4 * lvl,
      hitDice: `${lvl}d6`,
      speed: { walk: 10, fly: 60 },
      abilities: { str: 6, dex: 16, con: 13, int: 8, wis: 14, cha: 11 },
      traits: [{ name: 'Flyby', text: 'Leaving an enemy’s reach does not provoke Opportunity Attacks.' }, bond, ...later],
      actions: [{ name: 'Beast’s Strike', text: 'Melee, reach 5 ft.', toHit: atk, damage: `1d4 + ${3 + wis} Slashing` }],
    };
  }
  if (form === 'sea') {
    return {
      ...base,
      id: 'primal-sea',
      name: 'Beast of the Sea',
      size: 'medium',
      hp: 5 + 5 * lvl,
      hitDice: `${lvl}d8`,
      speed: { walk: 5, swim: 60 },
      abilities: { str: 14, dex: 14, con: 15, int: 8, wis: 14, cha: 11 },
      traits: [{ name: 'Amphibious', text: 'Breathes air and water.' }, bond, ...later],
      actions: [
        {
          name: 'Beast’s Strike',
          text: `Melee, reach 5 ft. On a hit the target is also Grappled (escape DC ${dc}).`,
          toHit: atk,
          damage: `1d6 + ${2 + wis} Bludgeoning or Piercing`,
        },
      ],
    };
  }
  return {
    ...base,
    id: 'primal-land',
    name: 'Beast of the Land',
    size: 'medium',
    hp: 5 + 5 * lvl,
    hitDice: `${lvl}d8`,
    speed: { walk: 40, climb: 40 },
    abilities: { str: 14, dex: 14, con: 15, int: 8, wis: 14, cha: 11 },
    traits: [
      {
        name: 'Charge',
        text: `After moving at least 20 ft. straight toward a target, its Strike deals an extra 1d6, and a Large or smaller target must succeed on a DC ${dc} STR save or fall Prone.`,
      },
      bond,
      ...later,
    ],
    actions: [{ name: 'Beast’s Strike', text: 'Melee, reach 5 ft. Choose the damage type when you summon it.', toHit: atk, damage: `1d8 + ${2 + wis} Bludgeoning, Piercing or Slashing` }],
  };
}

const STEED_DAMAGE: Record<SteedType, string> = { celestial: 'Radiant', fey: 'Psychic', fiend: 'Necrotic' };
const STEED_BONUS: Record<SteedType, StatBlockEntry> = {
  celestial: { name: 'Healing Touch (1/Long Rest)', text: 'Bonus Action: one creature within 5 ft. regains 2d8 + the spell’s level Hit Points.' },
  fey: { name: 'Fey Step (1/Long Rest)', text: 'Bonus Action: teleports, with its rider, up to 60 ft. to a space it can see.' },
  fiend: { name: 'Fell Glare (1/Long Rest)', text: 'Bonus Action: one creature within 60 ft. must succeed on a WIS save against your spell save DC or be Frightened until the end of your next turn.' },
};

/** 2024 Find Steed: the Otherworldly Steed, cast with a slot of `slotLevel` (2 or higher). */
export function otherworldlySteed(c: Character, slotLevel: number, kind: SteedType): BeastDef {
  const lvl = Math.max(2, Math.min(9, slotLevel));
  const atk = spellAttackBonus(c) ?? 0;
  return {
    id: `steed-${kind}`,
    name: `Otherworldly Steed (${kind[0].toUpperCase()}${kind.slice(1)})`,
    source: 'srd',
    size: 'large',
    type: kind[0].toUpperCase() + kind.slice(1),
    cr: 0,
    ac: 10 + lvl,
    hp: 5 + 10 * lvl,
    speed: lvl >= 4 ? { walk: 60, fly: 60 } : { walk: 60 },
    abilities: { str: 18, dex: 12, con: 14, int: 6, wis: 12, cha: 8 },
    senses: 'Passive Perception 11',
    languages: 'Telepathy 1 mile (with you only)',
    traits: [{ name: 'Life Bond', text: 'When you regain Hit Points from a spell of level 1 or higher, the steed regains the same number if it is within 5 ft. of you.' }],
    actions: [{ name: 'Otherworldly Slam', text: 'Melee, reach 5 ft.', toHit: atk, damage: `1d8 + ${lvl} ${STEED_DAMAGE[kind]}` }],
    bonusActions: [STEED_BONUS[kind]],
  };
}

export type ArtificerConstruct = 'defender' | 'cannon' | 'reanimated';
export const ARTIFICER_CONSTRUCTS: ArtificerConstruct[] = ['defender', 'cannon', 'reanimated'];

/** The character's Artificer level (2024 or 2014), or 0. */
export function artificerLevel(c: Character): number {
  return c.classes?.find((x) => /^artificer/.test(x.classId))?.level ?? (/artificer/i.test(c.className) ? c.level : 0);
}

/** Which Artificer constructs this character's subclass makes (Battle Smith, Artillerist, Reanimator). */
export function artificerConstructs(c: Character): ArtificerConstruct[] {
  const subs = (c.build?.classes ?? []).filter((x) => /^artificer/.test(x.classId)).map((x) => x.subclassId ?? '');
  const out: ArtificerConstruct[] = [];
  if (subs.some((s) => /battle-smith/.test(s))) out.push('defender');
  if (subs.some((s) => /artillerist/.test(s))) out.push('cannon');
  if (subs.some((s) => /reanimator/.test(s))) out.push('reanimated');
  return out;
}

/** True when the construct comes from a 2014 subclass (Tasha's Battle Smith or Artillerist, ids ending in -2014). */
export function legacyConstruct(c: Character, kind: ArtificerConstruct): boolean {
  const pattern = kind === 'defender' ? /battle-smith/ : kind === 'cannon' ? /artillerist/ : null;
  if (!pattern) return false;
  return (c.build?.classes ?? []).some((x) => /^artificer/.test(x.classId) && pattern.test(x.subclassId ?? '') && /-(?:ua)?2014$/.test(x.subclassId ?? ''));
}

/**
 * 2014 (Tasha's) Artificer constructs:
 * - Steel Defender: AC 15 (17 from level 15), HP 2 + INT + 5 × level, Rend 1d8 + PB Force, Repair 3/day 2d8 + PB,
 *   Deflect Attack (from 15 the attacker takes 1d4 + INT Force).
 * - Eldritch Cannon: AC 18, HP 5 × level, 2d8 Flamethrower / Force Ballista, 1d8 + INT Protector; +1d8 at 9,
 *   and from 9 you can detonate it as an action (3d8 Force, DEX save, 20 ft).
 */
function legacyArtificerConstruct(c: Character, kind: 'defender' | 'cannon', lvl: number): BeastDef {
  const int = abilityModifier(c.abilities.int);
  const pb = pbOf(c);
  const atk = spellAttackBonus(c) ?? 0;
  const dc = spellSaveDC(c) ?? 10;
  const base = { source: 'srd' as const, cr: 0, tags: ['2014'], languages: 'Understands the languages you know' };
  const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
  if (kind === 'defender') {
    const improved = lvl >= 15;
    return {
      ...base,
      id: 'steel-defender-2014',
      name: 'Steel Defender',
      size: 'medium',
      type: 'Construct',
      ac: 15 + (improved ? 2 : 0),
      hp: 2 + int + 5 * lvl,
      hitDice: `${lvl}d8`,
      speed: { walk: 40 },
      abilities: { str: 14, dex: 12, con: 14, int: 4, wis: 10, cha: 6 },
      saves: `DEX ${fmt(1 + pb)}, CON ${fmt(2 + pb)}`,
      skills: `Athletics ${fmt(2 + pb)}, Perception ${fmt(2 * pb)}`,
      senses: `Darkvision 60 ft., Passive Perception ${10 + 2 * pb}`,
      traits: [
        { name: 'Immunities', text: 'Poison damage; Charmed, Exhaustion, Poisoned.' },
        { name: 'Vigilant', text: 'It can’t be surprised.' },
        { name: 'Obedient', text: 'Acts right after you on your initiative and takes the Dodge action unless you command it with a Bonus Action (or you are Incapacitated).' },
      ],
      actions: [
        { name: 'Force-Empowered Rend', text: 'Melee weapon attack with your spell attack modifier, reach 5 ft.', toHit: atk, damage: `1d8 + ${pb} Force` },
        { name: 'Repair (3/Day)', text: `It, or one Construct or object within 5 ft., regains 2d8 + ${pb} Hit Points.` },
      ],
      reactions: [
        {
          name: 'Deflect Attack',
          text: `A creature within 5 ft. attacks someone other than the defender: the attack has Disadvantage.${improved ? ` The attacker takes 1d4 + ${int} Force damage.` : ''}`,
        },
      ],
    };
  }
  const extra = lvl >= 9 ? 1 : 0;
  return {
    ...base,
    id: 'eldritch-cannon-2014',
    name: 'Eldritch Cannon',
    size: 'small',
    type: 'Object',
    ac: 18,
    hp: 5 * lvl,
    speed: { walk: 15 },
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    senses: '—',
    languages: '—',
    traits: [
      { name: 'Immunities', text: 'Poison and Psychic damage. Mending restores 2d6 Hit Points. It lasts 1 hour; you can dismiss it as an action.' },
      ...(lvl >= 15 ? [{ name: 'Fortified Position', text: 'You can have two cannons and activate both with one Bonus Action. You and your allies have Half Cover within 10 ft. of a cannon.' }] : []),
    ],
    actions:
      lvl >= 9
        ? [{ name: 'Detonate (your action)', text: `You within 60 ft.: it is destroyed and each creature within 20 ft. makes a DC ${dc} DEX save, half on a success.`, damage: '3d8 Force' }]
        : [],
    bonusActions: [
      { name: 'Flamethrower', text: `Activate (you within 60 ft.; with legs it can move 15 ft.): 15-ft. Cone, DC ${dc} DEX save, half on a success.`, damage: `${2 + extra}d8 Fire` },
      { name: 'Force Ballista', text: 'Activate: ranged spell attack, 120 ft.; a creature hit is pushed up to 5 ft. away.', toHit: atk, damage: `${2 + extra}d8 Force` },
      { name: 'Protector', text: `Activate: the cannon and chosen creatures within 10 ft. gain ${1 + extra}d8 + ${Math.max(1, int)} Temporary Hit Points.` },
    ],
  };
}

/**
 * 2024 Artificer companions, worked out from the Artificer level and INT:
 * - Steel Defender (Battle Smith 3): AC 12 + INT, HP 5 + 5 × level, Rend 1d8 + 2 + INT Force, Repair 3/day.
 * - Eldritch Cannon (Artillerist 3): AC 18, HP 5 × level; Flamethrower, Force Ballista, Protector; +1d8 at 9.
 * - Reanimated Companion (Reanimator 3): AC 10 + INT, HP 5 + 5 × level, Dreadful Swipe 1d4 + INT Necrotic.
 */
export function artificerConstruct(c: Character, kind: ArtificerConstruct): BeastDef {
  const lvl = Math.max(artificerLevel(c), 3);
  if ((kind === 'defender' || kind === 'cannon') && legacyConstruct(c, kind)) return legacyArtificerConstruct(c, kind, lvl);
  const int = abilityModifier(c.abilities.int);
  const atk = spellAttackBonus(c) ?? 0;
  const dc = spellSaveDC(c) ?? 10;
  const has = (name: string) => c.features.some((f) => f.name === name || f.name.endsWith(`: ${name}`));
  const base = { source: 'srd' as const, cr: 0, languages: 'Understands the languages you know' };
  if (kind === 'defender') {
    const improved = lvl >= 15;
    return {
      ...base,
      id: 'steel-defender',
      name: 'Steel Defender',
      size: 'medium',
      type: 'Construct',
      ac: 12 + int,
      hp: 5 + 5 * lvl,
      hitDice: `${lvl}d8`,
      speed: { walk: 40 },
      abilities: { str: 14, dex: 12, con: 14, int: 4, wis: 10, cha: 6 },
      senses: 'Darkvision 60 ft., Passive Perception 10',
      traits: [
        { name: 'Immunities', text: 'Poison damage; Charmed, Exhaustion, Poisoned.' },
        { name: 'Steel Bond', text: 'Adds your Proficiency Bonus to its ability checks and saving throws.' },
        { name: 'Obedient', text: 'Acts on your turn and takes the Dodge action unless you command it with a Bonus Action (or you are Incapacitated).' },
      ],
      actions: [
        { name: 'Force-Empowered Rend', text: 'Melee spell attack, reach 5 ft.', toHit: atk, damage: `1d8 + ${2 + int} Force` },
        { name: 'Repair (3/Day)', text: `It, or one Construct or object within 5 ft., regains 2d8 + ${int} Hit Points.` },
      ],
      reactions: [
        {
          name: 'Deflect Attack',
          text: `A creature within 5 ft. attacks someone other than the defender: the attack has Disadvantage.${improved ? ` The attacker takes 1d4 + ${int} Force damage.` : ''}`,
        },
      ],
    };
  }
  if (kind === 'cannon') {
    const extra = lvl >= 9 ? 1 : 0;
    return {
      ...base,
      id: 'eldritch-cannon',
      name: 'Eldritch Cannon',
      size: 'small',
      type: 'Object',
      ac: 18,
      hp: 5 * lvl,
      speed: { walk: 15 },
      abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      senses: '—',
      languages: '—',
      traits: [
        { name: 'Immunities', text: 'Poison and Psychic damage. Mending restores 2d6 Hit Points. It lasts 1 hour.' },
        ...(lvl >= 15 ? [{ name: 'Fortified Position', text: 'You can have two cannons. You and your allies have Half Cover within 10 ft. of a cannon.' }] : []),
      ],
      actions: [],
      bonusActions: [
        { name: 'Flamethrower', text: `Activate (you within 60 ft.; it can move 15 ft.): 15-ft. Cone, DC ${dc} DEX save, half on a success.`, damage: `${2 + extra}d8 Fire` },
        { name: 'Force Ballista', text: 'Activate: ranged spell attack, 120 ft.; the target is pushed 5 ft. away.', toHit: atk, damage: `${2 + extra}d8 Force` },
        { name: 'Protector', text: `Activate: the cannon and chosen creatures within 10 ft. gain ${1 + extra}d8 + ${Math.max(1, int)} Temporary Hit Points.` },
      ],
      reactions:
        lvl >= 9
          ? [{ name: 'Detonate', text: `When it takes damage (you within 60 ft.): it is destroyed and each creature within 20 ft. makes a DC ${dc} DEX save, taking 3d10 Force damage, half on a success.` }]
          : [],
    };
  }
  const bloated = lvl >= 9 && has('Bloated');
  const gaunt = lvl >= 9 && has('Gaunt');
  const moist = lvl >= 9 && has('Moist');
  const burst = `${lvl >= 9 ? 4 : 2}d4${bloated ? ` + ${int}` : ''}`;
  return {
    ...base,
    id: 'reanimated-companion',
    name: 'Reanimated Companion',
    size: bloated ? 'large' : 'medium',
    type: 'Undead',
    ac: 10 + int,
    hp: 5 + 5 * lvl,
    hitDice: `${lvl}d8`,
    speed: { walk: gaunt ? 45 : 30, ...(gaunt ? { climb: 45 } : {}), ...(moist ? { swim: 30 } : {}) },
    abilities: { str: 11, dex: 10, con: 16, int: 4, wis: 10, cha: 6 },
    senses: 'Blindsight 60 ft., Passive Perception 10',
    traits: [
      { name: 'Defenses', text: 'Resistance to Necrotic and Poison; immune to Lightning, Charmed, Exhaustion, Poisoned.' },
      { name: 'Lightning Absorption', text: 'Lightning damage heals it instead.' },
      { name: 'Death Burst', text: `When it dies, each creature in a 10-ft. Emanation makes a DC ${dc} DEX save: ${burst} Necrotic, half on a success.` },
      ...(gaunt ? [{ name: 'Gaunt', text: `Creatures that start their turn within 10 ft. make a DC ${dc} WIS save or are Frightened.` }] : []),
      ...(moist ? [{ name: 'Moist', text: `A creature within 10 ft. that hits it takes ${int} Acid damage.` }] : []),
    ],
    actions: [
      {
        name: 'Dreadful Swipe',
        text: `Melee spell attack, reach 5 ft. The target can't make Opportunity Attacks until the start of its next turn.${bloated ? ' It pushes a Large or smaller target up to 10 ft.' : ''}${lvl >= 9 ? ' Its Necrotic damage ignores Resistance.' : ''}`,
        toHit: atk,
        damage: `1d${has('Ferocity') ? 6 : 4} + ${int} Necrotic`,
      },
    ],
  };
}

/** Beasts that can be a familiar's form: CR 0 Beasts (Circle of Vermin adds three swarms). */
export function familiarForms(beasts: BeastDef[], c?: Pick<Character, 'features'>): BeastDef[] {
  const swarms: readonly string[] = c && hasVerminCompanions(c) ? VERMIN_SWARMS : [];
  // Pact of the Chain: the special forms (Imp, Pseudodragon, Quasit, Sprite…).
  const chain = c ? chainFamiliarIds(c) : [];
  return beasts.filter((b) => (b.cr === 0 && /beast/i.test(b.type)) || swarms.includes(b.id) || chain.includes(b.id));
}

/** Strengthened Swarm (Vermin 6): a swarm familiar gains 3 × Druid level Hit Points and the WIS modifier to AC. */
function strengthenedSwarm(c: Character, b: BeastDef): BeastDef {
  if (!(VERMIN_SWARMS as readonly string[]).includes(b.id) || !c.features.some((f) => /^strengthened swarm$/i.test(f.name))) return b;
  const druid = c.classes?.find((x) => x.classId === 'druid')?.level ?? c.level;
  return { ...b, hp: b.hp + 3 * druid, ac: b.ac + abilityModifier(c.abilities.wis) };
}

/** What a companion's stat block is, given the library's beasts. */
export function companionStats(c: Character, comp: Companion, beasts: Record<string, BeastDef>): BeastDef | undefined {
  if (comp.kind === 'primal') return primalCompanion(c, comp.primalForm ?? 'land');
  if (comp.kind === 'construct') return artificerConstruct(c, comp.construct ?? 'defender');
  if (comp.kind === 'steed') return otherworldlySteed(c, comp.slotLevel ?? 2, comp.steedType ?? 'celestial');
  if (comp.kind === 'spirit') return isLoreholdSpirit(comp.spirit) ? loreholdSpirit(c, comp.spirit) : druidSpirit(c, comp.spirit ?? 'wildfire');
  if (comp.kind === 'patron') return patronCreature(c, comp.patronCreature ?? 'vestige');
  if (comp.kind === 'summon') {
    const block = comp.summonId ? summonStats(c, comp.summonId, comp.summonForm, comp.slotLevel ?? 1) : comp.beastId ? beasts[comp.beastId] : undefined;
    // Mighty Summoner (Shepherd): Beasts and Fey from a spell have 2 more Hit Points per Hit Die.
    const extra = block ? mightySummonerHp(c, block) : 0;
    if (block) return extra ? { ...block, hp: block.hp + extra } : block;
  }
  const base = comp.beastId ? beasts[comp.beastId] : undefined;
  // Investment of the Chain Master: a 40-foot Fly or Swim Speed and the invocation's other benefits.
  const own = base && comp.kind === 'familiar' ? investedFamiliar(c, strengthenedSwarm(c, base), spellSaveDC(c)) : base;
  if (comp.empowered) {
    const battle = summonStats(c, comp.empowered.summonId, comp.empowered.summonForm, comp.empowered.slotLevel);
    // Fights with the battle numbers but keeps its own Hit Points and creature type.
    if (battle) return { ...battle, name: comp.name, type: own?.type ?? battle.type, hp: own?.hp ?? comp.hp.max };
  }
  return own;
}

/**
 * Battle Familiar cast on your Find Familiar familiar: it takes the battle stat block and gains its
 * Hit Points as Temporary Hit Points. The spell ends when those are gone (see damageCompanion).
 */
export function empowerFamiliar(c: Character, familiarId: string, summonId: string, summonForm: string | undefined, slotLevel: number): Character {
  const battle = summonStats(c, summonId, summonForm, slotLevel);
  if (!battle) return c;
  return update(c, familiarId, (x) => ({ ...x, empowered: { summonId, summonForm, slotLevel }, hp: { ...x.hp, temp: battle.hp } }));
}

/** Maximum Hit Points: from the stat block, unless set by hand. */
export function companionMaxHp(c: Character, comp: Companion, beasts: Record<string, BeastDef>): number {
  return comp.maxHpOverride ?? companionStats(c, comp, beasts)?.hp ?? comp.hp.max;
}

function update(c: Character, id: string, fn: (x: Companion) => Companion): Character {
  return { ...c, companions: (c.companions ?? []).map((x) => (x.id === id ? fn(x) : x)) };
}

export function addCompanion(c: Character, comp: Omit<Companion, 'hp'>, beasts: Record<string, BeastDef>): Character {
  const draft: Companion = { ...comp, hp: { current: 0, max: 0, temp: 0 } };
  const max = companionMaxHp(c, draft, beasts);
  // Accursed Specter: it rises with Temporary HP (half the Warlock level) and leaves after the next Long Rest.
  const specter = comp.kind === 'patron' && comp.patronCreature === 'specter';
  const extra = specter ? { untilLongRest: true } : {};
  return { ...c, companions: [...(c.companions ?? []), { ...draft, ...extra, hp: { current: max, max, temp: specter ? accursedSpecterTempHp(c) : 0 } }] };
}

export function removeCompanion(c: Character, id: string): Character {
  return { ...c, companions: (c.companions ?? []).filter((x) => x.id !== id) };
}

export function renameCompanion(c: Character, id: string, name: string): Character {
  return update(c, id, (x) => ({ ...x, name }));
}

/** Damage spends Temporary Hit Points first. Returns true in `down` when it drops to 0. */
export function damageCompanion(c: Character, id: string, amount: number): Character {
  const n = Math.max(0, Math.floor(amount));
  return update(c, id, (x) => {
    const fromTemp = Math.min(x.hp.temp, n);
    const temp = x.hp.temp - fromTemp;
    // An empowered familiar goes back to normal when its Temporary Hit Points are gone.
    const empowered = x.empowered && temp > 0 ? x.empowered : undefined;
    return { ...x, empowered, hp: { ...x.hp, temp, current: Math.max(0, x.hp.current - (n - fromTemp)) } };
  });
}

export function healCompanion(c: Character, id: string, amount: number): Character {
  const n = Math.max(0, Math.floor(amount));
  return update(c, id, (x) => ({ ...x, hp: { ...x.hp, current: Math.min(x.hp.max, x.hp.current + n) } }));
}

export function setCompanionTempHp(c: Character, id: string, amount: number): Character {
  const n = Math.max(0, Math.floor(amount));
  return update(c, id, (x) => ({ ...x, hp: { ...x.hp, temp: Math.max(x.hp.temp, n) } }));
}

/**
 * Bring stored maximums in line with the character (a Ranger levels up, the steed is recast at a
 * higher level). Current HP keeps its distance from the maximum, never above it.
 */
export function refreshCompanions(c: Character, beasts: Record<string, BeastDef>): Character {
  if (!c.companions?.length) return c;
  let changed = false;
  const companions = c.companions.map((x) => {
    const max = companionMaxHp(c, x, beasts);
    if (max === x.hp.max) return x;
    changed = true;
    const current = Math.max(0, Math.min(max, x.hp.current + (max - x.hp.max)));
    return { ...x, hp: { ...x.hp, max, current } };
  });
  return changed ? { ...c, companions } : c;
}

/** Creatures summoned with Concentration leave when that Concentration ends. */
export function pruneSummons(c: Character): Character {
  if (!c.companions?.some((x) => x.concentrationSpellId)) return c;
  const keep = c.companions.filter((x) => !x.concentrationSpellId || x.concentrationSpellId === c.concentration?.spellId);
  return keep.length === c.companions.length ? c : { ...c, companions: keep };
}

/** A Long Rest restores every companion to full; a Wild Companion familiar disappears. */
export function restCompanions(c: Character): Character {
  if (!c.companions?.length) return c;
  const companions = c.companions.filter((x) => !x.untilLongRest).map((x) => ({ ...x, empowered: undefined, hp: { ...x.hp, current: x.hp.max, temp: 0 } }));
  return { ...c, companions };
}

/**
 * A new familiar comes from Wild Companion (it vanishes after a Long Rest) when the Druid has that
 * feature but not the Find Familiar spell.
 */
export function familiarFromWildCompanion(c: Pick<Character, 'features' | 'spells'>): boolean {
  return hasWildCompanion(c) && !c.spells.some((s) => /^find-familiar/.test(s.spellId ?? '') || /^find familiar$/i.test(s.name));
}

/**
 * The 2014 Wild Companion familiar lasts hours equal to half your Druid level (not until a Long Rest,
 * as in 2024). Undefined for the 2024 feature or without one.
 */
export function wildCompanionHours(c: Pick<Character, 'features' | 'classes' | 'className' | 'level'>): number | undefined {
  const f = c.features.find((x) => /^wild companion$/i.test(x.name));
  if (!f || !/2014/.test(`${f.id} ${f.name} ${f.source ?? ''}`)) return undefined;
  return Math.max(1, Math.floor(druidLevel(c) / 2));
}

/** Which kinds of companion this character's features or spells suggest (for the "add" menu). */
export function suggestedCompanions(c: Character): CompanionKind[] {
  const out = new Set<CompanionKind>();
  const spells = new Set((c.spells ?? []).map((s) => s.spellId ?? s.name.toLowerCase()));
  const sub = (c.build?.classes ?? []).map((x) => x.subclassId ?? '');
  if (spells.has('find-familiar') || spells.has('find familiar') || hasWildCompanion(c)) out.add('familiar');
  if (spells.has('find-steed') || spells.has('find steed')) out.add('steed');
  if ((c.spells ?? []).some((s) => summonForSpell(s.spellId) || callingForSpell(s.spellId))) out.add('summon');
  if (artificerConstructs(c).length) out.add('construct');
  if (druidSpirits(c).length || loreholdSpirits(c).length) out.add('spirit');
  if (patronCreatures(c).length) out.add('patron');
  if (sub.some((s) => /beast-?master|^beast$/.test(s)) || (c.classes ?? []).some((x) => /beast master/i.test(x.subclass ?? ''))) out.add('primal');
  return [...out];
}
