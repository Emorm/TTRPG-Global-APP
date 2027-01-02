/**
 * Writes a Build onto a Character: everything the builder decides is regenerated, everything the
 * player added by hand on the sheet is kept.
 *
 * Generated features, spells and attacks have ids starting with `b:` and are replaced on every apply
 * (keeping how many uses were spent). Starting equipment is added once (applyStartingEquipment).
 */
import { findArmor, findWeapon } from '../../content/srd/equipment';
import type { Size, SpellDef } from '../../content/types';
import { newId } from '../factory';
import { pruneSummons } from '../companions';
import { autoStore, containerSpec } from '../containers';
import { effectsMaxHp, pruneEffects } from '../effects';
import { applyItems, findItemDef, stripItems } from '../items';
import { withFormStats } from '../wildShape';
import { withVersionTag } from '../versions';
import { proficiencyBonus } from '../abilities';
import type { AttackRules, Character, CharacterClass, Feature, HitDie, Item, Overrides, Skill, Spell, SpellCasting } from '../types';
import type { Build } from './build';
import type { Library } from './library';
import { withPremadeComponents } from './premadeComponents';
import { resolve, type Resolution, type ResolvedSpell } from './resolve';

export const BUILD_PREFIX = 'b:';

/** What a sheet spell copies from its compendium entry (the rest says how this character casts it). */
export function spellFields(def: SpellDef): Pick<Spell, 'spellId' | 'school' | 'name' | 'level' | 'concentration' | 'ritual' | 'notes' | 'castingTime' | 'range' | 'duration' | 'components' | 'attackOrSave' | 'effect' | 'upcast'> {
  return {
    spellId: def.id,
    school: def.school,
    // "Summon Greater Demon (2014)": older and playtest spells say so on the sheet too.
    name: withVersionTag(def.name, def.source),
    level: def.level,
    concentration: def.concentration,
    ritual: def.ritual,
    notes: def.text,
    castingTime: def.castingTime,
    range: def.range,
    duration: def.duration,
    components: { v: def.components.v, s: def.components.s, m: !!def.components.m },
    attackOrSave: def.attackOrSave,
    effect: def.effect,
    upcast: def.upcast,
  };
}
const isGenerated = (id: string) => id.startsWith(BUILD_PREFIX);

/** A feature's cost (FeatureDef.cost) as the sheet id of the feature it spends, from the same class if it can. */
function costOf(f: Resolution['features'][number], all: Resolution['features']): Feature['cost'] {
  if (!f.cost) return undefined;
  const owners = all.filter((x) => x.id === f.cost!.feature && x.uses);
  const owner = owners.find((x) => x.classId === f.classId) ?? owners[0];
  return owner ? { featureId: `${BUILD_PREFIX}${owner.key}`, amount: f.cost.amount ?? 1, optional: f.cost.optional, orSlot: f.cost.orSlot } : undefined;
}

/** One Hit Dice pool per die size when the classes use more than one size; spent dice are kept. */
function hitDiceFor(res: Resolution, ch: Character): Character['hitDice'] {
  const die = res.classes[0]?.def.hitDie ?? ch.hitDice.die;
  const sizes = new Map<HitDie, number>();
  for (const cl of res.classes) sizes.set(cl.def.hitDie, (sizes.get(cl.def.hitDie) ?? 0) + cl.level);
  if (sizes.size < 2) return { die, spent: Math.min(ch.hitDice.spent, res.level) };
  const pools = [...sizes].sort((a, b) => b[0] - a[0]).map(([d, count]) => ({ die: d, count, spent: Math.min(ch.hitDice.pools?.find((p) => p.die === d)?.spent ?? 0, count) }));
  return { die, spent: pools.reduce((n, p) => n + p.spent, 0), pools };
}

const SIZE_NAMES: Record<Size, string> = { tiny: 'Tiny', small: 'Small', medium: 'Medium', large: 'Large' };

/**
 * Bump when built-in class, species or feat content changes in a way saved characters should pick
 * up (uses, pools, dice, costs). Builder characters made from older content are remade once.
 */
export const CONTENT_REVISION = 11;

