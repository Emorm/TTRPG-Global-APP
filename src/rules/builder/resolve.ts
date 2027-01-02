/**
 * Turns a Build into everything the character has: features, choices (with the values that may be
 * picked and how many picks remain), granted proficiencies and spells, final ability scores and max HP.
 *
 * Choice keys (paths into Build.choices):
 *   origin/languages                       two standard languages
 *   bg/tool                                a background's tool choice
 *   bg/feat=<featId>/<choiceId>            a choice of the background's origin feat
 *   sp/<featureId>/<choiceId>              a species trait's choice
 *   c:<classId>/skills | tools-<n>         class skill and tool choices
 *   c:<classId>/cantrips | spellbook | prepared
 *   c:<classId>/<featureId>/<choiceId>     a class feature's choice
 *   c:<classId>/sub:<subId>/<featureId>/<choiceId>
 *   c:<classId>/opt:<optionalFeatureId>/<choiceId>   an optional class feature's choice
 * An option's own choices continue the path with `:<optionId>/…`, a feat's with `=<featId>/…`.
 */
import { LANGUAGES, STANDARD_LANGUAGES, TOOLS, WEAPONS } from '../../content/srd/equipment';
import type { ChoiceDef, ClassDef, FeatDef, FeatureDef, FeatureRoll, Grants, OptionDef, SpellDef, Spellcasting, FeatureUses, Translation, UsesCount } from '../../content/types';
import { abilityModifier, proficiencyBonus } from '../abilities';
import { ABILITIES, DAMAGE_TYPES, SKILL_LIST, type Ability, type AbilityScores, type ArmorTraining, type Origin, type Pool, type Recharge, type Modifier, type Skill, type SourcedModifier, type SpellBonus } from '../types';
import { backgroundBonusComplete, backgroundBonusProblem, baseScoresValid, MAX_SCORE } from './abilityScores';
import { characterLevel, offSources, optionalEnabled, optionalTaken, setChoice, type Build, type ClassLevels } from './build';
import { newerVersion, otherVersionOf, withVersionTag } from '../versions';
import { textMods } from '../textMods';
import { speciesKin, speciesTextMods } from '../species';
import type { Library } from './library';
import { optionalFeaturesOf, spellsOnList, subclassFits } from './library';

export interface ResolvedFeature {
  /** Stable path; the sheet feature id is `b:` + key. */
  key: string;
  id: string;
  name: string;
  text: string;
  level: number;
  origin: Origin;
  /** e.g. "Fighter 2", "Elf", "Alert". */
  source: string;
  activation?: FeatureDef['activation'];
  uses?: { max: number; recharge: Recharge; pool?: Pool; shortRest?: number };
  /** Spends another feature's uses (FeatureDef.cost). */
  cost?: FeatureDef['cost'];
  hidden?: boolean;
  tr?: Translation;
  classId?: string;
  /** Comes from an optional class feature. */
  optional?: boolean;
  /** Dice it rolls, with class columns and level filled in ({pb} and {mod:x} stay for the sheet). */
  roll?: FeatureRoll;
}

export interface ResolvedChoice {
  key: string;
  def: ChoiceDef;
  /** Name of the feature/feat/etc. that offers it. */
  owner: string;
  origin: Origin;
  /** Class or character level it belongs to (for grouping in the UI). */
  level: number;
  classId?: string;
  /** Level that unlocks options and prerequisites: class level inside a class, character level elsewhere. */
  gate: number;
  /** Valid current picks. */
  picks: string[];
  /** Every value that may be picked now (includes the current picks). */
  available: string[];
  remaining: number;
  /** Heads-ups about single values, shown before picking (you already have this spell, can't use this weapon…). */
  notes: Record<string, ChoiceNote>;
}

export type ChoiceNote =
  /** You already have it from `from` (Infernal Legacy's Hellish Rebuke, a save you are already proficient in). */
  | { kind: 'alreadyHave'; from: string }
  /** Weapon Mastery for a weapon you aren't proficient with. */
  | { kind: 'notTrained' }
  /** Its source is switched off for this character. */
  | { kind: 'sourceOff'; source: string }
  /** You already have another version of it (Bless from Life Domain vs Bless (2014)). */
  | { kind: 'otherVersion'; name: string; from?: string }
  /** A 2014 or playtest version when a current (2024) one exists. */
  | { kind: 'olderVersion'; name: string };

/** Things that are allowed but probably a mistake. They don't block saving. */
export type BuildWarning =
  | { kind: 'choice'; key: string; value: string; note: ChoiceNote }
  | { kind: 'sourceOff'; what: 'class' | 'subclass' | 'species' | 'background'; id: string; source: string };

/** Text of a feature whose own uses pay for its spells (Star Map, Fey Teleportation). */
const FREE_WITH_USES = /without (?:a |expending a |using a )?(?:spell )?slot/i;

export interface ResolvedSpell {
  id: string;
  /** Feature, trait or feat that gives it. */
  from?: string;
  /** How a granted spell is cast, if the content says (see Grants.spells). */
  cast?: { free?: number | 'pb'; recharge?: Recharge; atWill?: boolean; noSlots?: boolean; featureId?: string; skipConcentration?: boolean; slotOnce?: boolean };
  /** Casting ability override (lineage, feat or class). */
  ability?: Ability;
  alwaysPrepared: boolean;
  origin: Origin;
  source: string;
  classId?: string;
  /** The choice that picked it (undefined for granted spells). */
  choiceKey?: string;
}

export interface ResolvedClass {
  def: ClassDef;
  level: number;
  subclassId?: string;
  subclassName?: string;
  spellcasting?: Spellcasting;
}

export type BuildProblem =
  | { kind: 'missing'; what: 'class' | 'species' | 'background' | 'subclass'; classId?: string }
  | { kind: 'bgBonus' }
  | { kind: 'scores' }
  /** An ability increase that would take the score past its cap (it is not applied). */
  | { kind: 'abilityCap'; key: string; ability: Ability; max: number }
  | { kind: 'multiclass'; classId: string; requires: Ability[] }
  | { kind: 'featPrerequisite'; key: string; featId: string }
  /** Picked twice; `grantedBy` names what already gives it outright (a background, species trait, feature). */
  | { kind: 'duplicate'; key: string; value: string; grantedBy?: string }
  /** A picked option (or known cantrip) no longer meets its prerequisite. */
  | { kind: 'optionPrerequisite'; key: string; value: string; option?: OptionDef }
  /** The chosen size isn't one the species can be. */
  | { kind: 'size' };

export interface AggregateGrants {
  skills: Set<Skill>;
  expertise: Set<Skill>;
  saves: Set<Ability>;
  armor: Set<ArmorTraining>;
  weapons: Set<'simple' | 'martial'>;
  otherWeapons: Set<string>;
  tools: Set<string>;
  languages: Set<string>;
  masteries: Set<string>;
  speed: number;
  darkvision: number;
  resistances: Set<string>;
  immunities: Set<string>;
  conditionImmunities: Set<string>;
  hpPerLevel: number;
  hp: number;
  /** Unarmored AC formulas (Unarmored Defense, Draconic Resilience, natural armor). */
  unarmoredAc: { abilities: Ability[]; pb?: boolean; noShield?: boolean; base?: number; noDex?: boolean }[];
  /** Flat AC bonus. */
  ac: number;
  vulnerabilities: Set<string>;
  exhaustionImmunity: boolean;
  senses: string[];
  unarmed?: { die?: string; dex?: boolean; monkWeapons?: boolean; unarmoredDie?: string; emptyHandsDie?: string };
  mediumArmorDex: number;
}

export interface Resolution {
  level: number;
  classes: ResolvedClass[];
  features: ResolvedFeature[];
  choices: ResolvedChoice[];
  feats: { key: string; feat: FeatDef; ignoreLevel?: boolean }[];
  spells: ResolvedSpell[];
  /** Healing and damage bonuses for spells, labelled with their feature. */
  spellBonuses: SpellBonus[];
  /** Bonuses from features and feats (Archery, Dread Ambusher, Alert…), labelled with their source. */
  mods: SourcedModifier[];
  grants: AggregateGrants;
  /** Scores after background, species, feat and feature increases. */
  abilities: AbilityScores;
  /**
   * Scores before fixed (non-choice) increases such as Body and Mind or Primal Champion: the room
   * an ability increase choice still has is measured against these (fixed ones come after, with their own cap).
   */
  abilitiesBeforeFixed: AbilityScores;
  maxHp: number;
  problems: BuildProblem[];
  warnings: BuildWarning[];
  /** Picks still to make + required things still missing. */
  pending: number;
}

