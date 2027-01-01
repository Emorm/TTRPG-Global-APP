/**
 * Barbarian rules the content can't say by itself (2024 and 2014, with the paths of the extended
 * books and playtests). Pure functions.
 *
 * In brief:
 * - Rage: Resistance to Bludgeoning, Piercing and Slashing, Advantage on STR checks and saves, and the
 *   Rage Damage bonus (2 / 3 at level 9 / 4 at 16) on STR attacks: any weapon or Unarmed Strike in 2024,
 *   melee weapons only in 2014. Starting it ends Concentration (no spells while raging, see casting.ts);
 *   it can't start in Heavy armor, and an Incapacitating condition ends it (2024; Unconscious only with
 *   Persistent Rage, and in 2014).
 * - What the path adds while raging: Vitality of the Tree's Temporary HP (they vanish with the Rage),
 *   Mindless Rage (Charmed and Frightened end), Resistances (Totem Spirit: Bear, Primordial Bond,
 *   Radiant Rage, Otherworldly Anguish), Elk's Speed, Giant's Havoc (Large). Choices made each time you
 *   rage (Rage of the Wilds, Power of the Wilds, Storm Aura, Form of the Beast, the 2014 Frenzy) are
 *   picked on the Rage and rebuild it.
 * - Reckless Attack: Advantage on STR attacks (2014: STR melee weapon attacks); Reckless Abandon's
 *   Temporary HP while raging.
 * - Brutal Strike (2024): roll without Advantage, one die (two at 17) and one effect (two different at 17).
 *   Brutal Critical (2014): extra weapon dice on a melee Critical Hit.
 * - Relentless Rage: a CON save, DC 10 and +5 each later use until a rest; success leaves you at twice
 *   your Barbarian level (2014: 1 HP).
 * - Primal Knowledge (2024): while raging, five skills may be rolled as STR checks.
 * - Indomitable Might: a STR check (2024: or STR save) totals at least your STR score.
 * - Wild Surge: the d8 table read from the feature's text (Controlled Surge rolls twice).
 */
import { abilityModifier } from './abilities';
import type { EffectBody, EffectNote } from './effects';
import type { Ability, ActiveEffect, Attack, Character, Condition, DamageType, Feature, Skill } from './types';

type Features = Pick<Character, 'features'>;

/** The character's Barbarian level (2024 or 2014 Barbarian); the whole level for a single-class Barbarian. */
export function barbarianLevel(c: Pick<Character, 'classes' | 'className' | 'level'>): number {
  if (c.classes?.length) return c.classes.filter((x) => /^barbarian/.test(x.classId)).reduce((n, x) => n + x.level, 0);
  return /barbarian/i.test(c.className ?? '') ? c.level : 0;
}

/** Rage Damage by Barbarian level (the same in 2014 and 2024). */
export const rageDamageBonus = (level: number): number => (level >= 16 ? 4 : level >= 9 ? 3 : 2);

const feature = (c: Features, name: string): Feature | undefined => c.features.find((f) => f.name === name);
const has = (c: Features, name: string): boolean => c.features.some((f) => f.name === name);
const is2014 = (f: Pick<Feature, 'name' | 'source'> | undefined): boolean => !!f && /\(2014\)/.test(`${f.name} ${f.source}`);

/** An effect that is a Barbarian's Rage (not Rage of the Gods or another feature that starts with the word). */
export const isRageEffect = (e: Pick<ActiveEffect, 'id' | 'name'>): boolean => /^rage(?: \(2014\))?$/i.test(e.name) && e.id.startsWith('feature:');

/** The Rage effect, when the character is raging. */
export const rageEffect = (c: Pick<Character, 'effects'>): ActiveEffect | undefined => (c.effects ?? []).find(isRageEffect);

export const isRaging = (c: Pick<Character, 'effects'>): boolean => !!rageEffect(c);

// ---- Choices made each time you rage ----

/** Groups of choices made on entering a Rage, and the feature that offers each. */
export type RageGroup = 'wilds' | 'power' | 'storm' | 'beast' | 'frenzy' | 'size';

