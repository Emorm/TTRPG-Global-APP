/** Built-in content packs: the SRD 5.2.1 (CC-BY-4.0), the Ocean Abyss homebrew and the table's optional rules. */
import { EXTRA_PACKS, SPELL_LIST_ADDITIONS } from './extra';
import { OCEAN_ABYSS } from './oceanAbyss';
import { SAX_RANGER_PACK } from './saxRanger';
import { SRD_BACKGROUNDS } from './srd/backgrounds';
import { SRD_BEASTS } from './srd/beasts';
import { barbarian, berserker } from './srd/classes/barbarian';
import { bard, collegeOfLore } from './srd/classes/bard';
import { cleric, lifeDomain } from './srd/classes/cleric';
import { circleOfTheLand, druid } from './srd/classes/druid';
import { champion, fighter } from './srd/classes/fighter';
import { monk, warriorOfTheOpenHand } from './srd/classes/monk';
import { oathOfDevotion, paladin } from './srd/classes/paladin';
import { hunter, ranger } from './srd/classes/ranger';
import { rogue, thief } from './srd/classes/rogue';
import { draconicSorcery, sorcerer } from './srd/classes/sorcerer';
import { fiendPatron, warlock } from './srd/classes/warlock';
import { evoker, wizard } from './srd/classes/wizard';
import { SRD_FEATS } from './srd/feats';
import { SRD_ARMOR_ITEMS, SRD_WEAPON_ITEMS } from './srd/items';
import { SRD_SPECIES } from './srd/species';
import { SPELLS_0_3 } from './srd/spells-0-3';
import { SPELLS_4_9 } from './srd/spells-4-9';
import { TR_MAPS } from './tr';
import { applyTranslations, buildTextIndex } from './translations';
import type { ContentPack } from './types';

export const SRD_PACK: ContentPack = {
  id: 'srd',
  name: 'SRD 5.2.1',
  version: 1,
  credit:
    'This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.',
  classes: [barbarian, bard, cleric, druid, fighter, monk, paladin, ranger, rogue, sorcerer, warlock, wizard],
  subclasses: [berserker, collegeOfLore, lifeDomain, circleOfTheLand, champion, warriorOfTheOpenHand, oathOfDevotion, hunter, thief, draconicSorcery, fiendPatron, evoker],
  species: SRD_SPECIES,
  backgrounds: SRD_BACKGROUNDS,
  feats: SRD_FEATS,
  spells: [...SPELLS_0_3, ...SPELLS_4_9],
  items: [...SRD_WEAPON_ITEMS, ...SRD_ARMOR_ITEMS],
  beasts: SRD_BEASTS,
};

/** Add each extra pack to the built-in pack with the same id, or append it as a pack of its own. */
function withExtras(base: ContentPack[], extras: ContentPack[]): ContentPack[] {
  const out = base.map((p) => ({ ...p }));
  for (const x of extras) {
    const same = out.find((p) => p.id === x.id);
    if (!same) {
      out.push(x);
      continue;
    }
    same.classes = [...same.classes, ...x.classes];
    same.subclasses = [...same.subclasses, ...x.subclasses];
    same.species = [...same.species, ...x.species];
    same.backgrounds = [...same.backgrounds, ...x.backgrounds];
    same.feats = [...same.feats, ...x.feats];
    same.spells = [...same.spells, ...x.spells];
    same.optionalFeatures = [...(same.optionalFeatures ?? []), ...(x.optionalFeatures ?? [])];
    same.items = [...(same.items ?? []), ...(x.items ?? [])];
    same.beasts = [...(same.beasts ?? []), ...(x.beasts ?? [])];
  }
  // Put spells on the lists of classes added later (Artificer, Psion), whichever pack the spell is in.
  for (const p of out) {
    p.spells = p.spells.map((sp) => {
      const extra = Object.entries(SPELL_LIST_ADDITIONS).filter(([list, ids]) => ids.includes(sp.id) && !sp.classes.includes(list)).map(([list]) => list);
      return extra.length ? { ...sp, classes: [...sp.classes, ...extra] } : sp;
    });
  }
  return out;
}

export const BUILT_IN_PACKS: ContentPack[] = withExtras([SRD_PACK, OCEAN_ABYSS, SAX_RANGER_PACK], EXTRA_PACKS).map((p) => applyTranslations(p, TR_MAPS[p.id]));

let textIndex: Map<string, string> | undefined;

/** The Turkish version of a built-in rules text a character copied (undefined when there is none). */
export function turkishRulesText(english: string): string | undefined {
  textIndex ??= buildTextIndex(BUILT_IN_PACKS);
  return textIndex.get(english.trim());
}