export function applyBuild(stored: Character, build: Build, lib: Library, res: Resolution = resolve(build, lib)): Character {
  // Work from the numbers without item effects; applyItems puts them back at the end.
  const ch = stripItems(stored);
  const species = build.speciesId ? lib.species[build.speciesId] : undefined;
  const bg = build.backgroundId ? lib.backgrounds[build.backgroundId] : undefined;
  const first = res.classes[0];

  const classes: CharacterClass[] = res.classes.map((c) => ({
    classId: c.def.id,
    name: c.def.name,
    level: c.level,
    subclass: c.subclassName,
    hitDie: c.def.hitDie,
    caster: c.spellcasting && c.level >= (c.spellcasting.fromLevel ?? 1) ? c.spellcasting.kind : 'none',
    spellAbility: c.spellcasting?.ability,
  }));

  // ---- Features (keep spent uses) ----
  const oldFeatures = new Map(ch.features.map((f) => [f.id, f]));
  const generatedFeatures: Feature[] = res.features
    .filter((f) => !f.hidden)
    .map((f) => {
      const id = `${BUILD_PREFIX}${f.key}`;
      const old = oldFeatures.get(id);
      return {
        id,
        name: f.name,
        source: f.source,
        description: f.text,
        level: f.level,
        origin: f.origin,
        activation: f.activation,
        roll: f.roll,
        uses: f.uses ? { ...f.uses, used: Math.min(old?.uses?.used ?? 0, f.uses.max), ...(old?.uses?.locked ? { locked: old.uses.locked } : {}) } : undefined,
        cost: costOf(f, res.features),
      };
    });

  // ---- Spells ----
  const oldSpells = new Map(ch.spells.map((s) => [s.id, s]));
  const bySpell = new Map<string, Spell>();
  const castingAbility = first?.spellcasting?.ability;
  const casterOf = (classId?: string) => classes.find((c) => c.classId === classId)?.caster ?? 'none';
  /** Class and subclass spells use the class's slots; species, feat and background spells get free casts. */
  const castFor = (level: number, origin: Spell['origin'], classId: string | undefined, cast: ResolvedSpell['cast'], old?: Spell): SpellCasting => {
    if (level === 0 || cast?.atWill) return { mode: 'atWill' };
    // Free casts that spend the granting feature's uses (Favored Enemy): the feature keeps the count.
    if (cast?.featureId) return { mode: 'free', featureId: cast.featureId, skipConcentration: cast.skipConcentration, slots: !cast.noSlots };
    if (cast?.free === undefined && (origin === 'class' || origin === 'subclass')) {
      const kind = casterOf(classId);
      if (kind === 'pact') return { mode: 'pact' };
      if (kind !== 'none') return { mode: 'slot' };
    }
    const max = cast?.free === 'pb' ? proficiencyBonus(res.level) : (cast?.free ?? 1);
    const used = Math.min(old?.cast?.free?.used ?? 0, max);
    return { mode: 'free', free: { max, used, recharge: cast?.recharge ?? 'long' }, slots: !cast?.noSlots, ...(cast?.slotOnce ? { slotOnce: true } : {}) };
  };
  const addSpell = (
    id: string,
    opts: { prepared: boolean; alwaysPrepared: boolean; origin: Spell['origin']; ability?: string; source: string; classId?: string; from?: string; cast?: ResolvedSpell['cast'] },
  ) => {
    const def = lib.spells[id];
    if (!def) return;
    const sid = `${BUILD_PREFIX}${id}`;
    const existing = bySpell.get(sid);
    if (existing && (existing.alwaysPrepared || !opts.alwaysPrepared) && (existing.prepared || !opts.prepared)) {
      // A free cast from a feature on a spell you already cast with slots (Mapping Magic's Faerie Fire,
      // a subclass spell): keep both, the free use and the slots.
      const free = castFor(def.level, opts.origin, opts.classId, opts.cast, oldSpells.get(sid));
      // Pact slots too (Steps of the Fey's Misty Step, Tyrant's Herald's Command on a Warlock).
      if (free.mode === 'free' && (existing.cast?.mode === 'slot' || existing.cast?.mode === 'pact')) bySpell.set(sid, { ...existing, cast: { ...free, slots: true } });
      return;
    }
    const abilityNote = opts.ability && opts.ability !== castingAbility ? `Casts with ${opts.ability.toUpperCase()}. ` : '';
    let cast = castFor(def.level, opts.origin, opts.classId, opts.cast, oldSpells.get(sid));
    // The same the other way round: a free cast came first, then the spell as a subclass spell.
    if (existing?.cast?.mode === 'free' && (cast.mode === 'slot' || cast.mode === 'pact')) cast = { ...existing.cast, slots: true };
    bySpell.set(sid, {
      ...spellFields(def),
      id: sid,
      classId: opts.classId,
      from: opts.from,
      cast,
      prepared: opts.prepared || def.level === 0,
      alwaysPrepared: def.level > 0 && opts.alwaysPrepared ? true : undefined,
      notes: `${abilityNote}${def.text}`,
      origin: opts.origin,
      attackOrSave: def.attackOrSave ?? oldSpells.get(sid)?.attackOrSave,
    });
  };
  for (const c of res.choices) {
    if (c.key.endsWith('/spellbook') || c.key.endsWith('/copied')) for (const id of c.picks) addSpell(id, { prepared: false, alwaysPrepared: false, origin: 'class', source: c.owner, classId: c.classId, from: c.owner });
  }
  for (const s of res.spells) {
    // A class's own prepared spells and cantrips; a feat's cantrips (Magic Initiate) keep the feat as their source.
    const fromClassList = !!s.classId && (s.choiceKey?.endsWith('/prepared') || s.choiceKey?.endsWith('/cantrips'));
    addSpell(s.id, { prepared: true, alwaysPrepared: !fromClassList && s.alwaysPrepared, origin: s.origin, ability: s.ability, source: s.source, classId: s.classId, from: fromClassList ? undefined : s.from, cast: s.cast });
  }

  // ---- Skills ----
  const skills: Partial<Record<Skill, 0 | 1 | 2>> = {};
  for (const s of res.grants.skills) skills[s] = 1;
  for (const s of res.grants.expertise) skills[s] = 2;

  // ---- HP: keep damage taken ----
  // Measured on the stored numbers: items raise HP max and current HP alike, so the damage is the same.
  const damage = Math.max(0, stored.hp.max - stored.hp.current);
  const ov = ch.overrides?.stats;
  // Aid and the like keep their raise through a rebuild.
  const maxHp = (ov?.maxHp ?? res.maxHp) + effectsMaxHp(ch.effects);
  const hp = { ...ch.hp, max: maxHp, current: Math.max(0, Math.min(maxHp, maxHp - damage)) };

  // The player's typed-over skills (0 takes a proficiency away).
  for (const [s, v] of Object.entries(ov?.skills ?? {}) as [Skill, 0 | 1 | 2][]) {
    if (v) skills[s] = v;
    else delete skills[s];
  }
  const senses = ov?.senses ?? [res.grants.darkvision ? `Darkvision ${res.grants.darkvision} ft` : '', ...res.grants.senses].filter(Boolean).join('; ');
  const union = <T extends string>(a: T[], b: Iterable<string>) => [...new Set([...a, ...(b as Iterable<T>)])];

  const base: Character = {
    ...ch,
    species: species?.name ?? ch.species,
    className: first?.def.name ?? ch.className,
    subclass: first?.subclassName,
    background: bg?.name ?? ch.background,
    size: ov?.size ?? SIZE_NAMES[build.size ?? species?.sizes[0] ?? 'medium'],
    level: res.level,
    classes,
    casterType: ov?.casterType ?? classes[0]?.caster,
    spellcastingAbility: ov?.spellcastingAbility ?? classes.find((c) => c.spellAbility && c.caster !== 'none')?.spellAbility,
    abilities: { ...res.abilities, ...ov?.abilities },
    savingThrows: ov?.saves ? [...ov.saves] : [...res.grants.saves],
    skills,
    speed: ov?.speed ?? (species?.speed ?? 30) + res.grants.speed,
    hp,
    hitDice: hitDiceFor(res, ch),
    ...applyItemEdits([...ch.features.filter((f) => !isGenerated(f.id)), ...generatedFeatures], [...ch.spells.filter((s) => !isGenerated(s.id)), ...bySpell.values()], ch.overrides),
    spellBonuses: res.spellBonuses.length ? res.spellBonuses : undefined,
    mods: res.mods.length ? res.mods : undefined,
    training: {
      armor: ov?.armor ? [...ov.armor] : [...res.grants.armor],
      weapons: ov?.weapons ? [...ov.weapons] : [...res.grants.weapons],
      otherWeapons: ov?.otherWeapons ?? [...res.grants.otherWeapons].join(', '),
      tools: ov?.tools ?? [...res.grants.tools].join(', '),
      languages: ov?.languages ?? [...res.grants.languages].join(', '),
      masteries: [...res.grants.masteries],
    },
    acRules: {
      defense: res.features.some((f) => f.id === 'defense') || undefined,
      formulas: res.grants.unarmoredAc.length ? res.grants.unarmoredAc : undefined,
      bonus: res.grants.ac || undefined,
      mediumDexCap: res.grants.mediumArmorDex || undefined,
    },
    attackRules: attackRulesOf(res.features),
    unarmed: res.grants.unarmed,
    senses,
    defenses: {
      ...ch.defenses,
      resistances: union(ch.defenses.resistances, res.grants.resistances),
      immunities: union(ch.defenses.immunities, res.grants.immunities),
      vulnerabilities: union(ch.defenses.vulnerabilities, res.grants.vulnerabilities),
      conditionImmunities: union(ch.defenses.conditionImmunities, res.grants.conditionImmunities),
      exhaustionImmune: res.grants.exhaustionImmunity || ch.defenses.exhaustionImmune || undefined,
    },
    build,
    contentRevision: CONTENT_REVISION,
    updatedAt: Date.now(),
  };
  return applyItems({ ...base, attacks: ch.attacks.filter((a) => !isGenerated(a.id)) }, lib);
}

