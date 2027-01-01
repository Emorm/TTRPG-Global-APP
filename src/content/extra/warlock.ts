/**
 * Warlock patrons beyond the SRD: Archfey, Celestial, Great Old One (Player's Handbook 2024), Undead (Ravenloft)
 * and Vestige (Arcana Unleashed). Text is our own summary.
 */
import type { FeatureDef, OptionDef, SubclassDef } from '../types';

/** Hidden patron-spell feature granting a later batch of always-prepared spells. */
const laterSpells = (sub: string, level: number, names: string, ids: string[]): FeatureDef => ({
  id: `${sub}-spells-${level}`,
  name: 'Patron Spells',
  level,
  hidden: true,
  text: `${names} are always prepared.`,
  grants: { spells: ids.map((id) => ({ id })) },
});

export const archfeyPatron: SubclassDef = {
  id: 'archfey',
  classId: 'warlock',
  name: 'Archfey Patron',
  source: 'phb2024',
  summary: 'A bargain with a lord of the Feywild: free teleports with extra tricks and defenses against charm.',
  features: [
    {
      id: 'archfey-spells-3',
      name: 'Archfey Spells',
      level: 3,
      text: 'You always have these spells prepared. Warlock 3: Calm Emotions, Faerie Fire, Misty Step, Phantasmal Force, Sleep. 5: Blink, Plant Growth. 7: Dominate Beast, Greater Invisibility. 9: Dominate Person, Seeming.',
      grants: { spells: [{ id: 'calm-emotions' }, { id: 'faerie-fire' }, { id: 'misty-step' }, { id: 'phantasmal-force' }, { id: 'sleep' }] },
    },
    laterSpells('archfey', 5, 'Blink and Plant Growth', ['blink', 'plant-growth']),
    laterSpells('archfey', 7, 'Dominate Beast and Greater Invisibility', ['dominate-beast', 'greater-invisibility']),
    laterSpells('archfey', 9, 'Dominate Person and Seeming', ['dominate-person', 'seeming']),
    {
      id: 'steps-of-the-fey',
      name: 'Steps of the Fey',
      level: 3,
      activation: 'bonus',
      uses: { count: 'mod:cha', recharge: 'long' },
      roll: { dice: '1d10', kind: 'temp', label: 'Refreshing Step' },
      text: 'Cast Misty Step without a spell slot. Whenever you cast Misty Step, add one effect: Refreshing Step (you or a creature you can see within 10 feet gains 1d10 Temporary HP) or Taunting Step (creatures within 5 feet of where you left make a WIS save or have Disadvantage on attacks against anyone but you until the start of your next turn).',
      grants: { spells: [{ id: 'misty-step', free: 'feature' }] },
    },
    {
      id: 'misty-escape',
      name: 'Misty Escape',
      level: 6,
      activation: 'reaction',
      roll: { dice: '2d10', kind: 'damage', label: 'Psychic (Dreadful Step)' },
      text: 'You can cast Misty Step as a Reaction when you take damage. New Steps of the Fey options: Disappearing Step (you are Invisible until the start of your next turn or until you attack, deal damage or cast a spell) or Dreadful Step (creatures within 5 feet of where you left or arrive make a WIS save or take 2d10 Psychic damage).',
    },
    {
      id: 'beguiling-defenses',
      name: 'Beguiling Defenses',
      level: 10,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: 'You are immune to the Charmed condition. When a creature you can see hits you with an attack roll, halve the damage (round down) and the attacker makes a WIS save or takes Psychic damage equal to what you took. Expend a Pact Magic slot (no action) to regain the use.',
      grants: { conditionImmunities: ['charmed'] },
    },
    {
      id: 'bewitching-magic',
      name: 'Bewitching Magic',
      level: 14,
      text: 'Right after you cast an Enchantment or Illusion spell with an action and a spell slot, you can cast Misty Step as part of that action without a spell slot.',
    },
  ],
};

