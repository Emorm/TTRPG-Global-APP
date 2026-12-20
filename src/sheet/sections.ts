import type { SheetContext } from './context';

/** The sheet's sections, in the order of the section strip. */
export const SECTIONS = ['abilities', 'skills', 'actions', 'spells', 'inventory', 'features', 'defenses', 'training', 'background', 'notes'] as const;
export type Section = (typeof SECTIONS)[number];

/** Short name for the strip; `long` for the section menu. */
export function sectionLabel(t: SheetContext['t'], s: Section, long = false): string {
  switch (s) {
    case 'abilities':
      return t(long ? 'layout.abilitiesLong' : 'layout.abilities');
    case 'defenses':
      return t(long ? 'layout.defensesLong' : 'layout.defenses');
    case 'training':
      return t(long ? 'layout.trainingLong' : 'layout.training');
    case 'skills':
      return t('sheet.tabSkills');
    case 'actions':
      return t('sheet.tabActions');
    case 'spells':
      return t('sheet.tabSpells');
    case 'inventory':
      return t('sheet.tabInventory');
    case 'features':
      return t('sheet.tabFeatures');
    case 'background':
      return t('sheet.tabBackground');
    case 'notes':
      return t('sheet.tabNotes');
  }
}
