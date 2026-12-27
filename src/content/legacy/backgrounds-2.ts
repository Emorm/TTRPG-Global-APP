/**
 * 2014 backgrounds, part 2: Adventurers League (Curse of Strahd, Mulmaster, Hillsfar), Acquisitions Inc.,
 * Plane Shift (Amonkhet, Innistrad), Dragonlance, Planescape, Ravnica, Strixhaven, Wildemount and
 * Spelljammer. Adapted to the 2024 shape (three abilities, an origin feat, one tool, 50 GP option);
 * 2014 languages are dropped. All text is our own summary.
 */
import type { BackgroundDef, ChoiceDef, FeatureDef } from '../types';
import { ARTISANS_TOOLS, GAMING_SETS, MUSICAL_INSTRUMENTS } from '../srd/equipment';

const artisan = (id = 'artisans-tools'): ChoiceDef => ({
  id,
  kind: 'tool',
  count: 1,
  from: ARTISANS_TOOLS,
  label: "Artisan's Tools",
  tr: { label: 'Zanaatkâr Aletleri' },
});
const gaming = (id = 'gaming-set'): ChoiceDef => ({
  id,
  kind: 'tool',
  count: 1,
  from: GAMING_SETS,
  label: 'Gaming Set',
  tr: { label: 'Oyun Takımı' },
});
const instrument = (id = 'musical-instrument'): ChoiceDef => ({
  id,
  kind: 'tool',
  count: 1,
  from: MUSICAL_INSTRUMENTS,
  label: 'Musical Instrument',
  tr: { label: 'Müzik Aleti' },
});
const artisanOrInstrument: ChoiceDef = {
  id: 'artisan-or-instrument',
  kind: 'tool',
  count: 1,
  from: [...ARTISANS_TOOLS, ...MUSICAL_INSTRUMENTS],
  label: "Artisan's Tools or Musical Instrument",
  tr: { label: 'Zanaatkâr Aletleri veya Müzik Aleti' },
};
const artisanOrGaming: ChoiceDef = {
  id: 'artisan-or-gaming',
  kind: 'tool',
  count: 1,
  from: [...ARTISANS_TOOLS, ...GAMING_SETS],
  label: "Artisan's Tools or Gaming Set",
  tr: { label: 'Zanaatkâr Aletleri veya Oyun Takımı' },
};
const ARTISTIC_TOOLS = [
  "Calligrapher's Supplies",
  "Glassblower's Tools",
  "Jeweler's Tools",
  "Painter's Supplies",
  "Potter's Tools",
  "Weaver's Tools",
  "Woodcarver's Tools",
];

const SAME_TOOL = (what: string) => ({ name: `${what} (same as above)`, weight: 0 });
const POUCH = { name: 'Pouch', weight: 1 };
const COMMON = { name: 'Common Clothes', weight: 3 };
const TRAVELER = { name: "Traveler's Clothes", weight: 4 };
const FINE = { name: 'Fine Clothes', weight: 6 };
const INK = { name: 'Ink (1-ounce bottle)', weight: 0 };
const PEN = { name: 'Ink Pen', weight: 0 };
const UNIFORM = { name: 'School Uniform', weight: 3 };

const ADAPTED = '(2014, adapted)';

/** Ravnica: the guild spell list a spellcaster of this guild may use. */
const guildSpells = (guild: string, list: string): FeatureDef => ({
  id: `${guild.toLowerCase()}-guild-spells`,
  name: `${guild} Guild Spells`,
  level: 1,
  text: `If you have the Spellcasting or Pact Magic feature, these spells count as being on your class spell list (on every list, if you multiclass); you still have to learn or prepare them as usual. ${list}`,
});

/** Strixhaven: the 2014 Strixhaven Initiate feat and the college's expanded list. */
const strixhaven = (college: string, cantrips: string, firstLevel: string, list: string): FeatureDef => ({
  id: `${college.toLowerCase()}-initiate`,
  name: `${college} Initiate`,
  level: 1,
  text: `Your origin feat is Strixhaven Initiate (pick ${college}: two cantrips from ${cantrips}, one 1st-level spell from the ${firstLevel} list), as in 2014. If you have the Spellcasting or Pact Magic feature, the ${college} spells count as being on your class spell list (every list, if you multiclass): ${list}`,
});

