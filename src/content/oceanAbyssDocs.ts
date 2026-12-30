/**
 * The campaign owner's own Ocean Abyss writings, kept in their Google Drive and shared by link.
 * The compendium lists them as lore and opens the full text; only player-facing writings are
 * listed here (no GM screen, encounter or loot documents).
 */
import type { LoreDef } from './types';

/** The link to a Google Doc by its id. */
export const docUrl = (id: string) => `https://docs.google.com/document/d/${id}/view`;

export const DOC = {
  pantheon: '1aCTrdBKKRJCRcZ6Vlj66bft1DCkp6ifNfoTGLqrbURE',
  hist: '1Hw3l5utlhoHl6DYqP4GTH0L8d-Q7pzkyMFCiWK1hU2k',
  higherBeings: '1TEJqVvBx3-KAn8XuXipFVfcHIQfVqSWQVheb7yCvzcM',
} as const;

interface Doc {
  id: string;
  name: string;
  category: string;
  text: string;
  doc: string;
  /** The Turkish translation, when there is one. */
  trDoc?: string;
  tr?: { name?: string; category?: string; text?: string };
}

const INTRO = 'Introduction';
const GUIDE = "Player's Guide";
const TEARS = 'Story: the Book of Tears';
const FEARS = 'Story: the Book of Fears';

