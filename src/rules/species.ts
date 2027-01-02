/**
 * Species traits on the sheet (2024 PHB species, the extended sources, 2014 and playtest races, Ocean
 * Abyss). Most traits are plain content grants (senses, speeds, resistances, spells, skills); this
 * module adds what grants can't say:
 *
 * - speciesTextMods: Advantage and dice the trait text describes in words the generic reader
 *   (textMods.ts) doesn't know ("Advantage on Wisdom and Charisma saving throws", "roll a d4 and add
 *   it" to some skills, the 2014 Lucky, "add your Proficiency Bonus to Initiative").
 * - SPECIES_EFFECTS: switches (Large Form, Draconic Flight, Stonecunning's Tremorsense, Shell Defense,
 *   Shifting benefits, Celestial Revelation forms…).
 * - speciesNotes: short reminders with the character's numbers (Trance hours, the resistance an
 *   ancestry gives, the carrying capacity of a Powerful Build, how long you hold your breath).
 * - speciesAnnounces / speciesDice: a Use button for free or Bonus Action traits, roll buttons.
 * - Relentless Endurance at 0 Hit Points, Powerful Build's carrying size, "Kin" traits that count as
 *   another species for prerequisites, and Hit Point Dice traits (Troll Healing, Inner Peace…).
 */
import { pbOf } from './abilities';
import { rollDie } from './dice';
import type { ActiveEffect, Character, Feature, Modifier, Skill, VsKey } from './types';

type Body = Omit<ActiveEffect, 'id' | 'name' | 'source' | 'spellId' | 'concentration'>;

