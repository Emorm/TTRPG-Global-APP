/**
 * Rule modules. A campaign switches modules on; their settings are merged into one RuleSet
 * that the rest of the engine reads. Adding a new house-rule pack = adding a module here.
 */

export type LongRestPlace = 'standard' | 'haven' | 'camp';

export interface RuleSet {
  /** 'standard' = 2024 rules (Long Rest anywhere safe). 'havenCamp' = Ocean Abyss Haven / Proper Camp. */
  restMode: 'standard' | 'havenCamp';
  /** Hours that must pass after a Long Rest ends before another can start. */
  longRestCooldownHours: number;
  /** Track Supplies; a camp Long Rest costs 1 per character. */
  supplies: boolean;
  /** Gain 1 Exhaustion level whenever brought back up from 0 HP. */
  exhaustionOnRevive: boolean;
  /** Highest ability score allowed at character creation. */
  maxStartingScore: number;
  /** Show a doom clock on the campaign screen. */
  doomClock: boolean;
  /** New builds start with optional class features turned on (each character can still switch them off). */
  optionalFeatures: boolean;
}

export interface RuleModule {
  id: string;
  /** i18n keys for the module's name and description. */
  nameKey: 'modules.core.name' | 'modules.oceanAbyss.name';
  descriptionKey: 'modules.core.description' | 'modules.oceanAbyss.description';
  /** Always on; cannot be switched off. */
  locked?: boolean;
  settings: Partial<RuleSet>;
}

export const CORE_2024: RuleModule = {
  id: 'core-2024',
  nameKey: 'modules.core.name',
  descriptionKey: 'modules.core.description',
  locked: true,
  settings: {
    restMode: 'standard',
    longRestCooldownHours: 16,
    supplies: false,
    exhaustionOnRevive: false,
    maxStartingScore: 17,
    doomClock: false,
    optionalFeatures: false,
  },
};

export const OCEAN_ABYSS: RuleModule = {
  id: 'ocean-abyss',
  nameKey: 'modules.oceanAbyss.name',
  descriptionKey: 'modules.oceanAbyss.description',
  settings: {
    restMode: 'havenCamp',
    supplies: true,
    exhaustionOnRevive: true,
    doomClock: true,
    optionalFeatures: true,
  },
};

export const ALL_MODULES: RuleModule[] = [CORE_2024, OCEAN_ABYSS];

/** Merge the core module with the enabled modules, in list order (later modules win). */
export function buildRuleSet(enabledModuleIds: readonly string[] = []): RuleSet {
  const enabled = ALL_MODULES.filter((m) => m.locked || enabledModuleIds.includes(m.id));
  return Object.assign({}, ...enabled.map((m) => m.settings)) as RuleSet;
}

/** Long Rest places offered by the current rules. */
export function longRestPlaces(rules: RuleSet): LongRestPlace[] {
  return rules.restMode === 'havenCamp' ? ['haven', 'camp'] : ['standard'];
}