export const celestialPatron: SubclassDef = {
  id: 'celestial',
  classId: 'warlock',
  name: 'Celestial Patron',
  source: 'phb2024',
  summary: 'A pact with a power of the Upper Planes: a pool of healing dice, radiant magic and protection from death.',
  features: [
    {
      id: 'celestial-spells-3',
      name: 'Celestial Spells',
      level: 3,
      text: 'You always have these spells prepared. Warlock 3: Aid, Cure Wounds, Guiding Bolt, Lesser Restoration, Light, Sacred Flame. 5: Daylight, Revivify. 7: Guardian of Faith, Wall of Fire. 9: Greater Restoration, Summon Celestial.',
      grants: {
        spells: [{ id: 'aid' }, { id: 'cure-wounds' }, { id: 'guiding-bolt' }, { id: 'lesser-restoration' }, { id: 'light' }, { id: 'sacred-flame' }],
      },
    },
    laterSpells('celestial', 5, 'Daylight and Revivify', ['daylight', 'revivify']),
    laterSpells('celestial', 7, 'Guardian of Faith and Wall of Fire', ['guardian-of-faith', 'wall-of-fire']),
    laterSpells('celestial', 9, 'Greater Restoration and Summon Celestial', ['greater-restoration', 'summon-celestial']),
    {
      id: 'healing-light',
      name: 'Healing Light',
      level: 3,
      activation: 'bonus',
      uses: { count: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], recharge: 'long', pool: 'dice' },
      roll: { dice: '1d6', kind: 'heal' },
      text: 'You have a pool of d6s equal to 1 + your Warlock level, refilled on a Long Rest. As a Bonus Action, spend up to your CHA modifier (min 1) of them to heal yourself or a creature you can see within 60 feet by the total rolled.',
    },
    {
      id: 'radiant-soul',
      name: 'Radiant Soul',
      level: 6,
      text: 'You have Resistance to Radiant damage. Once per turn, when a spell you cast deals Radiant or Fire damage, add your CHA modifier to that damage against one target.',
      grants: { resistances: ['radiant'], spellBonus: { damage: { ability: 'cha', types: ['radiant', 'fire'], once: true } } },
    },
    {
      id: 'celestial-resilience',
      name: 'Celestial Resilience',
      level: 10,
      text: 'When you use Magical Cunning or finish a Short or Long Rest, you gain Temporary HP equal to your Warlock level + CHA modifier, and up to five creatures you can see each gain half your Warlock level + your CHA modifier.',
    },
    {
      id: 'searing-vengeance',
      name: 'Searing Vengeance',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '2d8+{mod:cha}', kind: 'damage', label: 'Radiant' },
      text: 'When you or an ally within 60 feet is about to make a Death Saving Throw, that creature regains HP equal to half its HP maximum and can stand up from Prone. Creatures of your choice within 30 feet of it take 2d8 + your CHA modifier Radiant damage and are Blinded until the end of the turn.',
    },
  ],
};

export const greatOldOnePatron: SubclassDef = {
  id: 'great-old-one',
  classId: 'warlock',
  name: 'Great Old One Patron',
  source: 'phb2024',
  summary: 'A bond with an unknowable entity from beyond: telepathy, silent psychic magic, crippling hexes and a thrall.',
  features: [
    {
      id: 'great-old-one-spells-3',
      name: 'Great Old One Spells',
      level: 3,
      text: "You always have these spells prepared. Warlock 3: Detect Thoughts, Dissonant Whispers, Phantasmal Force, Tasha's Hideous Laughter. 5: Clairvoyance, Hunger of Hadar. 7: Confusion, Summon Aberration. 9: Modify Memory, Telekinesis.",
      grants: { spells: [{ id: 'detect-thoughts' }, { id: 'dissonant-whispers' }, { id: 'phantasmal-force' }, { id: 'hideous-laughter' }] },
    },
    laterSpells('great-old-one', 5, 'Clairvoyance and Hunger of Hadar', ['clairvoyance', 'hunger-of-hadar']),
    laterSpells('great-old-one', 7, 'Confusion and Summon Aberration', ['confusion', 'summon-aberration']),
    laterSpells('great-old-one', 9, 'Modify Memory and Telekinesis', ['modify-memory', 'telekinesis']),
    {
      id: 'awakened-mind',
      name: 'Awakened Mind',
      level: 3,
      activation: 'bonus',
      text: 'Link minds with a creature you can see within 30 feet: you can talk telepathically while within a number of miles equal to your CHA modifier (min 1), using a language the other knows. The link lasts minutes equal to your Warlock level, or until you link another creature.',
      grants: { senses: ['Telepathy (Awakened Mind)'] },
    },
    {
      id: 'psychic-spells',
      name: 'Psychic Spells',
      level: 3,
      text: 'When you cast a Warlock spell that deals damage, you can make it deal Psychic damage instead. Your Warlock Enchantment and Illusion spells need no Verbal or Somatic components.',
    },
    {
      id: 'clairvoyant-combatant',
      name: 'Clairvoyant Combatant',
      level: 6,
      uses: { count: 1, recharge: 'short' },
      text: "When you link with Awakened Mind, the creature makes a WIS save. On a failure, for the link's duration it has Disadvantage on attacks against you and you have Advantage on attacks against it. Expend a Pact Magic slot (no action) to regain the use.",
    },
    {
      id: 'eldritch-hex',
      name: 'Eldritch Hex',
      level: 10,
      text: "You always have Hex prepared. When you cast it, the target also has Disadvantage on saving throws with the ability you chose, for the spell's duration.",
      grants: { spells: [{ id: 'hex' }] },
    },
    {
      id: 'thought-shield',
      name: 'Thought Shield',
      level: 10,
      text: "Telepathy and other magic can't read your thoughts unless you allow it. You have Resistance to Psychic damage, and a creature that deals Psychic damage to you takes the same amount you take.",
      grants: { resistances: ['psychic'] },
    },
    {
      id: 'create-thrall',
      name: 'Create Thrall',
      level: 14,
      text: "You can cast Summon Aberration without Concentration, lasting 1 minute; the Aberration gains Temporary HP equal to your Warlock level + CHA modifier. The first time each turn it hits a creature under your Hex, it deals Hex's extra Psychic damage too.",
    },
  ],
};

