/**
 * Audit helper for the Wizard, Artificer and Monk tests: which features of a class (and subclass)
 * built at a level do nothing on the sheet. A feature counts when it has uses, a cost, dice, a grant
 * or a pick, an effect switch, a DC, a slot cost, or lines and buttons of its class controls.
 */
import { BUILT_IN_PACKS } from '../../content';
import { applyBuild, buildLibrary, newBuild, type Build } from '../builder';
import { artificerButtons, artificerLines } from '../artificer';
import { regainOwner } from '../cleric';
import { damageReactions } from '../damageReactions';
import { featureEffect } from '../effects';
import { newCharacter } from '../factory';
import { featureSaveDc } from '../featureDc';
import { flurryStrikes, monkButtons, monkLines } from '../monk';
import { slotRestoreLevel } from '../paladin';
import { featureCost, initiativeRefillRule, slotCost } from '../resources';
import type { Character } from '../types';
import { wizardButtons, wizardLines } from '../wizard';

export const lib = buildLibrary(BUILT_IN_PACKS);

/** The builder's job (spell lists, subclass picks, score increases), not the sheet's. */
const BUILDER = /^(?:spellcasting|wizard subclass|arcane tradition|artificer subclass|artificer specialist|monk subclass|monastic tradition|ability score improvement|epic boon|.* spells)$/i;

export function build(classId: string, level: number, subclassId?: string): Character {
  const b: Build = { ...newBuild(), speciesId: 'human', size: 'medium', backgroundId: 'sage', bgBonus: { int: 2, wis: 1 }, base: { str: 8, dex: 14, con: 14, int: 15, wis: 14, cha: 10 }, classes: [{ classId, level, ...(subclassId ? { subclassId } : {}) }] };
  return applyBuild(newCharacter({ name: 'Test' }), b, lib);
}

/** Names of the class's (or subclass's) features that do nothing on the sheet. */
export function textOnly(classId: string, level: number, subclassId?: string): string[] {
  const c = build(classId, level, subclassId);
  const defs = subclassId ? lib.subclasses[subclassId].features : lib.classes[classId].features;
  const bad: string[] = [];
  for (const f of c.features) {
    const def = defs.find((d) => d.name === f.name);
    if (!def || BUILDER.test(f.name)) continue;
    const real = !!(
      f.uses ||
      f.cost ||
      f.roll ||
      def.grants ||
      def.choices ||
      featureCost(c, f) ||
      featureEffect(c, f) ||
      featureSaveDc(c, f) ||
      slotCost(f) ||
      regainOwner(c, f) ||
      slotRestoreLevel(f) ||
      initiativeRefillRule(f) ||
      flurryStrikes(c, f) ||
      damageReactions(c).some((r) => r.name === f.name) ||
      wizardLines(c, f).length ||
      wizardButtons(c, f).length ||
      artificerLines(c, f).length ||
      artificerButtons(c, f).length ||
      monkLines(c, f).length ||
      monkButtons(c, f).length
    );
    if (!real) bad.push(f.name);
  }
  return bad;
}

/** Every subclass of the class (2024, extended sources, 2014 and UA). */
export const subclassesOf = (root: string) => Object.values(lib.subclasses).filter((s) => s.classId === root);
