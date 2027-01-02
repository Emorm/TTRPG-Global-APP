/**
 * Active effects: spells and features you switch on that change numbers for a while (Mage Armor,
 * Bless, Rage, Bladesong, Pact of the Blade…). Which spells and features have one is known here, by
 * content id or name, so 2014 copies and hand-added spells with the same name work too.
 */
import { gorgingBody } from './gorging';
import { DRUID_CIRCLE_EFFECTS } from './druidCircles';
import { WARLOCK_PATRON_EFFECTS } from './warlockPatrons';
import { WARLOCK_EFFECTS } from './warlock';
import { FIGHTER_EFFECTS } from './fighter';
import { afterEffectEnds, BARBARIAN_EFFECTS, isRageEffect, onRageStart } from './barbarian';
import { markNotes, RANGER_EFFECTS } from './ranger';
import { ROGUE_EFFECT_NOTES, ROGUE_EFFECTS } from './rogue';
import { SORCERER_EFFECTS } from './sorcerer';
import { BARD_EFFECTS } from './bard';
import { DIVINE_EFFECT_NOTES, PALADIN_EFFECTS } from './paladin';
import { CLERIC_EFFECTS } from './cleric';
import { SPECIES_EFFECT_NOTES, speciesEffect } from './species';
import { ITEM_EFFECT_NOTES } from './itemNotes';
import { SPELL_EFFECT_NOTES, SPELL_EFFECTS_MORE } from './spellEffects';
import { featEffect } from './featHooks';
import type { ActiveEffect, Character, DamageType, Feature, Spell } from './types';

/** What an effect does, without who started it. */
export type EffectBody = Omit<ActiveEffect, 'id' | 'name' | 'source' | 'spellId' | 'concentration'>;

/** Short reminders shown with an effect (keys of `effects.notes` in the strings). */
export const EFFECT_NOTES = [
  'rageAdvantage',
  // Barbarian (see barbarian.ts).
  'rageExtend',
  'rageLasts2014',
  'ragePersistent',
  'ragePersistent2014',
  'instinctivePounce',
  'primalKnowledge',
  'mindlessRage',
  'wildsEagle',
  'wildsWolf',
  'powerFalcon',
  'powerLion',
  'powerRam',
  'totemEagle',
  'totemTiger',
  'totemFly',
  'giantReach5',
  'giantReach10',
  'beastBite',
  'beastClaws',
  'beastTail',
  'frenzy2014',
  'rageOfTheGods',
  'sorrowForm',
  'branchesOfTheTree',
  'travelAlongTree',
  'mightyImpel',
  'battleragerCharge',
  'fanaticalFocus',
  'bladesongAdvantage',
  'pactWeapon',
  'hasteSpeed',
  'hasteAction',
  'markedTarget',
  'cursedTarget',
  'shieldTurn',
  'guidanceSkill',
  'resistanceType',
  'heroism',
  'protection',
  'recklessAgainst',
  'wardingBond',
  'attackersDisadvantage',
  'mirrorImage',
  'flySpeed',
  'invisibleEnds',
  'oneWeapon',
  'shillelagh',
  'gorged',
  'gorged_hulking',
  'gorged_large',
  'gorged_towering',
  'gorged_huge',
  'wetSurface',
  'climbSpeed',
  'enlarged',
  'waterBreathing',
  'elementalAttunement',
  'cloakOfShadows',
  'duplicity',
  'shadowform',
  'dispersion',
  'coronaOfLight',
  'tricksterBlessing',
  'vampiricEmbrace',
  'sacredWeapon',
  'halfCover',
  'holyNimbus',
  'elderChampion',
  'livingLegend',
  'frightfulAura',
  'crit19',
  'vowTarget',
  'dreadLord',
  'hoverFly20',
  'darkvision300',
  'savePenaltyD4',
  'initiativeDisadvantage',
  'intSaveDisadvantage',
  'destiny',
  'justice',
  'formOfDread',
  'hoverFlySpeed',
  'hoverFly30',
  'hexWarrior',
  'hexCurseAc',
  'shieldingAurora',
  'wrathOfTheWild',
  'frozenHaunt',
  'huntersLore',
  'skulkersMark',
  'tormentMark',
  'rimeMark',
  'preciseHunter',
  'multiattackDefense',
  'hoverFly10',
  'gatheredSwarm',
  'writhingTideUa',
  'guardianSoul',
  'rootedDefense',
  'guardianAura',
  'twoMinds',
  'shadowsInvisible',
  'feyInvisible',
  'elementalNode',
  // Bard (see bard.ts).
  'mantleOfMajesty',
  'unbreakableMajesty',
  'unbreakableMajesty2014',
  'countercharm',
  'mantleOfWhispers',
  'tumblingFool',
  // Sorcerer (see sorcerer.ts).
  'innateSorcerer',
  'visageAncestor',
  'ancestralMajesty',
  'ancestorsWard',
  'witheringAura',
  'abyssalRupture',
  'sorceryIncarnate',
  'arcaneApotheosis',
  'revelationInFlesh',
  'tranceOfOrder',
  'crownOfSpellfire',
  'faerzressForm',
  'umbralForm',
  'mantleOfFlame',
  'phoenixForm',
  'psychicAura',
  'lunarEmpowerment',
  'stoneSkin',
  'telepathicLink',
  'tempestuousFlight',
  'stormGuide',
  // Rogue (see rogue.ts).
  ...ROGUE_EFFECT_NOTES,
  // Paladin and Cleric (see paladin.ts).
  ...DIVINE_EFFECT_NOTES,
  // Species (see species.ts).
  ...SPECIES_EFFECT_NOTES,
  // Items (see itemLines.ts).
  ...ITEM_EFFECT_NOTES,
  // Spells (see spellEffects.ts).
  ...SPELL_EFFECT_NOTES,
] as const;
export type EffectNote = (typeof EFFECT_NOTES)[number];

