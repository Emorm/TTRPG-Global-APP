/**
 * Ranger rules the content can't say by itself (2024, 2014 with Tasha's options, the Remastered
 * optional features by Sax, and the subclasses of the extended books). Pure functions.
 *
 * In brief:
 * - Hunter's Mark is on when you concentrate on it or its effect runs (a Favored Enemy (Remastered)
 *   cast without Concentration). Its die is a d10 with Foe Slayer (2024) or Master of the Hunt.
 * - Relentless Hunter (2024 Ranger 13): taking damage asks for no Concentration save on Hunter's Mark.
 * - Short Rest: Tireless (every version) lowers Exhaustion by 1; Tireless (Remastered) also gives
 *   back one spent Favored Enemy use.
 * - Hunter's Rime (Winter Walker): Temporary Hit Points when you cast Hunter's Mark.
 * - Attack action reminders: Master of the Hunt's extra attack against the marked creature, Horde
 *   Breaker's extra attack against a creature next to the target.
 * - Effects: Nature's Veil and Hide in Plain Sight (Remastered) make you Invisible; Hide in Plain Sight
 *   (2014) gives +10 to Stealth; Wrath of the Wild (Hollow Warden) +1 AC (+2 from Ranger level 11);
 *   Frozen Haunt (Winter Walker) a reminder of its immunities and aura.
 */
import type { EffectBody } from './effects';
import type { Character, Feature, Spell } from './types';

/** The character's Ranger level (2024, 2014 or the 2014 playtest Ranger), or 0. */
export function rangerClassLevel(c: Pick<Character, 'classes' | 'className' | 'level'>): number {
  const own = (c.classes ?? []).filter((x) => /^ranger(?:$|-)/.test(x.classId)).reduce((n, x) => n + x.level, 0);
  return own || (/ranger/i.test(c.className ?? '') ? c.level : 0);
}

