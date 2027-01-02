/**
 * More spells that switch on an effect for the caster (buffs and protections): the 2024 core and the
 * extended sources, with the 2014 versions where they differ. Merged into the spell effects of
 * effects.ts, which looks them up by content id without the 2014 suffix.
 */
import { abilityModifier, spellcastingAbility } from './abilities';
import { roll, type Rng } from './dice';
import type { Ability, ActiveEffect, Character, DamageType, Modifier, Spell } from './types';

/** What an effect does (as in effects.ts). */
type Body = Omit<ActiveEffect, 'id' | 'name' | 'source' | 'spellId' | 'concentration'>;

export interface SpellEffectCtx {
  legacy: boolean;
  c: Character;
  slot?: number;
  spell?: Spell;
  /** Choices made when cast (see SPELL_EFFECT_OPTIONS). */
  options?: string[];
}

/** Short reminders shown with these effects (keys of `effects.notes`). */
export const SPELL_EFFECT_NOTES = [
  'bladeWard',
  'dashBonus',
  'jump30',
  'jumpTriple',
  'sanctuary',
  'darkvision60',
  'darkvision150',
  'alterSelf',
  'alterAquatic',
  'alterAppearance',
  'reduced',
  'enhanceAbility',
  'seeInvisible',
  'beaconOfHope',
  'blink',
  'gaseous',
  'deathWard',
  'freedomOfMovement',
  'truesight120',
  'immunePsychic',
  'immuneAllDamage',
  'heroesFeast',
  'glibness',
  'treeOfLife',
  'fly90',
  'hoverFly60',
  'demonSpikes',
  'tortoiseShell',
  'halfToNone',
  'vampiricBlood',
] as const;

const BPS: DamageType[] = ['bludgeoning', 'piercing', 'slashing'];

/** Reduce (Enlarge/Reduce, Potion of Diminution): −1d4 weapon damage, Disadvantage on STR checks and STR saves. */
export const REDUCE_MODS: Modifier[] = [
  { target: 'damage', value: '-1d4', weapon: 'any' },
  { target: 'check', value: 0, ability: 'str', disadvantage: true },
  { target: 'save', value: 0, ability: 'str', disadvantage: true },
];
const ELEMENTS: DamageType[] = ['acid', 'cold', 'fire', 'lightning', 'thunder'];
const EVERY: DamageType[] = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];

/** The spell's casting ability (a note "Casts with WIS.", its class, or the character's). */
function abilityOf(c: Character, spell: Spell | undefined): Ability | undefined {
  const fromNote = /^Casts with (STR|DEX|CON|INT|WIS|CHA)\./.exec(spell?.notes ?? '')?.[1]?.toLowerCase() as Ability | undefined;
  return fromNote ?? c.classes?.find((x) => x.classId === spell?.classId)?.spellAbility ?? spellcastingAbility(c);
}
const modOf = (x: SpellEffectCtx) => {
  const a = abilityOf(x.c, x.spell);
  return a ? abilityModifier(x.c.abilities[a]) : 0;
};

