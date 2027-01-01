/**
 * 2014 subclasses, part 1: every official 2014 Barbarian path, Bard college and Cleric domain, plus the
 * Plane Shift: Amonkhet domains (unofficial). Feature levels are the 2014 ones; the builder moves any
 * feature below the 2024 class's subclass level up to it. Text is our own short summary of the rules.
 */
import type { FeatureDef, SubclassDef } from '../types';

const ALL_LISTS = ['cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard'];

/**
 * Domain spells at the 2014 cleric levels 1/3/5/7/9: a visible feature listing them all that grants the
 * first pair, then hidden features granting the rest.
 */
function domainSpells(sub: string, name: string, text: string, table: [number, string[]][]): FeatureDef[] {
  return table.map(([level, ids], i) =>
    i === 0
      ? { id: `${sub}-spells-${level}`, name, level, text: `You always have these spells prepared. ${text}`, grants: { spells: ids.map((id) => ({ id })) } }
      : { id: `${sub}-spells-${level}`, name, level, hidden: true, text: 'More domain spells are always prepared.', grants: { spells: ids.map((id) => ({ id })) } },
  );
}

/** The 2014 Divine Strike at cleric level 8; it takes the place of the 2024 Blessed Strikes. */
function divineStrike(damage: string): FeatureDef {
  return {
    id: 'divine-strike',
    name: 'Divine Strike',
    level: 8,
    replaces: ['blessed-strikes', 'improved-blessed-strikes'],
    roll: { dice: '{at:8=1d8,14=2d8}', kind: 'damage', label: damage.replace(/ damage$/i, ''), onHit: { oncePerTurn: true } },
    text: `Once on each of your turns when you hit a creature with a weapon attack, the attack deals an extra 1d8 ${damage} (2d8 from level 14).`,
  };
}

/** The 2014 Potent Spellcasting at cleric level 8; it takes the place of the 2024 Blessed Strikes. */
const POTENT_SPELLCASTING: FeatureDef = {
  id: 'potent-spellcasting',
  name: 'Potent Spellcasting',
  level: 8,
  replaces: ['blessed-strikes', 'improved-blessed-strikes'],
  text: 'Add your Wisdom modifier to the damage you deal with any Cleric cantrip.',
  grants: { spellBonus: { damage: { ability: 'wis', cantripsOnly: true, classes: ['cleric'] } } },
};

// ---------------------------------------------------------------------------------------------
// Barbarian

const ancestralGuardian: SubclassDef = {
  id: 'ancestral-guardian-2014',
  classId: 'barbarian',
  name: 'Path of the Ancestral Guardian (2014)',
  source: 'xge2014',
  summary: 'A barbarian whose rage calls up ancestral warriors that hinder foes and shield allies. (2014)',
  features: [
    {
      id: 'ancestral-protectors',
      name: 'Ancestral Protectors',
      level: 3,
      roll: { dice: '', kind: 'other', label: 'Disadvantage on attacks not against you; others it hits resist the damage', onHit: { oncePerTurn: true, whileEffect: 'rage' } },
      text: 'While raging, the first creature you hit with an attack on your turn is harried by spectral warriors until the start of your next turn: it has Disadvantage on attack rolls that are not against you, and anyone other than you that it hits has Resistance to that damage. The effect ends early if your rage ends.',
    },
    {
      id: 'spirit-shield',
      roll: { dice: '{at:6=2d6,10=3d6,14=4d6}', kind: 'other', label: 'Damage prevented' },
      name: 'Spirit Shield',
      level: 6,
      activation: 'reaction',
      text: 'While raging, when a creature you can see within 30 feet takes damage, you can use your Reaction to reduce that damage by 2d6 (3d6 from level 10, 4d6 from level 14).',
    },
    {
      id: 'consult-the-spirits',
      name: 'Consult the Spirits',
      level: 10,
      uses: { count: 1, recharge: 'short' },
      text: 'You can cast Augury or Clairvoyance without a spell slot or Material components, using Wisdom; Clairvoyance sends an invisible ancestral spirit to the spot instead of a sensor. Once per Short or Long Rest.',
      grants: { spells: [{ id: 'augury', ability: 'wis' }, { id: 'clairvoyance', ability: 'wis' }] },
    },
    {
      id: 'vengeful-ancestors',
      name: 'Vengeful Ancestors',
      level: 14,
      text: 'When Spirit Shield reduces the damage of an attack, the attacker takes Force damage equal to the amount prevented.',
    },
  ],
};

const battlerager: SubclassDef = {
  id: 'battlerager',
  classId: 'barbarian',
  name: 'Path of the Battlerager',
  source: 'scag2014',
  summary: 'A dwarf barbarian who hurls themself into battle in spiked armor. Dwarves only, unless the GM lifts it. (2014)',
  features: [
    {
      id: 'battlerager-armor',
      roll: { dice: '1d4', kind: 'damage', label: 'Piercing' },
      name: 'Battlerager Armor',
      level: 3,
      activation: 'bonus',
      text: 'While raging in spiked armor, you can take a Bonus Action to make a melee weapon attack with the spikes against a target within 5 feet: 1d4 Piercing on a hit, using Strength for attack and damage. When you grapple a creature with the Attack action and succeed, it also takes 3 Piercing damage.',
    },
    {
      id: 'reckless-abandon',
      name: 'Reckless Abandon',
      level: 6,
      text: 'When you use Reckless Attack while raging, you gain Temporary Hit Points equal to your CON modifier (minimum 1). Any left over vanish when the rage ends.',
    },
    {
      id: 'battlerager-charge',
      name: 'Battlerager Charge',
      level: 10,
      activation: 'bonus',
      text: 'While raging, you can take the Dash action as a Bonus Action.',
    },
    {
      id: 'spiked-retribution',
      name: 'Spiked Retribution',
      level: 14,
      text: 'While raging in spiked armor and not Incapacitated, a creature within 5 feet that hits you with a melee attack takes 3 Piercing damage.',
    },
  ],
};

const beast: SubclassDef = {
  id: 'beast',
  classId: 'barbarian',
  name: 'Path of the Beast',
  source: 'tce2014',
  summary: 'A barbarian whose rage unleashes a bestial form with bite, claws or tail. (2014)',
  features: [
    {
      id: 'form-of-the-beast',
      name: 'Form of the Beast',
      level: 3,
      text: 'When you rage you grow a natural weapon until it ends (choose each time); it is a simple melee weapon using Strength. Bite: 1d8 Piercing; once per turn when it damages a creature while you are below half your Hit Points, you regain HP equal to your Proficiency Bonus. Claws: 1d6 Slashing per empty hand; once per turn when you attack with a claw as part of the Attack action, make one extra claw attack. Tail: 1d8 Piercing with Reach; when a creature you can see within 10 feet hits you, use your Reaction to roll a d8 and add it to your AC against that attack.',
    },
    {
      id: 'bestial-soul',
      name: 'Bestial Soul',
      level: 6,
      text: 'Your natural weapons count as magical for overcoming resistance and immunity. When you finish a Short or Long Rest, pick one until your next rest: a Swim Speed equal to your Speed and water breathing; a Climb Speed equal to your Speed and climbing hard surfaces (even ceilings) without checks; or, once per turn when you jump, a STR (Athletics) check that adds its total in feet to the jump.',
    },
    {
      id: 'infectious-fury',
      roll: { dice: '2d12', kind: 'damage', label: 'Psychic (natural weapon hit, failed WIS save)', onHit: { spends: true, whileEffect: 'rage' } },
      name: 'Infectious Fury',
      level: 10,
      uses: { count: 'pb', recharge: 'long' },
      text: 'While raging, when you hit a creature with a natural weapon, it makes a WIS save (DC 8 + CON modifier + Proficiency Bonus). On a failure, choose: it uses its Reaction to make a melee attack against another creature you pick that you can see, or it takes 2d12 Psychic damage. Uses equal your Proficiency Bonus per Long Rest.',
    },
    {
      id: 'call-the-hunt',
      name: 'Call the Hunt',
      level: 14,
      uses: { count: 'pb', recharge: 'long' },
      text: 'When you rage, choose willing creatures you can see within 30 feet, up to your CON modifier (minimum 1). You gain 5 Temporary Hit Points per creature that accepts. Until the rage ends, once on each of their turns, each of them can add 1d6 to the damage of an attack roll that hits. Uses equal your Proficiency Bonus per Long Rest.',
    },
  ],
};

const berserker: SubclassDef = {
  id: 'berserker-2014',
  classId: 'barbarian',
  name: 'Path of the Berserker (2014)',
  source: 'phb2014',
  summary: 'A barbarian who throws themself into a frenzy at the cost of Exhaustion. (2014)',
  features: [
    {
      id: 'frenzy',
      name: 'Frenzy',
      level: 3,
      activation: 'bonus',
      text: 'When you rage you can choose to frenzy: for the rest of the rage, on each of your turns after this one you can make one melee weapon attack as a Bonus Action. When the rage ends you gain one level of Exhaustion.',
    },
    {
      id: 'mindless-rage',
      name: 'Mindless Rage',
      level: 6,
      text: "While raging you can't be Charmed or Frightened; if you are when you start raging, the effect is suspended for the rage.",
    },
    {
      id: 'intimidating-presence',
      name: 'Intimidating Presence',
      level: 10,
      activation: 'action',
      text: "As an action, pick a creature within 30 feet that can see or hear you; it makes a WIS save (DC 8 + Proficiency Bonus + CHA modifier) or is Frightened of you until the end of your next turn. You can spend your action on later turns to extend it; it ends if the creature ends its turn out of sight or over 60 feet away. A creature that succeeds can't be affected again for 24 hours.",
    },
    {
      id: 'retaliation',
      name: 'Retaliation',
      level: 14,
      activation: 'reaction',
      text: 'When a creature within 5 feet damages you, you can use your Reaction to make one melee weapon attack against it.',
    },
  ],
};

