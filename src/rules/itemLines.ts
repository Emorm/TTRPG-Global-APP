/**
 * Item properties that are neither a flat bonus, a spell nor a potion: a flask you throw (the save DC
 * worked out from your DEX and Proficiency Bonus, the damage rolled), a poison you apply, a salve with
 * doses, a ring that heals 1d6 now and then, a bead that bursts as a Fireball, a light you switch on.
 * Each becomes a line on the item with the character's own numbers and, where it fits, one button
 * that rolls, spends what the item spends (one of the stack, a dose, a charge, the daily use) and
 * starts the effect it gives.
 *
 * Also: the effects some written activations start (Boots of Speed double your Speed), which
 * itemActivations.ts adds to the timed effect it shows.
 */
import type { ItemDef } from '../content/types';
import { abilityModifier, pbOf, spellSaveDC } from './abilities';
import { roll, type Rng } from './dice';
import { spellSlots } from './spellcasting';
import { endEffect, isActive, startEffect, type EffectBody } from './effects';
import { removeItem, upsertItem } from './inventory';
import { findItemDef, resolveItems, type ItemLib } from './items';
import type { RuleSet } from './modules';
import type { Ability, Character, Condition, DamageType, Item } from './types';
import { heal, setTempHp } from './vitals';

/** Reminder lines (keys of `itemLines.notes` in the strings); their {{vars}} come from `vars`. */
export type ItemLineNote =
  | 'light'
  | 'oilSoaked'
  | 'obscured'
  | 'reroll'
  | 'critImmune'
  | 'objectCrit'
  | 'noScrying'
  | 'coverIgnore'
  | 'featherFall'
  | 'freeAction'
  | 'warmth'
  | 'spellStoring'
  | 'trapHp'
  | 'bloodSpell'
  | 'motes'
  | 'playbill'
  | 'focusHd'
  | 'arcaneRecovery'
  | 'critTemp'
  | 'critSharp'
  | 'silvered'
  | 'dreamRoll'
  | 'recharge'
  | 'summon'
  | 'golem'
  | 'crafters'
  | 'noDetect'
  | 'tideImmune'
  | 'mountDefense'
  | 'titan'
  | 'ward'
  | 'whip'
  | 'youngerYears'
  | 'tableRoll'
  | 'chance'
  | 'doses'
  | 'poisonSave'
  | 'fortune'
  | 'wonder'
  | 'tattoo'
  | 'dragonRitual'
  | 'writingCopy'
  | 'phrases'
  | 'pigments'
  | 'wedge'
  | 'divinationGlow'
  | 'minuteSeeing'
  | 'judgment'
  | 'disruption'
  | 'jug'
  | 'cannon'
  | 'loyalty'
  | 'barrier'
  | 'magicalWeapons'
  | 'dropTemp'
  | 'rideFly'
  | 'rideSpeed'
  | 'mountSpeed'
  | 'zephyr'
  | 'coffee'
  | 'melodies'
  | 'butcher'
  | 'preserve'
  | 'blindsight'
  | 'orbTimer'
  | 'dispel'
  | 'sentient'
  | 'breathType'
  | 'crit5'
  | 'crit7'
  | 'ersatz'
  | 'runes'
  | 'grimoire'
  | 'spelljamming'
  | 'fishing'
  | 'undermountain'
  | 'goggles'
  | 'legendaryRes'
  | 'crystal'
  | 'apparatus'
  | 'adaptation'
  | 'nether'
  | 'orcus'
  | 'diseaseImmune'
  | 'compass'
  | 'orrery'
  | 'thermal'
  | 'wheel'
  | 'statuette'
  | 'transporter'
  | 'tablet'
  | 'infernal'
  | 'telepathy'
  | 'mindShield'
  | 'salvation'
  | 'waterWalk'
  | 'tattooScroll'
  | 'certainDeath'
  | 'critHeal'
  | 'tiamat'
  | 'grovel'
  | 'vorpal'
  | 'moonblade'
  | 'anglingPole';

export interface ItemLineSpec {
  /** A save the target makes: a fixed DC, 'dex' = 8 + your DEX modifier + PB (thrown flasks), 'spell' = your spell save DC. */
  save?: { ability: Ability; dc: number | 'dex' | 'spell' };
  /** Damage the use deals (rolled by the button); `half` on a successful save; `self`: you take it. */
  damage?: { dice: string | ((c: Character) => string); type?: DamageType; half?: boolean; self?: boolean };
  /** Hit Points you regain (rolled and healed by the button). */
  heal?: string | ((c: Character) => string);
  /** Temporary Hit Points the button gives (a number, or dice rolled). */
  temp?: number | string;
  /** Damage you take is reduced by this roll. */
  reduce?: string;
  /** A plain roll (a d20 to keep, a table die, charges regained). */
  roll?: string | ((c: Character) => string);
  /** A percent chance that it works (rolled on a d100). */
  chance?: number;
  /** What a use spends: one of the stack, a dose (counted when found with these dice), a charge, the daily use. */
  spend?: 'stack' | 'once' | 'charge' | { doses: string };
  /** A number kept on the item with − and + (the thimble's Hit Points, spell levels stored). */
  counter?: { max: number | ((c: Character) => number); start?: number };
  /** The effect it gives: started by the use, or switched on and off when nothing is spent. */
  effect?: (c: Character) => EffectBody & { duration?: string };
  /** Conditions the use ends on you. */
  cures?: Condition[];
  note?: ItemLineNote;
  vars?: (c: Character) => Record<string, string | number>;
}