export const SPELL_EFFECTS_MORE: Record<string, (x: SpellEffectCtx) => Body> = {
  // Heroism: immune to Frightened, Temporary HP equal to the spellcasting modifier now and at the start of each turn.
  heroism: (x) => {
    const n = Math.max(0, modOf(x));
    return { conditionImmunities: ['frightened'], notes: ['heroism'], ...(n ? { tempHp: n, turnTempHp: n } : {}) };
  },
  'blade-ward': ({ legacy }) => (legacy ? { resistances: BPS, notes: ['shieldTurn'] } : { notes: ['bladeWard'] }),
  'expeditious-retreat': () => ({ notes: ['dashBonus'] }),
  jump: ({ legacy }) => ({ notes: [legacy ? 'jumpTriple' : 'jump30'] }),
  sanctuary: () => ({ notes: ['sanctuary'] }),
  darkvision: ({ legacy }) => ({ notes: [legacy ? 'darkvision60' : 'darkvision150'], lasts: 'long' }),
  // Alter Self: the form picked when cast. 2024 natural weapons use the spellcasting ability; 2014 ones are STR with +1.
  'alter-self': (x) => {
    const form = pick(x, 'alter-self');
    if (form === 'aquatic') return { notes: ['alterAquatic'], options: [form] };
    if (form === 'appearance') return { notes: ['alterAppearance'], options: [form] };
    const legacy = x.legacy;
    return {
      attacks: [{ name: 'Natural Weapon', dice: '1d6', type: 'Slashing', ...(legacy ? {} : { ability: abilityOf(x.c, x.spell) }) }],
      ...(legacy ? { mods: [{ target: 'attack' as const, value: 1, weapons: ['Natural Weapon'] }, { target: 'damage' as const, value: 1, weapons: ['Natural Weapon'] }] } : {}),
      notes: ['alterSelf'],
      options: ['weapons'],
    };
  },
  // Enhance Ability: Advantage on checks with the ability picked when cast.
  'enhance-ability': (x) => {
    const a = (pick(x, 'enhance-ability') ?? 'str') as Ability;
    return { mods: [{ target: 'check', value: 0, ability: a, advantage: true }], options: [a] };
  },
  // Enlarge: Advantage on STR checks and saves, +1d4 weapon damage. Reduce: the opposite.
  'enlarge-reduce': (x) =>
    pick(x, 'enlarge-reduce') === 'reduce'
      ? { mods: REDUCE_MODS, notes: ['reduced'], options: ['reduce'] }
      : {
          mods: [
            { target: 'damage', value: '1d4', weapon: 'any' },
            { target: 'check', value: 0, ability: 'str', advantage: true },
            { target: 'save', value: 0, ability: 'str', advantage: true },
          ],
          notes: ['enlarged'],
          options: ['enlarge'],
        },
  'spider-climb': () => ({ notes: ['climbSpeed'] }),
  'protection-from-poison': () => ({ resistances: ['poison'], mods: [{ target: 'save', value: 0, advantage: true, vs: 'poisoned' }] }),
  'see-invisibility': () => ({ notes: ['seeInvisible'] }),
  'beacon-of-hope': () => ({ mods: [{ target: 'save', value: 0, ability: 'wis', advantage: true }, { target: 'deathSave', value: 0, advantage: true }], notes: ['beaconOfHope'] }),
  blink: () => ({ notes: ['blink'] }),
  'gaseous-form': () => ({ resistances: BPS, notes: ['hoverFly10', 'gaseous'] }),
  'water-breathing': () => ({ notes: ['waterBreathing'], lasts: 'long' }),
  'death-ward': () => ({ notes: ['deathWard'], lasts: 'long' }),
  'freedom-of-movement': () => ({ notes: ['freedomOfMovement'] }),
  'true-seeing': () => ({ notes: ['truesight120'] }),
  'mind-blank': () => ({ conditionImmunities: ['charmed'], notes: ['immunePsychic'], lasts: 'long' }),
  'heroes-feast': () => ({ resistances: ['poison'], conditionImmunities: ['frightened', 'poisoned'], notes: ['heroesFeast'], lasts: 'long' }),
  glibness: () => ({ mods: [{ target: 'check', value: 0, ability: 'cha', minD20: 15 }], notes: ['glibness'] }),
  'iron-body': () => ({ resistances: ['bludgeoning', 'fire', 'piercing', 'slashing'], conditionImmunities: ['paralyzed', 'petrified', 'poisoned'] }),
  // Druid spells only: DC +1 and Advantage on their spell attacks (a Druid/Wizard's Wizard spells don't change).
  'tree-of-life': () => ({ mods: [{ target: 'ac', value: 2 }, { target: 'spellDc', value: 1, spellClass: 'druid' }, { target: 'spellAttack', value: 0, advantage: true, spellClass: 'druid' }], tempHp: 10, conditionImmunities: ['paralyzed', 'restrained'], size: 'Large', notes: ['treeOfLife'] }),
  apotheosis: () => ({ resistances: ['bludgeoning', 'piercing', 'radiant', 'slashing'], notes: ['fly90'] }),
  // Immunity to all damage: the damage box takes none.
  invulnerability: () => ({ immunities: EVERY, notes: ['immuneAllDamage'] }),
  'divine-shield': () => ({ immunities: EVERY, notes: ['immuneAllDamage', 'shieldTurn'] }),
  'thought-form': () => ({ resistances: ['poison', 'psychic'], notes: ['hoverFly60'] }),
  'demon-spikes': () => ({ mods: [{ target: 'ac', value: 2 }], notes: ['demonSpikes'] }),
  'tortoise-shell': () => ({ mods: [{ target: 'ac', value: 3 }], notes: ['tortoiseShell'] }),
  'intellect-fortress': () => ({ resistances: ['psychic'], mods: [{ target: 'save', value: 0, ability: ['int', 'wis', 'cha'], advantage: true }] }),
  'elminsters-elusion': () => ({ mods: [{ target: 'save', value: 0, advantage: true, vs: 'magic' }], notes: ['halfToNone'] }),
  'circle-of-power': () => ({ mods: [{ target: 'save', value: 0, advantage: true, vs: 'magic' }], notes: ['halfToNone'] }),
  'vampiric-blood': () => ({ maxHp: 10, notes: ['vampiricBlood'] }),
  'kinetic-jaunt': () => ({ mods: [{ target: 'speed', value: 10 }] }),
  'gift-of-alacrity': () => ({ mods: [{ target: 'initiative', value: '1d8' }], lasts: 'long' }),
  'primordial-ward': () => ({ resistances: ELEMENTS }),
  'investiture-of-stone': () => ({ resistances: BPS }),
  'fire-shield': () => ({ pickResistance: ['cold', 'fire'] }),
  'absorb-elements': () => ({ pickResistance: ELEMENTS, notes: ['shieldTurn'] }),
  'fizbans-platinum-shield': () => ({ resistances: ['acid', 'cold', 'fire', 'lightning', 'poison'], mods: [{ target: 'ac', value: 2 }, { target: 'save', value: 2, ability: 'dex' }], notes: ['halfCover'] }),
  'tensers-transformation': () => ({ tempHp: 50, mods: [{ target: 'attack', value: 0, advantage: true, weapon: 'any' }, { target: 'damage', value: '2d12', damageType: 'force', weapon: 'any' }] }),
  'tashas-otherworldly-guise': (x) => ({ mods: [{ target: 'ac', value: 2 }], attackAbility: abilityOf(x.c, x.spell) }),
  'pass-without-trace': () => ({ mods: [{ target: 'check', value: 10, skill: 'stealth' }] }),
  'aura-of-purity': () => ({ resistances: ['poison'] }),
  'aura-of-life': () => ({ resistances: ['necrotic'] }),
};

