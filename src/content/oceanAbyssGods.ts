/**
 * The gods of Ocean Abyss (the campaign owner's own setting): the Qurtz pantheon of Dor ma la,
 * the Hist (House of Kimerin) and the beings outside the Pantheon they married.
 * Kept as data so each god's family can be worked out and shown in the compendium as lore.
 */
import { DOC, docUrl } from './oceanAbyssDocs';
import { OCEAN_ABYSS_STORIES } from './oceanAbyssStories';
import type { LoreDef } from './types';

type Group = 'qurtz' | 'hist' | 'outside';
type Sex = 'm' | 'f' | 'b';

interface God {
  id: string;
  name: string;
  domains: string;
  group: Group;
  sex?: Sex;
  /** Overrides the plain gender word. */
  sexNote?: string;
  note: string;
}

const GODS: God[] = [
  { id: 'ohr', name: 'Ohrmendos', domains: 'Time, dream and fear', group: 'outside', sex: 'm', note: "Not a god but a Deity: time, dream and fear themselves. Zeamaloth's second husband." },
  { id: 'zea', name: 'Zeamaloth', domains: 'Forge and hearth', group: 'qurtz', sex: 'f', note: 'The Eternal Mother and Queen of the Pantheon. She forged the first gods, and Kimerin was born of her too.' },
  { id: 'aru', name: 'Aruzeth †', domains: 'Life, light and soul', group: 'qurtz', sex: 'm', note: 'The first god born of Zeamaloth\'s forge, and her first husband. He "died" taking Trýgg\'s fated death, yet the Sun still shines.' },
  { id: 'tal', name: 'Talauron', domains: 'Order, war', group: 'qurtz', sex: 'm', note: 'God of Order, Capital Punishment and Discipline, the first God of War. Called Woden or Hotan in Farlanden. Rules Hell.' },
  { id: 'ely', name: 'Elydium', domains: 'Nature, the Heaven', group: 'qurtz', sex: 'f', note: 'Goddess of Nature, Craft, Geology and Midwives. She is herself the Heaven the dead go to.' },
  { id: 'cie', name: 'Cién/Pälmrot', domains: 'Dawn and dusk', group: 'qurtz', sex: 'm', note: 'The visible darkness: the night sky that guides travellers. With Helbent he forms Hul-Mýhýr.' },
  { id: 'hel', name: 'Helbent', domains: 'Darkness of the mind', group: 'qurtz', sex: 'f', note: 'The hidden darkness of the mind; patron of curiosity and knowledge.' },
  { id: 'dsm', name: 'The Smith', domains: 'Daughter, not yet named', group: 'qurtz', sex: 'f', note: 'Daughter of Zeamaloth and Ohrmendos, a blacksmith like her mother. It is said one of the two sisters will inherit the keys of creation and forge the next multiverse.' },
  { id: 'dpa', name: 'The Painter', domains: 'Daughter, not yet named', group: 'qurtz', sex: 'f', note: 'Daughter of Zeamaloth and Ohrmendos, an artist and painter. It is said one of the two sisters will inherit the keys of creation and paint the next multiverse.' },
  { id: 'dyn', name: 'Dyne', domains: 'Spring and harvest', group: 'qurtz', sex: 'f', note: 'Goddess of Spring and Harvest, as harsh as her father.' },
  { id: 'pyo', name: 'Pyölmin', domains: 'Cultivation', group: 'qurtz', sex: 'm', note: 'God of Cultivation, Handiwork and Processing.' },
  { id: 'ome', name: 'Omensia', domains: 'Love, wine, betrayal', group: 'qurtz', sex: 'f', note: 'Goddess of Love, Wine and Betrayal.' },
  { id: 'tha', name: 'Thartaag', domains: 'Money and value', group: 'qurtz', sex: 'm', note: "God of Money and Value, Omensia's consort." },
  { id: 'inf', name: 'Infemâ', domains: 'Fire and invention', group: 'qurtz', sex: 'f', note: "Goddess of Fire and Invention, her mother's little sparkling. Also called Looma." },
  { id: 'tso', name: 'Tson', domains: 'Bloodthirsty war', group: 'qurtz', sex: 'm', note: 'Son of Talauron, the bloodthirsty God of War whom nobody loves. Talauron values him, but mostly as a weapon to point.' },
  { id: 'ste', name: 'Stedciar', domains: 'Knights and oaths', group: 'qurtz', sex: 'm', note: 'God of Knighthood, Oaths and Fair Battle, the second God of War. Many boys are named Stendciar after him.' },
  { id: 'umk', name: 'Umkubi', domains: 'Patience and virtue', group: 'qurtz', sex: 'f', note: 'Goddess of Patience and Virtue; the first of the monks.' },
  { id: 'mef', name: "Mefîs'âlâ", domains: 'The Moon', group: 'qurtz', sex: 'f', note: 'The Moon, protector of maidens. She has no children.' },
  { id: 'vae', name: 'Vaessyr', domains: 'Oceans and lightning', group: 'qurtz', sex: 'f', note: "Lady Lightning: Oceans, Lightning, Thunder and Challenges. Mefîs'âlâ's younger sister, honoured by sailors, soldiers and the naga." },
  { id: 'sot', name: 'Soti', domains: 'Science and navigation', group: 'qurtz', sex: 'm', note: 'God of Science, Navigation and Numbers. Child of the night sky that guides travellers and of the curious mind: Soti measures and charts what the others only see.' },
  { id: 'ael', name: 'Aelvra', domains: 'Winds and weather', group: 'qurtz', sex: 'f', note: "Goddess of Winds, Currents and Weather, daughter of Talauron and Elydium and wife of Soti. Soti tells a ship where to go; Aelvra gets it there. Vaessyr has the water, Aelvra the wind over it, and the two rivals compete for sailors' prayers." },
  { id: 'oss', name: 'Ossilen', domains: 'Medicine and surgery', group: 'qurtz', sex: 'm', note: 'God of Medicine and Surgery, son of Soti and Aelvra. The first healer of the Pantheon since Aruzeth died: healing through knowledge, not miracles. Godclove priests distrust him and the Sunblood Cult hates him.' },
  { id: 'ket', name: 'Kettrin', domains: 'Clockwork and engines', group: 'qurtz', sex: 'f', note: 'Goddess of Clockwork, Engines and Locks, daughter of Soti and Aelvra and patron of tinkerers. Old Warforged from the Great Magic War may pray to her, which makes the other gods nervous.' },
  { id: 'ilm', name: 'Ilmeth', domains: 'Calendars, stars, omens', group: 'qurtz', sex: 'f', note: "Goddess of Calendars, Stars and Omens, daughter of Soti and Aelvra. She counts the days, which puts her on Ohrmendos's ground: she is the god most likely to notice that the Cycle is a loop." },
  { id: 'lev', name: 'Lev', domains: 'True Vampire queen', group: 'outside', sex: 'f', note: 'Queen of the True Vampires.' },
  { id: 'bre', name: 'Brelfik', domains: 'Cities and feasts', group: 'qurtz', sex: 'm', note: 'God of Architecture, Feasts and Mounts.' },
  { id: 'ise', name: 'Îsera', domains: 'Balance and luck', group: 'qurtz', sex: 'f', note: 'Twin of Ysara: Balance, Competition, Exchange, Luck and Equality. Inventors of the coin flip.' },
  { id: 'ysa', name: 'Ysara', domains: 'Balance and luck', group: 'qurtz', sex: 'm', note: 'Twin of Îsera: Balance, Competition, Exchange, Luck and Equality.' },
  { id: 'qad', name: 'Quadsar', domains: 'Star-born wanderer', group: 'outside', sex: 'm', note: 'Not born of the Pantheon: a wanderer who came from the stars and married Inbati. Father of Tynfero, god of immigrants.' },
  { id: 'inb', name: 'Inbati', domains: 'Hospitality and inns', group: 'qurtz', sex: 'f', note: 'Hospitality, Inns and Shelter: the open door and the shared table. Took in a stranger from the stars and married him.' },
  { id: 'sam', name: 'Sameer', domains: 'Deals and bloodlines', group: 'qurtz', sex: 'm', note: 'Deals, Formalities, Recorded Knowledge, Royalty and Royal Bloodlines. Keeper of contracts, genealogies and the law of succession.' },
  { id: 'ade', name: 'Âdelfon', domains: 'Games and strategy', group: 'qurtz', sex: 'f', note: 'Games, Wagers and Strategy: war played on a board. Gamblers and generals pray to Âdelfon; close to the coin-flip twins.' },
  { id: 'try', name: 'Trýgg', domains: 'Courage and honour', group: 'qurtz', sex: 'm', note: 'The Hero-God of brave soldiers: courage, fair fight, honour and martyrdom.' },
  { id: 'edy', name: 'Edyssi', domains: 'Motherhood and mercy', group: 'qurtz', sex: 'f', note: 'Goddess of Motherhood and Mercy; the royal line of the elven kingdom of Mergu descended from her.' },
  { id: 'hot', name: 'Hotkar', domains: 'Vigils and duty', group: 'qurtz', sex: 'm', note: 'Vigils, Watches and Duty: patron of sentries, lighthouse keepers and the night watch. Hotkar has no partner, because the watch never ends.' },
  { id: 'bla', name: "Blavius Shiv'ar", domains: 'Ambition', group: 'qurtz', sex: 'm', note: 'God of Ambition, who became a god by devouring other divine beings. Now bound somewhere in Fresha. Also called Ephyr.' },
  { id: 'fer', name: 'Ferm', domains: 'True Vampire', group: 'outside', sex: 'f', note: 'A True Vampire like Lev and the mother of Blaß, who is a True Vampire on both sides.' },
  { id: 'tyn', name: 'Tynfero', domains: 'Joy and travellers', group: 'qurtz', sex: 'm', note: 'God of Joy, Curiosity and Immigrants, protector of travellers and adventurers.' },
  { id: 'bls', name: 'Blaß', domains: 'Vampire king of Fresha', group: 'qurtz', sex: 'm', sexNote: 'Male (he/him), but a shapeshifter', note: 'A True Vampire, king of Fresha, the first king to mint coins. A shapeshifter who mostly goes by he/him.' },
  { id: 'kim', name: 'Kimerin', domains: 'Mother-father of the Hist', group: 'hist', sex: 'b', note: 'Born of Zeamaloth, malformed, a hermaphrodite with a shattered mind, then exiled. Seeded the Hist alone.' },
  { id: 'vel', name: 'Veljeet', domains: 'Strength and horses', group: 'hist', sex: 'm', note: 'Strength, Health, Horses and Combat. The noble one; he left his family and vanished.' },
  { id: 'udy', name: 'Udyrfeer', domains: 'Predators', group: 'hist', sex: 'm', note: 'Dominance and Predators; father of the werebeasts. Twin of Tijerius.' },
  { id: 'tij', name: 'Tijerius', domains: 'Hunt and forest', group: 'hist', sex: 'b', sexNote: 'Hermaphrodite, prefers his masculine side', note: 'Hunt, Prize, Game, Forest and Cycles. Twin of Udyrfeer; a hermaphrodite like Kimerin, who prefers his masculine side. Taught mortals hunting and fire.' },
  { id: 'iry', name: 'Irythooll', domains: 'Connections and luck', group: 'hist', sex: 'f', note: 'Connections, Luck and Creativity.' },
  { id: 'per', name: 'Pershu', domains: 'Mining and craft', group: 'hist', sex: 'f', note: 'Mining, Carpentry, Evolution and Distillery. Humble and cheerful.' },
  { id: 'chi', name: 'Chimeris †', domains: 'Rot and rebirth', group: 'hist', sex: 'm', note: "Beetle god of rot, rebirth and dung. Devoured by Blavius Shiv'ar." },
];