/** Highest spell level a class can prepare at a class level (single-class tables). */
export function maxSpellLevelFor(kind: Spellcasting['kind'], classLevel: number, fromLevel = 1): number {
  if (classLevel < fromLevel) return 0;
  if (kind === 'full') return Math.min(9, Math.ceil(classLevel / 2));
  if (kind === 'half') return Math.min(5, Math.ceil(Math.ceil(classLevel / 2) / 2));
  if (kind === 'third') return Math.min(4, Math.ceil(Math.ceil(classLevel / 3) / 2));
  return Math.min(5, Math.ceil(classLevel / 2)); // pact
}

interface Ctx {
  origin: Origin;
  source: string;
  /** Level used to unlock option features (class level for classes, character level otherwise). */
  gate: number;
  classId?: string;
  cls?: ClassDef;
  classLevel?: number;
  /** Highest spell level the class can cast now (for maxSpellLevel: 'slots'). */
  slotLevel?: number;
  spellAbility?: Ability;
}

interface Node {
  key: string;
  id: string;
  name: string;
  text: string;
  level: number;
  grants?: Grants;
  choices?: ChoiceDef[];
  uses?: FeatureUses;
  cost?: FeatureDef['cost'];
  activation?: FeatureDef['activation'];
  hidden?: boolean;
  tr?: Translation;
  /** false: walk its grants/choices but don't list it as a feature. */
  listed: boolean;
  origin?: Origin;
  optional?: boolean;
  roll?: FeatureRoll;
}

const SKILL_SET = new Set<string>(SKILL_LIST);

/** Spells on the choice's list (plus its extra lists) between two levels; no list at all = any spell. */
function spellsFor(def: ChoiceDef, lib: Library, min: number, max: number): string[] {
  const lists = [def.spellList, ...(def.extraLists ?? [])].filter((l): l is string => !!l);
  if (!lists.length) return spellsOnList(lib, undefined, min, max).map((s) => s.id);
  const seen = new Set<string>(def.extraSpells ?? []);
  for (const list of lists) spellsOnList(lib, list, min, max).forEach((s) => seen.add(s.id));
  return spellsOnList(lib, undefined, min, max).filter((s) => seen.has(s.id)).map((s) => s.id);
}

/** Whether a cantrip fits an invocation's requirement ('damage', 'attack' or 'ranged' — see ChoiceDef.fromKnown). */
export function cantripMatches(spell: SpellDef, sort: 'damage' | 'attack' | 'ranged'): boolean {
  if (spell.level !== 0) return false;
  const damage = /\d+d\d+/.test(spell.effect ?? '') && !/^heal/i.test(spell.effect ?? '');
  if (!damage) return false;
  if (sort === 'attack') return /attack/i.test(spell.attackOrSave ?? '');
  if (sort === 'ranged') return parseInt(/(\d+)\s*(feet|foot|ft)/i.exec(spell.range)?.[1] ?? '0', 10) >= 10;
  return true;
}

/** Values a choice kind can ever take, ignoring what is picked elsewhere. */
function staticValues(def: ChoiceDef, lib: Library): string[] {
  const values = baseValues(def, lib);
  if ((def.kind !== 'spell' && def.kind !== 'cantrip') || (!def.schools?.length && !def.ritual && !def.actionOnly)) return values;
  return values.filter((id) => {
    const s = lib.spells[id];
    return !!s && (!def.schools?.length || def.schools.includes(s.school)) && (!def.ritual || s.ritual) && (!def.actionOnly || /^(1 )?action$/i.test(s.castingTime.trim()));
  });
}

function baseValues(def: ChoiceDef, lib: Library): string[] {
  if (def.from?.length && def.kind !== 'cantrip' && def.kind !== 'spell' && def.kind !== 'feat') return def.from;
  switch (def.kind) {
    case 'skill':
    case 'expertise':
      return SKILL_LIST;
    case 'tool':
      return TOOLS;
    case 'skillOrTool':
      return [...SKILL_LIST, ...TOOLS];
    case 'language':
      return LANGUAGES.filter((l) => l !== 'Common');
    case 'cantrip':
      return def.from ?? (def.fromKnown ? spellsOnList(lib, undefined, 0, 0).map((s) => s.id) : spellsFor(def, lib, 0, 0));
    case 'spell':
      return def.from ?? spellsFor(def, lib, def.minSpellLevel ?? 1, typeof def.maxSpellLevel === 'number' ? def.maxSpellLevel : 9);
    case 'feat':
      return def.from ?? Object.values(lib.feats).filter((f) => !def.featCategories || def.featCategories.includes(f.category)).map((f) => f.id);
    case 'option':
      return (def.options ?? []).map((o) => o.id);
    case 'ability':
      return [...ABILITIES];
    case 'weaponMastery':
    case 'weapon':
      return WEAPONS.map((w) => w.name);
    case 'damageType':
      return [...DAMAGE_TYPES];
  }
}

function emptyGrants(): AggregateGrants {
  return {
    skills: new Set(),
    expertise: new Set(),
    saves: new Set(),
    armor: new Set(),
    weapons: new Set(),
    otherWeapons: new Set(),
    tools: new Set(),
    languages: new Set(),
    masteries: new Set(),
    speed: 0,
    darkvision: 0,
    resistances: new Set(),
    immunities: new Set(),
    conditionImmunities: new Set(),
    hpPerLevel: 0,
    hp: 0,
    unarmoredAc: [],
    ac: 0,
    vulnerabilities: new Set(),
    exhaustionImmunity: false,
    senses: [],
    mediumArmorDex: 0,
  };
}

/**
 * A value that changes with the class level: '{at:3=1d6,5=1d8,11=1d10}' is 1d6 from level 3, 1d8
 * from 5 and so on (the first entry also counts below its level).
 */
export function atLevel(table: string, classLevel: number): string {
  const steps = table.split(',').map((x) => x.split('=')).filter((x) => x.length === 2).map(([l, v]) => ({ level: Number(l), value: v.trim() }));
  let out = steps[0]?.value ?? '';
  for (const s of steps) if (classLevel >= s.level) out = s.value;
  return out;
}

/** Put a class table column and the class level into a feature's roll. */
function fillRoll(r: FeatureRoll, cls: ClassDef | undefined, classLevel: number): FeatureRoll {
  const fill = (dice: string) =>
    dice
      .replace(/\{at:([^}]+)\}/g, (_, table: string) => atLevel(table, classLevel))
      .replace(/\{level\}/g, String(classLevel))
      .replace(/\{half\}/g, String(Math.floor(classLevel / 2)))
      .replace(/\{col:([\w-]+)\}/g, (_, id: string) => String(cls?.columns?.find((x) => x.id === id)?.values[classLevel - 1] ?? 0));
  return { ...r, dice: fill(r.dice), ...(r.also ? { also: { ...r.also, dice: fill(r.also.dice) } } : {}), ...(r.boost ? { boost: { ...r.boost, dice: fill(r.boost.dice) } } : {}) };
}

/** Average of a die like '1d8' (for picking the bigger Unarmed Strike die). */
const dieAverage = (d?: string) => {
  const m = d ? /^(\d*)d(\d+)$/.exec(d) : null;
  return m ? (Number(m[1] || 1) * (Number(m[2]) + 1)) / 2 : 0;
};

