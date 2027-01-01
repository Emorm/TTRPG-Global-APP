/**
 * The Artificer class and its subclasses (Eberron: Forge of the Artificer; the Reanimator is from
 * Ravenloft: The Horrors Within). Text is our own short summary of the rules.
 */
import { ARTISANS_TOOLS } from '../srd/equipment';
import type { ClassDef, FeatureDef, OptionDef, SubclassDef } from '../types';

type SpellRow = [level: number, spells: [id: string, name: string][]];

/** Subclass spells: one visible feature at the first level listing every spell, hidden ones granting the later batches. */
function subclassSpells(sub: string, title: string, rows: SpellRow[]): FeatureDef[] {
  const list = rows.map(([level, spells]) => `Level ${level}: ${spells.map((s) => s[1]).join(', ')}.`).join(' ');
  return rows.map(([level, spells], i) => {
    const names = spells.map((s) => s[1]);
    const joined = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    return {
      id: `${sub}-spells-${level}`,
      name: title,
      level,
      ...(i === 0
        ? { text: `You always have these spells prepared once you reach the Artificer level shown. ${list}` }
        : { hidden: true, text: `${joined} ${names.length > 1 ? 'are' : 'is'} always prepared.` }),
      grants: { spells: spells.map(([id]) => ({ id })) },
    };
  });
}

const asi = (level: number): FeatureDef => ({
  id: `asi-${level}`,
  name: 'Ability Score Improvement',
  level,
  text: 'Gain the Ability Score Improvement feat or another general feat you qualify for.',
  choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['general'] }],
});

// ---------------------------------------------------------------------------------------------
// Replicate Magic Item plans

type PlanRow = [name: string, attunement: boolean, generic?: boolean];

const PLAN_TIERS: [level: number, plans: PlanRow[]][] = [
  [
    2,
    [
      ['Alchemy Jug', false],
      ['Bag of Holding', false],
      ['Cap of Water Breathing', false],
      ['Common Magic Item (any non-cursed Common item that is not a Potion or Scroll)', false, true],
      ['Goggles of Night', false],
      ['Manifold Tool', true],
      ['Repeating Shot', true],
      ['Returning Weapon', false],
      ['Rope of Climbing', false],
      ['Sending Stones', false],
      ['Shield +1', false],
      ['Wand of Magic Detection', false],
      ['Wand of Secrets', false],
      ['Wand of the War Mage +1', true],
      ['Weapon +1', false],
      ['Wraps of Unarmed Power +1', false],
    ],
  ],
  [
    6,
    [
      ['Armor +1', false],
      ['Boots of Elvenkind', false],
      ['Boots of the Winding Path', true],
      ['Cloak of Elvenkind', true],
      ['Cloak of the Manta Ray', true],
      ['Dazzling Weapon', true],
      ['Eyes of Charming', true],
      ['Eyes of Minute Seeing', false],
      ['Gloves of Thievery', false],
      ['Helm of Awareness', false],
      ['Lantern of Revealing', false],
      ['Mind Sharpener', true],
      ['Necklace of Adaptation', true],
      ['Pipes of Haunting', false],
      ['Repulsion Shield', false],
      ['Ring of Swimming', false],
      ['Ring of Water Walking', false],
      ['Sentinel Shield', false],
      ['Spell-Refueling Ring', true],
      ['Wand of Magic Missiles', false],
      ['Wand of Web', true],
      ['Weapon of Warning', true],
    ],
  ],
  [
    10,
    [
      ['Armor of Resistance', true],
      ['Dagger of Venom', false],
      ['Elven Chain', false],
      ['Ring of Feather Falling', true],
      ['Ring of Jumping', true],
      ['Ring of Mind Shielding', true],
      ['Shield +2', false],
      ['Uncommon Wondrous Item (any non-cursed Uncommon Wondrous Item)', false, true],
      ['Wand of the War Mage +2', true],
      ['Weapon +2', false],
      ['Wraps of Unarmed Power +2', false],
    ],
  ],
  [
    14,
    [
      ['Armor +2', false],
      ['Arrow-Catching Shield', true],
      ['Flame Tongue', true],
      ['Rare Wondrous Item (any non-cursed Rare Wondrous Item)', false, true],
      ['Ring of Free Action', true],
      ['Ring of Protection', true],
      ['Ring of the Ram', true],
    ],
  ],
];

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const planOption = (level: number, [name, attunement, generic]: PlanRow): OptionDef => ({
  id: slug(name.replace(/ \(.*\)$/, '')),
  name,
  text: `Plan for Artificer level ${level}+.${attunement ? ' Requires Attunement.' : ''}${generic ? ' Can be learned more than once, naming a different item each time.' : ''}`,
  ...(generic ? { repeatable: true } : {}),
  ...(level > 2 ? { prerequisite: { level } } : {}),
});

/** Every Magic Item Plan, gated by Artificer level. */
const PLAN_OPTIONS: OptionDef[] = PLAN_TIERS.flatMap(([level, plans]) => plans.map((p) => planOption(level, p)));

/** Armor-category plans (armor and shields), for the Armorer's Armor Replication. */
const ARMOR_PLAN_IDS = ['shield-1', 'armor-1', 'repulsion-shield', 'sentinel-shield', 'armor-of-resistance', 'elven-chain', 'shield-2', 'armor-2', 'arrow-catching-shield'];
const ARMOR_PLAN_OPTIONS: OptionDef[] = PLAN_OPTIONS.filter((o) => ARMOR_PLAN_IDS.includes(o.id));