/** Choices a spell's effect offers when cast: Enlarge or Reduce, the Enhance Ability ability, the Alter Self form. */
export const SPELL_EFFECT_OPTIONS: Record<string, string[]> = {
  'enlarge-reduce': ['enlarge', 'reduce'],
  'enhance-ability': ['str', 'dex', 'con', 'int', 'wis', 'cha'],
  'alter-self': ['weapons', 'aquatic', 'appearance'],
};

const baseId = (s: Pick<Spell, 'spellId' | 'name'> | undefined) => (s?.spellId ?? s?.name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-') ?? '').replace(/-2014$/, '');

/** The option picked for this cast, if it is one the spell offers. */
function pick(x: SpellEffectCtx, key: string): string | undefined {
  return x.options?.find((o) => SPELL_EFFECT_OPTIONS[key].includes(o));
}

/** The choices this spell's effect offers (undefined when none). */
export function spellEffectOptions(spell: Pick<Spell, 'spellId' | 'name'>): string[] | undefined {
  return SPELL_EFFECT_OPTIONS[baseId(spell)];
}

/** Hit Point maximum rolled once when the spell is cast (Heroes' Feast: 2d10 for each diner). */
const MAX_HP_DICE: Record<string, string> = { 'heroes-feast': '2d10' };

/**
 * Roll what the effect rolls once when cast, in the casting action (the effect body stays pure): Heroes'
 * Feast's 2d10, stored as the effect's Hit Point maximum like Aid's.
 */
export function rollSpellEffect(effect: ActiveEffect, spell: Pick<Spell, 'spellId' | 'name'>, rng: Rng = Math.random): { effect: ActiveEffect; rolled?: { dice: string; total: number } } {
  const dice = MAX_HP_DICE[baseId(spell)];
  if (!dice) return { effect };
  const total = roll(dice, rng).total;
  return { effect: { ...effect, maxHp: total }, rolled: { dice, total } };
}

/** Start of your turn: an effect that gives Temporary HP each turn (Heroism) gives them again. */
export function effectTurnTempHp(c: Character, effectId: string): number | undefined {
  return (c.effects ?? []).find((e) => e.id === effectId)?.turnTempHp;
}
