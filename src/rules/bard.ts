/**
 * Bard rules the content can't say by itself (2024 and 2014, with the colleges of the extended books
 * and playtests). Pure functions.
 *
 * In brief:
 * - Bardic Inspiration: giving a die (spends a use) and rolling one an ally holds (free), with what the
 *   subclass adds when a die is given or used (Combat Inspiration, Mote of Potential, Inspired Eclipse…).
 * - Font of Inspiration (2024): a spell slot gives one use back. Superior Inspiration is an Initiative
 *   refill (resources.ts); Tandem Footwork is a reminder with the Initiative roll.
 * - Mantle of Inspiration (2024): twice the die in Temporary Hit Points for each chosen creature.
 * - Peerless Skill (2024): the use comes back when the roll still fails.
 * - Spirit tables (Spirits from Beyond, Tales from Beyond): the rolled lines, twice with Mystical Connection.
 * - Cast reminders: Beguiling Magic, Battle Magic, Words of Creation, Empowered Channeling and Spiritual
 *   Focus (the d6 is rolled), Lunar Vitality, Blessing of Moonlight.
 * - Numbers for Performance of Creation, the Dancing Item, the Lorehold statue and Bardic Versatility.
 * - Effects: Mantle of Majesty, Unbreakable Majesty, Countercharm (2014), Mantle of Whispers, Tumbling Fool.
 */
import { abilityModifier, pbOf, spellAttackBonus } from './abilities';
import { rollDie, type Rng } from './dice';
import { castOptions, spendSlot } from './spellcasting';
import type { ActiveEffect, Character, Feature, Spell } from './types';

type EffectBody = Omit<ActiveEffect, 'id' | 'name' | 'source' | 'spellId' | 'concentration'>;
type Features = Pick<Character, 'features'>;

const named = (c: Features, name: string) => c.features.find((f) => f.name === name);
const has = (c: Features, name: string) => !!named(c, name);
const left = (f: Feature) => (f.uses ? Math.max(0, f.uses.max - f.uses.used) : 0);

/** The character's Bard level (2024 or 2014 Bard), or 0. */
export function bardLevel(c: Pick<Character, 'classes' | 'className' | 'level'>): number {
  const own = (c.classes ?? []).filter((x) => x.classId === 'bard' || x.classId === 'bard-2014').reduce((n, x) => n + x.level, 0);
  return own || (/\bbard\b/i.test(c.className ?? '') ? c.level : 0);
}

/** The Bardic Inspiration feature itself (the one holding the uses). */
export const isBardicInspiration = (f: Pick<Feature, 'name' | 'uses'>): boolean => /^Bardic Inspiration(?: \(2014\))?$/.test(f.name) && !!f.uses;

export const inspirationFeature = (c: Features): Feature | undefined => c.features.find(isBardicInspiration);

/** The Bardic Inspiration die ('d8'), read from the feature's roll. */
export function bardicDie(c: Features): string | undefined {
  const m = /d(\d+)/.exec(inspirationFeature(c)?.roll?.dice ?? '');
  return m ? `d${m[1]}` : undefined;
}

/** How long a given die lasts: 1 hour (2024), 10 minutes (2014). */
export const inspirationMinutes = (c: Features): number => (/\b10 minutes\b/i.test(inspirationFeature(c)?.description ?? '') ? 10 : 60);

/** Give a Bardic Inspiration die: one use spent. Undefined with none left. */
export function giveInspiration(c: Character): Character | undefined {
  const f = inspirationFeature(c);
  if (!f?.uses || left(f) < 1) return undefined;
  return { ...c, features: c.features.map((x) => (x === f ? { ...x, uses: { ...f.uses!, used: f.uses!.used + 1 } } : x)), updatedAt: Date.now() };
}

/** Give one spent use back (Peerless Skill when the roll still fails). Unchanged when none is spent. */
export function refundInspiration(c: Character): Character {
  const f = inspirationFeature(c);
  if (!f?.uses || f.uses.used === 0) return c;
  return { ...c, features: c.features.map((x) => (x === f ? { ...x, uses: { ...f.uses!, used: f.uses!.used - 1 } } : x)), updatedAt: Date.now() };
}