const planChoice = (id: string, count: number) => ({
  id,
  kind: 'option' as const,
  count,
  group: 'plans',
  options: PLAN_OPTIONS,
  label: count > 1 ? `Choose ${count} Magic Item Plans` : 'Choose a Magic Item Plan',
});

const morePlans = (level: number): FeatureDef => ({
  id: `plans-${level}`,
  name: 'Replicate Magic Item',
  level,
  hidden: true,
  text: 'You learn one more Magic Item Plan.',
  choices: [planChoice('plan', 1)],
});

// ---------------------------------------------------------------------------------------------
// Class

export const artificer: ClassDef = {
  id: 'artificer',
  name: 'Artificer',
  source: 'eberron',
  summary: 'An inventor who channels magic through tools, conjuring gear and replicating magic items for the party.',
  hitDie: 8,
  primary: ['int'],
  saves: ['con', 'int'],
  skills: { count: 2, from: ['arcana', 'history', 'investigation', 'medicine', 'nature', 'perception', 'sleightOfHand'] },
  armor: ['light', 'medium', 'shields'],
  weapons: ['simple'],
  tools: ["Thieves' Tools", "Tinker's Tools"],
  toolChoices: [{ id: 'artisan', kind: 'tool', count: 1, from: ARTISANS_TOOLS, label: "Choose one type of Artisan's Tools" }],
  multiclass: {
    requires: ['int'],
    armor: ['light', 'medium', 'shields'],
    weapons: [],
    skills: 1,
    tools: [{ id: 'tinker', kind: 'tool', count: 1, from: ["Tinker's Tools"], label: "Tinker's Tools" }],
  },
  spellcasting: {
    kind: 'half',
    ability: 'int',
    list: 'artificer',
    cantrips: [2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4],
    prepared: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
  },
  subclassLevel: 3,
  columns: [
    { id: 'plans-known', name: 'Plans Known', values: [0, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8] },
    { id: 'magic-items', name: 'Magic Items', values: [0, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6] },
  ],
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 1,
      text: "You cast Artificer spells using Intelligence, with Thieves' Tools, Tinker's Tools or Artisan's Tools you're proficient with as your Spellcasting Focus (you must hold one for spells with a Material component). You prepare spells from the Artificer list each Long Rest and can swap a cantrip on a Long Rest; you round up when adding Artificer levels for multiclass spell slots.",
    },
    {
      id: 'tinkers-magic',
      name: "Tinker's Magic",
      level: 1,
      activation: 'action',
      uses: { count: 'mod:int', recharge: 'long' },
      text: "You know Mending. As a Magic action while holding Tinker's Tools, you create one piece of ordinary adventuring gear (such as a Rope, Torch, Lamp, Caltrops, Bottle or Net) in an unoccupied space within 5 feet; it lasts until you finish a Long Rest. Uses equal your INT modifier (minimum 1), regained on a Long Rest.",
      grants: { spells: [{ id: 'mending' }] },
    },
    {
      id: 'replicate-magic-item',
      name: 'Replicate Magic Item',
      level: 2,
      text: "You know Magic Item Plans (Plans Known column) and can swap one when you gain a level. When you finish a Long Rest holding Tinker's Tools, create one or two different items from your plans; you can have as many as the Magic Items column allows (the oldest vanishes if you go over). You can attune to one as you create it. The items vanish 1d4 days after you die, or at once if you replace their plan; wands and weapons made this way can be your Spellcasting Focus.",
      choices: [planChoice('plans', 4)],
    },
    { id: 'subclass', name: 'Artificer Subclass', level: 3, text: 'Choose an Artificer subclass. You gain its features at Artificer levels 3, 5, 9 and 15.' },
    asi(4),
    morePlans(6),
    {
      id: 'magic-item-tinker',
      name: 'Magic Item Tinker',
      level: 6,
      text: 'Your replicated items gain more uses, each targeting an item you made within 5 feet. Charge (Bonus Action): expend a spell slot to give a charged item charges equal to the slot level. Drain (Bonus Action, once per Long Rest): destroy the item to gain a level 1 slot (Common) or level 2 slot (Uncommon or Rare) that vanishes on a Long Rest. Transmute (Magic action, once per Long Rest): turn the item into another item from a plan you know.',
    },
    {
      id: 'charge-magic-item',
      name: 'Magic Item Tinker: Charge',
      level: 6,
      activation: 'bonus',
      text: 'Bonus Action: touch an item you made with Replicate Magic Item and expend a level 1+ spell slot; it regains charges equal to the slot level.',
    },
    {
      id: 'drain-magic-item',
      name: 'Magic Item Tinker: Drain',
      level: 6,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'Bonus Action: make an item you made with Replicate Magic Item vanish and gain a spell slot (level 1 for a Common item, level 2 for Uncommon or Rare) that is lost when you finish a Long Rest.',
    },
    {
      id: 'transmute-magic-item',
      name: 'Magic Item Tinker: Transmute',
      level: 6,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'Magic action: turn an item you made with Replicate Magic Item into another item from a plan you know.',
    },
    {
      id: 'flash-of-genius',
      name: 'Flash of Genius',
      level: 7,
      activation: 'reaction',
      // Refreshed Genius (14): one use back on a Short Rest. Magical Guidance (20): all of them (while attuned to a magic item).
      uses: { count: 'mod:int', recharge: 'long', shortRest: 1, shortRestFrom: 14, shortFrom: 20 },
      text: 'When you or a creature you can see within 30 feet fails an ability check or saving throw, take a Reaction to add your INT modifier (minimum +1) to the roll, possibly making it succeed. Uses equal your INT modifier (minimum 1), regained on a Long Rest.',
    },
    asi(8),
    morePlans(10),
    { id: 'magic-item-adept', name: 'Magic Item Adept', level: 10, text: 'You can attune to up to 4 magic items at once.' },
    {
      id: 'spell-storing-item',
      name: 'Spell-Storing Item',
      level: 11,
      uses: { count: 'f:2*int', recharge: 'long' },
      text: "When you finish a Long Rest, touch a Simple or Martial weapon or a Spellcasting Focus and store in it a level 1–3 Artificer spell with a casting time of an action and no consumed Material component (it needn't be prepared). A creature holding it can take a Magic action to cast the spell with your spellcasting modifier, at most once per turn. It works 2 × your INT modifier times (minimum 2) or until you store another spell.",
    },
    asi(12),
    morePlans(14),
    {
      id: 'advanced-artifice',
      name: 'Advanced Artifice',
      level: 14,
      text: 'Magic Item Savant: you can attune to up to 5 magic items. Refreshed Genius: when you finish a Short Rest, you regain one expended use of Flash of Genius.',
    },
    asi(16),
    morePlans(18),
    { id: 'magic-item-master', name: 'Magic Item Master', level: 18, text: 'You can attune to up to 6 magic items at once.' },
    {
      id: 'epic-boon',
      name: 'Epic Boon',
      level: 19,
      text: 'Gain an Epic Boon feat or another feat you qualify for (Boon of Energy Resistance is recommended).',
      choices: [{ id: 'feat', kind: 'feat', count: 1, featCategories: ['epicBoon', 'general'] }],
    },
    {
      id: 'soul-of-artifice',
      name: 'Soul of Artifice',
      level: 20,
      text: 'Cheat Death: when you drop to 0 HP without being killed outright, you can destroy any number of Uncommon or Rare items made with Replicate Magic Item, and your HP becomes 20 × the number destroyed. Magical Guidance: when you finish a Short Rest while attuned to at least one magic item, you regain all expended uses of Flash of Genius.',
    },
  ],
  equipment: {
    items: [
      { name: 'Studded Leather Armor', weight: 13 },
      { name: 'Dagger', weight: 1 },
      { name: "Thieves' Tools", weight: 1 },
      { name: "Tinker's Tools", weight: 10 },
      { name: "Dungeoneer's Pack", weight: 55 },
    ],
    gold: 16,
    goldInstead: 150,
  },
};