/** "Elven Lineage: Drow (2014)" → 'elven-lineage-drow'. */
export function speciesKey(name: string): string {
  return name
    .replace(/\s*\(2014\)\s*$/, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** A trait of the character's species (not a class feature that happens to share the name). */
export const isSpeciesTrait = (f: Pick<Feature, 'origin'>): boolean => f.origin === 'species';

const trait = (c: Character, key: string): Feature | undefined => c.features.find((f) => isSpeciesTrait(f) && speciesKey(f.name) === key);

// ---- Bonuses written in the trait text ----

const SKILL_WORDS: [RegExp, Skill][] = [
  [/acrobatics/i, 'acrobatics'],
  [/animal handling/i, 'animalHandling'],
  [/arcana/i, 'arcana'],
  [/athletics/i, 'athletics'],
  [/deception/i, 'deception'],
  [/history/i, 'history'],
  [/insight/i, 'insight'],
  [/intimidation/i, 'intimidation'],
  [/investigation/i, 'investigation'],
  [/medicine/i, 'medicine'],
  [/nature/i, 'nature'],
  [/perception/i, 'perception'],
  [/performance/i, 'performance'],
  [/persuasion/i, 'persuasion'],
  [/religion/i, 'religion'],
  [/sleight of hand/i, 'sleightOfHand'],
  [/stealth/i, 'stealth'],
  [/survival/i, 'survival'],
];
const ABILITY_WORDS: [RegExp, 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'][] = [
  [/\b(?:strength|str)\b/i, 'str'],
  [/\b(?:dexterity|dex)\b/i, 'dex'],
  [/\b(?:constitution|con)\b/i, 'con'],
  [/\b(?:intelligence|int)\b/i, 'int'],
  [/\b(?:wisdom|wis)\b/i, 'wis'],
  [/\b(?:charisma|cha)\b/i, 'cha'],
];
const VS_WORDS: [RegExp, VsKey][] = [
  [/charm/i, 'charmed'],
  [/frighten/i, 'frightened'],
  [/poison/i, 'poisoned'],
  [/paralyz/i, 'paralyzed'],
  [/illusion/i, 'illusions'],
  [/disease/i, 'disease'],
];
const skillsIn = (s: string): Skill[] => SKILL_WORDS.filter(([re]) => re.test(s)).map(([, k]) => k);
const abilitiesIn = (s: string) => ABILITY_WORDS.filter(([re]) => re.test(s)).map(([, a]) => a);

/**
 * Bonuses a species trait's text describes that textMods.ts doesn't read. The builder adds them for
 * species traits only, next to textMods (duplicates of the same kind are left out there).
 */
export function speciesTextMods(text: string | undefined): Modifier[] {
  if (!text) return [];
  const out: Modifier[] = [];
  let m: RegExpExecArray | null;
  // "Advantage on saving throws against being Charmed", "Advantage on saves to avoid or end the Frightened condition".
  for (const x of text.matchAll(/Advantage on (?:saving throws|saves) (?:against|to avoid or end|to avoid|to end) ([^.;]+)/gi)) {
    if (/^(?:magic|spells)/i.test(x[1])) continue;
    for (const [re, vs] of VS_WORDS) if (re.test(x[1])) out.push({ target: 'save', value: 0, advantage: true, vs });
  }
  // "Advantage on (all) Intelligence, Wisdom and Charisma saving throws (against magic / spells)".
  if ((m = /Advantage on (?:all )?((?:(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma|STR|DEX|CON|INT|WIS|CHA)(?:,\s*|\s+and\s+)?)+) (?:saving throws|saves)( against (?:magic|spells))?/i.exec(text))) {
    const ability = abilitiesIn(m[1]);
    const vs: VsKey | undefined = m[2] ? (/spells/i.test(m[2]) ? 'spells' : 'magic') : undefined;
    // "Advantage on Strength checks and Strength saving throws" is read below.
    if (ability.length && !/checks and/i.test(m[0])) out.push({ target: 'save', value: 0, advantage: true, ability: ability.length === 1 ? ability[0] : ability, ...(vs ? { vs } : {}) });
  }
  // Hippo Build: "Advantage on Strength checks and Strength saving throws".
  if ((m = /Advantage on (Strength|STR) checks and (?:Strength|STR) saving throws/i.exec(text))) {
    out.push({ target: 'check', value: 0, advantage: true, ability: 'str' }, { target: 'save', value: 0, advantage: true, ability: 'str' });
  }
  // "Advantage on Investigation and Insight checks", "Advantage on WIS (Insight) checks" (not "checks to hide…").
  for (const x of text.matchAll(/Advantage on ((?:(?:WIS|INT|CHA|DEX|STR|Wisdom|Intelligence|Charisma|Dexterity|Strength) \()?[A-Z][a-z]+(?: of Hand| Handling)?\)?(?:(?:,| and| or) (?:[A-Z]{3} \()?[A-Z][a-z]+\)?)*) checks(?! to| that| involving| made| about| against| when| while)/g)) {
    for (const skill of skillsIn(x[1])) out.push({ target: 'check', value: 0, advantage: true, skill });
  }
  // Amorphous, Goliath's Powerful Build: checks to start or escape a grapple.
  if (/Advantage on (?:ability )?checks to (?:start or )?(?:escape a grapple|end the Grappled condition|escape (?:a|the) grapple)/i.test(text)) out.push({ target: 'check', value: 0, advantage: true, vs: 'grappled' });
  // 2014 intuitions: "When you make an Investigation or Insight check…, roll a d4 and add it to the total."
  if ((m = /When you make (.+?), roll a d4 and add it/i.exec(text))) {
    for (const skill of skillsIn(m[1].replace(/ability check with .*$/i, ''))) out.push({ target: 'check', value: '1d4', skill });
  }
  // 2014 Lucky (Halfling, Kor): a 1 on an attack roll, ability check or saving throw is rerolled.
  if (/roll a 1 on the d20 of an attack roll, ability check or saving throw, reroll it/i.test(text)) {
    for (const target of ['attack', 'check', 'save'] as const) out.push({ target, value: 0, rerollOnes: true });
  }
  if (/Add your Proficiency Bonus to Initiative/i.test(text)) out.push({ target: 'initiative', value: 'pb' });
  // Kefnet's Blessing: half the Proficiency Bonus to Intelligence checks without proficiency.
  if (/Add half your Proficiency Bonus \(round down\) to Intelligence checks/i.test(text)) out.push({ target: 'check', value: 'halfPb', ability: 'int', when: 'notProficient' });
  return out;
}

// ---- Switches ----

/** Reminders of species effects (keys of `effects.notes` in the strings). */
export const SPECIES_EFFECT_NOTES = ['largeForm', 'flyWalk', 'flyWalkHover', 'tremorsense60', 'chromaticWarding', 'shellDefense', 'bloodiedOnly', 'felineAgility', 'revelationDamage', 'innerRadiance', 'necroticShroud', 'razorclaw', 'cliffwalk', 'inSunlight'] as const;
type SpeciesEffectNote = (typeof SPECIES_EFFECT_NOTES)[number];

/** Celestial Revelation forms (2024: picked on each use; 2014: picked once). */
export type RevelationForm = 'wings' | 'radiance' | 'shroud';
export const REVELATION_FORMS: RevelationForm[] = ['wings', 'radiance', 'shroud'];
const FORM_NOTES: Record<RevelationForm, SpeciesEffectNote[]> = {
  wings: ['flyWalk', 'revelationDamage'],
  radiance: ['innerRadiance', 'revelationDamage'],
  shroud: ['necroticShroud', 'revelationDamage'],
};
const FORM_BY_NAME: [RegExp, RevelationForm][] = [
  [/radiant soul|heavenly wings/i, 'wings'],
  [/radiant consumption|inner radiance/i, 'radiance'],
  [/necrotic shroud/i, 'shroud'],
];

/** The form a 2014 Aasimar picked with its Celestial Revelation choice, if any. */
function pickedForm(c: Character): RevelationForm | undefined {
  const f = c.features.find((x) => isSpeciesTrait(x) && /^Celestial Revelation: /.test(x.name));
  return f ? FORM_BY_NAME.find(([re]) => re.test(f.name))?.[1] : undefined;
}

/** The 2024 Aasimar picks a form each time: the form buttons start it (speciesForms). */
export const speciesForms = (c: Character, f: Pick<Feature, 'name' | 'origin'>): RevelationForm[] =>
  isSpeciesTrait(f) && speciesKey(f.name) === 'celestial-revelation' && !pickedForm(c) ? REVELATION_FORMS : [];

/** The effect of one Celestial Revelation form. */
export function revelationEffect(f: Pick<Feature, 'id' | 'name'>, form: RevelationForm): ActiveEffect {
  return { id: `feature:${f.id}`, name: f.name, source: f.name, notes: FORM_NOTES[form] as ActiveEffect['notes'], options: [`form:${form}`] };
}

/** Switchable species traits by speciesKey (merged into the feature effects in effects.ts). */
export const SPECIES_EFFECTS: Record<string, (x: { c: Character }) => Body | undefined> = {
  // Goliath: Large for 10 minutes, Advantage on STR checks, +10 feet of Speed.
  'large-form': () => ({ size: 'Large', mods: [{ target: 'check', value: 0, ability: 'str', advantage: true }, { target: 'speed', value: 10 }], notes: ['largeForm'] as Body['notes'] }),
  'draconic-flight': () => ({ notes: ['flyWalk'] as Body['notes'] }),
  'gem-flight': () => ({ notes: ['flyWalkHover'] as Body['notes'] }),
  // 2024 Stonecunning (a Bonus Action with uses): Tremorsense 60 feet on stone. The 2014 trait is a History bonus.
  stonecunning: ({ c }) => (trait(c, 'stonecunning')?.uses ? { notes: ['tremorsense60'] as Body['notes'] } : undefined),
  'chromatic-warding': () => ({ notes: ['chromaticWarding'] as Body['notes'] }),
  // Tortle: +4 AC and Advantage on STR and CON saves while withdrawn, Disadvantage on DEX saves.
  'shell-defense': () => ({ mods: [{ target: 'ac', value: 4 }, { target: 'save', value: 0, ability: ['str', 'con'], advantage: true }, { target: 'save', value: 0, ability: 'dex', disadvantage: true }], notes: ['shellDefense'] as Body['notes'], lasts: 'untilEnded' }),
  'bloodied-frenzy': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['bloodiedOnly'] as Body['notes'], lasts: 'untilEnded' }),
  'feline-agility': () => ({ notes: ['felineAgility'] as Body['notes'] }),
  // Drow, Duergar, Kobold (2014)…: switched on while in direct sunlight. Disadvantage on attack rolls and
  // on Perception checks that rely on sight (the app can't tell which, so the roll shows it as a reminder).
  'sunlight-sensitivity': () => ({
    mods: [{ target: 'attack', value: 0, disadvantage: true }, { target: 'check', value: 0, skill: 'perception', disadvantage: true, vs: 'sight' }],
    notes: ['inSunlight'] as Body['notes'],
    lasts: 'untilEnded',
  }),
  // Shifter: the benefit of the picked Shifting option while shifted.
  'shifting-beasthide': () => ({ mods: [{ target: 'ac', value: 1 }] }),
  'shifting-swiftstride': () => ({ mods: [{ target: 'speed', value: 10 }] }),
  'shifting-wildhunt': () => ({ mods: [{ target: 'check', value: 0, ability: 'wis', advantage: true }] }),
  'shifting-longtooth': () => ({ attacks: [{ name: 'Fangs', dice: '1d6', type: 'Piercing' }] }),
  'shifter-subrace-cliffwalk': () => ({ notes: ['cliffwalk'] as Body['notes'] }),
  'shifter-subrace-razorclaw': () => ({ notes: ['razorclaw'] as Body['notes'] }),
  // 2014 Aasimar: the form picked once. The 2024 one has form buttons instead (speciesForms).
  'celestial-revelation': ({ c }) => {
    const form = pickedForm(c);
    return form ? { notes: FORM_NOTES[form] as Body['notes'] } : undefined;
  },
};

