/** Druid circles beyond the SRD: Moon, Sea, Stars (Player's Handbook 2024) and Vermin (D&D Beyond Drops). Text is our own summary. */
import type { FeatureDef, SubclassDef } from '../types';

/** Hidden circle-spell feature granting a later batch of always-prepared spells. */
const laterSpells = (sub: string, level: number, names: string, ids: string[]): FeatureDef => ({
  id: `${sub}-spells-${level}`,
  name: 'Circle Spells',
  level,
  hidden: true,
  text: `${names} are always prepared.`,
  grants: { spells: ids.map((id) => ({ id })) },
});

export const circleOfTheMoon: SubclassDef = {
  id: 'moon',
  classId: 'druid',
  name: 'Circle of the Moon',
  source: 'phb2024',
  summary: 'A shapeshifter who takes on tougher beast forms, strikes with moonlight and steps through it.',
  features: [
    {
      id: 'moon-spells-3',
      name: 'Circle of the Moon Spells',
      level: 3,
      text: 'You always have these spells prepared, and you can cast them while in Wild Shape. Druid 3: Cure Wounds, Moonbeam, Starry Wisp. 5: Conjure Animals. 7: Fount of Moonlight. 9: Mass Cure Wounds.',
      grants: { spells: [{ id: 'cure-wounds' }, { id: 'moonbeam' }, { id: 'starry-wisp' }] },
    },
    laterSpells('moon', 5, 'Conjure Animals', ['conjure-animals']),
    laterSpells('moon', 7, 'Fount of Moonlight', ['fount-of-moonlight']),
    laterSpells('moon', 9, 'Mass Cure Wounds', ['mass-cure-wounds']),
    {
      id: 'circle-forms',
      name: 'Circle Forms',
      level: 3,
      text: "Your Wild Shape forms can have a CR up to your Druid level ÷ 3 (round down). In Wild Shape your AC is 13 + your WIS modifier if that beats the beast's, and you gain Temporary Hit Points equal to 3 × your Druid level when you transform.",
    },
    {
      id: 'improved-circle-forms',
      name: 'Improved Circle Forms',
      level: 6,
      text: 'While in Wild Shape, each of your attacks can deal Radiant damage instead of its normal type, and you add your WIS modifier to your CON saving throws.',
    },
    {
      id: 'moonlight-step',
      name: 'Moonlight Step',
      level: 10,
      activation: 'bonus',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'Teleport up to 30 feet to an unoccupied space you can see, and gain Advantage on your next attack roll this turn. You can expend a level 2+ spell slot (no action) to regain a use.',
    },
    {
      id: 'lunar-form',
      name: 'Lunar Form',
      level: 14,
      roll: { dice: '2d10', kind: 'damage', label: 'Radiant', onHit: { oncePerTurn: true, name: 'Lunar Form (in Wild Shape)' } },
      text: 'Once per turn, a hit with an attack in Wild Shape deals an extra 2d10 Radiant damage. When you use Moonlight Step, you can also bring one willing creature within 10 feet of you to a space within 10 feet of where you arrive.',
    },
  ],
};

export const circleOfTheSea: SubclassDef = {
  id: 'sea',
  classId: 'druid',
  name: 'Circle of the Sea',
  source: 'phb2024',
  summary: 'A voice of the ocean wrapped in stormy spray that freezes and shoves foes, later swimming and flying.',
  features: [
    {
      id: 'sea-spells-3',
      name: 'Circle of the Sea Spells',
      level: 3,
      text: 'You always have these spells prepared. Druid 3: Fog Cloud, Gust of Wind, Ray of Frost, Thunderwave. 5: Lightning Bolt, Water Breathing. 7: Control Water, Ice Storm. 9: Conjure Elemental, Hold Monster.',
      grants: { spells: [{ id: 'fog-cloud' }, { id: 'gust-of-wind' }, { id: 'ray-of-frost' }, { id: 'thunderwave' }] },
    },
    laterSpells('sea', 5, 'Lightning Bolt and Water Breathing', ['lightning-bolt', 'water-breathing']),
    laterSpells('sea', 7, 'Control Water and Ice Storm', ['control-water', 'ice-storm']),
    laterSpells('sea', 9, 'Conjure Elemental and Hold Monster', ['conjure-elemental', 'hold-monster']),
    {
      id: 'wrath-of-the-sea',
      name: 'Wrath of the Sea',
      level: 3,
      activation: 'bonus',
      roll: { dice: '{mod:wis}d6', kind: 'damage', label: 'Cold' },
      text: 'Expend a Wild Shape use to wrap yourself in a 5-foot Emanation of sea spray for 10 minutes (ends if you are Incapacitated or dismiss it). When it appears, and as a Bonus Action on later turns, one creature you can see in it makes a CON save or takes Cold damage equal to a number of d6s equal to your WIS modifier (min 1), and a Large or smaller target is pushed up to 15 feet away.',
    },
    {
      id: 'aquatic-affinity',
      name: 'Aquatic Affinity',
      level: 6,
      text: 'Your Wrath of the Sea Emanation grows to 10 feet, and you gain a Swim Speed equal to your Speed.',
      grants: { senses: ['Swim Speed = Speed'] },
    },
    {
      id: 'stormborn',
      name: 'Stormborn',
      level: 10,
      text: 'While Wrath of the Sea is active, you have a Fly Speed equal to your Speed and Resistance to Cold, Lightning and Thunder damage.',
    },
    {
      id: 'oceanic-gift',
      name: 'Oceanic Gift',
      level: 14,
      text: 'You can center Wrath of the Sea on a willing creature within 60 feet instead of yourself; it still uses your save DC and WIS modifier. Expend two Wild Shape uses to give it to both of you at once.',
    },
  ],
};