// ---------------------------------------------------------------------------------------------
// Subclasses

export const alchemist: SubclassDef = {
  id: 'alchemist',
  classId: 'artificer',
  name: 'Alchemist',
  source: 'eberron',
  summary: 'A potion-maker who brews random experimental elixirs and boosts healing and acid, fire and poison magic.',
  features: [
    {
      id: 'tools-of-the-trade',
      name: 'Tools of the Trade',
      level: 3,
      text: "You gain proficiency with Alchemist's Supplies and the Herbalism Kit (for each you already have, pick another Artisan's Tools instead). Crafting a potion takes you half the normal time.",
      grants: { tools: ["Alchemist's Supplies", 'Herbalism Kit'] },
    },
    ...subclassSpells('alchemist', 'Alchemist Spells', [
      [3, [['healing-word', 'Healing Word'], ['ray-of-sickness', 'Ray of Sickness']]],
      [5, [['flaming-sphere', 'Flaming Sphere'], ['acid-arrow', 'Acid Arrow']]],
      [9, [['gaseous-form', 'Gaseous Form'], ['mass-healing-word', 'Mass Healing Word']]],
      [13, [['death-ward', 'Death Ward'], ['vitriolic-sphere', 'Vitriolic Sphere']]],
      [17, [['cloudkill', 'Cloudkill'], ['raise-dead', 'Raise Dead']]],
    ]),
    {
      id: 'experimental-elixir',
      name: 'Experimental Elixir',
      level: 3,
      activation: 'bonus',
      uses: { count: [0, 0, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5], recharge: 'long' },
      roll: { dice: '{at:3=2d8,9=3d8,15=4d8}+{mod:int}', kind: 'heal', label: 'Healing elixir' },
      text: "When you finish a Long Rest holding Alchemist's Supplies, make elixirs (2; 3 at level 5, 4 at 9, 5 at 15) and roll a d6 for each; unused ones vanish at your next Long Rest. Drinking or handing one to a creature within 5 feet is a Bonus Action. You can make another as a Magic action by expending a spell slot, choosing its effect. 1 Healing: regain 2d8 + INT modifier HP. 2 Swiftness: +10 ft Speed for 1 hour. 3 Resilience: +1 AC for 10 minutes. 4 Boldness: +1d4 to attack rolls and saves for 1 minute. 5 Flight: Fly Speed 10 ft for 10 minutes. 6: pick any of these. At level 9 / 15 they improve: Healing 3d8 / 4d8; Swiftness +15 / +20 ft; Resilience 1 hour / 8 hours; Boldness 10 minutes / 1 hour; Flight 20 / 30 ft.",
    },
    {
      id: 'elixir-effect',
      name: 'Experimental Elixir: Effect',
      level: 3,
      roll: { dice: '1d6', kind: 'other', label: '1 Healing, 2 Swiftness, 3 Resilience, 4 Boldness, 5 Flight, 6 your choice' },
      text: 'Roll a d6 for each elixir you make after a Long Rest to see what it does (see Experimental Elixir).',
    },
    {
      id: 'alchemical-savant',
      name: 'Alchemical Savant',
      level: 5,
      text: "When you cast a spell using Alchemist's Supplies as your focus, add your INT modifier (minimum +1) to one of its rolls that restores HP or deals Acid, Fire or Poison damage.",
      grants: { spellBonus: { damage: { ability: 'int', types: ['acid', 'fire', 'poison'], once: true }, heal: { ability: 'int' } } },
    },
    {
      id: 'restorative-reagents',
      name: 'Restorative Reagents',
      level: 9,
      uses: { count: 'mod:int', recharge: 'long' },
      text: "You can cast Lesser Restoration without a spell slot or preparing it, using Alchemist's Supplies as your focus, a number of times equal to your INT modifier (minimum 1) per Long Rest.",
      grants: { spells: [{ id: 'lesser-restoration', free: 'feature' }] },
    },
    {
      id: 'chemical-mastery',
      name: 'Chemical Mastery',
      level: 15,
      uses: { count: 1, recharge: 'long' },
      text: "You have Resistance to Acid and Poison damage and immunity to the Poisoned condition. Once per turn, when an Artificer spell you cast deals Acid, Fire or Poison damage to a target, it also takes 2d8 Force damage. Once per Long Rest, you can cast Tasha's Bubbling Cauldron without a spell slot, preparation or Material components, using Alchemist's Supplies as your focus.",
      grants: { resistances: ['acid', 'poison'], conditionImmunities: ['poisoned'], spells: [{ id: 'tashas-bubbling-cauldron', free: 'feature', noSlots: true }] },
    },
  ],
};