function addGrants(g: AggregateGrants, x: Grants | undefined): void {
  if (!x) return;
  x.skills?.forEach((s) => g.skills.add(s));
  x.expertise?.forEach((s) => g.expertise.add(s));
  // Iron Mind: a save you already have turns into the first of `savesOr` you lack (INT, then CHA).
  const had = !!x.saves?.length && x.saves.every((s) => g.saves.has(s));
  x.saves?.forEach((s) => g.saves.add(s));
  if (had && x.savesOr) {
    const other = x.savesOr.find((s) => !g.saves.has(s));
    if (other) g.saves.add(other);
  }
  x.armor?.forEach((s) => g.armor.add(s));
  x.weapons?.forEach((s) => g.weapons.add(s));
  x.otherWeapons?.forEach((s) => g.otherWeapons.add(s));
  x.tools?.forEach((s) => g.tools.add(s));
  x.languages?.forEach((s) => g.languages.add(s));
  x.resistances?.forEach((s) => g.resistances.add(s));
  x.immunities?.forEach((s) => g.immunities.add(s));
  x.conditionImmunities?.forEach((s) => g.conditionImmunities.add(s));
  g.speed += x.speed ?? 0;
  g.darkvision = Math.max(g.darkvision, x.darkvision ?? 0);
  g.hpPerLevel += x.hpPerLevel ?? 0;
  g.hp += x.hp ?? 0;
  g.ac += x.ac ?? 0;
  if (x.unarmoredAc) g.unarmoredAc.push(x.unarmoredAc);
  x.vulnerabilities?.forEach((s) => g.vulnerabilities.add(s));
  if (x.exhaustionImmunity) g.exhaustionImmunity = true;
  g.mediumArmorDex = Math.max(g.mediumArmorDex, x.mediumArmorDex ?? 0);
  if (x.unarmed) {
    const u = g.unarmed ?? {};
    const bigger = (a?: string, b?: string) => (dieAverage(a) > dieAverage(b) ? a : b);
    g.unarmed = {
      die: x.unarmed.unarmored ? u.die : bigger(x.unarmed.die, u.die),
      unarmoredDie: x.unarmed.unarmored ? bigger(x.unarmed.die, u.unarmoredDie) : u.unarmoredDie,
      emptyHandsDie: bigger(x.unarmed.emptyHands, u.emptyHandsDie),
      dex: u.dex || x.unarmed.dex || undefined,
      monkWeapons: u.monkWeapons || x.unarmed.monkWeapons || undefined,
    };
  }
  x.senses?.forEach((s) => {
    if (!g.senses.includes(s)) g.senses.push(s);
  });
}

/** Grants with their `atLevel` parts that the character level has reached folded in. */
export function grantsAtLevel(g: Grants, level: number): Grants {
  if (!g.atLevel?.length) return g;
  const out: Record<string, unknown> = { ...g, atLevel: undefined };
  for (const step of g.atLevel) {
    if (level < step.level) continue;
    const sub = grantsAtLevel(step.grants, level) as Record<string, unknown>;
    for (const [k, v] of Object.entries(sub)) {
      if (v === undefined) continue;
      const have = out[k];
      if (Array.isArray(v)) out[k] = [...((have as unknown[]) ?? []), ...v];
      else if (typeof v === 'number') out[k] = k === 'darkvision' ? Math.max((have as number) ?? 0, v) : ((have as number) ?? 0) + v;
      else out[k] = v;
    }
  }
  return out as Grants;
}

/** Feat text saying the raised score casts its spells ("the raised ability is your spellcasting ability", "using the raised score"). */
const RAISED_CASTS = /(?:raised|increased) (?:ability|score)[^.]*casting ability|casting ability[^.]*(?:raised|increased)|using the (?:raised (?:ability|score)|ability this feat raised)/i;

