/**
 * Sorcerer rules the content can't say by itself (2024, the 2014 class, extended sources and playtests):
 * - Innate Sorcery's effect (+1 spell save DC, Advantage on Sorcerer spell attacks) with what the
 *   subclasses add while it is on (Ancestral, Defiled, Demonic); Sorcery Incarnate's 2-point activation.
 * - Metamagic at cast time: which options you know, what each costs (2024 and 2014), which fit the
 *   spell, how many go on one spell, spending the points (Arcane Apotheosis: one free per turn), and
 *   what they change (Twinned raises the level, Distant the range, Extended the duration, Transmuted
 *   the damage type, Empowered rerolls low dice, Subtle drops the components).
 * - Psionic Sorcery: Psionic Spells cast with Sorcery Points equal to the spell level.
 * - Wild Magic: the 2024 surge table, the d20 surge check, Tides of Chaos coming back on a slot cast,
 *   Controlled Chaos's second roll; the 2014 d20/d100 check.
 * - Features whose use comes back for Sorcery Points (Trance of Order: 5), subclass hooks after a cast
 *   (Nourishing Fire, Power of the Chosen, Spell Bombardment), Strength of the Grave, Defile and Empower.
 * - Reminder lines with the numbers worked out for the rest (Heart of the Storm: half your level…).
 * Pure functions, no React.
 */
import { abilityModifier, pbOf, spellSaveDC } from './abilities';
import { sumMods } from './modifiers';
import { rollDie, type Rng } from './dice';
import type { EffectBody } from './effects';
import { usesLeft } from './resources';
import { rollTalent, talentDie } from './rogue';
import type { Character, DamageType, Feature, Spell } from './types';

type Features = Pick<Character, 'features'>;

/** Sorcerer levels (2024 and 2014 classes); the whole level for a single-class Sorcerer. */
export function sorcererLevel(c: Pick<Character, 'classes' | 'className' | 'level'>): number {
  if (c.classes?.length) return c.classes.filter((x) => /^sorcerer/.test(x.classId)).reduce((n, x) => n + x.level, 0);
  return /^sorcerer/i.test(c.className) ? c.level : 0;
}

const cha = (c: Pick<Character, 'abilities'>) => abilityModifier(c.abilities.cha);
const is2014 = (f: Pick<Feature, 'name' | 'source'>): boolean => /\(2014\)|\bUA\b/.test(`${f.name} ${f.source}`);

/** A feature by its plain name ("Twinned Spell" also matches "Metamagic: Twinned Spell"). */
export function sorcererFeature(c: Features, name: string): Feature | undefined {
  const n = name.toLowerCase();
  return c.features.find((f) => {
    const x = f.name.toLowerCase();
    return x === n || x.endsWith(`: ${n}`);
  });
}

/** The Sorcery Point pool (Font of Magic, either edition). */
export const sorceryPoints = (c: Features): Feature | undefined => c.features.find((f) => f.uses && /^(?:font of magic|sorcery points)\b/i.test(f.name));

/** "Hunter's Mark (2014)" → 'hunters-mark' (as effects.ts makes keys; kept here to avoid an import cycle). */
const effectKey = (name: string): string =>
  name
    .replace(/\s*\(2014\)\s*$/, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Plain key of a feature: a Strixhaven pick "Quandrix Feature: Null Equation" → 'null-equation'. */
export const sorcererKey = (name: string): string => effectKey(name.replace(/^[^:]+ Feature: /, '').replace(/\s*\((?:UA|TCE|2014)[^)]*\)\s*$/, ''));

// ---- Innate Sorcery ----

export const innateEffectId = (c: Features): string | undefined => {
  const f = c.features.find((x) => /^innate sorcery$/i.test(x.name));
  return f ? `feature:${f.id}` : undefined;
};

/** Innate Sorcery is on. */
export const innateActive = (c: Character): boolean => (c.effects ?? []).some((e) => /^innate sorcery$/i.test(e.name));

/** The character casts spells from a class other than Sorcerer too (a Cleric/Sorcerer, an Eldritch Knight dip). */
export const castsOtherClassSpells = (c: Pick<Character, 'classes'>): boolean => (c.classes ?? []).some((x) => !/^sorcerer/.test(x.classId) && !!x.spellAbility);

/** A spell cast as a Sorcerer spell: its class is Sorcerer, or (no class on it) every level is Sorcerer. */
export function isSorcererSpell(c: Character, spell: Pick<Spell, 'classId'>): boolean {
  if (spell.classId) return /^sorcerer/.test(spell.classId);
  return sorcererLevel(c) > 0 && sorcererLevel(c) >= c.level;
}

/**
 * A Sorcerer spell's save DC and attack bonus on a character who casts other classes' spells too:
 * Charisma, plus Innate Sorcery's +1 DC and Advantage while it is on. Undefined for other spells, and
 * for a Sorcerer-only caster (the sheet's own numbers already hold Innate Sorcery then).
 */
export function sorcererSpellNumbers(c: Character, spell: Pick<Spell, 'classId'>): { dc: number; attack: number; advantage: boolean } | undefined {
  if (!castsOtherClassSpells(c) || !isSorcererSpell(c, spell)) return undefined;
  const on = innateActive(c) && !!sorcererFeature(c, 'Innate Sorcery');
  const base = pbOf(c) + cha(c);
  return {
    dc: 8 + base + (c.itemEffects?.spellDc ?? 0) + sumMods(c, 'spellDc').flat + (on ? 1 : 0),
    attack: base + (c.itemEffects?.spellAttack ?? 0) + sumMods(c, 'spellAttack').flat,
    advantage: on,
  };
}