const giant: SubclassDef = {
  id: 'giant',
  classId: 'barbarian',
  name: 'Path of the Giant',
  source: 'bgg2014',
  summary: 'A barbarian who grows to giant size in rage and wields weapons charged with elemental power. (2014)',
  features: [
    {
      id: 'giants-power',
      name: "Giant's Power",
      level: 3,
      text: 'You learn Giant (or another language if you know it) and either Druidcraft or Thaumaturgy, using Wisdom.',
      grants: { languages: ['Giant'] },
      choices: [
        {
          id: 'cantrip',
          kind: 'option',
          count: 1,
          label: 'Choose a cantrip',
          options: [
            { id: 'druidcraft', name: 'Druidcraft', text: 'You know Druidcraft, using Wisdom.', grants: { spells: [{ id: 'druidcraft', ability: 'wis' }] } },
            { id: 'thaumaturgy', name: 'Thaumaturgy', text: 'You know Thaumaturgy, using Wisdom.', grants: { spells: [{ id: 'thaumaturgy', ability: 'wis' }] } },
          ],
        },
      ],
    },
    {
      id: 'giants-havoc',
      name: "Giant's Havoc",
      level: 3,
      text: "While raging: add your Rage Damage bonus to ranged attacks with thrown weapons that use Strength, your reach grows by 5 feet, and if you are smaller than Large you become Large (with your gear) if there's room.",
    },
    {
      id: 'elemental-cleaver',
      roll: { dice: '{at:6=1d6,14=2d6}', kind: 'damage', onHit: { name: 'Elemental Cleaver (while raging)', whileEffect: 'rage' } },
      name: 'Elemental Cleaver',
      level: 6,
      text: 'When you rage, infuse a weapon you hold with Acid, Cold, Fire, Lightning or Thunder: during the rage it deals that type, +1d6 of it on a hit, and gains the Thrown property (20/60), flying back to your hand after a throw. A Bonus Action changes the type. Suppressed while someone else wields it.',
    },
    {
      id: 'mighty-impel',
      name: 'Mighty Impel',
      level: 10,
      activation: 'bonus',
      text: "While raging, as a Bonus Action move a Medium or smaller creature within your reach to an unoccupied space you can see within 30 feet of you. An unwilling one makes a STR save (DC 8 + Proficiency Bonus + STR modifier) to resist. If it lands where nothing supports it, it falls, takes falling damage and lands Prone.",
    },
    {
      id: 'demiurgic-colossus',
      name: 'Demiurgic Colossus',
      level: 14,
      text: 'When you rage your reach grows by 10 feet instead, you can become Large or Huge, and Mighty Impel works on Large or smaller creatures. Elemental Cleaver deals 2d6 extra instead.',
    },
  ],
};