/** Couples and their children; `forged` children were made at Zeamaloth's forge, not born. */
const UNIONS: { a: string; b?: string; kids: string[]; forged?: boolean }[] = [
  { a: 'zea', b: 'ohr', kids: ['dsm', 'dpa'] },
  { a: 'zea', b: 'aru', kids: ['pyo', 'tha', 'inf', 'ste'] },
  { a: 'zea', kids: ['tal', 'ely', 'cie', 'hel'], forged: true },
  { a: 'zea', kids: ['kim'] },
  { a: 'tal', b: 'ely', kids: ['dyn', 'ome', 'tso', 'ael'] },
  { a: 'sot', b: 'ael', kids: ['oss', 'ket', 'ilm'] },
  { a: 'cie', b: 'hel', kids: ['umk', 'mef', 'vae', 'sot'] },
  { a: 'dyn', b: 'pyo', kids: ['bre', 'ise', 'ysa'] },
  { a: 'ome', b: 'tha', kids: ['inb', 'sam'] },
  { a: 'inf', b: 'tso', kids: ['ade', 'try'] },
  { a: 'ste', b: 'umk', kids: ['edy', 'hot'] },
  { a: 'lev', b: 'bre', kids: ['bla'] },
  { a: 'qad', b: 'inb', kids: ['tyn'] },
  { a: 'sam', b: 'ade', kids: [] },
  { a: 'try', b: 'edy', kids: [] },
  { a: 'bla', b: 'fer', kids: ['bls'] },
  { a: 'kim', kids: ['vel', 'udy', 'tij', 'iry', 'per', 'chi'] },
];