export const circleOfTheStars: SubclassDef = {
  id: 'stars',
  classId: 'druid',
  name: 'Circle of the Stars',
  source: 'phb2024',
  summary: 'A stargazer with a star chart of free Guiding Bolts, a shining constellation form and fate-bending omens.',
  features: [
    {
      id: 'star-map',
      name: 'Star Map',
      level: 3,
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'You own a Tiny star chart that works as your Druid spellcasting focus. While holding it you have Guidance and Guiding Bolt prepared, and you can cast Guiding Bolt without a spell slot. If you lose it, a 1-hour ceremony during a rest makes a new one.',
      grants: { spells: [{ id: 'guidance' }, { id: 'guiding-bolt' }] },
    },
    {
      id: 'starry-form',
      name: 'Starry Form',
      level: 3,
      activation: 'bonus',
      roll: { dice: '{at:3=1d8,10=2d8}+{mod:wis}', kind: 'damage', label: 'Radiant (Archer); Chalice heals the same' },
      text: 'Expend a Wild Shape use to become starlit for 10 minutes instead of a beast, keeping your statistics and shedding Bright Light 10 ft and Dim Light 10 ft more. Pick a constellation: Archer (on activation and as a Bonus Action, ranged spell attack within 60 ft for 1d8 + WIS Radiant), Chalice (when a slotted spell heals, you or a creature within 30 ft regains 1d8 + WIS HP) or Dragon (treat d20 rolls of 9 or lower as 10 on INT/WIS checks and CON saves to keep Concentration).',
    },
    {
      id: 'cosmic-omen',
      name: 'Cosmic Omen',
      level: 6,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      roll: { dice: '1d6', kind: 'other', label: 'Weal adds, Woe subtracts' },
      text: 'After each Long Rest, roll a die. On even (Weal), when a creature you can see within 30 feet makes a D20 Test, use your Reaction to add 1d6 to it; on odd (Woe), subtract 1d6 instead.',
    },
    {
      id: 'twinkling-constellations',
      name: 'Twinkling Constellations',
      level: 10,
      text: 'The Archer and Chalice 1d8 become 2d8, and the Dragon also gives a 20-foot Fly Speed with hover. At the start of each of your turns in Starry Form, you can switch constellations.',
    },
    {
      id: 'full-of-stars',
      name: 'Full of Stars',
      level: 14,
      text: 'While in Starry Form, you have Resistance to Bludgeoning, Piercing and Slashing damage.',
    },
  ],
};

export const circleOfTheVermin: SubclassDef = {
  id: 'vermin',
  classId: 'druid',
  name: 'Circle of the Vermin',
  source: 'dndbDrops',
  summary: 'A friend of rats, bats and other overlooked creatures, with a biting swarm familiar and scurrying speed.',
  features: [
    {
      id: 'vermin-spells-3',
      name: 'Circle of the Vermin Spells',
      level: 3,
      text: "You always have these spells prepared. Druid 3: Animal Friendship, Animal Messenger, Expeditious Retreat, Pass without Trace. 5: Conjure Animals, Fear. 7: Conjure Vermin, Phantasmal Killer. 9: Insect Plague, Yolande's Regal Presence.",
      grants: { spells: [{ id: 'animal-friendship' }, { id: 'animal-messenger' }, { id: 'expeditious-retreat' }, { id: 'pass-without-trace' }] },
    },
    laterSpells('vermin', 5, 'Conjure Animals and Fear', ['conjure-animals', 'fear']),
    laterSpells('vermin', 7, 'Conjure Vermin and Phantasmal Killer', ['conjure-vermin', 'phantasmal-killer']),
    laterSpells('vermin', 9, "Insect Plague and Yolande's Regal Presence", ['insect-plague', 'yolandes-regal-presence']),
    {
      id: 'vermin-companions',
      name: 'Vermin Companions',
      level: 3,
      text: "A familiar you summon with Wild Companion can be a Swarm of Bats, Piranhas or Rats. A creature in the swarm's space when it ends its turn takes 1d10 Piercing damage, and a 5-foot Emanation around it is Difficult Terrain for enemies unless it is Incapacitated or has Speed 0.",
    },
    {
      id: 'strengthened-swarm',
      name: 'Strengthened Swarm',
      level: 6,
      text: 'While your swarm is summoned, its HP and HP maximum rise by 3 × your Druid level and its AC by your WIS modifier, its bites can deal Necrotic instead, and you can climb walls and ceilings hands-free with a Climb Speed equal to your Speed.',
    },
    {
      id: 'vermin-protectors',
      name: 'Vermin Protectors',
      level: 10,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '1d8', kind: 'damage', label: 'Necrotic' },
      text: "Surround yourself with a 5-foot Emanation of spirits for 10 minutes; you can Dash and Disengage when you create it and as a Bonus Action while it lasts. When you hit with an attack roll or your swarm's bite deals damage, the target makes a CON save or takes 1d8 Necrotic damage and is pushed 10 feet. Expend a Wild Shape use to regain this.",
    },
    {
      id: 'vermin-dominion',
      name: 'Vermin Dominion',
      level: 14,
      text: 'While your swarm is summoned, a creature its bite damages makes a STR save or falls Prone. While Vermin Protectors is active, you have Resistance to Bludgeoning, Piercing and Slashing damage.',
    },
  ],
};

export const DRUID_SUBCLASSES: SubclassDef[] = [circleOfTheMoon, circleOfTheSea, circleOfTheStars, circleOfTheVermin];