export const armorer: SubclassDef = {
  id: 'armorer',
  classId: 'artificer',
  name: 'Armorer',
  source: 'eberron',
  summary: 'Turns a suit of armor into a magical power suit, configured as a hulking Dreadnaught, a Guardian or a stealthy Infiltrator.',
  features: [
    {
      id: 'tools-of-the-trade',
      name: 'Tools of the Trade',
      level: 3,
      text: "You gain Heavy armor training and proficiency with Smith's Tools (or another Artisan's Tools if you already have them). Crafting armor, magic or not, takes you half the normal time.",
      grants: { armor: ['heavy'], tools: ["Smith's Tools"] },
    },
    ...subclassSpells('armorer', 'Armorer Spells', [
      [3, [['magic-missile', 'Magic Missile'], ['thunderwave', 'Thunderwave']]],
      [5, [['mirror-image', 'Mirror Image'], ['shatter', 'Shatter']]],
      [9, [['hypnotic-pattern', 'Hypnotic Pattern'], ['lightning-bolt', 'Lightning Bolt']]],
      [13, [['fire-shield', 'Fire Shield'], ['greater-invisibility', 'Greater Invisibility']]],
      [17, [['passwall', 'Passwall'], ['wall-of-force', 'Wall of Force']]],
    ]),
    {
      id: 'arcane-armor',
      name: 'Arcane Armor',
      level: 3,
      activation: 'action',
      text: "As a Magic action holding Smith's Tools, you turn the armor you wear into Arcane Armor until you don other armor or die. It ignores Strength requirements, can be donned or doffed as a Utilize action, can't be removed against your will, and works as a Spellcasting Focus for Artificer spells.",
    },
    {
      id: 'armor-model',
      name: 'Armor Model',
      level: 3,
      text: "Choose a model for your Arcane Armor; you can switch it when you finish a Short or Long Rest holding Smith's Tools. Each model has a special weapon that can use your INT modifier for attack and damage rolls.",
      choices: [
        {
          id: 'model',
          kind: 'option',
          count: 1,
          options: [
            {
              id: 'dreadnaught',
              name: 'Dreadnaught',
              text: 'Force Demolisher: Simple Melee weapon with Reach, 1d10 Force; on a hit against a smaller target you can push it or pull it up to 10 feet. Giant Stature (Bonus Action, INT modifier uses per Long Rest): for 1 minute your reach grows by 5 feet and you become Large if you are smaller and there is room.',
              features: [
                {
                  id: 'giant-stature',
                  name: 'Giant Stature',
                  level: 3,
                  activation: 'bonus',
                  uses: { count: 'mod:int', recharge: 'long' },
                  text: 'For 1 minute your reach grows by 5 feet, and you (with your gear) become Large if you are smaller and there is room.',
                },
                {
                  id: 'perfected-dreadnaught',
                  name: 'Perfected Armor: Dreadnaught',
                  level: 15,
                  text: 'Force Demolisher deals 2d6 Force. Giant Stature adds 10 feet of reach instead, lets you become Large or Huge, and gives Advantage on Strength checks and saves while it lasts.',
                },
              ],
            },
            {
              id: 'guardian',
              name: 'Guardian',
              text: 'Thunder Pulse: Simple Melee weapon, 1d8 Thunder; a creature you hit has Disadvantage on attacks against anyone but you until the start of your next turn. Defensive Field: while Bloodied, take a Bonus Action to gain Temporary HP equal to your Artificer level (lost if you doff the armor).',
              features: [
                {
                  id: 'defensive-field',
                  name: 'Defensive Field',
                  level: 3,
                  activation: 'bonus',
                  roll: { dice: '{level}', kind: 'temp' },
                  text: 'While Bloodied, gain Temporary HP equal to your Artificer level; you lose them if you doff the armor.',
                },
                {
                  id: 'perfected-guardian',
                  name: 'Perfected Armor: Guardian',
                  level: 15,
                  activation: 'reaction',
                  uses: { count: 'mod:int', recharge: 'long' },
                  text: 'Thunder Pulse deals 1d10 Thunder. When a Huge or smaller creature you can see ends its turn within 30 feet, take a Reaction to force a Strength save against your spell save DC; on a failure it is pulled up to 25 feet, and if it ends within 5 feet of you, you can make a melee weapon attack against it as part of the Reaction.',
                },
              ],
            },
            {
              id: 'infiltrator',
              name: 'Infiltrator',
              text: 'Lightning Launcher: Simple Ranged weapon, range 90/300 feet, 1d6 Lightning, plus 1d6 Lightning once per turn on a hit. Powered Steps: +5 feet Speed. Dampening Field: Advantage on Dexterity (Stealth) checks.',
              grants: { speed: 5 },
              features: [
                {
                  id: 'perfected-infiltrator',
                  name: 'Perfected Armor: Infiltrator',
                  level: 15,
                  activation: 'bonus',
                  uses: { count: 'mod:int', recharge: 'long' },
                  text: 'Lightning Launcher deals 2d6 Lightning, and a creature it damages sheds Dim Light in 5 feet and has Disadvantage on attacks against you until the start of your next turn. As a Bonus Action, gain a Fly Speed of twice your Speed until the end of the turn.',
                },
              ],
            },
          ],
        },
      ],
    },
    { id: 'extra-attack', name: 'Extra Attack', level: 5, text: 'You can attack twice, instead of once, whenever you take the Attack action on your turn.' },
    {
      id: 'improved-armorer',
      name: 'Improved Armorer',
      level: 9,
      text: 'Armor Replication: you learn one extra Magic Item Plan from the Armor category (its replacement must also be Armor), and when you finish a Long Rest you can make one extra item with Replicate Magic Item, which must be Armor. Improved Arsenal: your model\'s special weapon gains +1 to attack and damage rolls.',
      choices: [{ id: 'armor-plan', kind: 'option', count: 1, group: 'plans', options: ARMOR_PLAN_OPTIONS, label: 'Choose an Armor plan' }],
    },
    {
      id: 'perfected-armor',
      name: 'Perfected Armor',
      level: 15,
      text: "Your armor model's special weapon and ability improve (see your model).",
    },
  ],
};

