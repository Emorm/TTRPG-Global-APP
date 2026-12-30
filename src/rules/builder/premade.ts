/**
 * Ready-made characters for new players: a class, species, background and scores, with every
 * remaining pick filled in (from a short list of good picks first, else the first legal option).
 * The player lands on the builder's last step and can still change anything.
 */
import type { Size } from '../../content/types';
import type { AbilityScores } from '../types';
import type { BackgroundBonus } from './abilityScores';
import { newBuild, setChoice, type Build } from './build';
import type { Library } from './library';
import { resolve } from './resolve';

export interface Premade {
  id: string;
  /** Suggested name. */
  name: string;
  classId: string;
  speciesId: string;
  size: Size;
  backgroundId: string;
  base: AbilityScores;
  bgBonus: BackgroundBonus;
  /** Option ids to prefer wherever a choice offers them (skills, spells, masteries, styles…). */
  prefer: string[];
}

/** Fill every open choice: preferred values first, then the first legal ones. */
export function fillChoices(build: Build, lib: Library, prefer: string[]): Build {
  let b = build;
  const skipped = new Set<string>();
  // One choice at a time, then look again: picks open new choices (a feat's own) and narrow others
  // (a Wizard prepares from the spellbook, so prepared lists go last).
  for (let step = 0; step < 60; step++) {
    const open = resolve(b, lib)
      .choices.filter((c) => c.remaining > 0 && !skipped.has(c.key))
      .sort((x, y) => Number(/prepared/.test(x.key)) - Number(/prepared/.test(y.key)));
    const choice = open[0];
    if (!choice) break;
    // Nothing picked twice (the same skill from the class and from Skillful)…
    const taken = new Set(Object.values(b.choices).flat());
    const fresh = choice.available.filter((v) => !taken.has(v) && !choice.notes[v]);
    // …unless the choice is made from picks made elsewhere (prepared spells from the spellbook).
    const free = fresh.length >= choice.remaining ? fresh : [...fresh, ...choice.available.filter((v) => !choice.picks.includes(v) && !fresh.includes(v))];
    const ranked = [...prefer.filter((v) => free.includes(v)), ...free.filter((v) => !prefer.includes(v))];
    const add = ranked.slice(0, choice.remaining);
    if (!add.length) {
      skipped.add(choice.key);
      continue;
    }
    b = setChoice(b, choice.key, [...choice.picks, ...add]);
  }
  return b;
}

/** The finished level 1 build for a premade character. */
export function premadeBuild(p: Premade, lib: Library): Build {
  const b: Build = {
    ...newBuild(),
    speciesId: p.speciesId,
    size: p.size,
    backgroundId: p.backgroundId,
    base: p.base,
    bgBonus: p.bgBonus,
    classes: [{ classId: p.classId, level: 1 }],
    equipment: { classPick: 'items', backgroundPick: 'items' },
  };
  return fillChoices(b, lib, p.prefer);
}