/** The starting items and gold the build's equipment picks give. */
export function startingEquipment(build: Build, lib: Library): { items: Item[]; gold: number } {
  const items: Item[] = [];
  let gold = 0;
  const sources = [
    { eq: build.classes[0] ? lib.classes[build.classes[0].classId]?.equipment : undefined, pick: build.equipment.classPick },
    { eq: build.backgroundId ? lib.backgrounds[build.backgroundId]?.equipment : undefined, pick: build.equipment.backgroundPick },
  ];
  for (const { eq, pick } of sources) {
    if (!eq) continue;
    if (pick === 'gold') {
      gold += eq.goldInstead;
      continue;
    }
    gold += eq.gold;
    for (const raw of eq.items) {
      // "Gaming Set (same as above)" and the like become the tool the player picked.
      const toolPick = build.choices['bg/tool']?.[0];
      // "Musical Instrument (your choice)" (a Bard's kit) or "Artisan's Tools or Musical Instrument (the
      // one chosen for your tool proficiency)" (a Monk's): one of the class's own picks not already packed.
      const classId = build.classes[0]?.classId;
      const ownPick = /\((your choice|the one chosen\b[^)]*)\)/i.test(raw.name)
        ? [...(build.choices[`c:${classId}/instruments`] ?? []), ...(build.choices[`c:${classId}/tool`] ?? [])].find((n) => !items.some((i) => i.name === n))
        : undefined;
      const it = ownPick ? { ...raw, name: ownPick } : toolPick && /same as above/i.test(raw.name) ? { ...raw, name: toolPick } : raw;
      const armor = findArmor(it.name);
      const weapon = findWeapon(it.name);
      const def = findItemDef(lib, it);
      items.push({
        id: newId(),
        itemId: def?.id,
        name: it.name,
        kind: it.kind ?? 'gear',
        quantity: it.quantity ?? 1,
        weight: it.weight ?? def?.weight ?? armor?.weight ?? weapon?.weight ?? 0,
        equipped: !!armor || !!weapon,
        requiresAttunement: false,
        attuned: false,
        notes: '',
      });
    }
  }
  return { items, gold };
}