const throwFlask = (dice: string, type: DamageType): ItemLineSpec => ({ save: { ability: 'dex', dc: 'dex' }, damage: { dice, type }, spend: 'stack' });
const burst = (dc: number, dice: string, type: DamageType, spend: ItemLineSpec['spend'] = 'stack'): ItemLineSpec => ({ save: { ability: 'dex', dc }, damage: { dice, type, half: true }, spend });
const poison = (dc: number, dice?: string, half = false): ItemLineSpec => ({ save: { ability: 'con', dc }, ...(dice ? { damage: { dice, type: 'poison' as const, half } } : {}), spend: 'stack', note: 'poisonSave' });
const light = (bright: number, dim: number, spend?: 'stack'): ItemLineSpec => ({
  note: 'light',
  vars: () => ({ bright, dim }),
  effect: () => ({ notes: ['itemLight'], lasts: 'untilEnded', ...(spend ? { duration: '1 hour' } : {}) }),
  ...(spend ? { spend } : {}),
});
const note = (n: ItemLineNote, vars?: ItemLineSpec['vars']): ItemLineSpec => ({ note: n, ...(vars ? { vars } : {}) });
const token: ItemLineSpec = { spend: 'stack', note: 'summon' };
const classLevel = (c: Character, id: string) => (c.classes ?? []).filter((x) => x.classId === id || x.classId.startsWith(`${id}-`)).reduce((n, x) => n + x.level, 0);
const bestHitDie = (c: Character): number => Math.max(c.hitDice?.die ?? 6, ...(c.classes ?? []).map((x) => x.hitDie));
const sign = (n: number) => (n >= 0 ? `+${n}` : String(n));
/** The highest spell slot level the character has left (Helm of the Scavenger: the ship's speed). */
const highestSlot = (c: Character): number => {
  const max = spellSlots(c);
  for (let lvl = 9; lvl >= 1; lvl--) if ((max[lvl - 1] ?? 0) - (c.slotsUsed?.[lvl - 1] ?? 0) > 0) return lvl;
  return 0;
};
/** Psi Crystal telepathy range by Intelligence. */
const psiRange = (int: number) => (int >= 16 ? 120 : int >= 12 ? 60 : int >= 8 ? 30 : 15);