const stormHerald: SubclassDef = {
  id: 'storm-herald-2014',
  classId: 'barbarian',
  name: 'Path of the Storm Herald (2014)',
  source: 'xge2014',
  summary: 'A barbarian wrapped in a raging aura of desert heat, sea storm or tundra cold. (2014)',
  features: [
    {
      id: 'storm-aura',
      name: 'Storm Aura',
      level: 3,
      activation: 'bonus',
      text: 'While raging you give off a 10-foot aura; it activates when you start raging and again as a Bonus Action on later turns. Saves use DC 8 + Proficiency Bonus + CON modifier. Pick an environment (you can change it when you gain a Barbarian level). Desert: every other creature in the aura takes 2 Fire (3 at level 5, 4 at 10, 5 at 15, 6 at 20). Sea: one other creature in it makes a DEX save, 1d6 Lightning, half on a success (2d6 at 10, 3d6 at 15, 4d6 at 20). Tundra: each creature you choose in it gains 2 Temporary Hit Points (3 at 5, 4 at 10, 5 at 15, 6 at 20).',
      choices: [
        {
          id: 'environment',
          kind: 'option',
          count: 1,
          label: 'Choose a storm environment',
          options: [
            {
              id: 'desert',
              name: 'Desert',
              text: 'Your aura burns with heat.',
              features: [
                {
                  id: 'storm-soul-desert',
                  name: 'Storm Soul: Desert',
                  level: 6,
                  text: "You have Resistance to Fire damage and ignore extreme heat. As an action, touch an unattended flammable object to set it alight.",
                  grants: { resistances: ['fire'] },
                },
                {
                  id: 'raging-storm-desert',
                  name: 'Raging Storm: Desert',
                  level: 14,
                  activation: 'reaction',
                  text: 'When a creature in your aura hits you, use your Reaction to force a DEX save; on a failure it takes Fire damage equal to half your Barbarian level.',
                },
              ],
            },
            {
              id: 'sea',
              name: 'Sea',
              text: 'Your aura crackles with lightning and spray.',
              features: [
                {
                  id: 'storm-soul-sea',
                  name: 'Storm Soul: Sea',
                  level: 6,
                  text: 'You have Resistance to Lightning damage, can breathe underwater and have a Swim Speed of 30 feet.',
                  grants: { resistances: ['lightning'], senses: ['Swim Speed 30 ft', 'Breathe underwater'] },
                },
                {
                  id: 'raging-storm-sea',
                  name: 'Raging Storm: Sea',
                  level: 14,
                  activation: 'reaction',
                  text: 'When you hit a creature in your aura with an attack, use your Reaction to force a STR save; on a failure it is knocked Prone.',
                },
              ],
            },
            {
              id: 'tundra',
              name: 'Tundra',
              text: 'Your aura bites with frost.',
              features: [
                {
                  id: 'storm-soul-tundra',
                  name: 'Storm Soul: Tundra',
                  level: 6,
                  text: 'You have Resistance to Cold damage and ignore extreme cold. As an action, touch water to freeze up to a 5-foot cube of it for 1 minute.',
                  grants: { resistances: ['cold'] },
                },
                {
                  id: 'raging-storm-tundra',
                  name: 'Raging Storm: Tundra',
                  level: 14,
                  text: 'Whenever your aura activates, pick a creature you can see in it; it makes a STR save or its Speed is 0 until the start of your next turn.',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'storm-soul',
      name: 'Storm Soul',
      level: 6,
      text: 'You gain the resistance and benefit of your chosen environment (see its Storm Soul feature).',
    },
    {
      id: 'shielding-storm',
      name: 'Shielding Storm',
      level: 10,
      text: 'Each creature you choose has the damage resistance of your Storm Soul while it is in your Storm Aura.',
    },
    {
      id: 'raging-storm',
      name: 'Raging Storm',
      level: 14,
      text: 'Your aura gains the extra effect of your chosen environment (see its Raging Storm feature).',
    },
  ],
};

const totemWarrior: SubclassDef = {
  id: 'totem-warrior',
  classId: 'barbarian',
  name: 'Path of the Totem Warrior',
  source: 'phb2014',
  summary: 'A barbarian guided by animal spirits: Bear, Eagle, Wolf, and the Elk and Tiger from the Sword Coast guide. (2014)',
  features: [
    {
      id: 'spirit-seeker',
      name: 'Spirit Seeker',
      level: 3,
      text: 'You can cast Beast Sense and Speak with Animals, but only as rituals.',
      grants: { spells: [{ id: 'beast-sense', ability: 'wis' }, { id: 'speak-with-animals', ability: 'wis' }] },
    },
    {
      id: 'totem-spirit',
      name: 'Totem Spirit',
      level: 3,
      text: 'Choose a totem animal; its benefit applies while you rage.',
      choices: [
        {
          id: 'totem',
          kind: 'option',
          count: 1,
          label: 'Choose a totem spirit',
          options: [
            { id: 'bear', name: 'Bear', text: 'While raging, you have Resistance to every damage type except Psychic.' },
            { id: 'eagle', name: 'Eagle', text: 'While raging and not in heavy armor, other creatures have Disadvantage on Opportunity Attacks against you, and you can Dash as a Bonus Action.' },
            { id: 'elk', name: 'Elk', text: 'While raging and not in heavy armor, your walking Speed rises by 15 feet. (Sword Coast Adventurer\'s Guide)' },
            { id: 'tiger', name: 'Tiger', text: 'While raging, add 10 feet to your long jump and 3 feet to your high jump. (Sword Coast Adventurer\'s Guide)' },
            { id: 'wolf', name: 'Wolf', text: 'While raging, your friends have Advantage on melee attack rolls against hostile creatures within 5 feet of you.' },
          ],
        },
      ],
    },
    {
      id: 'aspect-of-the-beast',
      name: 'Aspect of the Beast',
      level: 6,
      text: 'Choose a totem animal (it can differ from your Totem Spirit) for a lasting benefit.',
      choices: [
        {
          id: 'aspect',
          kind: 'option',
          count: 1,
          label: 'Choose an aspect',
          options: [
            { id: 'bear', name: 'Bear', text: 'Your carrying capacity doubles, and you have Advantage on Strength checks to push, pull, lift or break things.' },
            { id: 'eagle', name: 'Eagle', text: 'You see up to 1 mile away as clearly as 100 feet, and Dim Light gives no Disadvantage on your Perception checks.' },
            { id: 'elk', name: 'Elk', text: 'Mounted or on foot, your travel pace doubles, as does that of up to ten companions within 60 feet who are not slowed.' },
            {
              id: 'tiger',
              name: 'Tiger',
              text: 'You gain proficiency in two skills from Athletics, Acrobatics, Stealth and Survival.',
              choices: [{ id: 'skills', kind: 'skill', count: 2, from: ['athletics', 'acrobatics', 'stealth', 'survival'] }],
            },
            { id: 'wolf', name: 'Wolf', text: 'You can track creatures at a fast pace and move stealthily at a normal pace.' },
          ],
        },
      ],
    },
    {
      id: 'spirit-walker',
      name: 'Spirit Walker',
      level: 10,
      text: 'You can cast Commune with Nature, but only as a ritual.',
      grants: { spells: [{ id: 'commune-with-nature', ability: 'wis' }] },
    },
    {
      id: 'totemic-attunement',
      name: 'Totemic Attunement',
      level: 14,
      text: 'Choose a totem animal (it can differ from earlier picks); its benefit applies while you rage.',
      choices: [
        {
          id: 'attunement',
          kind: 'option',
          count: 1,
          label: 'Choose a totemic attunement',
          options: [
            { id: 'bear', name: 'Bear', text: 'Hostile creatures within 5 feet that can see or hear you have Disadvantage on attacks against anyone but you or another creature with this feature (not against foes immune to being Frightened).' },
            { id: 'eagle', name: 'Eagle', text: 'You have a Fly Speed equal to your walking Speed, but you fall if you end your turn in the air with nothing holding you up.' },
            { id: 'elk', name: 'Elk', text: 'As a Bonus Action, move through the space of a Large or smaller creature; it makes a STR save (DC 8 + STR modifier + Proficiency Bonus) or is knocked Prone and takes 1d12 + STR modifier Bludgeoning.' },
            { id: 'tiger', name: 'Tiger', text: 'If you move at least 20 feet straight toward a Large or smaller target right before a melee weapon attack against it, you can make one more melee weapon attack against it as a Bonus Action.' },
            { id: 'wolf', name: 'Wolf', text: 'When you hit a Large or smaller creature with a melee weapon attack, you can knock it Prone as a Bonus Action.' },
          ],
        },
      ],
    },
  ],
};

const wildMagicBarbarian: SubclassDef = {
  id: 'wild-magic-barbarian',
  classId: 'barbarian',
  name: 'Path of Wild Magic',
  source: 'tce2014',
  summary: 'A barbarian whose rage sets off random surges of wild magic. (2014)',
  features: [
    {
      id: 'magic-awareness',
      name: 'Magic Awareness',
      level: 3,
      activation: 'action',
      uses: { count: 'pb', recharge: 'long' },
      text: "As an action, until the end of your next turn you sense the location of every spell and magic item within 60 feet that isn't behind Total Cover, and the school of any spell you sense. Uses equal your Proficiency Bonus per Long Rest.",
    },
    {
      id: 'wild-surge',
      name: 'Wild Surge',
      level: 3,
      text: "When you rage, roll a d8 for a surge (saves use DC 8 + Proficiency Bonus + CON modifier); effects last until the rage ends. 1: creatures you choose within 30 feet make a CON save or take 1d12 Necrotic, and you gain 1d12 Temporary HP. 2: teleport up to 30 feet to a space you can see; repeat as a Bonus Action each turn. 3: a spirit appears next to a creature you can see within 30 feet and bursts at the end of the turn: DEX save or 1d6 Force to each creature within 5 feet of it; summon another as a Bonus Action each turn. 4: a held weapon deals Force, gains Light and Thrown (20/60) and returns to your hand at the end of the turn. 5: any creature that hits you with an attack roll takes 1d6 Force. 6: you and allies within 10 feet gain +1 AC. 7: the ground within 15 feet of you is Difficult Terrain for your enemies. 8: another creature you can see within 30 feet makes a CON save or takes 1d6 Radiant and is Blinded until the start of your next turn; repeat as a Bonus Action each turn.",
    },
    {
      id: 'bolstering-magic',
      name: 'Bolstering Magic',
      level: 6,
      activation: 'action',
      uses: { count: 'pb', recharge: 'long' },
      text: 'As an action, touch a creature (you included) and pick one: for 10 minutes it adds 1d3 to its attack rolls and ability checks; or roll 1d3 and it regains one expended spell slot of that level or lower (a creature can get this only once per Long Rest). Uses equal your Proficiency Bonus per Long Rest.',
    },
    {
      id: 'unstable-backlash',
      name: 'Unstable Backlash',
      level: 10,
      activation: 'reaction',
      text: 'While raging, right after you take damage or fail a saving throw, you can use your Reaction to roll a new Wild Surge, replacing your current effect.',
    },
    {
      id: 'controlled-surge',
      name: 'Controlled Surge',
      level: 14,
      text: 'When you roll a Wild Surge, roll twice and pick either effect; on a double you can choose any effect on the table.',
    },
  ],
};

const zealot: SubclassDef = {
  id: 'zealot-2014',
  classId: 'barbarian',
  name: 'Path of the Zealot (2014)',
  source: 'xge2014',
  summary: 'A barbarian fuelled by divine fury who is hard to kill and easy to bring back. (2014)',
  features: [
    {
      id: 'divine-fury',
      roll: { dice: '1d6+{at:3=1,4=2,6=3,8=4,10=5,12=6,14=7,16=8,18=9,20=10}', kind: 'damage', label: 'Necrotic or Radiant', onHit: { oncePerTurn: true, name: 'Divine Fury (while raging)', whileEffect: 'rage' } },
      name: 'Divine Fury',
      level: 3,
      text: 'While raging, the first creature you hit with a weapon attack on each of your turns takes an extra 1d6 + half your Barbarian level damage, Necrotic or Radiant (chosen when you gain this feature).',
    },
    {
      id: 'warrior-of-the-gods',
      name: 'Warrior of the Gods',
      level: 3,
      text: 'Spells cast to bring you back to life need no Material components.',
    },
    {
      id: 'fanatical-focus',
      name: 'Fanatical Focus',
      level: 6,
      text: 'Once per rage, when you fail a saving throw, you can reroll it and must use the new roll.',
    },
    {
      id: 'zealous-presence',
      name: 'Zealous Presence',
      level: 10,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, up to ten creatures of your choice within 60 feet that can hear you have Advantage on attack rolls and saving throws until the start of your next turn. Once per Long Rest.',
    },
    {
      id: 'rage-beyond-death',
      name: 'Rage Beyond Death',
      level: 14,
      text: "While raging, dropping to 0 Hit Points doesn't knock you out. You still make death saving throws and suffer damage at 0 HP, but you die only if the rage ends while you are still at 0 HP and have failed three death saves.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Bard

const creation: SubclassDef = {
  id: 'creation-2014',
  classId: 'bard',
  name: 'College of Creation',
  source: 'tce2014',
  summary: 'A bard who sings the Song of Creation to conjure items and animate them to dance. (2014)',
  features: [
    {
      id: 'mote-of-potential',
      name: 'Mote of Potential',
      level: 3,
      text: "When you give Bardic Inspiration, a Tiny harmless mote can orbit the creature until the die is used. Ability check: it rolls the die twice and uses either. Attack roll: the target and creatures of your choice within 5 feet of it make a CON save against your spell save DC or take Thunder damage equal to the die roll. Saving throw: it gains Temporary Hit Points equal to the die roll + your CHA modifier (minimum 1).",
    },
    {
      id: 'performance-of-creation',
      name: 'Performance of Creation',
      level: 3,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "As an action, create a nonmagical Medium or smaller item worth up to 20 gp × your Bard level in an unoccupied space within 10 feet; it lasts a number of hours equal to your Proficiency Bonus, and only one exists at a time. Once per Long Rest, or again by expending a level 2+ spell slot. The size limit becomes Large at level 6 and Huge at level 14.",
    },
    {
      id: 'animating-performance',
      name: 'Animating Performance',
      level: 6,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "As an action, animate a Large or smaller nonmagical item within 30 feet that no one wears or carries, for 1 hour. Dancing Item: Construct, AC 16, HP 10 + 5 × Bard level, Speed 30 ft, fly 30 ft (hover), STR 18 DEX 14 CON 16 INT 4 WIS 10 CHA 6, immune to Poison and Psychic damage and to Charmed, Exhaustion, Frightened and Poisoned, Darkvision 60 ft; it can't change form, can raise or lower by 10 feet the Speed of a creature starting its turn within 10 feet, and its Slam uses your spell attack bonus for 1d10 + PB Force. It acts after you and only Dodges unless you command it with a Bonus Action (or as part of giving Bardic Inspiration). Once per Long Rest, or again by expending a level 3+ spell slot.",
    },
    {
      id: 'creative-crescendo',
      name: 'Creative Crescendo',
      level: 14,
      text: 'Performance of Creation makes several items at once, up to your CHA modifier (minimum 2); only one can be of the maximum size, the rest Small or Tiny. It no longer has a gp limit.',
    },
  ],
};

const eloquence: SubclassDef = {
  id: 'eloquence',
  classId: 'bard',
  name: 'College of Eloquence',
  source: 'mot2014',
  summary: "A master orator whose words sway any listener (Mythic Odysseys of Theros, reprinted in Tasha's). (2014)",
  features: [
    {
      id: 'silver-tongue',
      name: 'Silver Tongue',
      level: 3,
      text: 'When you make a CHA (Persuasion) or CHA (Deception) check, treat a d20 roll of 9 or lower as a 10.',
      grants: { mods: [{ target: 'check', value: 0, skill: 'persuasion', minD20: 10 }, { target: 'check', value: 0, skill: 'deception', minD20: 10 }] },
    },
    {
      id: 'unsettling-words',
      name: 'Unsettling Words',
      level: 3,
      activation: 'bonus',
      roll: { dice: '1{col:bardic-die}', kind: 'other', label: 'Subtracted from its next save' },
      text: 'As a Bonus Action, expend a Bardic Inspiration use and pick a creature you can see within 60 feet: roll the die, and it subtracts the result from the next saving throw it makes before the start of your next turn.',
    },
    {
      id: 'unfailing-inspiration',
      name: 'Unfailing Inspiration',
      level: 6,
      text: 'When a creature adds your Bardic Inspiration die to a check, attack or save and still fails, it keeps the die.',
    },
    {
      id: 'universal-speech',
      name: 'Universal Speech',
      level: 6,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As an action, up to your CHA modifier (minimum 1) creatures within 60 feet can understand you for 1 hour, whatever language you speak. Once per Long Rest, or restore it by expending a level 1+ spell slot.',
    },
    {
      id: 'infectious-inspiration',
      name: 'Infectious Inspiration',
      level: 14,
      activation: 'reaction',
      uses: { count: 'mod:cha', recharge: 'long' },
      text: 'When a creature within 60 feet succeeds on a roll using your Bardic Inspiration die, you can use your Reaction to give a Bardic Inspiration die to another creature (not you) within 60 feet that can hear you, without spending a use. Uses equal your CHA modifier per Long Rest.',
    },
  ],
};

const glamour: SubclassDef = {
  id: 'glamour-2014',
  classId: 'bard',
  name: 'College of Glamour (2014)',
  source: 'xge2014',
  summary: 'A bard touched by fey magic who dazzles, charms and commands. (2014)',
  features: [
    {
      id: 'mantle-of-inspiration',
      roll: { dice: '{at:3=5,5=8,10=11,15=14}', kind: 'temp' },
      name: 'Mantle of Inspiration',
      level: 3,
      activation: 'bonus',
      text: 'As a Bonus Action, expend a Bardic Inspiration use: up to your CHA modifier (minimum 1) creatures within 60 feet that you can see and that can see you each gain 5 Temporary Hit Points (8 at level 5, 11 at 10, 14 at 15) and can use their Reaction to move up to their Speed without provoking Opportunity Attacks.',
    },
    {
      id: 'enthralling-performance',
      name: 'Enthralling Performance',
      level: 3,
      uses: { count: 1, recharge: 'short' },
      text: "After performing for at least 1 minute, pick up to your CHA modifier (minimum 1) Humanoids within 60 feet who watched it all; each makes a WIS save against your spell save DC or is Charmed by you for 1 hour, idolizing you and avoiding violence toward you. It ends if the creature takes damage, you attack it, or it sees you attack or harm its allies. A creature that succeeds doesn't know you tried. Once per Short or Long Rest.",
    },
    {
      id: 'mantle-of-majesty',
      name: 'Mantle of Majesty',
      level: 6,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, cast Command without a spell slot and take on an unearthly beauty for 1 minute (Concentration). During it you can cast Command as a Bonus Action each turn without a slot, and creatures Charmed by you automatically fail their saves against it. Once per Long Rest.',
      grants: { spells: [{ id: 'command' }] },
    },
    {
      id: 'unbreakable-majesty',
      name: 'Unbreakable Majesty',
      level: 14,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: "As a Bonus Action, take on a majestic presence for 1 minute or until you are Incapacitated. The first time each turn a creature attacks you, it makes a CHA save against your spell save DC; on a failure it must pick a new target or the attack is wasted, on a success it has Disadvantage on saves against your spells on your next turn. Once per Short or Long Rest.",
    },
  ],
};

const lore: SubclassDef = {
  id: 'lore-2014',
  classId: 'bard',
  name: 'College of Lore (2014)',
  source: 'phb2014',
  summary: 'A bard who collects knowledge and cuts foes down with words. (2014)',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: 'You gain proficiency in three skills of your choice.',
      choices: [{ id: 'skills', kind: 'skill', count: 3 }],
    },
    {
      id: 'cutting-words',
      roll: { dice: '{at:1=1d6,5=1d8,10=1d10,15=1d12}', kind: 'other', label: 'Subtract from the roll' },
      name: 'Cutting Words',
      level: 3,
      activation: 'reaction',
      text: "When a creature you can see within 60 feet makes an attack roll, ability check or damage roll, you can use your Reaction and expend a Bardic Inspiration use to subtract the die from the roll, after it is rolled but before its outcome is known. Creatures that can't hear you or can't be Charmed are immune.",
    },
    {
      id: 'additional-magical-secrets',
      name: 'Additional Magical Secrets',
      level: 6,
      text: 'Learn two spells from any class lists (cantrips or levels you can cast). They count as Bard spells for you but not against your spells known.',
      choices: [
        {
          id: 'spells',
          kind: 'spell',
          count: 2,
          spellList: 'bard',
          extraLists: ALL_LISTS,
          minSpellLevel: 0,
          maxSpellLevel: 'slots',
          alwaysPrepared: true,
          label: 'Choose 2 spells from any class (cantrips allowed)',
        },
      ],
    },
    {
      id: 'peerless-skill',
      name: 'Peerless Skill',
      level: 14,
      roll: { dice: '1{col:bardic-die}', kind: 'other', label: 'Added to the check' },
      text: 'When you make an ability check, you can expend a Bardic Inspiration use and add the die to the roll, before or after rolling but before the outcome is known.',
    },
  ],
};

const spirits: SubclassDef = {
  id: 'spirits-2014',
  classId: 'bard',
  name: 'College of Spirits (2014)',
  source: 'vrgr2014',
  summary: 'A medium who tells the tales of spirits to heal, harm and confuse. (2014)',
  features: [
    {
      id: 'guiding-whispers',
      name: 'Guiding Whispers',
      level: 3,
      text: "You learn Guidance (not counted against your cantrips known); it has a range of 60 feet when you cast it.",
      grants: { spells: [{ id: 'guidance' }] },
    },
    {
      id: 'spiritual-focus',
      name: 'Spiritual Focus',
      level: 3,
      text: 'You can use a candle, crystal ball, skull, spirit board or tarokka deck as your Spellcasting Focus for Bard spells.',
    },
    {
      id: 'tales-from-beyond',
      name: 'Tales from Beyond',
      level: 3,
      activation: 'bonus',
      text: "Holding your Spiritual Focus, take a Bonus Action and expend a Bardic Inspiration use to roll your Bardic die on the Spirit Tales table. You keep one tale until you bestow it (an action, targeting a creature you can see within 30 feet, possibly you) or finish a rest; rolling again replaces it. Saves use your spell save DC; BI = a roll of your Bardic die. 1 Clever Animal: for 10 minutes it adds a BI to INT, WIS and CHA checks. 2 Renowned Duelist: your melee spell attack deals 2 BI + CHA Force. 3 Beloved Friends: it and one creature within 5 feet of it gain BI + CHA Temp HP. 4 Runaway: it uses its Reaction to teleport 30 feet, and up to your CHA modifier creatures within 30 feet of it may do the same. 5 Avenger: for 1 minute, creatures hitting it in melee take BI Force. 6 Traveler: Temp HP = BI + Bard level; while they last, +10 ft Speed and +1 AC. 7 Beguiler: WIS save or 2 BI Psychic and Incapacitated until the end of its next turn. 8 Phantom: Invisible until the end of its next turn or until it hits; the creature it hits takes BI Necrotic and is Frightened of it until the end of that creature's next turn. 9 Brute: creatures it chooses within 30 feet make STR saves, 3 BI Thunder and Prone (half, not prone, on a success). 10 Dragon: a 30-foot cone, DEX save, 4 BI Fire (half on a success). 11 Angel: heals 2 BI + CHA and ends Blinded, Deafened, Paralyzed, Petrified or Poisoned. 12 Mind-Bender: INT save or 3 BI Psychic and Stunned until the end of its next turn.",
    },
    {
      id: 'spiritual-focus-6',
      name: 'Spiritual Focus (Empowered)',
      level: 6,
      text: 'When a Bard spell you cast through your Spiritual Focus deals damage or restores Hit Points, roll a d6 and add it to one damage or healing roll of the spell.',
    },
    {
      id: 'spirit-session',
      name: 'Spirit Session',
      level: 6,
      uses: { count: 1, recharge: 'long' },
      text: 'With your Spiritual Focus, lead an hour-long ritual (it can be part of a rest) with up to your Proficiency Bonus willing creatures, you included. You temporarily learn one Divination or Necromancy spell from any class, of a level you can cast and no higher than the number of participants; it counts as a Bard spell but not against your spells known, until you start a Long Rest. Once per Long Rest.',
    },
    {
      id: 'mystical-connection',
      name: 'Mystical Connection',
      level: 14,
      text: 'When you roll on the Spirit Tales table, roll twice and pick either; on doubles you can choose any tale.',
    },
  ],
};

const swords: SubclassDef = {
  id: 'swords',
  classId: 'bard',
  name: 'College of Swords',
  source: 'xge2014',
  summary: 'A blade-juggling bard who weaves Bardic Inspiration into flashy weapon flourishes. (2014)',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: 'You gain proficiency with medium armor and the scimitar, and you can use a simple or martial melee weapon you are proficient with as your Spellcasting Focus for Bard spells.',
      grants: { armor: ['medium'], otherWeapons: ['Scimitar'] },
    },
    {
      id: 'fighting-style',
      name: 'Fighting Style',
      level: 3,
      text: 'You adopt the Dueling or Two-Weapon Fighting style.',
      choices: [{ id: 'style', kind: 'feat', count: 1, from: ['dueling', 'two-weapon-fighting'], label: 'Choose Dueling or Two-Weapon Fighting' }],
    },
    {
      id: 'blade-flourish',
      roll: { dice: '{at:1=1d6,5=1d8,10=1d10,15=1d12}', kind: 'damage', onHit: { weapon: 'melee', oncePerTurn: true, name: 'Blade Flourish (Bardic Inspiration)' } },
      name: 'Blade Flourish',
      level: 3,
      text: 'When you take the Attack action, your walking Speed rises by 10 feet until the end of the turn. Once per turn when you hit with a melee weapon attack, you can expend a Bardic Inspiration use for one flourish, adding the die to the damage. Defensive: add the roll to your AC until the start of your next turn. Slashing: the die also deals that much damage of the weapon\'s type to any creature of your choice within 5 feet of you. Mobile: push the target 5 feet + the roll, then you can use your Reaction to move up to your Speed to a space within 5 feet of it.',
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 6,
      text: 'You attack twice instead of once when you take the Attack action on your turn.',
    },
    {
      id: 'masters-flourish',
      name: "Master's Flourish",
      level: 14,
      roll: { dice: '1d6', kind: 'damage', onHit: { weapon: 'melee', oncePerTurn: true, name: "Blade Flourish (Master's Flourish d6)" } },
      text: 'When you use a Blade Flourish, you can roll a d6 and use it instead of expending a Bardic Inspiration use.',
    },
  ],
};

const valor: SubclassDef = {
  id: 'valor-2014',
  classId: 'bard',
  name: 'College of Valor (2014)',
  source: 'phb2014',
  summary: 'A battle-skald who inspires deeds in combat and fights with weapon and spell. (2014)',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: 'You gain proficiency with medium armor, shields and martial weapons.',
      grants: { armor: ['medium', 'shields'], weapons: ['martial'] },
    },
    {
      id: 'combat-inspiration',
      name: 'Combat Inspiration',
      level: 3,
      text: 'A creature holding your Bardic Inspiration die can add it to a weapon damage roll it just made, or, when attacked, use its Reaction to add it to its AC against that attack after seeing the roll but before knowing if it hits.',
    },
    {
      id: 'extra-attack',
      name: 'Extra Attack',
      level: 6,
      text: 'You attack twice instead of once when you take the Attack action on your turn.',
    },
    {
      id: 'battle-magic',
      name: 'Battle Magic',
      level: 14,
      activation: 'bonus',
      text: 'When you use your action to cast a Bard spell, you can make one weapon attack as a Bonus Action.',
    },
  ],
};

const whispers: SubclassDef = {
  id: 'whispers',
  classId: 'bard',
  name: 'College of Whispers',
  source: 'xge2014',
  summary: 'A sinister bard who spreads fear, steals identities and strikes with poisoned words. (2014)',
  features: [
    {
      id: 'psychic-blades',
      name: 'Psychic Blades',
      roll: { dice: '{at:3=2d6,5=3d6,10=5d6,15=8d6}', kind: 'damage', label: 'Psychic', onHit: { oncePerTurn: true } },
      level: 3,
      text: 'Once per round on your turn, when you hit with a weapon attack, you can expend a Bardic Inspiration use to deal an extra 2d6 Psychic damage (3d6 at level 5, 5d6 at 10, 8d6 at 15).',
    },
    {
      id: 'words-of-terror',
      name: 'Words of Terror',
      level: 3,
      uses: { count: 1, recharge: 'short' },
      text: "After speaking with a Humanoid alone for at least 1 minute, it makes a WIS save against your spell save DC or is Frightened of you or a creature you choose for 1 hour, ending if it is attacked or damaged or sees its allies attacked. On a success it doesn't notice the attempt. Once per Short or Long Rest.",
    },
    {
      id: 'mantle-of-whispers',
      name: 'Mantle of Whispers',
      level: 6,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: "When a Humanoid dies within 30 feet, use your Reaction to capture its shadow (kept until used or a Long Rest). As an action, wear it to take the dead person's appearance for 1 hour or until you end it (Bonus Action); you know general facts about its life (not secrets) and gain +5 on Deception checks to pass as it. Once per Short or Long Rest.",
    },
    {
      id: 'shadow-lore',
      name: 'Shadow Lore',
      level: 14,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: "As an action, whisper to one creature within 30 feet; it makes a WIS save against your spell save DC (it succeeds automatically if it can't hear or doesn't share a language with you). On a failure it is Charmed by you for 8 hours or until you or your allies harm it, believing you know its darkest secret, and it obeys your commands short of risking its life or fighting for you. Once per Long Rest.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Cleric

const arcana: SubclassDef = {
  id: 'arcana-2014',
  classId: 'cleric',
  name: 'Arcana Domain (2014)',
  source: 'scag2014',
  summary: 'A cleric of magic itself who learns wizard spells and dispels or banishes otherworldly foes. (2014)',
  features: [
    {
      id: 'arcane-initiate',
      name: 'Arcane Initiate',
      level: 1,
      text: 'You gain proficiency in Arcana and learn two Wizard cantrips, which count as Cleric cantrips for you.',
      grants: { skills: ['arcana'] },
      choices: [{ id: 'cantrips', kind: 'cantrip', count: 2, spellList: 'wizard' }],
    },
    ...domainSpells('arcana', 'Arcana Domain Spells', "Level 1: Detect Magic, Magic Missile. Level 3: Magic Weapon, Nystul's Magic Aura. Level 5: Dispel Magic, Magic Circle. Level 7: Arcane Eye, Leomund's Secret Chest. Level 9: Planar Binding, Teleportation Circle.", [
      [1, ['detect-magic', 'magic-missile']],
      [3, ['magic-weapon', 'arcanists-magic-aura']],
      [5, ['dispel-magic', 'magic-circle']],
      [7, ['arcane-eye', 'secret-chest']],
      [9, ['planar-binding', 'teleportation-circle']],
    ]),
    {
      id: 'arcane-abjuration',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Arcane Abjuration',
      level: 2,
      activation: 'action',
      text: "As an action, one Celestial, Elemental, Fey or Fiend within 30 feet that can see or hear you makes a WIS save or is turned for 1 minute or until it takes damage (it must move away, can't take Reactions, and can only Dash or try to escape). From level 5, a failing creature not on its home plane is banished for 1 minute instead (like Banishment, no Concentration) if its CR is 1/2 or lower (1 at level 8, 2 at 11, 3 at 14, 4 at 17).",
    },
    {
      id: 'spell-breaker',
      name: 'Spell Breaker',
      level: 6,
      text: 'When you restore Hit Points to an ally with a spell of level 1 or higher, you can also end one spell of your choice on that creature whose level is no higher than the slot you used.',
    },
    POTENT_SPELLCASTING,
    {
      id: 'arcane-mastery',
      name: 'Arcane Mastery',
      level: 17,
      text: 'Choose one Wizard spell each of levels 6, 7, 8 and 9. They become domain spells: always prepared and Cleric spells for you.',
      choices: [6, 7, 8, 9].map((lvl) => ({
        id: `spell-${lvl}`,
        kind: 'spell' as const,
        count: 1,
        spellList: 'wizard',
        minSpellLevel: lvl,
        maxSpellLevel: lvl,
        alwaysPrepared: true,
        label: `Choose a level ${lvl} Wizard spell`,
      })),
    },
  ],
};

const death: SubclassDef = {
  id: 'death',
  classId: 'cleric',
  name: 'Death Domain',
  source: 'dmg2014',
  summary: "A villainous cleric of death and undeath from the Dungeon Master's Guide. (2014)",
  features: [
    {
      id: 'bonus-proficiency',
      name: 'Bonus Proficiency',
      level: 1,
      text: 'You gain proficiency with martial weapons.',
      grants: { weapons: ['martial'] },
    },
    {
      id: 'reaper',
      name: 'Reaper',
      level: 1,
      text: 'You learn one Necromancy cantrip from any spell list. A Necromancy cantrip of yours that normally targets one creature can instead target two within range that are within 5 feet of each other.',
      choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'wizard', extraLists: ALL_LISTS.concat('bard'), schools: ['necromancy'], label: 'Choose a Necromancy cantrip from any list' }],
    },
    ...domainSpells('death', 'Death Domain Spells', 'Level 1: False Life, Ray of Sickness. Level 3: Blindness/Deafness, Ray of Enfeeblement. Level 5: Animate Dead, Vampiric Touch. Level 7: Blight, Death Ward. Level 9: Antilife Shell, Cloudkill.', [
      [1, ['false-life', 'ray-of-sickness']],
      [3, ['blindness-deafness', 'ray-of-enfeeblement']],
      [5, ['animate-dead', 'vampiric-touch']],
      [7, ['blight', 'death-ward']],
      [9, ['antilife-shell', 'cloudkill']],
    ]),
    {
      id: 'touch-of-death',
      cost: { feature: 'channel-divinity' }, roll: { dice: '5+{level}+{level}', kind: 'damage', label: 'Necrotic', onHit: { weapon: 'melee', name: 'Touch of Death (Channel Divinity)' } },
      name: 'Channel Divinity: Touch of Death',
      level: 2,
      text: 'When you hit a creature with a melee attack, you can use Channel Divinity to deal extra Necrotic damage equal to 5 + twice your Cleric level.',
    },
    {
      id: 'inescapable-destruction',
      name: 'Inescapable Destruction',
      level: 6,
      text: 'Necrotic damage from your Cleric spells and Channel Divinity ignores Resistance to Necrotic damage.',
    },
    divineStrike('Necrotic damage'),
    {
      id: 'improved-reaper',
      name: 'Improved Reaper',
      level: 17,
      text: 'A Necromancy spell of levels 1–5 you cast that targets only one creature can instead target two within range that are within 5 feet of each other; supply consumed Material components for each.',
    },
  ],
};

const forge: SubclassDef = {
  id: 'forge',
  classId: 'cleric',
  name: 'Forge Domain',
  source: 'xge2014',
  summary: 'A smith-priest who blesses arms and armor and becomes one with fire and metal. (2014)',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 1,
      text: "You gain proficiency with heavy armor and Smith's Tools.",
      grants: { armor: ['heavy'], tools: ["Smith's Tools"] },
    },
    ...domainSpells('forge', 'Forge Domain Spells', 'Level 1: Identify, Searing Smite. Level 3: Heat Metal, Magic Weapon. Level 5: Elemental Weapon, Protection from Energy. Level 7: Fabricate, Wall of Fire. Level 9: Animate Objects, Creation.', [
      [1, ['identify', 'searing-smite']],
      [3, ['heat-metal', 'magic-weapon']],
      [5, ['elemental-weapon', 'protection-from-energy']],
      [7, ['fabricate', 'wall-of-fire']],
      [9, ['animate-objects', 'creation']],
    ]),
    {
      id: 'blessing-of-the-forge',
      name: 'Blessing of the Forge',
      level: 1,
      uses: { count: 1, recharge: 'long' },
      text: 'At the end of a Long Rest, touch a nonmagical suit of armor or shield (+1 AC) or a simple or martial weapon (+1 to attack and damage rolls); it stays magical until your next Long Rest. Once per Long Rest.',
    },
    {
      id: 'artisans-blessing',
      cost: { feature: 'channel-divinity' },
      name: "Channel Divinity: Artisan's Blessing",
      level: 2,
      text: 'In an hour-long ritual, create a nonmagical item with some metal in it worth up to 100 gp (a weapon, armor, ten pieces of ammunition, a set of tools or another metal object), consuming metal of equal value.',
    },
    {
      id: 'soul-of-the-forge',
      name: 'Soul of the Forge',
      level: 6,
      text: 'You have Resistance to Fire damage, and +1 AC while wearing heavy armor.',
      grants: { resistances: ['fire'] },
    },
    divineStrike('Fire damage'),
    {
      id: 'saint-of-forge-and-fire',
      name: 'Saint of Forge and Fire',
      level: 17,
      text: 'You have Immunity to Fire damage, and while wearing heavy armor you have Resistance to Bludgeoning, Piercing and Slashing damage from nonmagical attacks.',
      grants: { immunities: ['fire'] },
    },
  ],
};

const grave: SubclassDef = {
  id: 'grave-2014',
  classId: 'cleric',
  name: 'Grave Domain (2014)',
  source: 'xge2014',
  summary: 'A guardian of the line between life and death who keeps the dying alive and dooms the undead. (2014)',
  features: [
    {
      id: 'circle-of-mortality',
      name: 'Circle of Mortality',
      level: 1,
      text: 'When you would roll dice to heal a creature at 0 Hit Points, use the maximum for each die instead. You learn Spare the Dying (not counted against your cantrips known); for you it has a range of 30 feet and is cast as a Bonus Action.',
      grants: { spells: [{ id: 'spare-the-dying' }] },
    },
    {
      id: 'eyes-of-the-grave',
      name: 'Eyes of the Grave',
      level: 1,
      activation: 'action',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: "As an action, until the end of your next turn you know the location of any Undead within 60 feet that isn't behind Total Cover or shielded from divination. Uses equal your WIS modifier per Long Rest.",
    },
    ...domainSpells('grave', 'Grave Domain Spells', 'Level 1: Bane, False Life. Level 3: Gentle Repose, Ray of Enfeeblement. Level 5: Revivify, Vampiric Touch. Level 7: Blight, Death Ward. Level 9: Antilife Shell, Raise Dead.', [
      [1, ['bane', 'false-life']],
      [3, ['gentle-repose', 'ray-of-enfeeblement']],
      [5, ['revivify', 'vampiric-touch']],
      [7, ['blight', 'death-ward']],
      [9, ['antilife-shell', 'raise-dead']],
    ]),
    {
      id: 'path-to-the-grave',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Path to the Grave',
      level: 2,
      activation: 'action',
      text: 'As an action, curse a creature you can see within 30 feet until the end of your next turn. The next time you or an ally hits it with an attack, it has Vulnerability to all of that attack\'s damage, and the curse ends.',
    },
    {
      id: 'sentinel-at-deaths-door',
      name: "Sentinel at Death's Door",
      level: 6,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'When you or a creature you can see within 30 feet suffers a Critical Hit, you can use your Reaction to make it a normal hit; any effects triggered by the critical are cancelled. Uses equal your WIS modifier per Long Rest.',
    },
    POTENT_SPELLCASTING,
    {
      id: 'keeper-of-souls',
      name: 'Keeper of Souls',
      level: 17,
      text: "When an enemy you can see dies within 30 feet, you or an ally of your choice within 30 feet regains Hit Points equal to the enemy's number of Hit Dice. Not while you are Incapacitated; once until the start of your next turn.",
    },
  ],
};

const knowledge: SubclassDef = {
  id: 'knowledge-2014',
  classId: 'cleric',
  name: 'Knowledge Domain (2014)',
  source: 'phb2014',
  summary: 'A scholar-priest who masters lore, reads minds and sees into the past. (2014)',
  features: [
    {
      id: 'blessings-of-knowledge',
      name: 'Blessings of Knowledge',
      level: 1,
      text: 'You learn two languages, and gain proficiency and Expertise in two of Arcana, History, Nature and Religion.',
      choices: [
        { id: 'languages', kind: 'language', count: 2 },
        { id: 'skills', kind: 'skill', count: 2, from: ['arcana', 'history', 'nature', 'religion'] },
        { id: 'expertise', kind: 'expertise', count: 2, from: ['arcana', 'history', 'nature', 'religion'], label: 'Expertise in the two skills you picked' },
      ],
    },
    ...domainSpells('knowledge', 'Knowledge Domain Spells', 'Level 1: Command, Identify. Level 3: Augury, Suggestion. Level 5: Nondetection, Speak with Dead. Level 7: Arcane Eye, Confusion. Level 9: Legend Lore, Scrying.', [
      [1, ['command', 'identify']],
      [3, ['augury', 'suggestion']],
      [5, ['nondetection', 'speak-with-dead']],
      [7, ['arcane-eye', 'confusion']],
      [9, ['legend-lore', 'scrying']],
    ]),
    {
      id: 'knowledge-of-the-ages',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Knowledge of the Ages',
      level: 2,
      activation: 'action',
      text: 'As an action, gain proficiency with one skill or tool of your choice for 10 minutes.',
    },
    {
      id: 'read-thoughts',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Read Thoughts',
      level: 6,
      activation: 'action',
      text: "As an action, a creature you can see within 60 feet makes a WIS save. On a success you can't use this on it again until your next Long Rest. On a failure, for 1 minute you can read its surface thoughts while it is within 60 feet, and you can end the effect as an action to cast Suggestion on it without a slot; it fails the save automatically.",
    },
    POTENT_SPELLCASTING,
    {
      id: 'visions-of-the-past',
      name: 'Visions of the Past',
      level: 17,
      uses: { count: 1, recharge: 'short' },
      text: "Meditate (Concentration, up to a number of minutes equal to your WIS score) to see glimpses of the past. Object Reading: after 1 minute holding an object, learn how its last owner got and lost it and its latest significant event with them; 1 more minute per earlier owner within a number of days equal to your WIS score. Area Reading: each minute reveals one significant event in your surroundings (up to a 50-foot cube), newest first, going back days equal to your WIS score. Once per Short or Long Rest.",
    },
  ],
};

const life: SubclassDef = {
  id: 'life-2014',
  classId: 'cleric',
  name: 'Life Domain (2014)',
  source: 'phb2014',
  summary: 'A heavily armored healer whose restoring magic is unusually potent. (2014)',
  features: [
    {
      id: 'bonus-proficiency',
      name: 'Bonus Proficiency',
      level: 1,
      text: 'You gain proficiency with heavy armor.',
      grants: { armor: ['heavy'] },
    },
    {
      id: 'disciple-of-life',
      name: 'Disciple of Life',
      level: 1,
      text: "When a spell of level 1 or higher restores Hit Points, the creature regains extra HP equal to 2 + the spell's level.",
      grants: { spellBonus: { heal: { flat: 2, perSlotLevel: 1, slotOnly: true } } },
    },
    ...domainSpells('life', 'Life Domain Spells', 'Level 1: Bless, Cure Wounds. Level 3: Lesser Restoration, Spiritual Weapon. Level 5: Beacon of Hope, Revivify. Level 7: Death Ward, Guardian of Faith. Level 9: Mass Cure Wounds, Raise Dead.', [
      [1, ['bless', 'cure-wounds']],
      [3, ['lesser-restoration', 'spiritual-weapon']],
      [5, ['beacon-of-hope', 'revivify']],
      [7, ['death-ward', 'guardian-of-faith']],
      [9, ['mass-cure-wounds', 'raise-dead']],
    ]),
    {
      id: 'preserve-life',
      cost: { feature: 'channel-divinity' }, roll: { dice: '{level}+{level}+{level}+{level}+{level}', kind: 'other', label: 'HP to share out' },
      name: 'Channel Divinity: Preserve Life',
      level: 2,
      activation: 'action',
      text: "As an action, restore Hit Points equal to five times your Cleric level, divided among creatures within 30 feet; none can go above half its HP maximum. Doesn't work on Undead or Constructs.",
    },
    {
      id: 'blessed-healer',
      name: 'Blessed Healer',
      level: 6,
      text: "When a spell of level 1 or higher you cast restores HP to a creature other than you, you regain 2 + the spell's level HP.",
      grants: { spellBonus: { heal: { flat: 2, perSlotLevel: 1, slotOnly: true, self: true } } },
    },
    divineStrike('Radiant damage'),
    {
      id: 'supreme-healing',
      name: 'Supreme Healing',
      level: 17,
      text: 'When you would roll dice to restore Hit Points with a spell, use the highest number on each die instead.',
      grants: { spellBonus: { heal: { maxDice: true } } },
    },
  ],
};

const light: SubclassDef = {
  id: 'light-2014',
  classId: 'cleric',
  name: 'Light Domain (2014)',
  source: 'phb2014',
  summary: 'A cleric of radiance and fire who blinds attackers and burns away darkness. (2014)',
  features: [
    {
      id: 'bonus-cantrip',
      name: 'Bonus Cantrip',
      level: 1,
      text: 'You learn the Light cantrip if you don\'t already know it.',
      grants: { spells: [{ id: 'light' }] },
    },
    {
      id: 'warding-flare',
      name: 'Warding Flare',
      level: 1,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: "When a creature you can see within 30 feet attacks you, use your Reaction to give the attack Disadvantage. Creatures that can't be Blinded are immune. Uses equal your WIS modifier per Long Rest.",
    },
    ...domainSpells('light', 'Light Domain Spells', 'Level 1: Burning Hands, Faerie Fire. Level 3: Flaming Sphere, Scorching Ray. Level 5: Daylight, Fireball. Level 7: Guardian of Faith, Wall of Fire. Level 9: Flame Strike, Scrying.', [
      [1, ['burning-hands', 'faerie-fire']],
      [3, ['flaming-sphere', 'scorching-ray']],
      [5, ['daylight', 'fireball']],
      [7, ['guardian-of-faith', 'wall-of-fire']],
      [9, ['flame-strike', 'scrying']],
    ]),
    {
      id: 'radiance-of-the-dawn',
      cost: { feature: 'channel-divinity' }, roll: { dice: '2d10+{level}', kind: 'damage', label: 'Radiant' },
      name: 'Channel Divinity: Radiance of the Dawn',
      level: 2,
      activation: 'action',
      text: 'As an action, dispel magical darkness within 30 feet; each hostile creature within 30 feet makes a CON save, taking 2d10 + your Cleric level Radiant damage, or half on a success. Total Cover protects.',
    },
    {
      id: 'improved-flare',
      name: 'Improved Flare',
      level: 6,
      text: 'You can also use Warding Flare when a creature you can see within 30 feet attacks someone other than you.',
    },
    POTENT_SPELLCASTING,
    {
      id: 'corona-of-light',
      name: 'Corona of Light',
      level: 17,
      activation: 'action',
      text: 'As an action, shed Bright Light in a 60-foot radius and Dim Light 30 feet beyond for 1 minute (or until you end it with another action). Enemies in the Bright Light have Disadvantage on saves against spells that deal Fire or Radiant damage.',
    },
  ],
};

const nature: SubclassDef = {
  id: 'nature',
  classId: 'cleric',
  name: 'Nature Domain',
  source: 'phb2014',
  summary: 'A cleric of the wilds who charms beasts and plants and turns aside the elements. (2014)',
  features: [
    {
      id: 'acolyte-of-nature',
      name: 'Acolyte of Nature',
      level: 1,
      text: 'You learn one Druid cantrip (it counts as a Cleric cantrip) and gain proficiency in Animal Handling, Nature or Survival.',
      choices: [
        { id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'druid' },
        { id: 'skill', kind: 'skill', count: 1, from: ['animalHandling', 'nature', 'survival'] },
      ],
    },
    {
      id: 'bonus-proficiency',
      name: 'Bonus Proficiency',
      level: 1,
      text: 'You gain proficiency with heavy armor.',
      grants: { armor: ['heavy'] },
    },
    ...domainSpells('nature', 'Nature Domain Spells', 'Level 1: Animal Friendship, Speak with Animals. Level 3: Barkskin, Spike Growth. Level 5: Plant Growth, Wind Wall. Level 7: Dominate Beast, Grasping Vine. Level 9: Insect Plague, Tree Stride.', [
      [1, ['animal-friendship', 'speak-with-animals']],
      [3, ['barkskin', 'spike-growth']],
      [5, ['plant-growth', 'wind-wall']],
      [7, ['dominate-beast', 'grasping-vine']],
      [9, ['insect-plague', 'tree-stride']],
    ]),
    {
      id: 'charm-animals-and-plants',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Charm Animals and Plants',
      level: 2,
      activation: 'action',
      text: 'As an action, each Beast or Plant creature that can see you within 30 feet makes a WIS save or is Charmed by you for 1 minute or until it takes damage; it is friendly to you and your allies.',
    },
    {
      id: 'dampen-elements',
      name: 'Dampen Elements',
      level: 6,
      activation: 'reaction',
      text: 'When you or a creature within 30 feet takes Acid, Cold, Fire, Lightning or Thunder damage, you can use your Reaction to grant Resistance to that instance.',
    },
    divineStrike('Cold, Fire or Lightning damage (your choice)'),
    {
      id: 'master-of-nature',
      name: 'Master of Nature',
      level: 17,
      activation: 'bonus',
      text: 'While Beasts and Plants are Charmed by you, you can command them as a Bonus Action; they act on their next turn as you say.',
    },
  ],
};

const order: SubclassDef = {
  id: 'order',
  classId: 'cleric',
  name: 'Order Domain',
  source: 'ggr2014',
  summary: "A cleric of law who commands obedience and spurs allies to strike (Guildmasters' Guide to Ravnica, reprinted in Tasha's). (2014)",
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 1,
      text: 'You gain proficiency with heavy armor and in Intimidation or Persuasion.',
      grants: { armor: ['heavy'] },
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['intimidation', 'persuasion'] }],
    },
    ...domainSpells('order', 'Order Domain Spells', 'Level 1: Command, Heroism. Level 3: Hold Person, Zone of Truth. Level 5: Mass Healing Word, Slow. Level 7: Compulsion, Locate Creature. Level 9: Commune, Dominate Person.', [
      [1, ['command', 'heroism']],
      [3, ['hold-person', 'zone-of-truth']],
      [5, ['mass-healing-word', 'slow']],
      [7, ['compulsion', 'locate-creature']],
      [9, ['commune', 'dominate-person']],
    ]),
    {
      id: 'voice-of-authority',
      name: 'Voice of Authority',
      level: 1,
      text: 'When you cast a spell with a slot of level 1 or higher that targets an ally, that ally (one of them, your pick) can use its Reaction right after the spell to make one weapon attack against a creature you choose that you can see.',
    },
    {
      id: 'orders-demand',
      cost: { feature: 'channel-divinity' },
      name: "Channel Divinity: Order's Demand",
      level: 2,
      activation: 'action',
      text: 'As an action, each creature you choose within 30 feet that can see or hear you makes a WIS save or is Charmed by you until the end of your next turn or until it takes damage. You can also make failing creatures drop what they hold.',
    },
    {
      id: 'embodiment-of-the-law',
      name: 'Embodiment of the Law',
      level: 6,
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'When you cast an Enchantment spell with a slot of level 1 or higher whose casting time is an action, you can cast it as a Bonus Action instead. Uses equal your WIS modifier per Long Rest.',
    },
    divineStrike('Psychic damage'),
    {
      id: 'orders-wrath',
      name: "Order's Wrath",
      level: 17,
      text: 'When you deal Divine Strike damage to a creature on your turn, you can curse it until the start of your next turn (once per turn): the next ally attack that hits it deals an extra 2d8 Psychic, ending the curse.',
    },
  ],
};