/** Roll a Bardic Inspiration die (an ally using the die you gave, or a subclass feature). */
export function rollInspiration(c: Features, rng: Rng = Math.random): { die: string; roll: number } | undefined {
  const die = bardicDie(c);
  return die ? { die, roll: rollDie(Number(die.slice(1)), rng) } : undefined;
}

/** Font of Inspiration (2024): "expend a spell slot to regain one use". */
export const isFontOfInspiration = (f: Pick<Feature, 'name'>): boolean => /^Font of Inspiration(?: \(2014\))?$/.test(f.name);
export const fontRegainsWithSlot = (c: Features): boolean => c.features.some((f) => isFontOfInspiration(f) && /\bspell slot\b/i.test(f.description ?? ''));

/** Spend the lowest free spell slot to regain one Bardic Inspiration use. Undefined when none is spent or no slot is free. */
export function regainInspirationWithSlot(c: Character): { character: Character; level: number } | undefined {
  const f = inspirationFeature(c);
  if (!fontRegainsWithSlot(c) || !f?.uses || f.uses.used === 0) return undefined;
  const option = castOptions(c, 1)[0];
  const paid = option ? spendSlot(c, option) : undefined;
  if (!option || !paid) return undefined;
  return { character: refundInspiration(paid), level: option.level };
}

/** What goes with giving or using a die, by the features that add to it (keys under `bard.rider`). */
export type InspirationRider =
  | 'combatInspiration'
  | 'magicalInspiration'
  | 'unfailingInspiration'
  | 'moteOfPotential'
  | 'noteOfPotential'
  | 'inspiredEclipse'
  | 'shadowOfTheNewMoon'
  | 'spiritsInstead'
  | 'animatingCommand'
  | 'agileStrikes'
  | 'infectiousInspiration';

/** When you give a die. */
export function giveRiders(c: Features): InspirationRider[] {
  const out: InspirationRider[] = [];
  if (has(c, "Moon's Inspiration")) out.push('inspiredEclipse');
  if (has(c, "Eventide's Splendor")) out.push('shadowOfTheNewMoon');
  if (has(c, 'Spirits from Beyond')) out.push('spiritsInstead');
  if (has(c, 'Mote of Potential')) out.push('moteOfPotential');
  if (has(c, 'Note of Potential')) out.push('noteOfPotential');
  if (c.features.some((f) => f.name === 'Animating Performance' && /Bardic Inspiration/.test(f.description ?? ''))) out.push('animatingCommand');
  if (has(c, 'Dazzling Footwork')) out.push('agileStrikes');
  return out;
}

/** When the creature holding your die rolls it. */
export function usedDieRiders(c: Features): InspirationRider[] {
  const out: InspirationRider[] = [];
  if (has(c, 'Combat Inspiration')) out.push('combatInspiration');
  if (has(c, 'Magical Inspiration')) out.push('magicalInspiration');
  if (has(c, 'Unfailing Inspiration')) out.push('unfailingInspiration');
  if (has(c, 'Mote of Potential')) out.push('moteOfPotential');
  if (has(c, 'Note of Potential')) out.push('noteOfPotential');
  if (has(c, 'Infectious Inspiration')) out.push('infectiousInspiration');
  return out;
}

/** Mantle of Inspiration (2024): no fixed roll in the content, twice the die in Temporary Hit Points. */
export const isMantleOfInspiration2024 = (f: Pick<Feature, 'name' | 'roll' | 'description'>): boolean => f.name === 'Mantle of Inspiration' && !f.roll && /\btwice\b/i.test(f.description ?? '');

/** Use it: spend a Bardic Inspiration use and roll. Each of up to CHA modifier (min 1) creatures gets twice the roll. */
export function mantleOfInspiration(c: Character, rng: Rng = Math.random): { character: Character; die: string; roll: number; temp: number; creatures: number } | undefined {
  const paid = giveInspiration(c);
  const r = rollInspiration(c, rng);
  if (!paid || !r) return undefined;
  return { character: paid, ...r, temp: r.roll * 2, creatures: Math.max(1, abilityModifier(c.abilities.cha)) };
}