const CATEGORY: Record<Group, string> = { qurtz: 'God: Qurtz (the Pantheon)', hist: 'God: Hist (House of Kimerin)', outside: 'God: outside the Pantheon' };
const SEX_WORD: Record<Sex, string> = { m: 'Male', f: 'Female', b: 'Hermaphrodite' };

/** Where each god sits in the family tree (from the owner's tree): column and generation row. */
const PLACE: Record<string, [number, number]> = {
  ohr: [4, 0], zea: [3, 0], aru: [2, 0],
  tal: [0, 1], ely: [1, 1], cie: [7, 1], hel: [8, 1], dsm: [4, 1], dpa: [5, 1],
  dyn: [1, 2], pyo: [0, 2], ome: [2, 2], tha: [3, 2], inf: [5, 2], tso: [4, 2], ste: [6, 2], umk: [7, 2], mef: [8, 2], vae: [9, 2], ael: [11, 2], sot: [10, 2],
  oss: [10, 3], ket: [11, 3], ilm: [12, 3], lev: [-1, 3], bre: [0, 3], ise: [1, 3], ysa: [2, 3], qad: [3, 3], inb: [4, 3], sam: [5, 3], ade: [6, 3], try: [7, 3], edy: [8, 3], hot: [9, 3],
  bla: [0, 4], fer: [1, 4], tyn: [3.5, 4], kim: [7.5, 4],
  bls: [0.5, 5], vel: [5, 5], udy: [6, 5], tij: [7, 5], iry: [8, 5], per: [9, 5], chi: [10, 5],
};
/** How far down between the generations each family's line splits (so crossing lines don't overlap). */
const SPLIT: Record<string, number> = { 'zea+ohr': 0.3, 'zea+aru': 0.72, 'tal+ely': 0.5, 'sot+ael': 0.5, 'cie+hel': 0.28, 'dyn+pyo': 0.72, 'ome+tha': 0.5, 'inf+tso': 0.28, 'ste+umk': 0.72 };