/** 'short': ends on any rest (a minute to an hour). 'long': ends on a Long Rest. 'untilEnded': only by hand. */
export type EffectLasts = 'short' | 'long' | 'untilEnded';

interface Ctx {
  /** The 2014 version of the spell. */
  legacy: boolean;
  c: Character;
  /** Slot level it was cast with, when known. */
  slot?: number;
  /** The spell cast, for its casting ability (Heroism). */
  spell?: Spell;
  /** Choices made when cast (Enlarge or Reduce, the Enhance Ability ability, the Alter Self form). */
  options?: string[];
}

const SPELL_EFFECTS: Record<string, (x: Ctx) => EffectBody> = {
  'mage-armor': () => ({ baseAc: 13, lasts: 'long' }),
  'shield-of-faith': () => ({ mods: [{ target: 'ac', value: 2 }] }),
  bless: () => ({ mods: [{ target: 'attack', value: '1d4' }, { target: 'save', value: '1d4' }] }),
  barkskin: ({ legacy }) => ({ acMin: legacy ? 16 : 17 }),
  longstrider: () => ({ mods: [{ target: 'speed', value: 10 }] }),
  shield: () => ({ mods: [{ target: 'ac', value: 5 }], notes: ['shieldTurn'] }),
  haste: () => ({ mods: [{ target: 'ac', value: 2 }], notes: ['hasteSpeed', 'hasteAction'] }),
  guidance: ({ legacy }) => ({ mods: [{ target: 'check', value: '1d4' }], notes: legacy ? undefined : ['guidanceSkill'] }),
  resistance: ({ legacy }) => (legacy ? { mods: [{ target: 'save', value: '1d4' }] } : { notes: ['resistanceType'] }),
  'divine-favor': () => ({ mods: [{ target: 'damage', value: '1d4' }] }),
  // The extra damage is a line of its own on each hit (attacks.ts, SPELL_HIT_EXTRAS), typed and with the
  // right die (Foe Slayer: d10); a damage modifier here would add it a second time, untyped.
  // Hunter's Lore, Skulker's Mark, Torment and Hunter's Rime add what the mark does for you.
  'hunters-mark': ({ c }) => ({ notes: ['markedTarget', ...markNotes(c)] }),
  hex: () => ({ notes: ['cursedTarget'] }),
  'protection-from-evil-and-good': () => ({ notes: ['protection'] }),
  stoneskin: () => ({ resistances: ['bludgeoning', 'piercing', 'slashing'] }),
  'warding-bond': () => ({ mods: [{ target: 'ac', value: 1 }, { target: 'save', value: 1 }], resistances: ALL_DAMAGE, notes: ['wardingBond'] }),
  blur: () => ({ notes: ['attackersDisadvantage'] }),
  'mirror-image': () => ({ notes: ['mirrorImage'] }),
  fly: () => ({ notes: ['flySpeed'] }),
  invisibility: () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['invisibleEnds'] }),
  'greater-invisibility': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['attackersDisadvantage'] }),
  foresight: () => ({ mods: [{ target: 'attack', value: 0, advantage: true }, { target: 'check', value: 0, advantage: true }, { target: 'save', value: 0, advantage: true }], notes: ['attackersDisadvantage'], lasts: 'long' }),
  'holy-aura': () => ({ mods: [{ target: 'save', value: 0, advantage: true }], notes: ['attackersDisadvantage'] }),
  'protection-from-energy': () => ({ pickResistance: ['acid', 'cold', 'fire', 'lightning', 'thunder'] }),
  'elemental-weapon': () => ({ mods: [{ target: 'attack', value: 1 }, { target: 'damage', value: '1d4' }], notes: ['oneWeapon'] }),
  'magic-weapon': () => ({ mods: [{ target: 'attack', value: 1 }, { target: 'damage', value: 1 }], notes: ['oneWeapon'] }),
  'crusaders-mantle': () => ({ mods: [{ target: 'damage', value: '1d4' }] }),
  'spirit-shroud': () => ({ mods: [{ target: 'damage', value: '1d8' }] }),
  shillelagh: () => ({ attackAbility: 'wis', notes: ['shillelagh'] }),
  // +5 Hit Point maximum and current HP, +5 more per slot level above 2; 8 hours.
  aid: ({ slot }) => ({ maxHp: 5 * Math.max(1, (slot ?? 2) - 1), lasts: 'long' }),
  // Heroism, Enlarge/Reduce, Beacon of Hope, Darkvision, Mind Blank… (see spellEffects.ts).
  ...SPELL_EFFECTS_MORE,
};