const RAGE_GROUPS: { group: RageGroup; feature: RegExp; options: string[]; text?: RegExp; legacy?: boolean }[] = [
  // Path of the Wild Heart (2024).
  { group: 'wilds', feature: /^Rage of the Wilds$/, options: ['bear', 'eagle', 'wolf'] },
  { group: 'power', feature: /^Power of the Wilds$/, options: ['falcon', 'lion', 'ram'] },
  // Path of the Storm Herald (playtest): the aura is picked each time you rage. The 2014 path picks it when built.
  { group: 'storm', feature: /^Storm Aura$/, options: ['desert', 'sea', 'tundra'], text: /\bWhen you start a Rage, pick Desert, Sea or Tundra\b/ },
  // Path of the Beast (2014 and the playtest): a natural weapon for this Rage.
  { group: 'beast', feature: /^Form of the Beast$/, options: ['bite', 'claws', 'tail'] },
  // Path of the Berserker (2014): a frenzy costs a level of Exhaustion when the Rage ends.
  { group: 'frenzy', feature: /^Frenzy$/, options: ['frenzy'], legacy: true },
  // Demiurgic Colossus (Path of the Giant 14): Large or Huge.
  { group: 'size', feature: /^Demiurgic Colossus$/, options: ['large', 'huge'] },
];

export interface RageChoice {
  group: RageGroup;
  options: string[];
}

/** The choices this character makes on entering a Rage. */
export function rageChoices(c: Features): RageChoice[] {
  return RAGE_GROUPS.filter((g) =>
    c.features.some((f) => g.feature.test(f.name) && (!g.text || g.text.test(f.description ?? '')) && (g.legacy === undefined || g.legacy === is2014(f))),
  ).map(({ group, options }) => ({ group, options }));
}

/** The option picked in a group for the current Rage. */
export const rageOption = (e: Pick<ActiveEffect, 'options'> | undefined, group: RageGroup): string | undefined =>
  e?.options?.find((o) => o.startsWith(`${group}:`))?.slice(group.length + 1);

/** Every damage type but Force, Necrotic, Psychic and Radiant (Rage of the Wilds: Bear). */
const BEAR_2024: DamageType[] = ['acid', 'bludgeoning', 'cold', 'fire', 'lightning', 'piercing', 'poison', 'slashing', 'thunder'];
/** Every damage type but Psychic (Totem Spirit: Bear, 2014). */
const BEAR_2014: DamageType[] = [...BEAR_2024, 'force', 'necrotic', 'radiant'];