/** The species switch for a trait, or undefined (class features never match: only species traits are looked at). */
export function speciesEffect(c: Character, f: Pick<Feature, 'name' | 'origin'>): Body | undefined {
  if (!isSpeciesTrait(f)) return undefined;
  return SPECIES_EFFECTS[speciesKey(f.name)]?.({ c });
}

// ---- Reminders ----

export interface SpeciesNote {
  key: string;
  params?: Record<string, string | number>;
}

const NOTE_BY_KEY: Record<string, string> = {
  sleepless: 'sleepless',
  'sleepless-revitalization': 'sleepless',
  tireless: 'noNeeds',
  'ingest-minerals': 'noNeeds',
  'sunlight-sensitivity': 'sunlight',
  'savage-attacks': 'savageAttacks',
  'deathless-nature': 'noBreath',
  'halfling-nimbleness': 'nimbleness',
  'vulpera-nimbleness': 'nimbleness',
  'naturally-stealthy': 'naturallyStealthy',
  'mask-of-the-wild': 'maskOfTheWild',
  'half-elf-versatility-mask-of-the-wild-wood-elf-heritage': 'maskOfTheWild',
  'stone-camouflage': 'rockyStealth',
  'tribe-lavastep-grit': 'rockyStealth',
  'speak-with-small-beasts': 'simpleSpeech',
  'friend-of-the-sea': 'simpleSpeech',
  'emissary-of-the-sea': 'simpleSpeech',
  'speech-of-beast-and-leaf': 'simpleSpeech',
  'long-limbed': 'reach5',
  'towering-reach': 'reach10Huge',
  stonecunning: 'stonecunning2014',
  'artificers-lore': 'doubleHistory',
  'aether-lore': 'doubleHistory',
  bouncy: 'fallResist',
  'quaking-palm': 'noOpportunity',
  'spring-attack': 'noOpportunity',
  'secondary-arms': 'secondaryArms',
  'gliding-wings': 'glide100',
  'animal-enhancement-manta-glide': 'glide100',
  'animal-enhancement-level-5-manta-glide': 'glide100',
  amorphous: 'squeeze',
  'fey-passage': 'squeeze',
  'healing-machine': 'constructHealing',
  'true-life': 'constructHealing',
  'living-construct': 'constructHealing',
  'web-walker': 'webWalker',
  'enhanced-jump': 'enhancedJump',
  'standing-leap': 'standingLeap',
  'earth-walk': 'terrain',
  timberwalk: 'terrain',
  'sure-footed': 'terrain',
  'troll-lineage-darkspear': 'terrain',
  'icehaven-born': 'cold',
  'expert-duplication': 'forgery',
  'keen-smell': 'keenSmell',
  'labyrinthine-recall': 'navigate',
  'feral-pounce': 'feralPounce',
  'home-plane-ixalan-feast-of-blood': 'feastOfBlood',
  'home-plane-zendikar': 'nullRise',
  'troll-lineage-amani': 'amani',
  'troll-lineage-zandalari': 'zandalari',
  'growth-spurt': 'growthSpurt',
  'instinctual-shift': 'onInitiative',
  'unpredictable-movement': 'onInitiative',
  'khenra-twins': 'khenraTwins',
  'lethargy-resilience': 'lethargy',
  'water-dependency': 'waterDependency',
  'relentless-nature': 'relentlessNature',
  'damage-dealer': 'damageDealer',
  'the-bigger-they-are': 'biggerTheyAre',
  'rending-claws': 'rendingClaws',
  'slick-body': 'slickBody',
  'kobold-legacy-defiance': 'frightAdvantage',
  'poisonous-skin': 'poisonousSkin',
  ram: 'ram',
  'severed-from-dreams': 'noDreams',
  'shifter-subrace-cliffwalk': 'whileShifted',
  'shifter-subrace-razorclaw': 'whileShifted',
  'shifting-beasthide': 'whileShifted',
  'shifting-swiftstride': 'whileShifted',
  'shifting-wildhunt': 'whileShifted',
  'shifting-longtooth': 'whileShifted',
  'bloodied-frenzy': 'bloodied',
  'shell-defense': 'shellDefense',
  luck: 'luck',
  lucky: 'luck',
  'specialized-design': 'toolsPicked',
  'dwarven-speed': 'heavyArmorSpeed',
  'celestial-revelation-radiant-soul': 'revelationPicked',
  'celestial-revelation-radiant-consumption': 'revelationPicked',
  'celestial-revelation-necrotic-shroud': 'revelationPicked',
};