/** Every damage type but Force (Superior Defense, Warding Bond's 'all damage' is close enough to list). */
const ALL_DAMAGE: ActiveEffect['resistances'] = ['acid', 'bludgeoning', 'cold', 'fire', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];

/** The character has a feature with this name. */
const has = (c: Character, name: string) => c.features.some((f) => f.name === name);

const FEATURE_EFFECTS: Record<string, (x: Ctx) => EffectBody | undefined> = {
  // Noble Genies: Resistance for you and allies in your aura, the type switchable each turn.
  'aura-of-elemental-shielding': () => ({ pickResistance: ['acid', 'cold', 'fire', 'lightning', 'thunder'] }),
  // INT for weapon attack and damage rolls while it lasts (Heroes of Faerûn, and 2014).
  // 2014 Song of Victory (Bladesinging 14): INT to melee weapon damage while it is on.
  bladesong: ({ c }) => ({
    attackAbility: 'int',
    mods: [
      { target: 'ac', value: 'mod:int', min: 1 },
      { target: 'speed', value: 10 },
      { target: 'check', value: 0, skill: 'acrobatics', advantage: true },
      { target: 'concentration', value: 'mod:int', min: 1 },
      ...(c.features.some((f) => f.name === 'Song of Victory' && /Bladesong/.test(f.description ?? '')) ? [{ target: 'damage' as const, value: 'mod:int' as const, min: 1, weapon: 'melee' as const, label: 'Song of Victory' }] : []),
    ],
    notes: ['bladesongAdvantage'],
  }),
  // The 2014 feats' −5 to hit / +10 damage, switched on before the attacks.
  'great-weapon-master': ({ legacy }) => (legacy ? { mods: [{ target: 'attack', value: -5, property: 'Heavy', weapon: 'melee' }, { target: 'damage', value: 10, property: 'Heavy', weapon: 'melee' }], lasts: 'untilEnded' } : undefined),
  sharpshooter: ({ legacy }) => (legacy ? { mods: [{ target: 'attack', value: -5, weapon: 'ranged' }, { target: 'damage', value: 10, weapon: 'ranged' }], lasts: 'untilEnded' } : undefined),
  'superior-defense': () => ({ resistances: ALL_DAMAGE }),
  'elemental-attunement': () => ({ notes: ['elementalAttunement'] }),
  'cloak-of-shadows': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['cloakOfShadows', 'attackersDisadvantage'] }),
  // Cleric domains (2024 and extended sources).
  'blessing-of-the-trickster': () => ({ mods: [{ target: 'check', skill: 'stealth', value: 0, advantage: true }], notes: ['tricksterBlessing'], lasts: 'long' }),
  'invoke-duplicity': () => ({ notes: ['duplicity'] }),
  // 2014 Trickery (and Ambition) names.
  'channel-divinity-invoke-duplicity': () => ({ notes: ['duplicity'] }),
  'channel-divinity-cloak-of-shadows': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], notes: ['invisibleEnds'] }),
  'corona-of-light': () => ({ notes: ['coronaOfLight'] }),
  'divine-foreknowledge': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }, { target: 'check', value: 0, advantage: true }, { target: 'save', value: 0, advantage: true }] }),
  // +1d6 on one damage roll of a Psychic or Necrotic slot spell; Vampiric Embrace (level 17) heals as much.
  shadowform: ({ c }) => ({ notes: c.features.some((f) => f.name === 'Vampiric Embrace') ? ['shadowform', 'vampiricEmbrace'] : ['shadowform'], spellDamage: { dice: '1d6', types: ['psychic', 'necrotic'], slotOnly: true } }),
  dispersion: () => ({ resistances: ALL_DAMAGE, notes: ['dispersion'] }),
  // Paladin (2024; the 2014 oaths share the names). Channel Divinity options are paid by the switch.
  // Sacred Weapon: CHA to attack rolls with the imbued weapon (2024: a melee weapon; 2014: any weapon).
  'sacred-weapon': ({ legacy }) => ({ mods: [{ target: 'attack', value: 'mod:cha', min: 1, ...(legacy ? {} : { weapon: 'melee' as const }) }], notes: ['sacredWeapon'] }),
  // Half Cover: +2 AC and DEX saves until the start of your next turn.
  'smite-of-protection': () => ({ mods: [{ target: 'ac', value: 2 }, { target: 'save', value: 2, ability: 'dex' }], notes: ['halfCover'] }),
  'holy-nimbus': () => ({ notes: ['holyNimbus'] }),
  'elder-champion': () => ({ notes: ['elderChampion'] }),
  'peerless-athlete': () => ({ mods: [{ target: 'check', value: 0, skill: 'athletics', advantage: true }, { target: 'check', value: 0, skill: 'acrobatics', advantage: true }] }),
  'living-legend': () => ({ mods: [{ target: 'check', value: 0, ability: 'cha', advantage: true }], notes: ['livingLegend'] }),
  'living-myth': () => ({ mods: [{ target: 'check', value: 0, ability: 'cha', advantage: true }], notes: ['livingLegend'] }),
  'vow-of-enmity': () => ({ mods: [{ target: 'attack', value: 0, advantage: true, vs: 'marked' }], notes: ['vowTarget'] }),
  'avenging-angel': () => ({ notes: ['flySpeed', 'frightfulAura'] }),
  'noble-scion': () => ({ notes: ['flySpeed'] }),
  'dread-lord': () => ({ notes: ['dreadLord'] }),
  'holy-deliverance': () => ({}),
  'eternal-spellguard': () => ({ mods: [{ target: 'save', value: 0, advantage: true, vs: 'spells' }] }),
  'watchers-will': () => ({ mods: [{ target: 'save', value: 0, ability: ['int', 'wis', 'cha'], advantage: true }] }),
  'emissary-of-peace': () => ({ mods: [{ target: 'check', value: 5, skill: 'persuasion' }] }),
  'invincible-conqueror': () => ({ resistances: [...ALL_DAMAGE!, 'force'], notes: ['crit19'] }),
  'exalted-champion': () => ({ mods: [{ target: 'save', value: 0, ability: 'wis', advantage: true }], resistances: ['bludgeoning', 'piercing', 'slashing'] }),
  'legendary-strike': () => ({ notes: ['crit19'] }),
  // Druid circles (2024). Wrath of the Sea: Stormborn (Sea 10) adds a Fly Speed and three Resistances.
  // Moonlight Step (Moon 10): Advantage on the next attack roll this turn; ends after that roll.
  'moonlight-step': () => ({ mods: [{ target: 'attack', value: 0, advantage: true }], endsOnAttack: true }),
  'wrath-of-the-sea': ({ c }) => (has(c, 'Stormborn') ? { resistances: ['cold', 'lightning', 'thunder'], notes: ['flySpeed'] } : {}),
  // Starry Form (Full of Stars) and its Dragon constellation ('Starry Form: Dragon') are in druidCircles.ts.
  // Nature's Sanctuary: Half Cover inside the Cube (+2 AC and DEX saves).
  // Fortified Position (Artillerist 15): Half Cover within 10 ft of a cannon.
  'fortified-position': () => ({ mods: [{ target: 'ac', value: 2 }, { target: 'save', value: 2, ability: 'dex' }], notes: ['halfCover'] }),
  'natures-sanctuary': () => ({ mods: [{ target: 'ac', value: 2 }, { target: 'save', value: 2, ability: 'dex' }], notes: ['halfCover'] }),
  // Ocean Abyss Naga.
  gorging: () => gorgingBody(1),
  'slick-body': () => ({ mods: [{ target: 'save', value: 0, ability: 'dex', advantage: true }], notes: ['wetSurface'], lasts: 'untilEnded' }),
  // Druid circles (2014, playtest and extended sources); see druidCircles.ts.
  ...DRUID_CIRCLE_EFFECTS,
  // Warlock patrons (2014 and playtest); see warlockPatrons.ts.
  ...WARLOCK_PATRON_EFFECTS,
  // Warlock (2024 patrons; Fiendish Resilience of both editions); see warlock.ts.
  ...WARLOCK_EFFECTS,
  // Fighter archetypes (Rune Knight, Samurai, Psi Warrior); see fighter.ts.
  ...FIGHTER_EFFECTS,
  // Barbarian (Rage with its path's additions, Reckless Attack, Rage of the Gods); see barbarian.ts.
  ...BARBARIAN_EFFECTS,
  // Ranger (Nature's Veil, Hide in Plain Sight, Hollow Warden, Winter Walker); see ranger.ts.
  ...RANGER_EFFECTS,
  // Rogue (Steady Aim, Assassinate, Psychic Veil, Ghost Walk…); see rogue.ts.
  ...ROGUE_EFFECTS,
  // Bard (Mantle of Majesty, Unbreakable Majesty, Countercharm 2014…); see bard.ts.
  ...BARD_EFFECTS,
  // Sorcerer (Innate Sorcery with its subclass additions, Trance of Order, wings and forms); see sorcerer.ts.
  ...SORCERER_EFFECTS,
  // Paladin and Cleric features (Purity of Spirit, Twilight Shroud…); see paladin.ts and cleric.ts.
  ...PALADIN_EFFECTS,
  ...CLERIC_EFFECTS,
};

