/**
 * Shared by the class audit tests: does a feature do anything on the sheet? The same checks the
 * Features tab makes before it shows a button, a roll, an effect switch, a cost or a DC
 * (FeatureControls and the class controls), plus what the builder grants or lets you pick.
 */
import type { FeatureDef } from '../../content/types';
import { applyBuild, newBuild, type Build, type Library } from '../builder';
import { damageReactions } from '../damageReactions';
import { newCharacter } from '../factory';
import {
  announcesUse,
  clericButtons,
  clericLines,
  druidButtons,
  druidLines,
  paladinButtons,
  paladinLines,
  cosmicOmen,
  featureCost,
  featureEffect,
  featureSaveDc,
  flurryStrikes,
  givesHeroicInspiration,
  huskRevive,
  initiativeRefillRule,
  isDruidConversion,
  layOnHandsCures,
  martialLines,
  pactRite,
  rangerReport,
  regainOwner,
  rogueButtons,
  slotCost,
  slotRestoreLevel,
  sorcererDice,
  sorcererInfo,
  triggeredBy,
  type Character,
  type Feature,
} from '../index';

/** Features that are the builder's job (spell lists, picks, proficiencies) rather than the sheet's. */
export const BUILDER_ONLY = /^(?:spellcasting|pact magic|.* subclass|sacred oath|divine domain|druid circle|druidic circle|ability score improvement|epic boon|.* spells|bonus proficienc(?:y|ies)|bonus cantrips?|fighting style(?::.*)?|weapon mastery|druidic|expertise|.* feature|martial archetype|otherworldly patron|primal path|ranger archetype|eldritch versatility)$/i;

/**
 * The rules and sheet code (comments stripped, escapes dropped), for the passive hooks a feature has
 * no button for: attack notes, crit ranges, rest and rage riders, class controls that look a feature
 * up by its name (`has(c, 'Mindless Rage')`) or id slug (`improved-critical`).
 */
declare global {
  interface ImportMeta {
    glob(pattern: string[], options: { query: '?raw'; import: 'default'; eager: true }): Record<string, string>;
  }
}
const SOURCES = import.meta.glob(['../*.ts', '../../sheet/*.tsx'], { query: '?raw', import: 'default', eager: true });
let hookCode: string | undefined;
function code(): string {
  hookCode ??= Object.values(SOURCES)
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:\\'"`])\/\/.*$/gm, '$1')
    .replace(/\\/g, '');
  return hookCode;
}
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The feature is looked up by name or id slug somewhere in the rules or the sheet. */
export function hookedByName(f: Pick<Feature, 'id' | 'name'>): boolean {
  const name = f.name.replace(/ \(2014\)$/, '');
  const multi = /\s/.test(name);
  if (new RegExp(`(?<![\\w-])${escapeRe(name)}(?![\\w-])`, multi ? 'i' : '').test(code())) return true;
  const slug = f.id.split('/').pop() ?? '';
  // Not a `case 'slug':` of another class's switch (druidLines' Land's Stride is the Druid's own).
  return slug.includes('-') && new RegExp(`(?<!case )['"\`/]${escapeRe(slug)}['"\`]`).test(code());
}

export function doesSomething(c: Character, f: Feature, def?: Pick<FeatureDef, 'grants' | 'choices'>): boolean {
  return !!(
    f.uses ||
    f.cost ||
    f.roll ||
    def?.grants ||
    def?.choices ||
    featureCost(c, f) ||
    featureEffect(c, f) ||
    featureSaveDc(c, f) ||
    slotCost(f) ||
    regainOwner(c, f) ||
    slotRestoreLevel(f) ||
    initiativeRefillRule(f) ||
    layOnHandsCures(c, f).length ||
    flurryStrikes(c, f) ||
    cosmicOmen(f, 2) ||
    isDruidConversion(f) ||
    rangerReport(c, f) ||
    rogueButtons(c, f, 30).length ||
    triggeredBy(c, f).length ||
    givesHeroicInspiration(f) ||
    pactRite(c, f) ||
    huskRevive(c, f) ||
    sorcererInfo(c, f).length ||
    sorcererDice(c, f).length ||
    announcesUse(c, f) ||
    paladinLines(c, f).length ||
    paladinButtons(c, f).length ||
    clericLines(c, f).length ||
    clericButtons(c, f).length ||
    druidLines(c, f).length ||
    druidButtons(c, f).length ||
    martialLines(c, f).length ||
    hookedByName(f) ||
    // Named on another feature's card when that one is used (Arcane Charge on Action Surge).
    c.features.some((g) => g.id !== f.id && triggeredBy(c, g).some((x) => x.id === f.id)) ||
    // A switch in the damage box (Superior Hunter's Defense).
    damageReactions(c).some((r) => r.name === f.name)
  );
}

/**
 * Build the class (with every optional feature taken) and the subclass at `level`, and list the
 * features that do nothing on the sheet.
 */
export function textOnlyFeatures(lib: Library, classId: string, subclassId?: string, level = 20): string[] {
  const origin = { speciesId: 'human', size: 'medium' as const, backgroundId: 'sage', bgBonus: { wis: 2, con: 1 } };
  const base = { str: 15, dex: 12, con: 14, int: 10, wis: 15, cha: 14 };
  const b: Build = { ...newBuild(), ...origin, base, classes: [{ classId, level, ...(subclassId ? { subclassId } : {}) }], optional: { enabled: true, taken: Object.keys(lib.optionalFeatures) } };
  const c = applyBuild(newCharacter({ name: 'Audit' }), b, lib);
  const sub = subclassId ? lib.subclasses[subclassId] : undefined;
  const defs = sub ? sub.features : [...lib.classes[classId].features, ...Object.values(lib.optionalFeatures).filter((o) => o.classId === classId)];
  const bad: string[] = [];
  for (const f of c.features) {
    const def = defs.find((d) => d.name === f.name);
    if (!def || def.hidden || BUILDER_ONLY.test(f.name)) continue;
    if (!doesSomething(c, f, def)) bad.push(f.name);
  }
  return bad;
}

/** The subclasses of a class, 2024 and 2014 ids both. */
export const auditSubclasses = (lib: Library, classId: string): string[] =>
  Object.values(lib.subclasses)
    .filter((s) => s.classId === classId || s.classId === classId.replace(/-.*/, ''))
    .map((s) => s.id);