export const artillerist: SubclassDef = {
  id: 'artillerist',
  classId: 'artificer',
  name: 'Artillerist',
  source: 'eberron',
  summary: 'Builds a magical cannon that blasts flame or force or shields allies, and channels spells through an arcane firearm.',
  features: [
    {
      id: 'tools-of-the-trade',
      name: 'Tools of the Trade',
      level: 3,
      text: "You gain proficiency with Martial Ranged weapons and Woodcarver's Tools (or another Artisan's Tools if you already have them). Crafting a magic Wand takes you half the normal time.",
      grants: { tools: ["Woodcarver's Tools"], otherWeapons: ['Martial Ranged weapons'] },
    },
    ...subclassSpells('artillerist', 'Artillerist Spells', [
      [3, [['shield', 'Shield'], ['thunderwave', 'Thunderwave']]],
      [5, [['scorching-ray', 'Scorching Ray'], ['shatter', 'Shatter']]],
      [9, [['fireball', 'Fireball'], ['wind-wall', 'Wind Wall']]],
      [13, [['ice-storm', 'Ice Storm'], ['wall-of-fire', 'Wall of Fire']]],
      [17, [['cone-of-cold', 'Cone of Cold'], ['wall-of-force', 'Wall of Force']]],
    ]),
    {
      id: 'eldritch-cannon',
      name: 'Eldritch Cannon',
      level: 3,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "As a Magic action with Smith's or Woodcarver's Tools, create a Small or Tiny cannon within 5 feet (once per Long Rest, or by expending a spell slot; one at a time). It has AC 18, HP 5 × your Artificer level (Mending restores 2d6), immunity to Poison and Psychic, and lasts 1 hour or until it hits 0 HP. As a Bonus Action within 60 feet, move it up to 15 feet and activate it: Flamethrower (15-foot Cone, DEX save, 2d8 Fire, half on success, ignites loose flammables), Force Ballista (ranged spell attack, 120 feet, 2d8 Force and push 5 feet), or Protector (it and chosen creatures within 10 feet gain 1d8 + INT modifier Temporary HP).",
    },
    {
      id: 'activate-cannon',
      name: 'Eldritch Cannon: Activate',
      level: 3,
      activation: 'bonus',
      roll: { dice: '{at:3=2d8,9=3d8}', kind: 'damage', label: 'Fire (Flamethrower) or Force (Force Ballista)', also: { dice: '{at:3=1d8,9=2d8}+{mod:int}', kind: 'temp', label: 'Protector' } },
      text: 'Bonus Action while within 60 feet: move your cannon up to 15 feet and activate it as a Flamethrower, Force Ballista or Protector (Protector: 1d8 + INT modifier Temporary HP, +1d8 from level 9).',
    },
    {
      id: 'arcane-firearm',
      name: 'Arcane Firearm',
      level: 5,
      text: "When you finish a Long Rest, use Woodcarver's Tools to carve sigils into a Rod, Staff, Wand or Martial Ranged weapon (moving them from any previous item). It is a Spellcasting Focus for Artificer spells, and when you cast an Artificer spell through it, add 1d8 to one of the spell's damage rolls.",
    },
    {
      id: 'explosive-cannon',
      name: 'Explosive Cannon',
      level: 9,
      activation: 'reaction',
      roll: { dice: '3d10', kind: 'damage', label: 'Force' },
      text: "Your cannon's damage rolls and Protector Temporary HP increase by 1d8. When your cannon takes damage while you are within 60 feet, you can take a Reaction to detonate it: each creature within 20 feet of it makes a DEX save against your spell save DC, taking 3d10 Force damage on a failure or half on a success.",
    },
    {
      id: 'fortified-position',
      name: 'Fortified Position',
      level: 15,
      text: 'You can have two cannons, create both with one Magic action (each needs its own spell slot if you use slots), and activate both with one Bonus Action. You and your allies have Half Cover while within 10 feet of a cannon.',
    },
  ],
};

