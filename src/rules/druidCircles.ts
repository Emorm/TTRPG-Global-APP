/**
 * Druid circles beyond the 2024 Player's Handbook ones: 2014 circles (Dreams, Shepherd, Spores, Stars,
 * Wildfire, Land, Moon), playtest circles (Titan, Preservation, Spores, Primeval, Stars, Twilight,
 * Wildfire, Prismari, Witherbloom). What their features switch on, the bonded spirits they summon,
 * and the dice pools they spend a few dice at a time.
 *
 * In brief:
 * - Symbiotic Entity (Spores): a Wild Shape use gives 4 Temporary Hit Points per Druid level; while it
 *   lasts melee hits deal 1d6 Necrotic more (2014: every hit, playtest: once per turn) and the 2014
 *   Halo of Spores rolls its die twice.
 * - Starry Form (Stars): Full of Stars gives Resistance to Bludgeoning, Piercing and Slashing; the
 *   Dragon treats d20 rolls of 9 or lower as 10 on INT and WIS checks and Concentration saves.
 * - Spirit Totem (Shepherd): Bear (Advantage on STR checks and saves, 5 + Druid level Temporary HP),
 *   Hawk (Advantage on Perception), Unicorn (slot healing also heals creatures in the aura by the
 *   Druid level).
 * - Wildfire Spirit: AC 13, HP 5 + 5 × Druid level, Flame Seed with your spell attack bonus for
 *   1d6 + PB Fire. Enhanced Bond adds 1d8 to one Fire damage or healing roll of a spell while it is out.
 * - Balm of the Summer Court and Harvest's Scythe: at most half the Druid level of dice per use.
 */
import type { BeastDef } from '../content/types';
import { abilityModifier, pbOf, spellAttackBonus, spellSaveDC } from './abilities';
import type { EffectBody } from './effects';
import type { Ability, Character, Companion, Feature } from './types';

export type DruidSpirit = NonNullable<Companion['spirit']>;
export const DRUID_SPIRITS: DruidSpirit[] = ['wildfire', 'wildfire-ua', 'primeval'];

/** The character's Druid level (2024 or 2014 Druid), or 0. */
export function druidLevel(c: Pick<Character, 'classes' | 'className' | 'level'>): number {
  const own = (c.classes ?? []).filter((x) => x.classId === 'druid' || x.classId === 'druid-2014').reduce((n, x) => n + x.level, 0);
  return own || (/druid/i.test(c.className ?? '') ? c.level : 0);
}

const has = (c: Pick<Character, 'features'>, name: string) => c.features.some((f) => f.name === name);

/** Enhanced Bond: while the Wildfire Spirit is out, 1d8 more on one Fire damage or healing roll of a spell. */
const enhancedBond = (c: Character): EffectBody => (has(c, 'Enhanced Bond') ? { spellDamage: { dice: '1d8', types: ['fire'] }, spellHeal: { dice: '1d8' } } : {});