/** Rage's numbers for this character, with the path's additions and the options picked for this Rage. */
export function rageBody(c: Character, legacy: boolean, options: string[] = []): EffectBody {
  const level = barbarianLevel(c) || c.level;
  const pick = (group: RageGroup) => rageOption({ options }, group);
  const resist = new Set<DamageType>(['bludgeoning', 'piercing', 'slashing']);
  const notes: EffectNote[] = ['rageAdvantage'];
  const mods: EffectBody['mods'] = [
    // 2024: any attack using Strength, with a weapon or an Unarmed Strike. 2014: Strength melee weapon attacks.
    { target: 'damage', value: rageDamageBonus(level), ability: 'str', ...(legacy ? { weapon: 'melee' as const } : {}) },
    { target: 'check', value: 0, ability: 'str', advantage: true },
    { target: 'save', value: 0, ability: 'str', advantage: true },
  ];
  const persistent = feature(c, 'Persistent Rage');
  notes.push(persistent ? (legacy || is2014(persistent) ? 'ragePersistent2014' : 'ragePersistent') : legacy ? 'rageLasts2014' : 'rageExtend');
  if (has(c, 'Instinctive Pounce')) notes.push('instinctivePounce');
  if (c.features.some((f) => f.name === 'Primal Knowledge' && PRIMAL_KNOWLEDGE_TEXT.test(f.description ?? ''))) notes.push('primalKnowledge');
  if (has(c, 'Mindless Rage')) notes.push('mindlessRage');
  const out: EffectBody = { mods, notes };

  // Vitality of the Tree (World Tree 3): Temporary HP equal to the Barbarian level, gone when the Rage ends.
  if (c.features.some((f) => f.name === 'Vitality of the Tree' && /Temporary Hit Points equal to your Barbarian level/i.test(f.description ?? ''))) {
    out.tempHp = level;
    out.tempHpEnds = true;
  }
  // Resistances while raging.
  if (has(c, 'Totem Spirit: Bear')) BEAR_2014.forEach((x) => resist.add(x));
  if (has(c, 'Primordial Bond')) (['cold', 'fire', 'lightning'] as const).forEach((x) => resist.add(x));
  if (c.features.some((f) => f.name === 'Radiant Rage' && /Resistance to Radiant/i.test(f.description ?? ''))) resist.add('radiant');
  if (c.features.some((f) => f.name === 'Otherworldly Anguish' && /Resistance to Cold and Necrotic/i.test(f.description ?? ''))) (['cold', 'necrotic'] as const).forEach((x) => resist.add(x));
  // Totem Spirit (2014): Elk's Speed, Eagle's and Tiger's reminders; Wolf helps allies like the 2024 Wolf.
  if (has(c, 'Totem Spirit: Elk')) mods.push({ target: 'speed', value: 15, when: 'noHeavyArmor' });
  if (has(c, 'Totem Spirit: Eagle')) notes.push('totemEagle');
  if (has(c, 'Totem Spirit: Tiger')) notes.push('totemTiger');
  if (has(c, 'Totem Spirit: Wolf')) notes.push('wildsWolf');
  if (has(c, 'Totemic Attunement: Eagle')) notes.push('totemFly');
  if (has(c, 'Totemic Attunement: Bear')) notes.push('powerLion');
  // Giant's Havoc (Path of the Giant 3): Large, reach +5 ft; Demiurgic Colossus: Large or Huge, reach +10 ft.
  if (has(c, "Giant's Havoc")) {
    const colossus = has(c, 'Demiurgic Colossus');
    out.size = colossus && pick('size') === 'huge' ? 'Huge' : 'Large';
    notes.push(colossus ? 'giantReach10' : 'giantReach5');
  }

  // Picked for this Rage.
  const wilds = pick('wilds');
  if (wilds === 'bear') BEAR_2024.forEach((x) => resist.add(x));
  if (wilds === 'eagle') notes.push('wildsEagle');
  if (wilds === 'wolf') notes.push('wildsWolf');
  const power = pick('power');
  if (power === 'falcon') notes.push('powerFalcon');
  if (power === 'lion') notes.push('powerLion');
  if (power === 'ram') notes.push('powerRam');
  // Storm Soul (playtest): the Resistance of the aura picked last.
  const storm = pick('storm');
  if (storm && c.features.some((f) => f.name === 'Storm Soul' && /last aura/i.test(f.description ?? ''))) resist.add(storm === 'desert' ? 'fire' : storm === 'sea' ? 'lightning' : 'cold');
  const beast = pick('beast');
  if (beast) notes.push(beast === 'bite' ? 'beastBite' : beast === 'claws' ? 'beastClaws' : 'beastTail');
  if (pick('frenzy')) notes.push('frenzy2014');

  out.resistances = [...resist];
  if (options.length) out.options = options;
  return out;
}

/** Pick (or clear, with `undefined`) an option of the current Rage; the Rage is rebuilt with it. */
export function setRageOption(c: Character, group: RageGroup, option: string | undefined): Character {
  const e = rageEffect(c);
  if (!e) return c;
  const options = [...(e.options ?? []).filter((o) => !o.startsWith(`${group}:`)), ...(option ? [`${group}:${option}`] : [])];
  const legacy = /\(2014\)/.test(e.name) || (e.mods ?? []).some((m) => m.target === 'damage' && m.weapon === 'melee');
  // The Temporary HP were given when it started; a new pick gives none.
  const body = { ...rageBody(c, legacy, options), tempHp: e.tempHp };
  const next: ActiveEffect = { id: e.id, name: e.name, source: e.source, ...body };
  return { ...c, effects: (c.effects ?? []).map((x) => (x === e ? next : x)), updatedAt: Date.now() };
}