const sizeUp: Record<string, string> = { tiny: 'Small', small: 'Medium', medium: 'Large', large: 'Huge', huge: 'Gargantuan' };

/** "count as one size larger for carrying capacity" (Powerful Build, Hippo Build, Equine Build…). */
const POWERFUL_BUILD = /one size larger for (?:your )?carrying/i;

/** Powerful Build and the like: the character counts as one size larger for carrying capacity. */
export const powerfulBuild = (c: Pick<Character, 'features'>): boolean => c.features.some((f) => isSpeciesTrait(f) && POWERFUL_BUILD.test(f.description ?? ''));

/** The size carrying capacity is worked out for: one larger with Powerful Build. */
export function carrySize(c: Pick<Character, 'features'>, size: string): string {
  return powerfulBuild(c) ? (sizeUp[size.toLowerCase()] ?? size) : size;
}

/** The resistance a Draconic Ancestry (or similar pick) gives, read from the picked option. */
function ancestryTypes(c: Character): string[] {
  const picked = c.features.filter((f) => isSpeciesTrait(f) && /ancestry|legacy/i.test(f.name) && f.name.includes(':'));
  const out = new Set<string>();
  for (const f of picked) {
    const m = /\((\w+)\)\s*$/.exec(f.name) ?? /Resistance to (\w+)/i.exec(f.description ?? '');
    if (m) out.add(m[1].toLowerCase());
  }
  return [...out];
}

