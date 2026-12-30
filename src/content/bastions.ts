/**
 * Bastion special facilities (2024 Dungeon Master's Guide, plus the setting books that add more).
 * Numbers follow the books; every description is a short summary in our own words.
 */
import type { SourceId } from './types';

export type FacilitySpace = 'cramped' | 'roomy' | 'vast';
export type BastionOrder = 'craft' | 'empower' | 'harvest' | 'maintain' | 'recruit' | 'research' | 'trade';

export interface FacilityDef {
  id: string;
  name: string;
  source: SourceId;
  /** Character level needed. */
  level: number;
  /** Extra prerequisite, as text ("Spellcasting Focus", "Harpers"). */
  prereq?: string;
  space: FacilitySpace;
  hirelings: number;
  order: BastionOrder;
  /** What its order can do: one entry per option. */
  options: { name: string; text: string }[];
  /** Always-on benefit or a once-per-rest charm. */
  passive?: string;
  /** What enlarging it does (and costs). */
  enlarge?: string;
  /** Recruits Bastion Defenders (Barrack: up to 4 per order, room for 12). */
  defenders?: { perOrder: number; max: number; enlargedMax?: number };
}

const FOCUS = 'Arcane Focus or tool used as a Spellcasting Focus';
const HOLY = 'Holy Symbol or Druidic Focus';
const D = 'dmg2024';