// ---- Starting and ending a Rage ----

/** Rage can't start in Heavy armor. */
export function rageBlocked(c: Pick<Character, 'itemEffects'>, f: Pick<Feature, 'name'>): boolean {
  return /^rage$/i.test(f.name) && c.itemEffects?.armor === 'heavy';
}

/**
 * What entering a Rage does beyond its numbers: Concentration ends (no spells while raging), and with
 * Mindless Rage (2024) Charmed and Frightened end. Called by startEffect for a Rage.
 */
export function onRageStart(c: Character): Character {
  let next = c.concentration ? { ...c, concentration: undefined } : c;
  const mindless = feature(c, 'Mindless Rage');
  if (mindless && !is2014(mindless) && /\bthat condition ends\b/i.test(mindless.description ?? '')) {
    const conditions = next.conditions.filter((x) => x !== 'charmed' && x !== 'frightened');
    if (conditions.length !== next.conditions.length) next = { ...next, conditions };
  }
  return next;
}

/**
 * What ending an effect leaves behind: Temporary HP it gave that vanish with it (Vitality of the Tree),
 * and the 2014 Frenzy's level of Exhaustion. Called by endEffect.
 */
export function afterEffectEnds(c: Character, e: ActiveEffect): Character {
  let next = c;
  // Temporary HP don't add up: at or below what it gave, what is left is its own.
  if (e.tempHpEnds && e.tempHp && next.hp.temp > 0 && next.hp.temp <= e.tempHp) next = { ...next, hp: { ...next.hp, temp: 0 } };
  if (isRageEffect(e) && rageOption(e, 'frenzy') && !next.defenses?.exhaustionImmune) next = { ...next, exhaustion: Math.min(6, next.exhaustion + 1) };
  return next;
}

/** End the Rage (with what its end leaves behind); unchanged when not raging. */
export function endRage(c: Character): Character {
  const e = rageEffect(c);
  if (!e) return c;
  const rest = (c.effects ?? []).filter((x) => x !== e);
  return { ...afterEffectEnds({ ...c, effects: rest.length ? rest : undefined }, e), updatedAt: Date.now() };
}

const INCAPACITATING: Condition[] = ['incapacitated', 'paralyzed', 'petrified', 'stunned', 'unconscious'];

/**
 * Whether gaining this condition ends the Rage: any Incapacitating one in 2024; only Unconscious with
 * the 2024 Persistent Rage, and in 2014.
 */
export function conditionEndsRage(c: Character, condition: Condition): boolean {
  const e = rageEffect(c);
  if (!e) return false;
  const legacy = /\(2014\)/.test(e.name) || (e.mods ?? []).some((m) => m.target === 'damage' && m.weapon === 'melee');
  if (legacy || has(c, 'Persistent Rage')) return condition === 'unconscious';
  return INCAPACITATING.includes(condition);
}

// ---- Reckless Attack ----

/** Reckless Attack: Advantage on STR attacks (2014: STR melee weapon attacks); Reckless Abandon's Temporary HP while raging. */
export function recklessBody(c: Character, legacy: boolean): EffectBody {
  const abandon = has(c, 'Reckless Abandon') && isRaging(c);
  return {
    mods: [{ target: 'attack', value: 0, ability: 'str', advantage: true, ...(legacy ? { weapon: 'melee' as const } : {}) }],
    notes: ['recklessAgainst'],
    ...(abandon ? { tempHp: Math.max(1, abilityModifier(c.abilities.con)) } : {}),
  };
}

// ---- Brutal Strike (2024) and Brutal Critical (2014) ----