const peace: SubclassDef = {
  id: 'peace',
  classId: 'cleric',
  name: 'Peace Domain',
  source: 'tce2014',
  summary: 'A peacemaker who binds allies together so they help and protect one another. (2014)',
  features: [
    {
      id: 'implement-of-peace',
      name: 'Implement of Peace',
      level: 1,
      text: 'You gain proficiency in Insight, Performance or Persuasion.',
      choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['insight', 'performance', 'persuasion'] }],
    },
    {
      id: 'emboldening-bond',
      name: 'Emboldening Bond',
      level: 1,
      activation: 'action',
      uses: { count: 'pb', recharge: 'long' },
      text: 'As an action, bond up to your Proficiency Bonus willing creatures within 30 feet (you can be one) for 10 minutes or until you use this again. Once per turn, a bonded creature within 30 feet of another can add 1d4 to an attack roll, ability check or saving throw. Uses equal your Proficiency Bonus per Long Rest.',
    },
    ...domainSpells('peace', 'Peace Domain Spells', "Level 1: Heroism, Sanctuary. Level 3: Aid, Warding Bond. Level 5: Beacon of Hope, Sending. Level 7: Aura of Purity, Otiluke's Resilient Sphere. Level 9: Greater Restoration, Rary's Telepathic Bond.", [
      [1, ['heroism', 'sanctuary']],
      [3, ['aid', 'warding-bond']],
      [5, ['beacon-of-hope', 'sending']],
      [7, ['aura-of-purity', 'resilient-sphere']],
      [9, ['greater-restoration', 'telepathic-bond']],
    ]),
    {
      id: 'balm-of-peace',
      cost: { feature: 'channel-divinity' }, roll: { dice: '2d6+{mod:wis}', kind: 'heal' },
      name: 'Channel Divinity: Balm of Peace',
      level: 2,
      activation: 'action',
      text: 'As an action, move up to your Speed without provoking Opportunity Attacks; each other creature you come within 5 feet of during the move can regain 2d6 + your WIS modifier HP (minimum 1), once per use.',
    },
    {
      id: 'protective-bond',
      name: 'Protective Bond',
      level: 6,
      activation: 'reaction',
      text: 'When a bonded creature is about to take damage, another bonded creature within 30 feet of it can use its Reaction to teleport to an unoccupied space within 5 feet of it and take all of that damage instead.',
    },
    POTENT_SPELLCASTING,
    {
      id: 'expansive-bond',
      name: 'Expansive Bond',
      level: 17,
      text: 'Emboldening Bond and Protective Bond work at 60 feet, and a creature that takes damage through Protective Bond has Resistance to it.',
    },
  ],
};

