/**
 * Worked-out lines for a spell at the slot it is cast with, so no spell is only text on the sheet:
 * the save DC or attack bonus with the right ability, how many targets the slot gives, how long it
 * lasts at that slot, and for spells without dice a short reminder with the caster's own numbers
 * (Dispel Magic's automatic level, Spare the Dying's range, Tasha's Bubbling Cauldron's potions…).
 *
 * Pure: lines are i18n keys under `spellLines` with their parameters. A parameter may itself be a key
 * to translate (`{ tk, p }`), for ability names and durations.
 */
import { abilityModifier, pbOf, spellcastingAbility } from './abilities';
import { spellClassOf, sumMods } from './modifiers';
import { cantripTier } from './spellMath';
import type { Ability, Character, Spell } from './types';

export type LineParam = string | number | { tk: string; p?: Record<string, string | number> };

export interface SpellLine {
  /** Key under `spellLines` (e.g. 'save', 's.dispelMagic'). */
  key: string;
  params?: Record<string, LineParam>;
}

export interface LineCtx {
  c: Character;
  spell: Spell;
  /** The slot level it is cast with (its own level for cantrips). */
  slot: number;
  /** Slot levels above the spell's own. */
  above: number;
  /** The 2014 version. */
  legacy: boolean;
  ability?: Ability;
  mod: number;
  dc?: number;
  attack?: number;
  pb: number;
  /** Cantrip tier: 1, 2 at level 5, 3 at 11, 4 at 17. */
  tier: number;
}

const ABILITIES: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

const L = (key: string, params?: SpellLine['params']): SpellLine => (params ? { key, params } : { key });
const ab = (a: Ability | undefined): LineParam => ({ tk: `abilities.${a ?? 'int'}` });
const sign = (n: number) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);
type Unit = 'round' | 'minute' | 'hour' | 'day';
const dur = (n: number, unit: Unit): LineParam => ({ tk: `spellLines.unit.${unit}${n === 1 ? '' : 's'}`, p: { n } });

/** The ability a spell is cast with: a note ("Casts with WIS."), its class, or the character's. */
export function spellAbilityFor(c: Character, spell: Spell): Ability | undefined {
  const fromNote = /^Casts with (STR|DEX|CON|INT|WIS|CHA)\./.exec(spell.notes ?? '')?.[1]?.toLowerCase() as Ability | undefined;
  const fromClass = c.classes?.find((x) => x.classId === spell.classId)?.spellAbility;
  return fromNote ?? fromClass ?? spellcastingAbility(c);
}

/** This spell's save DC: 8 + PB + its ability + items and features that raise spell DCs. */
export function spellDcFor(c: Character, spell: Spell): number | undefined {
  const a = spellAbilityFor(c, spell);
  if (!a) return undefined;
  return 8 + pbOf(c) + abilityModifier(c.abilities[a]) + (c.itemEffects?.spellDc ?? 0) + sumMods(c, 'spellDc', { spellClass: spellClassOf(c, spell) }).flat;
}

/** This spell's attack bonus: PB + its ability + items and features that raise spell attacks. */
export function spellAttackFor(c: Character, spell: Spell): number | undefined {
  const a = spellAbilityFor(c, spell);
  if (!a) return undefined;
  return pbOf(c) + abilityModifier(c.abilities[a]) + (c.itemEffects?.spellAttack ?? 0) + sumMods(c, 'spellAttack', { spellClass: spellClassOf(c, spell) }).flat;
}

/**
 * Advantage or Disadvantage on this spell's attack roll: spell-attack modifiers for its class (Tree of
 * Life: Druid spells) and those on every attack roll (Sunlight Sensitivity). Both cancel.
 */
