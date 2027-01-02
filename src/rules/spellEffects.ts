/**
 * More spells that switch on an effect for the caster (buffs and protections): the 2024 core and the
 * extended sources, with the 2014 versions where they differ. Merged into the spell effects of
 * effects.ts, which looks them up by content id without the 2014 suffix.
 */
import { abilityModifier, spellcastingAbility } from './abilities';
import type { Ability, ActiveEffect, Character, DamageType, Spell } from './types';

/** What an effect does (as in effects.ts). */
type Body = Omit<ActiveEffect, 'id' | 'name' | 'source' | 'spellId' | 'concentration'>;

export interface SpellEffectCtx {
  legacy: boolean;
  c: Character;
  slot?: number;
  spell?: Spell;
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
  'alter-self': () => ({ notes: ['alterSelf'] }),
  'enhance-ability': () => ({ notes: ['enhanceAbility'] }),
  // Enlarge (the usual pick for yourself): Advantage on STR checks and saves, +1d4 weapon damage.
  'enlarge-reduce': () => ({
    mods: [
      { target: 'damage', value: '1d4', weapon: 'any' },
      { target: 'check', value: 0, ability: 'str', advantage: true },
      { target: 'save', value: 0, ability: 'str', advantage: true },
    ],
    notes: ['enlarged'],
  }),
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
  'tree-of-life': () => ({ mods: [{ target: 'ac', value: 2 }], tempHp: 10, conditionImmunities: ['paralyzed', 'restrained'], size: 'Large', notes: ['treeOfLife'] }),
  apotheosis: () => ({ resistances: ['bludgeoning', 'piercing', 'radiant', 'slashing'], notes: ['fly90'] }),
  // Immunity to all damage: listed as every Resistance (the damage box halves), with the note that it is none.
  invulnerability: () => ({ resistances: EVERY, notes: ['immuneAllDamage'] }),
  'divine-shield': () => ({ resistances: EVERY, notes: ['immuneAllDamage', 'shieldTurn'] }),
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

/** Start of your turn: an effect that gives Temporary HP each turn (Heroism) gives them again. */
export function effectTurnTempHp(c: Character, effectId: string): number | undefined {
  return (c.effects ?? []).find((e) => e.id === effectId)?.turnTempHp;
}