const tempest: SubclassDef = {
  id: 'tempest',
  classId: 'cleric',
  name: 'Tempest Domain',
  source: 'phb2014',
  summary: 'A storm priest who lashes foes with thunder and lightning. (2014)',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 1,
      text: 'You gain proficiency with martial weapons and heavy armor.',
      grants: { armor: ['heavy'], weapons: ['martial'] },
    },
    ...domainSpells('tempest', 'Tempest Domain Spells', 'Level 1: Fog Cloud, Thunderwave. Level 3: Gust of Wind, Shatter. Level 5: Call Lightning, Sleet Storm. Level 7: Control Water, Ice Storm. Level 9: Destructive Wave, Insect Plague.', [
      [1, ['fog-cloud', 'thunderwave']],
      [3, ['gust-of-wind', 'shatter']],
      [5, ['call-lightning', 'sleet-storm']],
      [7, ['control-water', 'ice-storm']],
      [9, ['destructive-wave', 'insect-plague']],
    ]),
    {
      id: 'wrath-of-the-storm',
      roll: { dice: '2d8', kind: 'damage', label: 'Lightning or Thunder' },
      name: 'Wrath of the Storm',
      level: 1,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'When a creature within 5 feet that you can see hits you, use your Reaction to make it take a DEX save: 2d8 Lightning or Thunder (your choice), half on a success. Uses equal your WIS modifier per Long Rest.',
    },
    {
      id: 'destructive-wrath',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Destructive Wrath',
      level: 2,
      text: 'When you roll Lightning or Thunder damage, you can use Channel Divinity to deal the maximum instead of rolling.',
    },
    {
      id: 'thunderbolt-strike',
      name: 'Thunderbolt Strike',
      level: 6,
      text: 'When you deal Lightning damage to a Large or smaller creature, you can also push it up to 10 feet away from you.',
    },
    divineStrike('Thunder damage'),
    {
      id: 'stormborn',
      name: 'Stormborn',
      level: 17,
      text: 'You have a Fly Speed equal to your walking Speed whenever you are not underground or indoors.',
      grants: { senses: ['Fly Speed = Speed (outdoors)'] },
    },
  ],
};