export const undeadPatron: SubclassDef = {
  id: 'undead',
  classId: 'warlock',
  name: 'Undead Patron',
  source: 'ravenloft',
  summary: 'A pact with a lich, vampire or other deathless power: a terrifying form, necrotic mastery and cheating death.',
  features: [
    {
      id: 'undead-spells-3',
      name: 'Undead Spells',
      level: 3,
      text: 'You always have these spells prepared. Warlock 3: Bane, Blindness/Deafness, Phantasmal Force, Ray of Sickness. 5: Speak with Dead, Summon Undead. 7: Greater Invisibility, Phantasmal Killer. 9: Antilife Shell, Cloudkill.',
      grants: { spells: [{ id: 'bane' }, { id: 'blindness-deafness' }, { id: 'phantasmal-force' }, { id: 'ray-of-sickness' }] },
    },
    laterSpells('undead', 5, 'Speak with Dead and Summon Undead', ['speak-with-dead', 'summon-undead']),
    laterSpells('undead', 7, 'Greater Invisibility and Phantasmal Killer', ['greater-invisibility', 'phantasmal-killer']),
    laterSpells('undead', 9, 'Antilife Shell and Cloudkill', ['antilife-shell', 'cloudkill']),
    {
      id: 'form-of-dread',
      name: 'Form of Dread',
      level: 3,
      activation: 'bonus',
      uses: { count: 'mod:cha', recharge: 'long' },
      roll: { dice: '1d10+{level}', kind: 'temp' },
      text: 'Transform for 1 minute (ends if you are Incapacitated or choose to end it). You gain 1d10 + your Warlock level Temporary HP, are immune to Frightened (ending it if present), and once per turn a creature you hit with an attack roll makes a WIS save or is Frightened until the end of your next turn.',
    },
    {
      id: 'grave-touched',
      name: 'Grave Touched',
      level: 6,
      text: "Necrotic damage from your attacks and Warlock spells and features ignores Resistance, and once per turn you can change a damaging spell's type to Necrotic. In Form of Dread, once per turn a hit that deals Necrotic damage rolls one extra damage die. You don't need to eat, drink, breathe or sleep for Exhaustion purposes, and magic can't put you to sleep.",
    },
    {
      id: 'necrotic-husk',
      name: 'Necrotic Husk',
      level: 10,
      uses: { count: 1, recharge: 'short' },
      roll: { dice: '2d10+{mod:cha}', kind: 'damage', label: 'Necrotic' },
      text: 'You have Resistance to Necrotic damage (immunity in Form of Dread). When you drop to 0 HP without dying outright, creatures you choose in a 30-foot Emanation make a CON save, taking 2d10 + your CHA modifier Necrotic damage on a failure or half on a success; you return to HP equal to twice your Warlock level and gain 1 Exhaustion level.',
      grants: { resistances: ['necrotic'] },
    },
    {
      id: 'superior-dread',
      name: 'Superior Dread',
      level: 14,
      text: 'In Form of Dread you have Resistance to Bludgeoning, Piercing and Slashing damage and a Fly Speed equal to your Speed with hover; you can pass through creatures and objects as Difficult Terrain but take 1d10 Force damage if you end your turn inside one. Your Warlock Conjuration and Necromancy spells also need no components except costly or consumed Materials.',
    },
  ],
};

/** A Cleric domain a Vestige warlock borrows: spells at Warlock levels 3, 5, 7 and 9. */
const domain = (id: string, name: string, spells: [string, string[]][]): OptionDef => ({
  id,
  name,
  text: spells.map(([names], i) => `Level ${[3, 5, 7, 9][i]}: ${names}.`).join(' '),
  grants: { spells: spells[0][1].map((s) => ({ id: s })) },
  features: spells.slice(1).map(([, ids], i) => ({
    id: `${id}-${[5, 7, 9][i]}`,
    name: `${name} spells (level ${[5, 7, 9][i]})`,
    level: [5, 7, 9][i],
    hidden: true,
    text: '',
    grants: { spells: ids.map((s) => ({ id: s })) },
  })),
});