/** Effects of the circles' features, by effect key (the feature's name made into a key). */
export const DRUID_CIRCLE_EFFECTS: Record<string, (x: { legacy: boolean; c: Character }) => EffectBody | undefined> = {
  // Spores (2014 and playtest): the Temporary Hit Points; the Necrotic hits and the doubled halo die follow the effect.
  'symbiotic-entity': ({ c }) => ({ tempHp: 4 * druidLevel(c) }),
  // Titan (playtest): AC 13 + WIS, STR and DEX become your WIS, Large, 4 Temporary HP per Druid level.
  'titan-form': ({ c }) => ({ acMin: 13 + abilityModifier(c.abilities.wis), setScores: { str: c.abilities.wis, dex: c.abilities.wis }, size: 'Large', tempHp: 4 * druidLevel(c) }),
  // Stars (2014, playtest and 2024 share the names): Full of Stars.
  'starry-form': ({ c }) => (has(c, 'Full of Stars') ? { resistances: ['bludgeoning', 'piercing', 'slashing'] } : {}),
  'starry-form-dragon': ({ c }) => ({
    mods: [
      { target: 'check', value: 0, ability: ['int', 'wis'], minD20: 10 },
      { target: 'concentration', value: 0, minD20: 10 },
    ],
    ...(has(c, 'Twinkling Constellations') ? { notes: ['hoverFly20'] } : {}),
  }),
  // Vermin (D&D Beyond Drops): Vermin Protectors; Swarm Defense (Vermin Dominion, 14) adds three Resistances while it lasts.
  'vermin-protectors': ({ c }) => (has(c, 'Vermin Dominion') ? { resistances: ['bludgeoning', 'piercing', 'slashing'] } : {}),
  // Shepherd (2014): the three totem spirits.
  'spirit-totem-bear': () => ({
    mods: [
      { target: 'check', value: 0, ability: 'str', advantage: true },
      { target: 'save', value: 0, ability: 'str', advantage: true },
    ],
  }),
  'spirit-totem-hawk': () => ({ mods: [{ target: 'check', value: 0, skill: 'perception', advantage: true }] }),
  'spirit-totem-unicorn': ({ c }) => ({ healAllies: druidLevel(c) }),
  // Dreams (2014): +5 to Stealth and Perception while resting inside.
  'hearth-of-moonlight-and-shadow': () => ({
    mods: [
      { target: 'check', value: 5, skill: 'stealth' },
      { target: 'check', value: 5, skill: 'perception' },
    ],
  }),
  // Wildfire (2014 and playtest): the spirit is out.
  'summon-wildfire-spirit': ({ c }) => enhancedBond(c),
  'summon-wildfire': ({ c }) => enhancedBond(c),
  // Preservation (playtest): from level 6 you add WIS (min +1) to CON saves inside the land.
  'preserved-land': ({ c }) => (has(c, 'Improved Preservation') ? { mods: [{ target: 'save', value: 'mod:wis', min: 1, ability: 'con' }] } : {}),
};

/**
 * The most dice of a pool one use may spend ("spend up to half your Druid level of those dice":
 * Balm of the Summer Court, Harvest's Scythe). Undefined when the text sets no limit.
 */
export function poolPerUse(c: Character, f: Pick<Feature, 'description'>): number | undefined {
  // Healing Light (Celestial Warlock): up to the CHA modifier (min 1) of the dice; the playtest Undying Light: 1–5.
  const ability = /\b(?:spend|rolling) up to your (STR|DEX|CON|INT|WIS|CHA) modifier \(min(?:imum of)? 1\)/i.exec(f.description ?? '');
  if (ability) return Math.max(1, abilityModifier(c.abilities[ability[1].toLowerCase() as Ability]));
  if (/\bspend 1[–-]5 dice\b/i.test(f.description ?? '')) return 5;
  const m = /\bspend up to half your (\w+) level\b/i.exec(f.description ?? '');
  if (!m) return undefined;
  const name = m[1].toLowerCase();
  const lvl = (c.classes ?? []).filter((x) => x.classId.startsWith(name) || x.name.toLowerCase().startsWith(name)).reduce((n, x) => n + x.level, 0) || c.level;
  return Math.max(1, Math.floor(lvl / 2));
}

/** Balm of the Summer Court: each die spent also gives 1 Temporary Hit Point. */
export const poolTempPerDie = (f: Pick<Feature, 'description'>): boolean => /\bplus 1 Temporary Hit Point per die\b/i.test(f.description ?? '');

/** Which bonded spirits this character's circle summons (for the companions' "add" menu). */
export function druidSpirits(c: Character): DruidSpirit[] {
  const subs = (c.build?.classes ?? []).filter((x) => /^druid/.test(x.classId)).map((x) => x.subclassId ?? '');
  const out: DruidSpirit[] = [];
  if (subs.includes('wildfire')) out.push('wildfire');
  if (subs.includes('circle-of-wildfire-ua2014')) out.push('wildfire-ua');
  if (subs.includes('circle-of-the-primeval-ua2014')) out.push('primeval');
  return out;
}

/**
 * A bonded spirit's stat block, worked out from the Druid level, PB, WIS and your spell numbers.
 * - Wildfire Spirit (2014): Small Elemental, AC 13, HP 5 + 5 × Druid level, 30 ft and fly 30 ft (hover).
 * - Wildfire Spirit (playtest): HP its CON modifier + your WIS modifier + 5 × Druid level, 20 ft, fly 30 ft.
 * - Primeval Companion (playtest): Medium Beast (Large from Druid 10), AC 13 + PB, HP 5 + 5 × Druid level.
 */