const trickery: SubclassDef = {
  id: 'trickery-2014',
  classId: 'cleric',
  name: 'Trickery Domain (2014)',
  source: 'phb2014',
  summary: 'A mischief-priest who confounds foes with illusory doubles and stealth. (2014)',
  features: [
    {
      id: 'blessing-of-the-trickster',
      name: 'Blessing of the Trickster',
      level: 1,
      activation: 'action',
      text: 'As an action, touch a willing creature other than you: it has Advantage on Stealth checks for 1 hour or until you use this again.',
    },
    ...domainSpells('trickery', 'Trickery Domain Spells', 'Level 1: Charm Person, Disguise Self. Level 3: Mirror Image, Pass without Trace. Level 5: Blink, Dispel Magic. Level 7: Dimension Door, Polymorph. Level 9: Dominate Person, Modify Memory.', [
      [1, ['charm-person', 'disguise-self']],
      [3, ['mirror-image', 'pass-without-trace']],
      [5, ['blink', 'dispel-magic']],
      [7, ['dimension-door', 'polymorph']],
      [9, ['dominate-person', 'modify-memory']],
    ]),
    {
      id: 'invoke-duplicity',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Invoke Duplicity',
      level: 2,
      activation: 'action',
      text: 'As an action, create an illusory double of yourself in an unoccupied space you can see within 30 feet, for 1 minute (Concentration). A Bonus Action moves it up to 30 feet; it must stay within 120 feet. You can cast spells as if from its space, and you have Advantage on attacks against a creature when you and the double are both within 5 feet of it.',
    },
    {
      id: 'cloak-of-shadows',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Cloak of Shadows',
      level: 6,
      activation: 'action',
      text: 'As an action, you turn Invisible until the end of your next turn or until you attack or cast a spell.',
    },
    divineStrike('Poison damage'),
    {
      id: 'improved-duplicity',
      name: 'Improved Duplicity',
      level: 17,
      text: 'Invoke Duplicity creates up to four doubles, and one Bonus Action moves any number of them up to 30 feet each (within 120 feet of you).',
    },
  ],
};