export type BrutalEffect = 'forceful' | 'hamstring' | 'staggering' | 'sundering' | 'toxic' | 'radiantInfection';

export interface BrutalStrike {
  featureId: string;
  /** Effects it can cause. */
  effects: BrutalEffect[];
  /** How many different effects one Brutal Strike causes (two with Improved Brutal Strike at 17). */
  count: number;
}

/** Brutal Strike's effects and how many apply; undefined without the feature. */
export function brutalStrikeInfo(c: Features): BrutalStrike | undefined {
  const f = c.features.find((x) => x.name === 'Brutal Strike' && x.roll?.onHit);
  if (!f) return undefined;
  const improved = c.features.filter((x) => x.name === 'Improved Brutal Strike');
  const effects: BrutalEffect[] = ['forceful', 'hamstring'];
  if (improved.some((x) => /Staggering Blow/.test(x.description ?? ''))) effects.push('staggering', 'sundering');
  if (c.features.some((x) => x.name === 'Infectious Irradiance' && /Toxic Blow/.test(x.description ?? ''))) effects.push('toxic');
  if (c.features.some((x) => x.name === 'Infectious Unlight' && /Radiant Infection/.test(x.description ?? ''))) effects.push('radiantInfection');
  const count = improved.some((x) => /two different/i.test(x.description ?? '')) ? 2 : 1;
  return { featureId: f.id, effects, count };
}

/**
 * Brutal Strike can be used on this attack now: Reckless Attack is on and the row rolls with its
 * Advantage (a STR attack) and without Disadvantage. The attack is then rolled without Advantage.
 */
export function canBrutalStrike(c: Pick<Character, 'features' | 'effects'>, attack: Pick<Attack, 'advantage' | 'disadvantage'>): BrutalStrike | undefined {
  const info = brutalStrikeInfo(c);
  const reckless = (c.effects ?? []).some((e) => /^reckless attack(?: \(2014\))?$/i.test(e.name));
  return info && reckless && attack.advantage && !attack.disadvantage?.length ? info : undefined;
}

/**
 * Brutal Critical (2014, level 9): one more weapon damage die on a melee Critical Hit, two at 13,
 * three at 17. The dice ('2d12'), or undefined for ranged rows and characters without it.
 */
export function brutalCriticalDice(c: Pick<Character, 'features' | 'classes' | 'className' | 'level'>, attack: Pick<Attack, 'damage' | 'notes'>): string | undefined {
  if (!has(c, 'Brutal Critical') || /Ammunition/i.test(attack.notes ?? '')) return undefined;
  const level = barbarianLevel(c) || c.level;
  const count = level >= 17 ? 3 : level >= 13 ? 2 : level >= 9 ? 1 : 0;
  const die = /\d+d(\d+)/.exec(attack.damage)?.[1];
  return count && die ? `${count}d${die}` : undefined;
}

// ---- Relentless Rage ----

/** Relentless Rage's DC now: 10, +5 for each use since the last rest. */
export const relentlessRageDc = (c: Pick<Character, 'relentlessRage'>): number => 10 + 5 * (c.relentlessRage ?? 0);

/** Relentless Rage can be used: at 0 Hit Points, raging, and not dead. */
export const canRelentlessRage = (c: Character): boolean => has(c, 'Relentless Rage') && isRaging(c) && c.hp.current === 0 && c.deathSaves.failures < 3;

/** Hit Points on a success: twice the Barbarian level (2024), or 1 (2014). */
export function relentlessRageHp(c: Character): number {
  const f = feature(c, 'Relentless Rage');
  return f && /twice your Barbarian level/i.test(f.description ?? '') ? 2 * (barbarianLevel(c) || c.level) : 1;
}

/**
 * Settle Relentless Rage with the CON save's total: on a success Hit Points come back (Unconscious
 * and death saves end); on a failure the Rage ends with you down. Each use raises the next DC by 5.
 */