/**
 * Starting above level 1 (2024 Player's Handbook guide; the GM decides): extra gold on top of the
 * normal starting equipment, and magic items of these rarities for the GM to pick.
 */
export function higherLevelStart(level: number): { gold: number; perRoll: number; items: { common: number; uncommon: number; rare: number; veryRare: number } } | undefined {
  if (level >= 17) return { gold: 20000, perRoll: 250, items: { common: 2, uncommon: 4, rare: 3, veryRare: 1 } };
  if (level >= 11) return { gold: 5000, perRoll: 250, items: { common: 2, uncommon: 3, rare: 1, veryRare: 0 } };
  if (level >= 5) return { gold: 500, perRoll: 25, items: { common: 1, uncommon: 1, rare: 0, veryRare: 0 } };
  if (level >= 2) return { gold: 0, perRoll: 0, items: { common: 1, uncommon: 0, rare: 0, veryRare: 0 } };
  return undefined;
}

/** Roll the extra gold: the table's gold plus 1d10 × its multiplier. */
export function rollHigherGold(level: number, rng: () => number = Math.random): number {
  const s = higherLevelStart(level);
  if (!s) return 0;
  return s.gold + (s.perRoll ? (Math.floor(rng() * 10) + 1) * s.perRoll : 0);
}

/** Add the starting equipment once, then re-apply the build (AC and attacks depend on it). */
export function applyStartingEquipment(ch: Character, build: Build, lib: Library): Character {
  if (build.equipment.applied) return applyBuild(ch, build, lib);
  const { items, gold } = startingEquipment(build, lib);
  const nextBuild: Build = { ...build, equipment: { ...build.equipment, applied: true } };
  // Arrows and Bolts go into the Quiver or case that comes with them.
  const inventory = [...items.filter((i) => containerSpec(lib, i)), ...items.filter((i) => !containerSpec(lib, i))].reduce<Item[]>((all, item) => [...all, autoStore({ inventory: all }, lib, item)], [...ch.inventory]);
  const withItems: Character = { ...ch, inventory, currency: { ...ch.currency, gp: ch.currency.gp + gold + (build.equipment.higherGold ?? 0) } };
  // Premades also get the costly components of their spells (a Cleric's diamond for Revivify).
  return withPremadeComponents(applyBuild(withItems, nextBuild, lib), lib);
}