const twilight: SubclassDef = {
  id: 'twilight',
  classId: 'cleric',
  name: 'Twilight Domain',
  source: 'tce2014',
  summary: 'A guardian of the night who sees in the dark and shelters allies in soothing twilight. (2014)',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 1,
      text: 'You gain proficiency with martial weapons and heavy armor.',
      grants: { armor: ['heavy'], weapons: ['martial'] },
    },
    ...domainSpells('twilight', 'Twilight Domain Spells', "Level 1: Faerie Fire, Sleep. Level 3: Moonbeam, See Invisibility. Level 5: Aura of Vitality, Leomund's Tiny Hut. Level 7: Aura of Life, Greater Invisibility. Level 9: Circle of Power, Mislead.", [
      [1, ['faerie-fire', 'sleep']],
      [3, ['moonbeam', 'see-invisibility']],
      [5, ['aura-of-vitality', 'tiny-hut']],
      [7, ['aura-of-life', 'greater-invisibility']],
      [9, ['circle-of-power', 'mislead']],
    ]),
    {
      id: 'eyes-of-night',
      name: 'Eyes of Night',
      level: 1,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'You have Darkvision out to 300 feet. As an action, share it for 1 hour with up to your WIS modifier (minimum 1) willing creatures you can see within 10 feet. Once per Long Rest, or again by expending any spell slot.',
      grants: { darkvision: 300 },
    },
    {
      id: 'vigilant-blessing',
      name: 'Vigilant Blessing',
      level: 1,
      activation: 'action',
      text: 'As an action, touch a creature (you included): it has Advantage on its next Initiative roll. Ends after that roll or when you use this again.',
    },
    {
      id: 'twilight-sanctuary',
      cost: { feature: 'channel-divinity' }, roll: { dice: '1d6+{level}', kind: 'temp' },
      name: 'Channel Divinity: Twilight Sanctuary',
      level: 2,
      activation: 'action',
      text: 'As an action, a 30-foot sphere of Dim Light surrounds you and moves with you for 1 minute or until you are Incapacitated or die. When a creature (you included) ends its turn in it, you can give it 1d6 + your Cleric level Temporary Hit Points or end one effect making it Charmed or Frightened.',
    },
    {
      id: 'steps-of-night',
      name: 'Steps of Night',
      level: 6,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      text: 'While in Dim Light or darkness, as a Bonus Action gain a Fly Speed equal to your walking Speed for 1 minute. Uses equal your Proficiency Bonus per Long Rest.',
    },
    divineStrike('Radiant damage'),
    {
      id: 'twilight-shroud',
      name: 'Twilight Shroud',
      level: 17,
      text: 'You and your allies have Half Cover while in your Twilight Sanctuary.',
    },
  ],
};