/** 'Hunter’s Mark (2014)' → 'hunters-mark'. (effects.ts has the same; not imported, it loads this file.) */
const keyOf = (name: string) =>
  name
    .replace(/\s*\(2014\)\s*$/, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const isMarkId = (id: string | undefined) => id?.replace(/-2014$/, '') === 'hunters-mark';

/** The content id of a sheet spell id, or of a spell cast from an item ('item:<item>:<spell>'). */
const contentIdOf = (c: Pick<Character, 'spells'>, id: string) => c.spells.find((x) => x.id === id)?.spellId ?? id.split(':').pop();

/** Hunter's Mark is on: you concentrate on it, or its effect runs (cast without Concentration). */
export function huntersMarkActive(c: Pick<Character, 'concentration' | 'effects' | 'spells'>): boolean {
  const conc = c.concentration?.spellId;
  if (conc && isMarkId(contentIdOf(c, conc))) return true;
  return (c.effects ?? []).some((e) => (e.spellId ? isMarkId(contentIdOf(c, e.spellId)) : false) || keyOf(e.name) === 'hunters-mark');
}

/** Foe Slayer (2024 Ranger 20) and Master of the Hunt (Remastered) make the Hunter's Mark die a d10. */
export function huntersMarkDie(c: Pick<Character, 'features'>): '1d6' | '1d10' {
  const bigger = c.features.some((f) => {
    const k = keyOf(f.name);
    return k === 'master-of-the-hunt' || (k === 'foe-slayer' && !/2014/.test(f.name + f.source) && /\bd10\b/.test(f.description ?? ''));
  });
  return bigger ? '1d10' : '1d6';
}

/** Relentless Hunter (2024): damage can't break Concentration on Hunter's Mark, so no save is asked. */
export function keepsConcentrationOnDamage(c: Pick<Character, 'concentration' | 'features' | 'spells'>): boolean {
  const conc = c.concentration?.spellId;
  if (!conc || !isMarkId(contentIdOf(c, conc))) return false;
  return c.features.some((f) => /^Relentless Hunter$/.test(f.name) && /Concentration on Hunter's Mark/i.test(f.description ?? ''));
}

/** Tireless (2024, Tasha's Deft Explorer, Remastered): a Short Rest lowers Exhaustion by 1. */
export const dropsExhaustionOnShortRest = (c: Pick<Character, 'features'>): boolean =>
  c.features.some((f) => /\bfinish a Short Rest, your Exhaustion level(?:, if any,)? drops by 1\b/i.test(f.description ?? ''));

/** Tireless (Remastered): a Short Rest gives back one spent Favored Enemy use. Unchanged otherwise. */
export function favoredEnemyAfterShortRest(c: Character): Character {
  if (!c.features.some((f) => /\bregain one spent Favored Enemy use\b/i.test(f.description ?? ''))) return c;
  const fe = c.features.find((f) => /^Favored Enemy\b/.test(f.name) && f.uses && f.uses.used > 0);
  if (!fe?.uses) return c;
  return { ...c, features: c.features.map((f) => (f === fe ? { ...fe, uses: { ...fe.uses!, used: fe.uses!.used - 1 } } : f)) };
}

/** Hunter's Rime (Winter Walker 3): casting Hunter's Mark gives Temporary Hit Points; the dice and the feature. */
export function markCastTempHp(c: Pick<Character, 'features'>, spell: Pick<Spell, 'spellId' | 'name'>): { dice: string; name: string } | undefined {
  if (!isMarkId(spell.spellId) && keyOf(spell.name) !== 'hunters-mark') return undefined;
  const f = c.features.find((x) => x.name === "Hunter's Rime" && x.roll?.kind === 'temp');
  return f?.roll && !/[{}]/.test(f.roll.dice) ? { dice: f.roll.dice, name: f.name } : undefined;
}

/** Reminders with the attack count (keys under `ranger.attackNotes`). */
export type RangerAttackNote = 'masterOfTheHunt' | 'hordeBreaker' | 'distantStrike' | 'coordinatedAttack';

export function rangerAttackNotes(c: Pick<Character, 'features'>): RangerAttackNote[] {
  const out: RangerAttackNote[] = [];
  if (c.features.some((f) => f.name === 'Master of the Hunt')) out.push('masterOfTheHunt');
  if (c.features.some((f) => /(?:^|: )Horde Breaker$/.test(f.name))) out.push('hordeBreaker');
  // Horizon Walker 11: teleport 10 ft before each attack; a third creature after attacking two.
  if (c.features.some((f) => f.name === 'Distant Strike')) out.push('distantStrike');
  // Beast Conclave (playtest) 5: the companion attacks with its Reaction.
  if (c.features.some((f) => f.name === 'Coordinated Attack')) out.push('coordinatedAttack');
  return out;
}

/** Reminders after an attack roll (keys under `ranger.afterRoll`). */
export type RangerRollNote = 'stalkersFlurry' | 'rotAndViolence';

/**
 * After an attack roll: Stalker's Flurry (2014 Gloom Stalker, playtest Deep Stalker) gives another attack
 * after a miss; Rot and Violence (Hollow Warden 11) adds Sap or Slow to a weapon hit.
 */
export function rangerAfterRoll(c: Pick<Character, 'features'>, outcome: 'crit' | 'hit' | 'miss'): RangerRollNote[] {
  const out: RangerRollNote[] = [];
  if (outcome === 'miss' && c.features.some((f) => f.name === "Stalker's Flurry" && /\bmiss\b/i.test(f.description ?? ''))) out.push('stalkersFlurry');
  if (outcome !== 'miss' && c.features.some((f) => f.name === 'Rot and Violence')) out.push('rotAndViolence');
  return out;
}

/** Reminders when you roll Initiative (keys under `ranger.initiative`). */
export type RangerInitiativeNote = 'dreadAmbusher' | 'dreadAmbusherAttack' | 'underdarkScout' | 'naturalExplorer';

/** Your first turn of a combat: Dread Ambusher's Speed (2014: and an extra attack), Underdark Scout, the playtest Natural Explorer. */
export function rangerInitiativeNotes(c: Pick<Character, 'features'>): RangerInitiativeNote[] {
  const out: RangerInitiativeNote[] = [];
  const da = c.features.find((f) => /^Dread Ambusher\b/.test(f.name));
  if (da) out.push(/extra weapon attack/i.test(da.description ?? '') ? 'dreadAmbusherAttack' : 'dreadAmbusher');
  if (c.features.some((f) => f.name === 'Underdark Scout')) out.push('underdarkScout');
  if (c.features.some((f) => f.name === 'Natural Explorer' && /first turn of a combat you have Advantage/i.test(f.description ?? ''))) out.push('naturalExplorer');
  return out;
}

/** Share Spells (Beast Master 15, both editions): a spell that targets only you can also affect your beast. */
export function sharesSpell(c: Pick<Character, 'features'>, spell: Pick<Spell, 'range'>): boolean {
  return /^self\b/i.test(spell.range ?? '') && c.features.some((f) => f.name === 'Share Spells');
}

export type MarkNote = 'huntersLore' | 'skulkersMark' | 'tormentMark' | 'rimeMark' | 'preciseHunter';

/** Extra reminders on your Hunter's Mark (keys of `effects.notes`). */
export function markNotes(c: Pick<Character, 'features'>): MarkNote[] {
  const has = (name: string, re?: RegExp) => c.features.some((f) => f.name === name && (!re || re.test(f.description ?? '')));
  const out: MarkNote[] = [];
  if (has("Hunter's Lore", /Hunter's Mark/)) out.push('huntersLore');
  if (has('Umbral Sight (Remastered)', /Skulker's Mark/)) out.push('skulkersMark');
  if (has('Torment')) out.push('tormentMark');
  if (has("Hunter's Rime")) out.push('rimeMark');
  // Precise Hunter (Ranger 17): Advantage on attack rolls against the marked creature.
  if (has('Precise Hunter', /Hunter's Mark/)) out.push('preciseHunter');
  return out;
}

/** Lines on your hits while Hunter's Mark is on: Superior Hunter's Prey (Hunter 11) sends its die to a second creature. */
export function markHitExtras(c: Pick<Character, 'features' | 'concentration' | 'effects' | 'spells'>): { featureId: string; name: string; dice: string; label: string }[] {
  if (!huntersMarkActive(c)) return [];
  const f = c.features.find((x) => x.name === "Superior Hunter's Prey" && /Hunter's Mark/.test(x.description ?? ''));
  return f ? [{ featureId: f.id, name: `${f.name} (another creature)`, dice: huntersMarkDie(c), label: 'Force' }] : [];
}

/** A feature's button that tells its rule with your numbers (keys under `ranger.report`); a test is rolled with it. */
export interface RangerReport {
  key: string;
  params?: Record<string, string | number>;
  /** Roll this with it: a skill or an ability check. */
  test?: { skill?: 'stealth'; ability?: 'wis' };
  /** Its numbers come from your Primal Companion (the sheet looks it up). */
  companion?: boolean;
}

/** Weapon rows ('b:weapon:<item>'; items.ts has the prefix, not imported: it loads effects.ts, which loads this file). */
const WEAPON_ROW = 'b:weapon:';

/** The weapon row with the best attack bonus, ranged or melee (Volley, Whirlwind Attack). */
const bestRow = (c: Character, ranged: boolean) =>
  c.attacks
    .filter((a) => a.id.startsWith(WEAPON_ROW) && a.id !== `${WEAPON_ROW}unarmed` && /Ammunition/i.test(a.notes ?? '') === ranged)
    .sort((a, b) => (parseInt(b.bonus, 10) || 0) - (parseInt(a.bonus, 10) || 0))[0];

const rowReport = (c: Character, ranged: boolean, key: string): RangerReport => {
  const r = bestRow(c, ranged);
  return r ? { key, params: { name: r.name, bonus: r.bonus, damage: r.damage } } : { key: 'noWeapon' };
};

const REPORTS: Record<string, (c: Character, f: Pick<Feature, 'name' | 'description' | 'source'>) => RangerReport | undefined> = {
  'reflexive-hunter': (c) => (huntersMarkActive(c) ? { key: 'reflexiveHunter', params: { die: huntersMarkDie(c) } } : { key: 'reflexiveHunterNoMark' }),
  'shadowy-dodge': (_, f) => ({ key: /teleport/i.test(f.description ?? '') ? 'shadowyDodge' : 'shadowyDodge2014' }),
  'stalkers-dodge': () => ({ key: 'shadowyDodge2014' }),
  'giant-killer': () => ({ key: 'giantKiller' }),
  'stand-against-the-tide': () => ({ key: 'standAgainstTheTide' }),
  'slayers-counter': () => ({ key: 'slayersCounter' }),
  'relentless-slayer': () => ({ key: 'relentlessSlayer', test: { ability: 'wis' } }),
  'escape-the-horde': () => ({ key: 'escapeTheHorde' }),
  evasion: () => ({ key: 'evasion' }),
  vanish: () => ({ key: 'vanish', test: { skill: 'stealth' } }),
  'fleet-of-foot': (c) => ({ key: 'fleetOfFoot', params: { speed: c.speed * 2 } }),
  'beast-masters-command': () => ({ key: 'beastMastersCommand', companion: true }),
  // The 2014 Beast Master's; the 2024 ones are on the Primal Companion's stat block.
  'exceptional-training': (_, f) => (/2014/.test(f.source) ? { key: 'exceptionalTraining2014' } : undefined),
  'bestial-fury': (_, f) => (/2014/.test(f.source) ? { key: 'bestialFury2014' } : undefined),
  volley: (c) => rowReport(c, true, 'volley'),
  'whirlwind-attack': (c) => rowReport(c, false, 'whirlwindAttack'),
  // Playtest Beast Conclave: what the companion can do.
  'animal-companion': () => ({ key: 'animalCompanion' }),
  'companions-bond': (c) => ({ key: 'companionsBond', params: { pb: Math.ceil(c.level / 4) + 1 } }),
  'beasts-defense': () => ({ key: 'beastsDefense' }),
  'storm-of-claws-and-fangs': () => ({ key: 'stormOfClawsAndFangs' }),
  'superior-beasts-defense': () => ({ key: 'superiorBeastsDefense' }),
  // Playtest Primeval Awareness: talk to beasts, sense favored enemies for a minute of Concentration.
  'primeval-awareness': (_, f) => (/convey simple ideas to a beast/i.test(f.description ?? '') ? { key: 'primevalAwarenessUa' } : undefined),
};

/** What this feature's report button says, if it has one. Option features ("Defensive Tactics: Escape the Horde") count by their own name. */
export function rangerReport(c: Character, f: Pick<Feature, 'name' | 'description' | 'source'>): RangerReport | undefined {
  const own = f.name.includes(': ') ? f.name.slice(f.name.lastIndexOf(': ') + 2) : f.name;
  return REPORTS[keyOf(own)]?.(c, f);
}

/** Invisible until your next turn: Advantage on your attack rolls, Disadvantage on those against you. */
const INVISIBLE: EffectBody = { mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['attackersDisadvantage'] };

const text = (c: Character, name: string): string => c.features.find((f) => f.name === name)?.description ?? '';

/** Effects of Ranger features, by effect key (the feature's name made into a key). */
export const RANGER_EFFECTS: Record<string, (x: { legacy: boolean; c: Character }) => EffectBody | undefined> = {
  // 2024 Ranger 14 and Tasha's (2014): Invisible until the end (2014: the start) of your next turn.
  'natures-veil': () => INVISIBLE,
  // Remastered: the official Nature's Veil renamed. 2014: camouflage, +10 to Stealth while you keep still.
  'hide-in-plain-sight': ({ c }) => (/\bInvisible\b/.test(text(c, 'Hide in Plain Sight')) ? INVISIBLE : { mods: [{ target: 'check', value: 10, skill: 'stealth' }], lasts: 'untilEnded' }),
  // Hollow Warden: +1 AC (+2 from Ranger level 11) for 1 minute, with the Unnerving Aura.
  'wrath-of-the-wild': ({ c }) => ({ mods: [{ target: 'ac', value: rangerClassLevel(c) >= 11 ? 2 : 1 }], notes: ['wrathOfTheWild'] }),
  // Winter Walker: the snow form, while Hunter's Mark lasts.
  'frozen-haunt': () => ({ notes: ['frozenHaunt'] }),
  // Hunter's Defensive Tactics, once a creature hits you: 2024 its other attacks have Disadvantage; 2014 +4 AC against it.
  'multiattack-defense': ({ c }) => multiattackDefense(c),
  'defensive-tactics-multiattack-defense': ({ c }) => multiattackDefense(c),
  // Drakewarden 7: Resistance to your drake's essence type while it is summoned.
  'bond-of-fang-and-scale': () => ({ pickResistance: ['acid', 'cold', 'fire', 'lightning', 'poison'], lasts: 'long' }),
  // Swarmkeeper 7 (Tasha's): Fly Speed 10 feet and hover for 1 minute.
  'writhing-tide': ({ c }) => (/Fly Speed of 10 feet/i.test(text(c, 'Writhing Tide')) ? { notes: ['hoverFly10'] } : undefined),
  // Swarmkeeper (playtest): the agitated swarm, 1 minute; Writhing Tide (7) adds a movement option.
  'gathered-swarm': ({ c }) =>
    /\bagitate\b/i.test(text(c, 'Gathered Swarm')) ? { notes: c.features.some((f) => f.name === 'Writhing Tide') ? ['gatheredSwarm', 'writhingTideUa'] : ['gatheredSwarm'] } : undefined,
  // Primeval Guardian (playtest): Large, reach +5 ft, Speed 5 ft, Temporary HP; more HP (7), Difficult Terrain around you (11), a healing aura (15).
  'guardian-soul': ({ c }) => guardianSoul(c),
};

function multiattackDefense(c: Character): EffectBody {
  const t = c.features.find((f) => /Multiattack Defense$/.test(f.name))?.description ?? '';
  return /\+4 AC/.test(t) ? { mods: [{ target: 'ac', value: 4 }], notes: ['multiattackDefense'] } : { notes: ['attackersDisadvantage'] };
}

function guardianSoul(c: Character): EffectBody {
  const lvl = rangerClassLevel(c) || c.level;
  const has = (n: string) => c.features.some((f) => f.name === n);
  const notes: EffectBody['notes'] = ['guardianSoul'];
  if (has('Rooted Defense')) notes.push('rootedDefense');
  if (has('Guardian Aura')) notes.push('guardianAura');
  return { size: 'Large', tempHp: Math.max(1, Math.floor(lvl / 2)), ...(has('Ancient Fortitude') ? { maxHp: 2 * lvl } : {}), notes, lasts: 'untilEnded' };
}