/** Trance, Sentry's Rest, Everlasting: the Long Rest hours and whether magic can put you to sleep. */
function restNote(text: string): SpeciesNote | undefined {
  const hours = /\b(\d+) hours\b/i.exec(text)?.[1];
  if (!hours) return undefined;
  if (/benefit of 8 hours|gives you the benefit/i.test(text)) return { key: 'trance2014' };
  return { key: /magic can'?t put you to sleep|immune to magical sleep/i.test(text) ? 'trance' : 'restAwake', params: { hours: Number(hours) } };
}

/** Reminders for a species trait, with the character's numbers. */
export function speciesNotes(c: Character, f: Feature): SpeciesNote[] {
  if (!isSpeciesTrait(f)) return [];
  const key = speciesKey(f.name);
  const text = f.description ?? '';
  const out: SpeciesNote[] = [];
  if (/^(?:trance|sentrys-rest|everlasting|astral-trance|sleepless.*)$/.test(key) || /^trance$/.test(key)) {
    const r = restNote(text);
    if (r) out.push(r);
  }
  if (/hunger, thirst (?:and|or) suffocation|suffocation don'?t give you Exhaustion|don't gain Exhaustion from hunger/i.test(text)) out.push({ key: 'noNeeds' });
  if (key === 'damage-resistance' || key === 'draconic-resistance') {
    const types = ancestryTypes(c);
    out.push(types.length ? { key: 'resistanceFrom', params: { types: types.join(', ') } } : { key: 'resistancePick' });
  }
  if (POWERFUL_BUILD.test(text)) out.push({ key: 'carryLarger', params: { lb: c.abilities.str * 15 * ({ tiny: 0.5, small: 1, medium: 1, large: 2, huge: 4, gargantuan: 8 }[carrySize(c, c.size ?? 'medium').toLowerCase()] ?? 2) } });
  const kin = KIN[key];
  if (kin) out.push({ key: 'kin', params: { species: kin.name } });
  // Hold Breath, Unending Breath, Partially Amphibious.
  if (/hold your breath|breathe underwater for/i.test(text)) {
    const minutes = /(\d+)\s*minutes/i.exec(text)?.[1];
    const time = /indefinitely/i.test(text) ? '∞' : minutes ? `${minutes} min` : /1 hour/i.test(text) ? '60 min' : '';
    if (time) out.push({ key: 'breath', params: { time } });
  }
  if (key === 'relentless-endurance') out.push({ key: 'relentless' });
  if (key === 'resourceful' && /Heroic Inspiration/i.test(text)) out.push({ key: 'heroicRest', params: { has: c.heroicInspiration ? 'yes' : 'no' } });
  if (key === 'trunk') out.push({ key: 'trunk', params: { lb: c.abilities.str * 5 } });
  if (key === 'nose-for-trouble') out.push({ key: 'noseForTrouble', params: { n: c.level } });
  if (key === 'slow-on-land') out.push({ key: 'speedNow', params: { feet: c.speed } });
  if (key === 'jaws') out.push({ key: 'jaws' });
  // A picked dragon ancestor ("Black (Acid)"): the damage type of the Breath Weapon.
  const type = /: [A-Z][a-z]+ \((Acid|Cold|Fire|Lightning|Poison|Force|Necrotic|Psychic|Radiant|Thunder)\)$/.exec(f.name)?.[1];
  if (type) out.push({ key: 'breathType', params: { type: type.toLowerCase() } });
  const hd = hitDieTrait(f);
  if (hd) out.push({ key: hd.max ? 'hitDieMax' : hd.reroll ? 'hitDieReroll' : 'hitDiePlus', params: { n: hd.plus ?? 0 } });
  const noted = NOTE_BY_KEY[key];
  if (noted && !out.some((n) => n.key === noted)) out.push({ key: noted });
  return out;
}

// ---- Use buttons and rolls ----

/** Traits whose Use button only says what you do (a Bonus Action Disengage, a shape change, a charge). */
const ANNOUNCE = new Set([
  'nimble-escape',
  'charge',
  'goring-rush',
  'hammering-horns',
  'lashing-tail',
  'dexterous-feet',
  'glide',
  'shape-self',
  'shape-shifter',
  'shapechanger',
  'change-appearance',
  'visage',
  'human-face',
  'unluminescent',
  'natural-weaponry',
  'speed-burst',
  'feral-pounce',
  'ram',
  'mimicry',
]);
export const speciesAnnounces = (f: Pick<Feature, 'name' | 'origin' | 'uses' | 'cost' | 'description'>): boolean =>
  isSpeciesTrait(f) && !f.uses && !f.cost && (ANNOUNCE.has(speciesKey(f.name)) || (speciesKey(f.name) === 'dual-mind' && /Reaction/i.test(f.description ?? '')));

/** Roll buttons of species traits: the dice and what they are for (keys of `species.dice`). */
export function speciesDice(c: Character, f: Feature): { dice: string; label: string }[] {
  if (!isSpeciesTrait(f)) return [];
  const key = speciesKey(f.name);
  const pb = pbOf(c);
  switch (key) {
    case 'mirthful-leaps':
      return [{ dice: '1d8', label: 'feet' }];
    case 'rabbit-hop':
      return f.uses ? [] : [{ dice: '1d12', label: 'feet' }];
    case 'lucky-footwork':
      return [{ dice: '1d4', label: 'save' }];
    case 'abyssal-arcana':
      return [{ dice: '1d6', label: 'table' }];
    case 'bloodthirst':
      return [{ dice: '1d6', label: 'necrotic' }];
    case 'celestial-revelation':
      return c.level >= 3 ? [{ dice: String(pb), label: 'revelation' }] : [];
    default:
      return [];
  }
}

// ---- Relentless Endurance ----

/** The Relentless Endurance trait (2024 Orc, 2014 Half-Orc and the like), if the character has it. */
export const relentlessEndurance = (c: Character): Feature | undefined => c.features.find((f) => isSpeciesTrait(f) && speciesKey(f.name) === 'relentless-endurance');

/** At 0 Hit Points, not dead, with the use left. */
export function canRelentlessEndurance(c: Character): boolean {
  const f = relentlessEndurance(c);
  return !!f && c.hp.current === 0 && c.deathSaves.failures < 3 && (!f.uses || f.uses.used < f.uses.max);
}

/** Drop to 1 Hit Point instead of 0: the use is spent, Unconscious and the death saves go. */
export function applyRelentlessEndurance(c: Character): Character | undefined {
  const f = relentlessEndurance(c);
  if (!f || !canRelentlessEndurance(c)) return undefined;
  return {
    ...c,
    hp: { ...c.hp, current: 1 },
    conditions: c.conditions.filter((x) => x !== 'unconscious'),
    deathSaves: { successes: 0, failures: 0 },
    features: c.features.map((x) => (x.id === f.id && x.uses ? { ...x, uses: { ...x.uses, used: x.uses.used + 1 } } : x)),
    updatedAt: Date.now(),
  };
}

/** Features whose Use button is in SpeciesControls (Relentless Endurance at 0 HP, the Revelation forms). */
export const speciesOwnsUse = (c: Character, f: Feature): boolean => isSpeciesTrait(f) && (speciesKey(f.name) === 'relentless-endurance' || speciesForms(c, f).length > 0);

// ---- Kin ----

const KIN: Record<string, { name: string; ids: string[] }> = {
  'elf-kin': { name: 'Elf', ids: ['elf', 'elf-2014'] },
  'dwarf-kin': { name: 'Dwarf', ids: ['dwarf', 'dwarf-2014'] },
  'gnome-kin': { name: 'Gnome', ids: ['gnome', 'gnome-2014'] },
};

/** Species ids a species also counts as for prerequisites ("Elf Kin": an elf). */
export function speciesKin(features: { name: string }[] | undefined): string[] {
  return (features ?? []).flatMap((f) => KIN[speciesKey(f.name)]?.ids ?? []);
}

// ---- Hit Point Dice ----

interface HitDieTrait {
  /** Each die counts as its maximum (Troll Healing). */
  max?: boolean;
  /** Extra Hit Points per die (Inner Peace, Quiet Contemplation). */
  plus?: number;
  /** Reroll a die this low (Black Blood Healing: 2). */
  reroll?: number;
}

function hitDieTrait(f: Pick<Feature, 'name' | 'origin'>): HitDieTrait | undefined {
  if (!isSpeciesTrait(f)) return undefined;
  switch (speciesKey(f.name)) {
    case 'troll-healing':
      return { max: true };
    case 'inner-peace':
    case 'quiet-contemplation':
      return { plus: 1 };
    case 'black-blood-healing':
      return { reroll: 2 };
    default:
      return undefined;
  }
}

/**
 * A Hit Point Die spent to heal, after species traits: Troll Healing counts the maximum, Black Blood
 * Healing rerolls a 1 or 2 once, Inner Peace adds 1. Returns the roll to use and the extra Hit Points.
 */
export function speciesHitDie(c: Pick<Character, 'features'>, roll: number, sides: number, reroll: () => number = () => rollDie(sides)): { roll: number; plus: number } {
  let r = roll;
  let plus = 0;
  for (const f of c.features) {
    const h = hitDieTrait(f);
    if (!h) continue;
    if (h.max) r = sides;
    if (h.reroll && r <= h.reroll) r = reroll();
    plus += h.plus ?? 0;
  }
  return { roll: r, plus };
}