export function spellAttackEdge(c: Character, spell: Spell): { mode: 'advantage' | 'disadvantage' | 'cancelled'; from: string[] } | undefined {
  const own = sumMods(c, 'spellAttack', { spellClass: spellClassOf(c, spell) });
  const all = sumMods(c, 'attack');
  const adv = [...(own.advantage ? (own.advantageFrom ?? []) : []), ...(all.advantage ? (all.advantageFrom ?? []) : [])];
  const dis = [...(own.disadvantage ? (own.disadvantageFrom ?? []) : []), ...(all.disadvantage ? (all.disadvantageFrom ?? []) : [])];
  if (adv.length && dis.length) return { mode: 'cancelled', from: [...new Set([...adv, ...dis])] };
  if (adv.length) return { mode: 'advantage', from: [...new Set(adv)] };
  if (dis.length) return { mode: 'disadvantage', from: [...new Set(dis)] };
  return undefined;
}

/** The content id without the 2014 suffix, or a key made from the name for hand-added spells. */
function baseKey(s: Pick<Spell, 'spellId' | 'name'>): { key: string; legacy: boolean } {
  if (s.spellId) return { key: s.spellId.replace(/-(2014|ua2014)$/, ''), legacy: /-(2014|ua2014)$/.test(s.spellId) };
  const key = s.name
    .replace(/\s*\(2014\)\s*$/, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return { key, legacy: /\(2014\)\s*$/.test(s.name) };
}

// ---- Generic lines, read from the short attack/save and upcast texts ----

/** "DEX save", "WIS or DEX save", "Ranged attack, CON save", "STR check": the DC or attack bonus to show. */
export function attackSaveLines(x: LineCtx): SpellLine[] {
  const text = x.spell.attackOrSave ?? '';
  if (!text || /^varies$/i.test(text)) return [];
  const out: SpellLine[] = [];
  if (/\battack\b/i.test(text) && !/weapon attack/i.test(text) && x.attack !== undefined) {
    out.push(L('attack', { bonus: sign(x.attack) }));
    const edge = spellAttackEdge(x.c, x.spell);
    if (edge) out.push(L(edge.mode === 'advantage' ? 'attackAdvantage' : edge.mode === 'disadvantage' ? 'attackDisadvantage' : 'attackCancelled', { from: edge.from.join(', ') }));
  }
  const fixed = /DC (\d+)/.exec(text);
  const upper = text.toUpperCase();
  const abilities = ABILITIES.filter((a) => new RegExp(`\\b${a.toUpperCase()}\\b`).test(upper));
  if (/\bsave\b/i.test(text) && !/^no save/i.test(text) && abilities.length && (x.dc !== undefined || fixed)) {
    const list = abilities.filter((a) => new RegExp(`\\b${a.toUpperCase()}\\b[^,+]*\\bsave`, 'i').test(text) || abilities.length === 1);
    const shown = list.length ? list : abilities;
    out.push(L(shown.length > 1 ? 'saveEither' : 'save', { dc: fixed ? +fixed[1] : x.dc!, ability: ab(shown[0]), other: ab(shown[1] ?? shown[0]) }));
  } else if (/\bcheck\b/i.test(text) && abilities.length && x.dc !== undefined) {
    out.push(L('check', { dc: x.dc, ability: ab(abilities[0]) }));
  }
  return out;
}

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const numberOf = (w: string) => NUMBER_WORDS[w.toLowerCase()] ?? +w;

/** Base number of targets when it isn't one (Catnap: three creatures). */
const TARGET_BASE: Record<string, number> = { catnap: 3, 'uncertain-footing': 3 };

/** What the upcast adds that the player can count: targets, or more things (meteors, globes, pillars…). */
export function upcastCountLines(x: LineCtx, key: string): SpellLine[] {
  const up = x.spell.upcast ?? '';
  const m = /(one|two|three|\d+)\s+(?:additional|extra|more)\s+((?:willing\s+)?[A-Za-z]+(?:\s+of\s+ammunition)?)[^.;]*?(?:for each|per|for every)\s+(?:spell\s+)?slot levels? above (\d)/i.exec(up);
  if (!m || x.spell.level === 0) return [];
  const per = numberOf(m[1]);
  const what = m[2].toLowerCase().replace(/^willing\s+/, '');
  const above = Math.max(0, x.slot - +m[3]);
  if (/^(creature|target|beast|humanoid|duelist|undead)s?$/.test(what) && per === 1) {
    return [L('targets', { n: (TARGET_BASE[key] ?? 1) + above })];
  }
  if (!above) return [];
  const word = /^hit$/.test(what) ? 'hit die' : what.replace(/^pieces/, 'piece').replace(/ies$/, 'y').replace(/s$/, '');
  const known = ['meteor', 'globe', 'object', 'pillar', 'mote', 'leap', 'corpse', 'scale', 'shard', 'familiar', 'story', 'blast', 'piece of ammunition', 'creature', 'target', 'undead', 'hit die'];
  return [L('extra', { n: per * above, what: known.includes(word) ? { tk: `spellLines.things.${word.replace(/ /g, '_')}` } : what })];
}

function unitOf(s: string): Unit {
  const u = s.toLowerCase().replace(/s$/, '');
  return (u === 'minute' || u === 'hour' || u === 'day' || u === 'round' ? u : 'hour') as Unit;
}

/** How long it lasts at this slot, when the upcast text changes it ("8 hours with level 3–4", "10 days (level 6)", "+48 hours per level"). */
export function durationLines(x: LineCtx): SpellLine[] {
  const up = x.spell.upcast ?? '';
  if (!up || /memor/i.test(up) || x.spell.level === 0) return [];
  // Added per slot level: "+1 hour per slot level above 3", "Duration increases by 48 hours for each slot level above 2".
  const add = /(?:\+|by\s+)(\d+)\s*(minute|hour|day)s?\s+(?:for each|per)\s+slot level above (\d)/i.exec(up);
  if (add) {
    const base = /(\d+)\s*(minute|hour|day)s?/i.exec(x.spell.duration ?? '');
    if (!base || unitOf(base[2]) !== unitOf(add[2])) return [];
    const n = +base[1] + +add[1] * Math.max(0, x.slot - +add[3]);
    return [L('durationAt', { duration: dur(n, unitOf(add[2])) })];
  }
  // A list of durations, each from a slot level up.
  const steps: { n: number; unit: Unit; from: number }[] = [];
  const after = /(\d+)\s*(minute|hour|day)s?\s*(?:\((?:level\s*)?(\d)(?:st|nd|rd|th)?\)|with (?:a |an )?(?:level\s*)?(\d)(?:st|nd|rd|th)?)/gi;
  for (let m = after.exec(up); m; m = after.exec(up)) steps.push({ n: +m[1], unit: unitOf(m[2]), from: +(m[3] ?? m[4]) });
  const before = /(?:level\s*)?(\d)(?:st|nd|rd|th)?(?:\s*[-–]\s*\w+)?(?:\s*level)?(?:\s*slot)?\s*:\s*(?:up to\s*)?(\d+)\s*(minute|hour|day)s?/gi;
  if (!steps.length) for (let m = before.exec(up); m; m = before.exec(up)) steps.push({ n: +m[2], unit: unitOf(m[3]), from: +m[1] });
  if (!steps.length) return [];
  let pick: (typeof steps)[number] | undefined;
  for (const s of steps.sort((a, b) => a.from - b.from)) if (x.slot >= s.from) pick = s;
  return pick ? [L('durationAt', { duration: dur(pick.n, pick.unit) })] : [];
}

// ---- Spell by spell: spells whose numbers aren't dice (utility, control, protection) ----

type LineFn = (x: LineCtx) => SpellLine[];
const one =
  (key: string, params?: (x: LineCtx) => SpellLine['params']): LineFn =>
  (x) => [L(`s.${key}`, params?.(x))];

export const SPELL_LINES: Record<string, LineFn> = {
  // Cantrips.
  'dancing-lights': one('dancingLights'),
  druidcraft: one('druidcraft'),
  elementalism: one('elementalism'),
  light: one('light'),
  'mage-hand': one('mageHand'),
  mending: one('mending'),
  message: one('message'),
  prestidigitation: one('prestidigitation'),
  thaumaturgy: one('thaumaturgy'),
  'spare-the-dying': ({ tier, legacy }) => [legacy ? L('s.spareTheDying2014') : L('s.spareTheDying', { range: 15 * 2 ** (tier - 1) })],
  'true-strike': ({ tier, ability, mod, legacy }) => legacy ? [L('s.trueStrike2014')] : [L('s.trueStrike', { ability: ab(ability), mod: sign(mod) }), ...(tier > 1 ? [L('s.trueStrikeExtra', { dice: `${tier - 1}d6` })] : [])],
  'blade-ward': ({ legacy }) => [L(legacy ? 's.bladeWard2014' : 's.bladeWard')],
  friends: one('friends'),
  'encode-thoughts': one('encodeThoughts'),
  'green-flame-blade': ({ tier, mod }) => [tier > 1 ? L('s.greenFlameBlade', { dice: `${tier - 1}d8`, leap: `${tier - 1}d8 ${sign(mod)}` }) : L('s.greenFlameBlade1', { leap: Math.max(0, mod) })],
  gust: one('gust'),
  // Level 1.
  bane: one('bane'),
  command: ({ legacy }) => [L(legacy ? 's.command2014' : 's.command')],
  'comprehend-languages': one('comprehendLanguages'),
  'detect-evil-and-good': one('detectEvilAndGood'),
  'detect-magic': one('detectMagic'),
  'detect-poison-and-disease': one('detectPoisonAndDisease'),
  'disguise-self': one('disguiseSelf', ({ dc }) => ({ dc: dc ?? 10 })),
  entangle: one('entangle', ({ dc }) => ({ dc: dc ?? 10 })),
  'expeditious-retreat': one('expeditiousRetreat'),
  'feather-fall': one('featherFall'),
  'floating-disk': one('floatingDisk'),
  grease: one('grease'),
  'hideous-laughter': one('hideousLaughter'),
  identify: one('identify'),
  'illusory-script': one('illusoryScript'),
  jump: ({ legacy }) => [L(legacy ? 's.jump2014' : 's.jump')],
  sanctuary: one('sanctuary', ({ dc }) => ({ dc: dc ?? 10 })),
  'speak-with-animals': one('speakWithAnimals'),
  'unseen-servant': one('unseenServant'),
  'animal-friendship': one('animalFriendship'),
  'charm-person': one('charmPerson'),
  'buzzing-bee': one('buzzingBee'),
  'compelled-duel': one('compelledDuel'),
  'death-grip': one('deathGrip'),
  'feign-interest': one('feignInterest', ({ dc }) => ({ dc: dc ?? 10 })),
  'freezing-trap': one('freezingTrap'),
  'insidious-rhythm': one('insidiousRhythm'),
  'quick-clothier': one('quickClothier'),
  'vampiric-blood': ({ above }) => [L('s.vampiricBlood', { dice: `${1 + above}d6` })],
  'absorb-elements': ({ slot }) => [L('s.absorbElements', { dice: `${slot}d6` })],
  'beast-bond': one('beastBond'),
  'cause-fear': one('causeFear'),
  ceremony: one('ceremony'),
  'distort-value': ({ above }) => [L('s.distortValue', { size: 1 + above })],
  'gift-of-alacrity': one('giftOfAlacrity'),
  'silvery-barbs': one('silveryBarbs'),
  snare: one('snare', ({ dc }) => ({ dc: dc ?? 10 })),
  sleep: ({ legacy, slot }) => [legacy ? L('s.sleep2014', { dice: `${5 + 2 * (slot - 1)}d8` }) : L('s.sleep')],
  goodberry: ({ legacy }) => [L(legacy ? 's.goodberry2014' : 's.goodberry')],
  // Level 2.
  'alter-self': ({ attack, mod, legacy }) => [legacy ? L('s.alterSelf2014') : L('s.alterSelf', { attack: sign(attack ?? 0), mod: sign(mod) })],
  'animal-messenger': ({ above }) => [L('s.animalMessenger', { duration: dur(24 + 48 * above, 'hour') })],
  'arcane-lock': one('arcaneLock'),
  'arcanists-magic-aura': one('arcanistsMagicAura'),
  augury: one('augury'),
  'blindness-deafness': one('blindnessDeafness'),
  'continual-flame': one('continualFlame'),
  darkvision: ({ legacy }) => [L('s.darkvision', { range: legacy ? 60 : 150 })],
  'detect-thoughts': one('detectThoughts'),
  'enhance-ability': one('enhanceAbility'),
  'enlarge-reduce': one('enlargeReduce'),
  enthrall: one('enthrall'),
  'find-traps': one('findTraps'),
  'gentle-repose': one('gentleRepose'),
  'hold-person': one('holdPerson'),
  knock: one('knock'),
  'lesser-restoration': one('lesserRestoration'),
  levitate: one('levitate'),
  'locate-animals-or-plants': one('locateAnimalsOrPlants'),
  'locate-object': one('locateObject'),
  'magic-mouth': one('magicMouth'),
  'misty-step': one('mistyStep'),
  'protection-from-poison': one('protectionFromPoison'),
  'ray-of-enfeeblement': one('rayOfEnfeeblement'),
  'rope-trick': one('ropeTrick'),
  'see-invisibility': one('seeInvisibility'),
  'spider-climb': one('spiderClimb'),
  suggestion: one('suggestion'),
  'beast-sense': one('beastSense'),
  'conjure-tools': ({ slot }) => [L('s.conjureTools'), ...(slot >= 3 ? [L('s.conjureToolsUp')] : [])],
  'crown-of-madness': one('crownOfMadness'),
  'curse-of-agony': one('curseOfAgony'),
  'deryans-helpful-homunculi': one('deryansHelpfulHomunculi'),
  'elminsters-elusion': one('elminstersElusion'),
  'feral-prowl': one('feralProwl'),
  'pinky-swear': one('pinkySwear'),
  'roar-of-ursoc': one('roarOfUrsoc'),
  'tortoise-shell': one('tortoiseShell'),
  'uncertain-footing': one('uncertainFooting'),
  'ego-whip': one('egoWhip'),
  'air-bubble': one('airBubble'),
  'borrowed-knowledge': one('borrowedKnowledge'),
  earthbind: one('earthbind'),
  'fortunes-favor': one('fortunesFavor'),
  'gift-of-gab': one('giftOfGab'),
  'immovable-object': one('immovableObject'),
  'jims-glowing-coin': one('jimsGlowingCoin'),
  'kinetic-jaunt': one('kineticJaunt'),
  'pass-without-trace': one('passWithoutTrace'),
  skywrite: one('skywrite'),
  'vortex-warp': ({ above }) => [L('s.vortexWarp', { range: 90 + 30 * above })],
  'warding-wind': one('wardingWind'),
  'warp-sense': one('warpSense'),
  wristpocket: one('wristpocket'),
  // Level 3.
  'beacon-of-hope': one('beaconOfHope'),
  'bestow-curse': ({ slot }) => [L('s.bestowCurse', { duration: slot >= 9 ? { tk: 'spellLines.unit.dispelled' } : slot >= 7 ? dur(24, 'hour') : slot >= 5 ? dur(8, 'hour') : slot >= 4 ? dur(10, 'minute') : dur(1, 'minute') }), ...(slot >= 5 ? [L('s.noConcentration')] : [])],
  blink: one('blink'),
  clairvoyance: one('clairvoyance'),
  counterspell: ({ legacy, slot, mod }) => [legacy ? L('s.counterspell2014', { slot, mod: sign(mod) }) : L('s.counterspell')],
  'create-food-and-water': one('createFoodAndWater'),
  'dispel-magic': ({ slot, mod }) => [L('s.dispelMagic', { slot, mod: sign(mod) })],
  'gaseous-form': one('gaseousForm'),
  'meld-into-stone': one('meldIntoStone'),
  nondetection: one('nondetection'),
  'plant-growth': one('plantGrowth'),
  'remove-curse': one('removeCurse'),
  revivify: one('revivify'),
  sending: one('sending'),
  'speak-with-dead': one('speakWithDead'),
  'speak-with-plants': one('speakWithPlants'),
  tongues: one('tongues'),
  'water-breathing': one('waterBreathing'),
  'water-walk': one('waterWalk'),
  catnap: one('catnap'),
  'demon-spikes': one('demonSpikes'),
  'feign-death': one('feignDeath'),
  'inflict-doubt': one('inflictDoubt'),
  metamorphosis: one('metamorphosis'),
  'enemies-abound': one('enemiesAbound'),
  'intellect-fortress': one('intellectFortress'),
  'fast-friends': one('fastFriends'),
  'galders-tower': ({ above }) => [L('s.galdersTower', { floors: 2 + above })],
  'incite-greed': one('inciteGreed'),
  'tiny-hut': one('tinyHut'),
  'life-transference': one('lifeTransference'),
  'phantom-steed': one('phantomSteed'),
  'tiny-servant': one('tinyServant'),
  'wall-of-sand': one('wallOfSand'),
  'wall-of-water': one('wallOfWater'),
  'aura-of-life': ({ legacy }) => [L(legacy ? 's.auraOfLife2014' : 's.auraOfLife')],
  'aura-of-purity': one('auraOfPurity'),
  // Level 4.
  'arcane-eye': one('arcaneEye'),
  banishment: one('banishment'),
  'charm-monster': one('charmMonster'),
  compulsion: one('compulsion'),
  'control-water': one('controlWater'),
  'death-ward': one('deathWard'),
  'dimension-door': one('dimensionDoor'),
  divination: one('divination'),
  'dominate-beast': one('dominateBeast'),
  'freedom-of-movement': one('freedomOfMovement'),
  'guardian-of-faith': ({ dc }) => [L('s.guardianOfFaith', { dc: dc ?? 10 })],
  'locate-creature': one('locateCreature'),
  polymorph: ({ legacy }) => [L(legacy ? 's.polymorph2014' : 's.polymorph')],
  'private-sanctum': ({ above }) => [L('s.privateSanctum', { size: 100 + 100 * above })],
  'resilient-sphere': one('resilientSphere'),
  'secret-chest': one('secretChest'),
  'stone-shape': one('stoneShape'),
  'divine-shield': one('divineShield'),
  'elemental-bane': one('elementalBane'),
  'fire-shield': one('fireShield'),
  'galders-speedy-courier': one('galdersSpeedyCourier'),
  'guardian-of-nature': one('guardianOfNature'),
  'faithful-hound': one('faithfulHound'),
  'watery-sphere': one('waterySphere'),
  'grasping-vine': one('graspingVine'),
  // Level 5.
  awaken: one('awaken'),
  commune: one('commune'),
  'commune-with-nature': one('communeWithNature'),
  'contact-other-plane': one('contactOtherPlane'),
  'dispel-evil-and-good': one('dispelEvilAndGood'),
  'dominate-person': one('dominatePerson'),
  'greater-restoration': one('greaterRestoration'),
  hallow: one('hallow'),
  'hold-monster': one('holdMonster'),
  'legend-lore': one('legendLore'),
  mislead: one('mislead'),
  'modify-memory': ({ slot }) => [L('s.modifyMemory', { days: slot >= 9 ? '∞' : slot >= 8 ? 365 : slot >= 7 ? 30 : slot >= 6 ? 7 : 1 })],
  passwall: one('passwall'),
  'planar-binding': ({ slot }) => [L('s.planarBinding', { duration: slot >= 9 ? dur(366, 'day') : slot >= 8 ? dur(180, 'day') : slot >= 7 ? dur(30, 'day') : slot >= 6 ? dur(10, 'day') : dur(24, 'hour') })],
  'raise-dead': one('raiseDead'),
  reincarnate: one('reincarnate'),
  scrying: one('scrying'),
  seeming: one('seeming', ({ dc }) => ({ dc: dc ?? 10 })),
  telekinesis: one('telekinesis'),
  'telepathic-bond': one('telepathicBond'),
  'teleportation-circle': one('teleportationCircle'),
  'tree-stride': one('treeStride'),
  'wall-of-force': one('wallOfForce'),
  'wall-of-stone': one('wallOfStone'),
  innervate: one('innervate'),
  'mordenkainens-lucubration': ({ slot }) => [L('s.lucubration', { level: slot >= 8 ? 4 : slot >= 6 ? 3 : 2 })],
  rescue: one('rescue'),
  'swift-quiver': one('swiftQuiver'),
  'antilife-shell': one('antilifeShell'),
  'circle-of-power': one('circleOfPower'),
  contagion: one('contagion'),
  'create-spelljamming-helm': one('createSpelljammingHelm'),
  'far-step': one('farStep'),
  'skill-empowerment': one('skillEmpowerment'),
  'temporal-shunt': one('temporalShunt'),
  // Level 6.
  contingency: one('contingency'),
  eyebite: one('eyebite'),
  'find-the-path': one('findThePath'),
  'flesh-to-stone': one('fleshToStone'),
  'guards-and-wards': one('guardsAndWards'),
  'heroes-feast': one('heroesFeast'),
  'instant-summons': one('instantSummons'),
  'irresistible-dance': one('irresistibleDance'),
  'magic-jar': one('magicJar'),
  'mass-suggestion': one('massSuggestion'),
  'move-earth': one('moveEarth'),
  'planar-ally': one('planarAlly'),
  'transport-via-plants': one('transportViaPlants'),
  'true-seeing': one('trueSeeing'),
  'wind-walk': one('windWalk'),
  'word-of-recall': one('wordOfRecall'),
  'arcane-gate': one('arcaneGate'),
  'tashas-bubbling-cauldron': ({ mod }) => [L('s.bubblingCauldron', { n: Math.max(1, mod) })],
  'druid-grove': one('druidGrove'),
  'fizbans-platinum-shield': one('fizbansPlatinumShield'),
  forbiddance: one('forbiddance'),
  'globe-of-invulnerability': ({ above }) => [L('s.globeOfInvulnerability', { level: 5 + above })],
  'investiture-of-stone': one('investitureOfStone'),
  'primordial-ward': one('primordialWard'),
  scatter: one('scatter'),
  'soul-cage': one('soulCage'),
  'tashas-otherworldly-guise': one('otherworldlyGuise'),
  'tensers-transformation': one('tensersTransformation'),
  'create-magen': one('createMagen'),
  // Level 7.
  'divine-word': one('divineWord'),
  etherealness: ({ above }) => [L('s.etherealness', { n: 3 * above })],
  forcecage: one('forcecage'),
  'magnificent-mansion': one('magnificentMansion'),
  'mirage-arcane': one('mirageArcane'),
  'plane-shift': one('planeShift'),
  'project-image': one('projectImage'),
  resurrection: one('resurrection'),
  sequester: one('sequester'),
  simulacrum: one('simulacrum'),
  teleport: one('teleport'),
  'simbuls-synostodweomer': one('synostodweomer', ({ mod }) => ({ mod: sign(mod) })),
  'dream-of-the-blue-veil': one('dreamOfTheBlueVeil'),
  'power-word-pain': one('powerWordPain'),
  'temple-of-the-gods': one('templeOfTheGods'),
  'tether-essence': one('tetherEssence'),
  // Level 8.
  'animal-shapes': one('animalShapes'),
  clone: one('clone'),
  'control-weather': one('controlWeather'),
  demiplane: one('demiplane'),
  'dominate-monster': one('dominateMonster'),
  earthquake: one('earthquake'),
  glibness: one('glibness'),
  maze: one('maze'),
  'mind-blank': one('mindBlank'),
  'power-word-stun': ({ legacy }) => [L(legacy ? 's.powerWordStun2014' : 's.powerWordStun')],
  'iron-body': one('ironBody'),
  'moment-of-prescience': one('momentOfPrescience'),
  telepathy: one('telepathy'),
  'tree-of-life': one('treeOfLife'),
  'antipathy-sympathy': one('antipathySympathy'),
  'mighty-fortress': one('mightyFortress'),
  // Level 9.
  'astral-projection': one('astralProjection'),
  gate: one('gate'),
  imprisonment: one('imprisonment'),
  'power-word-heal': one('powerWordHeal'),
  'prismatic-wall': one('prismaticWall'),
  shapechange: one('shapechange'),
  'time-stop': one('timeStop'),
  'true-polymorph': one('truePolymorph'),
  'true-resurrection': one('trueResurrection'),
  wish: one('wish'),
  apotheosis: one('apotheosis'),
  hindsight: one('hindsight'),
  invulnerability: one('invulnerability'),
  'thought-form': one('thoughtForm'),
  'reality-break': one('realityBreak'),
  'mass-polymorph': one('massPolymorph'),
  'power-word-kill': one('powerWordKill'),
  // Common spells with dice that still need a reminder of their rules.
  slow: one('slow'),
  haste: one('haste'),
  heroism: ({ mod }) => [L('s.heroism', { n: Math.max(0, mod) })],
  aid: ({ above }) => [L('s.aid', { n: 5 + 5 * above })],
  bless: one('bless'),
  shield: one('shield'),
  'shield-of-faith': one('shieldOfFaith'),
  'mage-armor': ({ c }) => [L('s.mageArmor', { ac: 13 + abilityModifier(c.abilities.dex) })],
  guidance: ({ legacy }) => [L(legacy ? 's.guidance2014' : 's.guidance')],
  resistance: ({ legacy }) => [L(legacy ? 's.resistance2014' : 's.resistance')],
  'spiritual-weapon': one('spiritualWeapon'),
  'spirit-guardians': one('spiritGuardians'),
  'magic-missile': one('magicMissile'),
  'toll-the-dead': ({ tier }) => [L('s.tollTheDead', { dice: `${tier}d12` })],
  'chill-touch': ({ legacy }) => [L(legacy ? 's.chillTouch2014' : 's.chillTouch')],
  'vicious-mockery': one('viciousMockery'),
  'sacred-flame': one('sacredFlame'),
  'hunters-mark': one('huntersMark'),
  hex: one('hex'),
};

/** Every line for `spell` cast at `slot` (its own level when left out). */
export function spellLines(c: Character, spell: Spell, slot = spell.level): SpellLine[] {
  const { key, legacy } = baseKey(spell);
  const ability = spellAbilityFor(c, spell);
  const x: LineCtx = {
    c,
    spell,
    slot: Math.max(slot, spell.level),
    above: Math.max(0, slot - spell.level),
    legacy,
    ability,
    mod: ability ? abilityModifier(c.abilities[ability]) : 0,
    dc: spellDcFor(c, spell),
    attack: spellAttackFor(c, spell),
    pb: pbOf(c),
    tier: cantripTier(c.level),
  };
  return [...attackSaveLines(x), ...upcastCountLines(x, key), ...durationLines(x), ...(SPELL_LINES[key]?.(x) ?? [])];
}

/** The spell has a reminder of its own (not only the generic DC, targets and duration lines). */
export function hasSpellLine(spell: Pick<Spell, 'spellId' | 'name'>): boolean {
  return !!SPELL_LINES[baseKey(spell).key];
}