const war: SubclassDef = {
  id: 'war-2014',
  classId: 'cleric',
  name: 'War Domain (2014)',
  source: 'phb2014',
  summary: 'A battle-priest who strikes extra blows and guides attacks to their mark. (2014)',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 1,
      text: 'You gain proficiency with martial weapons and heavy armor.',
      grants: { armor: ['heavy'], weapons: ['martial'] },
    },
    {
      id: 'war-priest',
      name: 'War Priest',
      level: 1,
      activation: 'bonus',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'When you take the Attack action, you can make one weapon attack as a Bonus Action. Uses equal your WIS modifier per Long Rest.',
    },
    ...domainSpells('war', 'War Domain Spells', "Level 1: Divine Favor, Shield of Faith. Level 3: Magic Weapon, Spiritual Weapon. Level 5: Crusader's Mantle, Spirit Guardians. Level 7: Freedom of Movement, Stoneskin. Level 9: Flame Strike, Hold Monster.", [
      [1, ['divine-favor', 'shield-of-faith']],
      [3, ['magic-weapon', 'spiritual-weapon']],
      [5, ['crusaders-mantle', 'spirit-guardians']],
      [7, ['freedom-of-movement', 'stoneskin']],
      [9, ['flame-strike', 'hold-monster']],
    ]),
    {
      id: 'guided-strike',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Guided Strike',
      level: 2,
      text: 'When you make an attack roll, you can use Channel Divinity to add +10 to it, after seeing the roll but before knowing if it hits.',
    },
    {
      id: 'war-gods-blessing',
      cost: { feature: 'channel-divinity' },
      name: "Channel Divinity: War God's Blessing",
      level: 6,
      activation: 'reaction',
      text: 'When a creature within 30 feet makes an attack roll, you can use your Reaction and Channel Divinity to add +10 to it, after seeing the roll but before knowing if it hits.',
    },
    divineStrike("damage of the weapon's type"),
    {
      id: 'avatar-of-battle',
      name: 'Avatar of Battle',
      level: 17,
      text: 'You have Resistance to Bludgeoning, Piercing and Slashing damage from nonmagical attacks.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Cleric: Plane Shift: Amonkhet (unofficial Magic: The Gathering supplement)

const ambition: SubclassDef = {
  id: 'ambition',
  setting: 'amonkhet',
  classId: 'cleric',
  name: 'Ambition Domain',
  source: 'planeShift2014',
  summary: 'A scheming cleric of drive and self-advancement who deceives with illusory doubles. (Plane Shift: Amonkhet, 2014)',
  features: [
    ...domainSpells('ambition', 'Ambition Domain Spells', 'Level 1: Bane, Disguise Self. Level 3: Mirror Image, Ray of Enfeeblement. Level 5: Bestow Curse, Vampiric Touch. Level 7: Death Ward, Dimension Door. Level 9: Dominate Person, Modify Memory.', [
      [1, ['bane', 'disguise-self']],
      [3, ['mirror-image', 'ray-of-enfeeblement']],
      [5, ['bestow-curse', 'vampiric-touch']],
      [7, ['death-ward', 'dimension-door']],
      [9, ['dominate-person', 'modify-memory']],
    ]),
    {
      id: 'warding-flare',
      name: 'Warding Flare',
      level: 1,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: "When a creature you can see within 30 feet attacks you, use your Reaction to give the attack Disadvantage. Creatures that can't be Blinded are immune. Uses equal your WIS modifier per Long Rest.",
    },
    {
      id: 'invoke-duplicity',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Invoke Duplicity',
      level: 2,
      activation: 'action',
      text: 'As an action, create an illusory double of yourself in an unoccupied space you can see within 30 feet, for 1 minute (Concentration). A Bonus Action moves it up to 30 feet; it must stay within 120 feet. You can cast spells as if from its space, and you have Advantage on attacks against a creature that can see the double when you and it are both within 5 feet of that creature.',
    },
    {
      id: 'cloak-of-shadows',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Cloak of Shadows',
      level: 6,
      activation: 'action',
      text: 'As an action, you turn Invisible until the end of your next turn or until you attack or cast a spell.',
    },
    POTENT_SPELLCASTING,
    {
      id: 'improved-duplicity',
      name: 'Improved Duplicity',
      level: 17,
      text: 'Invoke Duplicity creates up to four doubles, and one Bonus Action moves any number of them up to 30 feet each (within 120 feet of you).',
    },
  ],
};

const solidarity: SubclassDef = {
  id: 'solidarity',
  setting: 'amonkhet',
  classId: 'cleric',
  name: 'Solidarity Domain',
  source: 'planeShift2014',
  summary: 'A cleric of unity who fights alongside allies and heals the badly hurt. (Plane Shift: Amonkhet, 2014)',
  features: [
    {
      id: 'bonus-proficiency',
      name: 'Bonus Proficiency',
      level: 1,
      text: 'You gain proficiency with heavy armor.',
      grants: { armor: ['heavy'] },
    },
    ...domainSpells('solidarity', 'Solidarity Domain Spells', "Level 1: Bless, Guiding Bolt. Level 3: Aid, Warding Bond. Level 5: Beacon of Hope, Crusader's Mantle. Level 7: Aura of Life, Guardian of Faith. Level 9: Circle of Power, Mass Cure Wounds.", [
      [1, ['bless', 'guiding-bolt']],
      [3, ['aid', 'warding-bond']],
      [5, ['beacon-of-hope', 'crusaders-mantle']],
      [7, ['aura-of-life', 'guardian-of-faith']],
      [9, ['circle-of-power', 'mass-cure-wounds']],
    ]),
    {
      id: 'solidaritys-action',
      name: "Solidarity's Action",
      level: 1,
      activation: 'bonus',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: "When you take the Help action to aid an ally's attack, you can make one weapon attack as a Bonus Action. Uses equal your WIS modifier per Long Rest.",
    },
    {
      id: 'preserve-life',
      cost: { feature: 'channel-divinity' }, roll: { dice: '{level}+{level}+{level}+{level}+{level}', kind: 'other', label: 'HP to share out' },
      name: 'Channel Divinity: Preserve Life',
      level: 2,
      activation: 'action',
      text: "As an action, restore Hit Points equal to five times your Cleric level, divided among creatures within 30 feet; none can go above half its HP maximum. Doesn't work on Undead or Constructs.",
    },
    {
      id: 'oketras-blessing',
      cost: { feature: 'channel-divinity' },
      name: "Channel Divinity: Oketra's Blessing",
      level: 6,
      activation: 'reaction',
      text: 'When a creature within 30 feet makes an attack roll, you can use your Reaction and Channel Divinity to add +10 to it, after seeing the roll but before knowing if it hits.',
    },
    divineStrike("damage of the weapon's type"),
    {
      id: 'supreme-healing',
      name: 'Supreme Healing',
      level: 17,
      text: 'When you would roll dice to restore Hit Points with a spell, use the highest number on each die instead.',
      grants: { spellBonus: { heal: { maxDice: true } } },
    },
  ],
};

const strength: SubclassDef = {
  id: 'strength',
  setting: 'amonkhet',
  classId: 'cleric',
  name: 'Strength Domain',
  source: 'planeShift2014',
  summary: 'A cleric of physical might who boosts Strength rolls for themself and allies. (Plane Shift: Amonkhet, 2014)',
  features: [
    {
      id: 'bonus-proficiency',
      name: 'Bonus Proficiency',
      level: 1,
      text: 'You gain proficiency with heavy armor.',
      grants: { armor: ['heavy'] },
    },
    {
      id: 'acolyte-of-strength',
      name: 'Acolyte of Strength',
      level: 1,
      text: 'You learn one Druid cantrip and gain proficiency in Animal Handling, Athletics, Nature or Survival.',
      choices: [
        { id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'druid' },
        { id: 'skill', kind: 'skill', count: 1, from: ['animalHandling', 'athletics', 'nature', 'survival'] },
      ],
    },
    ...domainSpells('strength', 'Strength Domain Spells', 'Level 1: Divine Favor, Shield of Faith. Level 3: Enhance Ability, Protection from Poison. Level 5: Haste, Protection from Energy. Level 7: Dominate Beast, Stoneskin. Level 9: Destructive Wave, Insect Plague.', [
      [1, ['divine-favor', 'shield-of-faith']],
      [3, ['enhance-ability', 'protection-from-poison']],
      [5, ['haste', 'protection-from-energy']],
      [7, ['dominate-beast', 'stoneskin']],
      [9, ['destructive-wave', 'insect-plague']],
    ]),
    {
      id: 'feat-of-strength',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Feat of Strength',
      level: 2,
      text: 'When you make a Strength attack roll, ability check or saving throw, you can use Channel Divinity to add +10, after seeing the roll but before knowing the outcome.',
    },
    {
      id: 'rhonas-blessing',
      cost: { feature: 'channel-divinity' },
      name: "Channel Divinity: Rhonas' Blessing",
      level: 6,
      activation: 'reaction',
      text: 'When a creature within 30 feet makes a Strength attack roll, ability check or saving throw, you can use your Reaction and Channel Divinity to add +10, after seeing the roll but before knowing the outcome.',
    },
    divineStrike("damage of the weapon's type"),
    {
      id: 'avatar-of-battle',
      name: 'Avatar of Battle',
      level: 17,
      text: 'You have Resistance to Bludgeoning, Piercing and Slashing damage from nonmagical attacks.',
    },
  ],
};

const zeal: SubclassDef = {
  id: 'zeal',
  setting: 'amonkhet',
  classId: 'cleric',
  name: 'Zeal Domain',
  source: 'planeShift2014',
  summary: 'A fervent battle-priest of fire and thunder who goes down swinging. (Plane Shift: Amonkhet, 2014)',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 1,
      text: 'You gain proficiency with martial weapons and heavy armor.',
      grants: { armor: ['heavy'], weapons: ['martial'] },
    },
    ...domainSpells('zeal', 'Zeal Domain Spells', 'Level 1: Searing Smite, Thunderous Smite. Level 3: Magic Weapon, Shatter. Level 5: Haste, Fireball. Level 7: Fire Shield (warm shield only), Freedom of Movement. Level 9: Destructive Wave, Flame Strike.', [
      [1, ['searing-smite', 'thunderous-smite']],
      [3, ['magic-weapon', 'shatter']],
      [5, ['haste', 'fireball']],
      [7, ['fire-shield', 'freedom-of-movement']],
      [9, ['destructive-wave', 'flame-strike']],
    ]),
    {
      id: 'priest-of-zeal',
      name: 'Priest of Zeal',
      level: 1,
      activation: 'bonus',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'When you take the Attack action, you can make one weapon attack as a Bonus Action. Uses equal your WIS modifier per Long Rest.',
    },
    {
      id: 'consuming-fervor',
      cost: { feature: 'channel-divinity' },
      name: 'Channel Divinity: Consuming Fervor',
      level: 2,
      text: 'When you roll Fire or Thunder damage, you can use Channel Divinity to deal the maximum instead of rolling.',
    },
    {
      id: 'resounding-strike',
      name: 'Resounding Strike',
      level: 6,
      text: 'When you deal Thunder damage to a Large or smaller creature, you can also push it up to 10 feet away from you.',
    },
    divineStrike("damage of the weapon's type"),
    {
      id: 'blaze-of-glory',
      name: 'Blaze of Glory',
      level: 17,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: 'When an attacker you can see drops you to 0 Hit Points (even if it would kill you outright), use your Reaction to move up to your Speed toward it and make one melee weapon attack with Advantage, if that brings it within reach. On a hit it takes an extra 5d10 Fire and 5d10 damage of the weapon\'s type. Then you fall unconscious and make death saves, or die if the damage would have killed you outright. Once per Long Rest.',
    },
  ],
};

export const SUBCLASSES_2014_1: SubclassDef[] = [
  ancestralGuardian,
  battlerager,
  beast,
  berserker,
  giant,
  stormHerald,
  totemWarrior,
  wildMagicBarbarian,
  zealot,
  creation,
  eloquence,
  glamour,
  lore,
  spirits,
  swords,
  valor,
  whispers,
  arcana,
  death,
  forge,
  grave,
  knowledge,
  life,
  light,
  nature,
  order,
  peace,
  tempest,
  trickery,
  twilight,
  war,
  ambition,
  solidarity,
  strength,
  zeal,
];
