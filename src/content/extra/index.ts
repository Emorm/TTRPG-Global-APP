/**
 * Built-in content beyond the SRD, from the table's Drive books: subclasses and spells grouped into one
 * pack per source (Player's Handbook 2024, World of Warcraft homebrew, Arcana Unleashed…), so the
 * content screen can show and switch off each source on its own. All text is in our own words.
 */
import type { ContentPack, OptionalFeatureDef, SpellDef, SubclassDef } from '../types';
import { CLERIC_SUBCLASSES } from './cleric';
import { DRUID_SUBCLASSES } from './druid';
import { PHB_ARCANE_SUBCLASSES } from './phb-arcane';
import { PHB_MARTIAL_SUBCLASSES } from './phb-martial';
import { RANGER_SUBCLASS_OPTIONALS, RANGER_SUBCLASSES } from './ranger';
import { EXTRA_SPELLS_0_1 } from './spells-0-1';
import { EXTRA_SPELLS_2_3 } from './spells-2-3';
import { EXTRA_SPELLS_4_9 } from './spells-4-9';
import { WARLOCK_SUBCLASSES } from './warlock';

/** Name and credit of each source; a source missing here still gets a pack named after its id. */
const SOURCES: Record<string, { name: string; credit: string }> = {
  phb2024: { name: "Player's Handbook (2024)", credit: "Subclasses and spells from the 2024 Player's Handbook, summarised in our own words." },
  wow: { name: 'World of Warcraft (homebrew)', credit: 'World of Warcraft homebrew from dnd2024.wikidot.com, summarised in our own words. Ask your DM.' },
  arcanaUnleashed: { name: 'Arcana Unleashed', credit: 'Arcana Unleashed content, summarised in our own words.' },
  eberron: { name: 'Eberron: Forge of the Artificer', credit: 'Eberron content, summarised in our own words.' },
  faerun: { name: 'Heroes of Faerûn', credit: 'Heroes of Faerûn content, summarised in our own words.' },
  dndbDrops: { name: 'D&D Beyond Drops', credit: 'D&D Beyond Drops content, summarised in our own words.' },
  ravenloft: { name: 'Ravenloft: The Horrors Within', credit: 'Ravenloft content, summarised in our own words.' },
  oceanAbyss: { name: 'Ocean Abyss', credit: 'Ocean Abyss homebrew.' },
  saxRanger: { name: 'Ranger [Remastered] (Sax)', credit: 'Optional Ranger features based on "Ranger [Remastered] 5.24e" by Sax (Homebrewery), summarised in our own words.' },
};

const SUBCLASSES: SubclassDef[] = [...PHB_MARTIAL_SUBCLASSES, ...PHB_ARCANE_SUBCLASSES, ...CLERIC_SUBCLASSES, ...DRUID_SUBCLASSES, ...RANGER_SUBCLASSES, ...WARLOCK_SUBCLASSES];
const SPELLS: SpellDef[] = [...EXTRA_SPELLS_0_1, ...EXTRA_SPELLS_2_3, ...EXTRA_SPELLS_4_9];
const OPTIONALS: OptionalFeatureDef[] = RANGER_SUBCLASS_OPTIONALS;

/** One pack per source id, in a fixed order. Pack ids are `extra-<source>` except where a pack exists already. */
function packsBySource(): ContentPack[] {
  const packs = new Map<string, ContentPack>();
  const get = (source: string): ContentPack => {
    let p = packs.get(source);
    if (!p) {
      const meta = SOURCES[source] ?? { name: source, credit: '' };
      p = { id: source, name: meta.name, version: 1, credit: meta.credit, classes: [], subclasses: [], species: [], backgrounds: [], feats: [], spells: [], optionalFeatures: [] };
      packs.set(source, p);
    }
    return p;
  };
  for (const s of SUBCLASSES) get(s.source).subclasses.push(s);
  for (const s of SPELLS) get(s.source).spells.push(s);
  for (const f of OPTIONALS) get(f.source).optionalFeatures!.push(f);
  const order = Object.keys(SOURCES);
  return [...packs.values()].sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
}

export const EXTRA_PACKS: ContentPack[] = packsBySource();