export interface TreeGod {
  id: string;
  name: string;
  domains: string;
  group: Group;
  sex?: Sex;
  gender: string;
  note: string;
  col: number;
  row: number;
}

/** The family tree of the gods, for the interactive tree screen. */
export const OCEAN_ABYSS_TREE: { gods: TreeGod[]; unions: { a: string; b?: string; kids: string[]; forged?: boolean; split?: number; hidden?: boolean }[] } = {
  gods: GODS.map((g) => ({ id: g.id, name: g.name, domains: g.domains, group: g.group, sex: g.sex, gender: g.sexNote ?? (g.sex ? SEX_WORD[g.sex] : 'Not yet decided'), note: g.note, col: PLACE[g.id]?.[0] ?? 0, row: PLACE[g.id]?.[1] ?? 0 })),
  // Kimerin's birth from Zeamaloth is told in words (Parents), not drawn: the Hist sit apart.
  unions: UNIONS.map((u) => ({ ...u, split: SPLIT[`${u.a}+${u.b}`], hidden: (u.a === 'zea' && !u.b && u.kids.includes('kim')) || undefined })),
};

const byId = Object.fromEntries(GODS.map((g) => [g.id, g]));
const names = (ids: string[]) => (ids.length ? ids.map((i) => byId[i].name).join(', ') : 'none known');

