/** Random tables of magic items (in our own words; the app rolls them, see rules/itemTables.ts). */
export interface TableRow {
  /** Inclusive die range, e.g. 1–5 on a d100. */
  min: number;
  max: number;
  /** Short name of the result (a card's or creature's name, or a few words). */
  name: string;
  nameTr: string;
  /** What happens, in our own words. */
  en: string;
  tr: string;
  /** Deck of Many Things only: 'boon' | 'bane'; and flags the app acts on. */
  kind?: 'boon' | 'bane';
  /** Deck of Many Things: the card leaves the deck after it is drawn (Fool, Jester). */
  leaves?: boolean;
  /** Deck of Many Things: no more cards may be drawn (Void, Donjon). */
  stops?: boolean;
  /** Deck of Many Things: draw this many extra cards (Fool: 1 ... whatever the 2024 card says; Jester's option: 2). Only set when the card itself adds draws. */
  extraDraws?: number;
  /** Deck of Many Things: the card is only in the 22-card deck (not in the 13-card one). */
  fullDeckOnly?: boolean;
}
export interface ItemTable {
  /** 'd100', 'd8', or for decks the number of cards: rows are then numbered 1..N with min=max. */
  die: number;
  rows: TableRow[];
}

export const ITEM_TABLES: Record<string, ItemTable> = {
  'bag-of-beans': {
    die: 100,
    rows: [
      { min: 1, max: 1, name: 'Toadstools', nameTr: 'Mantarlar', en: '5d4 toadstools sprout. Whoever eats one rolls any die: on an odd roll, DC 15 Constitution save or take 5d6 Poison damage and be Poisoned for 1 hour; on an even roll, gain 5d6 Temporary HP for 1 hour.', tr: '5d4 mantar biter. Birini yiyen herhangi bir zar atar: tek gelirse Dayanıklılık [Constitution] kurtarması ZS 15, başarısızlıkta 5d6 Zehir [Poison] hasarı ve 1 saat Zehirlenmiş [Poisoned]; çift gelirse 1 saatlik 5d6 Geçici HP [Temporary HP] kazanır.' },
      { min: 2, max: 10, name: 'Geyser', nameTr: 'Gayzer', en: 'A geyser shoots 30 feet into the air for 1d4 minutes. The GM picks the liquid: water, beer, mayonnaise, tea, vinegar, wine or oil.', tr: 'Bir gayzer 1d4 dakika boyunca 30 fit yükseğe fışkırır. Sıvıyı GM seçer: su, bira, mayonez, çay, sirke, şarap ya da yağ.' },
      { min: 11, max: 20, name: 'Treant', nameTr: 'Treant', en: 'A Treant grows from the soil. Roll any die: odd, it is Chaotic Evil; even, it is Chaotic Good.', tr: 'Topraktan bir Treant çıkar. Herhangi bir zar at: tek gelirse Kaotik Kötü [Chaotic Evil], çift gelirse Kaotik İyi [Chaotic Good] olur.' },
      { min: 21, max: 30, name: 'Stone statue', nameTr: 'Taş heykel', en: 'A stone statue that looks like you rises. It cannot move but shouts threats at you and urges others to attack you; it always knows where you are on the same plane. After 24 hours it becomes lifeless stone.', tr: 'Sana benzeyen bir taş heykel yükselir. Hareket edemez ama sana tehditler savurur ve başkalarını sana saldırmaya kışkırtır; aynı düzlemde olduğun sürece yerini bilir. 24 saat sonra cansız taşa döner.' },
      { min: 31, max: 40, name: 'Green campfire', nameTr: 'Yeşil kamp ateşi', en: 'A campfire with green flames flares up and burns for 24 hours or until it is put out.', tr: 'Yeşil alevli bir kamp ateşi yanar; 24 saat ya da söndürülene kadar sürer.' },
      { min: 41, max: 50, name: 'Shriekers', nameTr: 'Shrieker mantarları', en: 'Three Shrieker Fungi sprout.', tr: 'Üç Shrieker Fungi biter.' },
      { min: 51, max: 60, name: 'Pink toads', nameTr: 'Pembe kurbağalar', en: '1d4 + 4 bright pink toads crawl out. Touching one turns it into a Large or smaller monster of the GM\'s choice for 1 minute, after which it vanishes in pink smoke.', tr: '1d4 + 4 parlak pembe kurbağa çıkar. Birine dokunulursa 1 dakikalığına GM\'in seçtiği Büyük [Large] ya da daha küçük bir canavara dönüşür, sonra pembe bir dumanla yok olur.' },
      { min: 61, max: 70, name: 'Bulette', nameTr: 'Bulette', en: 'A hungry Bulette bursts out of the ground and attacks.', tr: 'Aç bir Bulette yerden fırlar ve saldırır.' },
      { min: 71, max: 80, name: 'Fruit tree', nameTr: 'Meyve ağacı', en: 'A fruit tree grows with 1d10 + 20 fruit; 1d8 of them work as random potions when eaten. The tree vanishes after 1 hour; picked fruit keeps its magic for 30 days.', tr: '1d10 + 20 meyveli bir ağaç büyür; bunlardan 1d8 tanesi yenince rastgele bir iksir [potion] gibi çalışır. Ağaç 1 saat sonra kaybolur; koparılan meyve büyüsünü 30 gün korur.' },
      { min: 81, max: 90, name: 'Rainbow eggs', nameTr: 'Gökkuşağı yumurtaları', en: '1d4 + 3 rainbow-colored eggs appear. Whoever eats one makes a DC 20 Constitution save: on a success, their lowest ability score rises by 1 permanently; on a failure, they take 10d6 Force damage.', tr: '1d4 + 3 gökkuşağı renkli yumurta belirir. Birini yiyen Dayanıklılık [Constitution] kurtarması ZS 20 yapar: başarıda en düşük yetenek puanı kalıcı olarak 1 artar; başarısızlıkta 10d6 Güç [Force] hasarı alır.' },
      { min: 91, max: 95, name: 'Pyramid', nameTr: 'Piramit', en: 'A pyramid with a 60-foot square base rises. Its burial chamber holds a Mummy, a Mummy Lord or another Undead of the GM\'s choice, with treasure in the sarcophagus.', tr: 'Tabanı 60 fit kare olan bir piramit yükselir. Mezar odasında bir Mummy, Mummy Lord ya da GM\'in seçtiği başka bir Ölümsüz [Undead] ve lahitte hazine vardır.' },
      { min: 96, max: 100, name: 'Giant beanstalk', nameTr: 'Dev fasulye sırığı', en: 'A giant beanstalk grows as tall as the GM likes. Its top leads wherever the GM decides: a fine view, a cloud giant\'s castle, or another plane.', tr: 'GM\'in istediği yükseklikte dev bir fasulye sırığı büyür. Tepesi GM\'in seçtiği yere çıkar: güzel bir manzara, bir bulut devinin şatosu ya da başka bir düzlem.' },
    ],
  },

  'bag-of-tricks-gray': {
    die: 8,
    rows: [
      { min: 1, max: 1, name: 'Weasel', nameTr: 'Weasel', en: 'A Weasel appears.', tr: 'Bir Weasel belirir.' },
      { min: 2, max: 2, name: 'Giant Rat', nameTr: 'Giant Rat', en: 'A Giant Rat appears.', tr: 'Bir Giant Rat belirir.' },
      { min: 3, max: 3, name: 'Badger', nameTr: 'Badger', en: 'A Badger appears.', tr: 'Bir Badger belirir.' },
      { min: 4, max: 4, name: 'Boar', nameTr: 'Boar', en: 'A Boar appears.', tr: 'Bir Boar belirir.' },
      { min: 5, max: 5, name: 'Panther', nameTr: 'Panther', en: 'A Panther appears.', tr: 'Bir Panther belirir.' },
      { min: 6, max: 6, name: 'Giant Badger', nameTr: 'Giant Badger', en: 'A Giant Badger appears.', tr: 'Bir Giant Badger belirir.' },
      { min: 7, max: 7, name: 'Dire Wolf', nameTr: 'Dire Wolf', en: 'A Dire Wolf appears.', tr: 'Bir Dire Wolf belirir.' },
      { min: 8, max: 8, name: 'Giant Elk', nameTr: 'Giant Elk', en: 'A Giant Elk appears.', tr: 'Bir Giant Elk belirir.' },
    ],
  },

  'bag-of-tricks-rust': {
    die: 8,
    rows: [
      { min: 1, max: 1, name: 'Rat', nameTr: 'Rat', en: 'A Rat appears.', tr: 'Bir Rat belirir.' },
      { min: 2, max: 2, name: 'Owl', nameTr: 'Owl', en: 'An Owl appears.', tr: 'Bir Owl belirir.' },
      { min: 3, max: 3, name: 'Mastiff', nameTr: 'Mastiff', en: 'A Mastiff appears.', tr: 'Bir Mastiff belirir.' },
      { min: 4, max: 4, name: 'Goat', nameTr: 'Goat', en: 'A Goat appears.', tr: 'Bir Goat belirir.' },
      { min: 5, max: 5, name: 'Giant Goat', nameTr: 'Giant Goat', en: 'A Giant Goat appears.', tr: 'Bir Giant Goat belirir.' },
      { min: 6, max: 6, name: 'Giant Boar', nameTr: 'Giant Boar', en: 'A Giant Boar appears.', tr: 'Bir Giant Boar belirir.' },
      { min: 7, max: 7, name: 'Lion', nameTr: 'Lion', en: 'A Lion appears.', tr: 'Bir Lion belirir.' },
      { min: 8, max: 8, name: 'Brown Bear', nameTr: 'Brown Bear', en: 'A Brown Bear appears.', tr: 'Bir Brown Bear belirir.' },
    ],
  },

  'bag-of-tricks-tan': {
    die: 8,
    rows: [
      { min: 1, max: 1, name: 'Jackal', nameTr: 'Jackal', en: 'A Jackal appears.', tr: 'Bir Jackal belirir.' },
      { min: 2, max: 2, name: 'Ape', nameTr: 'Ape', en: 'An Ape appears.', tr: 'Bir Ape belirir.' },
      { min: 3, max: 3, name: 'Baboon', nameTr: 'Baboon', en: 'A Baboon appears.', tr: 'Bir Baboon belirir.' },
      { min: 4, max: 4, name: 'Axe Beak', nameTr: 'Axe Beak', en: 'An Axe Beak appears.', tr: 'Bir Axe Beak belirir.' },
      { min: 5, max: 5, name: 'Black Bear', nameTr: 'Black Bear', en: 'A Black Bear appears.', tr: 'Bir Black Bear belirir.' },
      { min: 6, max: 6, name: 'Giant Weasel', nameTr: 'Giant Weasel', en: 'A Giant Weasel appears.', tr: 'Bir Giant Weasel belirir.' },
      { min: 7, max: 7, name: 'Giant Hyena', nameTr: 'Giant Hyena', en: 'A Giant Hyena appears.', tr: 'Bir Giant Hyena belirir.' },
      { min: 8, max: 8, name: 'Tiger', nameTr: 'Tiger', en: 'A Tiger appears.', tr: 'Bir Tiger belirir.' },
    ],
  },

  'deck-of-many-things': {
    die: 22,
    rows: [
      { min: 1, max: 1, name: 'Balance', nameTr: 'Denge', kind: 'boon', fullDeckOnly: true, en: 'Either nothing changes, or you raise one ability score by 2 and lower another by 2 (a score of 5 or lower can\'t be lowered; maximum 22).', tr: 'Ya hiçbir şey değişmez ya da bir yetenek puanını 2 artırıp başka birini 2 düşürürsün (5 veya altındaki puan düşürülemez; en fazla 22).' },
      { min: 2, max: 2, name: 'Comet', nameTr: 'Kuyruklu Yıldız', kind: 'boon', fullDeckOnly: true, en: 'The next time you roll Initiative against Hostile creatures, pick one of them. If you drop it to 0 HP in that combat, you have Advantage on Death Saving Throws for 1 year.', tr: 'Düşman [Hostile] yaratıklara karşı bir sonraki İnisiyatif [Initiative] atışında birini seç. O savaşta onu 0 HP\'ye indirirsen 1 yıl boyunca Ölüm Kurtarmalarında [Death Saving Throws] Avantaj [Advantage] kazanırsın.' },
      { min: 3, max: 3, name: 'Donjon', nameTr: 'Zindan', kind: 'bane', stops: true, fullDeckOnly: true, en: 'You vanish into an extradimensional sphere, held in suspended animation; your gear goes with you except Artifacts. You can only be found and freed from outside; Wish reveals where you are. You draw no more cards.', tr: 'Boyutlar arası bir küreye hapsolur, askıda kalırsın; Artifact\'ler dışındaki eşyaların da seninle gider. Ancak dışarıdan bulunup kurtarılabilirsin; Wish yerini gösterir. Artık kart çekemezsin.' },
      { min: 4, max: 4, name: 'Euryale', nameTr: 'Euryale', kind: 'bane', en: 'A curse gives you a -2 penalty to saving throws. Only a god or the Fates card can end it.', tr: 'Bir lanet tüm kurtarmalarına [saving throws] -2 ceza verir. Yalnızca bir tanrı ya da Fates kartı bunu bitirebilir.' },
      { min: 5, max: 5, name: 'Fates', nameTr: 'Kader', kind: 'boon', fullDeckOnly: true, en: 'Once, at any time before you die, you can undo or avoid one event as if it never happened.', tr: 'Ölmeden önce istediğin bir anda bir kez, tek bir olayı hiç olmamış gibi silebilir ya da ondan kaçınabilirsin.' },
      { min: 6, max: 6, name: 'Flames', nameTr: 'Alevler', kind: 'bane', en: 'A powerful devil becomes your sworn enemy and works to ruin you until one of you dies.', tr: 'Güçlü bir şeytan [devil] sana düşman olur ve biriniz ölene kadar seni mahvetmeye çalışır.' },
      { min: 7, max: 7, name: 'Fool', nameTr: 'Budala', kind: 'bane', leaves: true, extraDraws: 1, fullDeckOnly: true, en: 'You have Disadvantage on D20 Tests for 72 hours. Draw one more card (it does not count toward your declared draws). The Fool leaves the deck.', tr: '72 saat boyunca D20 Testlerinde [D20 Tests] Dezavantajın [Disadvantage] olur. Bir kart daha çek (söylediğin çekiş sayısına sayılmaz). Fool desteden çıkar.' },
      { min: 8, max: 8, name: 'Gem', nameTr: 'Mücevher', kind: 'boon', fullDeckOnly: true, en: 'Treasure appears at your feet: either 25 pieces of jewelry worth 2,000 GP each or 50 gems worth 1,000 GP each.', tr: 'Ayaklarının dibinde hazine belirir: ya tanesi 2.000 GP değerinde 25 takı ya da tanesi 1.000 GP değerinde 50 değerli taş.' },
      { min: 9, max: 9, name: 'Jester', nameTr: 'Soytarı', kind: 'boon', leaves: true, extraDraws: 2, en: 'Choose one: you have Advantage on D20 Tests for 72 hours, or you draw two more cards beyond your declared draws. The Jester leaves the deck.', tr: 'Birini seç: 72 saat boyunca D20 Testlerinde [D20 Tests] Avantaj [Advantage] ya da söylediğin sayının üstüne iki kart daha çekmek. Jester desteden çıkar.' },
      { min: 10, max: 10, name: 'Key', nameTr: 'Anahtar', kind: 'boon', en: 'A Rare or rarer magic weapon you are proficient with appears in your hand. The GM chooses it.', tr: 'Elinde, yetkin [proficient] olduğun Nadir [Rare] ya da daha nadir bir büyülü silah belirir. Silahı GM seçer.' },
      { min: 11, max: 11, name: 'Knight', nameTr: 'Şövalye', kind: 'boon', en: 'A Knight appears within 30 feet and serves you loyally until death. It shares your alignment.', tr: '30 fit içinde bir Knight belirir ve ölene kadar sana sadakatle hizmet eder. Seninle aynı yönelime [alignment] sahiptir.' },
      { min: 12, max: 12, name: 'Moon', nameTr: 'Ay', kind: 'boon', en: 'You can cast Wish 1d3 times.', tr: '1d3 kez Wish büyüsü yapabilirsin.' },
      { min: 13, max: 13, name: 'Puzzle', nameTr: 'Bilmece', kind: 'bane', extraDraws: 1, fullDeckOnly: true, en: 'Your Intelligence or Wisdom score drops permanently by 1d4 + 1 (minimum 1). Draw one more card beyond your declared draws.', tr: 'Zekâ [Intelligence] ya da Bilgelik [Wisdom] puanın kalıcı olarak 1d4 + 1 düşer (en az 1). Söylediğin sayının üstüne bir kart daha çek.' },
      { min: 14, max: 14, name: 'Rogue', nameTr: 'Haydut', kind: 'bane', en: 'An NPC of the GM\'s choice turns Hostile toward you. Only Wish or divine intervention ends this.', tr: 'GM\'in seçtiği bir NPC sana Düşman [Hostile] olur. Bunu yalnızca Wish ya da tanrısal müdahale bitirir.' },
      { min: 15, max: 15, name: 'Ruin', nameTr: 'Yıkım', kind: 'bane', en: 'You lose all nonmagical wealth and property you own: coins, goods, land and businesses (magic items stay). Your Bastion, if you have one, is destroyed.', tr: 'Sahip olduğun tüm büyüsüz servet ve mülkü kaybedersin: para, mal, arazi ve işletmeler (büyülü eşyalar kalır). Varsa Bastion\'un yok olur.' },
      { min: 16, max: 16, name: 'Sage', nameTr: 'Bilge', kind: 'boon', fullDeckOnly: true, en: 'Once within the next year, you can meditate on a question and receive a truthful answer.', tr: 'Önümüzdeki bir yıl içinde bir kez, bir soru üzerine meditasyon yapıp doğru bir cevap alabilirsin.' },
      { min: 17, max: 17, name: 'Skull', nameTr: 'Kafatası', kind: 'bane', en: 'An Avatar of Death appears near you and attacks only you. A creature it slays cannot be brought back to life.', tr: 'Yakınında bir Avatar of Death belirir ve yalnızca sana saldırır. Onun öldürdüğü yaratık diriltilemez.' },
      { min: 18, max: 18, name: 'Star', nameTr: 'Yıldız', kind: 'boon', en: 'One ability score of your choice rises by 2 (maximum 24).', tr: 'Seçtiğin bir yetenek puanı 2 artar (en fazla 24).' },
      { min: 19, max: 19, name: 'Sun', nameTr: 'Güneş', kind: 'boon', en: 'A magic item of the GM\'s choice appears in your hands. Until you die, you gain 10 Temporary HP every day at dawn.', tr: 'Ellerinde GM\'in seçtiği bir büyülü eşya belirir. Ölene kadar her gün şafakta 10 Geçici HP [Temporary HP] kazanırsın.' },
      { min: 20, max: 20, name: 'Talons', nameTr: 'Pençeler', kind: 'bane', fullDeckOnly: true, en: 'Every magic item you wear or carry crumbles to dust. Artifacts are not destroyed but vanish.', tr: 'Giydiğin ya da taşıdığın her büyülü eşya toza dönüşür. Artifact\'ler yok edilmez ama kaybolur.' },
      { min: 21, max: 21, name: 'Throne', nameTr: 'Taht', kind: 'boon', en: 'You gain proficiency and Expertise in History, Insight, Intimidation or Persuasion (your choice). You also own a keep, which is currently held by monsters you must clear out.', tr: 'History, Insight, Intimidation ya da Persuasion becerilerinden birinde (sen seçersin) yetkinlik [proficiency] ve Uzmanlık [Expertise] kazanırsın. Ayrıca bir kalen olur; ama şu an içinde canavarlar vardır, temizlemen gerekir.' },
      { min: 22, max: 22, name: 'Void', nameTr: 'Boşluk', kind: 'bane', stops: true, en: 'Your soul is pulled out and trapped in an object at a place the GM picks, guarded by powerful beings; your body lies inert. Wish reveals where the object is but cannot return your soul. You draw no more cards.', tr: 'Ruhun bedeninden çekilip GM\'in seçtiği bir yerde, güçlü varlıkların koruduğu bir nesneye hapsolur; bedenin hareketsiz kalır. Wish nesnenin yerini gösterir ama ruhunu geri getiremez. Artık kart çekemezsin.' },
    ],
  },

  'deck-of-wonder': {
    die: 22,
    rows: [
      { min: 1, max: 1, name: 'Beginning', nameTr: 'Başlangıç', kind: 'boon', en: 'Your Hit Point maximum and current Hit Points rise by 2d10; the higher maximum lasts 8 hours.', tr: 'Can Puanı [Hit Point] maksimumun ve mevcut Can Puanın 2d10 artar; yüksek maksimum 8 saat sürer.' },
      { min: 2, max: 2, name: 'Champion', nameTr: 'Şampiyon', kind: 'boon', en: 'For 8 hours you have a +1 bonus to attack and damage rolls with weapons.', tr: '8 saat boyunca silahlarla saldırı ve hasar zarlarına +1 bonus alırsın.' },
      { min: 3, max: 3, name: 'Chancellor', nameTr: 'Şansölye', kind: 'boon', fullDeckOnly: true, en: 'Within the next 8 hours you can cast Augury once as an action, without Material components; pick Intelligence, Wisdom or Charisma as the spellcasting ability.', tr: 'Sonraki 8 saat içinde Augury büyüsünü bir kez eylem olarak, Malzeme [Material] bileşeni olmadan yapabilirsin; büyü yeteneği olarak Zekâ, Bilgelik ya da Karizma seç.' },
      { min: 4, max: 4, name: 'Chaos', nameTr: 'Kaos', kind: 'boon', en: 'For 1d12 days you have Resistance to one damage type the GM picks: Acid, Cold, Fire, Lightning or Thunder.', tr: '1d12 gün boyunca GM\'in seçtiği bir hasar türüne Direncin [Resistance] olur: Asit, Soğuk, Ateş, Yıldırım ya da Gök Gürültüsü.' },
      { min: 5, max: 5, name: 'Coin', nameTr: 'Sikke', kind: 'boon', fullDeckOnly: true, en: 'Treasure appears at your feet: five pieces of jewelry worth 100 GP each, or ten gems worth 50 GP each.', tr: 'Ayaklarının dibinde hazine belirir: tanesi 100 GP değerinde beş takı ya da tanesi 50 GP değerinde on değerli taş.' },
      { min: 6, max: 6, name: 'Crown', nameTr: 'Taç', kind: 'boon', en: 'You learn the Friends cantrip (Intelligence, Wisdom or Charisma as its ability). Nothing happens if you already know it.', tr: 'Friends cantrip\'ini öğrenirsin (yeteneği Zekâ, Bilgelik ya da Karizma). Zaten biliyorsan bir şey olmaz.' },
      { min: 7, max: 7, name: 'Dawn', nameTr: 'Şafak', kind: 'boon', en: 'For 8 hours you add your Proficiency Bonus to Initiative rolls.', tr: '8 saat boyunca İnisiyatif [Initiative] zarlarına Yeterlilik Bonusunu [Proficiency Bonus] eklersin.' },
      { min: 8, max: 8, name: 'Day', nameTr: 'Gün', kind: 'boon', en: 'You have a +1 bonus to saving throws until you finish a Long Rest.', tr: 'Uzun Dinlenme [Long Rest] bitirene kadar kurtarma zarlarına +1 bonus alırsın.' },
      { min: 9, max: 9, name: 'Destiny', nameTr: 'Kader', kind: 'boon', fullDeckOnly: true, en: 'The first time after this that damage would drop you to 0 Hit Points, you drop to 1 Hit Point instead.', tr: 'Bundan sonra hasar seni ilk kez 0 Can Puanına düşürecekken, onun yerine 1 Can Puanına düşersin.' },
      { min: 10, max: 10, name: 'Dusk', nameTr: 'Alacakaranlık', kind: 'bane', fullDeckOnly: true, en: 'You have Disadvantage on Initiative rolls until you finish a Long Rest. Remove Curse or similar magic ends it.', tr: 'Uzun Dinlenme bitirene kadar İnisiyatif zarlarında Dezavantajın [Disadvantage] olur. Remove Curse ya da benzeri bir büyü bunu bitirir.' },
      { min: 11, max: 11, name: 'End', nameTr: 'Son', kind: 'bane', en: 'You take 2d10 Necrotic damage and your Hit Point maximum drops by the same amount (never below 10) until you finish a Long Rest. Remove Curse or similar magic ends it.', tr: '2d10 Nekrotik [Necrotic] hasar alırsın ve Uzun Dinlenme bitirene kadar Can Puanı maksimumun aynı miktar düşer (10\'un altına inmez). Remove Curse ya da benzeri bir büyü bunu bitirir.' },
      { min: 12, max: 12, name: 'Isolation', nameTr: 'Yalnızlık', kind: 'bane', stops: true, fullDeckOnly: true, en: 'You and everything you wear or carry vanish into a harmless extradimensional space for 1d4 minutes, and you draw no more cards. When you return (where you left, or the nearest free space), make a DC 11 Constitution save or be Poisoned for 1 hour.', tr: 'Sen ve giydiğin ya da taşıdığın her şey 1d4 dakikalığına zararsız bir boyutlar arası alana kaybolursunuz ve başka kart çekemezsin. Döndüğünde (ayrıldığın yere ya da en yakın boş alana) ZS 11 Dayanıklılık [Constitution] kurtarması yaparsın, başarısızlıkta 1 saat Zehirlenmiş [Poisoned] olursun.' },
      { min: 13, max: 13, name: 'Justice', nameTr: 'Adalet', kind: 'boon', fullDeckOnly: true, en: 'For 8 hours, when you or a creature within 60 feet is about to roll a d20 with Advantage or Disadvantage, you can take a Reaction to cancel it for that roll.', tr: '8 saat boyunca sen ya da 60 fit içindeki bir yaratık Avantajlı [Advantage] ya da Dezavantajlı bir d20 atmak üzereyken, Tepki [Reaction] kullanarak o atışta bunu iptal edebilirsin.' },
      { min: 14, max: 14, name: 'Knife', nameTr: 'Bıçak', kind: 'boon', en: 'An Uncommon magic weapon you are proficient with appears in your hands; the GM picks it.', tr: 'Ellerinde yetkin olduğun Nadir Olmayan [Uncommon] bir büyülü silah belirir; GM seçer.' },
      { min: 15, max: 15, name: 'Lock', nameTr: 'Kilit', kind: 'boon', en: 'You can cast Knock 1d3 times (Intelligence, Wisdom or Charisma as its ability).', tr: 'Knock büyüsünü 1d3 kez yapabilirsin (yeteneği Zekâ, Bilgelik ya da Karizma).' },
      { min: 16, max: 16, name: 'Mischief', nameTr: 'Haylazlık', kind: 'boon', extraDraws: 2, en: 'Either the GM gives you an Uncommon wondrous item, or you draw two more cards beyond the ones you declared.', tr: 'Ya GM sana Nadir Olmayan bir harika eşya [wondrous item] verir ya da söylediğin kartların ötesinde iki kart daha çekersin.' },
      { min: 17, max: 17, name: 'Monster', nameTr: 'Canavar', kind: 'bane', en: 'A curse: roll 1d4 and subtract it from every saving throw until you finish a Long Rest. Remove Curse or similar magic ends it.', tr: 'Bir lanet: Uzun Dinlenme bitirene kadar her kurtarma zarından 1d4 atıp çıkarırsın. Remove Curse ya da benzeri bir büyü bunu bitirir.' },
      { min: 18, max: 18, name: 'Mystery', nameTr: 'Gizem', kind: 'bane', leaves: true, extraDraws: 1, fullDeckOnly: true, en: 'You have Disadvantage on Intelligence saving throws for 1 hour. This card leaves the deck and you draw again; the two draws count as one.', tr: '1 saat boyunca Zekâ kurtarmalarında Dezavantajın olur. Bu kart desteden çıkar ve yeniden çekersin; iki çekiş bir sayılır.' },
      { min: 19, max: 19, name: 'Night', nameTr: 'Gece', kind: 'boon', en: 'You gain Darkvision out to 300 feet for 8 hours.', tr: '8 saatliğine 300 fitlik Karanlık Görüş [Darkvision] kazanırsın.' },
      { min: 20, max: 20, name: 'Order', nameTr: 'Düzen', kind: 'boon', en: 'For 1d12 days you have Resistance to one damage type the GM picks: Force, Necrotic, Poison, Psychic or Radiant.', tr: '1d12 gün boyunca GM\'in seçtiği bir hasar türüne Direncin olur: Kuvvet [Force], Nekrotik, Zehir, Psişik ya da Işıltılı [Radiant].' },
      { min: 21, max: 21, name: 'Student', nameTr: 'Öğrenci', kind: 'boon', fullDeckOnly: true, en: 'You gain proficiency in Wisdom saving throws; if you already have it, Intelligence or Charisma saving throws instead (your choice).', tr: 'Bilgelik kurtarmalarında yeterlilik kazanırsın; zaten varsa onun yerine Zekâ ya da Karizma kurtarmalarında (sen seçersin).' },
      { min: 22, max: 22, name: 'Vulture', nameTr: 'Akbaba', kind: 'bane', fullDeckOnly: true, en: 'One nonmagical item you own, picked by the GM, vanishes and hides nearby. A DC 15 Wisdom (Perception) check finds it; if it isn\'t found within 1 hour, it is gone for good.', tr: 'GM\'in seçtiği, sahip olduğun büyüsüz bir eşya kaybolur ve yakında saklanır. ZS 15 Bilgelik (Algı) [Perception] kontrolü onu bulur; 1 saat içinde bulunmazsa sonsuza dek gider.' },
    ],
  },
  'deck-of-illusions': {
    die: 34,
    /** 32 creature cards plus 2 mirrored cards (the mirror shows whoever drew it). */
    rows: [
      { min: 1, max: 1, name: 'Adult Red Dragon', nameTr: 'Adult Red Dragon', en: 'An illusion of an Adult Red Dragon appears.', tr: 'Bir Adult Red Dragon illüzyonu belirir.' },
      { min: 2, max: 2, name: 'Archmage', nameTr: 'Archmage', en: 'An illusion of an Archmage appears.', tr: 'Bir Archmage illüzyonu belirir.' },
      { min: 3, max: 3, name: 'Assassin', nameTr: 'Assassin', en: 'An illusion of an Assassin appears.', tr: 'Bir Assassin illüzyonu belirir.' },
      { min: 4, max: 4, name: 'Bandit Captain', nameTr: 'Bandit Captain', en: 'An illusion of a Bandit Captain appears.', tr: 'Bir Bandit Captain illüzyonu belirir.' },
      { min: 5, max: 5, name: 'Beholder', nameTr: 'Beholder', en: 'An illusion of a Beholder appears.', tr: 'Bir Beholder illüzyonu belirir.' },
      { min: 6, max: 6, name: 'Berserker', nameTr: 'Berserker', en: 'An illusion of a Berserker appears.', tr: 'Bir Berserker illüzyonu belirir.' },
      { min: 7, max: 7, name: 'Bugbear Warrior', nameTr: 'Bugbear Warrior', en: 'An illusion of a Bugbear Warrior appears.', tr: 'Bir Bugbear Warrior illüzyonu belirir.' },
      { min: 8, max: 8, name: 'Cloud Giant', nameTr: 'Cloud Giant', en: 'An illusion of a Cloud Giant appears.', tr: 'Bir Cloud Giant illüzyonu belirir.' },
      { min: 9, max: 9, name: 'Druid', nameTr: 'Druid', en: 'An illusion of a Druid appears.', tr: 'Bir Druid illüzyonu belirir.' },
      { min: 10, max: 10, name: 'Erinyes', nameTr: 'Erinyes', en: 'An illusion of an Erinyes appears.', tr: 'Bir Erinyes illüzyonu belirir.' },
      { min: 11, max: 11, name: 'Ettin', nameTr: 'Ettin', en: 'An illusion of an Ettin appears.', tr: 'Bir Ettin illüzyonu belirir.' },
      { min: 12, max: 12, name: 'Fire Giant', nameTr: 'Fire Giant', en: 'An illusion of a Fire Giant appears.', tr: 'Bir Fire Giant illüzyonu belirir.' },
      { min: 13, max: 13, name: 'Frost Giant', nameTr: 'Frost Giant', en: 'An illusion of a Frost Giant appears.', tr: 'Bir Frost Giant illüzyonu belirir.' },
      { min: 14, max: 14, name: 'Gnoll Warrior', nameTr: 'Gnoll Warrior', en: 'An illusion of a Gnoll Warrior appears.', tr: 'Bir Gnoll Warrior illüzyonu belirir.' },
      { min: 15, max: 15, name: 'Goblin Warrior', nameTr: 'Goblin Warrior', en: 'An illusion of a Goblin Warrior appears.', tr: 'Bir Goblin Warrior illüzyonu belirir.' },
      { min: 16, max: 16, name: 'Guardian Naga', nameTr: 'Guardian Naga', en: 'An illusion of a Guardian Naga appears.', tr: 'Bir Guardian Naga illüzyonu belirir.' },
      { min: 17, max: 17, name: 'Hill Giant', nameTr: 'Hill Giant', en: 'An illusion of a Hill Giant appears.', tr: 'Bir Hill Giant illüzyonu belirir.' },
      { min: 18, max: 18, name: 'Hobgoblin Warrior', nameTr: 'Hobgoblin Warrior', en: 'An illusion of a Hobgoblin Warrior appears.', tr: 'Bir Hobgoblin Warrior illüzyonu belirir.' },
      { min: 19, max: 19, name: 'Incubus', nameTr: 'Incubus', en: 'An illusion of an Incubus appears.', tr: 'Bir Incubus illüzyonu belirir.' },
      { min: 20, max: 20, name: 'Iron Golem', nameTr: 'Iron Golem', en: 'An illusion of an Iron Golem appears.', tr: 'Bir Iron Golem illüzyonu belirir.' },
      { min: 21, max: 21, name: 'Knight', nameTr: 'Knight', en: 'An illusion of a Knight appears.', tr: 'Bir Knight illüzyonu belirir.' },
      { min: 22, max: 22, name: 'Kobold Warrior', nameTr: 'Kobold Warrior', en: 'An illusion of a Kobold Warrior appears.', tr: 'Bir Kobold Warrior illüzyonu belirir.' },
      { min: 23, max: 23, name: 'Lich', nameTr: 'Lich', en: 'An illusion of a Lich appears.', tr: 'Bir Lich illüzyonu belirir.' },
      { min: 24, max: 24, name: 'Medusa', nameTr: 'Medusa', en: 'An illusion of a Medusa appears.', tr: 'Bir Medusa illüzyonu belirir.' },
      { min: 25, max: 25, name: 'Night Hag', nameTr: 'Night Hag', en: 'An illusion of a Night Hag appears.', tr: 'Bir Night Hag illüzyonu belirir.' },
      { min: 26, max: 26, name: 'Ogre', nameTr: 'Ogre', en: 'An illusion of an Ogre appears.', tr: 'Bir Ogre illüzyonu belirir.' },
      { min: 27, max: 27, name: 'Oni', nameTr: 'Oni', en: 'An illusion of an Oni appears.', tr: 'Bir Oni illüzyonu belirir.' },
      { min: 28, max: 28, name: 'Priest', nameTr: 'Priest', en: 'An illusion of a Priest appears.', tr: 'Bir Priest illüzyonu belirir.' },
      { min: 29, max: 29, name: 'Succubus', nameTr: 'Succubus', en: 'An illusion of a Succubus appears.', tr: 'Bir Succubus illüzyonu belirir.' },
      { min: 30, max: 30, name: 'Troll', nameTr: 'Troll', en: 'An illusion of a Troll appears.', tr: 'Bir Troll illüzyonu belirir.' },
      { min: 31, max: 31, name: 'Veteran Warrior', nameTr: 'Veteran Warrior', en: 'An illusion of a Veteran Warrior appears.', tr: 'Bir Veteran Warrior illüzyonu belirir.' },
      { min: 32, max: 32, name: 'Wyvern', nameTr: 'Wyvern', en: 'An illusion of a Wyvern appears.', tr: 'Bir Wyvern illüzyonu belirir.' },
      { min: 33, max: 33, name: 'Mirror (the drawer)', nameTr: 'Ayna (kartı çeken)', en: 'A mirrored card: the illusion looks like the creature who drew it.', tr: 'Aynalı kart: illüzyon, kartı çeken yaratığın kendisine benzer.' },
      { min: 34, max: 34, name: 'Mirror (the drawer)', nameTr: 'Ayna (kartı çeken)', en: 'A mirrored card: the illusion looks like the creature who drew it.', tr: 'Aynalı kart: illüzyon, kartı çeken yaratığın kendisine benzer.' },
    ],
  },

  'wand-of-wonder': {
    die: 100,
    rows: [
      { min: 1, max: 20, name: 'Random spell', nameTr: 'Rastgele büyü', en: 'Roll 1d10 for a spell cast at the chosen point (save DC 15): 1-2 Darkness, 3-4 Faerie Fire, 5-6 Fireball, 7-8 Slow, 9-10 Stinking Cloud.', tr: 'Seçilen noktada yapılan büyü için 1d10 at (kurtarma ZS 15): 1-2 Darkness, 3-4 Faerie Fire, 5-6 Fireball, 7-8 Slow, 9-10 Stinking Cloud.' },
      { min: 21, max: 25, name: 'Stunned', nameTr: 'Sersemleme', en: 'Nothing happens at the point. You are Stunned until the start of your next turn.', tr: 'Noktada hiçbir şey olmaz. Bir sonraki turunun başına kadar Sersemlemiş [Stunned] olursun.' },
      { min: 26, max: 30, name: 'Gust of Wind', nameTr: 'Gust of Wind', en: 'Gust of Wind (DC 15), its Line running from you toward the point.', tr: 'Gust of Wind (ZS 15); çizgisi [Line] senden noktaya doğru uzanır.' },
      { min: 31, max: 35, name: 'Psychic jolt', nameTr: 'Zihinsel sarsıntı', en: 'Nothing happens at the point. You take 1d6 Psychic damage.', tr: 'Noktada hiçbir şey olmaz. 1d6 Psişik [Psychic] hasar alırsın.' },
      { min: 36, max: 40, name: 'Heavy rain', nameTr: 'Sağanak', en: 'Heavy rain falls for 1 minute in a 60-foot-radius, 120-foot-high Cylinder centered on the point. The area is Lightly Obscured.', tr: 'Noktayı merkez alan 60 fit yarıçaplı, 120 fit yüksekliğinde bir silindirde [Cylinder] 1 dakika sağanak yağar. Alan Hafif Örtülü [Lightly Obscured] olur.' },
      { min: 41, max: 45, name: 'Butterflies', nameTr: 'Kelebekler', en: '600 oversized butterflies fill a 30-foot-radius, 60-foot-high Cylinder centered on the point for 10 minutes. The area is Heavily Obscured.', tr: 'Noktayı merkez alan 30 fit yarıçaplı, 60 fit yüksekliğinde bir silindiri [Cylinder] 10 dakika boyunca 600 iri kelebek doldurur. Alan Yoğun Örtülü [Heavily Obscured] olur.' },
      { min: 46, max: 50, name: 'Lightning Bolt', nameTr: 'Lightning Bolt', en: 'Lightning Bolt (DC 15), its Line running from you toward the point.', tr: 'Lightning Bolt (ZS 15); çizgisi [Line] senden noktaya doğru uzanır.' },
      { min: 51, max: 55, name: 'Enlarge', nameTr: 'Büyütme', en: 'The creature closest to the point is enlarged as by Enlarge/Reduce. If it cannot be affected (and is not you), you are enlarged instead.', tr: 'Noktaya en yakın yaratık Enlarge/Reduce ile büyütülmüş gibi büyür. Etkilenemiyorsa (ve sen değilsen) onun yerine sen büyürsün.' },
      { min: 56, max: 60, name: 'Creature appears', nameTr: 'Yaratık belirir', en: 'Roll 1d4; a creature appears near the point: 1 Rhinoceros, 2 Elephant, 3-4 Rat. You do not control it; it vanishes after 1 hour or at 0 HP.', tr: '1d4 at; noktanın yakınında bir yaratık belirir: 1 Rhinoceros, 2 Elephant, 3-4 Rat. Senin kontrolünde değildir; 1 saat sonra ya da 0 HP\'de kaybolur.' },
      { min: 61, max: 64, name: 'Grass', nameTr: 'Çimen', en: 'Grass covers the ground in a 60-foot-radius circle on the point. Grass already there grows to ten times its size and stays that way for 1 minute.', tr: 'Noktadaki 60 fit yarıçaplı dairede zemini çimen kaplar. Orada zaten çimen varsa on katına büyür ve 1 dakika öyle kalır.' },
      { min: 65, max: 68, name: 'Object to Ethereal', nameTr: 'Nesne Ethereal\'e', en: 'An object of the GM\'s choice within 120 feet (not worn or carried, no larger than 10 feet on a side) disappears into the Ethereal Plane. If none qualifies, nothing happens.', tr: '120 fit içinde GM\'in seçtiği bir nesne (giyilmeyen ya da taşınmayan, hiçbir kenarı 10 fitten büyük olmayan) Ethereal Plane\'e gider. Uygun nesne yoksa hiçbir şey olmaz.' },
      { min: 69, max: 72, name: 'You shrink', nameTr: 'Küçülürsün', en: 'Nothing happens at the point. You shrink as if Enlarge/Reduce had been cast on you, for 1 minute.', tr: 'Noktada hiçbir şey olmaz. 1 dakikalığına sana Enlarge/Reduce yapılmış gibi küçülürsün.' },
      { min: 73, max: 77, name: 'Leaves', nameTr: 'Yapraklar', en: 'Leaves sprout from the creature closest to the point. Unless picked off, they turn brown and fall after 24 hours.', tr: 'Noktaya en yakın yaratığın üstünde yapraklar biter. Koparılmazsa 24 saat sonra kahverengileşip dökülür.' },
      { min: 78, max: 82, name: 'Blinding flash', nameTr: 'Kör edici ışık', en: 'Nothing happens at the point. Each creature in a 30-foot Emanation from you makes a DC 15 Constitution save or is Blinded for 1 minute, repeating the save at the end of each of its turns.', tr: 'Noktada hiçbir şey olmaz. Senden çıkan 30 fitlik yayılımdaki [Emanation] her yaratık Dayanıklılık [Constitution] kurtarması ZS 15 yapar; başarısızlıkta 1 dakika Kör [Blinded] olur, kurtarmayı her turunun sonunda tekrarlar.' },
      { min: 83, max: 87, name: 'Invisibility', nameTr: 'Görünmezlik', en: 'Nothing happens at the point. You cast Invisibility on yourself.', tr: 'Noktada hiçbir şey olmaz. Kendine Invisibility yaparsın.' },
      { min: 88, max: 92, name: 'Gem spray', nameTr: 'Mücevher yağmuru', en: 'Nothing happens at the point. 1d4 x 10 gems worth 1 GP each fly out in a 30-foot-long, 5-foot-wide Line toward the point. Each gem deals 1 Bludgeoning damage; split the total evenly among creatures in the Line.', tr: 'Noktada hiçbir şey olmaz. Tanesi 1 GP değerinde 1d4 x 10 taş, noktaya doğru 30 fit uzunluğunda, 5 fit genişliğinde bir çizgi [Line] halinde fırlar. Her taş 1 Ezici [Bludgeoning] hasar verir; toplam hasar çizgideki yaratıklar arasında eşit bölünür.' },
      { min: 93, max: 97, name: 'Polymorph', nameTr: 'Polymorph', en: 'The creature closest to the point is targeted by Polymorph (DC 15). Roll 1d4 for the form: 1 Black Bear, 2 Giant Wasp, 3-4 Frog.', tr: 'Noktaya en yakın yaratığa Polymorph yapılır (ZS 15). Biçim için 1d4 at: 1 Black Bear, 2 Giant Wasp, 3-4 Frog.' },
      { min: 98, max: 100, name: 'Petrification', nameTr: 'Taşlaşma', en: 'The creature closest to the point makes a DC 15 Constitution save. On a failure it is Restrained and repeats the save at the end of its next turn; failing again leaves it Petrified until freed by Greater Restoration or similar magic. A success at either point ends the effect.', tr: 'Noktaya en yakın yaratık Dayanıklılık [Constitution] kurtarması ZS 15 yapar. Başarısızlıkta Kısıtlanmış [Restrained] olur ve bir sonraki turunun sonunda kurtarmayı tekrarlar; yine başarısız olursa Greater Restoration ya da benzeri bir büyü kurtarana kadar Taşlaşmış [Petrified] kalır. Herhangi bir başarı etkiyi bitirir.' },
    ],
  },

  'robe-of-useful-items': {
    die: 100,
    rows: [
      { min: 1, max: 8, name: 'Bag of 100 GP', nameTr: '100 GP\'lik kese', en: 'A bag holding 100 GP.', tr: 'İçinde 100 GP olan bir kese.' },
      { min: 9, max: 15, name: 'Silver coffer', nameTr: 'Gümüş sandıkçık', en: 'A silver coffer, 1 foot long and 6 inches wide and deep, worth 500 GP.', tr: '1 fit uzunluğunda, 6 inç genişlik ve derinlikte, 500 GP değerinde gümüş bir sandıkçık.' },
      { min: 16, max: 22, name: 'Iron door', nameTr: 'Demir kapı', en: 'An iron door up to 10 feet wide and 10 feet high, barred on the side you choose. You can fit it into an opening you can reach, and it attaches itself.', tr: 'En fazla 10 fit genişliğinde ve 10 fit yüksekliğinde, seçtiğin taraftan sürgülü demir bir kapı. Uzanabildiğin bir açıklığa yerleştirirsin, kendiliğinden tutturulur.' },
      { min: 23, max: 30, name: 'Gems', nameTr: 'Değerli taşlar', en: '10 gems worth 100 GP each.', tr: 'Tanesi 100 GP değerinde 10 değerli taş.' },
      { min: 31, max: 44, name: 'Wooden ladder', nameTr: 'Tahta merdiven', en: 'A wooden ladder 24 feet long.', tr: '24 fit uzunluğunda tahta bir merdiven.' },
      { min: 45, max: 51, name: 'Riding horse', nameTr: 'Binek atı', en: 'A Riding Horse with a riding saddle.', tr: 'Binek eğeriyle birlikte bir Riding Horse.' },
      { min: 52, max: 59, name: 'Pit', nameTr: 'Çukur', en: 'An open pit, a 10-foot cube, which you place on the ground within 10 feet of you.', tr: '10 fit küp boyutunda açık bir çukur; 10 fit içinde yere yerleştirirsin.' },
      { min: 60, max: 68, name: 'Potions of Healing', nameTr: 'Potion of Healing', en: '4 Potions of Healing.', tr: '4 adet Potion of Healing.' },
      { min: 69, max: 75, name: 'Rowboat', nameTr: 'Kayık', en: 'A Rowboat 12 feet long.', tr: '12 fit uzunluğunda bir kayık [Rowboat].' },
      { min: 76, max: 83, name: 'Spell Scroll', nameTr: 'Spell Scroll', en: 'A Spell Scroll holding one level 1, 2 or 3 spell of your choice.', tr: 'Seçtiğin 1., 2. ya da 3. seviye bir büyü içeren bir Spell Scroll.' },
      { min: 84, max: 90, name: 'Mastiffs', nameTr: 'Mastiff\'ler', en: 'Two Mastiffs.', tr: 'İki Mastiff.' },
      { min: 91, max: 96, name: 'Window', nameTr: 'Pencere', en: 'A window 2 feet by 4 feet and up to 2 feet deep, which you place on a vertical surface you can reach.', tr: '2 fite 4 fit boyutunda, en fazla 2 fit derinliğinde bir pencere; uzanabildiğin dikey bir yüzeye yerleştirirsin.' },
      { min: 97, max: 100, name: 'Portable ram', nameTr: 'Taşınabilir koçbaşı', en: 'A Portable Ram.', tr: 'Bir taşınabilir koçbaşı [Portable Ram].' },
    ],
  },

  'hat-of-many-spells': {
    die: 100,
    rows: [
      { min: 1, max: 50, name: 'Random spell', nameTr: 'Rastgele büyü', en: 'You cast a random spell instead. Roll 1d10: 1 Enlarge/Reduce (enlarge), 2 Enlarge/Reduce (reduce), 3 Faerie Fire, 4 Fireball, 5 Gust of Wind, 6 Invisibility (on yourself), 7 Lightning Bolt, 8 Phantasmal Force, 9 Polymorph, 10 Stinking Cloud.', tr: 'Onun yerine rastgele bir büyü yaparsın. 1d10 at: 1 Enlarge/Reduce (büyütme), 2 Enlarge/Reduce (küçültme), 3 Faerie Fire, 4 Fireball, 5 Gust of Wind, 6 Invisibility (kendine), 7 Lightning Bolt, 8 Phantasmal Force, 9 Polymorph, 10 Stinking Cloud.' },
      { min: 51, max: 55, name: 'Stunned', nameTr: 'Sersemleme', en: 'You are Stunned until the end of your next turn.', tr: 'Bir sonraki turunun sonuna kadar Sersemlemiş [Stunned] olursun.' },
      { min: 56, max: 60, name: 'Butterflies', nameTr: 'Kelebekler', en: 'A harmless swarm of butterflies fills a 10-foot Cube within 30 feet of you for 1 minute.', tr: 'Zararsız bir kelebek sürüsü 1 dakika boyunca 30 fit içindeki 10 fitlik bir küpü [Cube] doldurur.' },
      { min: 61, max: 65, name: 'Useful object', nameTr: 'İşe yarar nesne', en: 'You pull a nonmagical object from the hat. Roll 1d4: 1 a vial of Acid, 2 a flask of Alchemist\'s Fire, 3 a Crowbar, 4 a lit Torch.', tr: 'Şapkadan büyüsüz bir nesne çıkarırsın. 1d4 at: 1 bir şişe Acid, 2 bir şişe Alchemist\'s Fire, 3 bir Crowbar, 4 yanan bir Torch.' },
      { min: 66, max: 70, name: 'Magic sickness', nameTr: 'Büyü hastalığı', en: 'Magic sickness: you are Poisoned for 1 hour.', tr: 'Büyü hastalığı: 1 saat Zehirlenmiş [Poisoned] olursun.' },
      { min: 71, max: 75, name: 'Petrified', nameTr: 'Taşlaşma', en: 'You are Petrified until the end of your next turn.', tr: 'Bir sonraki turunun sonuna kadar Taşlaşmış [Petrified] olursun.' },
      { min: 76, max: 80, name: 'Handy object', nameTr: 'Kullanışlı nesne', en: 'You pull a nonmagical object from the hat. Roll 1d4: 1 a Dagger, 2 a Rope with a Grappling Hook tied to it, 3 a bag of Caltrops, 4 a gem worth 50 GP.', tr: 'Şapkadan büyüsüz bir nesne çıkarırsın. 1d4 at: 1 bir Dagger, 2 ucuna Grappling Hook bağlı bir Rope, 3 bir torba Caltrops, 4 50 GP değerinde bir değerli taş.' },
      { min: 81, max: 85, name: 'Creature appears', nameTr: 'Yaratık belirir', en: 'Roll 1d4; a creature appears near you: 1 Camel, 2 Constrictor Snake, 3 Elephant, 4 Mule. You do not control it; it leaves after 1 hour or at 0 HP.', tr: '1d4 at; yakınında bir yaratık belirir: 1 Camel, 2 Constrictor Snake, 3 Elephant, 4 Mule. Senin kontrolünde değildir; 1 saat sonra ya da 0 HP\'de gider.' },
      { min: 86, max: 90, name: 'Bat swarm', nameTr: 'Yarasa sürüsü', en: 'A hostile Swarm of Bats bursts from the hat, fills your space and attacks you.', tr: 'Şapkadan düşman bir Swarm of Bats fırlar, bulunduğun alanı doldurur ve sana saldırır.' },
      { min: 91, max: 95, name: 'Portal', nameTr: 'Geçit', en: 'A two-way portal 10 feet across opens within 30 feet of you, leading to another plane the GM picks. It stays open until the end of your next turn.', tr: '30 fit içinde, GM\'in seçtiği başka bir düzleme açılan 10 fit çapında çift yönlü bir geçit açılır. Bir sonraki turunun sonuna kadar açık kalır.' },
      { min: 96, max: 100, name: 'Magic item', nameTr: 'Büyülü eşya', en: 'You pull out a magic item of the GM\'s choice. Roll 1d6 for rarity: 1-3 Common, 4-5 Uncommon, 6 Rare. It vanishes after 1 hour unless used up or destroyed first.', tr: 'GM\'in seçtiği büyülü bir eşya çıkarırsın. Nadirlik için 1d6 at: 1-3 Yaygın [Common], 4-5 Az Bulunur [Uncommon], 6 Nadir [Rare]. Önceden tüketilmez ya da yok edilmezse 1 saat sonra kaybolur.' },
    ],
  },

  'iron-flask': {
    die: 100,
    rows: [
      { min: 1, max: 50, name: 'Empty', nameTr: 'Boş', en: 'The flask holds no creature.', tr: 'Şişede yaratık yok.' },
      { min: 51, max: 51, name: 'Arcanaloth', nameTr: 'Arcanaloth', en: 'An Arcanaloth is trapped inside.', tr: 'İçinde bir Arcanaloth hapsedilmiş.' },
      { min: 52, max: 54, name: 'Bone Devil', nameTr: 'Bone Devil', en: 'A Bone Devil is trapped inside.', tr: 'İçinde bir Bone Devil hapsedilmiş.' },
      { min: 55, max: 56, name: 'Cambion', nameTr: 'Cambion', en: 'A Cambion is trapped inside.', tr: 'İçinde bir Cambion hapsedilmiş.' },
      { min: 57, max: 58, name: 'Dao', nameTr: 'Dao', en: 'A Dao is trapped inside.', tr: 'İçinde bir Dao hapsedilmiş.' },
      { min: 59, max: 59, name: 'Deva', nameTr: 'Deva', en: 'A Deva is trapped inside.', tr: 'İçinde bir Deva hapsedilmiş.' },
      { min: 60, max: 61, name: 'Djinni', nameTr: 'Djinni', en: 'A Djinni is trapped inside.', tr: 'İçinde bir Djinni hapsedilmiş.' },
      { min: 62, max: 63, name: 'Efreeti', nameTr: 'Efreeti', en: 'An Efreeti is trapped inside.', tr: 'İçinde bir Efreeti hapsedilmiş.' },
      { min: 64, max: 65, name: 'Erinyes', nameTr: 'Erinyes', en: 'An Erinyes is trapped inside.', tr: 'İçinde bir Erinyes hapsedilmiş.' },
      { min: 66, max: 67, name: 'Fomorian', nameTr: 'Fomorian', en: 'A Fomorian is trapped inside.', tr: 'İçinde bir Fomorian hapsedilmiş.' },
      { min: 68, max: 68, name: 'Githyanki Knight', nameTr: 'Githyanki Knight', en: 'A Githyanki Knight is trapped inside.', tr: 'İçinde bir Githyanki Knight hapsedilmiş.' },
      { min: 69, max: 69, name: 'Githzerai Zerth', nameTr: 'Githzerai Zerth', en: 'A Githzerai Zerth is trapped inside.', tr: 'İçinde bir Githzerai Zerth hapsedilmiş.' },
      { min: 70, max: 71, name: 'Glabrezu', nameTr: 'Glabrezu', en: 'A Glabrezu is trapped inside.', tr: 'İçinde bir Glabrezu hapsedilmiş.' },
      { min: 72, max: 74, name: 'Hezrou', nameTr: 'Hezrou', en: 'A Hezrou is trapped inside.', tr: 'İçinde bir Hezrou hapsedilmiş.' },
      { min: 75, max: 75, name: 'Incubus', nameTr: 'Incubus', en: 'An Incubus is trapped inside.', tr: 'İçinde bir Incubus hapsedilmiş.' },
      { min: 76, max: 77, name: 'Invisible Stalker', nameTr: 'Invisible Stalker', en: 'An Invisible Stalker is trapped inside.', tr: 'İçinde bir Invisible Stalker hapsedilmiş.' },
      { min: 78, max: 79, name: 'Marid', nameTr: 'Marid', en: 'A Marid is trapped inside.', tr: 'İçinde bir Marid hapsedilmiş.' },
      { min: 80, max: 80, name: 'Marilith', nameTr: 'Marilith', en: 'A Marilith is trapped inside.', tr: 'İçinde bir Marilith hapsedilmiş.' },
      { min: 81, max: 82, name: 'Mezzoloth', nameTr: 'Mezzoloth', en: 'A Mezzoloth is trapped inside.', tr: 'İçinde bir Mezzoloth hapsedilmiş.' },
      { min: 83, max: 84, name: 'Nalfeshnee', nameTr: 'Nalfeshnee', en: 'A Nalfeshnee is trapped inside.', tr: 'İçinde bir Nalfeshnee hapsedilmiş.' },
      { min: 85, max: 86, name: 'Night Hag', nameTr: 'Night Hag', en: 'A Night Hag is trapped inside.', tr: 'İçinde bir Night Hag hapsedilmiş.' },
      { min: 87, max: 88, name: 'Nycaloth', nameTr: 'Nycaloth', en: 'A Nycaloth is trapped inside.', tr: 'İçinde bir Nycaloth hapsedilmiş.' },
      { min: 89, max: 89, name: 'Planetar', nameTr: 'Planetar', en: 'A Planetar is trapped inside.', tr: 'İçinde bir Planetar hapsedilmiş.' },
      { min: 90, max: 91, name: 'Red Slaad', nameTr: 'Red Slaad', en: 'A Red Slaad is trapped inside.', tr: 'İçinde bir Red Slaad hapsedilmiş.' },
      { min: 92, max: 93, name: 'Salamander', nameTr: 'Salamander', en: 'A Salamander is trapped inside.', tr: 'İçinde bir Salamander hapsedilmiş.' },
      { min: 94, max: 94, name: 'Solar', nameTr: 'Solar', en: 'A Solar is trapped inside.', tr: 'İçinde bir Solar hapsedilmiş.' },
      { min: 95, max: 95, name: 'Succubus', nameTr: 'Succubus', en: 'A Succubus is trapped inside.', tr: 'İçinde bir Succubus hapsedilmiş.' },
      { min: 96, max: 96, name: 'Ultroloth', nameTr: 'Ultroloth', en: 'An Ultroloth is trapped inside.', tr: 'İçinde bir Ultroloth hapsedilmiş.' },
      { min: 97, max: 99, name: 'Vrock', nameTr: 'Vrock', en: 'A Vrock is trapped inside.', tr: 'İçinde bir Vrock hapsedilmiş.' },
      { min: 100, max: 100, name: 'Xorn', nameTr: 'Xorn', en: 'A Xorn is trapped inside.', tr: 'İçinde bir Xorn hapsedilmiş.' },
    ],
  },
};