export function applyRelentlessRage(c: Character, total: number): { character: Character; success: boolean; dc: number; hp: number } {
  const dc = relentlessRageDc(c);
  const hp = relentlessRageHp(c);
  const success = total >= dc;
  const counted = { ...c, relentlessRage: (c.relentlessRage ?? 0) + 1, updatedAt: Date.now() };
  if (!success) return { character: has(c, 'Rage Beyond Death') ? counted : endRage(counted), success, dc, hp };
  return {
    character: { ...counted, hp: { ...c.hp, current: Math.min(c.hp.max, hp) }, conditions: c.conditions.filter((x) => x !== 'unconscious'), deathSaves: { successes: 0, failures: 0 } },
    success,
    dc,
    hp,
  };
}

// ---- Primal Knowledge and Indomitable Might ----

const PRIMAL_KNOWLEDGE_TEXT = /\bas Strength checks\b/i;
const PRIMAL_SKILLS: Skill[] = ['acrobatics', 'intimidation', 'perception', 'stealth', 'survival'];

/**
 * Primal Knowledge (2024): while raging, Acrobatics, Intimidation, Perception, Stealth and Survival
 * checks can be Strength checks (and so get the Rage's Advantage). 'str' when that is at least as good
 * as the skill's own ability; undefined otherwise.
 */
export function rageSkillAbility(c: Pick<Character, 'features' | 'effects' | 'abilities'>, skill: Skill, own: Ability): Ability | undefined {
  if (!PRIMAL_SKILLS.includes(skill) || !isRaging(c)) return undefined;
  if (!c.features.some((f) => f.name === 'Primal Knowledge' && PRIMAL_KNOWLEDGE_TEXT.test(f.description ?? ''))) return undefined;
  return abilityModifier(c.abilities.str) >= abilityModifier(c.abilities[own]) ? 'str' : undefined;
}

/**
 * Indomitable Might: a STR check (2024: or STR saving throw) totals at least the STR score. The lowest
 * d20 that counts for this modifier, or undefined.
 */
export function indomitableMinD20(c: Pick<Character, 'features' | 'abilities'>, kind: 'check' | 'save', ability: Ability, modifier: number): number | undefined {
  if (ability !== 'str') return undefined;
  const f = feature(c, 'Indomitable Might');
  if (!f || (kind === 'save' && !/saving throw/i.test(f.description ?? ''))) return undefined;
  const min = Math.min(20, c.abilities.str - modifier);
  return min > 1 ? min : undefined;
}

// ---- Wild Surge ----

/** The Wild Surge table's line for a d8 roll, read from the feature's text ("3: a spirit appears…"). */
export function wildSurgeLine(f: Pick<Feature, 'description'>, n: number): string | undefined {
  const text = f.description ?? '';
  const m = new RegExp(`(?:^|[\\s.])${n}: (.*?)(?=\\s[1-8]: |$)`).exec(text);
  return m?.[1].trim();
}

/** Wild Surge rolls twice with Controlled Surge (pick either). */
export const wildSurgeRolls = (c: Features): number => (has(c, 'Controlled Surge') ? 2 : 1);

/** Wild Surge: the feature whose table the sheet rolls on. */
export const isWildSurge = (f: Pick<Feature, 'name' | 'description'>): boolean => f.name === 'Wild Surge' && /\b1: .*\b8: /.test(f.description ?? '');

// ---- Effects by feature key ----

/** Effects of Barbarian features, by effect key (the feature's name made into a key). */
export const BARBARIAN_EFFECTS: Record<string, (x: { legacy: boolean; c: Character }) => EffectBody | undefined> = {
  rage: ({ c, legacy }) => rageBody(c, legacy),
  'reckless-attack': ({ c, legacy }) => recklessBody(c, legacy),
  // Path of the Zealot 14: a divine form for 1 minute (its own use).
  'rage-of-the-gods': () => ({ resistances: ['necrotic', 'psychic', 'radiant'], notes: ['rageOfTheGods'] }),
  // Path of Lament 14 (playtest): Undead for 1 minute.
  'sorrow-form': () => ({ notes: ['sorrowForm'] }),
};