export const BACKGROUNDS_2014_2: BackgroundDef[] = [
  // ---------------------------------------------------------------- Adventurers League: Curse of Strahd
  {
    id: 'black-fist-double-agent',
    name: 'Black Fist Double Agent',
    source: 'al2014',
    summary: "You inform for Phlan's occupiers while secretly feeding them lies for the old town guard. " + ADAPTED,
    abilities: ['dex', 'wis', 'cha'],
    feat: 'alert',
    skills: ['deception', 'insight'],
    tool: 'Disguise Kit',
    equipment: {
      items: [
        { name: 'Disguise Kit', weight: 3 },
        COMMON,
        { name: 'Tears of Virulence Emblem', weight: 0 },
        { name: 'Writ of Free Agency (signed by the Lord Regent)', weight: 0 },
        SAME_TOOL("Artisan's Tools or Gaming Set"),
        POUCH,
      ],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      {
        id: 'double-agent',
        name: 'Double Agent',
        level: 1,
        text: "A trusted contact in the Tears of Virulence garrison takes the secrets you pass along, and in return you are let off for small crimes in Phlan. Your Black Fist friends, for their part, can get you a meeting with the Lord Regent, the Lord Sage, Black Fist officers, or exiled nobles who sympathise with the refugees. You also gain proficiency with one kind of Artisan's Tools or Gaming Set.",
        choices: [artisanOrGaming],
      },
    ],
  },
  {
    id: 'dragon-casualty',
    name: 'Dragon Casualty',
    source: 'al2014',
    summary: 'You survived months as the green dragon Vorgansharax\'s prisoner and experiment, and it left its mark. ' + ADAPTED,
    abilities: ['str', 'con', 'wis'],
    feat: 'tough',
    skills: ['intimidation', 'survival'],
    tool: {
      id: 'former-occupation-tool',
      kind: 'tool',
      count: 1,
      from: [
        'Vehicles (Water)',
        'Vehicles (Land)',
        ...ARTISANS_TOOLS,
        ...GAMING_SETS,
        ...MUSICAL_INSTRUMENTS,
        'Herbalism Kit',
        "Thieves' Tools",
        'Forgery Kit',
        'Disguise Kit',
      ],
      label: 'Tool from your former occupation',
      tr: { label: 'Eski mesleğinin aleti' },
    },
    equipment: {
      items: [
        { name: 'Dagger', weight: 1 },
        { name: 'Tattered Rags', weight: 1 },
        { name: 'Loaf of Moldy Bread', weight: 0.5 },
        { name: "Cast-off Scale of Vorgansharax", weight: 0 },
        POUCH,
      ],
      gold: 5,
      goldInstead: 50,
    },
    features: [
      {
        id: 'dragonscarred',
        name: 'Dragonscarred',
        level: 1,
        text: "The dragon's torture left you visibly scarred (pick a cosmetic disfigurement, such as stunted wing-like membranes or patches of scales), so you are hard to disguise but famous as a survivor. Nobles, scholars, mages and anyone hunting the dragon's secrets want to hear your story or study you, which you can trade for access to people and places for you and your companions. Your scars sometimes burn and writhe, and you suspect the dragon let you go for a reason. Your tool comes from your life before: dockworker (water vehicles), merchant (artisan's tools), soldier (gaming set or land vehicles), visitor (land vehicles), entertainer (instrument), scholar or healer (alchemist's supplies or herbalism kit), criminal (thieves' tools, forgery or disguise kit), labourer (gaming set).",
      },
    ],
  },
  {
    id: 'iron-route-bandit',
    name: 'Iron Route Bandit',
    source: 'al2014',
    summary: 'A former highway robber of the Iron Route, now a horse thief for the underworld. ' + ADAPTED,
    abilities: ['dex', 'con', 'wis'],
    feat: 'alert',
    skills: ['stealth', 'animalHandling'],
    tool: gaming(),
    equipment: {
      items: [
        { name: 'Common Clothes (dark)', weight: 3 },
        { name: 'Pack Saddle', weight: 15 },
        { name: "Burglar's Pack", weight: 42 },
        POUCH,
      ],
      gold: 5,
      goldInstead: 50,
    },
    features: [
      {
        id: 'black-market-breeder',
        name: 'Black-Market Breeder',
        level: 1,
        text: 'You have a contact who buys stolen animals and vehicles, for pit fights or for getaways. They tell you what is in demand locally and pay with favours and information (the DM decides) when you deliver. You also gain proficiency with land vehicles.',
        grants: { tools: ['Vehicles (Land)'] },
      },
    ],
  },
  {
    id: 'phlan-insurgent',
    name: 'Phlan Insurgent',
    source: 'al2014',
    summary: 'You escaped the dragon\'s capture of Phlan and stayed in the wilds to fight back. ' + ADAPTED,
    abilities: ['str', 'dex', 'con'],
    feat: 'tough',
    skills: ['stealth', 'survival'],
    tool: artisan(),
    equipment: {
      items: [
        { name: 'Caltrops (bag of 20)', weight: 2 },
        { name: 'Trinket from your life before the occupation', weight: 0 },
        { name: "Healer's Kit", weight: 3 },
        { name: 'Common Clothes (dark, with cloak and hood)', weight: 3 },
        POUCH,
      ],
      gold: 5,
      goldInstead: 50,
    },
    features: [
      {
        id: 'guerilla',
        name: 'Guerilla',
        level: 1,
        text: "You know the woods, streams and caves around you, can quickly spot terrain good for hiding or ambush, and can scrounge simple single-use supplies from the land (makeshift torches, rope, scraps of cloth). Pick the trade you had before the fall (fisher, hunter, craftsperson, priest, cook, watch, servant, labourer). You also gain proficiency with land vehicles.",
        grants: { tools: ['Vehicles (Land)'] },
      },
    ],
  },
  {
    id: 'stojanow-prisoner',
    name: 'Stojanow Prisoner',
    source: 'al2014',
    summary: 'You sold secrets in occupied Phlan until the dragon\'s soldiers caught you and locked you up. ' + ADAPTED,
    abilities: ['dex', 'con', 'wis'],
    feat: 'tough',
    skills: ['deception', 'perception'],
    tool: "Thieves' Tools",
    equipment: {
      items: [{ name: 'Small Knife', weight: 0.5 }, COMMON, { name: 'Trinket from the life you stayed to defend', weight: 0 }, POUCH],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'ex-convict',
        name: 'Ex-Convict',
        level: 1,
        text: 'Prison taught you to read guards and jailers: you know which take bribes or look away. You can also hide from the authorities among the local criminals. You also gain proficiency with one Gaming Set.',
        choices: [gaming()],
      },
    ],
  },
  {
    id: 'ticklebelly-nomad',
    name: 'Ticklebelly Nomad',
    source: 'al2014',
    summary: 'You grew up in a wandering tribe of the Ticklebelly Hills that trades with the local stone giants. ' + ADAPTED,
    abilities: ['str', 'con', 'wis'],
    feat: 'healer',
    skills: ['nature', 'animalHandling'],
    tool: 'Herbalism Kit',
    equipment: {
      items: [
        { name: 'Herbalism Kit', weight: 3 },
        { name: 'Tribal Jewelry', weight: 0 },
        { name: 'Hunting Trap', weight: 25 },
        COMMON,
        POUCH,
      ],
      gold: 5,
      goldInstead: 50,
    },
    features: [
      {
        id: 'at-home-in-the-wild',
        name: 'At Home in the Wild',
        level: 1,
        text: 'In the wilderness you can always find a spot to hide, rest or recover that is safe from most natural dangers. Magical or supernatural threats, and anyone actively hunting you, may still find it with effort (DM decides), and it offers no protection against scrying, mind-reading or other non-sensory detection.',
      },
    ],
  },

  // ---------------------------------------------------------------- Adventurers League: Mulmaster
  {
    id: 'caravan-specialist',
    name: 'Caravan Specialist',
    source: 'al2014',
    summary: "You have driven wagons down every road of the Moonsea and know its inns, wells and ambush spots. " + ADAPTED,
    abilities: ['str', 'con', 'wis'],
    feat: 'alert',
    skills: ['animalHandling', 'survival'],
    tool: 'Vehicles (Land)',
    equipment: {
      items: [{ name: 'Whip', weight: 3 }, { name: 'Tent', weight: 20 }, { name: 'Regional Map', weight: 0 }, TRAVELER, POUCH],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'wagonmaster',
        name: 'Wagonmaster',
        level: 1,
        text: 'People trust your instincts and look to you when things get dangerous. You can pick out the most defensible campsite, you always know which way north is while travelling, and you remember maps and terrain well. When you are part of a caravan, your reputation brings two extra workers who are loyal to you.',
      },
    ],
  },
  {
    id: 'earthspur-miner',
    name: 'Earthspur Miner',
    source: 'al2014',
    summary: 'A luckless miner from the Earthspur Mountains, as comfortable underground as above. ' + ADAPTED,
    abilities: ['str', 'con', 'wis'],
    feat: 'tough',
    skills: ['athletics', 'survival'],
    tool: "Mason's Tools",
    equipment: {
      items: [
        { name: "Shovel or Miner's Pick", weight: 5 },
        { name: 'Block and Tackle', weight: 5 },
        { name: "Climber's Kit", weight: 12 },
        COMMON,
        POUCH,
      ],
      gold: 5,
      goldInstead: 50,
    },
    features: [
      {
        id: 'deep-miner',
        name: 'Deep Miner',
        level: 1,
        text: "You can't get lost in a cave or mine you have been through before or seen an accurate map of. In mines and natural caves you can find enough fresh water and food each day for yourself and up to five others. (2014 gave no tool; the adaptation uses Mason's Tools.)",
      },
    ],
  },
  {
    id: 'harborfolk',
    name: 'Harborfolk',
    source: 'al2014',
    summary: "You fished Mulmaster's harbour and the dockside folk still count you as one of their own. " + ADAPTED,
    abilities: ['str', 'dex', 'con'],
    feat: 'tavern-brawler',
    skills: ['athletics', 'sleightOfHand'],
    tool: gaming(),
    equipment: {
      items: [{ name: 'Fishing Tackle', weight: 4 }, SAME_TOOL('Gaming Set'), COMMON, { name: 'Rowboat', weight: 100 }, POUCH],
      gold: 5,
      goldInstead: 50,
    },
    features: [
      {
        id: 'harborfolk',
        name: 'Harborfolk',
        level: 1,
        text: "The people of Mulmaster's docks welcome you and your companions and will always share what food and shelter they have, though they may ask payment. They will even hide you from the City Watch, but not from the Hawks. You also gain proficiency with water vehicles.",
        grants: { tools: ['Vehicles (Water)'] },
      },
    ],
  },
  {
    id: 'mulmaster-aristocrat',
    name: 'Mulmaster Aristocrat',
    source: 'al2014',
    summary: "You belong to the arts-loving, scheming upper class of the City of Danger. " + ADAPTED,
    abilities: ['dex', 'int', 'cha'],
    feat: 'musician',
    skills: ['deception', 'performance'],
    tool: {
      id: 'artistic-tools',
      kind: 'tool',
      count: 1,
      from: ARTISTIC_TOOLS,
      label: "Artisan's Tools (artistic)",
      tr: { label: 'Zanaatkâr Aletleri (sanatsal)' },
    },
    equipment: {
      items: [{ name: "Artisan's Tools or Musical Instrument (one you are proficient with)", weight: 0 }, FINE, { name: 'Purse', weight: 1 }],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'highborn',
        name: 'Highborn',
        level: 1,
        text: "Everyone in Mulmaster below the aristocracy defers to you, including priests, soldiers, Hawks and Cloaks. Other nobles accept you and probably know your name, and in the right circumstances your connections can get you an audience with a Zor or Zora. You also gain proficiency with one Musical Instrument.",
        choices: [instrument()],
      },
    ],
  },
  {
    id: 'phlan-refugee',
    name: 'Phlan Refugee',
    source: 'al2014',
    summary: 'A streetwise survivor who got out of Phlan with more than the clothes on your back. ' + ADAPTED,
    abilities: ['str', 'con', 'wis'],
    feat: 'skilled',
    skills: ['insight', 'athletics'],
    tool: artisan(),
    equipment: {
      items: [SAME_TOOL("Artisan's Tools"), { name: 'Token of your old life', weight: 0 }, TRAVELER, POUCH],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      {
        id: 'phlan-survivor',
        name: 'Phlan Survivor',
        level: 1,
        text: 'Fellow refugees from Phlan and those who pity them take you in. In Mulmaster you can always find a place to sleep, recover and hide from the watch among the refugees or the Zhentarim in the slums.',
      },
    ],
  },

  // ---------------------------------------------------------------- Adventurers League: Hillsfar
  {
    id: 'cormanthor-refugee',
    name: 'Cormanthor Refugee',
    source: 'al2014',
    summary: 'You live in the hidden refugee camps of the Cormanthor Forest, sheltered by the elves of Elventree. ' + ADAPTED,
    abilities: ['str', 'con', 'wis'],
    feat: 'healer',
    skills: ['nature', 'survival'],
    tool: artisan(),
    equipment: {
      items: [{ name: 'Tent (two-person)', weight: 20 }, SAME_TOOL("Artisan's Tools"), { name: 'Holy Symbol', weight: 1 }, TRAVELER, POUCH],
      gold: 5,
      goldInstead: 50,
    },
    features: [
      {
        id: 'shelter-of-the-elven-clergy',
        name: 'Shelter of the Elven Clergy',
        level: 1,
        text: "Elventree's clerics have sworn to look after the refugees: you and your companions get free healing and care at their temples and shrines in Elventree, and they support you alone at a Poor lifestyle.",
      },
    ],
  },
  {
    id: 'gate-urchin',
    name: 'Gate Urchin',
    source: 'al2014',
    summary: 'You grew up begging, busking and pickpocketing at the great gate of Hillsfar. ' + ADAPTED,
    abilities: ['dex', 'con', 'cha'],
    feat: 'musician',
    skills: ['deception', 'sleightOfHand'],
    tool: "Thieves' Tools",
    equipment: {
      items: [
        { name: 'Battered Alms Box', weight: 1 },
        SAME_TOOL('Musical Instrument'),
        { name: 'Cast-off Military Jacket, Cap or Scarf', weight: 1 },
        COMMON,
        POUCH,
      ],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'red-plume-and-mage-guild-contacts',
        name: 'Red Plume and Mage Guild Contacts',
        level: 1,
        text: "Red Plume soldiers and Guild Mages who knew you at the gate still help you out. In and around Hillsfar they will give you food, lend you simple equipment, and let you into the low-security parts of their garrisons, halls and camps. You also gain proficiency with one Musical Instrument.",
        choices: [instrument()],
      },
    ],
  },
  {
    id: 'hillsfar-merchant',
    name: 'Hillsfar Merchant',
    source: 'al2014',
    summary: 'You come from a trading family of the City of Trade, with contacts from the Moonsea to the Sword Coast. ' + ADAPTED,
    abilities: ['int', 'wis', 'cha'],
    feat: 'skilled',
    skills: ['insight', 'persuasion'],
    tool: 'Vehicles (Land)',
    equipment: {
      items: [FINE, { name: 'Signet Ring', weight: 0 }, { name: "Letter of Introduction from your family's trading house", weight: 0 }, { name: 'Purse', weight: 1 }],
      gold: 25,
      goldInstead: 50,
    },
    features: [
      {
        id: 'factor',
        name: 'Factor',
        level: 1,
        text: "Your family lends you a loyal retainer (a commoner such as a clerk, guard or agent) who runs errands, buys things and carries messages. They won't fight, won't enter obviously dangerous places, and will quit if often endangered or mistreated; if they die, the family sends another within a few days. Alternative (Trade Contact): once per session in the Moonsea or on the Sword Coast, your family's contacts can give you local information or relay a message, even between those two regions. You also gain proficiency with water vehicles.",
        grants: { tools: ['Vehicles (Water)'] },
      },
    ],
  },
  {
    id: 'hillsfar-smuggler',
    name: 'Hillsfar Smuggler',
    source: 'al2014',
    summary: 'You moved untaxed goods or banned non-humans through Hillsfar by secret routes. ' + ADAPTED,
    abilities: ['dex', 'int', 'wis'],
    feat: 'alert',
    skills: ['perception', 'stealth'],
    tool: 'Forgery Kit',
    equipment: {
      items: [{ name: 'Forgery Kit', weight: 5 }, COMMON, POUCH],
      gold: 5,
      goldInstead: 50,
    },
    features: [
      {
        id: 'secret-passage',
        name: 'Secret Passage',
        level: 1,
        text: "Your smuggling contacts can sneak you and your companions into or out of Hillsfar with no questions and no trouble from the Red Plumes. It is a favour, so the DM decides whether and when they can manage it, and you may end up owing the Rogues' Guild a favour or paying bribes.",
      },
    ],
  },
  {
    id: 'secret-identity',
    name: 'Secret Identity',
    source: 'al2014',
    summary: 'A non-human living in human-only Hillsfar behind forged papers and a disguise. ' + ADAPTED,
    abilities: ['dex', 'int', 'cha'],
    feat: 'alert',
    skills: ['deception', 'stealth'],
    tool: 'Disguise Kit',
    equipment: {
      items: [{ name: 'Disguise Kit', weight: 3 }, { name: 'Forgery Kit', weight: 5 }, COMMON, { name: 'Belt Pouch', weight: 1 }],
      gold: 5,
      goldInstead: 50,
    },
    features: [
      {
        id: 'secret-identity',
        name: 'Secret Identity',
        level: 1,
        text: "You keep a false identity that hides your true species and explains why you are in Hillsfar. You can also forge documents, from official papers to personal letters, if you have seen an example of that kind of document or that person's handwriting. You also gain proficiency with the Forgery Kit.",
        grants: { tools: ['Forgery Kit'] },
      },
    ],
  },
  {
    id: 'shade-fanatic',
    name: 'Shade Fanatic',
    source: 'al2014',
    summary: 'You stay loyal to fallen Netheril and the City of Shade, and seek out other loyalists. ' + ADAPTED,
    abilities: ['con', 'int', 'cha'],
    feat: 'magic-initiate-wizard',
    skills: ['deception', 'intimidation'],
    tool: 'Forgery Kit',
    equipment: {
      items: [
        { name: 'Forgery Kit', weight: 5 },
        { name: 'Sealed Transparent Cylinder of Shadow', weight: 0 },
        { name: 'Signet Ring', weight: 0 },
        FINE,
      ],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      {
        id: 'secret-society',
        name: 'Secret Society',
        level: 1,
        text: 'You share secret signals with other Shade loyalists. In any village or city you can find a contact who tells you who would hinder your goals and who would help, simply because they also want the Shade Enclave restored.',
      },
    ],
  },
  {
    id: 'trade-sheriff',
    name: 'Trade Sheriff',
    source: 'al2014',
    summary: "You keep Hillsfar's trade routes clear of bandits, as much investigator as lawman. " + ADAPTED,
    abilities: ['str', 'int', 'wis'],
    feat: 'alert',
    skills: ['investigation', 'persuasion'],
    tool: "Thieves' Tools",
    equipment: {
      items: [{ name: "Thieves' Tools", weight: 1 }, { name: 'Gray Cloak', weight: 1 }, { name: "Sheriff's Insignia", weight: 0 }, FINE],
      gold: 17,
      goldInstead: 50,
    },
    features: [
      {
        id: 'investigative-services',
        name: 'Investigative Services',
        level: 1,
        text: 'Your rank lets you enter crime scenes and borrow equipment or horses for a while. In any town or village around Hillsfar you can find a contact who passes on local rumours to help you stop those who disrupt trade (sometimes for a small bribe of a few silver).',
      },
    ],
  },

  // ---------------------------------------------------------------- Acquisitions Incorporated
  {
    id: 'celebrity-adventurers-scion',
    name: "Celebrity Adventurer's Scion",
    source: 'aiAcq2014',
    summary: 'The child of a famous adventurer: you got the name, not the money, and everyone expects greatness. ' + ADAPTED,
    abilities: ['dex', 'wis', 'cha'],
    feat: 'lucky',
    skills: ['perception', 'performance'],
    tool: 'Disguise Kit',
    equipment: {
      items: [{ name: 'Disguise Kit', weight: 3 }, FINE, { name: 'Belt Pouch', weight: 1 }],
      gold: 30,
      goldInstead: 50,
    },
    features: [
      {
        id: 'name-dropping',
        name: 'Name Dropping',
        level: 1,
        text: 'You have met many powerful people, and some may remember you; at the DM\'s discretion you can get small favours from important figures. Common folk treat you with respect, and your family stories can earn you a free meal or a bed.',
      },
    ],
  },
  {
    id: 'failed-merchant',
    name: 'Failed Merchant',
    source: 'aiAcq2014',
    summary: 'Your business went under, but you kept the lessons and the contacts. ' + ADAPTED,
    abilities: ['int', 'wis', 'cha'],
    feat: 'crafter',
    skills: ['investigation', 'persuasion'],
    tool: artisan(),
    equipment: {
      items: [SAME_TOOL("Artisan's Tools"), { name: "Merchant's Scale", weight: 3 }, FINE, { name: 'Belt Pouch', weight: 1 }],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'supply-chain',
        name: 'Supply Chain',
        level: 1,
        text: 'You still know wholesalers, suppliers and other merchants, and you can ask them when you are looking for an item or for information.',
      },
    ],
  },
  {
    id: 'gambler',
    name: 'Gambler',
    source: 'aiAcq2014',
    summary: 'Sometimes up, sometimes down, always ready to take a bet. ' + ADAPTED,
    abilities: ['dex', 'wis', 'cha'],
    feat: 'lucky',
    skills: ['deception', 'insight'],
    tool: gaming(),
    equipment: {
      items: [SAME_TOOL('Gaming Set'), { name: 'Lucky Charm', weight: 0 }, FINE, { name: 'Belt Pouch', weight: 1 }],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      {
        id: 'never-tell-me-the-odds',
        name: 'Never Tell Me the Odds',
        level: 1,
        text: 'You live by odds. During downtime involving games of chance, or when weighing up plans, the DM tells you which option is likely best and which offers look too good to be true.',
      },
    ],
  },
  {
    id: 'plaintiff',
    name: 'Plaintiff',
    source: 'aiAcq2014',
    summary: 'Acquisitions Inc. nearly killed you in an accident, then hired you before the court could rule. ' + ADAPTED,
    abilities: ['con', 'wis', 'cha'],
    feat: 'tough',
    skills: ['medicine', 'persuasion'],
    tool: artisan(),
    equipment: {
      items: [SAME_TOOL("Artisan's Tools"), FINE],
      gold: 20,
      goldInstead: 50,
    },
    features: [
      {
        id: 'legalese',
        name: 'Legalese',
        level: 1,
        text: 'You know your local legal system inside out. Even when the law is against you, a barrage of Latin-sounding legal jargon can convince ordinary people you know what you are talking about, which may help you intimidate or deceive them into favours.',
      },
    ],
  },
  {
    id: 'rival-intern',
    name: 'Rival Intern',
    source: 'aiAcq2014',
    summary: 'You interned at a competitor of Acquisitions Inc. and now bring what you learned to the best. ' + ADAPTED,
    abilities: ['dex', 'int', 'wis'],
    feat: 'skilled',
    skills: ['history', 'investigation'],
    tool: artisan(),
    equipment: {
      items: [SAME_TOOL("Artisan's Tools"), { name: 'Ledger from your old employer (holds one useful secret)', weight: 3 }, FINE, { name: 'Belt Pouch', weight: 1 }],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'inside-informant',
        name: 'Inside Informant',
        level: 1,
        text: 'You still have contacts at your former employer and the groups it dealt with, and can get information from them at the DM\'s discretion.',
      },
    ],
  },

  // ---------------------------------------------------------------- Plane Shift: Amonkhet, Innistrad
  {
    id: 'dissenter',
    name: 'Dissenter',
    source: 'planeShift2014',
    summary: "An initiate of Naktamun who refuses the god-ordained path of the trials; built on the Initiate. " + ADAPTED,
    abilities: ['str', 'dex', 'con'],
    feat: 'alert',
    skills: ['athletics', 'intimidation'],
    tool: gaming(),
    equipment: {
      items: [
        { name: 'Simple Puzzle Box', weight: 1 },
        { name: 'Scroll of the Teachings of the Five Gods', weight: 0 },
        SAME_TOOL('Gaming Set'),
        COMMON,
        POUCH,
      ],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      {
        id: 'shelter-of-dissenters',
        name: 'Shelter of Dissenters',
        level: 1,
        text: "Dissenters survive by helping each other. Whether you hide in the city or are cast into the desert, other dissenters give you a place to hide, rest or recover and shield you from those hunting you, possibly at the risk of their own lives. (2014: a known dissenter loses the Initiate's or Vizier's feature and gains this one; this entry uses the Initiate's proficiencies.) You also gain proficiency with land vehicles.",
        grants: { tools: ['Vehicles (Land)'] },
      },
    ],
  },
  {
    id: 'initiate',
    name: 'Initiate',
    source: 'planeShift2014',
    summary: 'You train in Naktamun for the five trials of the gods that decide your place in the afterlife. ' + ADAPTED,
    abilities: ['str', 'dex', 'con'],
    feat: 'savage-attacker',
    skills: ['athletics', 'intimidation'],
    tool: gaming(),
    equipment: {
      items: [
        { name: 'Simple Puzzle Box', weight: 1 },
        { name: 'Scroll of the Teachings of the Five Gods', weight: 0 },
        SAME_TOOL('Gaming Set'),
        COMMON,
        POUCH,
      ],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      {
        id: 'trial-of-the-five-gods',
        name: 'Trial of the Five Gods',
        level: 1,
        text: "While you prepare for and take the trials you always have access to training, and anointed mummies under the viziers' supervision give you comfortable lodging and regular meals. This lasts only as long as you keep Naktamun's norms (train, obey the gods and their viziers); break them and you may be treated as a dissenter. You start with any cartouches you have already earned. You also gain proficiency with land vehicles.",
        grants: { tools: ['Vehicles (Land)'] },
      },
    ],
  },
  {
    id: 'vizier',
    name: 'Vizier',
    source: 'planeShift2014',
    summary: 'You serve one of the five gods of Amonkhet as a voice of their will and a teacher of initiates. ' + ADAPTED,
    abilities: ['int', 'wis', 'cha'],
    feat: 'magic-initiate-cleric',
    skills: ['history', 'religion'],
    tool: artisan(),
    equipment: {
      items: [
        { name: "Artisan's Tools or Musical Instrument (one you are proficient with)", weight: 0 },
        { name: "Scroll of your God's Teachings", weight: 0 },
        { name: "Vizier's Cartouche", weight: 0 },
        FINE,
        POUCH,
      ],
      gold: 25,
      goldInstead: 50,
    },
    features: [
      {
        id: 'voice-of-authority',
        name: 'Voice of Authority',
        level: 1,
        text: 'You speak, in principle, for your god. Initiates must defer to you and obey your commands, and you may be tasked with training them. Abuse this authority and your god may punish you personally. You also gain proficiency with one Musical Instrument.',
        choices: [instrument()],
      },
    ],
  },
  {
    id: 'inquisitor',
    name: 'Inquisitor',
    source: 'planeShift2014',
    summary: "An investigator of Innistrad's church who hunts heresy and the horrors of the night. " + ADAPTED,
    abilities: ['str', 'int', 'wis'],
    feat: 'alert',
    skills: ['investigation', 'religion'],
    tool: "Thieves' Tools",
    equipment: {
      items: [{ name: 'Holy Symbol', weight: 1 }, TRAVELER, POUCH],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      {
        id: 'legal-authority',
        name: 'Legal Authority',
        level: 1,
        text: 'The church empowers you to arrest criminals and, where no other authority is present, to judge and sentence them. Misuse this power and your superiors may take it away. You also gain proficiency with one kind of Artisan\'s Tools.',
        choices: [artisan('inquisitor-artisans-tools')],
      },
    ],
  },

  // ---------------------------------------------------------------- Dragonlance
  {
    id: 'knight-of-solamnia',
    name: 'Knight of Solamnia',
    source: 'dsdq2014',
    summary: 'A warrior of the Knights of Solamnia, bound by a strict code of honour. Dragonlance campaigns. ' + ADAPTED,
    abilities: ['str', 'con', 'wis'],
    feat: 'squire-of-solamnia',
    skills: ['athletics', 'survival'],
    tool: 'Vehicles (Land)',
    equipment: {
      items: [{ name: 'Insignia of Rank', weight: 0 }, { name: 'Playing Cards', weight: 0 }, COMMON, POUCH],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'knightly-hospitality',
        name: 'Knightly Hospitality',
        level: 1,
        text: "Your origin feat is Squire of Solamnia, as in 2014. The knights give you free modest lodging and food at their fortresses and camps. (2014 gave no tool; the adaptation uses land vehicles.)",
      },
    ],
  },
  {
    id: 'mage-of-high-sorcery',
    name: 'Mage of High Sorcery',
    source: 'dsdq2014',
    summary: 'You trained with the Mages of High Sorcery of Krynn but have yet to face their Test. Dragonlance campaigns. ' + ADAPTED,
    abilities: ['con', 'int', 'cha'],
    feat: 'initiate-of-high-sorcery',
    skills: ['arcana', 'history'],
    tool: "Calligrapher's Supplies",
    equipment: {
      items: [{ name: 'Ink (1-ounce bottle, colored)', weight: 0 }, PEN, COMMON, POUCH],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'initiate-of-high-sorcery',
        name: 'Initiate of High Sorcery',
        level: 1,
        text: "Your origin feat is Initiate of High Sorcery, as in 2014. The Mages give you free modest lodging and food at any occupied Tower of High Sorcery, and one night's stay with any member. (2014 gave no tool; the adaptation uses Calligrapher's Supplies.)",
      },
    ],
  },

  // ---------------------------------------------------------------- Planescape
  {
    id: 'gate-warden',
    name: 'Gate Warden',
    source: 'psk2014',
    summary: 'You lived beside a portal or in a gate-town, at ease with celestials, fiends and stranger neighbours. Planescape campaigns. ' + ADAPTED,
    abilities: ['con', 'wis', 'cha'],
    feat: 'scion-of-the-outer-planes',
    skills: ['persuasion', 'survival'],
    tool: "Thieves' Tools",
    equipment: {
      items: [{ name: 'Ring of Keys to unknown locks', weight: 1 }, { name: 'Blank Book', weight: 5 }, PEN, INK, TRAVELER, POUCH],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'planar-infusion',
        name: 'Planar Infusion',
        level: 1,
        text: "Your origin feat is Scion of the Outer Planes, as in 2014. You also know where to get free modest lodging and food in the town you grew up in. (2014 gave no tool; the adaptation uses Thieves' Tools.)",
      },
    ],
  },
  {
    id: 'planar-philosopher',
    name: 'Planar Philosopher',
    source: 'psk2014',
    summary: 'You follow a philosophy about the nature of the multiverse, perhaps as a member of a faction of Sigil. Planescape campaigns. ' + ADAPTED,
    abilities: ['int', 'wis', 'cha'],
    feat: 'scion-of-the-outer-planes',
    skills: ['arcana', 'insight'],
    tool: "Calligrapher's Supplies",
    equipment: {
      items: [
        { name: 'Portal Key', weight: 0 },
        { name: 'Manifesto of your philosophy', weight: 1 },
        { name: "Common Clothes (in your faction's style)", weight: 3 },
        POUCH,
      ],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'conviction',
        name: 'Conviction',
        level: 1,
        text: "Your origin feat is Scion of the Outer Planes, as in 2014. Members of your faction give you free modest lodging and food at their holdings and homes. The second skill was your faction's (Athar Religion, Bleak Cabal Insight, Doomguard Nature, Fated Intimidation, Fraternity of Order History, Hands of Havoc Stealth, Harmonium Perception, Heralds of Dust Medicine, Mercykillers Survival, Mind's Eye Persuasion, Society of Sensation Performance, Transcendent Order Athletics) or any skill; Insight is the default here. (2014 gave no tool; the adaptation uses Calligrapher's Supplies.)",
      },
    ],
  },

  // ---------------------------------------------------------------- Ravnica
  {
    id: 'azorius-functionary',
    name: 'Azorius Functionary',
    source: 'ggr2014',
    summary: "A member of the Azorius Senate, which writes and enforces Ravnica's laws. " + ADAPTED,
    abilities: ['int', 'wis', 'cha'],
    feat: 'alert',
    skills: ['insight', 'intimidation'],
    tool: "Calligrapher's Supplies",
    equipment: {
      items: [
        { name: 'Azorius Insignia', weight: 0 },
        { name: 'Scroll with the text of a law that matters to you', weight: 0 },
        { name: 'Ink (1-ounce bottle, blue)', weight: 0 },
        PEN,
        FINE,
        POUCH,
      ],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'legal-authority',
        name: 'Legal Authority',
        level: 1,
        text: "You may enforce Ravnica's laws. People behave around you, avoid your notice and assume you belong wherever you are, and showing your insignia gets you an audience with anyone (though hardened lawbreakers may react badly). Abusing this can get you disciplined or stripped of your post. (2014 gave no tool; the adaptation uses Calligrapher's Supplies.)",
      },
      guildSpells(
        'Azorius',
        'Cantrips: Friends, Message. 1st: Command, Ensnaring Strike. 2nd: Arcane Lock, Calm Emotions, Hold Person. 3rd: Clairvoyance, Counterspell. 4th: Compulsion, Divination. 5th: Dominate Person.',
      ),
    ],
  },
  {
    id: 'boros-legionnaire',
    name: 'Boros Legionnaire',
    source: 'ggr2014',
    summary: 'A soldier of the angel-led Boros Legion, sworn to justice. ' + ADAPTED,
    abilities: ['str', 'con', 'cha'],
    feat: 'savage-attacker',
    skills: ['athletics', 'intimidation'],
    tool: gaming(),
    equipment: {
      items: [
        { name: 'Boros Insignia', weight: 0 },
        { name: "Feather from an Angel's Wing", weight: 0 },
        { name: 'Scrap of a Boros Banner', weight: 0 },
        COMMON,
        POUCH,
      ],
      gold: 2,
      goldInstead: 50,
    },
    features: [
      {
        id: 'legion-station',
        name: 'Legion Station',
        level: 1,
        text: 'You hold a place in the Legion: you can borrow simple equipment, enter any Boros garrison to rest safely and be seen by medics, and earn 1 GP a week, which with free garrison lodging covers a Poor lifestyle.',
      },
      guildSpells(
        'Boros',
        'Cantrips: Fire Bolt, Sacred Flame. 1st: Guiding Bolt, Heroism. 2nd: Aid, Scorching Ray. 3rd: Beacon of Hope, Blinding Smite. 4th: Death Ward, Wall of Fire. 5th: Flame Strike.',
      ),
    ],
  },
  {
    id: 'dimir-operative',
    name: 'Dimir Operative',
    source: 'ggr2014',
    summary: 'A spy of House Dimir posing as a member of another guild. ' + ADAPTED,
    abilities: ['dex', 'int', 'cha'],
    feat: 'alert',
    skills: ['deception', 'stealth'],
    tool: 'Disguise Kit',
    equipment: {
      items: [
        { name: 'Dimir Insignia', weight: 0 },
        { name: 'Small Knife', quantity: 3, weight: 0.5 },
        { name: 'Common Clothes (dark)', weight: 3 },
        { name: "Starting equipment of your cover guild's background", weight: 0 },
      ],
      gold: 0,
      goldInstead: 50,
    },
    features: [
      {
        id: 'false-identity',
        name: 'False Identity',
        level: 1,
        text: 'You keep a second identity as a member of another guild, complete with papers, acquaintances and disguises, and most of your contacts come from there. Whenever you like you can drop it and vanish into the guildless crowds. Work out with your DM why you infiltrated that guild. You also get that guild background\'s starting equipment.',
      },
      guildSpells(
        'Dimir',
        'Cantrips: Encode Thoughts, Mage Hand. 1st: Disguise Self, Sleep. 2nd: Detect Thoughts, Pass without Trace. 3rd: Gaseous Form, Meld into Stone, Nondetection. 4th: Arcane Eye, Freedom of Movement. 5th: Modify Memory.',
      ),
    ],
  },
  {
    id: 'golgari-agent',
    name: 'Golgari Agent',
    source: 'ggr2014',
    summary: 'A member of the Golgari Swarm, at home in the undercity and the cycle of rot and growth. ' + ADAPTED,
    abilities: ['con', 'int', 'wis'],
    feat: 'magic-initiate-druid',
    skills: ['nature', 'survival'],
    tool: "Poisoner's Kit",
    equipment: {
      items: [{ name: 'Golgari Insignia', weight: 0 }, { name: "Poisoner's Kit", weight: 2 }, { name: 'Pet Beetle or Spider', weight: 0 }, COMMON, POUCH],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'undercity-paths',
        name: 'Undercity Paths',
        level: 1,
        text: 'You know hidden tunnels beneath the city. Outside combat, you and companions you guide can travel between any two places in the city at twice your normal pace, though the undercity has its own dangers.',
      },
      guildSpells(
        'Golgari',
        'Cantrips: Dancing Lights, Spare the Dying. 1st: Entangle, Ray of Sickness. 2nd: Protection from Poison, Ray of Enfeeblement, Spider Climb. 3rd: Animate Dead, Plant Growth. 4th: Giant Insect, Grasping Vine. 5th: Cloudkill, Insect Plague.',
      ),
    ],
  },
  {
    id: 'gruul-anarch',
    name: 'Gruul Anarch',
    source: 'ggr2014',
    summary: 'A member of a Gruul clan, clinging to the wild Old Ways against civilisation. ' + ADAPTED,
    abilities: ['str', 'con', 'wis'],
    feat: 'tough',
    skills: ['animalHandling', 'athletics'],
    tool: 'Herbalism Kit',
    equipment: {
      items: [
        { name: 'Gruul Insignia', weight: 0 },
        { name: 'Hunting Trap', weight: 25 },
        { name: 'Herbalism Kit', weight: 3 },
        { name: 'Boar Skull', weight: 1 },
        { name: 'Beast-Hide Cloak', weight: 4 },
        TRAVELER,
        POUCH,
      ],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'rubblebelt-refuge',
        name: 'Rubblebelt Refuge',
        level: 1,
        text: 'You know the ruined districts, wild parks and rubblebelts that city folk avoid. There you can find a place for you and your allies to hide or rest, and food and fresh water each day for yourself and up to five others.',
      },
      guildSpells(
        'Gruul',
        'Cantrips: Fire Bolt, Produce Flame. 1st: Compelled Duel, Speak with Animals, Thunderwave. 2nd: Beast Sense, Shatter. 3rd: Conjure Animals, Conjure Barrage. 4th: Dominate Beast, Stoneskin. 5th: Destructive Wave.',
      ),
    ],
  },
  {
    id: 'izzet-engineer',
    name: 'Izzet Engineer',
    source: 'ggr2014',
    summary: 'A brilliant, restless member of the Izzet League of inventors and builders. ' + ADAPTED,
    abilities: ['dex', 'con', 'int'],
    feat: 'crafter',
    skills: ['arcana', 'investigation'],
    tool: artisan(),
    equipment: {
      items: [
        { name: 'Izzet Insignia', weight: 0 },
        SAME_TOOL("Artisan's Tools"),
        { name: 'Remains of a Failed Experiment', weight: 1 },
        { name: 'Hammer', weight: 3 },
        { name: 'Block and Tackle', weight: 5 },
        COMMON,
        POUCH,
      ],
      gold: 5,
      goldInstead: 50,
    },
    features: [
      {
        id: 'urban-infrastructure',
        name: 'Urban Infrastructure',
        level: 1,
        text: "You understand how buildings are put together, including what is behind the walls, and can track down the plans of a specific building to learn its entrances, weak points or hidden spaces. Access isn't unlimited, and the guild won't protect you if using the information breaks the law.",
      },
      guildSpells(
        'Izzet',
        "Cantrips: Produce Flame, Shocking Grasp. 1st: Chaos Bolt, Create or Destroy Water, Unseen Servant. 2nd: Heat Metal, Rope Trick. 3rd: Call Lightning, Elemental Weapon, Glyph of Warding. 4th: Conjure Minor Elementals, Divination, Otiluke's Resilient Sphere. 5th: Animate Objects, Conjure Elemental.",
      ),
    ],
  },
  {
    id: 'orzhov-representative',
    name: 'Orzhov Representative',
    source: 'ggr2014',
    summary: 'A junior member of the Orzhov Syndicate, the church-bank where debts outlive death. ' + ADAPTED,
    abilities: ['int', 'wis', 'cha'],
    feat: 'skilled',
    skills: ['intimidation', 'religion'],
    tool: "Jeweler's Tools",
    equipment: {
      items: [
        { name: 'Orzhov Insignia', weight: 0 },
        { name: 'Foot-long Chain of Ten Gold Coins', weight: 0.2 },
        { name: 'Vestments', weight: 4 },
        FINE,
        POUCH,
      ],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'leverage',
        name: 'Leverage',
        level: 1,
        text: "You can lean on people below you in the guild for help: carrying a message, a free carriage ride, cleaning up a mess. The DM decides what is reasonable and who is available, and your reach grows with your rank. (2014 gave no tool; the adaptation uses Jeweler's Tools. Your pouch held one 10-zino platinum coin, shown here as 10 GP.)",
      },
      guildSpells(
        'Orzhov',
        "Cantrips: Friends, Guidance. 1st: Command, Illusory Script. 2nd: Enthrall, Ray of Enfeeblement, Zone of Truth. 3rd: Bestow Curse, Speak with Dead, Spirit Guardians. 4th: Blight, Death Ward, Leomund's Secret Chest. 5th: Geas.",
      ),
    ],
  },
  {
    id: 'rakdos-cultist',
    name: 'Rakdos Cultist',
    source: 'ggr2014',
    summary: 'A performer of the Cult of Rakdos, putting on bloody shows for the demon lord. ' + ADAPTED,
    abilities: ['dex', 'con', 'cha'],
    feat: 'musician',
    skills: ['acrobatics', 'performance'],
    tool: instrument(),
    equipment: {
      items: [
        { name: 'Rakdos Insignia', weight: 0 },
        SAME_TOOL('Musical Instrument'),
        { name: 'Costume', weight: 4 },
        { name: 'Hooded Lantern (wrought iron)', weight: 2 },
        { name: 'Spiked Chain (10 feet)', weight: 10 },
        { name: 'Tinderbox', weight: 1 },
        { name: 'Torch', quantity: 10, weight: 1 },
        COMMON,
        POUCH,
        { name: 'Bottle of Sweet Red Juice', weight: 2 },
      ],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'fearsome-reputation',
        name: 'Fearsome Reputation',
        level: 1,
        text: 'People recognise you as a Rakdos cultist and avoid provoking you. You get away with petty crimes (skipping a bill, breaking a shop door) as long as no officer of the law sees it; most people are too scared to report you. Pick your performance style: spikewheel acrobat, satirist, fire juggler, puppeteer, pain artist, noise musician, nightmare clown or master of ceremonies.',
      },
      guildSpells(
        'Rakdos',
        'Cantrips: Fire Bolt, Vicious Mockery. 1st: Burning Hands, Dissonant Whispers, Hellish Rebuke. 2nd: Crown of Madness, Enthrall, Flaming Sphere. 3rd: Fear, Haste. 4th: Confusion, Wall of Fire. 5th: Dominate Person.',
      ),
    ],
  },
  {
    id: 'selesnya-initiate',
    name: 'Selesnya Initiate',
    source: 'ggr2014',
    summary: 'A member of the Selesnya Conclave, a close-knit community devoted to nature and harmony. ' + ADAPTED,
    abilities: ['con', 'wis', 'cha'],
    feat: 'healer',
    skills: ['nature', 'persuasion'],
    tool: artisanOrInstrument,
    equipment: {
      items: [{ name: 'Selesnya Insignia', weight: 0 }, { name: "Healer's Kit", weight: 3 }, { name: 'Robe', weight: 4 }, COMMON, POUCH],
      gold: 5,
      goldInstead: 50,
    },
    features: [
      {
        id: 'conclaves-shelter',
        name: "Conclave's Shelter",
        level: 1,
        text: 'You and your companions can hide or rest in any Selesnya enclave unless you have shown yourselves dangerous; its members shield you from the law and other pursuers, though not at the cost of their lives. You also get free healing and care there, but must supply any costly spell components.',
      },
      guildSpells(
        'Selesnya',
        'Cantrips: Druidcraft, Friends. 1st: Aid, Animal Friendship, Charm Person. 2nd: Animal Messenger, Calm Emotions, Warding Bond. 3rd: Plant Growth, Speak with Plants. 4th: Aura of Life, Conjure Minor Elementals. 5th: Awaken, Commune with Nature.',
      ),
    ],
  },
  {
    id: 'simic-scientist',
    name: 'Simic Scientist',
    source: 'ggr2014',
    summary: 'A researcher of the Simic Combine, improving life through biomancy. ' + ADAPTED,
    abilities: ['con', 'int', 'wis'],
    feat: 'magic-initiate-druid',
    skills: ['arcana', 'medicine'],
    tool: "Alchemist's Supplies",
    equipment: {
      items: [
        { name: 'Simic Insignia', weight: 0 },
        COMMON,
        { name: 'Book of Research Notes', weight: 5 },
        PEN,
        { name: 'Ink (1-ounce bottle, squid ink)', weight: 0 },
        { name: 'Oil (flask, blubber)', weight: 1 },
        { name: 'Acid (vial)', weight: 1 },
        { name: 'Vial of Fish Scales', weight: 0 },
        { name: 'Vial of Seaweed', weight: 0 },
        { name: 'Vial of Jellyfish Stingers', weight: 0 },
        { name: 'Glass Bottle of Unidentified Slime', weight: 2 },
        POUCH,
      ],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'researcher',
        name: 'Researcher',
        level: 1,
        text: "When you try to learn or recall a magical or scientific fact you don't know, you know where and from whom to get it: usually a Simic lab, sometimes an Izzet facility, a library, a university or a scholar. Getting it may take bribes or favours, and the DM may rule some knowledge out of reach. Pick your clade or project (Hull, Fin, Gyre, Guardian, Crypsis or independent). (2014 gave no tool; the adaptation uses Alchemist's Supplies.)",
      },
      guildSpells(
        'Simic',
        'Cantrips: Acid Splash, Druidcraft. 1st: Detect Poison and Disease, Expeditious Retreat, Jump. 2nd: Alter Self, Enhance Ability, Enlarge/Reduce. 3rd: Gaseous Form, Water Breathing, Wind Wall. 4th: Freedom of Movement, Polymorph. 5th: Creation.',
      ),
    ],
  },

  // ---------------------------------------------------------------- Strixhaven
  {
    id: 'lorehold-student',
    name: 'Lorehold Student',
    source: 'scc2014',
    summary: 'You prepared to study history and the magic of the past at Lorehold College. ' + ADAPTED,
    abilities: ['int', 'wis', 'cha'],
    feat: 'strixhaven-initiate',
    skills: ['history', 'religion'],
    tool: "Cartographer's Tools",
    equipment: {
      items: [
        INK,
        PEN,
        { name: 'Hammer', weight: 3 },
        { name: 'Hooded Lantern', weight: 2 },
        { name: 'Tinderbox', weight: 1 },
        { name: 'Tome of History', weight: 5 },
        UNIFORM,
        POUCH,
      ],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      strixhaven(
        'Lorehold',
        'Light, Sacred Flame and Thaumaturgy',
        'Cleric or Wizard',
        "Comprehend Languages, Identify (1st); Borrowed Knowledge, Locate Object (2nd); Speak with Dead, Spirit Guardians (3rd); Arcane Eye, Stone Shape (4th); Flame Strike, Legend Lore (5th). (2014 gave no tool; the adaptation uses Cartographer's Tools.)",
      ),
    ],
  },
  {
    id: 'prismari-student',
    name: 'Prismari Student',
    source: 'scc2014',
    summary: 'An artist who prepared to fuse art and elemental magic at Prismari College. ' + ADAPTED,
    abilities: ['dex', 'con', 'cha'],
    feat: 'strixhaven-initiate',
    skills: ['acrobatics', 'performance'],
    tool: artisanOrInstrument,
    equipment: {
      items: [INK, PEN, SAME_TOOL("Artisan's Tools or Musical Instrument"), UNIFORM, POUCH],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      strixhaven(
        'Prismari',
        'Fire Bolt, Prestidigitation and Ray of Frost',
        'Bard or Sorcerer',
        'Chromatic Orb, Thunderwave (1st); Flaming Sphere, Kinetic Jaunt (2nd); Haste, Water Walk (3rd); Freedom of Movement, Wall of Fire (4th); Cone of Cold, Conjure Elemental (5th).',
      ),
    ],
  },
  {
    id: 'quandrix-student',
    name: 'Quandrix Student',
    source: 'scc2014',
    summary: 'You worked through years of Quandrix math problems, fascinated by the patterns of nature. ' + ADAPTED,
    abilities: ['dex', 'int', 'wis'],
    feat: 'strixhaven-initiate',
    skills: ['arcana', 'nature'],
    tool: artisan(),
    equipment: {
      items: [INK, PEN, { name: 'Abacus', weight: 2 }, { name: 'Book of Arcane Theory', weight: 5 }, UNIFORM, POUCH],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      strixhaven(
        'Quandrix',
        'Druidcraft, Guidance and Mage Hand',
        'Druid or Wizard',
        'Entangle, Guiding Bolt (1st); Enlarge/Reduce, Vortex Warp (2nd); Aura of Vitality, Haste (3rd); Control Water, Freedom of Movement (4th); Circle of Power, Passwall (5th).',
      ),
    ],
  },
  {
    id: 'silverquill-student',
    name: 'Silverquill Student',
    source: 'scc2014',
    summary: 'You honed your writing and speech for Silverquill College, where words are power. ' + ADAPTED,
    abilities: ['int', 'wis', 'cha'],
    feat: 'strixhaven-initiate',
    skills: ['intimidation', 'persuasion'],
    tool: "Calligrapher's Supplies",
    equipment: {
      items: [INK, PEN, { name: 'Book of Poetry', weight: 5 }, UNIFORM, POUCH],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      strixhaven(
        'Silverquill',
        'Sacred Flame, Thaumaturgy and Vicious Mockery',
        'Bard or Cleric',
        "Dissonant Whispers, Silvery Barbs (1st); Calm Emotions, Darkness (2nd); Beacon of Hope, Daylight (3rd); Compulsion, Confusion (4th); Dominate Person, Rary's Telepathic Bond (5th). (2014 gave no tool; the adaptation uses Calligrapher's Supplies.)",
      ),
    ],
  },
  {
    id: 'witherbloom-student',
    name: 'Witherbloom Student',
    source: 'scc2014',
    summary: 'You grew up brewing potions in hopes of studying life and death at Witherbloom College. ' + ADAPTED,
    abilities: ['con', 'int', 'wis'],
    feat: 'strixhaven-initiate',
    skills: ['nature', 'survival'],
    tool: 'Herbalism Kit',
    equipment: {
      items: [INK, PEN, { name: 'Book about Plant Identification', weight: 5 }, { name: 'Iron Pot', weight: 10 }, { name: 'Herbalism Kit', weight: 3 }, UNIFORM, POUCH],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      strixhaven(
        'Witherbloom',
        'Chill Touch, Druidcraft and Spare the Dying',
        'Druid or Wizard',
        'Cure Wounds, Inflict Wounds (1st); Lesser Restoration, Wither and Bloom (2nd); Revivify, Vampiric Touch (3rd); Blight, Death Ward (4th); Antilife Shell, Greater Restoration (5th).',
      ),
    ],
  },

  // ---------------------------------------------------------------- Wildemount
  {
    id: 'grinner',
    name: 'Grinner',
    source: 'egw2014',
    summary: 'A member of the Golden Grin, bards and rebels spreading hope under the Dwendalian Empire. ' + ADAPTED,
    abilities: ['dex', 'wis', 'cha'],
    feat: 'musician',
    skills: ['deception', 'performance'],
    tool: instrument(),
    equipment: {
      items: [FINE, { name: 'Disguise Kit', weight: 3 }, SAME_TOOL('Musical Instrument'), { name: 'Gold-Plated Ring with a smiling face', weight: 0 }, POUCH],
      gold: 15,
      goldInstead: 50,
    },
    features: [
      {
        id: 'ballad-of-the-grinning-fool',
        name: 'Ballad of the Grinning Fool',
        level: 1,
        text: "In any city of 10,000 or more on the Menagerie Coast or in the Dwendalian Empire, you can play the Ballad of the Grinning Fool in a major tavern or inn, and a Grinner will find you and shelter you and anyone you vouch for, until it becomes too dangerous (DM decides). Beware: not everyone who knows the song is a friend. You also know the Grinners' code-songs for passing secret messages (pick a favourite). You also gain proficiency with Thieves' Tools.",
        grants: { tools: ["Thieves' Tools"] },
      },
    ],
  },
  {
    id: 'volstrucker-agent',
    name: 'Volstrucker Agent',
    source: 'egw2014',
    summary: 'An assassin of the Cerberus Assembly, broken by tragedy and remade to silence dissent. ' + ADAPTED,
    abilities: ['dex', 'con', 'int'],
    feat: 'alert',
    skills: ['deception', 'stealth'],
    tool: "Poisoner's Kit",
    equipment: {
      items: [COMMON, { name: 'Black Hooded Cloak', weight: 1 }, { name: "Poisoner's Kit", weight: 2 }, POUCH],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'shadow-network',
        name: 'Shadow Network',
        level: 1,
        text: "You can send letters to other Volstrucker agents across any distance: write it in special arcane ink (the same as spellbook ink, 10 GP per page), address it to an agent and throw it in a fire; it burns away and reappears whole on that agent. Pick the tragedy that brought you in (familicide, amnesia, capture, starvation, disfigurement or a lost fortune).",
      },
    ],
  },

  // ---------------------------------------------------------------- Spelljammer
  {
    id: 'astral-drifter',
    name: 'Astral Drifter',
    source: 'sais2014',
    summary: 'You have wandered the timeless Astral Sea for decades and once met a wandering god. ' + ADAPTED,
    abilities: ['int', 'wis', 'cha'],
    feat: 'magic-initiate-cleric',
    skills: ['insight', 'religion'],
    tool: "Calligrapher's Supplies",
    equipment: {
      items: [TRAVELER, { name: 'Diary', weight: 1 }, PEN, INK, POUCH],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'longevity',
        name: 'Longevity',
        level: 1,
        text: "Time spent in the Astral Sea, where you didn't age, makes you 20d6 years older than you look.",
      },
      {
        id: 'divine-contact',
        name: 'Divine Contact',
        level: 1,
        text: 'You gain Magic Initiate (Cleric). A deity you briefly met in the Astral Sea shared one secret or piece of obscure cosmic lore with you; work out the details with your DM (deities such as Corellon, Tymora, Fharlanghn, Istus, Nuada, Zivilyn, Arawn, Hecate, Celestian or Ptah). (2014 gave no tool; the adaptation uses Calligrapher\'s Supplies.)',
      },
    ],
  },
  {
    id: 'wildspacer',
    name: 'Wildspacer',
    source: 'sais2014',
    summary: 'You grew up in Wildspace, on an asteroid settlement or a spelljamming ship. ' + ADAPTED,
    abilities: ['str', 'dex', 'con'],
    feat: 'tough',
    skills: ['athletics', 'survival'],
    tool: "Navigator's Tools",
    equipment: {
      items: [
        { name: 'Belaying Pin (Club)', weight: 2 },
        TRAVELER,
        { name: 'Grappling Hook', weight: 4 },
        { name: 'Hempen Rope (50 feet)', weight: 10 },
        POUCH,
      ],
      gold: 10,
      goldInstead: 50,
    },
    features: [
      {
        id: 'wildspace-adaptation',
        name: 'Wildspace Adaptation',
        level: 1,
        text: "You gain the Tough feat. Being weightless doesn't give you Disadvantage on melee attack rolls. You also bear the scars or nightmares of a narrow escape from a Wildspace horror (beholder, cosmic horror, feyr, lunar dragon, mind flayer, neh-thalggu, neogi, space clown, vampirate or void scavver). You also gain proficiency with space vehicles.",
        grants: { tools: ['Vehicles (Space)'] },
      },
    ],
  },
];