/** By catalogue id (2014 copies, "-2014", share the entry). */
const LINES: Record<string, ItemLineSpec> = {
  // ---- Adventuring gear ----
  acid: throwFlask('2d6', 'acid'),
  'alchemists-fire': throwFlask('1d4', 'fire'),
  'holy-water': throwFlask('2d8', 'radiant'),
  oil: { save: { ability: 'dex', dc: 'dex' }, spend: 'stack', note: 'oilSoaked' },
  net: { save: { ability: 'dex', dc: 'dex' } },
  caltrops: { save: { ability: 'dex', dc: 15 }, damage: { dice: '1', type: 'piercing' } },
  'ball-bearings': { save: { ability: 'dex', dc: 10 } },
  'hunting-trap': { save: { ability: 'dex', dc: 13 }, damage: { dice: '1d4', type: 'piercing' } },
  candle: light(5, 5, 'stack'),
  torch: light(20, 20, 'stack'),
  lamp: light(15, 30),
  'bullseye-lantern': light(60, 60),
  'hooded-lantern': light(30, 30),
  bomb: burst(12, '3d6', 'fire'),
  'dynamite-stick': burst(12, '3d6', 'force'),
  'fragmentation-grenade': burst(15, '5d6', 'piercing'),
  'smoke-grenade': { spend: 'stack', note: 'obscured' },
  'gunpowder-keg': burst(12, '7d6', 'fire'),
  'gunpowder-horn': burst(12, '3d6', 'fire'),
  // ---- Poisons (applied to a weapon, food or the air; the victim saves) ----
  'assassins-blood': poison(10, '1d12', true),
  'burnt-othur-fumes': poison(13, '3d6'),
  'carrion-crawler-mucus': poison(13),
  'essence-of-ether': poison(15),
  'lolths-sting': poison(13),
  malice: poison(15),
  'midnight-tears': poison(17, '9d6', true),
  'oil-of-taggit': poison(13),
  'pale-tincture': poison(16, '1d6'),
  'purple-worm-poison': poison(21, '10d6', true),
  'serpent-venom': poison(11, '3d6', true),
  torpor: poison(15),
  'truth-serum': poison(11),
  'wyvern-poison': poison(14, '7d6', true),
  // ---- Magic items ----
  'adamantine-armor': note('critImmune', (c) => ({ ac: c.armorClass })),
  'adamantine-weapon': note('objectCrit'),
  'ammunition-of-slaying': { save: { ability: 'con', dc: 17 }, damage: { dice: '6d10', type: 'force', half: true } },
  'amulet-of-proof-against-detection-and-location': note('noScrying'),
  'arcane-battery': { roll: '1d4+1', spend: 'stack', note: 'recharge' },
  'bead-of-force': { save: { ability: 'dex', dc: 15 }, damage: { dice: '5d4', type: 'force' }, spend: 'stack' },
  'candle-of-the-deep': light(5, 5),
  'climbers-ammunition': note('objectCrit'),
  'cloak-of-displacement': { effect: () => ({ notes: ['attackersDisadvantage'], lasts: 'untilEnded' }) },
  'dream-weaver': { roll: '1d20', spend: 'once', note: 'dreamRoll' },
  'dust-of-disappearance': { roll: '2d4', spend: 'stack', effect: () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['itemInvisible'], duration: '2d4 minutes' }) },
  'dust-of-dryness': { spend: { doses: '1d6+4' }, note: 'doses' },
  'dust-of-sneezing-and-choking': { save: { ability: 'con', dc: 15 }, spend: 'stack' },
  'elemental-gem': token,
  'foiling-wedge': { spend: 'stack', note: 'wedge' },
  'goading-ammunition': { save: { ability: 'cha', dc: 13 } },
  'walloping-ammunition': { save: { ability: 'str', dc: 10 } },
  'goggles-of-foe-finding': note('coverIgnore'),
  'harper-pin-silver': note('noDetect'),
  'judgment-armor': note('judgment'),
  'keoghtom-s-ointment': { spend: { doses: '1d4+1' }, heal: '2d8+2', cures: ['poisoned'], note: 'doses' },
  'lucky-foot': { spend: 'stack', note: 'reroll' },
  'mace-of-disruption': { save: { ability: 'wis', dc: 15 }, note: 'disruption' },
  'magewright-s-gloves': note('crafters'),
  'manual-of-golems': note('golem'),
  'mechanical-wonder-domestic': note('summon'),
  'mechanical-wonder-flying': note('summon'),
  'mechanical-wonder-mobility': note('summon'),
  'moon-touched-sword': light(15, 15),
  'mystery-key': { chance: 5, spend: 'stack', note: 'chance' },
  'necklace-of-fireballs': { save: { ability: 'dex', dc: 15 }, damage: { dice: '8d6', type: 'fire', half: true }, spend: { doses: '1d6+3' }, note: 'doses' },
  'noggenfogger-elixir': { roll: '1d6', spend: 'stack', note: 'tableRoll' },
  'nolzurs-marvelous-pigments': { spend: { doses: '1d4' }, note: 'pigments' },
  'orb-of-divination-detection': note('divinationGlow'),
  'eyes-of-minute-seeing': note('minuteSeeing'),
  'philosophers-stone': note('youngerYears'),
  'pot-of-awakening': note('summon'),
  'potion-of-dragons-breath': { save: { ability: 'dex', dc: 13 }, damage: { dice: '3d6', half: true }, spend: 'stack', effect: () => ({ duration: '1 minute' }) },
  'potion-of-fire-breath': { save: { ability: 'dex', dc: 13 }, damage: { dice: '4d6', type: 'fire', half: true }, spend: 'stack', effect: () => ({ duration: '1 hour' }) },
  'potion-of-longevity': { roll: '1d6+6', spend: 'stack', note: 'youngerYears' },
  'potion-of-mind-reading': { save: { ability: 'wis', dc: 13 }, spend: 'stack', effect: () => ({ notes: ['itemSpellLike'], duration: '10 minutes' }) },
  'potion-of-poison': { save: { ability: 'con', dc: 13 }, damage: { dice: '4d6', type: 'poison', self: true }, spend: 'stack' },
  'potion-of-animal-friendship': { save: { ability: 'wis', dc: 13 }, spend: 'stack', effect: () => ({ notes: ['itemSpellLike'], duration: '24 hours', lasts: 'long' }) },
  'quaals-feather-token-anchor': token,
  'quaals-feather-token-bird': token,
  'quaals-feather-token-fan': token,
  'quaals-feather-token-swan-boat': token,
  'quaals-feather-token-tree': token,
  'quaals-feather-token-whip': { spend: 'stack', damage: { dice: '1d6+5', type: 'force' }, note: 'whip' },
  'reliquary-of-dawn': note('tideImmune'),
  'reliquary-of-twilight': note('tideImmune'),
  'ring-of-dedicated-focus': { roll: (c) => `2d${bestHitDie(c)}`, note: 'focusHd', vars: (c) => ({ die: `d${bestHitDie(c)}` }) },
  'ring-of-feather-falling': note('featherFall'),
  'ring-of-free-action': note('freeAction'),
  'ring-of-regeneration': { heal: '1d6', effect: () => ({ notes: ['itemRegen'], lasts: 'untilEnded' }) },
  'ring-of-spell-storing': { counter: { max: 5 }, note: 'spellStoring' },
  'ring-of-warmth': { reduce: '2d8', note: 'warmth' },
  'saddle-of-the-cavalier': note('mountDefense'),
  'scarlet-spellbook': { heal: (c) => `2d6+${Math.floor(classLevel(c, 'wizard') / 2)}`, note: 'arcaneRecovery', vars: (c) => ({ bonus: Math.floor(classLevel(c, 'wizard') / 2) }) },
  'scroll-of-protection': { spend: 'stack', effect: () => ({ notes: ['itemWard'], duration: '5 minutes' }), note: 'ward' },
  'scroll-of-titan-summoning': { spend: 'stack', note: 'titan' },
  'silvered-weapon': note('silvered'),
  'sovereign-glue': { spend: { doses: '1d6+1' }, note: 'doses' },
  'universal-solvent': { spend: { doses: '1d6+1' }, note: 'doses' },
  'sword-of-life-stealing': { temp: 15, note: 'critTemp' },
  'sword-of-sharpness': { damage: { dice: '14', type: 'slashing' }, note: 'critSharp' },
  'sync-ring': note('writingCopy'),
  'talking-doll': note('phrases'),
  'thayan-spell-tattoo': note('tattoo', (c) => ({ dc: spellSaveDC(c) ?? 8 + pbOf(c) })),
  'thespians-playbill': note('playbill', (c) => ({ bonus: sign(Math.max(1, abilityModifier(c.abilities.cha))) })),
  'thiefs-thimble': { counter: { max: 30, start: 30 }, note: 'trapHp' },
  'thrice-fanged-signet': { damage: { dice: '3d6', self: true }, note: 'bloodSpell' },
  'tiny-abomination-in-a-jar': { counter: { max: 4 }, note: 'motes' },
  'tome-of-the-dragon': note('dragonRitual'),
  'charlatans-die': { roll: '1d6', note: 'fortune' },
  'lock-of-trickery': note('wedge'),
  // Weapons and staffs whose extra use is written in their text.
  'javelin-of-lightning': { ...burst(13, '4d6', 'lightning', 'once') },
  'staff-of-striking': { damage: { dice: '1d6', type: 'force' }, spend: 'charge' },
  'staff-of-withering': { save: { ability: 'con', dc: 15 }, damage: { dice: '2d10', type: 'necrotic' }, spend: 'charge' },
  // ---- 2014 and setting items (the 2014 copies of 2024 items use the entries above) ----
  'alchemy-jug-blue': note('jug'),
  'alchemy-jug-orange': note('jug'),
  'arcane-cannon': { save: { ability: 'dex', dc: 15 }, damage: { dice: '6d10', type: 'fire' }, note: 'cannon' },
  'band-of-loyalty': note('loyalty', (c) => ({ hp: c.hp.current })),
  'barrier-tattoo-rare': note('barrier', (c) => ({ ac: 15 + Math.min(2, abilityModifier(c.abilities.dex)) })),
  'barrier-tattoo-very-rare': note('barrier', () => ({ ac: 18 })),
  'battle-standard-of-infernal-power': note('magicalWeapons'),
  'blood-spear': { temp: '2d6', note: 'dropTemp' },
  bloodaxe: { temp: 10, note: 'dropTemp' },
  'bobbing-lily-pad': note('rideFly', () => ({ feet: 20 })),
  'ornithopter-of-flying': note('rideFly', () => ({ feet: 30 })),
  'broom-of-flying-2014': note('rideFly', () => ({ feet: 50 })),
  'carpet-of-flying-2014': note('rideFly', () => ({ feet: 80 })),
  'flying-chariot': note('mountDefense'),
  'tashas-creeping-keepboat': note('rideSpeed', () => ({ feet: 20 })),
  'horseshoes-of-speed-2014': note('mountSpeed', () => ({ feet: 30 })),
  'horseshoes-of-a-zephyr-2014': note('zephyr'),
  'bottle-of-boundless-coffee': { roll: '1d20', note: 'coffee' },
  'bow-of-melodies': { damage: { dice: (c) => String(Math.max(0, abilityModifier(c.abilities.cha))), type: 'thunder' }, note: 'melodies', vars: (c) => ({ bonus: sign(Math.max(0, abilityModifier(c.abilities.cha))) }) },
  'breathing-bubble': { spend: 'once', effect: () => ({ notes: ['waterBreathing'], duration: '1 hour' }) },
  'brooch-of-living-essence': note('noDetect'),
  'lord-s-ensemble': note('noDetect'),
  'butchers-bib': note('butcher'),
  'chest-of-preserving': note('preserve'),
  'coin-of-delving': light(0, 5),
  'dagger-of-blindsight': note('blindsight', () => ({ feet: 30 })),
  'daouds-wondrous-lantern': light(60, 60),
  'everbright-lantern': light(60, 60),
  'lantern-of-tracking': light(30, 30),
  'strixhaven-pennant': light(10, 10),
  'hellfire-weapon': light(0, 5),
  'deck-of-many-more-things': { roll: '1d44', note: 'tableRoll' },
  'deck-of-several-things': { roll: '1d22', note: 'tableRoll' },
  'deck-of-miscellany': { roll: '1d32', spend: 'stack', note: 'tableRoll' },
  'devastation-orb': { roll: '1d100', spend: 'stack', note: 'orbTimer' },
  'dispelling-stone': { spend: 'stack', note: 'dispel' },
  docent: note('sentient'),
  'murgaxor-s-orb': note('sentient'),
  draakhorn: { save: { ability: 'con', dc: 15 }, damage: { dice: '6d8', type: 'thunder', half: true } },
  'dragon-wing-bow': { damage: { dice: '1d6' }, note: 'breathType' },
  'dragons-wrath-weapon-slumbering': { damage: { dice: '5' }, note: 'crit5' },
  'dragons-wrath-weapon-wakened': burst(16, '8d6', 'fire', 'once'),
  'dragons-wrath-weapon-ascendant': burst(18, '12d6', 'fire', 'once'),
  'dust-of-corrosion': { save: { ability: 'con', dc: 13 }, damage: { dice: '4d8', type: 'necrotic', half: true }, spend: 'stack' },
  'dust-of-deliciousness': { spend: { doses: '6' }, note: 'doses' },
  'ersatz-eye-2014': note('ersatz'),
  'feather-token': { spend: 'stack', note: 'featherFall' },
  'glowrune-pigment': { spend: { doses: '1d4+2' }, note: 'runes' },
  'gnomengarde-grenade': burst(15, '8d6', 'fire'),
  'grimoire-infinitus': note('grimoire'),
  'helm-of-the-scavenger': note('spelljamming', (c) => ({ speed: highestSlot(c) })),
  'hook-of-fisher-s-delight': { roll: '1d6', note: 'fishing' },
  'horned-ring': note('undermountain'),
  'inquisitive-s-goggles': note('goggles'),
  'mask-of-the-dragon-queen': { counter: { max: 5, start: 5 }, note: 'legendaryRes' },
  'medal-of-the-horizonback': { spend: 'stack', effect: () => ({ mods: [{ target: 'ac', value: 5 }], duration: '1 round' }) },
  'medal-of-the-meat-pie': { spend: 'stack', temp: '2d4+2' },
  'mind-crystal-careful': { spend: 'stack', note: 'crystal' },
  'mind-crystal-distant': { spend: 'stack', note: 'crystal' },
  'mind-crystal-empowered': { spend: 'stack', note: 'crystal' },
  'mind-crystal-extended': { spend: 'stack', note: 'crystal' },
  'mind-crystal-heightened': { spend: 'stack', note: 'crystal' },
  'mind-crystal-quickened': { spend: 'stack', note: 'crystal' },
  'mind-crystal-subtle': { spend: 'stack', note: 'crystal' },
  'mind-lash': { save: { ability: 'wis', dc: 15 } },
  'mirror-of-reflected-pasts': { save: { ability: 'wis', dc: 15 }, spend: 'once' },
  'mizzium-apparatus': note('apparatus', (c) => ({ dc1: 12, dc9: 28, mod: sign(abilityModifier(c.abilities.int)) })),
  'mizzium-armor': note('critImmune', (c) => ({ ac: c.armorClass })),
  'necklace-of-adaptation-2014': note('adaptation'),
  'nether-scroll-of-azumar': note('nether'),
  'orcus-figurine': note('orcus'),
  'paper-bird': { spend: { doses: '1d6+3' }, note: 'doses' },
  'periapt-of-health-2014': note('diseaseImmune'),
  'pixie-dust': { spend: 'stack', effect: () => ({ notes: ['itemFly30'], duration: '1 minute' }) },
  'portal-compass': note('compass'),
  'wildspace-orrery': note('orrery'),
  'thermal-cube': note('thermal'),
  'wheel-of-wind-and-water': note('wheel'),
  'sekolahian-worshipping-statuette': note('statuette'),
  'telescopic-transporter': { roll: '1d20', note: 'transporter' },
  'teleportation-tablet': { spend: 'stack', note: 'tablet' },
  'the-infernal-machine-of-lum-the-mad': note('infernal', (c) => ({ dc: Math.max(14, spellSaveDC(c) ?? 0) })),
  'vox-seeker': note('summon'),
  'potion-of-mind-control-beast': { save: { ability: 'wis', dc: 15 }, spend: 'stack', effect: () => ({ notes: ['itemSpellLike'], duration: '1 hour' }) },
  'potion-of-mind-control-humanoid': { save: { ability: 'wis', dc: 15 }, spend: 'stack', effect: () => ({ notes: ['itemSpellLike'], duration: '1 hour' }) },
  'potion-of-mind-control-monster': { save: { ability: 'wis', dc: 15 }, spend: 'stack', effect: () => ({ notes: ['itemSpellLike'], duration: '1 hour' }) },
  'psi-crystal': note('telepathy', (c) => ({ feet: psiRange(c.abilities.int) })),
  'ring-of-mind-shielding-2014': note('mindShield'),
  'ring-of-temporal-salvation': { heal: (c) => `3d6${sign(abilityModifier(c.abilities.con))}`, spend: 'stack', note: 'salvation' },
  'ring-of-water-walking-2014': note('waterWalk'),
  'saint-markovias-thighbone': { save: { ability: 'wis', dc: 15 }, note: 'disruption' },
  'scroll-of-tarrasque-summoning': { spend: 'stack', note: 'titan' },
  'scroll-of-the-comet': burst(20, '30d10', 'force'),
  'seeker-dart': { save: { ability: 'dex', dc: 16 }, damage: { dice: '3d4', type: 'lightning' }, spend: 'stack' },
  'sling-of-giant-felling': { save: { ability: 'con', dc: 18 } },
  smokepowder: burst(12, '1d6', 'fire'),
  'spellwrought-tattoo-cantrip': { spend: 'stack', note: 'tattooScroll', vars: () => ({ dc: 13, atk: 5 }) },
  'spellwrought-tattoo-1': { spend: 'stack', note: 'tattooScroll', vars: () => ({ dc: 13, atk: 5 }) },
  'spellwrought-tattoo-2': { spend: 'stack', note: 'tattooScroll', vars: () => ({ dc: 13, atk: 5 }) },
  'spellwrought-tattoo-3': { spend: 'stack', note: 'tattooScroll', vars: () => ({ dc: 15, atk: 7 }) },
  'spellwrought-tattoo-4': { spend: 'stack', note: 'tattooScroll', vars: () => ({ dc: 15, atk: 7 }) },
  'spellwrought-tattoo-5': { spend: 'stack', note: 'tattooScroll', vars: () => ({ dc: 17, atk: 9 }) },
  'sun-pellet': { save: { ability: 'con', dc: 15 }, damage: { dice: '12d6', type: 'radiant', half: true }, spend: 'stack' },
  'vicious-weapon-2014': { damage: { dice: '7' }, note: 'crit7' },
  'weapon-of-certain-death': note('certainDeath'),
  'wings-of-flying-2014': { effect: () => ({ notes: ['flySpeed'], duration: '1 hour' }) },
  'eldritch-staff': { damage: { dice: '1d8', type: 'lightning' }, spend: 'charge' },
  'staff-of-power-2014': { damage: { dice: '1d6', type: 'force' }, spend: 'charge' },
  'fane-eater': { damage: { dice: '2d8', type: 'necrotic' }, note: 'critHeal' },
  'flail-of-tiamat': { save: { ability: 'dex', dc: 18 }, damage: { dice: '14d6', half: true }, spend: 'once', note: 'tiamat' },
  grovelthrash: { damage: { dice: '2d6', type: 'bludgeoning' }, note: 'grovel' },
  'snicker-snack': { damage: { dice: '6d8', type: 'slashing' }, note: 'vorpal' },
  'vorpal-sword-2014': { damage: { dice: '6d8', type: 'slashing' }, note: 'vorpal' },
  'vorpal-sword': { damage: { dice: '6d8', type: 'slashing' }, note: 'vorpal' },
  'moonblade-2014': note('moonblade'),
  'pole-of-angling-2014': note('anglingPole'),
  moonblade: note('moonblade'),
};

