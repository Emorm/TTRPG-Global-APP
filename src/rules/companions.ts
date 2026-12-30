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
import { abilityModifier, spellAttackBonus, spellSaveDC } from './abilities';
import { summonForSpell, summonStats } from './summons';
import { callingForSpell } from './callings';
import type { Character, Companion, CompanionKind } from './types';

export const COMPANION_KINDS = ['familiar', 'primal', 'steed', 'beast', 'summon', 'other'] as const satisfies readonly CompanionKind[];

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
      traits: [{ name: 'Flyby', text: 'Leaving an enemy’s reach does not provoke Opportunity Attacks.' }, bond],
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
      traits: [{ name: 'Amphibious', text: 'Breathes air and water.' }, bond],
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

/** Beasts that can be a familiar's form: CR 0 Beasts. */
export function familiarForms(beasts: BeastDef[]): BeastDef[] {
  return beasts.filter((b) => b.cr === 0 && /beast/i.test(b.type));
}

/** What a companion's stat block is, given the library's beasts. */
export function companionStats(c: Character, comp: Companion, beasts: Record<string, BeastDef>): BeastDef | undefined {
  if (comp.kind === 'primal') return primalCompanion(c, comp.primalForm ?? 'land');
  if (comp.kind === 'steed') return otherworldlySteed(c, comp.slotLevel ?? 2, comp.steedType ?? 'celestial');
  if (comp.kind === 'summon' && comp.summonId) return summonStats(c, comp.summonId, comp.summonForm, comp.slotLevel ?? 1);
  const own = comp.beastId ? beasts[comp.beastId] : undefined;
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
  return { ...c, companions: [...(c.companions ?? []), { ...draft, hp: { current: max, max, temp: 0 } }] };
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

/** A Long Rest restores every companion to full. */
export function restCompanions(c: Character): Character {
  if (!c.companions?.length) return c;
  return { ...c, companions: c.companions.map((x) => ({ ...x, empowered: undefined, hp: { ...x.hp, current: x.hp.max, temp: 0 } })) };
}

/** Which kinds of companion this character's features or spells suggest (for the "add" menu). */
export function suggestedCompanions(c: Character): CompanionKind[] {
  const out = new Set<CompanionKind>();
  const spells = new Set((c.spells ?? []).map((s) => s.spellId ?? s.name.toLowerCase()));
  const sub = (c.build?.classes ?? []).map((x) => x.subclassId ?? '');
  if (spells.has('find-familiar') || spells.has('find familiar')) out.add('familiar');
  if (spells.has('find-steed') || spells.has('find steed')) out.add('steed');
  if ((c.spells ?? []).some((s) => summonForSpell(s.spellId) || callingForSpell(s.spellId))) out.add('summon');
  if (sub.some((s) => /beast-?master|^beast$/.test(s)) || (c.classes ?? []).some((x) => /beast master/i.test(x.subclass ?? ''))) out.add('primal');
  return [...out];
}