export function resolve(build: Build, lib: Library): Resolution {
  const level = characterLevel(build);
  const features: ResolvedFeature[] = [];
  const rawChoices: Omit<ResolvedChoice, 'available' | 'remaining' | 'notes'>[] = [];
  const feats: { key: string; feat: FeatDef; ignoreLevel?: boolean }[] = [];
  const spells: ResolvedSpell[] = [];
  const spellBonuses: SpellBonus[] = [];
  const grantList: Grants[] = [];
  /** Where each feature/option/feat grant came from, to tell "you already have this from …". */
  const grantFrom: { key: string; source: string; grants: Grants }[] = [];
  const off = new Set(offSources(build, lib));
  const problems: BuildProblem[] = [];
  const warnings: BuildWarning[] = [];
  const usesToResolve: { feature: ResolvedFeature; count: UsesCount; ctx: Ctx; def: FeatureUses }[] = [];
  /** Extra spell lists per class (Magical Secrets). */
  const classLists: Record<string, Set<string>> = {};
  /** Single spells added to a class's list (optional features). */
  const classSpells: Record<string, Set<string>> = {};
  let pendingExtra = 0;

  function visit(node: Node, ctx: Ctx): void {
    // A 'spell-ability' option choice sets the casting ability for spells under this node.
    const abilityChoice = node.choices?.find((c) => c.id === 'spell-ability');
    // A half-feat's raised score is the casting ability of its spells (Fey Touched, Telepathic): a choice of
    // mental scores only, or text that says so ("using the raised score").
    const raisedChoice = abilityChoice || node.origin !== 'feat' ? undefined : node.choices?.find((c) => c.kind === 'ability' && ((c.from?.length && c.from.every((a) => a === 'int' || a === 'wis' || a === 'cha')) || RAISED_CASTS.test(node.text ?? '')));
    const pickedChoice = abilityChoice ?? raisedChoice;
    const picked = pickedChoice ? build.choices[`${node.key}/${pickedChoice.id}`]?.[0] : undefined;
    const here: Ctx = picked && (ABILITIES as readonly string[]).includes(picked) ? { ...ctx, spellAbility: picked as Ability } : ctx;
    const origin = node.origin ?? here.origin;

    if (node.listed) {
      const f: ResolvedFeature = {
        key: node.key,
        id: node.id,
        name: node.name,
        text: node.text,
        level: node.level,
        origin,
        source: here.source,
        activation: node.activation,
        cost: node.cost,
        hidden: node.hidden,
        tr: node.tr,
        classId: here.classId,
        optional: node.optional,
        roll: node.roll ? fillRoll(node.roll, here.cls, here.classLevel ?? level) : undefined,
      };
      features.push(f);
      if (node.uses) usesToResolve.push({ feature: f, count: node.uses.count, ctx: here, def: node.uses });
      if (f.uses === undefined && node.uses) f.uses = { max: 1, recharge: node.uses.recharge, pool: node.uses.pool };
    }
    // Class and subclass features grow with the class level; others with the character level.
    let nodeGrants = node.grants && grantsAtLevel(node.grants, here.classLevel ?? level);
    // A die from the class table ('col:martial-arts') at the class level.
    const col = nodeGrants?.unarmed?.die?.startsWith('col:') ? here.cls?.columns?.find((x) => x.id === nodeGrants!.unarmed!.die!.slice(4)) : undefined;
    if (nodeGrants?.unarmed?.die?.startsWith('col:')) nodeGrants = { ...nodeGrants, unarmed: { ...nodeGrants.unarmed, die: col ? String(col.values[(here.classLevel ?? level) - 1]).replace(/^d/, '1d') : undefined } };
    if (nodeGrants) {
      grantList.push(nodeGrants);
      grantFrom.push({ key: node.key, source: node.name, grants: nodeGrants });
      if (nodeGrants.spellLists?.length && here.classId) {
        const set = (classLists[here.classId] ??= new Set());
        nodeGrants.spellLists.forEach((l) => set.add(l));
      }
      if (nodeGrants.listSpells?.length) {
        // From a feat or species trait (no class): the spells join every class's list (Spells of the Mark).
        const set = (classSpells[here.classId ?? '*'] ??= new Set());
        nodeGrants.listSpells.forEach((l) => set.add(l));
      }
      nodeGrants.spells?.forEach((s) =>
        spells.push({
          id: s.id,
          ability: s.ability ?? here.spellAbility,
          alwaysPrepared: true,
          origin,
          source: here.source,
          classId: here.classId,
          from: node.name,
          cast:
            // "Cast it without a spell slot" on a feature with its own uses: those uses are the free casts.
            s.free === 'feature' || (s.free === undefined && !s.atWill && node.uses && FREE_WITH_USES.test(node.text ?? ''))
              ? { featureId: `b:${node.key}`, noSlots: s.noSlots, skipConcentration: s.skipConcentration }
              : s.free !== undefined || s.atWill || s.noSlots || s.recharge || s.slotOnce
                ? { free: s.free, recharge: s.recharge, atWill: s.atWill, noSlots: s.noSlots, slotOnce: s.slotOnce }
                : undefined,
        }),
      );
      if (nodeGrants.spellBonus) {
        const b = nodeGrants.spellBonus;
        const fromChoice = b.damage?.spellsFromChoice;
        const damage = fromChoice ? { ...b.damage, spellsFromChoice: undefined, spells: build.choices[`${node.key}/${fromChoice}`] ?? [] } : b.damage;
        spellBonuses.push({ ...b, damage, label: b.label ?? node.name });
      }
    }
    for (const def of node.choices ?? []) walkChoice(`${node.key}/${def.id}`, def, node, { ...here, origin }, node.level);
  }

  function walkChoice(key: string, rawDef: ChoiceDef, owner: { name: string }, ctx: Ctx, lvl: number): void {
    // Weapon Mastery grows with the class table's 'weapon-mastery' column.
    const masteryCol = rawDef.kind === 'weaponMastery' ? ctx.cls?.columns?.find((c) => c.id === 'weapon-mastery')?.values[(ctx.classLevel ?? 1) - 1] : undefined;
    let def: ChoiceDef = typeof masteryCol === 'number' ? { ...rawDef, count: masteryCol } : rawDef;
    if (def.maxSpellLevel === 'slots') def = { ...def, maxSpellLevel: ctx.slotLevel ?? 0 };
    const allowed = new Set(staticValues(def, lib));
    let picks = (build.choices[key] ?? []).filter((p) => allowed.has(p));
    if (def.kind !== 'ability' || !def.allowRepeat) picks = [...new Set(picks)];
    picks = picks.slice(0, def.count);
    rawChoices.push({ key, def, owner: owner.name, origin: ctx.origin, level: lvl, classId: ctx.classId, gate: ctx.gate, picks });

    if (def.kind === 'option') {
      for (const id of picks) {
        const opt = def.options?.find((o) => o.id === id);
        if (!opt) continue;
        const optKey = `${key}:${opt.id}`;
        const shownLevel = Math.max(lvl, opt.prerequisite?.level ?? 0);
        // "Warlock 2" → "Warlock 5" for an option that needs level 5.
        const optCtx = shownLevel > lvl && ctx.source.endsWith(` ${lvl}`) ? { ...ctx, source: `${ctx.source.slice(0, -String(lvl).length)}${shownLevel}` } : ctx;
        visit(
          {
            key: optKey,
            id: opt.id,
            name: `${owner.name}: ${opt.name}`,
            text: opt.text,
            // A level-5 invocation picked in the level-2 slot (allowed: one can be swapped on each
            // level-up) is shown at the level it needs.
            level: shownLevel,
            grants: opt.grants,
            choices: opt.choices,
            roll: opt.roll,
            activation: opt.activation,
            uses: opt.uses,
            cost: opt.cost,
            tr: opt.tr ? { name: opt.tr.name, text: opt.tr.text } : undefined,
            listed: def.id !== 'spell-ability',
          },
          optCtx,
        );
        for (const f of opt.features ?? []) {
          if (f.level > ctx.gate) continue;
          visit({ ...f, key: `${optKey}/${f.id}`, listed: !f.hidden }, ctx);
        }
      }
    } else if (def.kind === 'feat') {
      for (const id of picks) {
        const feat = lib.feats[id];
        if (!feat) continue;
        const featKey = `${key}=${feat.id}`;
        feats.push({ key: featKey, feat, ignoreLevel: def.ignoreLevel });
        visit(
          {
            key: featKey,
            id: feat.id,
            name: feat.name,
            text: feat.text,
            level: lvl,
            grants: feat.grants,
            choices: feat.choices,
            uses: feat.uses,
            activation: feat.activation,
            roll: feat.roll,
            cost: feat.cost,
            tr: feat.tr,
            listed: true,
            origin: 'feat',
          },
          { ...ctx, source: feat.name },
        );
      }
    } else if (((def.kind === 'cantrip' && !def.fromKnown) || def.kind === 'spell') && !key.endsWith('/spellbook')) {
      // (Spells added to a Wizard's spellbook, like a Savant's free ones, are recorded only: prepared from the book.)
      for (const id of picks) {
        spells.push({
          id,
          ability: ctx.spellAbility,
          alwaysPrepared: !!def.alwaysPrepared || def.kind === 'cantrip',
          origin: ctx.origin,
          source: ctx.source,
          classId: ctx.classId,
          choiceKey: key,
          from: owner.name,
          cast: def.cast,
        });
      }
    }
  }

  // ---- Species ----
  const species = build.speciesId ? lib.species[build.speciesId] : undefined;
  if (!species) problems.push({ kind: 'missing', what: 'species' });
  else if (build.size && !species.sizes.includes(build.size)) problems.push({ kind: 'size' });
  else {
    // A spell-ability pick on one trait (Fiendish Legacy) also counts for the other traits' spells (Otherworldly Presence).
    const pickedAbility = species.features.map((f) => (f.choices?.some((c) => c.id === 'spell-ability') ? build.choices[`sp/${f.id}/spell-ability`]?.[0] : undefined)).find((a) => a && (ABILITIES as readonly string[]).includes(a)) as Ability | undefined;
    const ctx: Ctx = { origin: 'species', source: species.name, gate: level, ...(pickedAbility ? { spellAbility: pickedAbility } : {}) };
    for (const f of species.features) {
      if (f.level > level) continue;
      visit({ ...f, key: `sp/${f.id}`, listed: !f.hidden }, ctx);
    }
  }

  // ---- Background ----
  const bg = build.backgroundId ? lib.backgrounds[build.backgroundId] : undefined;
  if (!bg) problems.push({ kind: 'missing', what: 'background' });
  else {
    const ctx: Ctx = { origin: 'background', source: bg.name, gate: level };
    grantList.push({ skills: [...bg.skills], tools: typeof bg.tool === 'string' ? [bg.tool] : undefined });
    grantFrom.push({ key: 'bg', source: bg.name, grants: { skills: [...bg.skills], tools: typeof bg.tool === 'string' ? [bg.tool] : undefined } });
    if (typeof bg.tool !== 'string') walkChoice('bg/tool', bg.tool, bg, ctx, 1);
    for (const f of bg.features ?? []) {
      if (f.level > level) continue;
      visit({ ...f, key: `bg/${f.id}`, listed: !f.hidden }, ctx);
    }
    const feat = bg.featOptions?.length ? undefined : lib.feats[bg.feat];
    if (bg.featOptions?.length) {
      // A choice of origin feats: its picks and their own choices use the same keys (bg/feat=<id>/…).
      const from = [...new Set([bg.feat, ...bg.featOptions].flatMap((o) => (o.startsWith('category:') ? Object.values(lib.feats).filter((f) => f.category === o.slice(9)).map((f) => f.id) : [o])))].filter((id) => lib.feats[id]);
      walkChoice('bg/feat', { id: 'feat', kind: 'feat', count: 1, from, label: 'Origin feat' }, bg, ctx, 1);
    }
    if (feat) {
      // The origin feat is fixed by the background; its own choices live under bg/feat=<id>/…
      feats.push({ key: `bg/feat=${feat.id}`, feat });
      visit(
        { key: `bg/feat=${feat.id}`, id: feat.id, name: feat.name, text: feat.text, level: 1, grants: feat.grants, choices: feat.choices, uses: feat.uses, activation: feat.activation, roll: feat.roll, cost: feat.cost, tr: feat.tr, listed: true, origin: 'feat' },
        { ...ctx, source: feat.name },
      );
    }
    if (backgroundBonusProblem(build.bgBonus, bg.abilities) || !backgroundBonusComplete(build.bgBonus, bg.abilities)) {
      problems.push({ kind: 'bgBonus' });
      pendingExtra++;
    }
  }

  // ---- Feats added on the sheet (GM rewards, Epic Boons): no prerequisites checked, the GM decided ----
  for (const id of build.bonusFeats ?? []) {
    const feat = lib.feats[id];
    if (!feat) continue;
    const key = `extra/feat=${feat.id}`;
    feats.push({ key, feat, ignoreLevel: true });
    visit(
      { key, id: feat.id, name: feat.name, text: feat.text, level: 1, grants: feat.grants, choices: feat.choices, uses: feat.uses, activation: feat.activation, roll: feat.roll, cost: feat.cost, tr: feat.tr, listed: true, origin: 'feat' },
      { origin: 'feat', source: feat.name, gate: level },
    );
  }

  // ---- Languages: Common + two standard languages ----
  grantList.push({ languages: ['Common'] });
  walkChoice('origin/languages', { id: 'languages', kind: 'language', count: 2, from: STANDARD_LANGUAGES }, { name: 'Languages' }, { origin: 'other', source: 'Origin', gate: level }, 1);

  // ---- Classes ----
  const classes: ResolvedClass[] = [];
  if (!build.classes.length) problems.push({ kind: 'missing', what: 'class' });
  build.classes.forEach((cl: ClassLevels, index: number) => {
    const cls = lib.classes[cl.classId];
    if (!cls) return;
    const found = cl.subclassId ? lib.subclasses[cl.subclassId] : undefined;
    // A subclass of another class (or one removed from the library) counts as not chosen.
    const sub = found && subclassFits(cls, found) ? found : undefined;
    const rc: ResolvedClass = { def: cls, level: cl.level, subclassId: sub?.id, subclassName: sub ? withVersionTag(sub.name, sub.source) : undefined, spellcasting: cls.spellcasting ?? (sub && cl.level >= (sub.spellcasting?.fromLevel ?? 1) ? sub.spellcasting : undefined) };
    classes.push(rc);
    const prefix = `c:${cls.id}`;
    let sc = rc.spellcasting;
    const slotLevel = sc ? maxSpellLevelFor(sc.kind, cl.level, sc.fromLevel) : 0;
    const ctx: Ctx = { origin: 'class', source: cls.name, gate: cl.level, classId: cls.id, cls, classLevel: cl.level, slotLevel };

    if (index === 0) {
      grantList.push({ saves: cls.saves, armor: cls.armor, weapons: cls.weapons, otherWeapons: cls.otherWeapons, tools: cls.tools });
      grantFrom.push({ key: prefix, source: cls.name, grants: { saves: cls.saves, armor: cls.armor, weapons: cls.weapons } });
      walkChoice(`${prefix}/skills`, { id: 'skills', kind: 'skill', count: cls.skills.count, from: cls.skills.from }, cls, ctx, 1);
      cls.toolChoices?.forEach((c) => walkChoice(`${prefix}/${c.id}`, c, cls, ctx, 1));
    } else {
      grantList.push({ armor: cls.multiclass.armor, weapons: cls.multiclass.weapons });
      if (cls.multiclass.skills) walkChoice(`${prefix}/skills`, { id: 'skills', kind: 'skill', count: cls.multiclass.skills, from: cls.skills.from }, cls, ctx, 1);
      cls.multiclass.tools?.forEach((c) => walkChoice(`${prefix}/${c.id}`, c, cls, ctx, 1));
    }

    // Optional class features the player takes, and the features they replace.
    const hasSub = !!sub && cl.level >= cls.subclassLevel;
    const optional = optionalEnabled(build)
      ? optionalFeaturesOf(lib, cls.id, hasSub ? sub?.id : undefined).filter((f) => !off.has(f.source) && optionalTaken(build, f))
      : [];
    const replaced = new Set(optional.filter((f) => !f.subclassId).flatMap((f) => f.replaces ?? []));
    // An optional feature can change the class's spellcasting ability (Ocean Abyss: Wisdom Paladin).
    const castWith = optional.find((f) => f.level <= cl.level && f.grants?.spellAbility)?.grants?.spellAbility;
    if (castWith && sc) {
      sc = { ...sc, ability: castWith };
      rc.spellcasting = sc;
    }
    // Subclass features that take the place of class features (Ebon Blade's Death Coil for Lay On Hands).
    // A subclass feature below the class's subclass level (2014 subclasses on 2024 classes) comes at that level.
    const subLevel = (f: { level: number }) => Math.max(f.level, cls.subclassLevel);
    if (hasSub) sub!.features.filter((f) => subLevel(f) <= cl.level).forEach((f) => f.replaces?.forEach((id) => replaced.add(id)));
    const replacedSub = new Set(optional.filter((f) => f.subclassId).flatMap((f) => f.replaces ?? []));

    for (const f of cls.features) {
      if (f.level > cl.level || replaced.has(f.id)) continue;
      visit({ ...f, key: `${prefix}/${f.id}`, listed: !f.hidden }, { ...ctx, source: `${cls.name} ${f.level}` });
    }
    for (const f of optional) {
      if (f.level > cl.level) continue;
      const fromSub = !!f.subclassId;
      visit(
        { ...f, key: `${prefix}/opt:${f.id}`, listed: !f.hidden, optional: true, origin: fromSub ? 'subclass' : undefined },
        { ...ctx, origin: fromSub ? 'subclass' : 'class', source: `${fromSub ? sub!.name : cls.name} ${f.level}` },
      );
    }

    if (cl.level >= cls.subclassLevel && !sub) {
      problems.push({ kind: 'missing', what: 'subclass', classId: cls.id });
      pendingExtra++;
    }
    if (sub && cl.level >= cls.subclassLevel) {
      for (const f of sub.features) {
        const lvl = subLevel(f);
        if (lvl > cl.level || replacedSub.has(f.id)) continue;
        visit({ ...f, level: lvl, key: `${prefix}/sub:${sub.id}/${f.id}`, listed: !f.hidden, origin: 'subclass' }, { ...ctx, origin: 'subclass', source: `${sub.name} ${lvl}` });
      }
    }

    if (sc && cl.level >= (sc.fromLevel ?? 1)) {
      const scCtx: Ctx = { ...ctx, spellAbility: sc.ability };
      const maxLevel = slotLevel;
      const cantrips = sc.cantrips?.[cl.level - 1] ?? 0;
      if (cantrips > 0) walkChoice(`${prefix}/cantrips`, { id: 'cantrips', kind: 'cantrip', count: cantrips, spellList: sc.list, extraSpells: classSpells[cls.id] || classSpells['*'] ? [...(classSpells[cls.id] ?? []), ...(classSpells['*'] ?? [])] : undefined, label: 'Cantrips' }, cls, scCtx, 1);
      let preparedFrom: string[] | undefined;
      const book = sc.spellbook?.[cl.level - 1] ?? 0;
      if (book > 0) {
        const bookDef: ChoiceDef = { id: 'spellbook', kind: 'spell', count: book, spellList: sc.list, maxSpellLevel: maxLevel, label: 'Spellbook' };
        // Spellbook spells are not prepared by themselves: record the choice only.
        const allowed = new Set(staticValues(bookDef, lib));
        const picks = [...new Set((build.choices[`${prefix}/spellbook`] ?? []).filter((p) => allowed.has(p)))].slice(0, book);
        rawChoices.push({ key: `${prefix}/spellbook`, def: bookDef, owner: cls.name, origin: 'class', level: 1, classId: cls.id, gate: cl.level, picks });
        // Spells copied into the book (from scrolls or other books, 50 GP and 2 hours per level): no limit.
        // Spells a feature adds to the book for free (Evocation Savant…): its choices named 'spellbook'.
        const free = rawChoices.filter((r) => r.key !== `${prefix}/spellbook` && r.key.startsWith(`${prefix}/`) && r.key.endsWith('/spellbook')).flatMap((r) => r.picks);
        const copied = [...new Set((build.choices[`${prefix}/copied`] ?? []).filter((p) => allowed.has(p) && !picks.includes(p) && !free.includes(p)))];
        if (copied.length) rawChoices.push({ key: `${prefix}/copied`, def: { ...bookDef, id: 'copied', count: copied.length, label: 'Copied into the spellbook' }, owner: cls.name, origin: 'class', level: 1, classId: cls.id, gate: cl.level, picks: copied });
        preparedFrom = [...picks, ...free, ...copied];
        // Choices made from the book's spells (Spell Mastery, Signature Spells).
        const inBook = new Set(preparedFrom);
        for (const r of rawChoices) {
          if (r.classId !== cls.id || !r.def.fromSpellbook) continue;
          const fits = new Set(staticValues({ ...r.def, from: undefined }, lib));
          r.def = { ...r.def, from: preparedFrom.filter((id) => fits.has(id)) };
          r.picks = r.picks.filter((p) => inBook.has(p));
          for (let i = spells.length - 1; i >= 0; i--) if (spells[i].choiceKey === r.key && !inBook.has(spells[i].id)) spells.splice(i, 1);
        }
      }
      const prepared = sc.prepared[cl.level - 1] ?? 0;
      if (prepared > 0) {
        walkChoice(
          `${prefix}/prepared`,
          { id: 'prepared', kind: 'spell', count: prepared, spellList: sc.list, extraLists: classLists[cls.id] ? [...classLists[cls.id]] : undefined, extraSpells: classSpells[cls.id] || classSpells['*'] ? [...(classSpells[cls.id] ?? []), ...(classSpells['*'] ?? [])] : undefined, maxSpellLevel: maxLevel, from: preparedFrom, label: 'Prepared spells' },
          cls,
          scCtx,
          1,
        );
      }
    }
  });

  // ---- Aggregate grants and choice picks ----
  const grants = emptyGrants();
  for (const g of grantList) addGrants(grants, g);
  const abilityPicks: { key: string; def: ChoiceDef; picks: string[] }[] = [];
  for (const c of rawChoices) {
    for (const p of c.picks) {
      if (c.def.kind === 'skill') grants.skills.add(p as Skill);
      else if (c.def.kind === 'expertise') grants.expertise.add(p as Skill);
      else if (c.def.kind === 'tool') grants.tools.add(p);
      else if (c.def.kind === 'skillOrTool') {
        if (SKILL_SET.has(p)) grants.skills.add(p as Skill);
        else grants.tools.add(p);
      }
      else if (c.def.kind === 'language') grants.languages.add(p);
      else if (c.def.kind === 'weaponMastery') grants.masteries.add(p);
      // A picked weapon counts as trained (the 2014 Weapon Master).
      else if (c.def.kind === 'weapon') grants.otherWeapons.add(p);
    }
    if (c.def.kind === 'ability') abilityPicks.push({ key: c.key, def: c.def, picks: c.picks });
  }

  // ---- Ability scores ----
  // Every increase is applied in order (base, background, then each pick in the order the choices
  // come, then fixed bonuses) and checked against its own cap. One function, so the problems list and
  // what a choice offers always agree.
  if (!baseScoresValid(build.method, build.base)) problems.push({ kind: 'scores' });
  const increases: { key: string; ability: Ability; amount: number; max: number; fixed?: boolean }[] = [];
  for (const { key, def, picks } of abilityPicks) {
    for (const a of picks as Ability[]) increases.push({ key, ability: a, amount: def.amount ?? 1, max: def.max ?? MAX_SCORE });
  }
  for (const g of grantList) {
    for (const b of g.abilityBonus ?? []) increases.push({ key: 'grant', ability: b.ability, amount: b.amount, max: b.max ?? MAX_SCORE, fixed: true });
  }
  function scoresWithout(skipKey?: string, skipFixed = false): { scores: AbilityScores; over: { key: string; ability: Ability; max: number }[] } {
    const scores = { ...build.base };
    const over: { key: string; ability: Ability; max: number }[] = [];
    if (bg && !backgroundBonusProblem(build.bgBonus, bg.abilities)) {
      for (const a of ABILITIES) {
        const next = scores[a] + (build.bgBonus[a] ?? 0);
        if (next > MAX_SCORE) over.push({ key: 'bg', ability: a, max: MAX_SCORE });
        scores[a] = Math.min(MAX_SCORE, next);
      }
    }
    for (const inc of increases) {
      if (inc.key === skipKey || (skipFixed && inc.fixed)) continue;
      const next = scores[inc.ability] + inc.amount;
      if (next <= inc.max) scores[inc.ability] = next;
      else if (inc.fixed) scores[inc.ability] = Math.max(scores[inc.ability], inc.max);
      else over.push({ key: inc.key, ability: inc.ability, max: inc.max });
    }
    return { scores, over };
  }
  const applied = scoresWithout();
  const abilities = applied.scores;
  const abilitiesBeforeFixed = scoresWithout(undefined, true).scores;
  for (const o of applied.over) problems.push({ kind: 'abilityCap', key: o.key, ability: o.ability, max: o.max });

  // ---- Uses ----
  const pb = proficiencyBonus(level);
  for (const { feature, count, ctx, def } of usesToResolve) {
    let max: number;
    if (typeof count === 'number') max = count;
    else if (Array.isArray(count)) max = count[Math.min(count.length, ctx.classLevel ?? level) - 1] ?? 1;
    else if (count === 'pb') max = pb;
    else if (count.startsWith('f:')) max = countFormula(count.slice(2), { level: ctx.classLevel ?? level, pb, abilities });
    else if (count.startsWith('mod:')) {
      const [ab, plus] = count.slice(4).split('+');
      max = abilityModifier(abilities[ab as Ability]) + (parseInt(plus ?? '0', 10) || 0);
    }
    else {
      const col = ctx.cls?.columns?.find((c) => c.id === count.slice(4));
      const v = col?.values[(ctx.classLevel ?? 1) - 1];
      max = typeof v === 'number' ? v : parseInt(String(v ?? '1'), 10) || 1;
    }
    const shortNow = def.shortFrom !== undefined && (ctx.classLevel ?? level) >= def.shortFrom;
    feature.uses = {
      max: Math.max(1, max),
      recharge: shortNow ? 'short' : (feature.uses?.recharge ?? 'long'),
      pool: feature.uses?.pool,
      shortRest: shortNow || (def.shortRestFrom !== undefined && (ctx.classLevel ?? level) < def.shortRestFrom) ? undefined : def.shortRest,
    };
  }

  // ---- Availability of every choice ----
  const featureIds = new Set(features.map((f) => f.id));
  const isCaster = classes.some((c) => c.spellcasting && c.level >= (c.spellcasting.fromLevel ?? 1));
  const choices: ResolvedChoice[] = rawChoices.map((c) => {
    const others = rawChoices.filter((o) => o !== c);
    const elsewhere = (kinds: ChoiceDef['kind'][]) => new Set(others.filter((o) => kinds.includes(o.def.kind)).flatMap((o) => o.picks));
    let available = staticValues(c.def, lib);
    // Values a fixed grant already gives (a background's skills, a species trait): picking them is wasted.
    let granted = new Set<string>();
    switch (c.def.kind) {
      case 'skill': {
        const taken = elsewhere(['skill', 'skillOrTool']);
        granted = new Set(grantList.flatMap((g) => g.skills ?? []));
        available = available.filter((v) => !taken.has(v) && !granted.has(v));
        break;
      }
      case 'expertise': {
        const taken = elsewhere(['expertise']);
        available = available.filter((v) => grants.skills.has(v as Skill) && !taken.has(v));
        break;
      }
      case 'tool':
      case 'skillOrTool': {
        const taken = elsewhere(['tool', 'skillOrTool', 'skill']);
        granted = new Set<string>(grantList.flatMap((g) => [...(g.tools ?? []), ...(g.skills ?? [])]));
        available = available.filter((v) => !taken.has(v) && !granted.has(v));
        break;
      }
      case 'language': {
        const taken = elsewhere(['language']);
        granted = new Set(grantList.flatMap((g) => g.languages ?? []));
        available = available.filter((v) => !taken.has(v) && !granted.has(v));
        break;
      }
      case 'cantrip':
        if (c.def.fromKnown) {
          // One of the class's own cantrips (Agonizing Blast): no new spell is learned.
          const sort = c.def.fromKnown;
          const known = new Set(spells.filter((s) => s.classId === c.classId && s.choiceKey !== c.key && lib.spells[s.id]?.level === 0).map((s) => s.id));
          available = available.filter((id) => known.has(id) && cantripMatches(lib.spells[id], sort));
          break;
        }
      // falls through
      case 'spell': {
        // A spell known from one source can't be learned again from another of the same class.
        // (A Wizard's prepared spells come from the spellbook: preparing one doesn't make it a duplicate there.)
        const book = /\/(spellbook|copied)$/.test(c.key);
        // (Choosing from your own book, Spell Mastery, isn't "having it twice" with preparing it either.)
        const preparedKey = book || c.def.fromSpellbook ? `${c.key.split('/')[0]}/prepared` : undefined;
        // (Nor do the book's lists clash with choices made from the book: Spell Mastery, Signature Spells.)
        const fromBook = new Set(book ? others.filter((o) => o.def.fromSpellbook).map((o) => o.key) : []);
        const taken = new Set(spells.filter((s) => s.choiceKey !== c.key && s.choiceKey !== preparedKey && !fromBook.has(s.choiceKey ?? '') && s.classId === c.classId).map((s) => s.id));
        // The book's lists (by level, a feature's free spells, copied) hold each spell once.
        if (book) for (const o of others) if (o.classId === c.classId && /\/(spellbook|copied)$/.test(o.key)) o.picks.forEach((p) => taken.add(p));
        available = available.filter((v) => !taken.has(v));
        break;
      }
      case 'feat': {
        const taken = new Set(feats.filter((f) => !f.key.startsWith(`${c.key}=`)).map((f) => f.feat.id));
        available = available.filter((id) => {
          const feat = lib.feats[id];
          if (!feat) return false;
          if (taken.has(id) && !feat.repeatable) return false;
          return qualifies(feat, c.def.ignoreLevel);
        });
        break;
      }
      case 'option': {
        const options = new Map((c.def.options ?? []).map((o) => [o.id, o]));
        available = available.filter((v) => !options.get(v)?.prerequisite || optionQualifies(options.get(v)!, c));
        for (const p of c.picks) {
          const opt = options.get(p);
          if (opt?.prerequisite && !optionQualifies(opt, c)) {
            problems.push({ kind: 'optionPrerequisite', key: c.key, value: p, option: opt });
            available = [...available, p];
          }
        }
        break;
      }
      case 'ability': {
        // What this choice may still add, given every other choice's increase (fixed ones such as Body
        // and Mind come after, with their own cap, so they don't use up this choice's room).
        const max = c.def.max ?? MAX_SCORE;
        const amount = c.def.amount ?? 1;
        const others = scoresWithout(c.key, true).scores;
        const n = (a: string) => c.picks.filter((p) => p === a).length;
        const repeat = !!c.def.allowRepeat;
        available = available.filter((a) => (!repeat && c.picks.includes(a)) || others[a as Ability] + amount * (n(a) + 1) <= max);
        break;
      }
      case 'weaponMastery': {
        const taken = elsewhere(['weaponMastery']);
        available = available.filter((v) => !taken.has(v));
        break;
      }
      default:
        break;
    }
    // Choices of one group share their picks, except repeatable options.
    if (c.def.group) {
      const repeatable = new Set((c.def.options ?? []).filter((o) => o.repeatable).map((o) => o.id));
      const taken = new Set(others.filter((o) => o.def.group === c.def.group).flatMap((o) => o.picks));
      available = available.filter((v) => repeatable.has(v) || !taken.has(v));
    }
    for (const p of c.picks) {
      if (c.def.kind === 'ability') continue; // checked one increase at a time above (abilityCap)
      if (!available.includes(p) && c.def.fromKnown) {
        problems.push({ kind: 'optionPrerequisite', key: c.key, value: p });
        available = [...available, p];
        continue;
      }
      if (!available.includes(p)) {
        const by = granted.has(p) ? (grantFrom.find((g) => [...(g.grants.skills ?? []), ...(g.grants.tools ?? []), ...(g.grants.languages ?? [])].includes(p))?.source ?? '') : undefined;
        problems.push(by === undefined ? { kind: 'duplicate', key: c.key, value: p } : { kind: 'duplicate', key: c.key, value: p, grantedBy: by });
        available = [...available, p];
      }
    }
    // ---- Universal interaction checks: heads-ups on single values ----
    const notes: Record<string, ChoiceNote> = {};
    const fromOthers = grantFrom.filter((g) => !g.key.startsWith(`${c.key}:`) && !g.key.startsWith(`${c.key}=`));
    const haveFrom = (pick: (g: Grants) => readonly string[] | undefined, v: string) => fromOthers.find((g) => pick(g.grants)?.includes(v))?.source;
    // Sources switched off for this character: hide their feats and spells (keep, and flag, what's already picked).
    if (off.size && (c.def.kind === 'feat' || c.def.kind === 'spell' || c.def.kind === 'cantrip' || c.def.kind === 'option')) {
      const sourceOf = (v: string) => (c.def.kind === 'option' ? c.def.options?.find((o) => o.id === v)?.source : (lib.feats[v]?.source ?? lib.spells[v]?.source));
      available = available.filter((v) => !off.has(sourceOf(v) ?? '') || c.picks.includes(v));
      for (const v of c.picks) if (off.has(sourceOf(v) ?? '')) notes[v] = { kind: 'sourceOff', source: sourceOf(v)! };
    }
    if (c.def.kind === 'spell' || (c.def.kind === 'cantrip' && !c.def.fromKnown)) {
      // A spell you already have from somewhere else (Infernal Legacy's Hellish Rebuke, Magic Initiate…).
      // A Wizard's spellbook, copied and prepared picks are one source: preparing a book spell isn't "having it twice".
      const bookRoot = /\/(spellbook|copied|prepared)$/.test(c.key ?? '') || c.def.fromSpellbook ? c.key.split('/')[0] : undefined;
      const sameBook = (k: string | undefined) => !!bookRoot && !!k && k.split('/')[0] === bookRoot && /\/(spellbook|copied|prepared)$/.test(k);
      for (const v of available) {
        const other = spells.find((s) => s.id === v && s.choiceKey !== c.key && !sameBook(s.choiceKey));
        if (other && !notes[v]) notes[v] = { kind: 'alreadyHave', from: other.source };
      }
    }
    if (c.def.kind === 'spell' || c.def.kind === 'cantrip' || c.def.kind === 'feat') {
      // Another version of something you have, or an old version when a 2024 one exists.
      const table: Record<string, { id: string; name: string; source: string }> = c.def.kind === 'feat' ? lib.feats : lib.spells;
      const owned =
        c.def.kind === 'feat'
          ? feats.filter((f) => !f.key.startsWith(`${c.key}=`)).map((f) => ({ id: f.feat.id, name: f.feat.name, from: undefined as string | undefined }))
          : spells.filter((s) => s.choiceKey !== c.key).map((s) => ({ id: s.id, name: lib.spells[s.id]?.name ?? s.id, from: s.source as string | undefined }));
      for (const v of available) {
        const d = table[v];
        if (!d || notes[v]) continue;
        const other = otherVersionOf(d, owned);
        if (other) {
          notes[v] = { kind: 'otherVersion', name: other.name, from: other.from };
          continue;
        }
        const newer = newerVersion(d, table);
        if (newer) notes[v] = { kind: 'olderVersion', name: newer.name };
      }
    }
    if (c.def.kind === 'option') {
      // An option whose saves, resistances, skills or spells you already all have (Resilient on a proficient save).
      for (const o of c.def.options ?? []) {
        const g = o.grants;
        if (!g || !available.includes(o.id)) continue;
        const kinds: [string[] | undefined, (x: Grants) => readonly string[] | undefined][] = [
          [g.saves, (x) => x.saves],
          [g.resistances, (x) => x.resistances],
          [g.skills, (x) => x.skills],
          [g.spells?.map((s) => s.id), (x) => x.spells?.map((s) => s.id)],
        ];
        const relevant = kinds.filter(([vals]) => vals?.length);
        if (relevant.length && relevant.every(([vals, pick]) => vals!.every((v) => haveFrom(pick, v)))) {
          notes[o.id] = { kind: 'alreadyHave', from: haveFrom(relevant[0][1], relevant[0][0]![0])! };
        }
      }
    }
    if (c.def.kind === 'weaponMastery') {
      // Mastery needs proficiency with the weapon.
      for (const v of available) {
        const w = WEAPONS.find((x) => x.name === v);
        if (w && !grants.weapons.has(w.category) && !grants.otherWeapons.has(w.name)) notes[v] = { kind: 'notTrained' };
      }
    }
    for (const p of new Set(c.picks)) if (notes[p]) warnings.push({ kind: 'choice', key: c.key, value: p, note: notes[p] });
    return { ...c, available, notes, remaining: Math.max(0, Math.min(c.def.count - c.picks.length, c.def.count)) };
  });

  /** An option's prerequisite: class level, another option of the group, a known cantrip of a sort. */
  function optionQualifies(opt: OptionDef, c: (typeof rawChoices)[number]): boolean {
    const p = opt.prerequisite;
    if (!p) return true;
    if (p.level && c.gate < p.level) return false;
    if (p.options?.length) {
      const picked = new Set(c.def.group ? rawChoices.filter((o) => o.def.group === c.def.group).flatMap((o) => o.picks) : c.picks);
      if (!p.options.some((id) => picked.has(id))) return false;
    }
    if (p.spells?.length && !spells.some((s) => s.classId === c.classId && p.spells!.includes(s.id))) return false;
    if (p.cantrip) {
      const sort = p.cantrip;
      if (!spells.some((s) => s.classId === c.classId && lib.spells[s.id] && cantripMatches(lib.spells[s.id], sort))) return false;
    }
    return true;
  }

  function qualifies(feat: FeatDef, ignoreLevel = false): boolean {
    const p = feat.prerequisite;
    if (!p) return true;
    if (p.level && !ignoreLevel && level < p.level) return false;
    if (p.anyAbility && !Object.entries(p.anyAbility).some(([a, v]) => abilities[a as Ability] >= (v ?? 0))) return false;
    if (p.allAbilities && !Object.entries(p.allAbilities).every(([a, v]) => abilities[a as Ability] >= (v ?? 0))) return false;
    if (p.spellcasting && !isCaster && !featureIds.has('pact-magic')) return false;
    if (p.feature && !featureIds.has(p.feature)) return false;
    if (p.armor && !grants.armor.has(p.armor)) return false;
    if (p.feats?.length && !p.feats.some((id) => feats.some((f) => f.feat.id === id))) return false;
    // "Elf Kin" and the like count as that species too (species.ts).
    if (p.species?.length && !p.species.some((id) => id === build.speciesId || speciesKin(species?.features).includes(id))) return false;
    if (p.classes?.length && !p.classes.some((id) => classes.some((c) => c.def.id === id))) return false;
    return true;
  }

  for (const f of feats) {
    if (!qualifies(f.feat, f.ignoreLevel) && !f.key.startsWith('bg/')) problems.push({ kind: 'featPrerequisite', key: f.key, featId: f.feat.id });
  }

  // ---- Multiclass prerequisites (13 in the listed abilities, for every class once multiclassed) ----
  if (classes.length > 1) {
    for (const c of classes) {
      const req = c.def.multiclass.requires;
      const ok = c.def.multiclass.requireAny ? req.some((a) => abilities[a] >= 13) : req.every((a) => abilities[a] >= 13);
      if (!ok) problems.push({ kind: 'multiclass', classId: c.def.id, requires: req });
    }
  }

  // ---- Hit Points ----
  const conMod = abilityModifier(abilities.con);
  let maxHp = 0;
  build.classes.forEach((cl, index) => {
    const die = lib.classes[cl.classId]?.hitDie ?? 8;
    for (let l = 1; l <= cl.level; l++) {
      const first = index === 0 && l === 1;
      const rolled = cl.hpRolls?.[l - 1];
      const gain = first ? die : build.hpMode === 'rolled' && rolled ? Math.min(die, Math.max(1, rolled)) : die / 2 + 1;
      maxHp += Math.max(1, gain + conMod);
    }
  });
  maxHp += grants.hpPerLevel * level + grants.hp;
  maxHp = Math.max(1, maxHp);

  const pending = pendingExtra + choices.reduce((s, c) => s + c.remaining, 0) + problems.filter((p) => p.kind === 'missing' && p.what !== 'subclass').length;
  // ---- Picked classes, subclasses, species or background whose source is switched off ----
  if (off.size) {
    if (species && off.has(species.source)) warnings.push({ kind: 'sourceOff', what: 'species', id: species.id, source: species.source });
    if (bg && off.has(bg.source)) warnings.push({ kind: 'sourceOff', what: 'background', id: bg.id, source: bg.source });
    for (const rc of classes) {
      if (off.has(rc.def.source)) warnings.push({ kind: 'sourceOff', what: 'class', id: rc.def.id, source: rc.def.source });
      const sub = rc.subclassId ? lib.subclasses[rc.subclassId] : undefined;
      if (sub && off.has(sub.source)) warnings.push({ kind: 'sourceOff', what: 'subclass', id: sub.id, source: sub.source });
    }
  }

  const tagged: SourcedModifier[] = grantFrom.flatMap((g) => (g.grants.mods ?? []).map((m) => ({ ...m, label: m.label ?? g.source })));
  // Bonuses only written in the text (Fey Ancestry, Halfling Luck, Spell Resistance), unless already tagged.
  const same = (a: Modifier, b: Modifier) => a.target === b.target && !!a.advantage === !!b.advantage && !!a.disadvantage === !!b.disadvantage && a.vs === b.vs && !!a.rerollOnes === !!b.rerollOnes;
  // Species traits also say some in words only species.ts reads ("Advantage on Wisdom and Charisma saving throws").
  const fromText: SourcedModifier[] = features.flatMap((f) => [...textMods(f.text), ...(f.origin === 'species' ? speciesTextMods(f.text).filter((m) => !textMods(f.text).some((x) => same(x, m) && x.skill === m.skill)) : [])].filter((m) => !tagged.some((x) => x.label === f.name && same(x, m))).map((m) => ({ ...m, label: f.name })));
  const mods = [...tagged, ...fromText];
  return { level, classes, features, choices, feats, spells, spellBonuses, mods, grants, abilities, abilitiesBeforeFixed, maxHp, problems, warnings, pending };
}

