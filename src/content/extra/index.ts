/**
 * Built-in content beyond the SRD, from the table's Drive books: subclasses and spells grouped into one
 * pack per source (Player's Handbook 2024, World of Warcraft homebrew, Arcana Unleashed…), so the
 * content screen can show and switch off each source on its own. All text is in our own words.
 */
import type { BackgroundDef, BeastDef, ClassDef, ContentPack, FeatDef, ItemDef, OptionalFeatureDef, Setting, SpeciesDef, SpellDef, SubclassDef } from '../types';
import { ARTIFICER_SPELL_LIST, ARTIFICER_SUBCLASSES, artificer } from './artificer';
import { EXTRA_BACKGROUNDS } from './backgrounds';
import { MM2024_BEASTS } from './beasts-mm2024';
import { SUMMON_MONSTERS } from './monsters-summons';
import { CLERIC_SUBCLASSES } from './cleric';
import { DRUID_SUBCLASSES } from './druid';
import { FEATS_1 } from './feats-1';
import { FEATS_2 } from './feats-2';
import { FEATS_3 } from './feats-3';
import { ITEMS_MAGIC_AB } from './items-magic-ab';
import { ITEMS_MAGIC_CG } from './items-magic-cg';
import { ITEMS_MAGIC_HM } from './items-magic-hm';
import { ITEMS_MAGIC_NR } from './items-magic-nr';
import { ITEMS_MAGIC_SZ } from './items-magic-sz';
import { ITEMS_GEAR } from '../srd/items-gear';
import { PHB_ARCANE_SUBCLASSES } from './phb-arcane';
import { PHB_MARTIAL_SUBCLASSES } from './phb-martial';
import { PSION_SPELL_LIST, PSION_SUBCLASSES, psion } from './psion';
import { RANGER_SUBCLASS_OPTIONALS, RANGER_SUBCLASSES } from './ranger';
import { SPECIES_1 } from './species-1';
import { SPECIES_WOW } from './species-wow';
import { EXTRA_SPELLS_0_1 } from './spells-0-1';
import { EXTRA_SPELLS_2_3 } from './spells-2-3';
import { EXTRA_SPELLS_4_9 } from './spells-4-9';
import { UA_SPELLS } from './spells-ua';
import { SUBCLASSES_A } from './subclasses-a';
import { SUBCLASSES_B } from './subclasses-b';
import { UA_SUBCLASSES_1 } from './ua-subclasses-1';
import { UA_SUBCLASSES_2 } from './ua-subclasses-2';
import { WARLOCK_SUBCLASSES } from './warlock';
import { LEGACY_BACKGROUNDS, LEGACY_BEASTS, LEGACY_CLASSES, LEGACY_FEATS, LEGACY_ITEMS, LEGACY_OPTIONALS, LEGACY_SPECIES, LEGACY_SPELLS, LEGACY_SUBCLASSES } from '../legacy';