export const battleSmith: SubclassDef = {
  id: 'battle-smith',
  classId: 'artificer',
  name: 'Battle Smith',
  source: 'eberron',
  summary: 'A warrior-inventor who fights with magic weapons beside a loyal Steel Defender construct.',
  features: [
    {
      id: 'tools-of-the-trade',
      name: 'Tools of the Trade',
      level: 3,
      text: "You gain proficiency with Smith's Tools (or another Artisan's Tools if you already have them). Crafting a weapon, magic or not, takes you half the normal time.",
      grants: { tools: ["Smith's Tools"] },
    },
    ...subclassSpells('battle-smith', 'Battle Smith Spells', [
      [3, [['heroism', 'Heroism'], ['shield', 'Shield']]],
      [5, [['shining-smite', 'Shining Smite'], ['warding-bond', 'Warding Bond']]],
      [9, [['aura-of-vitality', 'Aura of Vitality'], ['conjure-barrage', 'Conjure Barrage']]],
      [13, [['aura-of-purity', 'Aura of Purity'], ['fire-shield', 'Fire Shield']]],
      [17, [['banishing-smite', 'Banishing Smite'], ['mass-cure-wounds', 'Mass Cure Wounds']]],
    ]),
    {
      id: 'battle-ready',
      name: 'Battle Ready',
      level: 3,
      text: 'You gain Martial weapon proficiency, and any weapon you are proficient with can be your Spellcasting Focus for Artificer spells. You can use INT instead of STR or DEX for attack and damage rolls with magic weapons.',
      grants: { weapons: ['martial'] },
    },
    {
      id: 'steel-defender',
      name: 'Steel Defender',
      level: 3,
      text: "You build a Medium Construct companion that obeys you and acts on your turn; it takes the Dodge action unless you use a Bonus Action to command another action (it acts freely if you are Incapacitated). AC 12 + INT modifier, HP 5 + 5 × Artificer level, Speed 40 ft, Darkvision 60 ft, immune to Poison, Charmed, Exhaustion and Poisoned; adds your PB to its checks and saves. Actions: Force-Empowered Rend (melee spell attack, 1d8 + 2 + INT modifier Force) and Repair (3/day, it or a Construct or object within 5 ft regains 2d8 + INT modifier HP). Reaction: Deflect Attack imposes Disadvantage on an attack against another creature within 5 ft. Revive it within an hour of death with a Magic action and a spell slot; rebuild it on a Long Rest with Smith's Tools.",
    },
    {
      id: 'command-steel-defender',
      name: 'Steel Defender: Command',
      level: 3,
      activation: 'bonus',
      roll: { dice: '1d8+2+{mod:int}', kind: 'damage', label: 'Force (Force-Empowered Rend)' },
      text: 'Bonus Action: command your Steel Defender to take an action, such as Force-Empowered Rend or Repair (otherwise it takes the Dodge action).',
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 5,
      text: 'You can attack twice when you take the Attack action, and you can replace one of the attacks with commanding your Steel Defender to use Force-Empowered Rend.',
    },
    {
      id: 'arcane-jolt',
      name: 'Arcane Jolt',
      roll: { dice: '{at:9=2d6,15=4d6}', kind: 'damage', label: 'Force', onHit: { weapon: 'magic', oncePerTurn: true, spends: true } },
      level: 9,
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'Once per turn, when you hit with a magic weapon or your Steel Defender hits, deal an extra 2d6 Force damage to the target, or let one creature or object you can see within 30 feet of it regain 2d6 HP. Uses equal your INT modifier (minimum 1) per Long Rest.',
    },
    {
      id: 'improved-defender',
      name: 'Improved Defender',
      level: 15,
      text: "Arcane Jolt's damage and healing become 4d6. When your Steel Defender uses Deflect Attack, the attacker takes 1d4 + your INT modifier Force damage.",
    },
  ],
};