function family(id: string) {
  const parents: string[] = [];
  const spouses: string[] = [];
  const children: string[] = [];
  let forged = false;
  for (const u of UNIONS) {
    const pair = [u.a, u.b].filter((x): x is string => !!x);
    if (u.kids.includes(id)) {
      parents.push(...pair);
      forged ||= !!u.forged;
    }
    if (pair.includes(id)) {
      const other = pair.find((x) => x !== id);
      if (other && !spouses.includes(other)) spouses.push(other);
      children.push(...u.kids.filter((k) => !children.includes(k)));
    }
  }
  return { parents, spouses, children, forged };
}

function godText(g: God): string {
  const f = family(g.id);
  const parents = f.parents.length ? `${names(f.parents)}${f.forged ? ' (forged, not born)' : f.parents.length === 1 ? ' (alone)' : ''}` : 'none: the first of all';
  return [
    g.note,
    '',
    `Domains: ${g.domains}`,
    `Gender: ${g.sexNote ?? (g.sex ? SEX_WORD[g.sex] : 'not yet decided')}`,
    `Parents: ${parents}`,
    `Married to: ${names(f.spouses)}`,
    `Children: ${names(f.children)}`,
  ].join('\n');
}

/** The introduction each group of gods is written up in. */
const GROUP_DOC: Record<Group, string> = { qurtz: DOC.pantheon, hist: DOC.hist, outside: DOC.higherBeings };
/** The introduction's full text, readable in the app. */
const GROUP_STORY: Record<Group, string> = { qurtz: 'pantheon', hist: 'hist', outside: 'higher' };

const OVERVIEW: LoreDef = {
  url: docUrl(DOC.pantheon),
  fullText: OCEAN_ABYSS_STORIES.pantheon?.en,
  id: 'oa-pantheon',
  name: 'The family of the gods',
  source: 'oceanAbyss',
  category: 'God',
  text: [
    'The gods of Ocean Abyss come in two houses. The Qurtz are the Pantheon who gather in Dor ma la, all descended from Zeamaloth, the Eternal Mother, who forged the first of them. The Hist (House of Kimerin) come from Kimerin, born of Zeamaloth, exiled, who seeded them alone. A few beings outside the Pantheon married into it: Ohrmendos the Deity, the True Vampires Lev and Ferm, and Quadsar from the stars.',
    '',
    'Most gods can shapeshift; the gender given is how they usually appear. † marks the dead, devoured or "dead".',
    '',
    'Generations: Zeamaloth, Aruzeth and Ohrmendos; then the forged four (Talauron, Elydium, Cién/Pälmrot, Helbent) and Zeamaloth\'s daughters by Ohrmendos; then their children, grandchildren and the Hist.',
  ].join('\n'),
};

export const OCEAN_ABYSS_GODS: LoreDef[] = [
  OVERVIEW,
  ...GODS.map((g) => ({ id: `oa-god-${g.id}`, name: g.name, source: 'oceanAbyss', category: CATEGORY[g.group], text: godText(g), url: docUrl(GROUP_DOC[g.group]), fullText: OCEAN_ABYSS_STORIES[GROUP_STORY[g.group]]?.en })),
];
