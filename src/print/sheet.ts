/**
 * Printing a character: the table's own 24-page Ocean Abyss sheet (assets/print/character-sheet.html),
 * unchanged, filled with the character (ocean/toOcean.ts makes the data, ocean/fill.ts writes it in).
 * Pure TypeScript, no React Native, so it can be unit tested and previewed in a desktop browser.
 */
import type { BeastDef, ClassDef, ItemDef } from '../content/types';
import { isPortrait, pactSlots, spellSlots, wildShapeLimits, type Character, type Spell } from '../rules';
import { OCEAN_BOXES } from './ocean/boxes';
import { fillOceanSheet, type FeatureCards, type OceanSection, type SpellCards } from './ocean/fill';
import { OCEAN_SHEET_HTML } from './ocean/sheetHtml';
import { isExtraSpell, isKeyFeature, statBlocks, toOceanAbyss } from './ocean/toOcean';

export { isExtraSpell, isKeyFeature, statBlocks };
export { FEATURE_CARD_CHOICES, SPELL_CARD_CHOICES, type FeatureCards, type SpellCards } from './ocean/fill';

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
  /** Sections to fill in. Every page of the sheet prints; the others stay empty, to write on by hand. */
  sections: Record<PrintSection, boolean>;
  /** Only features with uses, dice, an action to take or a long text (Land's Aid, Channel Divinity…). */
  keyFeaturesOnly: boolean;
  /** Cantrips and spells from feats, species, items and invocations first, then the class spells. */
  extrasFirst: boolean;
  /** Leave the Prepared boxes empty, to fill in at each long rest. */
  blankPrepared: boolean;
  /** Spell cards on each later spell page: the sheet's 12, or 10 or 8 taller ones with more room for text. */
  spellCards?: SpellCards;
  /** Feature cards on each feature page: the sheet's 10, or 8 or 6 taller ones with more room for text. */
  featureCards?: FeatureCards;
  /** Write the stat blocks of summoning spells (Battle Familiar, Summon Beast…) on the notes pages. */
  statBlocks?: boolean;
  /**
   * Also the stat blocks of the summoning spells on the class lists the character has not prepared or
   * cannot cast yet (a level 8 Cleric's Summon Celestial), whether or not their cards print.
   */
  unpreparedStatBlocks?: boolean;
  /** Print the character's portrait in the sheet's portrait box (on when it has one). */
  portrait?: boolean;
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
  if (preset === 'full') return { ...base, sections: allOn(), fillOnly: undefined, keyFeaturesOnly: false, extrasFirst: true, blankPrepared: false, allClassSpells: false, blankNumbers: false };
  // The spell pages, plus the forms and creatures a caster calls on: Wild Shapes, polymorphs, companions.
  const shapes = !!wildShapeLimits(ch) || (isDruid(ch) && ch.level >= 2) || ch.spells.some((s) => /polymorph/.test(s.spellId ?? s.id));
  const pets = (ch.companions?.length ?? 0) > 0;
  // Every page prints; only these are filled in, the rest stay empty to write on by hand.
  const fillOnly = PRINT_SECTIONS.filter((k) => k === 'spells' || (preset === 'spellsKey' && k === 'features') || (k === 'wildShape' && shapes) || (k === 'companions' && pets));
  // The class-list cards include summoning spells: their stat blocks go on the Notes pages.
  return { ...base, sections: allOn(), fillOnly, keyFeaturesOnly: preset === 'spellsKey', extrasFirst: true, blankPrepared: true, allClassSpells: true, blankNumbers: true, statBlocks: true, unpreparedStatBlocks: true };
}

/** Sensible defaults: fill in the pages this character uses. */
export function defaultPrintOptions(ch: Character, beasts: Record<string, BeastDef> = {}): PrintOptions {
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
    keyFeaturesOnly: false,
    extrasFirst: true,
    blankPrepared: false,
    portrait: isPortrait(ch.profile?.portrait),
    statBlocks: statBlocks(ch, [], beasts).length > 0,
  };
}

/**
 * The sheet as one HTML document, ready for expo-print or the browser's print dialog.
 * `beasts` (the content library's) fills the companion and Wild Shape stat blocks; `listSpells` adds
 * cards for the class lists.
 */
export function buildSheetHtml(
  ch: Character | undefined,
  opts: PrintOptions,
  beasts: Record<string, BeastDef> = {},
  listSpells: Spell[] = [],
  lib: { items?: Record<string, ItemDef>; classes?: Record<string, ClassDef> } = {},
  /** The class-list spells, for the stat blocks of summoning spells not prepared (defaults to `listSpells`). */
  classList: Spell[] = listSpells,
): string {
  const filled = opts.mode === 'filled' && !!ch;
  const data = filled
    ? toOceanAbyss(ch, beasts, { keyFeaturesOnly: opts.keyFeaturesOnly, extrasFirst: opts.extrasFirst, blankPrepared: opts.blankPrepared, blankNumbers: opts.blankNumbers, listSpells, items: lib.items, classes: lib.classes, noPortrait: opts.portrait === false, statBlocks: opts.statBlocks || opts.unpreparedStatBlocks, statBlockSpells: opts.unpreparedStatBlocks ? classList : [], spellCards: opts.spellCards, featureCards: opts.featureCards })
    : undefined;
  // All 24 pages always print; switched-off sections are left empty, to write on by hand.
  const fillOnly = opts.fillOnly;
  // Stat blocks go on the Notes pages even when a preset leaves Notes empty (then without the player's own notes).
  const blocksOnly = !!(opts.statBlocks || opts.unpreparedStatBlocks) && opts.sections.notes && !!fillOnly && !fillOnly.includes('notes');
  const fill = PRINT_SECTIONS.filter((k) => opts.sections[k] && (!fillOnly || fillOnly.includes(k) || (k === 'notes' && blocksOnly))).map((k) => SHEET_SECTION[k]);
  // Stat block notes carry a session label; the player's own notes have none.
  const pageData = data && blocksOnly ? { ...data, notes: data.notes?.filter((n) => n.session) } : data;
  // The portrait prints in its boxes even on pages a preset leaves empty.
  const always = pageData?.profile?.portrait ? ({ profile: { portrait: pageData.profile.portrait } } as typeof pageData) : undefined;
  const html = fillOceanSheet(OCEAN_SHEET_HTML, pageData, OCEAN_BOXES, { fill, spellCards: opts.spellCards, featureCards: opts.featureCards, always });
  return filled && ch.name ? html.replace(/<title>[^<]*<\/title>/, `<title>${ch.name.replace(/[<&>]/g, '')}</title>`) : html;
}