/** "Hunter's Mark (2014)" → 'hunters-mark'. */
export function effectKey(name: string): string {
  return name
    .replace(/\s*\(2014\)\s*$/, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function spellKey(s: Pick<Spell, 'spellId' | 'name'>): { key: string; legacy: boolean } {
  if (s.spellId) return { key: s.spellId.replace(/-2014$/, ''), legacy: s.spellId.endsWith('-2014') };
  return { key: effectKey(s.name), legacy: /\(2014\)\s*$/.test(s.name) };
}

/** The effect this spell turns on for you, if it has one. */
export function spellEffect(c: Character, s: Spell, slot?: number, options?: string[]): ActiveEffect | undefined {
  const { key, legacy } = spellKey(s);
  const make = SPELL_EFFECTS[key];
  if (!make) return undefined;
  return { id: `spell:${s.id}`, name: s.name, source: s.name, spellId: s.id, concentration: s.concentration || undefined, ...make({ legacy, c, slot: slot ?? (s.level || undefined), spell: s, options }) };
}

/** The effect this feature turns on, if it has one (Rage, Bladesong, Pact of the Blade). */
export function featureEffect(c: Character, f: Pick<Feature, 'id' | 'name'>): ActiveEffect | undefined {
  // A 2014 subclass's feature keeps its plain name; its source says 2014 ("Oath of Devotion (2014) 3").
  const source = (f as Partial<Feature>).source ?? c.features.find((x) => x.id === f.id)?.source ?? '';
  // Species traits (Large Form, Stonecunning, Shell Defense…); see species.ts.
  const trait = (f as Partial<Feature>).origin ? (f as Feature) : c.features.find((x) => x.id === f.id);
  const sp = trait && speciesEffect(c, trait);
  if (sp) return { id: `feature:${f.id}`, name: f.name, source: f.name, ...sp };
  // Feats (Defensive Duelist, Boon of the Night Spirit, Grappler…); see featHooks.ts.
  const ft = trait && featEffect(c, trait);
  if (ft) return { id: `feature:${f.id}`, name: f.name, source: f.name, ...ft };
  const body = FEATURE_EFFECTS[effectKey(f.name)]?.({ legacy: /\(2014\)\s*$/.test(f.name) || /\(2014\)/.test(source), c });
  if (!body) return undefined;
  return { id: `feature:${f.id}`, name: f.name, source: f.name, ...body };
}

/** Pick the Resistance type of an effect that offers one (Protection from Energy, Aura of Elemental Shielding). */
export function pickEffectResistance(c: Character, effectId: string, type: DamageType): Character {
  return { ...c, effects: (c.effects ?? []).map((e) => (e.id === effectId && e.pickResistance?.includes(type) ? { ...e, picked: type } : e)), updatedAt: Date.now() };
}

export function isActive(c: Character, id: string): boolean {
  return (c.effects ?? []).some((e) => e.id === id);
}

/** Hit Point maximum added by active effects (Aid). */
export const effectsMaxHp = (effects: ActiveEffect[] | undefined): number => (effects ?? []).reduce((n, e) => n + (e.maxHp ?? 0), 0);

/**
 * Set the effects, moving the Hit Point maximum with them: a raise adds to current HP too; a drop
 * only keeps current HP within the new maximum.
 */
function withEffects(c: Character, effects: ActiveEffect[]): Character {
  const delta = effectsMaxHp(effects) - effectsMaxHp(c.effects);
  const next = { ...c, effects: effects.length ? effects : undefined };
  if (!delta) return next;
  const max = Math.max(1, c.hp.max + delta);
  const current = delta > 0 ? c.hp.current + delta : Math.min(c.hp.current, max);
  return { ...next, hp: { ...c.hp, max, current } };
}

/** Switch an effect on. The same effect again replaces the old one (effects with one name don't stack). */
export function startEffect(c: Character, e: ActiveEffect): Character {
  const rest = (c.effects ?? []).filter((x) => x.id !== e.id && x.name !== e.name);
  // Entering a Rage ends Concentration (and Charmed and Frightened with Mindless Rage).
  const next = withEffects(isRageEffect(e) ? onRageStart(c) : c, [...rest, e]);
  // Temporary Hit Points it gives (Symbiotic Entity) don't add up with others: the higher number stays.
  const temp = e.tempHp && e.tempHp > next.hp.temp ? { hp: { ...next.hp, temp: e.tempHp } } : {};
  return { ...next, ...temp, updatedAt: Date.now() };
}

export function endEffect(c: Character, id: string): Character {
  const ended = (c.effects ?? []).find((e) => e.id === id);
  const next = withEffects(c, (c.effects ?? []).filter((e) => e.id !== id));
  // Temporary HP that vanish with it (Vitality of the Tree), the 2014 Frenzy's Exhaustion.
  return { ...(ended ? afterEffectEnds(next, ended) : next), updatedAt: Date.now() };
}

/** After an attack roll: effects that last only for the next attack (Moonlight Step) end. */
export function endEffectsOnAttack(c: Character): Character {
  if (!c.effects?.some((e) => e.endsOnAttack)) return c;
  return { ...withEffects(c, c.effects.filter((e) => !e.endsOnAttack)), updatedAt: Date.now() };
}

/** Effects that need Concentration end when Concentration on their spell ends. */
export function pruneEffects(c: Character): Character {
  if (!c.effects?.length) return c;
  const keep = c.effects.filter((e) => !e.concentration || !e.spellId || c.concentration?.spellId === e.spellId);
  if (keep.length === c.effects.length) return c;
  return withEffects(c, keep);
}

/** A rest ends short effects; a Long Rest also ends long ones (Mage Armor). */
export function endEffectsOnRest(c: Character, rest: 'short' | 'long'): Character {
  if (!c.effects?.length) return c;
  const keep = c.effects.filter((e) => e.lasts === 'untilEnded' || (rest === 'short' && e.lasts === 'long'));
  return withEffects(c, keep);
}