/** Steady Spellcaster: damage can't break Concentration on a Sorcerer spell, so no save is asked for. */
export function steadyConcentration(c: Character): boolean {
  const conc = c.concentration?.spellId;
  if (!conc || !c.features.some((f) => /^steady spellcaster$/i.test(f.name))) return false;
  const spell = c.spells.find((s) => s.id === conc);
  return !!spell && isSorcererSpell(c, spell);
}

/**
 * +1 to the spell save DC and Advantage on spell attacks, plus what the subclass adds while it is on.
 * Only Sorcerer spells gain the first two: on a multiclass caster they go to the Sorcerer spell's own
 * numbers (sorcererSpellNumbers) and leave the sheet's DC alone.
 */
function innateBody(c: Character): EffectBody {
  const has = (n: string) => !!sorcererFeature(c, n);
  const notes: EffectBody['notes'] = ['innateSorcerer'];
  const mods: EffectBody['mods'] = castsOtherClassSpells(c)
    ? []
    : [
        { target: 'spellDc', value: 1 },
        { target: 'spellAttack', value: 0, advantage: true },
      ];
  if (has('Visage of the Ancestor')) notes.push('visageAncestor');
  if (has('Ancestral Majesty')) notes.push('ancestralMajesty');
  if (has("Ancestor's Ward")) {
    mods.push({ target: 'save', value: 0, advantage: true, vs: 'spells' });
    notes.push('ancestorsWard');
  }
  if (has('Withering Aura')) notes.push('witheringAura');
  if (has('Abyssal Rupture')) notes.push('abyssalRupture');
  if (has('Sorcery Incarnate')) notes.push('sorceryIncarnate');
  if (has('Arcane Apotheosis')) notes.push('arcaneApotheosis');
  return { mods, notes };
}