export const cartographer: SubclassDef = {
  id: 'cartographer',
  classId: 'artificer',
  name: 'Cartographer',
  source: 'eberron',
  summary: 'A magical mapmaker who links allies with enchanted maps, teleports around the field and guides attacks with Faerie Fire.',
  features: [
    {
      id: 'tools-of-the-trade',
      name: 'Tools of the Trade',
      level: 3,
      text: "You gain proficiency with Calligrapher's Supplies and Cartographer's Tools (for each you already have, pick another Artisan's Tools instead). Crafting a Spell Scroll takes you half the normal time.",
      grants: { tools: ["Calligrapher's Supplies", "Cartographer's Tools"] },
    },
    ...subclassSpells('cartographer', 'Cartographer Spells', [
      [3, [['faerie-fire', 'Faerie Fire'], ['guiding-bolt', 'Guiding Bolt'], ['healing-word', 'Healing Word']]],
      [5, [['locate-object', 'Locate Object'], ['mind-spike', 'Mind Spike']]],
      [9, [['call-lightning', 'Call Lightning'], ['clairvoyance', 'Clairvoyance']]],
      [13, [['banishment', 'Banishment'], ['locate-creature', 'Locate Creature']]],
      [17, [['scrying', 'Scrying'], ['teleportation-circle', 'Teleportation Circle']]],
    ]),
    {
      id: 'adventurers-atlas',
      name: "Adventurer's Atlas",
      level: 3,
      text: "When you finish a Long Rest holding Cartographer's Tools, give magic maps to 2 to 1 + INT modifier creatures (you can be one); making new maps destroys the old ones. A map holder adds 1d4 to Initiative, knows where the other holders on its plane are, and can target them with effects that need sight, ignoring sight and cover, if they are in range.",
      grants: { mods: [{ target: 'initiative', value: '1d4' }] },
    },
    {
      id: 'mapping-magic',
      name: 'Mapping Magic',
      level: 3,
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'Illuminated Cartography: cast Faerie Fire without a spell slot, INT modifier times (minimum 1) per Long Rest. Portal Jump: on your turn, spend half your Speed to teleport to an unoccupied space you can see within 10 feet, or within 5 feet of a map holder within 30 feet of you.',
      grants: { spells: [{ id: 'faerie-fire', free: 'feature' }] },
    },
    {
      id: 'guided-precision',
      name: 'Guided Precision',
      level: 5,
      text: 'Once per turn, when you cast a Cartographer spell or hit a creature affected by your Faerie Fire with an attack roll, add your INT modifier to one damage roll. Taking damage can\'t break your Concentration on Faerie Fire.',
    },
    {
      id: 'ingenious-movement',
      name: 'Ingenious Movement',
      level: 9,
      text: 'When you use Flash of Genius, you or a willing creature you can see within 30 feet can also teleport up to 30 feet to an unoccupied space you can see.',
    },
    {
      id: 'superior-atlas',
      name: 'Superior Atlas',
      level: 15,
      uses: { count: 1, recharge: 'long' },
      text: 'Safe Haven: when a map holder would drop to 0 HP without dying outright, it can destroy its map to instead have HP equal to 2 × your Artificer level and teleport next to you or another map holder. Unerring Path: while you hold a map, once per Long Rest you can cast Find the Path without a spell slot, preparation or components.',
      grants: { spells: [{ id: 'find-the-path', free: 'feature', noSlots: true }] },
    },
  ],
};

const MODIFICATIONS: OptionDef[] = [
  {
    id: 'arcane-conduit',
    name: 'Arcane Conduit',
    text: 'You can cast spells as if from the companion\'s space, using your own senses. Once per turn, when an Evocation or Necromancy Artificer spell you cast deals damage while the companion is within 120 feet, add your INT modifier to one damage roll.',
  },
  { id: 'ferocity', name: 'Ferocity', text: "Dreadful Swipe's damage die becomes a d6." },
  {
    id: 'bloated',
    name: 'Bloated',
    text: 'The companion is Large, its Dreadful Swipe pushes a Large or smaller target up to 10 feet, and you add your INT modifier to its Death Burst damage.',
    prerequisite: { level: 9 },
  },
  {
    id: 'gaunt',
    name: 'Gaunt',
    text: 'Speed 45 ft with an equal Climb Speed (even on ceilings, no check). A creature you choose that starts its turn within 10 feet of it makes a WIS save against your spell save DC or is Frightened until the start of its next turn.',
    prerequisite: { level: 9 },
  },
  {
    id: 'moist',
    name: 'Moist',
    text: 'Swim Speed equal to its Speed, it can squeeze through 1-inch gaps freely, and a creature within 10 feet that hits it with an attack roll takes Acid damage equal to your INT modifier.',
    prerequisite: { level: 9 },
  },
];

