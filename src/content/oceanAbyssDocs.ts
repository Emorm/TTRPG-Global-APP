/**
 * The campaign owner's own Ocean Abyss writings, kept in their Google Drive and shared by link.
 * The compendium lists them as lore and opens the full text; only player-facing writings are
 * listed here (no GM screen, encounter or loot documents).
 */
import { OCEAN_ABYSS_STORIES } from './oceanAbyssStories';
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
  { id: 'tears-2', name: 'Chapter II: Defilement', category: TEARS, doc: '1hjk9OVYI8szsEPPlVULQBXgVoqjE0QHS3x8EGiGpd40', trDoc: '1jHt1ZjzR4vPx6ySozWGBQdUspkSDYqQrOrQTfArbjHU', text: 'Mefîs\'âlâ, born the most beautiful of the gods, is Goddess of the Moon and protector of maidens, and she turns every suitor away. One will not take no for an answer: Udyrfeer, the wolf-godfiend of the wild. A dark tale of why the moon is scarred and why wolves howl at it. Mature themes.', tr: { name: 'Bölüm II: Kirlilik', category: 'Hikâye: Gözyaşı Kitabı', text: 'Tanrıların en güzeli olarak doğan Mefîs\'âlâ, Ay Tanrıçası ve bakirelerin koruyucusudur; her talibi geri çevirir. Ama biri bu reddi kabul etmez: vahşi doğanın kurt suretli tanrı-iblisi Udyrfeer. Ayın neden yaralı olduğunu ve kurtların neden ona uluduğunu anlatan karanlık bir hikâye. Yetişkin temalar içerir.' } },
  { id: 'tears-3', name: 'Chapter III: Sleeping Beauty', category: TEARS, doc: '1ylkCZXV6IKBqcQMyWYyByOH6IWzVvO0Dg82AV5-rdgw', text: 'In Mergu, a forgotten elven kingdom beside the human city of Idosia, lonely Queen Dinen cannot forget a stranger in black who sang to her in a dream. A hag offers a ritual to find him again, and the queen sleeps, chasing a whisper through an endless labyrinth while her kingdom is left to its fate. Mature themes.', tr: { name: 'Bölüm III: Uyuyan Güzel', category: 'Hikâye: Gözyaşı Kitabı', text: 'İnsan şehri Idosia\'nın yanındaki unutulmuş elf krallığı Mergu\'da yalnız Kraliçe Dinen, rüyasında ona şarkı söyleyen kara giysili yabancıyı unutamaz. Bir cadı onu yeniden bulması için bir ritüel önerir; kraliçe uykuya dalar ve sonsuz bir labirentte bir fısıltının peşine düşer, krallığı ise kaderine terk edilir. Yetişkin temalar içerir.' } },
  { id: 'tears-4', name: 'Chapter IV: The Golden King', category: TEARS, doc: '1HSb8ug8goijWh8cJsxlFuho2MhTeJOd71DR7Yw8rQ64', trDoc: '16OK62UBzT0hquLsASxQjQa0kh_N0dOExkoh99l-5KgU', text: 'The king of Babylon has a loving family, adoring subjects and the richest city of the age, yet greed whispers that it is not enough. In a dream he stands before Ohrmendos, lord of dreams, and asks for boundless sight, endless life and a touch that turns all to gold. How the Golden King came to be. Mature themes.', tr: { name: 'Bölüm IV: Altın Kral', category: 'Hikâye: Gözyaşı Kitabı', text: 'Babylon kralının seven bir ailesi, ona tapan bir halkı ve çağın en zengin şehri vardır, ama açgözlülük bunun yetmediğini fısıldar. Bir rüyada rüyaların efendisi Ohrmendos\'un huzuruna çıkar ve sınırsız görüş, bitmeyen ömür ve dokunduğunu altına çeviren bir el diler. Altın Kral\'ın (Golden King) doğuşu. Yetişkin temalar içerir.' } },
  { id: 'tears-5', name: 'Chapter V: The Hand That Lives On', category: TEARS, doc: '16Q7FjXYMMyGYHOvP9XtyYu03evd1ylwdfY43eLiz-xQ', text: 'Hekta, the first witch among the Mages of Yore, died long ago, but her left hand did not. Passed from pupil to murderer to unwitting buyer, it grants great magic and always hungers for a new owner. When it turns up in the barn of a starving village, its leader Ashni learns what such a gift truly costs. Mature themes.', tr: { name: 'Bölüm V: Yaşayan El', category: 'Hikâye: Gözyaşı Kitabı', text: 'Kadim Büyücüler (Mages of Yore) arasındaki ilk cadı Hekta çok önce öldü, ama sol eli ölmedi. Öğrenciden katile, katilden habersiz bir alıcıya geçen el büyük bir büyü gücü verir ve hep yeni bir sahip arar. Aç bir köyün ahırında ortaya çıktığında, köyün önderi Ashni bu armağanın gerçek bedelini öğrenir. Yetişkin temalar içerir.' } },
  { id: 'fears-3', name: 'Chapter III: The First Spear', category: FEARS, doc: '1j9HSHusggwd8IW4KNeqQZo_tdBo6vM_f0qZHtNMHIFA', text: 'The first humans huddle cold, hungry and hunted around a fire, until a beastly face appears in the flames: Tijerius, the two-voiced god of the hunt and natural balance. It wants deeds, not offerings, and sends a gift from the heavens. How prey learned to hunt, and how the feast of Huntsman\'s Kin began.', tr: { name: 'Bölüm III: İlk Mızrak', category: 'Hikâye: Korkular Kitabı', text: 'İlk insanlar soğuk, aç ve avlanan canlılar olarak bir ateşin başında toplanır; derken alevlerde hayvansı bir yüz belirir: avın ve doğal dengenin iki sesli tanrısı Tijerius. Adak değil eylem ister ve göklerden bir armağan gönderir. Avın nasıl avcıya dönüştüğü ve Huntsman\'s Kin bayramının başlangıcı.' } },
  { id: 'fears-5', name: 'Chapter V: Mother of Plagues', category: FEARS, doc: '1oMTWKB2cREvGUuYvpm6syzM6wIaYX1xSE5Eh258pKQM', trDoc: '1C4WDVHbO8QYIIb0A-UE4nohbNfrTD__AD9OPiISU8Nw', text: 'Blemsphïa, Queen of Foulness, gives birth to a child that will not breathe, because Aruzeth, god of souls, never came to give it life. Her grief shakes earth and heaven until even the gods must answer. What the goddess of disease takes from the god of life, and what she sends out into the world.', tr: { name: 'Bölüm V: Vebaların Anası', category: 'Hikâye: Korkular Kitabı', text: 'Pisliğin Kraliçesi Blemsphïa nefes almayan bir çocuk doğurur, çünkü ruhların tanrısı Aruzeth ona can vermeye gelmemiştir. Yası yeri ve gökleri sarsar, tanrılar bile çağrısına uymak zorunda kalır. Hastalık tanrıçasının yaşam tanrısından neler aldığı ve dünyaya neyi saldığı.' } },
  { id: 'fears-6', name: 'Chapter VI: The Hero-God', category: FEARS, doc: '1yKHke8IRtMrQp9Le6hp_PFpwcegoCUYOwFEw6Wms5ok', text: 'Trýgg, god of courage, fair fights and martyrdom, rides beside soldiers as a hero they can believe in; he spares the weak and scorns needless cruelty. But whose purpose does his shining example serve? The Hero-God of Neraverin, his grandfather Talauron, and a bitter meeting with Blemsphïa on a rain-soaked battlefield.', tr: { name: 'Bölüm VI: Kahraman Tanrı', category: 'Hikâye: Korkular Kitabı', text: 'Cesaretin, adil dövüşün ve şehitliğin tanrısı Trýgg, askerlerin inanabileceği bir kahraman olarak yanlarında savaşır; zayıfı esirger, gereksiz zulmü hor görür. Ama bu parlak örnek kimin amacına hizmet eder? Neraverin\'in Kahraman Tanrısı, dedesi Talauron ve yağmurlu bir savaş alanında Blemsphïa ile acı bir karşılaşma.' } },
  { id: 'fears-8', name: 'Chapter VIII: The End', category: FEARS, doc: '1-o372Vz9MDAcYLebkkcrhLUxrU8BG1hFb0CJOZQ4BWs', text: 'The gods were deathless until the oracle Hutziflean foresaw the end of all things, gods included. That end is Nemuraken, the Ungod: an unwanted child who survived his own mother\'s attempt to be rid of him. The Pantheon hunts him to a buried realm called Ocean Abyss. (Still being written.)', tr: { name: 'Bölüm VIII: Son', category: 'Hikâye: Korkular Kitabı', text: 'Tanrılar ölümsüzdü, ta ki kâhin Hutziflean her şeyin, tanrıların da sonunu görene dek. O son Nemuraken\'dir, Tanrı-olmayan (Ungod): annesinin ondan kurtulma çabasına rağmen yaşayan istenmeyen bir çocuk. Panteon onu Ocean Abyss adlı gömülü bir diyara kadar kovalar. (Henüz yazılıyor.)' } },
];

export const OCEAN_ABYSS_WRITINGS: LoreDef[] = DOCS.map((d) => ({
  id: `oa-doc-${d.id}`,
  name: d.name,
  source: 'oceanAbyss',
  category: d.category,
  text: d.text,
  url: docUrl(d.doc),
  fullText: OCEAN_ABYSS_STORIES[d.id]?.en,
  tr: { ...d.tr, url: d.trDoc ? docUrl(d.trDoc) : undefined, fullText: OCEAN_ABYSS_STORIES[d.id]?.tr },
}));