export const FACILITIES: FacilityDef[] = [
  // ---- Level 5 ----
  {
    id: 'arcane-study', name: 'Arcane Study', source: D, level: 5, prereq: FOCUS, space: 'roomy', hirelings: 1, order: 'craft',
    options: [
      { name: 'Arcane Focus', text: 'An Arcane Focus in 7 days, free.' },
      { name: 'Book', text: 'A blank book in 7 days for 10 GP.' },
      { name: 'Magic Item (Arcana)', text: 'From level 9: a Common or Uncommon Arcana item, time and cost as normal crafting.' },
    ],
    passive: 'Arcane Study Charm: after a Long Rest here, cast Identify once without a slot or components (lasts 7 days).',
  },
  {
    id: 'armory', name: 'Armory', source: D, level: 5, space: 'roomy', hirelings: 1, order: 'trade',
    options: [{ name: 'Stock Armory', text: '100 GP + 100 GP per Bastion Defender (half with a Smithy). While stocked, defender-loss dice are d8s instead of d6s; the stock is used up by the next Attack.' }],
  },
  {
    id: 'barrack', name: 'Barrack', source: D, level: 5, space: 'roomy', hirelings: 1, order: 'recruit',
    options: [{ name: 'Recruit Defenders', text: 'Up to 4 Bastion Defenders join, free. Room for 12.' }],
    enlarge: 'Vast for 2,000 GP: room for 25 defenders.',
    defenders: { perOrder: 4, max: 12, enlargedMax: 25 },
  },
  {
    id: 'garden', name: 'Garden', source: D, level: 5, space: 'roomy', hirelings: 1, order: 'harvest',
    options: [
      { name: 'Decorative', text: 'In 7 days: ten bouquets (5 GP each), ten vials of Perfume or ten Candles.' },
      { name: 'Food', text: 'In 7 days: 100 days of Rations.' },
      { name: 'Herb', text: 'In 7 days: ten Healer’s Kits or one Potion of Healing.' },
      { name: 'Poison', text: 'In 7 days: two Antitoxins or one Basic Poison.' },
    ],
    passive: 'Its kind is chosen when added; changing it takes 21 days.',
    enlarge: 'Vast for 2,000 GP: counts as two gardens (kinds may differ), one more hireling.',
  },
  {
    id: 'library', name: 'Library', source: D, level: 5, space: 'roomy', hirelings: 1, order: 'research',
    options: [{ name: 'Topical Lore', text: 'In 7 days: up to three true facts you did not know about a topic.' }],
  },
  {
    id: 'sanctuary', name: 'Sanctuary', source: D, level: 5, prereq: HOLY, space: 'roomy', hirelings: 1, order: 'craft',
    options: [{ name: 'Sacred Focus', text: 'A Druidic Focus (wooden staff) or Holy Symbol in 7 days, free.' }],
    passive: 'Sanctuary Charm: after a Long Rest here, cast Healing Word once without a slot (lasts 7 days).',
  },
  {
    id: 'smithy', name: 'Smithy', source: D, level: 5, space: 'roomy', hirelings: 2, order: 'craft',
    options: [
      { name: "Smith's Tools", text: "Anything that Smith's Tools can make." },
      { name: 'Magic Item (Armament)', text: 'From level 9: a Common or Uncommon Armament item.' },
    ],
    passive: 'Halves the cost of stocking an Armory.',
  },
  {
    id: 'storehouse', name: 'Storehouse', source: D, level: 5, space: 'roomy', hirelings: 1, order: 'trade',
    options: [{ name: 'Goods', text: 'In 7 days: buy nonmagical goods worth up to 500 GP (2,000 at level 9, 5,000 at 13), or sell the stock for 10% profit (20% at 9, 50% at 13, 100% at 17).' }],
  },
  {
    id: 'workshop', name: 'Workshop', source: D, level: 5, space: 'roomy', hirelings: 3, order: 'craft',
    options: [
      { name: 'Adventuring Gear', text: 'Anything its six Artisan’s Tools (picked when added) can make.' },
      { name: 'Magic Item (Implement)', text: 'From level 9: a Common or Uncommon Implement item.' },
    ],
    passive: 'Source of Inspiration: after a Short Rest here, gain Heroic Inspiration (once per Long Rest).',
    enlarge: 'Vast for 2,000 GP: two more hirelings and three more Artisan’s Tools.',
  },
  // ---- Level 9 ----
  {
    id: 'gaming-hall', name: 'Gaming Hall', source: D, level: 9, space: 'vast', hirelings: 4, order: 'trade',
    options: [{ name: 'Gambling Hall', text: 'Run it for 7 days, then roll d100 for your share: 01–50 1d6 × 10 GP, 51–85 2d6 × 10 GP, 86–95 4d6 × 10 GP, 96–00 10d6 × 10 GP.' }],
  },
  {
    id: 'greenhouse', name: 'Greenhouse', source: D, level: 9, space: 'roomy', hirelings: 1, order: 'harvest',
    options: [
      { name: 'Healing Herbs', text: 'A Potion of Healing (greater) in 7 days, free.' },
      { name: 'Poison', text: "In 7 days: one dose of Assassin's Blood, Malice, Pale Tincture or Truth Serum." },
    ],
    passive: 'Fruit of Restoration: a plant grows three fruits each dawn; eating one acts as Lesser Restoration (the magic fades after 24 hours).',
  },
  {
    id: 'laboratory', name: 'Laboratory', source: D, level: 9, space: 'roomy', hirelings: 1, order: 'craft',
    options: [
      { name: "Alchemist's Supplies", text: "Anything Alchemist's Supplies can make." },
      { name: 'Poison', text: 'In 7 days, for half its cost: Burnt Othur Fumes, Essence of Ether or Torpor.' },
    ],
  },
  {
    id: 'sacristy', name: 'Sacristy', source: D, level: 9, prereq: HOLY, space: 'roomy', hirelings: 1, order: 'craft',
    options: [
      { name: 'Holy Water', text: 'A flask in 7 days, free; each 100 GP spent (up to 500 GP) adds 1d8 to its damage.' },
      { name: 'Magic Item (Relic)', text: 'A Common or Uncommon Relic item.' },
    ],
    passive: 'Spell Refreshment: after a Short Rest here, regain one spent spell slot of level 5 or lower (once per Long Rest).',
  },
  {
    id: 'scriptorium', name: 'Scriptorium', source: D, level: 9, space: 'roomy', hirelings: 1, order: 'craft',
    options: [
      { name: 'Book Replica', text: 'A copy of a nonmagical book in 7 days (needs a blank book).' },
      { name: 'Spell Scroll', text: 'A Cleric or Wizard spell of level 3 or lower, time and cost as normal scroll crafting.' },
      { name: 'Paperwork', text: 'Up to 50 copies at 1 GP each in 7 days, handed out within 50 miles.' },
    ],
  },
  {
    id: 'stable', name: 'Stable', source: D, level: 9, space: 'roomy', hirelings: 1, order: 'trade',
    options: [{ name: 'Animals', text: 'In 7 days: buy animals at the normal price, or sell for 20% profit (50% at 13, 100% at 17).' }],
    passive: 'Starts with a Riding Horse or Camel and two Ponies or Mules; room for three Large animals. A mount kept here 14 days gives Advantage on Animal Handling checks with it.',
    enlarge: 'Vast for 2,000 GP: room for six Large animals.',
  },
  {
    id: 'teleportation-circle', name: 'Teleportation Circle', source: D, level: 9, space: 'roomy', hirelings: 1, order: 'recruit',
    options: [{ name: 'Spellcaster', text: 'Roll any die: on an even number a friendly spellcaster comes and stays 14 days, casting one Wizard spell of level 4 or lower for you (8 or lower at level 17); you pay costly components. It will not defend the Bastion.' }],
  },
  {
    id: 'theater', name: 'Theater', source: D, level: 9, space: 'vast', hirelings: 4, order: 'empower',
    options: [{ name: 'Theatrical Event', text: '14 days of rehearsal, then 7+ days of shows. Each contributor makes a DC 15 CHA (Performance) check; if more succeed than fail, each gets a Theater die (d6; d8 at 13, d10 at 17) to add to one D20 Test after rolling.' }],
  },
  {
    id: 'training-area', name: 'Training Area', source: D, level: 9, space: 'vast', hirelings: 4, order: 'empower',
    options: [
      { name: 'Battle Expert', text: '7 days of training: for 7 days, a Reaction cuts damage from a weapon or Unarmed Strike hit by 1d4.' },
      { name: 'Skills Expert', text: '7 days of training: proficiency in Acrobatics, Athletics, Performance, Sleight of Hand or Stealth for 7 days.' },
      { name: 'Tools Expert', text: '7 days of training: proficiency with one tool for 7 days.' },
      { name: 'Unarmed Combat Expert', text: '7 days of training: Unarmed Strikes deal 1d4 more Bludgeoning damage for 7 days.' },
      { name: 'Weapon Expert', text: '7 days of training: proficiency with one weapon (or its mastery if already proficient) for 7 days.' },
    ],
  },
  {
    id: 'trophy-room', name: 'Trophy Room', source: D, level: 9, space: 'roomy', hirelings: 1, order: 'research',
    options: [
      { name: 'Lore', text: 'In 7 days: up to three facts about a legend, creature or object.' },
      { name: 'Trinket Trophy', text: 'Roll a die: on an even number, a Common Implement magic item.' },
    ],
  },
  // ---- Level 13 ----
  {
    id: 'archive', name: 'Archive', source: D, level: 13, space: 'roomy', hirelings: 1, order: 'research',
    options: [{ name: 'Helpful Lore', text: 'In 7 days: what a Legend Lore spell would tell you.' }],
    passive: 'Reference Book: Advantage on one kind of INT check (such as Arcana or History) made in the Bastion.',
    enlarge: 'Vast for 2,000 GP: two more reference books.',
  },
  {
    id: 'meditation-chamber', name: 'Meditation Chamber', source: D, level: 13, space: 'cramped', hirelings: 1, order: 'empower',
    options: [{ name: 'Fortify Self', text: '7 days of meditation in the Bastion: roll a d6 twice (rerolling repeats) for two saving throws you have Advantage on for 7 days.' }],
    passive: 'Inner Peace: roll the next Bastion event twice and choose either.',
  },
  {
    id: 'menagerie', name: 'Menagerie', source: D, level: 13, space: 'vast', hirelings: 2, order: 'recruit',
    options: [{ name: 'Creature', text: 'One creature in 7 days, by CR: 0–1/8 50 GP, 1/4 250 GP, 1/2 500 GP, 1 1,000 GP, 2 2,000 GP, 3 3,500 GP (Owlbear 3,500 GP). Room for four Large creatures; they count as Bastion Defenders.' }],
    defenders: { perOrder: 1, max: 4 },
  },
  {
    id: 'observatory', name: 'Observatory', source: D, level: 13, prereq: 'Spellcasting Focus', space: 'roomy', hirelings: 1, order: 'empower',
    options: [{ name: 'Eldritch Discovery', text: '7 nights of stargazing, then roll a die: on an odd number, a Charm of Darkvision, Heroism or Vitality for you or a creature on your plane.' }],
    passive: 'Observatory Charm: after a Long Rest here, cast Contact Other Plane without a slot (lasts 7 days).',
  },
  {
    id: 'pub', name: 'Pub', source: D, level: 13, space: 'roomy', hirelings: 1, order: 'research',
    options: [{ name: 'Information Gathering', text: 'In 7 days: where a creature you know is (within 50 miles), and where it was over the last 7 days.' }],
    passive: "Pub Special: one magical drink on tap (switch each turn), lasting 24 hours: Bigby's Burden (enlarged, no save), Kiss of the Spider Queen (Spider Climb), Moonlight Serenade (Darkvision 60 ft.), Positive Reinforcement (Necrotic Resistance) or Sterner Stuff (can't be Frightened).",
    enlarge: 'Vast for 2,000 GP: two drinks on tap, three more servers.',
  },
  {
    id: 'reliquary', name: 'Reliquary', source: D, level: 13, prereq: HOLY, space: 'cramped', hirelings: 1, order: 'harvest',
    options: [{ name: 'Talisman', text: 'In 7 days, free: a talisman that stands in for a spell’s material components worth up to 1,000 GP (not used up).' }],
    passive: 'Reliquary Charm: after a Long Rest here, cast Greater Restoration once without a slot (lasts 7 days).',
  },
  // ---- Level 17 ----
  {
    id: 'demiplane', name: 'Demiplane', source: D, level: 17, prereq: FOCUS, space: 'vast', hirelings: 1, order: 'empower',
    options: [{ name: 'Arcane Resilience', text: 'Runes for 7 days: after each Long Rest in the Demiplane, Temporary Hit Points equal to 5 × your level.' }],
    passive: 'Fabrication: as a Magic action, make a nonmagical object up to 5 ft. and worth up to 5 GP (once per Long Rest).',
  },
  {
    id: 'guildhall', name: 'Guildhall', source: D, level: 17, prereq: 'Expertise in a skill', space: 'vast', hirelings: 1, order: 'recruit',
    options: [
      { name: "Adventurers' Guild", text: 'Hunt a Beast of CR 2 or lower within 50 miles (1d6 + 1 days).' },
      { name: "Bakers' Guild", text: 'Baked goods for an event within 7 days: 500 GP or a favor.' },
      { name: "Brewers' Guild", text: 'Fifty barrels of ale (10 GP each) in 7 days.' },
      { name: "Masons' Guild", text: 'Defensive walls for free, one 5-ft. square a day.' },
      { name: "Shipbuilders' Guild", text: 'A vehicle at full cost, one day per 1,000 GP.' },
      { name: "Thieves' Guild", text: 'Steal a nonmagical object (up to 5 ft.) within 50 miles in 1d6 + 1 days; there may be retaliation.' },
    ],
  },
  {
    id: 'sanctum', name: 'Sanctum', source: D, level: 17, prereq: HOLY, space: 'roomy', hirelings: 4, order: 'empower',
    options: [{ name: 'Fortifying Rites', text: 'For 7 days, someone you name gains Temporary Hit Points equal to your level after each Long Rest.' }],
    passive: 'Sanctum Charm: cast Heal once without a slot. Word of Recall is always prepared and can bring you here; one arriving creature is healed as by Heal.',
  },
  {
    id: 'war-room', name: 'War Room', source: D, level: 17, prereq: 'Fighting Style or Unarmored Defense', space: 'vast', hirelings: 2, order: 'recruit',
    options: [
      { name: 'Lieutenant', text: 'One lieutenant joins (up to 10). Each one living here removes one die from Attack rolls; they are not Bastion Defenders.' },
      { name: 'Soldiers', text: 'Each lieutenant raises 100 Guards (or 20 on Riding Horses) in 7 days, at 1 GP a day per guard or horse.' },
    ],
  },
  // ---- Heroes of Faerûn ----
  {
    id: 'amethyst-dragon-den', name: 'Amethyst Dragon Den', source: 'faerun', level: 5, prereq: 'Purple Dragon Knights', space: 'vast', hirelings: 1, order: 'empower',
    options: [{ name: 'Psionic Defenses', text: '8 hours a day for 7 days: Resistance to Psychic damage for 7 days.' }],
  },
  {
    id: 'harper-hideout', name: 'Harper Hideout', source: 'faerun', level: 5, prereq: 'Harpers', space: 'roomy', hirelings: 1, order: 'empower',
    options: [{ name: 'Harper Training', text: 'Roll a die: on an even number a Harper stays 7 days; 8 hours a day with them gives proficiency in Deception, Investigation or Performance for 7 days.' }],
    passive: 'Always under Alarm, with a hidden tunnel; its magic doorway reaches farther at levels 9, 13 and 17.',
  },
  {
    id: 'red-wizard-necropolis', name: 'Red Wizard Necropolis', source: 'faerun', level: 5, prereq: 'Red Wizards; Spellcasting Focus', space: 'roomy', hirelings: 1, order: 'recruit',
    options: [{ name: 'Undead Defenders', text: 'Up to 4 Undead Bastion Defenders, room for 8. Destroyed ones come back 14 days later.' }],
    defenders: { perOrder: 4, max: 8 },
  },
  {
    id: 'zhentarim-travel-station', name: 'Zhentarim Travel Station', source: 'faerun', level: 5, prereq: 'Zhentarim', space: 'vast', hirelings: 2, order: 'research',
    options: [{ name: 'Reconnaissance', text: 'In 7 days: Advantage on WIS (Survival) checks to forage or navigate on your next journey.' }],
    passive: 'Stables four Large animals; a Long Rest here makes your next journey one pace faster.',
  },
  {
    id: 'emerald-enclave-grove', name: 'Emerald Enclave Grove', source: 'faerun', level: 9, prereq: 'Emerald Enclave', space: 'vast', hirelings: 2, order: 'recruit',
    options: [{ name: 'Creature of Nature', text: 'Roll a die: on an even number a nature creature (Awakened Shrub or Tree, Blink Dog, Centaur, Dryad, Myconid, Pixie, Satyr, Sprite, Treant, Unicorn) arrives in 7 days and counts as a Bastion Defender.' }],
    defenders: { perOrder: 1, max: 2 },
  },
  {
    id: 'noble-residence', name: "Lords' Alliance Noble Residence", source: 'faerun', level: 9, prereq: "Lords' Alliance", space: 'vast', hirelings: 1, order: 'recruit',
    options: [{ name: 'Visiting Noble', text: 'Give up the residence for 14 days and roll a die: on an even number a noble visits for 7 days and tells you where creatures you know are.' }],
    passive: 'Heroic Inspiration after a Long Rest here.',
  },
  {
    id: 'tournament-field', name: 'Order of the Gauntlet Tournament Field', source: 'faerun', level: 9, prereq: 'Order of the Gauntlet', space: 'vast', hirelings: 1, order: 'empower',
    options: [{ name: 'Hold Tournament', text: '2,000 GP in prizes; 14 days to gather contestants; your Renown with the Order rises by 1.' }],
    passive: 'Its knight removes one die from Attack rolls.',
  },
  {
    id: 'cult-archive', name: 'Cult of the Dragon Archive', source: 'faerun', level: 13, prereq: 'Cult of the Dragon', space: 'roomy', hirelings: 1, order: 'research',
    options: [{ name: 'Helpful Lore', text: 'In 7 days: what a Legend Lore spell would tell you.' }],
    passive: 'Advantage on INT (Nature or Religion) checks about dragons, Tiamat or the Cult made in the Bastion.',
    enlarge: 'Vast for 2,000 GP: two more reference books.',
  },
  // ---- Eberron: Forge of the Artificer ----
  {
    id: 'dragonmark-outpost', name: 'Dragonmark Outpost', source: 'eberron', level: 5, prereq: 'Renown 10+ with a dragonmarked house', space: 'roomy', hirelings: 1, order: 'empower',
    options: [{ name: 'House Favor', text: 'Call in a favor from the house (free again once your Renown rises).' }],
    passive: 'After a Long Rest, one extra level 2 slot for Dragonmark feat spells.',
  },
  {
    id: 'kundarak-vault', name: 'Kundarak Vault', source: 'eberron', level: 9, prereq: 'Renown 15+ with House Kundarak', space: 'cramped', hirelings: 1, order: 'trade',
    options: [{ name: 'Goods', text: 'In 7 days: buy goods up to 2,000 GP (5,000 at 13) or sell for 20% profit (50% at 13, 100% at 17).' }],
  },
  {
    id: 'navigators-helm', name: "Navigator's Helm", source: 'eberron', level: 9, space: 'cramped', hirelings: 1, order: 'empower',
    options: [{ name: 'Travel', text: 'A water vehicle Bastion travels 8 hours a day at its speed this turn (events are rolled as for Maintain).' }],
  },
  {
    id: 'orien-helm', name: 'Orien Helm', source: 'eberron', level: 9, prereq: 'Renown 15+ with House Orien', space: 'cramped', hirelings: 1, order: 'empower',
    options: [{ name: 'Travel', text: 'A lightning rail cart Bastion runs 8 hours a day at 30 mph along the conductor stones (events as for Maintain).' }],
  },
  {
    id: 'artificers-forge', name: "Artificer's Forge", source: 'eberron', level: 13, prereq: "Artisan's Tools as a Spellcasting Focus", space: 'roomy', hirelings: 2, order: 'craft',
    options: [{ name: 'Magic Item', text: 'A Common or Uncommon magic item, faster with both hirelings helping.' }],
    passive: 'Charge Refreshment: a magic item that regains charges here regains 1 more.',
  },
  {
    id: 'inquisitives-agency', name: "Inquisitive's Agency", source: 'eberron', level: 13, space: 'roomy', hirelings: 1, order: 'research',
    options: [{ name: 'Information Gathering', text: 'Where a named person within 10 miles stayed, spent money and whom they met over the last and next 7 days.' }],
  },
  {
    id: 'lyrandar-helm', name: 'Lyrandar Helm', source: 'eberron', level: 13, prereq: 'Renown 25+ with House Lyrandar', space: 'cramped', hirelings: 1, order: 'empower',
    options: [{ name: 'Travel', text: 'An airship Bastion flies 8 hours a day at its speed this turn (events as for Maintain).' }],
  },
  {
    id: 'manifest-zone', name: 'Manifest Zone', source: 'eberron', level: 13, prereq: 'Spellcasting Focus', space: 'vast', hirelings: 1, order: 'empower',
    options: [{ name: 'Manifest Charm', text: 'After 7 days, a charm tied to the plane chosen when built; it lasts until used.' }],
  },
  {
    id: 'museum', name: 'Museum', source: 'eberron', level: 13, space: 'roomy', hirelings: 1, order: 'research',
    options: [
      { name: 'Specialized Lore', text: 'In 7 days: what a Legend Lore spell would tell you.' },
      { name: 'Secrets of the Past', text: '7 days of study and a Long Rest: a 7-day charm from a treasure (Argonnessen, Ashtakala, Dhakaan, Khyber or Xen’drik).' },
    ],
    enlarge: 'Vast for 2,000 GP: two treasures, two more hirelings.',
  },
  {
    id: 'construct-forge', name: 'Construct Forge', source: 'eberron', level: 17, prereq: "Artisan's Tools as a Spellcasting Focus", space: 'vast', hirelings: 2, order: 'recruit',
    options: [{ name: 'Construct', text: 'Animated Armor 14 days/1,000 GP, Animated Broom or Flying Sword 7 days/250 GP, Rug of Smothering 21 days/2,000 GP, Helmed Horror 42 days/5,000 GP, Scarecrow 14 days/1,000 GP, Shield Guardian 63 days/25,000 GP. They count as Bastion Defenders.' }],
    defenders: { perOrder: 1, max: 99 },
  },
  // ---- Ravenloft ----
  {
    id: 'rookery', name: 'Rookery', source: 'ravenloft', level: 5, space: 'cramped', hirelings: 1, order: 'craft',
    options: [{ name: 'Mist Talisman', text: 'In 21 days: a talisman linked to a Domain of Dread you know of.' }],
    passive: 'Messenger Ravens: after a Long Rest, send a message of 25 words or fewer; the raven is back in 7 days.',
  },
  {
    id: 'seance-parlor', name: 'Séance Parlor', source: 'ravenloft', level: 5, space: 'cramped', hirelings: 1, order: 'research',
    options: [{ name: 'Fortune Telling', text: 'Gain Heroic Inspiration (once per Long Rest).' }],
    passive: 'After a Long Rest, cast Speak with Dead once without components.',
  },
  {
    id: 'ancient-altar', name: 'Ancient Altar', source: 'ravenloft', level: 9, space: 'cramped', hirelings: 1, order: 'empower',
    options: [{ name: 'Purge Haunted Facility', text: 'A 7-day rite (1,000 GP or a blood sacrifice) that lifts a haunting from one facility.' }],
    passive: 'After a Long Rest, cast Hunger of Hadar without components.',
  },
  {
    id: 'cabinet-of-curiosities', name: 'Cabinet of Curiosities', source: 'ravenloft', level: 9, space: 'cramped', hirelings: 1, order: 'trade',
    options: [{ name: 'Acquire Curios', text: 'In 28 days: 150 GP for a Common item, 600 GP for 1–2 Uncommon, 6,000 GP for 1d3 Rare, 60,000 GP for 1d4 Very Rare (with a chance of curses; the higher tiers need haunted facilities).' }],
  },
  {
    id: 'infirmary', name: 'Infirmary', source: 'ravenloft', level: 9, prereq: 'Medicine proficiency', space: 'roomy', hirelings: 2, order: 'craft',
    options: [
      { name: 'Antitoxin', text: 'Two vials in 7 days, free; 50 GP each makes them end Poisoned (lasts 28 days).' },
      { name: 'Enhanced Potion of Healing', text: 'Up to two Potions of Healing become greater ones in 14 days (greater to superior at level 13).' },
    ],
    passive: 'Triage: when Attack dice are rolled, reroll as many dice as it has hirelings.',
    enlarge: 'Vast for 2,000 GP: two more hirelings, four potions at a time.',
  },
  {
    id: 'lightning-generator', name: 'Lightning Generator', source: 'ravenloft', level: 13, space: 'roomy', hirelings: 1, order: 'empower',
    options: [{ name: 'Lightning Life', text: 'Animate Objects on one Large or Huge object for 7 days, no Concentration.' }],
    passive: 'Charm of Electromancy (take 8d6 Lightning after a Long Rest for 3 casts of Telekinesis); Raise Dead and Resurrection cost 1,000 GP less.',
  },
  {
    id: 'spirit-vault', name: 'Spirit Vault', source: 'ravenloft', level: 13, space: 'roomy', hirelings: 1, order: 'research',
    options: [{ name: 'Ask the Occult', text: 'In 7 days, roll a d6: on a 1 the work costs 6d6 Psychic damage or the hireling; otherwise you get the answers of Contact Other Plane.' }],
    passive: 'After a Long Rest, a 7-day charm: exorcism (Dispel Evil and Good or Remove Curse) or malediction (Hex or Bestow Curse). Always haunted.',
  },
  {
    id: 'liminal-space', name: 'Liminal Space', source: 'ravenloft', level: 17, space: 'vast', hirelings: 1, order: 'recruit',
    options: [
      { name: 'Dark Bargains', text: 'In 7 days: a Dark Gift feat (one at a time).' },
      { name: 'Stranger', text: '1,000 GP and 7 days, roll a die: on an even number an entity moves in (up to 3); each is a Bastion Defender and removes one Attack die.' },
    ],
    defenders: { perOrder: 1, max: 3 },
  },
  // ---- Arcana Unleashed ----
  {
    id: 'entertainment-salon', name: 'Entertainment Salon', source: 'arcanaUnleashed', level: 5, prereq: 'Bejeweled Conclave', space: 'roomy', hirelings: 2, order: 'research',
    options: [{ name: 'Learn Secrets', text: 'In 7 days: 1d4 facts about a named creature within 50 miles, and whether its CR is above, below or at your level.' }],
    passive: 'Open Pockets: roll Bastion gold gains and payments twice and take either.',
  },
  {
    id: 'geothermal-vent', name: 'Geothermal Vent', source: 'arcanaUnleashed', level: 5, prereq: 'Crucible Keepers', space: 'roomy', hirelings: 1, order: 'empower',
    options: [{ name: 'Withstand Heat', text: '8 hours a day for 7 days: for 7 days, a Reaction cuts Fire damage by 1d4 + your level.' }],
  },
  {
    id: 'morgue', name: 'Morgue', source: 'arcanaUnleashed', level: 5, prereq: 'Covenant of the Grave', space: 'cramped', hirelings: 1, order: 'research',
    options: [{ name: 'Cadaver Insights', text: 'In 7 days: each stored corpse’s cause of death and one answer, as Speak with Dead.' }],
    enlarge: 'Roomy for 2,000 GP: room for twelve corpses and one Large.',
  },
  {
    id: 'soup-kitchen', name: 'Soup Kitchen', source: 'arcanaUnleashed', level: 5, prereq: 'Sheltering Hands', space: 'roomy', hirelings: 1, order: 'recruit',
    options: [{ name: 'Kitchen Operation', text: '50 GP and 7 days: replaces a defender or hireling lost on the next event roll.' }],
    passive: 'Traveling Snacks: after a Long Rest, a Goodberry charm (7 days).',
  },
  {
    id: 'transmutation-vat', name: 'Transmutation Vat', source: 'arcanaUnleashed', level: 5, prereq: 'Bringers of Cosmic Dawn', space: 'cramped', hirelings: 1, order: 'harvest',
    options: [{ name: 'Fluid Transmutation', text: 'In 7 days: turn a Common or Uncommon potion into another.' }],
    enlarge: 'Roomy for 2,000 GP: two potions at a time.',
  },
  {
    id: 'circus-tent', name: 'Circus Tent', source: 'arcanaUnleashed', level: 9, prereq: 'Phantasmic Circus', space: 'vast', hirelings: 4, order: 'trade',
    options: [{ name: 'Performance', text: '7 days of shows: your share is 2d6 × 10 GP.' }],
  },
  {
    id: 'heist-chamber', name: 'Heist Planning Chamber', source: 'arcanaUnleashed', level: 9, prereq: 'Ninth Quill', space: 'roomy', hirelings: 1, order: 'research',
    options: [{ name: 'Reconnaissance', text: 'In 7 days: a model of a building within 50 miles; 8 hours with it gives a heist role (Advantage on one skill) for 7 days.' }],
    enlarge: 'Vast for 2,000 GP: 500 miles, two roles.',
  },
  {
    id: 'lighthouse', name: 'Lighthouse', source: 'arcanaUnleashed', level: 9, prereq: 'Seers of Sea and Sky', space: 'roomy', hirelings: 1, order: 'harvest',
    options: [{ name: 'Illuminate Treasure', text: 'Pay salvagers 100 GP; they bring back 1d4 × 100 GP.' }],
    passive: 'After a Long Rest, a Charm of Darkvision.',
  },
  {
    id: 'planar-gateway', name: 'Planar Gateway', source: 'arcanaUnleashed', level: 17, prereq: 'Horizon Weavers; a Spellcasting Focus', space: 'roomy', hirelings: 1, order: 'empower',
    options: [{ name: 'Open Gate', text: '7 days of tuning: with a 5,000 GP diamond, a gate to a plane you choose; without, a random one. It stays open 1 minute.' }],
  },
];

/** Basic facilities: no game effect, room to live and work. */
export const BASIC_FACILITIES = ['bedroom', 'dining-room', 'parlor', 'courtyard', 'kitchen', 'storage'] as const;
export type BasicFacility = (typeof BASIC_FACILITIES)[number];