/**
 * Bring a builder character's feature bonuses up to date with the content (a feature that gained a
 * bonus in an app update counts at once), then work out item effects again. Cheap enough for every
 * load and save; it does not touch anything else the builder writes.
 */
export function refreshCharacter(ch: Character, lib: Library): Character {
  const res = ch.build ? resolve(ch.build, lib) : undefined;
  // Content changed in an update (a feature gained a pool, dice or a cost): remake the builder parts once.
  if (ch.build && res && (ch.contentRevision ?? 0) < CONTENT_REVISION) {
    return refreshCharacter({ ...applyBuild(ch, ch.build, lib, res), contentRevision: CONTENT_REVISION }, lib);
  }
  const mods = res ? res.mods : ch.mods;
  return applyItems(withFormStats(pruneSummons(pruneEffects({ ...ch, mods: mods?.length ? mods : undefined })), lib.beasts ?? {}), lib);
}

/** Fighting styles and feats the weapon rows and damage rolls follow. */
function attackRulesOf(features: { id: string; text: string }[]): AttackRules | undefined {
  const gwf = features.find((f) => f.id === 'great-weapon-fighting');
  const rules: AttackRules = {
    ...(gwf ? { greatWeapon: /reroll/i.test(gwf.text) ? 'reroll' : 'min3' } : {}),
    ...(features.some((f) => f.id === 'two-weapon-fighting') ? { twoWeapon: true } : {}),
    ...(features.some((f) => f.id === 'savage-attacker' || f.id === 'savage-attacker-2014') ? { savage: true } : {}),
  };
  return Object.keys(rules).length ? rules : undefined;
}

/** Put the player's feature and spell edits onto what the builder made (see overrides.ts). */
export function applyItemEdits(features: Feature[], spells: Spell[], ov: Overrides | undefined): { features: Feature[]; spells: Spell[] } {
  if (!ov?.features && !ov?.spells) return { features, spells };
  const fe = ov.features ?? {};
  const se = ov.spells ?? {};
  return {
    features: features
      .filter((f) => !fe[f.id]?.hidden)
      .map((f) => {
        const e = fe[f.id];
        if (!e) return f;
        const uses = e.uses === 'none' ? undefined : e.uses ? { ...e.uses, used: Math.min(f.uses?.used ?? 0, e.uses.max) } : f.uses;
        return { ...f, name: e.name ?? f.name, description: e.description ?? f.description, activation: e.activation ?? f.activation, uses };
      }),
    spells: spells
      .filter((s) => !se[s.id]?.hidden)
      .map((s) => {
        const e = se[s.id];
        if (!e) return s;
        const { hidden: _hidden, ...fields } = e;
        return { ...s, ...fields };
      }),
  };
}