const DOCS: Doc[] = [
  { id: 'guide', name: "Ocean Abyss Player's Guide", category: GUIDE, doc: '1ReL9bNd9U3xqZxgYkmV79ynaBhYD0uNYPXptOZJflBw', trDoc: '1Tq19a-KjKYlgI2_vdiOwWt5I5K-ZeEepQ5V4gqkRj9U', text: "Everything a player needs before the first session: the world in short, character creation and the table's house rules.", tr: { name: 'Ocean Abyss Oyuncu Rehberi', category: 'Oyuncu Rehberi', text: 'Oyuncunun ilk oturumdan önce bilmesi gerekenler: kısaca dünya, karakter yaratma ve masanın ev kuralları.' } },
  { id: 'world', name: 'Introducing the world of Ocean Abyss', category: INTRO, doc: '1HNW6tsVBxwivPZZWHfZEU8C77s9_Mozo4CObULTOUeU', text: 'The lands, seas and history of the setting, as the campaign owner tells it.', tr: { name: "Ocean Abyss dünyasına giriş", category: 'Giriş', text: 'Ortamın toprakları, denizleri ve tarihi, kampanya sahibinin anlatımıyla.' } },
  { id: 'races', name: 'Introducing the races of Ocean Abyss', category: INTRO, doc: '1tdOXKZx7YhXKfM7DF_B6wrbkegzgX7k47hux3wHlhsE', text: 'The peoples of the world and where each of them lives.', tr: { name: "Ocean Abyss ırklarına giriş", category: 'Giriş', text: 'Dünyanın halkları ve her birinin yaşadığı yerler.' } },
  { id: 'pantheon', name: 'Introducing the Pantheon of Ocean Abyss', category: INTRO, doc: DOC.pantheon, text: 'The Qurtz, the gods of Dor ma la, and how they came to be.', tr: { name: 'Ocean Abyss Panteonuna giriş', category: 'Giriş', text: "Qurtz, Dor ma la'nın tanrıları ve nasıl var oldukları." } },
  { id: 'hist', name: 'Introducing the Hist (House of Kimerin)', category: INTRO, doc: DOC.hist, text: "Kimerin's exiled line, the Hist, and their place beside the Pantheon.", tr: { name: "Hist'e (Kimerin Hanesi) giriş", category: 'Giriş', text: "Kimerin'in sürgün soyu Hist ve Panteon'un yanındaki yerleri." } },
  { id: 'higher', name: 'Introducing the higher beings of Ocean Abyss', category: INTRO, doc: DOC.higherBeings, text: 'The Deities and other powers that stand outside the Pantheon.', tr: { name: 'Ocean Abyss yüce varlıklarına giriş', category: 'Giriş', text: "Panteon'un dışında duran Tanrısallar ve diğer güçler." } },
  { id: 'tears-2', name: 'Chapter II: Defilement', category: TEARS, doc: '1hjk9OVYI8szsEPPlVULQBXgVoqjE0QHS3x8EGiGpd40', trDoc: '1jHt1ZjzR4vPx6ySozWGBQdUspkSDYqQrOrQTfArbjHU', text: 'A chapter of the Book of Tears.', tr: { name: 'Bölüm II: Kirlilik', category: 'Hikâye: Gözyaşı Kitabı', text: 'Gözyaşı Kitabı’nın bir bölümü.' } },
  { id: 'tears-3', name: 'Chapter III: Sleeping Beauty', category: TEARS, doc: '1ylkCZXV6IKBqcQMyWYyByOH6IWzVvO0Dg82AV5-rdgw', text: 'A chapter of the Book of Tears.', tr: { name: 'Bölüm III: Uyuyan Güzel', category: 'Hikâye: Gözyaşı Kitabı', text: 'Gözyaşı Kitabı’nın bir bölümü.' } },
  { id: 'tears-4', name: 'Chapter IV: The Golden King', category: TEARS, doc: '1HSb8ug8goijWh8cJsxlFuho2MhTeJOd71DR7Yw8rQ64', trDoc: '16OK62UBzT0hquLsASxQjQa0kh_N0dOExkoh99l-5KgU', text: 'A chapter of the Book of Tears.', tr: { name: 'Bölüm IV: Altın Kral', category: 'Hikâye: Gözyaşı Kitabı', text: 'Gözyaşı Kitabı’nın bir bölümü.' } },
  { id: 'tears-5', name: 'Chapter V: The Hand That Lives On', category: TEARS, doc: '16Q7FjXYMMyGYHOvP9XtyYu03evd1ylwdfY43eLiz-xQ', text: 'A chapter of the Book of Tears.', tr: { name: 'Bölüm V: Yaşayan El', category: 'Hikâye: Gözyaşı Kitabı', text: 'Gözyaşı Kitabı’nın bir bölümü.' } },
  { id: 'fears-3', name: 'Chapter III', category: FEARS, doc: '1j9HSHusggwd8IW4KNeqQZo_tdBo6vM_f0qZHtNMHIFA', text: 'A chapter of the Book of Fears.', tr: { name: 'Bölüm III', category: 'Hikâye: Korkular Kitabı', text: 'Korkular Kitabı’nın bir bölümü.' } },
  { id: 'fears-5', name: 'Chapter V', category: FEARS, doc: '1oMTWKB2cREvGUuYvpm6syzM6wIaYX1xSE5Eh258pKQM', trDoc: '1C4WDVHbO8QYIIb0A-UE4nohbNfrTD__AD9OPiISU8Nw', text: 'A chapter of the Book of Fears.', tr: { name: 'Bölüm V', category: 'Hikâye: Korkular Kitabı', text: 'Korkular Kitabı’nın bir bölümü.' } },
  { id: 'fears-6', name: 'Chapter VI', category: FEARS, doc: '1yKHke8IRtMrQp9Le6hp_PFpwcegoCUYOwFEw6Wms5ok', text: 'A chapter of the Book of Fears.', tr: { name: 'Bölüm VI', category: 'Hikâye: Korkular Kitabı', text: 'Korkular Kitabı’nın bir bölümü.' } },
  { id: 'fears-8', name: 'Chapter VIII: The End', category: FEARS, doc: '1-o372Vz9MDAcYLebkkcrhLUxrU8BG1hFb0CJOZQ4BWs', text: 'The last chapter of the Book of Fears.', tr: { name: 'Bölüm VIII: Son', category: 'Hikâye: Korkular Kitabı', text: 'Korkular Kitabı’nın son bölümü.' } },
];

export const OCEAN_ABYSS_WRITINGS: LoreDef[] = DOCS.map((d) => ({
  id: `oa-doc-${d.id}`,
  name: d.name,
  source: 'oceanAbyss',
  category: d.category,
  text: d.text,
  url: docUrl(d.doc),
  tr: { ...d.tr, url: d.trDoc ? docUrl(d.trDoc) : undefined },
}));