/** Every damage type but Force. */
const ALL_BUT_FORCE: DamageType[] = ['acid', 'bludgeoning', 'cold', 'fire', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
const allBut = (...not: DamageType[]): DamageType[] => [...ALL_BUT_FORCE, 'force' as DamageType].filter((x) => !not.includes(x));

/** What Sorcerer features switch on (see effects.ts). Keys are feature names made into keys. */
export const SORCERER_EFFECTS: Record<string, (x: { c: Character; legacy: boolean }) => EffectBody | undefined> = {
  'innate-sorcery': ({ c }) => innateBody(c),
  'dragon-wings': () => ({ notes: ['flySpeed'] }),
  'angelic-form': () => ({ notes: ['flySpeed'], lasts: 'untilEnded' }),
  'divine-wings': () => ({ notes: ['flySpeed'], lasts: 'untilEnded' }),
  'revelation-in-flesh': () => ({ notes: ['revelationInFlesh'] }),
  'tempestuous-magic': () => ({ notes: ['tempestuousFlight'], lasts: 'untilEnded' }),
  'storm-guide': () => ({ notes: ['stormGuide'], lasts: 'untilEnded' }),
  // A d20 of 9 or lower counts as 10 on your D20 Tests; attacks against you can't have Advantage.
  'trance-of-order': () => ({
    mods: [
      { target: 'attack', value: 0, minD20: 10 },
      { target: 'check', value: 0, minD20: 10 },
      { target: 'save', value: 0, minD20: 10 },
    ],
    notes: ['tranceOfOrder'],
  }),
  'crown-of-spellfire': () => ({ notes: ['crownOfSpellfire'] }),
  'faerzress-form': () => ({ resistances: allBut('force', 'psychic'), notes: ['faerzressForm'] }),
  'umbral-form': () => ({ resistances: allBut('force', 'radiant'), notes: ['umbralForm'] }),
  'shadow-form': () => ({ resistances: allBut('force'), notes: ['umbralForm'] }),
  // Form of the Phoenix (UA 18): a Fly Speed and Resistance to all damage during the mantle.
  'mantle-of-flame': ({ c }) => (sorcererFeature(c, 'Form of the Phoenix') ? { resistances: allBut(), notes: ['mantleOfFlame', 'phoenixForm'] } : { notes: ['mantleOfFlame'] }),
  'psychic-aura': () => ({ notes: ['psychicAura'] }),
  'lunar-empowerment': () => ({ notes: ['lunarEmpowerment'], lasts: 'untilEnded' }),
  'stones-durability': () => ({ notes: ['stoneSkin'], lasts: 'untilEnded' }),
  'telepathic-speech': () => ({ notes: ['telepathicLink'] }),
  // 2014 Draconic Bloodline: 1 Sorcery Point for an hour of Resistance to your draconic type (the 2024 one is always on).
  'elemental-affinity': ({ legacy }) => (legacy ? { pickResistance: ['acid', 'cold', 'fire', 'lightning', 'poison'], lasts: 'long' } : undefined),
  // UA Favored Soul: your Proficiency Bonus again on the CHA checks your looks help with (switch it on when it applies).
  'blessed-countenance': () => ({ mods: [{ target: 'check', ability: 'cha', value: 'pb', when: 'proficient' }], lasts: 'untilEnded' }),
};

/** Sorcery Incarnate: with no Innate Sorcery use left, 2 Sorcery Points switch it on. */
export function canIncarnate(c: Character): boolean {
  const innate = c.features.find((f) => /^innate sorcery$/i.test(f.name));
  const pool = sorceryPoints(c);
  return !!innate && !!sorcererFeature(c, 'Sorcery Incarnate') && usesLeft(innate) < 1 && !!pool && usesLeft(pool) >= 2 && !innateActive(c);
}

/** Pay the 2 points; the caller starts the effect. */
export function payIncarnate(c: Character): Character | undefined {
  const pool = sorceryPoints(c);
  if (!canIncarnate(c) || !pool?.uses) return undefined;
  return { ...c, features: c.features.map((f) => (f.id === pool.id ? { ...f, uses: { ...pool.uses!, used: pool.uses!.used + 2 } } : f)), updatedAt: Date.now() };
}

// ---- Metamagic ----

export const METAMAGIC_IDS = ['careful', 'distant', 'empowered', 'extended', 'heightened', 'quickened', 'seeking', 'subtle', 'transmuted', 'twinned'] as const;
export type MetamagicId = (typeof METAMAGIC_IDS)[number];

export interface KnownMetamagic {
  id: MetamagicId;
  feature: Feature;
  /** The 2014 option (other costs). */
  legacy: boolean;
}

/** Metamagic options on the sheet ("Metamagic: Careful Spell", "Metamagic: Seeking Spell (UA)"). */
export function knownMetamagic(c: Features): KnownMetamagic[] {
  const out: KnownMetamagic[] = [];
  for (const f of c.features) {
    const m = /^metamagic: (\w+) spell\b/i.exec(f.name);
    const id = m?.[1].toLowerCase() as MetamagicId | undefined;
    if (!id || !METAMAGIC_IDS.includes(id) || out.some((x) => x.id === id)) continue;
    out.push({ id, feature: f, legacy: is2014(f) });
  }
  return out;
}

/** Sorcery Points an option costs: 2024 Heightened and Quickened 2, the rest 1; 2014 Heightened 3, Quickened and Seeking 2, Twinned the spell level (1 for a cantrip). The playtest Seeking costs 1. */
export function metamagicCost(m: Pick<KnownMetamagic, 'id' | 'legacy' | 'feature'>, spellLevel: number): number {
  if (!m.legacy) return m.id === 'heightened' || m.id === 'quickened' ? 2 : 1;
  if (m.id === 'heightened') return 3;
  if (m.id === 'quickened') return 2;
  if (m.id === 'seeking') return /\(UA\)/.test(m.feature.name) ? 1 : 2;
  if (m.id === 'twinned') return Math.max(1, spellLevel);
  return 1;
}

/** Empowered and Seeking go on top of another option. */
export const stacksFreely = (id: MetamagicId): boolean => id === 'empowered' || id === 'seeking';

/** Options at once on one spell (Empowered and Seeking not counted): 2 with Sorcery Incarnate while Innate Sorcery is on. */
export function metamagicLimit(c: Character): number {
  return sorcererFeature(c, 'Sorcery Incarnate') && innateActive(c) ? 2 : 1;
}

/** Arcane Apotheosis: while Innate Sorcery is on, one option each turn costs nothing. */
export const apotheosisReady = (c: Character): boolean => !!sorcererFeature(c, 'Arcane Apotheosis') && innateActive(c);

export const TRANSMUTE_TYPES: DamageType[] = ['acid', 'cold', 'fire', 'lightning', 'poison', 'thunder'];

const minutesOf = (duration: string | undefined): number => {
  const m = /(\d+)\s*(minute|hour|day)/i.exec(duration ?? '');
  if (!m) return 0;
  return +m[1] * (/hour/i.test(m[2]) ? 60 : /day/i.test(m[2]) ? 1440 : 1);
};

/** Why an option doesn't fit this spell, or undefined when it does. */
export function metamagicProblem(
  id: MetamagicId,
  spell: Pick<Spell, 'castingTime' | 'range' | 'duration' | 'attackOrSave' | 'effect' | 'level' | 'upcast'>,
  damageType?: DamageType,
  legacy = false,
): 'castingTime' | 'noSave' | 'noAttack' | 'duration' | 'range' | 'damageType' | 'twinned' | 'twinned2014' | undefined {
  const aos = `${spell.attackOrSave ?? ''} ${spell.effect ?? ''}`;
  switch (id) {
    case 'twinned':
      return legacy ? (twinnable2014(spell) ? undefined : 'twinned2014') : twinnable2024(spell) ? undefined : 'twinned';
    case 'quickened':
      return /^\s*(?:1\s+)?(?:magic\s+)?action\b/i.test(spell.castingTime ?? '') ? undefined : 'castingTime';
    case 'heightened':
    case 'careful':
      return /\bsav(?:e|ing throw)\b|\b(?:STR|DEX|CON|INT|WIS|CHA)\b/i.test(aos) ? undefined : 'noSave';
    case 'seeking':
      return /\battack\b|\bmelee\b|\branged\b/i.test(spell.attackOrSave ?? '') ? undefined : 'noAttack';
    case 'extended':
      return minutesOf(spell.duration) >= 1 ? undefined : 'duration';
    case 'distant':
      return /^\s*touch\b/i.test(spell.range ?? '') || (parseInt(spell.range ?? '', 10) || 0) >= 5 ? undefined : 'range';
    case 'transmuted':
      return damageType && TRANSMUTE_TYPES.includes(damageType) ? undefined : 'damageType';
    default:
      return undefined;
  }
}

/** Twinned Spell (2024): a level 1-8 spell whose higher-level slot lets it target one more creature. */
export function twinnable2024(spell: Pick<Spell, 'level' | 'upcast'>): boolean {
  if (spell.level < 1 || spell.level > 8) return false;
  return /\b(?:one|an?|two|extra|more|additional)\s+(?:extra\s+|more\s+|additional\s+)?(?:target|creature|humanoid|beast|undead|willing creature)s?\b/i.test(spell.upcast ?? '') && /\b(?:extra|more|additional|another)\b/i.test(spell.upcast ?? '');
}

/**
 * Twinned Spell (2014): the spell targets only one creature and doesn't have a range of Self. Read from
 * the spell's text, so the panel warns rather than blocks.
 */
export function twinnable2014(spell: Pick<Spell, 'range' | 'attackOrSave' | 'effect'>): boolean {
  if (/^\s*self\b/i.test(spell.range ?? '')) return false;
  const text = `${spell.attackOrSave ?? ''} ${spell.effect ?? ''}`;
  if (/\b(?:cone|cube|sphere|emanation|cylinder|radius|line)\b|\beach creature\b|\bcreatures? of your choice\b|\bup to (?:two|three|four|five|six|\d+)\b/i.test(text)) return false;
  return /\b(?:one|a|an)\s+(?:willing\s+)?(?:creature|target|humanoid|beast|ally|undead|object)\b|\btarget\b/i.test(text);
}

/** Distant Spell: a range of 5 feet or more doubles; Touch becomes 30 feet. */
export function distantRange(range: string | undefined): string | undefined {
  if (!range) return range;
  if (/^\s*touch\b/i.test(range)) return '30 feet';
  return range.replace(/(\d+)(\s*(?:feet|foot|ft|miles?))/i, (_, n: string, u: string) => `${+n * 2}${u}`);
}

/** Extended Spell: double a duration of 1 minute or more, at most 24 hours. */
export function extendedDuration(duration: string | undefined): string | undefined {
  const mins = minutesOf(duration);
  if (!duration || mins < 1) return duration;
  const doubled = Math.min(mins * 2, 1440);
  const text = doubled % 60 === 0 ? `${doubled / 60} hour${doubled === 60 ? '' : 's'}` : `${doubled} minutes`;
  return duration.replace(/\d+\s*(?:minutes?|hours?|days?)/i, text);
}

/** Empowered Spell: reroll up to `count` of the lowest dice (only ones below average), keeping the new rolls. */
export function empoweredReroll(dice: number[], sides: number, count: number, rng: Rng = Math.random): { dice: number[]; gain: number; rerolled: number } {
  const order = dice.map((d, i) => ({ d, i })).sort((a, b) => a.d - b.d);
  const out = [...dice];
  let rerolled = 0;
  for (const { d, i } of order) {
    if (rerolled >= count || d > sides / 2) break;
    out[i] = rollDie(sides, rng);
    rerolled++;
  }
  return { dice: out, gain: out.reduce((a, b) => a + b, 0) - dice.reduce((a, b) => a + b, 0), rerolled };
}

/** Dice Empowered Spell may reroll: your CHA modifier, at least 1. */
export const empoweredCount = (c: Pick<Character, 'abilities'>): number => Math.max(1, cha(c));

/** Twinned Spell (2024): the spell's level goes up by 1 (at most 9). */
export const twinnedLevel = (level: number): number => Math.min(9, level + 1);

/** Total points for these options on a spell of `spellLevel`; `free` is the one Arcane Apotheosis pays. */
export function metamagicTotal(c: Character, picks: MetamagicId[], spellLevel: number, free?: MetamagicId): number {
  const known = knownMetamagic(c);
  return picks.reduce((n, id) => {
    const m = known.find((x) => x.id === id);
    return !m || id === free ? n : n + metamagicCost(m, spellLevel);
  }, 0);
}

/** The picks are allowed together: known, within the limit (Empowered and Seeking on top). */
export function metamagicAllowed(c: Character, picks: MetamagicId[]): boolean {
  const known = knownMetamagic(c).map((x) => x.id);
  if (picks.some((p) => !known.includes(p))) return false;
  const counted = picks.filter((p) => !stacksFreely(p)).length;
  return counted <= metamagicLimit(c) && picks.length <= metamagicLimit(c) + 2;
}

/** Spend the Sorcery Points for the options. Undefined when not allowed or not enough points. */
export function payMetamagic(c: Character, picks: MetamagicId[], spellLevel: number, free?: MetamagicId): { character: Character; spent: number } | undefined {
  if (!picks.length) return { character: c, spent: 0 };
  if (!metamagicAllowed(c, picks)) return undefined;
  const pool = sorceryPoints(c);
  const spent = metamagicTotal(c, picks, spellLevel, free && apotheosisReady(c) ? free : undefined);
  if (spent === 0) return { character: c, spent };
  if (!pool?.uses || usesLeft(pool) < spent) return undefined;
  return { character: { ...c, features: c.features.map((f) => (f.id === pool.id ? { ...f, uses: { ...pool.uses!, used: pool.uses!.used + spent } } : f)), updatedAt: Date.now() }, spent };
}

// ---- Psionic Sorcery ----

/** Psionic Sorcery (2024, TCE and playtest): cast a level 1+ Psionic Spell with Sorcery Points equal to its level. */
export function psionicSorceryFor(c: Character, spell: Pick<Spell, 'level' | 'from' | 'components'>): { feature: Feature; pool: Feature; cost: number } | undefined {
  if (spell.level < 1 || !/^psionic spells\b/i.test(spell.from ?? '')) return undefined;
  const feature = c.features.find((f) => /^psionic sorcery$/i.test(f.name));
  const pool = sorceryPoints(c);
  return feature && pool?.uses ? { feature, pool, cost: spell.level } : undefined;
}

// ---- Wild Magic ----

/** The 2024 Wild Magic Surge table (d100), in our own words: [lowest roll, effect]. */
export const WILD_MAGIC_SURGE: [number, string][] = [
  [1, 'For 1 minute, roll on this table at the start of each of your turns (ignore this result on those rolls).'],
  [5, 'A Friendly creature under the GM\u2019s control appears within 60 ft. for 1 minute. 1d4: 1 Modron Duodrone, 2 Flumph, 3 Modron Monodrone, 4 Unicorn.'],
  [9, 'For 1 minute, you regain 5 Hit Points at the start of each of your turns.'],
  [13, 'For 1 minute, creatures have Disadvantage on saves against the next spell you cast that calls for one.'],
  [17, 'A harmless oddity for 1 minute. 1d8: 1 music only you and those near hear, 2 you grow one size, 3 a feather beard until you sneeze, 4 you must shout to speak, 5 illusory butterflies within 10 ft., 6 a third eye gives Advantage on WIS (Perception), 7 pink bubbles when you talk, 8 blue skin for 24 hours or until Remove Curse.'],
  [21, 'For 1 minute, your spells with a casting time of an action take a Bonus Action instead.'],
  [25, 'You drift to the Astral Plane until the end of your next turn, then come back to your space or the nearest free one.'],
  [29, 'The next damaging spell you cast within 1 minute deals the maximum on every damage die.'],
  [33, 'For 1 minute, you have Resistance to all damage.'],
  [37, 'You become a potted plant until the start of your next turn: Incapacitated and Vulnerable to all damage; dropping to 0 HP breaks the pot and ends it.'],
  [41, 'For 1 minute, you can teleport up to 20 ft. as a Bonus Action on each of your turns.'],
  [45, 'You and up to three creatures you choose within 30 ft. are Invisible for 1 minute; it ends on one that attacks, deals damage or casts a spell.'],
  [49, 'For 1 minute, a spectral shield gives you +2 AC and immunity to Magic Missile.'],
  [53, 'You can take one extra action this turn.'],
  [57, 'You cast a random spell (no Concentration, full duration). 1d10: 1 Confusion, 2 Fireball, 3 Fog Cloud, 4 Fly on a random creature within 60 ft., 5 Grease, 6 Levitate on yourself, 7 Magic Missile at level 5, 8 Mirror Image, 9 Polymorph on yourself (a Goat if you fail), 10 See Invisibility.'],
  [61, 'For 1 minute, flammable nonmagical objects you touch that nobody holds catch fire, taking 1d4 Fire damage and burning.'],
  [65, 'If you die within the next hour, you come back as if by Reincarnate.'],
  [69, 'You are Frightened until the end of your next turn; the GM picks the source.'],
  [73, 'You teleport up to 60 ft. to a free space you can see.'],
  [77, 'A random creature within 60 ft. is Poisoned for 1d4 hours.'],
  [81, 'For 1 minute, you shed Bright Light in a 30-ft. radius; a creature ending its turn within 5 ft. of you is Blinded until the end of its next turn.'],
  [85, 'Up to three creatures you choose within 30 ft. take 1d10 Necrotic damage; you regain HP equal to the total.'],
  [89, 'Up to three creatures you choose within 30 ft. take 4d10 Lightning damage.'],
  [93, 'For 1 minute, you and every creature within 30 ft. are Vulnerable to Piercing damage.'],
  [97, '1d6: 1 you regain 2d10 HP, 2 an ally within 300 ft. regains 2d10 HP, 3 you regain your lowest spent spell slot, 4 an ally within 300 ft. regains their lowest spent slot, 5 you regain all spent Sorcery Points, 6 every effect of the 17\u201320 row at once.'],
];

/** The 2024 surge table's row for a d100 roll (1–100). */
export function surgeRow(n: number): { from: number; to: number; text: string } {
  const i = Math.max(0, WILD_MAGIC_SURGE.findLastIndex(([from]) => n >= from));
  const [from, text] = WILD_MAGIC_SURGE[i];
  return { from, to: WILD_MAGIC_SURGE[i + 1]?.[0] ? WILD_MAGIC_SURGE[i + 1][0] - 1 : 100, text };
}

/** Which Wild Magic the character has: the 2024 subclass, the 2014 one, or none. */
export function wildMagic(c: Features): '2024' | '2014' | undefined {
  const f = c.features.find((x) => /^wild magic surge$/i.test(x.name));
  if (!f) return undefined;
  return is2014(f) ? '2014' : '2024';
}

/** Rolls on the surge table at once: two with Controlled Chaos (pick either). */
export const surgeTableRolls = (c: Features): number => (c.features.some((f) => /^controlled chaos$/i.test(f.name)) ? 2 : 1);

export interface SurgeResult {
  /** The d20 check, when one was rolled. */
  check?: number;
  /** d100 rolls on the table (none when the check didn't surge). */
  rolls: number[];
  /** Tides of Chaos came back. */
  tides?: boolean;
  forced?: boolean;
}

/** Roll the surge: a d20 check first (2024: a 20 surges; 2014: a 1), unless `forced` (Tides of Chaos). */
export function rollSurge(c: Features, forced = false, rng: Rng = Math.random): SurgeResult {
  const edition = wildMagic(c) ?? '2024';
  const check = forced ? undefined : rollDie(20, rng);
  const surges = forced || check === (edition === '2024' ? 20 : 1);
  return { check, rolls: surges ? Array.from({ length: surgeTableRolls(c) }, () => rollDie(100, rng)) : [], forced };
}

/**
 * After a spell: Tides of Chaos (2024) spent and a Sorcerer spell cast with a slot → it comes back and
 * the surge is rolled. Undefined when nothing happens.
 */
export function tidesAfterCast(c: Character, spell: Pick<Spell, 'classId'>, withSlot: boolean, rng: Rng = Math.random): { character: Character; surge: SurgeResult } | undefined {
  if (!withSlot || wildMagic(c) !== '2024' || !/^sorcerer/.test(spell.classId ?? 'sorcerer')) return undefined;
  const tides = c.features.find((f) => /^tides of chaos$/i.test(f.name) && f.uses && !is2014(f));
  if (!tides?.uses || tides.uses.used === 0) return undefined;
  const character = { ...c, features: c.features.map((f) => (f.id === tides.id ? { ...f, uses: { ...tides.uses!, used: 0 } } : f)), updatedAt: Date.now() };
  return { character, surge: { ...rollSurge(c, true, rng), tides: true } };
}

// ---- Uses that come back for Sorcery Points ----

/** "Once per Long Rest, or restore it by spending 5 Sorcery Points" (Trance of Order, Dragon Wings: 3…): the points, or undefined. */
export function pointsToRestore(f: Pick<Feature, 'description' | 'uses'>): number | undefined {
  if (!f.uses) return undefined;
  const text = f.description ?? '';
  const m =
    /\b(?:restore|regain)s?\b[^.]{0,40}?\b(?:by spending|with|for) (\d+) Sorcery Points\b/i.exec(text) ??
    /\bspend (\d+) Sorcery Points\b[^.]{0,30}?\b(?:to (?:use it again|reuse|restore|regain)|\(no action\) to (?:restore|regain))/i.exec(text) ??
    /\bor spend (\d+) sorcery points to (?:use it again|reuse)\b/i.exec(text);
  return m ? +m[1] : undefined;
}

/** Spend the points to get one use back. */
export function restoreWithPoints(c: Character, featureId: string): Character | undefined {
  const f = c.features.find((x) => x.id === featureId);
  const cost = f && pointsToRestore(f);
  const pool = sorceryPoints(c);
  if (!f?.uses || !cost || f.uses.used === 0 || !pool?.uses || usesLeft(pool) < cost) return undefined;
  return {
    ...c,
    features: c.features.map((x) => (x.id === f.id ? { ...x, uses: { ...f.uses!, used: f.uses!.used - 1 } } : x.id === pool.id ? { ...x, uses: { ...pool.uses!, used: pool.uses!.used + cost } } : x)),
    updatedAt: Date.now(),
  };
}

// ---- After a cast: subclass hooks ----

export interface CastHook {
  key: 'nourishingFire' | 'powerOfTheChosen' | 'spellBombardment';
  amount: number;
  /** Hit Points you regain (Nourishing Fire, Power of the Chosen). */
  heal?: boolean;
}

/**
 * What subclass features do right after you cast: Nourishing Fire (UA Phoenix: a slot spell with a
 * Fire damage roll heals slot level + CHA), Power of the Chosen (UA Favored Soul: a Chosen of the Gods
 * spell heals CHA (min 1) + its level), Spell Bombardment (2014 Wild Magic: a maxed die rolls again).
 * `damage` holds the rolled damage dice with their size.
 */
export function afterCastHooks(c: Character, spell: Pick<Spell, 'from' | 'level'>, o: { slotLevel: number; withSlot: boolean; damageType?: DamageType; damage?: { dice: number[]; sides: number } }, rng: Rng = Math.random): CastHook[] {
  const out: CastHook[] = [];
  const has = (n: string) => c.features.some((f) => f.name === n);
  if (has('Nourishing Fire') && o.withSlot && o.damageType === 'fire') out.push({ key: 'nourishingFire', amount: Math.max(0, o.slotLevel + cha(c)), heal: true });
  if (has('Power of the Chosen') && /^chosen of the gods\b/i.test(spell.from ?? '') && spell.level > 0) out.push({ key: 'powerOfTheChosen', amount: Math.max(1, cha(c)) + o.slotLevel, heal: true });
  if (has('Spell Bombardment') && o.damage && o.damage.dice.some((d) => d === o.damage!.sides)) out.push({ key: 'spellBombardment', amount: rollDie(o.damage.sides, rng) });
  return out;
}

/** Corrupted Caster (UA Defiled): Temporary HP of slot-level d6s when points become a slot. */
export function corruptedCasterTemp(c: Features, level: number, rng: Rng = Math.random): number | undefined {
  if (!c.features.some((f) => f.name === 'Corrupted Caster')) return undefined;
  return Array.from({ length: level }, () => rollDie(6, rng)).reduce((a, b) => a + b, 0);
}

// ---- Strength of the Grave, Defile and Empower ----

/**
 * Strength of the Grave: a CHA save (CON in the first playtest) against 5 + the damage. Success: 1 HP
 * (Ravenloft: CHA modifier + Sorcerer level). The feature's use is spent on a success when it has one.
 */
export function strengthOfTheGrave(c: Character, f: Feature, damage: number, total: number): { character: Character; success: boolean; dc: number; hp: number } {
  const dc = 5 + Math.max(0, damage);
  const success = total >= dc;
  if (!success) return { character: c, success, dc, hp: c.hp.current };
  const hp = /CHA modifier \+ Sorcerer level/i.test(f.description) ? Math.max(1, cha(c) + sorcererLevel(c)) : 1;
  const features = f.uses ? c.features.map((x) => (x.id === f.id ? { ...x, uses: { ...f.uses!, used: Math.min(f.uses!.max, f.uses!.used + 1) } } : x)) : c.features;
  return { character: { ...c, features, hp: { ...c.hp, current: Math.max(c.hp.current, hp) }, deathSaves: { successes: 0, failures: 0 }, updatedAt: Date.now() }, success, dc, hp };
}

/** The save Strength of the Grave uses. */
export const graveAbility = (f: Pick<Feature, 'description'>): 'cha' | 'con' => (/make a CON save/i.test(f.description) ? 'con' : 'cha');

/** Defile and Empower: Hit Point Dice you may spend for a slot of this level (half, round up, min 1). */
export const defileDice = (slotLevel: number): number => Math.max(1, Math.ceil(slotLevel / 2));

/** Spend Hit Point Dice and roll them for damage. Undefined when there aren't enough. */
export function spendHitDiceForDamage(c: Character, count: number, rng: Rng = Math.random): { character: Character; total: number; dice: number[] } | undefined {
  const sides = c.hitDice.die;
  const left = c.level - c.hitDice.spent;
  if (count < 1 || left < count) return undefined;
  const dice = Array.from({ length: count }, () => rollDie(sides, rng));
  return { character: { ...c, hitDice: { ...c.hitDice, spent: c.hitDice.spent + count }, updatedAt: Date.now() }, total: dice.reduce((a, b) => a + b, 0), dice };
}

// ---- Reminder lines with numbers ----

/**
 * A Sorcerer's own feature (or a Mages of Strixhaven pick the Sorcerer shares): the character has
 * Sorcerer levels or a Strixhaven subclass, and the feature doesn't come from another class ("Rogue 3").
 */
function ownFeature(c: Character, f: Feature): boolean {
  if (/^(?:barbarian|bard|cleric|druid|fighter|monk|paladin|ranger|rogue|warlock|wizard|artificer)\b/i.test(f.source ?? '')) return false;
  if (/^extra attack$/i.test(f.name) && !/favored soul/i.test(f.source ?? '')) return false;
  return sorcererLevel(c) > 0 || /^(?:quandrix|prismari) feature: /i.test(f.name);
}

export interface SorcererInfo {
  key: string;
  params?: Record<string, string | number>;
}

/** Psionic Talent die (UA Psionic Soul): d6, d8 from level 5, d10 from 11, d12 from 17. */
export const psionicTalentDie = (level: number): number => (level >= 17 ? 12 : level >= 11 ? 10 : level >= 5 ? 8 : 6);

/** The talent die's size right now ('d6', or '—' once it is gone until a Long Rest). */
function talentNow(c: Character, lvl: number): string {
  const d = talentDie(c);
  if (!d) return `d${psionicTalentDie(lvl)}`;
  return d.gone ? '—' : `d${d.sides}`;
}

/**
 * Roll the tracked Psionic Talent die for Psychic Strike, Mind Over Body or Psychic Aura (+ `bonus`):
 * the Soulknife rule in rogue.ts, so its highest number shrinks the die and a 1 grows it back.
 */
export function rollSorcererTalent(c: Character, bonus = 0, rng?: Rng) {
  const r = rollTalent(c, rng);
  return r ? { ...r, total: r.roll + bonus } : undefined;
}

/** Lines worked out from the character for a Sorcerer feature (keys of `sorcerer.info`). */
export function sorcererInfo(c: Character, f: Feature): SorcererInfo[] {
  if (!ownFeature(c, f)) return [];
  const key = sorcererKey(f.name);
  const lvl = sorcererLevel(c) || c.level;
  const dc = spellSaveDC(c) ?? 8 + pbOf(c) + cha(c);
  const chaMin1 = Math.max(1, cha(c));
  const half = Math.floor(lvl / 2);
  const one = (k: string, params?: SorcererInfo['params']): SorcererInfo[] => [{ key: k, params }];
  switch (key) {
    case 'telepathic-speech':
      return one('telepathy', { minutes: lvl, miles: chaMin1 });
    case 'psionic-sorcery':
      return one('psionicSorcery');
    case 'bastion-of-law':
    case 'bulwark-of-law':
      return one('bastion');
    case 'controlled-chaos':
      return one('controlledChaos');
    case 'tamed-surge':
      return one('tamedSurge');
    case 'spellfire-burst':
    case 'honed-spellfire': {
      const honed = !!sorcererFeature(c, 'Honed Spellfire');
      return one('spellfire', { temp: `1d4 + ${cha(c) + (honed ? lvl : 0)}`, fire: honed ? '1d8' : '1d4' });
    }
    case 'visage-of-the-ancestor':
    case 'ancestors-ward':
    case 'withering-aura':
    case 'abyssal-rupture':
      return one('whileInnate');
    case 'ancestral-majesty':
      return one('majesty', { dc });
    case 'superior-spell-disruption':
      return one('disruption');
    case 'steady-spellcaster':
      return one('steady');
    case 'defile-and-empower':
      return one('defile');
    case 'corrupted-caster':
      return one('corrupted', { damage: Math.max(0, cha(c)) });
    case 'superior-defiler':
      return one('superiorDefiler');
    case 'abyssal-realm':
    case 'abyssal-conduit':
      return one('abyssal', { dc });
    case 'faerzress-zone':
    case 'immunity-to-faerzress':
      return one('faerzress');
    case 'eyes-of-the-dark':
    case 'shadow-walk':
      return one('shadow');
    case 'strength-of-the-grave':
      return one('grave');
    case 'dragon-ancestor':
    case 'elemental-affinity':
      return one('affinity', { cha: cha(c) });
    case 'spell-bombardment':
      return one('bombardment');
    case 'empowered-healing':
      return one('empoweredHealing');
    case 'tempestuous-magic':
      return one('tempestuous');
    case 'heart-of-the-storm':
      return one('stormHeart', { damage: half });
    case 'storm-guide':
      return one('stormGuide');
    case 'storms-fury':
      return one('stormFury', { damage: lvl, dc });
    case 'heart-of-fire':
      return one('fireHeart', { damage: Math.max(1, half) });
    case 'pyromancers-fury':
      return one('fireFury', { damage: lvl });
    case 'fire-in-the-veins':
    case 'fiery-soul':
      return one('fireIgnores');
    case 'nourishing-fire':
      return one('nourishing', { amount: `${cha(c)}` });
    case 'ignite':
      return one('ignite');
    case 'psionic-talent':
    case 'psychic-strike':
      return one('talent', { die: talentNow(c, lvl) });
    case 'psychic-aura':
      return one('aura', { die: talentNow(c, lvl), cha: cha(c) });
    case 'stones-edge':
      return one('stoneEdge', { damage: half });
    case 'stone-aegis':
    case 'earth-masters-aegis':
      return one('aegis', { reduce: 2 + Math.floor(lvl / 4), dice: `${lvl >= 17 ? 3 : lvl >= 11 ? 2 : 1}d10`, count: sorcererFeature(c, "Earth Master's Aegis") ? 3 : 1 });
    case 'stones-durability':
      return one('stoneSkin', { ac: 13 + abilityModifier(c.abilities.con) });
    case 'curse-of-the-sea':
      return one('seaCurse', { damage: cha(c) });
    case 'shifting-form':
      return one('shifting');
    case 'moon-fire':
      return one('moonFire');
    case 'soul-of-lost-ostoria':
    case 'mark-of-the-ordning':
      return one('ordning');
    case 'power-of-the-chosen':
      return one('chosenHeal', { amount: chaMin1 });
    case 'chosen-of-the-gods':
      return one('chosen');
    case 'arcane-apotheosis':
      return one('apotheosis');
    case 'sorcery-incarnate':
      return one('incarnate');
    case 'sorcerous-versatility':
      return one('versatility');
    case 'form-of-the-phoenix':
      return one('phoenix');
    case 'extra-attack':
      return one('extraAttack');
    case 'sorcerous-restoration':
      // 2014: no uses of its own; 4 points come back on each Short Rest (Font of Magic).
      return f.uses ? [] : one('restoration2014');
    case 'functions-of-probability':
      return one('probability', { dc });
    case 'focused-expression':
      return one('focused');
    case 'velocity-shift':
    case 'null-equation':
      return one('quandrix', { dc });
    default:
      return [];
  }
}

/** Dice a Sorcerer feature rolls with a button of its own (Psionic Talent die, Bastion of Law's d8…). */
export function sorcererDice(c: Character, f: Feature): { dice: string; label: string; talent?: number }[] {
  if (!ownFeature(c, f)) return [];
  const key = sorcererKey(f.name);
  const lvl = sorcererLevel(c) || c.level;
  const honed = !!sorcererFeature(c, 'Honed Spellfire');
  switch (key) {
    case 'bastion-of-law':
    case 'bulwark-of-law':
      return f.roll ? [] : [{ dice: '1d8', label: 'ward' }];
    case 'spellfire-burst':
      return [
        { dice: `1d4+${cha(c) + (honed ? lvl : 0)}`, label: 'temp' },
        { dice: honed ? '1d8' : '1d4', label: 'fire' },
      ];
    // Psionic Talent's own roll button comes from the Soulknife code (rogue.ts rollTalent); these roll
    // the same tracked die, so a maximum shrinks it and a 1 grows it back.
    case 'psychic-strike':
    case 'mind-over-body':
      return talentDie(c) ? [{ dice: talentNow(c, lvl).replace(/^d/, '1d'), label: 'talent', talent: 0 }] : [{ dice: `1d${psionicTalentDie(lvl)}`, label: 'talent' }];
    case 'psychic-aura':
      return talentDie(c) ? [{ dice: `${talentNow(c, lvl).replace(/^d/, '1d')}+${cha(c)}`, label: 'psychic', talent: cha(c) }] : [{ dice: `1d${psionicTalentDie(lvl)}+${cha(c)}`, label: 'psychic' }];
    case 'focused-expression':
    case 'functions-of-probability':
      return [{ dice: '1d6', label: 'd6' }];
    case 'abyssal-rupture':
      return f.roll ? [{ dice: '1d4', label: 'psychic' }] : [];
    // Stone Aegis: the Force damage of the Reaction's melee attack.
    case 'stone-aegis':
      return [{ dice: `${lvl >= 17 ? 3 : lvl >= 11 ? 2 : 1}d10`, label: 'force' }];
    default:
      return [];
  }
}

/** Features whose Use button only announces the action (a teleport, a link, a Reaction with no cost of its own). */
const ANNOUNCE = new Set(['telepathic-speech', 'shadow-walk', 'storms-fury', 'pyromancers-fury', 'ignite', 'stone-aegis', 'velocity-shift', 'null-equation', 'abyssal-realm', 'moon-fire', 'curse-of-the-sea']);
export const announcesUse = (c: Character, f: Feature): boolean => !f.uses && !f.cost && ownFeature(c, f) && ANNOUNCE.has(sorcererKey(f.name));

/** What the Use button reports beside "used" (keys of `sorcerer.used`): Shadow Walk's teleport, Stone Aegis' reduction. */
export function announceLine(c: Character, f: Feature): SorcererInfo | undefined {
  const lvl = sorcererLevel(c) || c.level;
  switch (sorcererKey(f.name)) {
    case 'shadow-walk':
      return { key: 'shadowWalk', params: { feet: 120 } };
    case 'stone-aegis':
      return { key: 'stoneAegis', params: { reduce: 2 + Math.floor(lvl / 4) } };
    default:
      return undefined;
  }
}

// ---- Tamed Surge (2024 Wild Magic 18): pick a surge row instead of rolling ----

/** Rows Tamed Surge can pick: every row of the surge table but the last. */
export const TAMED_SURGE_ROWS = WILD_MAGIC_SURGE.slice(0, -1).map(([from], i) => ({ index: i, ...surgeRow(from) }));

/** The first dice a surge row rolls ("1d4: 1 Modron…"), if any. */
export const surgeRowDice = (text: string): string | undefined => /\b(\d+d\d+)\b/.exec(text)?.[1];

/** Tamed Surge used: its once-per-Long-Rest use spent. Undefined when it is spent already or the row is the last. */
export function spendTamedSurge(c: Character, f: Feature, index: number): Character | undefined {
  const own = c.features.find((x) => x.id === f.id);
  if (!own?.uses || own.uses.used >= own.uses.max || !TAMED_SURGE_ROWS[index]) return undefined;
  return { ...c, features: c.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: x.uses.used + 1 } } : x)), updatedAt: Date.now() };
}

/** Features whose Use button lives in the Sorcerer controls: Sorcery Incarnate's 2 points switch Innate Sorcery on. */
export const sorcererOwnsUse = (f: Pick<Feature, 'name' | 'source'>): boolean =>
  /^(?:sorcery incarnate|tamed surge)$/i.test(f.name) || (/^psionic talent$/i.test(f.name) && /^psionic soul/i.test(f.source ?? ''));