export const reanimator: SubclassDef = {
  id: 'reanimator',
  classId: 'artificer',
  name: 'Reanimator',
  source: 'ravenloft',
  summary: 'A mad-science artificer who stitches together an undead companion and sparks life back into the dying with lightning.',
  features: [
    {
      id: 'reanimators-tools',
      name: "Reanimator's Tools",
      level: 3,
      text: "You gain proficiency with Alchemist's Supplies (or another Artisan's Tools if you already have them).",
      grants: { tools: ["Alchemist's Supplies"] },
    },
    ...subclassSpells('reanimator', 'Reanimator Spells', [
      [3, [['false-life', 'False Life'], ['spare-the-dying', 'Spare the Dying'], ['witch-bolt', 'Witch Bolt']]],
      [5, [['blindness-deafness', 'Blindness/Deafness'], ['enhance-ability', 'Enhance Ability']]],
      [9, [['animate-dead', 'Animate Dead'], ['lightning-bolt', 'Lightning Bolt']]],
      [13, [['blight', 'Blight'], ['death-ward', 'Death Ward']]],
      [17, [['antilife-shell', 'Antilife Shell'], ['raise-dead', 'Raise Dead']]],
    ]),
    {
      id: 'jolt-to-life',
      name: 'Jolt to Life',
      level: 3,
      roll: { dice: '{at:3=2d4,11=3d4,17=4d4}', kind: 'damage', label: 'Lightning' },
      uses: { count: 'mod:int', recharge: 'long' },
      text: 'When you cast Spare the Dying, the target also regains HP equal to your Artificer level, and creatures you choose in a 10-foot Emanation from it make a DEX save against your spell save DC, taking 2d4 Lightning damage (3d4 at level 11, 4d4 at 17) on a failure or half on a success. Uses equal your INT modifier per Long Rest.',
    },
    {
      id: 'reanimated-companion',
      name: 'Reanimated Companion',
      level: 3,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "As a Magic action with Tinker's or Artisan's Tools, raise a Medium Undead companion within 5 feet (once per Long Rest, or by expending a spell slot; one at a time) that lasts until your next Long Rest. It acts on your turn, taking Dodge unless you command it with a Bonus Action. AC 10 + INT modifier, HP 5 + 5 × Artificer level, Speed 30 ft, Blindsight 60 ft; Resistance to Necrotic and Poison, immune to Lightning (it heals from it), Charmed, Exhaustion and Poisoned. Dreadful Swipe: melee spell attack, 1d4 + INT modifier Necrotic, and the target can't make Opportunity Attacks until its next turn. Death Burst: when it dies, creatures in a 10-foot Emanation make a DEX save, taking 2d4 Necrotic (half on success).",
    },
    {
      id: 'command-companion',
      name: 'Reanimated Companion: Command',
      level: 3,
      activation: 'bonus',
      roll: { dice: '1d4+{mod:int}', kind: 'damage', label: 'Necrotic (Dreadful Swipe; d6 with Ferocity)' },
      text: 'Bonus Action: command your Reanimated Companion to take an action, such as Dreadful Swipe (otherwise it takes the Dodge action).',
    },
    {
      id: 'strange-modifications',
      name: 'Strange Modifications',
      level: 5,
      text: 'Each time you create your companion, give it a modification (you can pick differently each time): Arcane Conduit or Ferocity. More options and picks come at levels 9 and 15.',
      choices: [{ id: 'modification', kind: 'option', count: 1, group: 'modifications', options: MODIFICATIONS, label: 'Usual modification' }],
    },
    {
      id: 'improved-reanimation',
      name: 'Improved Reanimation',
      level: 9,
      text: "Your companion's Death Burst deals 4d4 Necrotic, and its Necrotic damage ignores Resistance.",
    },
    {
      id: 'macabre-modifications',
      name: 'Macabre Modifications',
      level: 9,
      text: 'Your companion gets two modifications instead of one, and you add Bloated, Gaunt and Moist to the options.',
      choices: [{ id: 'modification', kind: 'option', count: 1, group: 'modifications', options: MODIFICATIONS, label: 'Second modification' }],
    },
    {
      id: 'facilitated-revival',
      name: 'Facilitated Revival',
      level: 15,
      uses: { count: 1, recharge: 'long' },
      text: "Once per Long Rest, cast Raise Dead without a spell slot or Material components, using Artisan's Tools as your focus.",
      grants: { spells: [{ id: 'raise-dead', free: 'feature' }] },
    },
    {
      id: 'refined-reanimation',
      name: 'Refined Reanimation',
      level: 15,
      activation: 'reaction',
      text: "Facilitated Revival (see its own entry). Life Transfer: when you or your companion takes damage, take a Reaction to gain HP equal to the companion's current HP; it then dies and triggers Death Burst. Superior Modifications: your companion gets three modifications.",
      choices: [{ id: 'modification', kind: 'option', count: 1, group: 'modifications', options: MODIFICATIONS, label: 'Third modification' }],
    },
  ],
};

export const ARTIFICER_SUBCLASSES: SubclassDef[] = [alchemist, armorer, artillerist, battleSmith, cartographer, reanimator];

/** Every spell on the Artificer list (ids). */
export const ARTIFICER_SPELL_LIST: string[] = [
  // Cantrips
  'acid-splash',
  'dancing-lights',
  'elementalism',
  'fire-bolt',
  'guidance',
  'light',
  'mage-hand',
  'message',
  'poison-spray',
  'prestidigitation',
  'ray-of-frost',
  'resistance',
  'shocking-grasp',
  'spare-the-dying',
  'thorn-whip',
  'thunderclap',
  'true-strike',
  // Level 1
  'alarm',
  'cure-wounds',
  'detect-magic',
  'disguise-self',
  'expeditious-retreat',
  'faerie-fire',
  'false-life',
  'feather-fall',
  'grease',
  'identify',
  'jump',
  'longstrider',
  'purify-food-and-drink',
  'quick-clothier',
  'sanctuary',
  // Level 2
  'aid',
  'alter-self',
  'arcane-lock',
  'arcane-vigor',
  'blur',
  'conjure-tools',
  'continual-flame',
  'darkvision',
  'dragons-breath',
  'dueling-ground',
  'enhance-ability',
  'enlarge-reduce',
  'heat-metal',
  'homunculus-servant',
  'invisibility',
  'lesser-restoration',
  'levitate',
  'magic-mouth',
  'magic-weapon',
  'protection-from-poison',
  'rope-trick',
  'see-invisibility',
  'spider-climb',
  'tortoise-shell',
  'uncertain-footing',
  'web',
  // Level 3
  'blink',
  'catnap',
  'create-food-and-water',
  'dispel-magic',
  'elemental-weapon',
  'fly',
  'glyph-of-warding',
  'haste',
  'protection-from-energy',
  'revivify',
  'water-breathing',
  'water-walk',
  // Level 4
  'arcane-eye',
  'distorted-distance',
  'fabricate',
  'freedom-of-movement',
  'secret-chest',
  'faithful-hound',
  'private-sanctum',
  'resilient-sphere',
  'stone-shape',
  'stoneskin',
  'summon-construct',
  // Level 5
  'animate-objects',
  'arcane-hand',
  'circle-of-power',
  'creation',
  'greater-restoration',
  'spirit-lantern',
  'wall-of-stone',
];
