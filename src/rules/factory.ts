import { abilityModifier } from './abilities';
import { conditionEndsRage, endRage } from './barbarian';
import { concentrationLost } from './casting';
import { ammoFromCounters } from './customItemDefs';
import { isPortrait } from './portrait';
import { classSaves } from './proficiency';
import type { Attack, Campaign, Character, Condition, Defenses, Feature, HitDie, Item, Profile, Spell, Training, TurnNotes } from './types';

/** Hit Die per SRD class. Unknown or homebrew classes default to d8. */
export const CLASS_HIT_DIE: Record<string, HitDie> = {
  barbarian: 12,
  fighter: 10,
  paladin: 10,
  ranger: 10,
  bard: 8,
  cleric: 8,
  druid: 8,
  monk: 8,
  rogue: 8,
  warlock: 8,
  sorcerer: 6,
  wizard: 6,
};

export function hitDieFor(className: string): HitDie {
  return CLASS_HIT_DIE[className.trim().toLowerCase()] ?? 8;
}

/** Fixed-value HP (2024): max die at level 1, then the die's average rounded up, + CON each level. */
export function fixedMaxHp(die: HitDie, level: number, con: number): number {
  const mod = abilityModifier(con);
  const perLevel = die / 2 + 1;
  return Math.max(1, die + mod + (level - 1) * (perLevel + mod));
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const DEFAULTS = {
  species: 'human',
  className: 'fighter',
  level: 1,
  abilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
  skills: {},
  armorClass: 10,
  speed: 30,
  deathSaves: { successes: 0, failures: 0 },
  exhaustion: 0,
  conditions: [] as Condition[],
  heroicInspiration: false,
  slotsUsed: [] as number[],
  pactSlotsUsed: 0,
  spells: [] as Spell[],
  attacks: [] as Attack[],
  features: [] as Feature[],
  training: { armor: [], weapons: [], otherWeapons: '', tools: '', languages: '' } as Training,
  senses: '',
  defenses: { resistances: [], immunities: [], vulnerabilities: [], conditionImmunities: [] } as Defenses,
  turnNotes: { action: '', bonus: '', reaction: '', move: '' } as TurnNotes,
  profile: {} as Profile,
  inventory: [] as Item[],
  currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
  supplies: 0,
  notes: '',
};

export function newCharacter(init: Partial<Character> & { name: string }): Character {
  const now = Date.now();
  const className = init.className ?? DEFAULTS.className;
  const level = init.level ?? DEFAULTS.level;
  const abilities = init.abilities ?? DEFAULTS.abilities;
  const die = init.hitDice?.die ?? hitDieFor(className);
  const max = init.hp?.max ?? fixedMaxHp(die, level, abilities.con);
  return {
    ...DEFAULTS,
    id: newId(),
    level,
    abilities,
    savingThrows: classSaves(className),
    armorClass: 10 + abilityModifier(abilities.dex),
    hp: { max, current: max, temp: 0 },
    hitDice: { die, spent: 0 },
    createdAt: now,
    updatedAt: now,
    ...init,
    className,
  };
}

/**
 * The version of the saved character format. Raise it when a change needs more than new optional
 * fields, and teach normalizeCharacter to convert older saves. Unknown fields (from a newer app) are kept.
 */
export const CHARACTER_FORMAT = 1;

const LIST_FIELDS = new Set(['conditions', 'slotsUsed', 'spells', 'attacks', 'features', 'inventory', 'classes', 'savingThrows', 'companions']);
const BUILD_DEFAULTS = { version: 1, bgBonus: {}, method: 'standard', base: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 }, classes: [], hpMode: 'fixed', choices: {}, equipment: {} };

/**
 * Picks saved under features that later moved: Fighters and Barbarians had extra "Weapon Mastery"
 * features at levels 4, 10 and 16; their picks now belong to the level 1 choice (which grows).
 */
export function migrateChoices(choices: Record<string, string[]>): Record<string, string[]> {
  const out = { ...choices };
  for (const [key, picks] of Object.entries(choices)) {
    const m = /^c:([\w-]+)\/weapon-mastery-\d+\/mastery$/.exec(key);
    if (!m || !Array.isArray(picks)) continue;
    const main = `c:${m[1]}/weapon-mastery/mastery`;
    out[main] = [...new Set([...(out[main] ?? []), ...picks])];
    delete out[key];
  }
  return out;
}

/**
 * Fill in fields added after a character was saved, so old saves keep working.
 * Call on everything read from storage.
 */
export function normalizeCharacter(stored: Partial<Character> & Pick<Character, 'id' | 'name'>): Character {
  // A field saved as null (or a list saved as something else) gets its default instead of breaking a screen.
  const raw = Object.fromEntries(Object.entries(stored).filter(([k, v]) => v !== null && (!LIST_FIELDS.has(k) || Array.isArray(v)))) as typeof stored;
  const className = raw.className ?? DEFAULTS.className;
  const abilities = { ...DEFAULTS.abilities, ...raw.abilities };
  const build = raw.build && typeof raw.build === 'object' ? { ...BUILD_DEFAULTS, ...raw.build, choices: migrateChoices({ ...raw.build.choices }), bgBonus: { ...raw.build.bgBonus }, equipment: { ...raw.build.equipment } } : undefined;
  return {
    ...DEFAULTS,
    savingThrows: classSaves(className),
    armorClass: 10 + abilityModifier(abilities.dex),
    hp: { max: 1, current: 1, temp: 0 },
    hitDice: { die: hitDieFor(className), spent: 0 },
    createdAt: 0,
    updatedAt: 0,
    ...raw,
    className,
    abilities,
    currency: { ...DEFAULTS.currency, ...raw.currency },
    deathSaves: { ...DEFAULTS.deathSaves, ...raw.deathSaves },
    training: { ...DEFAULTS.training, ...raw.training },
    turnNotes: { ...DEFAULTS.turnNotes, ...raw.turnNotes },
    defenses: { ...DEFAULTS.defenses, ...raw.defenses },
    // A portrait from a shared file must be a real picture: it is put into the printed page.
    profile: { ...raw.profile, portrait: isPortrait(raw.profile?.portrait) ? raw.profile.portrait : undefined },
    build,
    // Elemental arrows saved as a number on the Quiver of Elements become arrows inside it.
    inventory: ammoFromCounters(raw.inventory ?? DEFAULTS.inventory, newId),
    format: Math.max(CHARACTER_FORMAT, raw.format ?? 0),
  } as Character;
}

export function newCampaign(name: string, modules: string[] = []): Campaign {
  const now = Date.now();
  return {
    id: newId(),
    name,
    modules,
    doomClocks: [],
    createdAt: now,
    updatedAt: now,
  };
}

/** Adding an Incapacitating condition (Paralyzed, Stunned, Unconscious…) also ends Concentration, and a Rage. */
export function toggleCondition(c: Character, condition: Condition): Character {
  const has = c.conditions.includes(condition);
  let next: Character = { ...c, conditions: has ? c.conditions.filter((x) => x !== condition) : [...c.conditions, condition], updatedAt: Date.now() };
  // Incapacitated ends a Rage (2024; only Unconscious with Persistent Rage, and in 2014).
  if (!has && conditionEndsRage(c, condition)) next = endRage(next);
  return next.concentration && concentrationLost(next) ? { ...next, concentration: undefined } : next;
}