/** The item's line, if it has one. */
export function itemLine(def: Pick<ItemDef, 'id'> | undefined): ItemLineSpec | undefined {
  if (!def) return undefined;
  return LINES[def.id] ?? LINES[def.id.replace(/-2014$/, '')];
}

/**
 * Effects written activations start, by item id (the activation's own button still spends the
 * charge or daily use): Boots of Speed double your Speed, Winged Boots give a Fly Speed.
 */
const ACTIVATION_EFFECTS: Record<string, (c: Character) => EffectBody> = {
  'boots-of-speed': (c) => ({ mods: [{ target: 'speed', value: Math.max(0, c.speed) }], notes: ['hasteSpeed'] }),
  // Drunk with its Use button (itemUse.ts adds this to the potion's own effect).
  'potion-of-speed': (c) => ({ mods: [{ target: 'speed', value: Math.max(0, c.speed) }] }),
  // HP maximum and current HP double.
  'potion-of-giant-size': (c) => ({ maxHp: Math.max(0, c.hp.max) }),
  'winged-boots': () => ({ notes: ['itemFly30'] }),
  'cloak-of-invisibility': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['itemInvisible'] }),
  'ring-of-invisibility': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['itemInvisible'] }),
  'cloak-of-the-bat': () => ({ notes: ['itemFly30'] }),
  'wings-of-flying': () => ({ notes: ['flySpeed'] }),
  'broom-of-flying': () => ({ notes: ['itemFly30'] }),
};