/** A pick taken back because something chosen later gives it outright. */
export interface DroppedPick {
  key: string;
  value: string;
  grantedBy: string;
  /** The choice it was picked for, to name the value. */
  def?: ChoiceDef;
}

/**
 * Take back picks that a fixed grant now gives anyway (Survival picked for Keen Senses, then the
 * Guide background, which grants Survival): the choice opens again so another value can be picked.
 */
export function dropGrantedPicks(build: Build, lib: Library): { build: Build; dropped: DroppedPick[] } {
  const dropped: DroppedPick[] = [];
  const res = resolve(build, lib);
  for (const p of res.problems) {
    if (p.kind === 'duplicate' && p.grantedBy !== undefined) dropped.push({ key: p.key, value: p.value, grantedBy: p.grantedBy, def: res.choices.find((c) => c.key === p.key)?.def });
  }
  if (!dropped.length) return { build, dropped };
  let next = build;
  for (const d of dropped) next = setChoice(next, d.key, (next.choices[d.key] ?? []).filter((v) => v !== d.value));
  return { build: next, dropped };
}

/** Choices that can be changed during play, on the sheet (see ChoiceDef.onSheet). */
export function sheetChoices(res: Resolution): ResolvedChoice[] {
  return res.choices.filter((x) => x.def.onSheet || x.def.kind === 'weaponMastery');
}