/** Peerless Skill (2024): "If it still fails, the use isn't expended". */
export const refundsWhenFailed = (f: Pick<Feature, 'name' | 'description'>): boolean => f.name === 'Peerless Skill' && /\bisn['’]t expended\b/i.test(f.description ?? '');

// ---- Spirit tables ----

const TABLE_LINE = /(?:^|\s)(\d{1,2}) ([A-Z][\w'’ -]*?): (.*?)(?=\s\d{1,2} [A-Z][\w'’ -]*?: |$)/g;

/** The numbered lines of a table in a feature's text ("1 Beloved: heals…"), by number. */
export function tableLines(f: Pick<Feature, 'description'>): Map<number, string> {
  const out = new Map<number, string>();
  for (const m of (f.description ?? '').matchAll(TABLE_LINE)) out.set(Number(m[1]), `${m[2]}: ${m[3].trim()}`);
  return out;
}

/** Spirits from Beyond (2024, Ravenloft) and Tales from Beyond (2014, playtest): a 12-line table. */
export const isSpiritTable = (f: Pick<Feature, 'name' | 'description'>): boolean => /^(?:Spirits|Tales) from Beyond$/.test(f.name) && tableLines(f).size >= 12;

/** Mystical Connection: roll twice and pick (2024, 2014); the playtest's lets you roll a d6 instead of spending. */
export function tableRollCount(c: Features): number {
  return c.features.some((f) => f.name === 'Mystical Connection' && /\broll twice\b/i.test(f.description ?? '')) ? 2 : 1;
}
export const freeTableDie = (c: Features): boolean => c.features.some((f) => f.name === 'Mystical Connection' && /\broll a d6\b/i.test(f.description ?? ''));

/**
 * Roll on the spirit table: spend a Bardic Inspiration use (unless `free`: the playtest's d6) and roll
 * the die (twice with Mystical Connection). Doubles let you pick any line (2024, 2014).
 */
export function rollSpiritTable(c: Character, f: Feature, free = false, rng: Rng = Math.random): { character: Character; rolls: number[]; lines: string[]; anyLine: boolean } | undefined {
  const paid = free ? c : giveInspiration(c);
  const die = free ? 'd6' : bardicDie(c);
  if (!paid || !die) return undefined;
  const sides = Number(die.slice(1));
  const rolls = Array.from({ length: free ? 1 : tableRollCount(c) }, () => rollDie(sides, rng));
  const table = tableLines(f);
  return { character: paid, rolls, lines: rolls.map((n) => `${n} ${table.get(n) ?? ''}`.trim()), anyLine: rolls.length > 1 && rolls[0] === rolls[1] };
}

// ---- Casting ----

/** What the sheet reminds you of after a cast (keys under `bard.cast`); `roll` is a d6 already rolled. */
export interface BardCastNote {
  key: 'beguilingMagic' | 'battleMagic' | 'wordsOfCreation' | 'extraD6' | 'lunarVitality' | 'blessingOfMoonlight' | 'spiritGuardiansCover';
  feature: Feature;
  roll?: number;
}

const isBardSpell = (s: Pick<Spell, 'classId'>) => s.classId === 'bard' || s.classId === 'bard-2014';

/**
 * Reminders after casting `spell`. `withSlot`: cast with a spell slot (or Pact slot); `kinds`: what its
 * numbers do (damage, healing).
 */
export function bardCastNotes(c: Character, spell: Pick<Spell, 'spellId' | 'name' | 'school' | 'level' | 'castingTime' | 'classId'>, withSlot: boolean, kinds: ('heal' | 'damage' | 'temp')[], rng: Rng = Math.random): BardCastNote[] {
  const out: BardCastNote[] = [];
  const id = spell.spellId?.replace(/-2014$/, '') ?? '';
  const push = (name: string, key: BardCastNote['key'], roll?: number) => {
    const f = named(c, name);
    if (f) out.push({ key, feature: f, ...(roll !== undefined ? { roll } : {}) });
  };
  const beguiling = named(c, 'Beguiling Magic');
  if (beguiling && left(beguiling) > 0 && withSlot && spell.level > 0 && /^(enchantment|illusion)$/i.test(spell.school ?? '')) push('Beguiling Magic', 'beguilingMagic');
  // 2024: any spell that takes an action; 2014: a Bard spell.
  const battle = named(c, 'Battle Magic');
  if (battle && /^action$/i.test(spell.castingTime ?? '') && (isBardSpell(spell) || !/\bBard spell\b/.test(battle.description ?? ''))) push('Battle Magic', 'battleMagic');
  if (id === 'power-word-heal' || id === 'power-word-kill') push('Words of Creation', 'wordsOfCreation');
  const hurtsOrHeals = kinds.includes('damage') || kinds.includes('heal');
  // Empowered Channeling (2024 Spirits): a Bard spell cast with a slot. Spiritual Focus (2014, playtest at 6): through the focus.
  if (hurtsOrHeals && isBardSpell(spell)) {
    if (withSlot && has(c, 'Empowered Channeling')) push('Empowered Channeling', 'extraD6', rollDie(6, rng));
    else if (has(c, 'Spiritual Focus (Empowered)')) push('Spiritual Focus (Empowered)', 'extraD6', rollDie(6, rng));
    else if (bardLevel(c) >= 6 && c.features.some((f) => f.name === 'Spiritual Focus' && /\bd6\b/.test(f.description ?? ''))) push('Spiritual Focus', 'extraD6', rollDie(6, rng));
  }
  if (id === 'spirit-guardians') push('Empowered Channeling', 'spiritGuardiansCover');
  if (kinds.includes('heal')) push("Moon's Inspiration", 'lunarVitality');
  if (id === 'moonbeam') push('Blessing of Moonlight', 'blessingOfMoonlight');
  return out;
}

/**
 * Mantle of Majesty (Glamour): while its effect is on, Command is cast without a spell slot. The
 * feature when it applies to this spell, else undefined.
 */
export function majestyCommandFor(c: Pick<Character, 'features' | 'effects'>, spell: Pick<Spell, 'spellId' | 'name'>): Feature | undefined {
  if ((spell.spellId?.replace(/-2014$/, '') ?? spell.name.toLowerCase()) !== 'command') return undefined;
  const mantle = named(c, 'Mantle of Majesty');
  return mantle && (c.effects ?? []).some((e) => e.id === `feature:${mantle.id}`) ? mantle : undefined;
}

// ---- Initiative ----

/** Reminders when you roll Initiative (keys under `bard.initiative`). */
export function bardInitiativeNotes(c: Character): 'tandemFootwork'[] {
  const bi = inspirationFeature(c);
  return has(c, 'Tandem Footwork') && bi && left(bi) > 0 ? ['tandemFootwork'] : [];
}

// ---- Numbers for features ----

/** Performance of Creation: the item's value limit (none with Creative Crescendo), size, hours and how many. */
export function creationInfo(c: Character, f: Pick<Feature, 'description'>): { gp?: number; size: 'Medium' | 'Large' | 'Huge'; hours: number; count: number; untilNextTurn: boolean } {
  const lvl = bardLevel(c) || c.level;
  const playtest = /\bhours equal to your Bard level\b/i.test(f.description ?? '');
  const crescendo = has(c, 'Creative Crescendo');
  if (playtest) return { gp: 20 * lvl, size: 'Large', hours: lvl, count: 1, untilNextTurn: true };
  return {
    ...(crescendo ? {} : { gp: 20 * lvl }),
    size: lvl >= 14 ? 'Huge' : lvl >= 6 ? 'Large' : 'Medium',
    hours: pbOf(c),
    count: crescendo ? Math.max(2, abilityModifier(c.abilities.cha)) : 1,
    untilNextTurn: false,
  };
}

/** Animating Performance's Dancing Item: HP, Slam attack bonus and damage (Tasha's, or the playtest). */
export function dancingItem(c: Character, f: Pick<Feature, 'description'>): { ac: number; hp: number; attack: number; damage: string } {
  const lvl = bardLevel(c) || c.level;
  const attack = spellAttackBonus(c) ?? pbOf(c) + abilityModifier(c.abilities.cha);
  const cha = abilityModifier(c.abilities.cha);
  // The playtest item: its CON modifier (+3, CON 16) + your CHA modifier + 5 × Bard level; Slam 1d8 + CHA.
  if (/\bits CON mod\b/i.test(f.description ?? '')) return { ac: 16, hp: 3 + cha + 5 * lvl, attack, damage: `1d8${cha >= 0 ? '+' : ''}${cha} Force` };
  return { ac: 16, hp: 10 + 5 * lvl, attack, damage: `1d10+${pbOf(c)} Force` };
}

/** Ancient Companion (Lorehold playtest): the statue's AC, HP and Spirit Strike. */
export function loreholdStatue(c: Character): { ac: number; acWarrior: number; hp: number; attack: number; damage: string; healerTemp: string } {
  const lvl = bardLevel(c) || c.level;
  const pb = pbOf(c);
  return { ac: 14, acWarrior: 16, hp: 5 + 5 * lvl, attack: spellAttackBonus(c) ?? pb + abilityModifier(c.abilities.cha), damage: `1d8+${2 + pb} Force`, healerTemp: `1d8+${pb}` };
}

/** Lessons of the Past: the Healer's extra Hit Point maximum (class level). */
export const lessonsHealerHp = (c: Character): number => bardLevel(c) || c.level;

/** Bardic Versatility (Tasha's): the next level (4, 8, 12, 16, 19) where a swap is allowed; 0 = at one now or none left. */
export function nextVersatility(c: Character): { now: boolean; next?: number } {
  const lvl = bardLevel(c) || c.level;
  const levels = [4, 8, 12, 16, 19];
  return { now: levels.includes(lvl), next: levels.find((x) => x > lvl) };
}

/** Leading Evasion: no damage on a success, half on a failure. */
export const leadingEvasionTaken = (success: boolean): 'none' | 'half' => (success ? 'none' : 'half');

// ---- Effects ----

/** Effects of Bard features, by effect key (the feature's name made into a key). */
export const BARD_EFFECTS: Record<string, (x: { legacy: boolean; c: Character }) => EffectBody | undefined> = {
  // Glamour: Command without a slot each turn; Charmed creatures fail its save (1 minute).
  'mantle-of-majesty': () => ({ notes: ['mantleOfMajesty'] }),
  // Glamour: the first attacker each turn makes a CHA save (2024: or misses; 2014: or picks a new target).
  'unbreakable-majesty': ({ c }) => ({ notes: [/new target/i.test(named(c, 'Unbreakable Majesty')?.description ?? '') ? 'unbreakableMajesty2014' : 'unbreakableMajesty'] }),
  // 2014: a performance giving Advantage on saves against Charmed and Frightened (the 2024 one is a Reaction reroll).
  countercharm: ({ c }) =>
    c.features.some((f) => f.name === 'Countercharm' && /\bperformance\b/i.test(f.description ?? ''))
      ? { mods: [{ target: 'save', value: 0, advantage: true, vs: 'charmed' }, { target: 'save', value: 0, advantage: true, vs: 'frightened' }], notes: ['countercharm'] }
      : undefined,
  // Whispers: wearing the shadow, +5 to Deception to pass as the dead person (1 hour).
  'mantle-of-whispers': () => ({ mods: [{ target: 'check', value: 5, skill: 'deception' }], notes: ['mantleOfWhispers'] }),
  // Satire (playtest): Dash and Disengage, a Climb Speed, half falling damage for the turn.
  'tumbling-fool': () => ({ notes: ['tumblingFool', 'climbSpeed'] }),
};