export function activationEffect(def: Pick<ItemDef, 'id'> | undefined, c: Character): EffectBody | undefined {
  if (!def) return undefined;
  const f = ACTIVATION_EFFECTS[def.id] ?? ACTIVATION_EFFECTS[def.id.replace(/-2014$/, '')];
  return f?.(c);
}

// ---------------------------------------------------------------------------------------------

export type ItemLineProblem = 'notActive' | 'used' | 'empty' | 'noCharges';

/** The line as it stands for this character and item: numbers worked out, what is left. */
export interface ItemLineView {
  spec: ItemLineSpec;
  dc?: number;
  ability?: Ability;
  damage?: string;
  damageType?: DamageType;
  half?: boolean;
  self?: boolean;
  heal?: string;
  roll?: string;
  /** Doses left; undefined while not counted yet (`doseDice` says how). */
  doses?: number;
  doseDice?: string;
  counter?: { value: number; max: number };
  /** The effect switch is on. */
  effectOn?: boolean;
  /** It has a button (something to roll, spend or start). */
  usable: boolean;
  /** The button switches the effect on and off instead of using the item. */
  switchOnly: boolean;
  problem?: ItemLineProblem;
  vars: Record<string, string | number>;
}

const effectId = (itemId: string) => `item:${itemId}:line`;
const diceOf = (d: string | ((c: Character) => string) | undefined, c: Character) => (typeof d === 'function' ? d(c) : d);