/**
 * A uses count worked out without a class (a feat added by hand): a number, a list by level, PB, an
 * ability modifier or a sum. A class table column counts as 1. Always at least 1.
 */
export function plainUsesCount(count: UsesCount, at: { level: number; pb: number; abilities: Record<Ability, number> }): number {
  let max = 1;
  if (typeof count === 'number') max = count;
  else if (Array.isArray(count)) max = count[Math.min(count.length, at.level) - 1] ?? 1;
  else if (count === 'pb') max = at.pb;
  else if (count.startsWith('f:')) max = countFormula(count.slice(2), at);
  else if (count.startsWith('mod:')) {
    const [ab, plus] = count.slice(4).split('+');
    max = abilityModifier(at.abilities[ab as Ability]) + (parseInt(plus ?? '0', 10) || 0);
  }
  return Math.max(1, max);
}

/** A sum of terms like '2*level+int' or 'pb+1' (see UsesCount). Unknown terms count as 0. */
export function countFormula(expr: string, at: { level: number; pb: number; abilities: Record<Ability, number> }): number {
  let total = 0;
  for (const raw of expr.replace(/\s+/g, '').replace(/-/g, '+-').split('+')) {
    if (!raw) continue;
    const sign = raw.startsWith('-') ? -1 : 1;
    const parts = raw.replace(/^-/, '').split('*');
    let value = 1;
    for (const p of parts) {
      if (/^\d+$/.test(p)) value *= parseInt(p, 10);
      else if (p === 'level') value *= at.level;
      else if (p === 'pb') value *= at.pb;
      // 'lv13': 1 from class level 13 on (Soul Fragments: +1 at 13, +1 more at 17).
      else if (/^lv\d+$/.test(p)) value *= at.level >= Number(p.slice(2)) ? 1 : 0;
      else if ((ABILITIES as readonly string[]).includes(p)) value *= abilityModifier(at.abilities[p as Ability]);
      else value = 0;
    }
    total += sign * value;
  }
  return total;
}
