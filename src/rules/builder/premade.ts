/**
 * Ready-made characters for new players: a class, species, background and scores, with every
 * remaining pick filled in (from a short list of good picks first, else the first legal option).
 * The player lands on the builder's last step and can still change anything.
 */
import type { Size } from '../../content/types';
import { newCharacter } from '../factory';
import type { AbilityScores, Character } from '../types';
import { applyStartingEquipment } from './apply';
import type { BackgroundBonus } from './abilityScores';
import { newBuild, setChoice, type Build } from './build';
import type { Library } from './library';
import { resolve } from './resolve';
import { isOlderSource } from '../versions';

export interface Premade {
  id: string;
  /** Suggested name. */
  name: string;
  classId: string;
  /** The default subclass, taken once the class reaches its subclass level. */
  subclassId?: string;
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
  for (let step = 0; step < 200; step++) {
    const res = resolve(b, lib);
    const all = res.choices;
    // Cantrips before options (Agonizing Blast needs a damage cantrip to pick), prepared spells last
    // (a Wizard prepares from the spellbook).
    // (Spell Mastery and Signature Spells pick from the spellbook: after it too.)
    const order = (c: (typeof all)[number]) => (/prepared/.test(c.key) || c.def.fromSpellbook ? 2 : c.def.kind === 'cantrip' && !c.def.fromKnown ? 0 : 1);
    const open = all.filter((c) => c.remaining > 0 && !skipped.has(c.key)).sort((x, y) => order(x) - order(y));
    const choice = open[0];
    if (!choice) break;
    // Ability increases: into the preferred abilities that still have room, +2 to one when it fits.
    if (choice.def.kind === 'ability') {
      // Room before fixed increases (Body and Mind, Primal Champion): those come after, with their own cap.
      const max = choice.def.max ?? 20;
      const room = (a: string) => max - (res.abilitiesBeforeFixed[a as keyof typeof res.abilitiesBeforeFixed] ?? 0);
      const wanted = [...prefer.filter((v) => choice.available.includes(v)), ...choice.available.filter((v) => !prefer.includes(v))].filter((a) => room(a) > 0);
      const add: string[] = [];
      for (const a of wanted) {
        while (add.length < choice.remaining && room(a) - add.filter((x) => x === a).length > 0 && (choice.def.allowRepeat || !add.includes(a))) add.push(a);
        if (add.length >= choice.remaining) break;
      }
      if (!add.length) {
        skipped.add(choice.key);
        continue;
      }
      b = setChoice(b, choice.key, [...choice.picks, ...add]);
      continue;
    }
    // Nothing picked twice among choices of one kind (the same skill from the class and from
    // Skillful); a spellcasting ability of CHA doesn't stop an ASI into CHA…
    const taken = new Set(all.filter((c) => c.key !== choice.key && c.def.kind === choice.def.kind).flatMap((c) => c.picks));
    // A repeatable feat (Ability Score Improvement) can be taken again.
    const repeatable = (v: string) => choice.def.kind === 'feat' && !!lib.feats[v]?.repeatable;
    const fresh = choice.available.filter((v) => (!taken.has(v) || repeatable(v)) && !choice.notes[v]);
    // …unless the choice is made from picks made elsewhere (prepared spells from the spellbook).
    const free = fresh.length >= choice.remaining ? fresh : [...fresh, ...choice.available.filter((v) => !choice.picks.includes(v) && !fresh.includes(v))];
    // 2014 and playtest versions only when nothing else is left.
    const older = (v: string) => {
      const source = lib.spells[v]?.source ?? lib.feats[v]?.source ?? lib.optionalFeatures[v]?.source;
      return !!source && isOlderSource(source);
    };
    // Options that need a higher level than the choice's own wait for a later choice (Thirsting Blade
    // goes in the level-5 invocations, not the level-2 ones), unless nothing else is left.
    const late = (v: string) => (choice.def.options?.find((o) => o.id === v)?.prerequisite?.level ?? 0) > choice.level;
    const rest = free.filter((v) => !prefer.includes(v));
    // Spells from the core book (SRD / 2024 PHB) before other books' spells (homebrew, Drops, Arcana Unleashed…).
    const coreSpell = (v: string) => !lib.spells[v] || lib.spells[v].source === 'srd' || lib.spells[v].source === 'phb2024';
    const main = [
      ...prefer.filter((v) => free.includes(v) && !late(v)),
      ...rest.filter((v) => !older(v) && !late(v) && coreSpell(v)),
      ...rest.filter((v) => !older(v) && !late(v) && !coreSpell(v)),
    ];
    const ranked = [...(choice.def.kind === 'spell' ? spreadByLevel(main, lib) : main), ...rest.filter((v) => older(v) && !late(v)), ...free.filter(late)];
    const add = ranked.slice(0, choice.remaining);
    if (!add.length) {
      skipped.add(choice.key);
      continue;
    }
    b = setChoice(b, choice.key, [...choice.picks, ...add]);
  }
  return b;
}

/**
 * Spells taken in turns from the highest level down (keeping the ranking within a level), so a
 * level 5 Wizard's book and prepared list hold level 3 and 2 spells too, not only level 1 ones.
 */
function spreadByLevel(ranked: string[], lib: Library): string[] {
  const byLevel = new Map<number, string[]>();
  for (const v of ranked) {
    const lvl = lib.spells[v]?.level ?? 0;
    byLevel.set(lvl, [...(byLevel.get(lvl) ?? []), v]);
  }
  const levels = [...byLevel.keys()].sort((a, b) => b - a);
  const out: string[] = [];
  while (out.length < ranked.length) {
    for (const l of levels) {
      const next = byLevel.get(l)!.shift();
      if (next) out.push(next);
    }
  }
  return out;
}

/** Levels offered when making a premade character. */
export const PREMADE_LEVELS = [1, 3, 5, 8, 11, 15, 20];

/** The finished build for a premade character, at level 1 or any level up to 20. */
export function premadeBuild(p: Premade, lib: Library, level = 1): Build {
  const lvl = Math.min(20, Math.max(1, Math.round(level)));
  const subLevel = lib.classes[p.classId]?.subclassLevel ?? 3;
  const b: Build = {
    ...newBuild(),
    speciesId: p.speciesId,
    size: p.size,
    backgroundId: p.backgroundId,
    base: p.base,
    bgBonus: p.bgBonus,
    classes: [{ classId: p.classId, level: lvl, subclassId: p.subclassId && lvl >= subLevel ? p.subclassId : undefined }],
    equipment: { classPick: 'items', backgroundPick: 'items' },
  };
  return fillChoices(b, lib, p.prefer);
}

/**
 * Put a character made from a premade back to that premade's defaults, at its current level: every
 * pick, score, item and used resource as new. Its name, campaign, profile (portrait, story) and id stay.
 */
export function resetToPremade(ch: Character, p: Premade, lib: Library): Character {
  const fresh = newCharacter({ name: ch.name, premade: p.id });
  const next = applyStartingEquipment({ ...fresh, id: ch.id, createdAt: ch.createdAt, campaignId: ch.campaignId, profile: ch.profile }, premadeBuild(p, lib, ch.level), lib);
  return { ...next, updatedAt: Date.now() };
}