function lineDc(c: Character, dc: number | 'dex' | 'spell'): number {
  if (typeof dc === 'number') return dc;
  if (dc === 'spell') return spellSaveDC(c) ?? 8 + pbOf(c);
  return 8 + abilityModifier(c.abilities.dex) + pbOf(c);
}

/** Worn or attuned items work when active; others (a flask, a bead) only need to be carried. */
function activeProblem(c: Character, lib: ItemLib, item: Item): ItemLineProblem | undefined {
  const r = resolveItems(c, lib).find((x) => x.item.id === item.id);
  if (!r) return 'notActive';
  const needsActive = !!r.def?.attunement || !!r.def?.slot;
  return needsActive && !r.active ? 'notActive' : undefined;
}

/** The catalogue entry whose line the item uses: a custom item made from parts uses its magic part's. */
function lineDef(lib: ItemLib, item: Item): ItemDef | undefined {
  const part = (item.parts ?? []).map((id) => lib.items[id]).find((d) => !!itemLine(d));
  return part ?? findItemDef(lib, item);
}

export function itemLineView(c: Character, lib: ItemLib, item: Item): ItemLineView | undefined {
  const def = lineDef(lib, item);
  const spec = itemLine(def);
  if (!spec || !def) return undefined;
  const v: ItemLineView = { spec, usable: false, switchOnly: false, vars: spec.vars?.(c) ?? {} };
  if (spec.save) {
    v.dc = lineDc(c, spec.save.dc);
    v.ability = spec.save.ability;
  }
  if (spec.damage) {
    v.damage = diceOf(spec.damage.dice, c);
    v.damageType = spec.damage.type;
    v.half = spec.damage.half;
    v.self = spec.damage.self;
  }
  v.heal = diceOf(spec.heal, c);
  v.roll = diceOf(spec.roll, c) ?? spec.reduce ?? (spec.chance ? '1d100' : undefined);
  if (spec.counter) {
    const max = typeof spec.counter.max === 'function' ? spec.counter.max(c) : spec.counter.max;
    v.counter = { value: Math.min(max, item.counters?.line ?? spec.counter.start ?? 0), max };
  }
  const spend = spec.spend;
  if (spend && typeof spend === 'object') {
    v.doseDice = spend.doses;
    v.doses = item.counters?.doses;
  }
  if (spec.effect) v.effectOn = isActive(c, effectId(item.id));
  const acts = !!(spec.damage || spec.heal || spec.temp || spec.roll || spec.reduce || spec.chance || spend || spec.cures);
  v.switchOnly = !acts && !!spec.effect;
  v.usable = acts || !!spec.effect;
  v.problem = activeProblem(c, lib, item);
  if (!v.problem) {
    if (spend === 'stack' && item.quantity <= 0) v.problem = 'empty';
    else if (spend === 'once' && item.spellsUsed?.['line:once']) v.problem = 'used';
    else if (spend === 'charge' && def.charges && def.charges.max - (item.chargesUsed ?? 0) < 1) v.problem = 'noCharges';
    else if (v.doses !== undefined && v.doses <= 0) v.problem = 'empty';
  }
  return v;
}

