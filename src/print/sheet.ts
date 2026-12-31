/**
 * Printing a character: the table's own 24-page Ocean Abyss sheet (assets/print/character-sheet.html),
 * unchanged, filled with the character (ocean/toOcean.ts makes the data, ocean/fill.ts writes it in).
 * Pure TypeScript, no React Native, so it can be unit tested and previewed in a desktop browser.
 */
import type { BeastDef } from '../content/types';
import { pactSlots, spellSlots, wildShapeLimits, type Character, type Spell } from '../rules';
import { OCEAN_BOXES } from './ocean/boxes';
import { fillOceanSheet, type OceanSection } from './ocean/fill';
import { OCEAN_SHEET_HTML } from './ocean/sheetHtml';
import { isExtraSpell, isKeyFeature, toOceanAbyss } from './ocean/toOcean';

export { isExtraSpell, isKeyFeature };

export const PRINT_SECTIONS = ['core', 'profile', 'features', 'spells', 'companions', 'wildShape', 'notes', 'gear'] as const;
export type PrintSection = (typeof PRINT_SECTIONS)[number];

/** The sheet's own section names (data-section on its pages). */
const SHEET_SECTION: Record<PrintSection, OceanSection> = {
  core: 'core',
  profile: 'characterProfile',
  features: 'featuresAndTraits',
  spells: 'spells',
  companions: 'companions',
  wildShape: 'wildShape',
  notes: 'notes',
  gear: 'gearAndQuickReference',
};

export interface PrintOptions {
  /** 'blank' prints the empty sheet to fill in by hand. */
  mode: 'filled' | 'blank';
  sections: Record<PrintSection, boolean>;
  /** Also print the extra feature, spell and notes pages that have nothing written on them. */
  emptyPages: boolean;
  /** Only features with uses, dice, an action to take or a long text (Land's Aid, Channel Divinity…). */
  keyFeaturesOnly: boolean;
  /** Cantrips and spells from feats, species, items and invocations first, then the class spells. */
  extrasFirst: boolean;
  /** Leave the Prepared boxes empty, to fill in at each long rest. */
  blankPrepared: boolean;
  /** Cards for every spell on the class lists (all levels), not only the character's own. */
  allClassSpells?: boolean;
  /** Leave numbers that change empty (spell save DC and attack). */
  blankNumbers?: boolean;
  /**
   * Fill in only these pages; every other page that is switched on prints empty, as on a blank sheet
   * (the spell presets: the whole sheet to fill by hand, with the spell pages already done).
   */
  fillOnly?: PrintSection[];
}

export const PRINT_PRESETS = ['full', 'spells', 'spellsKey'] as const;
export type PrintPreset = (typeof PRINT_PRESETS)[number];

/** The sheet is A4; page size in points (72 per inch), as expo-print wants it. */
export const PAGE_SIZE = { width: 595, height: 842 };

const casts = (ch: Character) => ch.spells.length > 0 || spellSlots(ch).length > 0 || pactSlots(ch).count > 0;
const allOn = () => Object.fromEntries(PRINT_SECTIONS.map((k) => [k, true])) as PrintOptions['sections'];

export function isDruid(ch: Pick<Character, 'className'>): boolean {
  return ch.className.trim().toLowerCase() === 'druid';
}

/** Wild Shape uses for a druid of this level (0 below level 2). */
export function wildShapeUses(level: number): number {
  return level >= 17 ? 4 : level >= 6 ? 3 : level >= 2 ? 2 : 0;
}

/** Options for a ready-made print job: the whole sheet, the spells, or the spells and key features. */
export function presetOptions(ch: Character, base: PrintOptions, preset: PrintPreset): PrintOptions {
  if (preset === 'full') return { ...base, sections: allOn(), fillOnly: undefined, keyFeaturesOnly: false, extrasFirst: false, blankPrepared: false, allClassSpells: false, blankNumbers: false };
  // The spell pages, plus the forms and creatures a caster calls on: Wild Shapes, polymorphs, companions.
  const shapes = !!wildShapeLimits(ch) || (isDruid(ch) && ch.level >= 2) || ch.spells.some((s) => /polymorph/.test(s.spellId ?? s.id));
  const pets = (ch.companions?.length ?? 0) > 0;
  // Every page prints; only these are filled in, the rest stay empty to write on by hand.
  const fillOnly = PRINT_SECTIONS.filter((k) => k === 'spells' || (preset === 'spellsKey' && k === 'features') || (k === 'wildShape' && shapes) || (k === 'companions' && pets));
  return { ...base, sections: allOn(), fillOnly, keyFeaturesOnly: preset === 'spellsKey', extrasFirst: true, blankPrepared: true, allClassSpells: true, blankNumbers: true };
}

/** Sensible defaults: only the pages this character needs. */
export function defaultPrintOptions(ch: Character): PrintOptions {
  return {
    mode: 'filled',
    sections: {
      core: true,
      profile: true,
      features: true,
      spells: casts(ch),
      companions: (ch.companions?.length ?? 0) > 0,
      wildShape: !!wildShapeLimits(ch) || (isDruid(ch) && ch.level >= 2),
      notes: true,
      gear: true,
    },
    emptyPages: false,
    keyFeaturesOnly: false,
    extrasFirst: false,
    blankPrepared: false,
  };
}

/**
 * The sheet as one HTML document, ready for expo-print or the browser's print dialog.
 * `beasts` (the content library's) fills the companion and Wild Shape stat blocks; `listSpells` adds
 * cards for the class lists.
 */
export function buildSheetHtml(ch: Character | undefined, opts: PrintOptions, beasts: Record<string, BeastDef> = {}, listSpells: Spell[] = []): string {
  const filled = opts.mode === 'filled' && !!ch;
  const data = filled ? toOceanAbyss(ch, beasts, { keyFeaturesOnly: opts.keyFeaturesOnly, extrasFirst: opts.extrasFirst, blankPrepared: opts.blankPrepared, blankNumbers: opts.blankNumbers, listSpells }) : undefined;
  const sections = PRINT_SECTIONS.filter((k) => opts.sections[k]).map((k) => SHEET_SECTION[k]);
  const fill = filled && opts.fillOnly ? opts.fillOnly.map((k) => SHEET_SECTION[k]) : undefined;
  const html = fillOceanSheet(OCEAN_SHEET_HTML, data, OCEAN_BOXES, { sections, fill, emptyPages: opts.emptyPages || !filled });
  return filled && ch.name ? html.replace(/<title>[^<]*<\/title>/, `<title>${ch.name.replace(/[<&>]/g, '')}</title>`) : html;
}