/** Name and credit of each source; a source missing here still gets a pack named after its id. */
const SOURCES: Record<string, { name: string; credit: string }> = {
  phb2024: { name: "Player's Handbook (2024)", credit: "Subclasses and spells from the 2024 Player's Handbook, summarised in our own words." },
  wow: { name: 'World of Warcraft (homebrew)', credit: 'World of Warcraft homebrew from dnd2024.wikidot.com, summarised in our own words. Ask your DM.' },
  arcanaUnleashed: { name: 'Arcana Unleashed', credit: 'Arcana Unleashed content, summarised in our own words.' },
  mm2024: { name: 'Monster Manual (2024)', credit: 'Creature stat blocks from the 2024 Monster Manual, numbers as printed and text in our own words.' },
  mm2014: { name: 'Monster Manual (2014)', credit: 'Creature stat blocks from the 2014 Monster Manual, numbers as printed and text in our own words.' },
  eberron: { name: 'Eberron: Forge of the Artificer', credit: 'Eberron content, summarised in our own words.' },
  faerun: { name: 'Heroes of Faerûn', credit: 'Heroes of Faerûn content, summarised in our own words.' },
  dndbDrops: { name: 'D&D Beyond Drops', credit: 'D&D Beyond Drops content, summarised in our own words.' },
  lorwyn: { name: 'Lorwyn', credit: 'Lorwyn content, summarised in our own words.' },
  lamordia: { name: 'Project Lamordia', credit: 'Project Lamordia content, summarised in our own words.' },
  ua: { name: 'Unearthed Arcana (playtest)', credit: 'Unearthed Arcana playtest material, summarised in our own words. Playtest rules may change; ask your DM.' },
  astarion: { name: "Astarion's Book of Hungers", credit: "Astarion's Book of Hungers content, summarised in our own words." },
  ravenloft: { name: 'Ravenloft: The Horrors Within', credit: 'Ravenloft content, summarised in our own words.' },
  phb2014: { name: "Player's Handbook (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  dmg2014: { name: "Dungeon Master's Guide (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  xge2014: { name: "Xanathar's Guide to Everything (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  tce2014: { name: "Tasha's Cauldron of Everything (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  scag2014: { name: "Sword Coast Adventurer's Guide (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  mpmm2014: { name: "Monsters of the Multiverse, Volo's and Mordenkainen's (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  egw2014: { name: "Explorer's Guide to Wildemount (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  mot2014: { name: "Mythic Odysseys of Theros (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  ftd2014: { name: "Fizban's Treasury of Dragons (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  ggr2014: { name: "Guildmasters' Guide to Ravnica (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  vrgr2014: { name: "Van Richten's Guide to Ravenloft (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  bgg2014: { name: "Bigby Presents: Glory of the Giants (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  dsdq2014: { name: "Dragonlance: Shadow of the Dragon Queen (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  erlw2014: { name: "Eberron: Rising from the Last War (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  scc2014: { name: "Strixhaven: A Curriculum of Chaos (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  sais2014: { name: "Spelljammer: Adventures in Space (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  psk2014: { name: "Planescape: Adventures in the Multiverse (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  wbtw2014: { name: "The Wild Beyond the Witchlight (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  aiAcq2014: { name: "Acquisitions Incorporated (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  adv2014: { name: "Adventure books (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  al2014: { name: "Adventurers League (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words. Organized-play options; ask your DM." },
  bomt2014: { name: "The Book of Many Things (2014)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words." },
  ua2014: { name: "Unearthed Arcana 2014 (playtest)", credit: "2014 playtest content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words. Playtest material, often revised or replaced in later books; ask your DM." },
  planeShift2014: { name: "Plane Shift (2014, unofficial)", credit: "2014 content adapted to the 2024 rules (subclass features below the class's subclass level come at that level; ability score increases come from backgrounds), summarised in our own words. Unofficial Magic: The Gathering supplements; ask your DM." },
  oceanAbyss: { name: 'Ocean Abyss', credit: 'Ocean Abyss homebrew.' },
  saxRanger: { name: 'Ranger [Remastered] (Sax)', credit: 'Optional Ranger features based on "Ranger [Remastered] 5.24e" by Sax (Homebrewery), summarised in our own words.' },
};

const CLASSES: ClassDef[] = [artificer, psion, ...LEGACY_CLASSES];
const SUBCLASSES: SubclassDef[] = [
  ...PHB_MARTIAL_SUBCLASSES,
  ...PHB_ARCANE_SUBCLASSES,
  ...CLERIC_SUBCLASSES,
  ...DRUID_SUBCLASSES,
  ...RANGER_SUBCLASSES,
  ...WARLOCK_SUBCLASSES,
  ...SUBCLASSES_A,
  ...SUBCLASSES_B,
  ...UA_SUBCLASSES_1,
  ...UA_SUBCLASSES_2,
  ...ARTIFICER_SUBCLASSES,
  ...PSION_SUBCLASSES,
  ...LEGACY_SUBCLASSES,
];
const SPECIES: SpeciesDef[] = [...SPECIES_1, ...SPECIES_WOW, ...LEGACY_SPECIES];
/** Items the wiki lists under D&D Beyond Drops that come from Astarion's Book of Hungers. */
const ASTARION = new Set([
  'carouser', 'vampire-devotee', 'vampire-survivor',
  'tireless-reveler', 'vampire-hunter', 'vampires-plaything', 'boon-of-blazing-dawn', 'boon-of-looming-shadows', 'boon-of-misty-escape',
  'bloodlust', 'bomber', 'cloying-mists', 'delicious-pain', 'light-bringer', 'love-bites', 'putrefy', 'rebuke', 'treacherous-allure', 'vampire-touched',
]);
const fromAstarion = <T extends { id: string; source: string }>(x: T): T => (ASTARION.has(x.id) && x.source === 'dndbDrops' ? { ...x, source: 'astarion' } : x);
const FEATS: FeatDef[] = [...[...FEATS_1, ...FEATS_2, ...FEATS_3].map(fromAstarion), ...LEGACY_FEATS];
const BACKGROUNDS: BackgroundDef[] = [...EXTRA_BACKGROUNDS.map(fromAstarion), ...LEGACY_BACKGROUNDS];
const SPELLS: SpellDef[] = [...EXTRA_SPELLS_0_1, ...EXTRA_SPELLS_2_3, ...EXTRA_SPELLS_4_9, ...UA_SPELLS, ...LEGACY_SPELLS];
const BEASTS: BeastDef[] = [...MM2024_BEASTS, ...SUMMON_MONSTERS, ...LEGACY_BEASTS];
const OPTIONALS: OptionalFeatureDef[] = [...RANGER_SUBCLASS_OPTIONALS, ...LEGACY_OPTIONALS];
const ITEMS: ItemDef[] = [...[...ITEMS_GEAR, ...ITEMS_MAGIC_AB, ...ITEMS_MAGIC_CG, ...ITEMS_MAGIC_HM, ...ITEMS_MAGIC_NR, ...ITEMS_MAGIC_SZ].map(fromAstarion), ...LEGACY_ITEMS];

/** Books tied to one world: everything in them gets that setting unless an entry says otherwise. */
const PACK_SETTINGS: Record<string, Setting> = {
  wow: 'warcraft',
  eberron: 'eberron',
  erlw2014: 'eberron',
  faerun: 'forgottenRealms',
  scag2014: 'forgottenRealms',
  astarion: 'forgottenRealms',
  ravenloft: 'ravenloft',
  vrgr2014: 'ravenloft',
  lamordia: 'ravenloft',
  lorwyn: 'lorwyn',
  egw2014: 'exandria',
  mot2014: 'theros',
  ggr2014: 'ravnica',
  dsdq2014: 'dragonlance',
  scc2014: 'strixhaven',
  sais2014: 'spelljammer',
  psk2014: 'planescape',
};

/** One pack per source id, in a fixed order. Pack ids are `extra-<source>` except where a pack exists already. */
function packsBySource(): ContentPack[] {
  const packs = new Map<string, ContentPack>();
  const get = (source: string): ContentPack => {
    let p = packs.get(source);
    if (!p) {
      const meta = SOURCES[source] ?? { name: source, credit: '' };
      p = { id: source, name: meta.name, version: 1, credit: meta.credit, setting: PACK_SETTINGS[source], classes: [], subclasses: [], species: [], backgrounds: [], feats: [], spells: [], optionalFeatures: [], items: [], beasts: [] };
      packs.set(source, p);
    }
    return p;
  };
  for (const c of CLASSES) get(c.source).classes.push(c);
  for (const s of SUBCLASSES) get(s.source).subclasses.push(s);
  for (const s of SPECIES) get(s.source).species.push(s);
  for (const b of BACKGROUNDS) get(b.source).backgrounds.push(b);
  for (const f of FEATS) get(f.source).feats.push(f);
  for (const s of SPELLS) get(s.source).spells.push(s);
  for (const f of OPTIONALS) get(f.source).optionalFeatures!.push(f);
  for (const i of ITEMS) get(i.source).items!.push(i);
  for (const b of BEASTS) get(b.source).beasts!.push(b);
  const order = Object.keys(SOURCES);
  return [...packs.values()].sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
}

export const EXTRA_PACKS: ContentPack[] = packsBySource();

/** Spells (of any pack) that belong on the new classes' lists: added to each spell's `classes`. */
export const SPELL_LIST_ADDITIONS: Record<string, string[]> = { artificer: ARTIFICER_SPELL_LIST, psion: PSION_SPELL_LIST };