export const vestigePatron: SubclassDef = {
  id: 'vestige',
  classId: 'warlock',
  name: 'Vestige Patron',
  source: 'arcanaUnleashed',
  summary: 'Bound to the last remnant of a fallen god: a small divine companion and a borrowed Cleric domain.',
  features: [
    {
      id: 'vestige-companion',
      name: 'Vestige Companion',
      level: 3,
      activation: 'bonus',
      text: "A Small, friendly companion (Vestige Companion stat block) obeys you; it acts on your turn but only Dodges unless you command it with a Bonus Action, and you can give up one attack of your Attack action for its Vestige's Strike. At 0 HP it vanishes; a 1-minute ceremony returns it at full HP. A Magic action dismisses or recalls it, and after a Long Rest you can change its look and type.",
      choices: [
        {
          id: 'type',
          kind: 'option',
          count: 1,
          label: 'Companion creature type',
          options: [
            { id: 'celestial', name: 'Celestial', text: 'Your companion is a Celestial.' },
            { id: 'fiend', name: 'Fiend', text: 'Your companion is a Fiend.' },
            { id: 'undead', name: 'Undead', text: 'Your companion is an Undead.' },
          ],
        },
      ],
    },
    {
      id: 'vestige-spells',
      name: 'Vestige Spells',
      level: 3,
      text: 'Choose a Cleric domain. Its Domain spells count as Warlock spells for you and are always prepared at Warlock levels 3, 5, 7 and 9.',
      choices: [
        {
          id: 'domain',
          kind: 'option',
          count: 1,
          label: 'Choose a Cleric domain',
          options: [
            domain('life', 'Life', [
              ['Aid, Bless, Cure Wounds, Lesser Restoration', ['aid', 'bless', 'cure-wounds', 'lesser-restoration']],
              ['Mass Healing Word, Revivify', ['mass-healing-word', 'revivify']],
              ['Aura of Life, Death Ward', ['aura-of-life', 'death-ward']],
              ['Greater Restoration, Mass Cure Wounds', ['greater-restoration', 'mass-cure-wounds']],
            ]),
            domain('light', 'Light', [
              ['Burning Hands, Faerie Fire, Scorching Ray, See Invisibility', ['burning-hands', 'faerie-fire', 'scorching-ray', 'see-invisibility']],
              ['Daylight, Fireball', ['daylight', 'fireball']],
              ['Arcane Eye, Wall of Fire', ['arcane-eye', 'wall-of-fire']],
              ['Flame Strike, Scrying', ['flame-strike', 'scrying']],
            ]),
            domain('trickery', 'Trickery', [
              ['Charm Person, Disguise Self, Invisibility, Pass without Trace', ['charm-person', 'disguise-self', 'invisibility', 'pass-without-trace']],
              ['Hypnotic Pattern, Nondetection', ['hypnotic-pattern', 'nondetection']],
              ['Confusion, Dimension Door', ['confusion', 'dimension-door']],
              ['Dominate Person, Modify Memory', ['dominate-person', 'modify-memory']],
            ]),
            domain('war', 'War', [
              ['Guiding Bolt, Magic Weapon, Shield of Faith, Spiritual Weapon', ['guiding-bolt', 'magic-weapon', 'shield-of-faith', 'spiritual-weapon']],
              ["Crusader's Mantle, Spirit Guardians", ['crusaders-mantle', 'spirit-guardians']],
              ['Fire Shield, Freedom of Movement', ['fire-shield', 'freedom-of-movement']],
              ['Hold Monster, Steel Wind Strike', ['hold-monster', 'steel-wind-strike']],
            ]),
          ],
        },
      ],
    },
    {
      id: 'vestige-power',
      name: 'Vestige Power',
      level: 6,
      text: "Your companion's Divine Power recharges when you finish a Short or Long Rest or use Magical Cunning. While within 30 feet of it, you have Resistance to its damage type(s).",
    },
    {
      id: 'vestige-recovery',
      name: 'Vestige Recovery',
      level: 10,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: 'When your companion would drop to 0 HP, expend a Pact Magic slot to restore it to full HP instead; it then teleports to an unoccupied space you can see within 30 feet.',
    },
    {
      id: 'semblance-of-life',
      name: 'Semblance of Life',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "Within 90 feet of your companion, take a Magic action to turn it for 1 hour into a Celestial, Fiendish or Undead Spirit matching its type (from Summon Celestial, Summon Fiend or Summon Undead) at a spell level of half your Warlock level (round down, max 9). It keeps its personality, Divine Power, HP and Hit Dice and gains Temporary HP equal to the spirit's HP; it reverts early when those run out.",
    },
  ],
};

export const WARLOCK_SUBCLASSES: SubclassDef[] = [archfeyPatron, celestialPatron, greatOldOnePatron, undeadPatron, vestigePatron];
