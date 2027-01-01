/** Druid circles beyond the SRD: Moon, Sea, Stars (Player's Handbook 2024) and Vermin (D&D Beyond Drops). Text is our own summary. */
import type { FeatureDef, SubclassDef } from '../types';

/**
 * Hidden circle-spell feature granting a later batch of always-prepared spells. Named after the circle's
 * spell list so the sheet can tell where a spell comes from (Moon spells can be cast in Wild Shape).
 */
const laterSpells = (sub: string, level: number, names: string, ids: string[], extra = ''): FeatureDef => ({
  id: `${sub}-spells-${level}`,
  name: `Circle of the ${sub[0].toUpperCase()}${sub.slice(1)} Spells (level ${level})`,
  level,
  hidden: true,
  text: `${names} ${ids.length > 1 ? 'are' : 'is'} always prepared.${extra}`,
  grants: { spells: ids.map((id) => ({ id })) },
});

/** Moon circle spells can be cast in Wild Shape (see castingBlocked). */
const IN_WILD_SHAPE = ' You can cast them while in Wild Shape.';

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
    laterSpells('moon', 5, 'Conjure Animals', ['conjure-animals'], IN_WILD_SHAPE),
    laterSpells('moon', 7, 'Fount of Moonlight', ['fount-of-moonlight'], IN_WILD_SHAPE),
    laterSpells('moon', 9, 'Mass Cure Wounds', ['mass-cure-wounds'], IN_WILD_SHAPE),
    {
      id: 'circle-forms',
      name: 'Circle Forms',
      level: 3,
      activation: 'always',
      text: "Your Wild Shape forms can have a CR up to your Druid level ÷ 3 (round down). In Wild Shape your AC is 13 + your WIS modifier if that beats the beast's, and you gain Temporary Hit Points equal to 3 × your Druid level when you transform. The Wild Shape screen applies all three.",
    },
    {
      id: 'improved-circle-forms',
      name: 'Improved Circle Forms',
      level: 6,
      activation: 'always',
      text: 'While in Wild Shape, each of your attacks can deal Radiant damage instead of its normal type (you choose on each hit), and you add your WIS modifier to your CON saving throws.',
      grants: { mods: [{ target: 'save', ability: 'con', value: 'mod:wis', when: 'wildShape', label: 'Improved Circle Forms' }] },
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
      roll: { dice: '2d10', kind: 'damage', label: 'Radiant', onHit: { oncePerTurn: true, beastForm: 'only', name: 'Lunar Form' } },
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
      text: 'You always have these spells prepared. Druid 3: Fog Cloud, Gust of Wind, Ray of Frost, Shatter, Thunderwave. 5: Lightning Bolt, Water Breathing. 7: Control Water, Ice Storm. 9: Conjure Elemental, Hold Monster.',
      grants: { spells: [{ id: 'fog-cloud' }, { id: 'gust-of-wind' }, { id: 'ray-of-frost' }, { id: 'shatter' }, { id: 'thunderwave' }] },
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
      text: 'Expend a Wild Shape use to wrap yourself in a 5-foot Emanation of sea spray for 10 minutes (ends if you are Incapacitated, dismiss it or use this again). When it appears, and as a Bonus Action on later turns, choose one creature you can see in it: it makes a CON save against your spell save DC. On a failure it takes Cold damage equal to a number of d6s equal to your WIS modifier (min 1), and a Large or smaller target is pushed up to 15 feet away; on a success, nothing happens. Switch it on with the effect button (that spends the use), then roll on later turns.',
    },
    {
      id: 'aquatic-affinity',
      name: 'Aquatic Affinity',
      level: 6,
      activation: 'always',
      text: 'Your Wrath of the Sea Emanation grows to 10 feet, and you gain a Swim Speed equal to your Speed.',
      grants: { senses: ['Swim Speed = Speed'] },
    },
    {
      id: 'stormborn',
      name: 'Stormborn',
      level: 10,
      activation: 'always',
      text: 'While Wrath of the Sea is active, you have a Fly Speed equal to your Speed and Resistance to Cold, Lightning and Thunder damage (added while its effect is on).',
    },
    {
      id: 'oceanic-gift',
      name: 'Oceanic Gift',
      level: 14,
      activation: 'always',
      text: 'You can center Wrath of the Sea on a willing creature within 60 feet instead of yourself; it gets all its benefits and still uses your save DC and WIS modifier. Expend two Wild Shape uses instead of one to give it to both of you at once (Wrath of the Sea offers the second use).',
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
      text: 'You own a Tiny star chart that works as your Druid spellcasting focus. While holding it you have Guidance and Guiding Bolt prepared, and you can cast Guiding Bolt without a spell slot a number of times equal to your WIS modifier (minimum once), regaining them on a Long Rest. If you lose it, a 1-hour ceremony during a Short or Long Rest makes a new one.',
      grants: { spells: [{ id: 'guidance' }, { id: 'guiding-bolt', free: 'feature' }] },
    },
    {
      id: 'starry-form',
      name: 'Starry Form',
      level: 3,
      activation: 'bonus',
      text: 'Expend a Wild Shape use to become starlit for 10 minutes instead of a beast (ends if you dismiss it, are Incapacitated or use this again), keeping your statistics and shedding Bright Light 10 ft and Dim Light 10 ft more. Pick a constellation each time (change it among the sheet choices): Archer (on activation and as a Bonus Action, ranged spell attack within 60 ft for 1d8 + WIS Radiant), Chalice (when a slotted spell heals, you or a creature within 30 ft regains 1d8 + WIS HP) or Dragon (treat d20 rolls of 9 or lower as 10 on INT/WIS checks and CON saves to keep Concentration). Switch it on with the effect button (that spends the use).',
      choices: [
        {
          id: 'constellation',
          kind: 'option',
          count: 1,
          onSheet: true,
          label: 'Constellation (pick when you take Starry Form)',
          options: [
            {
              id: 'archer',
              name: 'Archer',
              activation: 'bonus',
              roll: { dice: '{at:3=1d8,10=2d8}+{mod:wis}', kind: 'damage', label: 'Radiant' },
              text: 'When you take Starry Form, and as a Bonus Action on later turns while it lasts, make a ranged spell attack against a creature within 60 feet: on a hit it takes 1d8 + your WIS modifier Radiant damage (2d8 from level 10).',
            },
            {
              id: 'chalice',
              name: 'Chalice',
              roll: { dice: '{at:3=1d8,10=2d8}+{mod:wis}', kind: 'heal', touch: true, label: 'Hit Points' },
              text: 'When you cast a spell with a spell slot that restores Hit Points, you or another creature within 30 feet regains 1d8 + your WIS modifier Hit Points (2d8 from level 10).',
            },
            {
              id: 'dragon',
              name: 'Dragon',
              text: 'On an Intelligence or Wisdom check, or a Constitution save to keep Concentration, a d20 roll of 9 or lower counts as a 10 (switch this on while Starry Form is on and the sheet applies it). From level 10 you also have a 20-foot Fly Speed and can hover.',
            },
          ],
        },
      ],
    },
    {
      id: 'cosmic-omen',
      name: 'Cosmic Omen',
      level: 6,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      roll: { dice: '1d6', kind: 'other', label: 'Weal adds, Woe subtracts' },
      text: 'After each Long Rest, roll a die: even gives Weal, odd gives Woe until your next Long Rest (set it among the sheet choices). Weal: when a creature you can see within 30 feet is about to make a D20 Test, use your Reaction to roll 1d6 and add it to the total. Woe: the same, but subtract the 1d6.',
      choices: [
        {
          id: 'omen',
          kind: 'option',
          count: 1,
          onSheet: true,
          label: 'Omen until your next Long Rest (even = Weal, odd = Woe)',
          options: [
            { id: 'weal', name: 'Weal', text: 'Your Cosmic Omen reaction adds 1d6 to the D20 Test.' },
            { id: 'woe', name: 'Woe', text: 'Your Cosmic Omen reaction subtracts 1d6 from the D20 Test.' },
          ],
        },
      ],
    },
    {
      id: 'twinkling-constellations',
      name: 'Twinkling Constellations',
      level: 10,
      activation: 'always',
      text: 'The Archer and Chalice 1d8 become 2d8, and the Dragon also gives a 20-foot Fly Speed with hover. At the start of each of your turns in Starry Form, you can switch constellations (change it among the sheet choices).',
    },
    {
      id: 'full-of-stars',
      name: 'Full of Stars',
      level: 14,
      activation: 'always',
      text: 'While in Starry Form, you have Resistance to Bludgeoning, Piercing and Slashing damage (added while its effect is on).',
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
      text: "Surround yourself with a 5-foot Emanation of spirits for 10 minutes; you can Dash and Disengage when you create it and as a Bonus Action while it lasts. When you hit with an attack roll or your swarm's bite deals damage, the target makes a CON save against your spell save DC or takes 1d8 Necrotic damage and is pushed 10 feet. You can expend a Wild Shape use to regain this.",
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