export interface ItemLineResult {
  character: Character;
  /** What was rolled, in order: damage, healing, a reduction, a plain roll. */
  rolls: { kind: 'damage' | 'selfDamage' | 'heal' | 'reduce' | 'roll' | 'count'; dice: string; total: number }[];
  temp?: number;
  /** The chance came up (Mystery Key). */
  success?: boolean;
  effect?: string;
  effectEnded?: string;
}

/** Use the item's line: spend, roll, heal, start its effect. Undefined when it can't be used now. */
export function applyItemLine(c: Character, lib: ItemLib, itemId: string, rules: RuleSet, rng: Rng = Math.random): ItemLineResult | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  if (!item) return undefined;
  const v = itemLineView(c, lib, item);
  if (!v || !v.usable || v.problem) return undefined;
  const { spec } = v;
  const out: ItemLineResult = { character: c, rolls: [] };
  // An effect with nothing to spend or roll is a switch.
  if (v.switchOnly) {
    if (v.effectOn) {
      out.character = endEffect(c, effectId(itemId));
      out.effectEnded = item.name;
    } else {
      const { duration, ...body } = spec.effect!(c);
      out.character = startEffect(c, { id: effectId(itemId), name: item.name, source: item.name, duration, ...body });
      out.effect = item.name;
    }
    return out;
  }
  let ch = c;
  let it: Item = item;
  // ---- Pay ----
  if (spec.spend === 'once') it = { ...it, spellsUsed: { ...it.spellsUsed, 'line:once': 1 } };
  else if (spec.spend === 'charge') it = { ...it, chargesUsed: (it.chargesUsed ?? 0) + 1 };
  else if (spec.spend && typeof spec.spend === 'object') {
    let doses = it.counters?.doses;
    if (doses === undefined) {
      doses = roll(spec.spend.doses, rng).total;
      out.rolls.push({ kind: 'count', dice: spec.spend.doses, total: doses });
    }
    it = { ...it, counters: { ...it.counters, doses: Math.max(0, doses - 1) } };
  }
  // A chance item (Mystery Key) is used up only when it works.
  const spendOne = (x: Character) => (it.quantity > 1 ? upsertItem(x, { ...it, quantity: it.quantity - 1 }) : removeItem(x, it.id));
  if (spec.spend === 'stack' && !spec.chance) ch = spendOne(ch);
  else if (spec.spend !== 'stack') ch = upsertItem(ch, it);
  // ---- Roll ----
  if (v.damage) {
    const total = /^\d+$/.test(v.damage) ? Number(v.damage) : roll(v.damage, rng).total;
    out.rolls.push({ kind: v.self ? 'selfDamage' : 'damage', dice: v.damage, total });
  }
  if (v.heal) {
    const total = roll(v.heal, rng).total;
    out.rolls.push({ kind: 'heal', dice: v.heal, total });
    ch = heal(ch, total, rules).character;
  }
  if (spec.reduce) out.rolls.push({ kind: 'reduce', dice: spec.reduce, total: roll(spec.reduce, rng).total });
  const plain = diceOf(spec.roll, c);
  if (plain) out.rolls.push({ kind: 'roll', dice: plain, total: roll(plain, rng).total });
  if (spec.chance) {
    const n = roll('1d100', rng).total;
    out.rolls.push({ kind: 'roll', dice: '1d100', total: n });
    out.success = n <= spec.chance;
    if (out.success && spec.spend === 'stack') ch = spendOne(ch);
  }
  if (spec.temp) {
    out.temp = typeof spec.temp === 'number' ? spec.temp : roll(spec.temp, rng).total;
    ch = setTempHp(ch, out.temp).character;
  }
  if (spec.cures?.length) ch = { ...ch, conditions: ch.conditions.filter((x) => !spec.cures!.includes(x)) };
  if (spec.effect) {
    const { duration, ...body } = spec.effect(c);
    ch = startEffect(ch, { id: effectId(itemId), name: item.name, source: item.name, duration, ...body });
    out.effect = item.name;
  }
  out.character = { ...ch, updatedAt: Date.now() };
  return out;
}

/** Set the number the item keeps (Thief's Thimble Hit Points, Ring of Spell Storing levels). */
export function setLineCounter(c: Character, lib: ItemLib, itemId: string, value: number): Character | undefined {
  const item = c.inventory.find((i) => i.id === itemId);
  const v = item ? itemLineView(c, lib, item) : undefined;
  if (!item || !v?.counter) return undefined;
  const n = Math.max(0, Math.min(v.counter.max, Math.round(value)));
  return upsertItem(c, { ...item, counters: { ...item.counters, line: n } });
}

/** The ids with a line and with an activation effect (for the audit test). */
export const ITEM_LINE_IDS: readonly string[] = Object.keys(LINES);
export const ACTIVATION_EFFECT_IDS: readonly string[] = Object.keys(ACTIVATION_EFFECTS);