export function druidSpirit(c: Character, kind: DruidSpirit): BeastDef {
  const lvl = Math.max(druidLevel(c), 2);
  const pb = pbOf(c);
  const wis = abilityModifier(c.abilities.wis);
  const atk = spellAttackBonus(c) ?? pb + wis;
  const dc = spellSaveDC(c) ?? 8 + pb + wis;
  if (kind === 'primeval') {
    return {
      id: 'primeval-companion',
      name: 'Primeval Companion',
      source: 'ua2014',
      size: lvl >= 10 ? 'large' : 'medium',
      type: 'Beast',
      cr: 0,
      ac: 13 + pb,
      hp: 5 + 5 * lvl,
      hitDice: `${lvl}d8`,
      speed: { walk: 30 },
      abilities: { str: 14, dex: 12, con: 14, int: 4, wis: 12, cha: 6 },
      senses: 'Darkvision 60 ft.',
      languages: 'Understands the languages you speak',
      traits: [{ name: 'Bonded', text: 'It acts right after you and only takes the Dodge action unless you use a Bonus Action to command it.' }],
      actions: [{ name: 'Strike', text: 'Melee, reach 5 ft. Bludgeoning, Piercing or Slashing (chosen when summoned).', toHit: 2 + pb, damage: `1d8 + ${pb} Bludgeoning` }],
      reactions: [{ name: 'Intercept Attack', text: 'When a creature within 5 ft. of it is hit by an attack, it takes half of that damage in the creature’s place.' }],
    };
  }
  const ua = kind === 'wildfire-ua';
  const stats = { str: 10, dex: 14, con: 14, int: 13, wis: 15, cha: 11 };
  return {
    id: ua ? 'wildfire-spirit-ua' : 'wildfire-spirit',
    name: ua ? 'Wildfire Spirit (UA)' : 'Wildfire Spirit',
    source: ua ? 'ua2014' : 'tce2014',
    size: 'small',
    type: 'Elemental',
    cr: 0,
    ac: 13,
    hp: ua ? abilityModifier(stats.con) + wis + 5 * lvl : 5 + 5 * lvl,
    speed: { walk: ua ? 20 : 30, fly: 30, hover: true },
    abilities: stats,
    senses: 'Darkvision 60 ft., Passive Perception 12',
    languages: 'Understands the languages you speak',
    traits: [
      { name: 'Immunities', text: ua ? 'Fire damage.' : 'Fire damage; Charmed, Frightened, Grappled, Prone and Restrained.' },
      { name: 'Bonded', text: 'It acts right after you and only takes the Dodge action unless you use a Bonus Action to command it. It leaves after 1 hour, at 0 HP, when summoned again, or when you die.' },
    ],
    actions: [
      { name: 'Flame Seed', text: `Ranged, ${ua ? 30 : 60} ft.`, toHit: ua ? pb + 2 : atk, damage: `1d6 + ${pb} Fire` },
      {
        name: 'Fiery Teleportation',
        text: ua
          ? `It and willing creatures of your choice within 5 ft. teleport up to 30 ft. Each creature within 10 ft. of the space it left makes a DC ${dc} DEX save or takes 1d6 + ${pb} Fire. Once per Short or Long Rest.`
          : `It and willing creatures of your choice within 5 ft. teleport up to 15 ft. to spaces it can see. Each creature within 5 ft. of the space it left makes a DC ${dc} DEX save or takes 1d6 + ${pb} Fire.`,
      },
    ],
  };
}

/** Mighty Summoner (Shepherd 6): Beasts and Fey from your spells have 2 more Hit Points per Hit Die. */
export function mightySummonerHp(c: Pick<Character, 'features'>, stats: Pick<BeastDef, 'type' | 'hitDice'>): number {
  if (!has(c, 'Mighty Summoner') || !/\b(?:beast|fey)\b/i.test(stats.type)) return 0;
  const dice = /^(\d+)d\d+/.exec(stats.hitDice ?? '');
  return dice ? 2 * Number(dice[1]) : 0;
}
