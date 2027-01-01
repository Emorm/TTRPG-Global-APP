/**
 * 2014 subclasses for the Druid, Fighter and Monk (PHB 2014, Xanathar's, Tasha's, SCAG, Wildemount,
 * Fizban's), adapted to the 2024 classes. Features keep their 2014 levels; the engine moves any
 * feature below the class's subclass level up to it. Text is our own short summary of the rules.
 */
import { ARTISANS_TOOLS } from '../srd/equipment';
import type { Skill } from '../../rules/types';
import type { FeatureDef, OptionDef, SubclassDef } from '../types';

/** Class levels 1–20, for pools that equal your level. */
const LEVEL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

/** Hidden feature granting always-prepared spells at a later level. */
function spellStep(sub: string, level: number, ids: string[], ability?: 'wis' | 'int'): FeatureDef {
  return {
    id: `${sub}-spells-${level}`,
    name: `Circle Spells (level ${level})`,
    level,
    hidden: true,
    text: `Circle spells you always have prepared from level ${level}.`,
    grants: { spells: ids.map((id) => (ability ? { id, ability } : { id })) },
  };
}

// ---------------------------------------------------------------------------------------------
// Druid

/** One land of the 2014 Circle of the Land: spells at Druid levels 3, 5, 7 and 9. */
function land(id: string, name: string, spells: [string[], string[], string[], string[]], names: string): OptionDef {
  return {
    id,
    name,
    text: names,
    grants: { spells: spells[0].map((s) => ({ id: s })) },
    features: [5, 7, 9].map((lvl, i) => ({
      id: `${id}-${lvl}`,
      name: `${name} spells (level ${lvl})`,
      level: lvl,
      hidden: true,
      text: `More spells of your land, always prepared, from level ${lvl}.`,
      grants: { spells: spells[i + 1].map((s) => ({ id: s })) },
    })),
  };
}

const LANDS: OptionDef[] = [
  land('arctic', 'Arctic', [['hold-person', 'spike-growth'], ['sleet-storm', 'slow'], ['freedom-of-movement', 'ice-storm'], ['commune-with-nature', 'cone-of-cold']],
    'Level 3: Hold Person, Spike Growth. Level 5: Sleet Storm, Slow. Level 7: Freedom of Movement, Ice Storm. Level 9: Commune with Nature, Cone of Cold.'),
  land('coast', 'Coast', [['mirror-image', 'misty-step'], ['water-breathing', 'water-walk'], ['control-water', 'freedom-of-movement'], ['conjure-elemental', 'scrying']],
    'Level 3: Mirror Image, Misty Step. Level 5: Water Breathing, Water Walk. Level 7: Control Water, Freedom of Movement. Level 9: Conjure Elemental, Scrying.'),
  land('desert', 'Desert', [['blur', 'silence'], ['create-food-and-water', 'protection-from-energy'], ['blight', 'hallucinatory-terrain'], ['insect-plague', 'wall-of-stone']],
    'Level 3: Blur, Silence. Level 5: Create Food and Water, Protection from Energy. Level 7: Blight, Hallucinatory Terrain. Level 9: Insect Plague, Wall of Stone.'),
  land('forest', 'Forest', [['barkskin', 'spider-climb'], ['call-lightning', 'plant-growth'], ['divination', 'freedom-of-movement'], ['commune-with-nature', 'tree-stride']],
    'Level 3: Barkskin, Spider Climb. Level 5: Call Lightning, Plant Growth. Level 7: Divination, Freedom of Movement. Level 9: Commune with Nature, Tree Stride.'),
  land('grassland', 'Grassland', [['invisibility', 'pass-without-trace'], ['daylight', 'haste'], ['divination', 'freedom-of-movement'], ['dream', 'insect-plague']],
    'Level 3: Invisibility, Pass without Trace. Level 5: Daylight, Haste. Level 7: Divination, Freedom of Movement. Level 9: Dream, Insect Plague.'),
  land('mountain', 'Mountain', [['spider-climb', 'spike-growth'], ['lightning-bolt', 'meld-into-stone'], ['stone-shape', 'stoneskin'], ['passwall', 'wall-of-stone']],
    'Level 3: Spider Climb, Spike Growth. Level 5: Lightning Bolt, Meld into Stone. Level 7: Stone Shape, Stoneskin. Level 9: Passwall, Wall of Stone.'),
  land('swamp', 'Swamp', [['darkness', 'acid-arrow'], ['water-walk', 'stinking-cloud'], ['freedom-of-movement', 'locate-creature'], ['insect-plague', 'scrying']],
    "Level 3: Darkness, Melf's Acid Arrow. Level 5: Water Walk, Stinking Cloud. Level 7: Freedom of Movement, Locate Creature. Level 9: Insect Plague, Scrying."),
  land('underdark', 'Underdark', [['spider-climb', 'web'], ['gaseous-form', 'stinking-cloud'], ['greater-invisibility', 'stone-shape'], ['cloudkill', 'insect-plague']],
    'Level 3: Spider Climb, Web. Level 5: Gaseous Form, Stinking Cloud. Level 7: Greater Invisibility, Stone Shape. Level 9: Cloudkill, Insect Plague.'),
];

const dreams: SubclassDef = {
  id: 'dreams',
  classId: 'druid',
  name: 'Circle of Dreams',
  source: 'xge2014',
  summary: 'A druid touched by the Feywild courts who heals allies, guards camps and slips along fey paths.',
  features: [
    {
      id: 'balm-of-the-summer-court',
      name: 'Balm of the Summer Court',
      level: 2,
      activation: 'bonus',
      uses: { count: LEVEL, recharge: 'long', pool: 'dice' },
      roll: { dice: '1d6', kind: 'heal' },
      text: 'You have a pool of d6s equal to your Druid level. As a Bonus Action, pick an ally you can see within 120 feet and spend up to half your Druid level of those dice: it regains HP equal to their total plus 1 Temporary Hit Point per die spent. The pool refills after a Long Rest.',
    },
    {
      id: 'hearth-of-moonlight-and-shadow',
      name: 'Hearth of Moonlight and Shadow',
      level: 6,
      text: 'When you start a Short or Long Rest, touch a point to raise an invisible 30-foot-radius sphere (blocked by total cover) for the rest. You and your allies inside gain +5 to Dexterity (Stealth) and Wisdom (Perception) checks, and open flames inside can\'t be seen from outside. It ends when the rest ends or you leave it. Turn it on to add the +5 to your checks; a rest ends it.',
    },
    {
      id: 'hidden-paths',
      name: 'Hidden Paths',
      level: 10,
      activation: 'bonus',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'As a Bonus Action, teleport up to 60 feet to an unoccupied space you can see; or as an action, teleport a willing creature you touch up to 30 feet to a space you can see. Uses equal your WIS modifier (minimum 1) per Long Rest.',
    },
    {
      id: 'walker-in-dreams',
      name: 'Walker in Dreams',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: 'When you finish a Short Rest, you can cast Dream (you are the messenger), Scrying or Teleportation Circle without a slot or Material components. This Teleportation Circle opens to the spot of your last Long Rest on this plane (if none, it fails without being used up). Once per Long Rest.',
      grants: { spells: [{ id: 'dream', ability: 'wis', free: 'feature', noSlots: true }, { id: 'scrying', ability: 'wis', free: 'feature', noSlots: true }, { id: 'teleportation-circle', ability: 'wis', free: 'feature', noSlots: true }] },
    },
  ],
};

const land2014: SubclassDef = {
  id: 'land-2014',
  classId: 'druid',
  name: 'Circle of the Land (2014)',
  source: 'phb2014',
  summary: 'A sage of the old rites whose extra spells come from the land of their initiation.',
  features: [
    {
      id: 'bonus-cantrip',
      name: 'Bonus Cantrip',
      level: 2,
      text: 'You learn one extra Druid cantrip of your choice.',
      choices: [{ id: 'cantrip', kind: 'cantrip', count: 1, spellList: 'druid' }],
    },
    {
      id: 'natural-recovery',
      name: 'Natural Recovery',
      level: 2,
      uses: { count: 1, recharge: 'long' },
      text: 'During a Short Rest, recover expended spell slots with a combined level up to half your Druid level (round up), none of level 6 or higher. Once per Long Rest.',
    },
    {
      id: 'circle-spells',
      name: 'Circle Spells',
      level: 3,
      text: 'Pick the land you were initiated in. At Druid levels 3, 5, 7 and 9 you gain its spells; they are always prepared, don\'t count against your prepared spells and count as Druid spells for you. The app adds the later spells as you level.',
      choices: [{ id: 'land', kind: 'option', count: 1, label: 'Choose your land', options: LANDS }],
    },
    {
      id: 'lands-stride',
      name: "Land's Stride",
      level: 6,
      text: "Nonmagical difficult terrain costs you no extra movement, and nonmagical plants don't slow or hurt you. You have Advantage on saves against plants magically created or controlled to hinder movement (such as Entangle).",
    },
    {
      id: 'natures-ward',
      name: "Nature's Ward",
      level: 10,
      text: "Elementals and fey can't charm or frighten you, and you are immune to poison and disease.",
      grants: { immunities: ['poison'], conditionImmunities: ['poisoned'] },
    },
    {
      id: 'natures-sanctuary',
      name: "Nature's Sanctuary",
      level: 14,
      text: 'A Beast or Plant that attacks you must first make a WIS save against your spell save DC (it knows this beforehand). On a failure it must choose another target or the attack misses; on a success it is immune to this for 24 hours.',
    },
  ],
};

const moon2014: SubclassDef = {
  id: 'moon-2014',
  classId: 'druid',
  name: 'Circle of the Moon (2014)',
  source: 'phb2014',
  summary: 'A fierce shapeshifter who takes on stronger beast forms and, later, elementals.',
  features: [
    {
      id: 'combat-wild-shape',
      roll: { dice: '1d8', kind: 'heal', label: 'per level of the slot spent' },
      name: 'Combat Wild Shape',
      level: 2,
      activation: 'bonus',
      text: "You can use Wild Shape as a Bonus Action. While transformed, you can take a Bonus Action to expend a spell slot and regain 1d8 HP for each of its levels (a number of d8s equal to that slot's level). The slot button rolls and heals you.",
    },
    {
      id: 'circle-forms',
      name: 'Circle Forms',
      level: 2,
      text: 'Your Wild Shape can become a beast of CR up to 1 (ignore the table\'s CR limit but keep its other limits). From Druid level 6, the CR limit is your Druid level divided by 3, rounded down.',
    },
    {
      id: 'primal-strike',
      name: 'Primal Strike',
      level: 6,
      text: 'Your attacks in beast form count as magical for overcoming resistance and immunity to nonmagical damage.',
    },
    {
      id: 'elemental-wild-shape',
      activation: 'bonus',
      name: 'Elemental Wild Shape',
      level: 10,
      text: 'You can expend two Wild Shape uses at once to become an air, earth, fire or water elemental.',
    },
    {
      id: 'thousand-forms',
      name: 'Thousand Forms',
      level: 14,
      text: 'You can cast Alter Self at will.',
      grants: { spells: [{ id: 'alter-self', ability: 'wis', atWill: true }] },
    },
  ],
};

const shepherd: SubclassDef = {
  id: 'shepherd',
  classId: 'druid',
  name: 'Circle of the Shepherd',
  source: 'xge2014',
  summary: 'A guardian of beasts and fey who summons totem spirits and strengthens conjured creatures.',
  features: [
    {
      id: 'speech-of-the-woods',
      name: 'Speech of the Woods',
      level: 2,
      text: 'You speak, read and write Sylvan. Beasts understand what you say and you can make sense of their sounds and gestures, though this grants no special friendship.',
      grants: { languages: ['Sylvan'] },
    },
    {
      id: 'spirit-totem',
      name: 'Spirit Totem',
      level: 2,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'As a Bonus Action, summon an incorporeal spirit at a point within 60 feet; it projects a 30-foot-radius aura for 1 minute and you can move it 60 feet as a Bonus Action. Pick the Bear, Hawk or Unicorn (below): turning one on spends this use. Once per Short or Long Rest.',
    },
    {
      id: 'spirit-totem-bear',
      name: 'Spirit Totem: Bear',
      level: 2,
      activation: 'bonus',
      cost: { feature: 'spirit-totem' },
      roll: { dice: '5+{level}', kind: 'temp', touch: true, label: 'Bear Spirit' },
      text: 'Creatures of your choice in the aura when it appears gain 5 + Druid level Temporary HP, and you and your allies have Advantage on STR checks and STR saves while in it (turned on for you here).',
    },
    {
      id: 'spirit-totem-hawk',
      name: 'Spirit Totem: Hawk',
      level: 2,
      activation: 'bonus',
      cost: { feature: 'spirit-totem' },
      text: 'While a creature is in the aura, you can use your Reaction to give Advantage to an attack roll against it. You and your allies have Advantage on WIS (Perception) checks while in the aura (turned on for you here).',
    },
    {
      id: 'spirit-totem-unicorn',
      name: 'Spirit Totem: Unicorn',
      level: 2,
      activation: 'bonus',
      cost: { feature: 'spirit-totem' },
      text: 'You and your allies have Advantage on ability checks to detect creatures in the aura. While it is on, when you cast a spell with a slot that restores HP to anyone, creatures of your choice in the aura also regain HP equal to your Druid level (shown with the spell).',
    },
    {
      id: 'mighty-summoner',
      name: 'Mighty Summoner',
      level: 6,
      text: 'Beasts and fey you summon or create with a spell gain 2 extra HP per Hit Die, and their natural weapons count as magical for overcoming resistance and immunity.',
    },
    {
      id: 'guardian-spirit',
      name: 'Guardian Spirit',
      level: 10,
      roll: { dice: '{at:10=5,12=6,14=7,16=8,18=9,20=10}', kind: 'heal', touch: true, label: 'half your Druid level' },
      text: 'A beast or fey you summoned or created with a spell that ends its turn in your Spirit Totem aura regains HP equal to half your Druid level.',
    },
    {
      id: 'faithful-summons',
      name: 'Faithful Summons',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: 'When you drop to 0 HP or are Incapacitated against your will, you immediately gain the effect of Conjure Animals at 9th level: four beasts of CR 2 or lower appear within 20 feet and defend you for 1 hour (no Concentration). Once per Long Rest.',
    },
  ],
};

const spores2014: SubclassDef = {
  id: 'spores-2014',
  classId: 'druid',
  name: 'Circle of Spores (2014)',
  source: 'tce2014',
  summary: 'A druid of rot and renewal wreathed in necrotic spores that also raise fallen foes as zombies.',
  features: [
    {
      id: 'circle-spells',
      name: 'Circle Spells',
      level: 2,
      text: 'You learn Chill Touch. These spells are always prepared and count as Druid spells: level 3 Blindness/Deafness, Gentle Repose; level 5 Animate Dead, Gaseous Form; level 7 Blight, Confusion; level 9 Cloudkill, Contagion.',
      grants: { spells: [{ id: 'chill-touch' }] },
    },
    spellStep('spores', 3, ['blindness-deafness', 'gentle-repose']),
    spellStep('spores', 5, ['animate-dead', 'gaseous-form']),
    spellStep('spores', 7, ['blight', 'confusion']),
    spellStep('spores', 9, ['cloudkill', 'contagion']),
    {
      id: 'halo-of-spores',
      roll: { dice: '{at:2=1d4,6=1d6,10=1d8,14=1d10}', kind: 'damage', label: 'Necrotic', boost: { whileEffect: 'symbiotic-entity', dice: '{at:2=2d4,6=2d6,10=2d8,14=2d10}' } },
      name: 'Halo of Spores',
      level: 2,
      activation: 'reaction',
      text: 'When a creature you can see moves within 10 feet of you or starts its turn there, you can use your Reaction to deal 1d4 Necrotic damage to it unless it passes a CON save against your spell save DC. The die becomes 1d6 at Druid level 6, 1d8 at 10 and 1d10 at 14. While Symbiotic Entity is on, the die is rolled twice.',
    },
    {
      id: 'symbiotic-entity',
      roll: { dice: '1d6', kind: 'damage', label: 'Necrotic', onHit: { weapon: 'melee', whileEffect: 'symbiotic-entity', name: 'Symbiotic Entity' } },
      name: 'Symbiotic Entity',
      level: 2,
      activation: 'action',
      text: 'As an action, expend a Wild Shape use to awaken your spores instead of changing shape: gain 4 Temporary HP per Druid level (turning it on here gives them). While active, your Halo of Spores rolls its die twice and adds them, and each hit of your melee weapon attacks deals +1d6 Necrotic (offered on your melee attack rows). It lasts 10 minutes, until those Temporary HP are gone, or until you use Wild Shape again.',
    },
    {
      id: 'fungal-infestation',
      name: 'Fungal Infestation',
      level: 6,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'When a Small or Medium Beast or Humanoid dies within 10 feet, use your Reaction to raise it as a Zombie with 1 HP for 1 hour. It acts right after you, obeys your mental commands and can only take the Attack action (one melee attack). Uses equal your WIS modifier (minimum 1) per Long Rest.',
    },
    {
      id: 'spreading-spores',
      name: 'Spreading Spores',
      level: 10,
      activation: 'bonus',
      roll: { dice: '{at:10=1d8,14=1d10}', kind: 'damage', label: 'Necrotic', boost: { whileEffect: 'symbiotic-entity', dice: '{at:10=2d8,14=2d10}' } },
      text: 'While Symbiotic Entity is active, as a Bonus Action fling spores to a 10-foot cube up to 30 feet away for 1 minute (ends if you do it again, dismiss it as a Bonus Action, or the entity ends). A creature entering or starting its turn there takes your Halo of Spores damage unless it passes a CON save against your spell save DC, at most once per turn. You can\'t use the Halo of Spores Reaction meanwhile.',
    },
    {
      id: 'fungal-body',
      name: 'Fungal Body',
      level: 14,
      text: "You can't be Blinded, Deafened, Frightened or Poisoned, and critical hits against you count as normal hits unless you are Incapacitated.",
      grants: { conditionImmunities: ['blinded', 'deafened', 'frightened', 'poisoned'] },
    },
  ],
};

const stars2014: SubclassDef = {
  id: 'stars-2014',
  classId: 'druid',
  name: 'Circle of Stars (2014)',
  source: 'tce2014',
  summary: 'A stargazer who wields a star map and takes on a glowing constellation form.',
  features: [
    {
      id: 'star-map',
      name: 'Star Map',
      level: 2,
      uses: { count: 'pb', recharge: 'long' },
      text: 'You have a Tiny star chart that works as your Druid spellcasting focus. While holding it you know Guidance, always have Guiding Bolt prepared, and can cast Guiding Bolt without a slot a number of times equal to your Proficiency Bonus per Long Rest. A lost map can be remade in a 1-hour ceremony during a rest.',
      grants: { spells: [{ id: 'guidance' }, { id: 'guiding-bolt' }] },
    },
    {
      id: 'starry-form',
      name: 'Starry Form',
      level: 2,
      activation: 'bonus',
      text: 'As a Bonus Action, expend a Wild Shape use to take a starry form for 10 minutes instead of a beast (sheds bright light 10 ft, dim 10 ft more; ends if dismissed, Incapacitated or used again). Pick a constellation each time. Archer: when you take the form and as a Bonus Action on later turns, make a ranged spell attack within 60 feet for 1d8 + WIS modifier Radiant. Chalice: when a slotted spell of yours heals someone, you or another creature within 30 feet regains 1d8 + WIS modifier HP. Dragon: on INT or WIS checks and CON saves to keep Concentration, treat a d20 roll of 9 or lower as 10.',
    },
    {
      id: 'starry-form-archer',
      name: 'Starry Form: Archer',
      level: 2,
      activation: 'bonus',
      roll: { dice: '{at:2=1d8,10=2d8}+{mod:wis}', kind: 'damage', label: 'Radiant' },
      text: 'While in Starry Form with the Archer constellation: as a Bonus Action, make a ranged spell attack at a creature within 60 feet, dealing 1d8 + WIS modifier Radiant on a hit (2d8 from Druid level 10). No extra Wild Shape use.',
    },
    {
      id: 'starry-form-chalice',
      name: 'Starry Form: Chalice',
      level: 2,
      roll: { dice: '{at:2=1d8,10=2d8}+{mod:wis}', kind: 'heal', touch: true },
      text: 'While in Starry Form with the Chalice constellation: when a spell you cast with a slot restores HP, you or another creature within 30 feet regains 1d8 + WIS modifier HP (2d8 from Druid level 10).',
    },
    {
      id: 'starry-form-dragon',
      name: 'Starry Form: Dragon',
      level: 2,
      text: 'While in Starry Form with the Dragon constellation: on an INT or WIS check, or a CON save to keep Concentration, treat a d20 roll of 9 or lower as a 10. From Druid level 10 you also have a Fly Speed of 20 feet and can hover. Turn it on with Starry Form.',
    },
    {
      id: 'cosmic-omen',
      roll: { dice: '1d6', kind: 'other', label: 'Add or subtract' },
      name: 'Cosmic Omen',
      level: 6,
      activation: 'reaction',
      uses: { count: 'pb', recharge: 'long' },
      text: 'After each Long Rest, roll a die. Even (Weal): when a creature you can see within 30 feet is about to make an attack roll, save or check, use your Reaction to add 1d6 to it. Odd (Woe): subtract 1d6 instead. Uses equal your Proficiency Bonus per Long Rest.',
    },
    {
      id: 'twinkling-constellations',
      name: 'Twinkling Constellations',
      level: 10,
      text: 'Archer and Chalice deal or heal 2d8 instead of 1d8, and the Dragon gives a Fly Speed of 20 feet (hover). At the start of each of your turns in Starry Form, you can switch constellations.',
    },
    {
      id: 'full-of-stars',
      name: 'Full of Stars',
      level: 14,
      text: 'While in Starry Form you have Resistance to Bludgeoning, Piercing and Slashing damage (added when Starry Form is turned on).',
    },
  ],
};

const wildfire: SubclassDef = {
  id: 'wildfire',
  classId: 'druid',
  name: 'Circle of Wildfire',
  source: 'tce2014',
  summary: 'A druid bonded to a spirit of fire that burns and renews, healing allies and scorching foes.',
  features: [
    {
      id: 'circle-spells',
      name: 'Circle Spells',
      level: 2,
      text: 'Always prepared and counted as Druid spells: level 2 Burning Hands, Cure Wounds; level 3 Flaming Sphere, Scorching Ray; level 5 Plant Growth, Revivify; level 7 Aura of Life, Fire Shield; level 9 Flame Strike, Mass Cure Wounds.',
      grants: { spells: [{ id: 'burning-hands' }, { id: 'cure-wounds' }] },
    },
    spellStep('wildfire', 3, ['flaming-sphere', 'scorching-ray']),
    spellStep('wildfire', 5, ['plant-growth', 'revivify']),
    spellStep('wildfire', 7, ['aura-of-life', 'fire-shield']),
    spellStep('wildfire', 9, ['flame-strike', 'mass-cure-wounds']),
    {
      id: 'summon-wildfire-spirit',
      roll: { dice: '2d6', kind: 'damage', label: 'Fire' },
      name: 'Summon Wildfire Spirit',
      level: 2,
      activation: 'action',
      text: 'As an action, expend a Wild Shape use to summon your wildfire spirit within 30 feet for 1 hour (turn it on here; add the spirit on the Companions screen to track its HP); creatures within 10 feet of it (not you) make a DEX save against your spell save DC or take 2d6 Fire. Spirit: Small elemental, AC 13, HP 5 + 5 × Druid level, Speed 30 ft and fly 30 ft (hover), immune to Fire and to Charmed, Frightened, Grappled, Prone and Restrained. It acts after you and only Dodges unless you use a Bonus Action to command it. Flame Seed: ranged attack with your spell attack bonus, 60 ft, 1d6 + PB Fire. Fiery Teleportation: it and willing creatures within 5 feet teleport up to 15 feet; creatures within 5 feet of where it left make a DEX save or take 1d6 + PB Fire.',
    },
    {
      id: 'enhanced-bond',
      roll: { dice: '1d8', kind: 'other', label: 'Extra fire damage or healing' },
      name: 'Enhanced Bond',
      level: 6,
      text: 'While your spirit is summoned, a spell you cast that deals Fire damage or heals adds 1d8 to one damage or healing roll (added to your spells while Summon Wildfire Spirit is on), and spells with a range other than Self can originate from you or the spirit.',
    },
    {
      id: 'cauterizing-flames',
      roll: { dice: '2d10+{mod:wis}', kind: 'heal', touch: true, orDamage: 'Fire' },
      name: 'Cauterizing Flames',
      level: 10,
      activation: 'reaction',
      uses: { count: 'pb', recharge: 'long' },
      text: 'When a Small or larger creature dies within 30 feet of you or your spirit, a harmless flame lingers in its space for 1 minute. When a creature you can see enters it, use your Reaction to put it out and either heal that creature or deal Fire damage to it: 2d10 + WIS modifier. Uses equal your Proficiency Bonus per Long Rest.',
    },
    {
      id: 'blazing-revival',
      name: 'Blazing Revival',
      level: 14,
      uses: { count: 1, recharge: 'long' },
      text: 'When you drop to 0 HP and fall Unconscious while your spirit is within 120 feet, you can make the spirit drop to 0 HP; you regain half your HP and stand up. Once per Long Rest.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Fighter

const ARCANE_SHOTS: OptionDef[] = [
  { id: 'banishing-arrow', name: 'Banishing Arrow', text: 'The target makes a CHA save or is shunted to the Feywild until the end of its next turn (Speed 0, Incapacitated), then returns to its space or the nearest free one. At Fighter level 18 it also takes 2d6 Force.' },
  { id: 'beguiling-arrow', name: 'Beguiling Arrow', text: "The target takes +2d6 Psychic and makes a WIS save or is Charmed by an ally of yours within 30 feet of it until the start of your next turn (ends if that ally harms it or forces a save). 4d6 at Fighter level 18." },
  { id: 'bursting-arrow', name: 'Bursting Arrow', text: 'After the hit, the target and every other creature within 10 feet of it take 2d6 Force. 4d6 at Fighter level 18.' },
  { id: 'enfeebling-arrow', name: 'Enfeebling Arrow', text: 'The target takes +2d6 Necrotic and makes a CON save or deals half damage with its weapon attacks until the start of your next turn. 4d6 at Fighter level 18.' },
  { id: 'grasping-arrow', name: 'Grasping Arrow', text: "The target takes +2d6 Poison, its Speed drops by 10 feet, and it takes 2d6 Slashing the first time it moves 1+ feet on each turn without teleporting. The brambles last 1 minute (or until you use this again); anyone who can reach it can use an action and an Athletics check against your Arcane Shot DC to remove them. Both become 4d6 at Fighter level 18." },
  { id: 'piercing-arrow', name: 'Piercing Arrow', text: 'No attack roll: the arrow flies in a 1-foot-wide, 30-foot line through objects and cover. Each creature in the line makes a DEX save, taking the arrow\'s damage +1d6 Piercing on a failure or half on a success. 2d6 at Fighter level 18.' },
  { id: 'seeking-arrow', name: 'Seeking Arrow', text: "No attack roll: pick a creature you saw in the last minute within the bow's range; the arrow curves around corners and ignores half and three-quarters cover. It makes a DEX save, taking the arrow's damage +1d6 Force and revealing its location on a failure, or half damage on a success. 2d6 at Fighter level 18." },
  { id: 'shadow-arrow', name: 'Shadow Arrow', text: "The target takes +2d6 Psychic and makes a WIS save or can't see beyond 5 feet until the start of your next turn. 4d6 at Fighter level 18." },
];

/** What each 2014 option rolls (2d6, 4d6 at Fighter level 18), spending an Arcane Shot use. */
const ARROW = (low: string, high: string) => `{at:3=${low},18=${high}}`;
const ARROW_ROLL: Record<string, NonNullable<FeatureDef['roll']>> = {
  // Before level 18 only the save (a rider); from 18 it also deals 2d6 Force, rolled on the hit.
  'banishing-arrow': { dice: ARROW('', '2d6'), kind: 'damage', label: 'Force; CHA save or banished to the Feywild until the end of its next turn', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Banishing Arrow' } },
  'beguiling-arrow': { dice: ARROW('2d6', '4d6'), kind: 'damage', label: 'Psychic', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Beguiling Arrow' } },
  'bursting-arrow': { dice: ARROW('2d6', '4d6'), kind: 'damage', label: 'Force (the target and each creature within 10 feet)', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Bursting Arrow' } },
  'enfeebling-arrow': { dice: ARROW('2d6', '4d6'), kind: 'damage', label: 'Necrotic', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Enfeebling Arrow' } },
  'grasping-arrow': { dice: ARROW('2d6', '4d6'), kind: 'damage', label: 'Poison', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Grasping Arrow' } },
  'piercing-arrow': { dice: ARROW('1d6', '2d6'), kind: 'damage', label: "Piercing, on top of the arrow's damage (half on a success)" },
  'seeking-arrow': { dice: ARROW('1d6', '2d6'), kind: 'damage', label: "Force, on top of the arrow's damage (half on a success)" },
  'shadow-arrow': { dice: ARROW('2d6', '4d6'), kind: 'damage', label: 'Psychic', onHit: { weapon: 'ranged', oncePerTurn: true, name: 'Shadow Arrow' } },
};
const ARROWS: OptionDef[] = ARCANE_SHOTS.map((o) => ({ ...o, cost: { feature: 'arcane-shot' }, roll: ARROW_ROLL[o.id] }));

const arcaneArcher2014: SubclassDef = {
  id: 'arcane-archer-2014',
  classId: 'fighter',
  name: 'Arcane Archer (2014)',
  source: 'xge2014',
  summary: 'An archer of an elven tradition who weaves spell effects into magic arrows.',
  features: [
    {
      id: 'arcane-archer-lore',
      name: 'Arcane Archer Lore',
      level: 3,
      text: 'You gain proficiency in Arcana or Nature, and learn Prestidigitation or Druidcraft.',
      choices: [
        { id: 'skill', kind: 'skill', count: 1, from: ['arcana', 'nature'] },
        { id: 'cantrip', kind: 'cantrip', count: 1, from: ['prestidigitation', 'druidcraft'] },
      ],
    },
    {
      id: 'arcane-shot',
      name: 'Arcane Shot',
      level: 3,
      uses: { count: 2, recharge: 'short' },
      text: 'You learn two Arcane Shot options (one more at Fighter levels 7, 10, 15 and 18). Once per turn, when you fire an arrow from a Shortbow or Longbow as part of the Attack action, apply one option (decided on a hit, unless it needs no attack roll). Two uses per Short or Long Rest. Saves use DC 8 + Proficiency Bonus + INT modifier. Options improve at Fighter level 18.',
      choices: [{ id: 'shots', kind: 'option', count: 2, group: 'arcane-shots', label: 'Choose 2 Arcane Shot options', options: ARROWS }],
    },
    {
      id: 'magic-arrow',
      name: 'Magic Arrow',
      level: 7,
      text: 'Nonmagical arrows you fire from a Shortbow or Longbow can count as magical for overcoming resistance and immunity until they hit or miss.',
    },
    {
      id: 'curving-shot',
      name: 'Curving Shot',
      level: 7,
      activation: 'bonus',
      text: 'When you miss with a magic arrow, use a Bonus Action to reroll the attack against another target within 60 feet of the first.',
    },
    { id: 'arcane-shot-7', name: 'Arcane Shot Option', level: 7, hidden: true, text: 'You learn another Arcane Shot option.', choices: [{ id: 'shots', kind: 'option', count: 1, group: 'arcane-shots', label: 'Choose 1 Arcane Shot option', options: ARROWS }] },
    { id: 'arcane-shot-10', name: 'Arcane Shot Option', level: 10, hidden: true, text: 'You learn another Arcane Shot option.', choices: [{ id: 'shots', kind: 'option', count: 1, group: 'arcane-shots', label: 'Choose 1 Arcane Shot option', options: ARROWS }] },
    {
      id: 'ever-ready-shot',
      name: 'Ever-Ready Shot',
      level: 15,
      text: 'When you roll Initiative with no Arcane Shot uses left, you regain one.',
    },
    { id: 'arcane-shot-15', name: 'Arcane Shot Option', level: 15, hidden: true, text: 'You learn another Arcane Shot option.', choices: [{ id: 'shots', kind: 'option', count: 1, group: 'arcane-shots', label: 'Choose 1 Arcane Shot option', options: ARROWS }] },
    { id: 'arcane-shot-18', name: 'Arcane Shot Option', level: 18, hidden: true, text: 'You learn another Arcane Shot option.', choices: [{ id: 'shots', kind: 'option', count: 1, group: 'arcane-shots', label: 'Choose 1 Arcane Shot option', options: ARROWS }] },
  ],
};

const banneret2014: SubclassDef = {
  id: 'banneret-2014',
  classId: 'fighter',
  name: 'Banneret (2014)',
  source: 'scag2014',
  summary: 'A knightly leader (the Purple Dragon Knight of Cormyr) whose bold deeds rally allies.',
  features: [
    {
      id: 'rallying-cry',
      name: 'Rallying Cry',
      level: 3,
      text: 'When you use Second Wind, up to three allies within 60 feet who can see or hear you each regain HP equal to your Fighter level.',
    },
    {
      id: 'royal-envoy',
      name: 'Royal Envoy',
      level: 7,
      text: 'You gain proficiency in Persuasion (if you already had it, pick Animal Handling, Insight, Intimidation or Performance instead), and your Proficiency Bonus is doubled for Persuasion checks.',
      grants: { skills: ['persuasion'], expertise: ['persuasion'] },
    },
    {
      id: 'inspiring-surge',
      name: 'Inspiring Surge',
      level: 10,
      text: 'When you use Action Surge, one ally within 60 feet who can see or hear you can use its Reaction to make one melee or ranged weapon attack. Two allies from Fighter level 18.',
    },
    {
      id: 'bulwark',
      name: 'Bulwark',
      level: 15,
      text: "When you use Indomitable to reroll an INT, WIS or CHA save and aren't Incapacitated, one ally within 60 feet who failed its save against the same effect and can see or hear you also rerolls, using the new roll.",
    },
  ],
};

const MANEUVER_LIST_2014: OptionDef[] = [
  { id: 'commanders-strike', name: "Commander's Strike", text: 'When you take the Attack action, give up one attack and use a Bonus Action to direct an ally who can see or hear you; it can use its Reaction to make one weapon attack, adding the die to its damage.' },
  { id: 'disarming-attack', name: 'Disarming Attack', text: 'On a weapon hit, add the die to damage; the target makes a STR save or drops an object of your choice it holds, which lands at its feet.' },
  { id: 'distracting-strike', name: 'Distracting Strike', text: 'On a weapon hit, add the die to damage; the next attack roll against the target by someone other than you, before your next turn starts, has Advantage.' },
  { id: 'evasive-footwork', name: 'Evasive Footwork', text: 'When you move, add the die to your AC until you stop moving.' },
  { id: 'feinting-attack', name: 'Feinting Attack', text: 'As a Bonus Action, feint at a creature within 5 feet: you have Advantage on your next attack roll against it this turn, and add the die to damage if it hits.' },
  { id: 'goading-attack', name: 'Goading Attack', text: 'On a weapon hit, add the die to damage; the target makes a WIS save or has Disadvantage on attacks against anyone but you until the end of your next turn.' },
  { id: 'lunging-attack', name: 'Lunging Attack', text: 'When you make a melee weapon attack on your turn, your reach for it grows by 5 feet; add the die to damage on a hit.' },
  { id: 'maneuvering-attack', name: 'Maneuvering Attack', text: 'On a weapon hit, add the die to damage; an ally who can see or hear you can use its Reaction to move up to half its Speed without provoking Opportunity Attacks from the target.' },
  { id: 'menacing-attack', name: 'Menacing Attack', text: 'On a weapon hit, add the die to damage; the target makes a WIS save or is Frightened of you until the end of your next turn.' },
  { id: 'parry', name: 'Parry', text: 'When a melee attack damages you, use your Reaction to reduce the damage by the die + your DEX modifier.' },
  { id: 'precision-attack', name: 'Precision Attack', text: 'When you make a weapon attack roll, add the die to it (before or after rolling, before the result is known).' },
  { id: 'pushing-attack', name: 'Pushing Attack', text: 'On a weapon hit, add the die to damage; a Large or smaller target makes a STR save or is pushed up to 15 feet away.' },
  { id: 'rally', name: 'Rally', text: 'As a Bonus Action, an ally who can see or hear you gains Temporary HP equal to the die + your CHA modifier.' },
  { id: 'riposte', name: 'Riposte', text: 'When a creature misses you with a melee attack, use your Reaction to make one melee weapon attack against it, adding the die to damage on a hit.' },
  { id: 'sweeping-attack', name: 'Sweeping Attack', text: 'When you hit with a melee weapon attack, pick another creature within 5 feet of the target and within your reach; if the original roll would hit it, it takes damage equal to the die (same damage type).' },
  { id: 'trip-attack', name: 'Trip Attack', text: 'On a weapon hit, add the die to damage; a Large or smaller target makes a STR save or falls Prone.' },
  { id: 'ambush', name: 'Ambush (TCE)', text: "When you make a DEX (Stealth) check or roll Initiative, add the die to the roll, unless you're Incapacitated." },
  { id: 'bait-and-switch', name: 'Bait and Switch (TCE)', text: "On your turn, spend 5 feet of movement to swap places with a willing creature within 5 feet (no Opportunity Attacks); you or it adds the die to AC until the start of your next turn." },
  { id: 'brace', name: 'Brace (TCE)', text: 'When a creature you can see moves into your reach, use your Reaction to make one weapon attack against it, adding the die to damage on a hit.' },
  { id: 'commanding-presence', name: 'Commanding Presence (TCE)', text: 'Add the die to a CHA (Intimidation, Performance or Persuasion) check.' },
  { id: 'grappling-strike', name: 'Grappling Strike (TCE)', text: 'Right after you hit with a melee attack on your turn, use a Bonus Action to try to grapple the target, adding the die to your STR (Athletics) check.' },
  { id: 'quick-toss', name: 'Quick Toss (TCE)', text: 'As a Bonus Action, make a ranged attack with a thrown weapon (you can draw it as part of this), adding the die to damage on a hit.' },
  { id: 'tactical-assessment', name: 'Tactical Assessment (TCE)', text: 'Add the die to an INT (Investigation or History) or WIS (Insight) check.' },
];

/** Superiority Die size by Fighter level. */
const SUPERIORITY_DIE = '{at:3=1d8,10=1d10,18=1d12}';

/** Maneuvers you use as a Bonus Action or Reaction show among those actions. */
const MANEUVER_ACTION_2014: Record<string, 'bonus' | 'reaction'> = {
  'commanders-strike': 'bonus',
  'feinting-attack': 'bonus',
  parry: 'reaction',
  riposte: 'reaction',
  brace: 'reaction',
  'grappling-strike': 'bonus',
  'quick-toss': 'bonus',
};
/** Maneuvers that add the die to the damage of the hit itself: offered on the attack rows, paid there. */
const ON_HIT_2014: Record<string, NonNullable<FeatureDef['roll']>['onHit']> = {
  'disarming-attack': { name: 'Disarming Attack' },
  'distracting-strike': { name: 'Distracting Strike' },
  'goading-attack': { name: 'Goading Attack' },
  'maneuvering-attack': { name: 'Maneuvering Attack' },
  'menacing-attack': { name: 'Menacing Attack' },
  'pushing-attack': { name: 'Pushing Attack' },
  'trip-attack': { name: 'Trip Attack' },
  'lunging-attack': { name: 'Lunging Attack', weapon: 'melee' },
  'sweeping-attack': { name: 'Sweeping Attack', weapon: 'melee' },
};
/** What the die of every other maneuver is rolled for (the roll spends the die). */
const ROLL_2014: Record<string, NonNullable<FeatureDef['roll']>> = {
  'commanders-strike': { dice: SUPERIORITY_DIE, kind: 'damage', label: "Added to the ally's damage" },
  'evasive-footwork': { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to AC while you move' },
  'feinting-attack': { dice: SUPERIORITY_DIE, kind: 'damage', label: 'Added to the damage if the attack hits' },
  parry: { dice: `${SUPERIORITY_DIE}+{mod:dex}`, kind: 'other', label: 'Damage prevented' },
  'precision-attack': { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to the attack roll' },
  rally: { dice: `${SUPERIORITY_DIE}+{mod:cha}`, kind: 'temp', label: 'Temporary Hit Points for an ally' },
  riposte: { dice: SUPERIORITY_DIE, kind: 'damage', label: 'Added to the damage if the attack hits' },
  ambush: { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to the Stealth check or Initiative' },
  'bait-and-switch': { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to AC' },
  brace: { dice: SUPERIORITY_DIE, kind: 'damage', label: 'Added to the damage if the attack hits' },
  'commanding-presence': { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to the check' },
  'grappling-strike': { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to the Athletics check' },
  'quick-toss': { dice: SUPERIORITY_DIE, kind: 'damage', label: 'Added to the damage if the attack hits' },
  'tactical-assessment': { dice: SUPERIORITY_DIE, kind: 'other', label: 'Added to the check' },
};

/** Every maneuver spends a Superiority Die; its die is rolled from the maneuver, or on the attack row for a hit. */
const MANEUVERS_2014: OptionDef[] = MANEUVER_LIST_2014.map((o) => {
  const onHit = ON_HIT_2014[o.id];
  const roll: FeatureDef['roll'] = onHit ? { dice: SUPERIORITY_DIE, kind: 'damage', label: o.id === 'sweeping-attack' ? 'To a second creature' : undefined, onHit } : ROLL_2014[o.id];
  return { ...o, activation: MANEUVER_ACTION_2014[o.id], cost: { feature: 'combat-superiority' }, roll };
});

/** Superior Technique (2014 fighting style): one maneuver, paid with the style's own d6 Superiority Die. */
export const SUPERIOR_TECHNIQUE_MANEUVERS: OptionDef[] = MANEUVERS_2014.map((o) => ({
  ...o,
  cost: { feature: 'superior-technique' },
  roll: o.roll ? { ...o.roll, dice: o.roll.dice.split(SUPERIORITY_DIE).join('1d6') } : o.roll,
}));

const battleMaster2014: SubclassDef = {
  id: 'battle-master-2014',
  classId: 'fighter',
  name: 'Battle Master (2014)',
  source: 'phb2014',
  summary: 'A scholar of war who fuels combat maneuvers with superiority dice.',
  features: [
    {
      id: 'combat-superiority',
      name: 'Combat Superiority',
      level: 3,
      uses: { count: [0, 0, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6], recharge: 'short' },
      roll: { dice: SUPERIORITY_DIE, kind: 'other', label: 'Superiority Die' },
      text: 'You learn three maneuvers (two more at Fighter levels 7, 10 and 15; each time you can also swap one). You have four Superiority Dice (d8s), five at level 7 and six at level 15, regained on a Short or Long Rest; one maneuver per attack. Save DC = 8 + Proficiency Bonus + STR or DEX modifier. Maneuvers marked TCE are the optional ones from Tasha\'s.',
      choices: [{ id: 'maneuvers', kind: 'option', count: 3, group: 'maneuvers', label: 'Choose 3 maneuvers', options: MANEUVERS_2014 }],
    },
    {
      id: 'student-of-war',
      name: 'Student of War',
      level: 3,
      text: "You gain proficiency with one type of Artisan's Tools.",
      choices: [{ id: 'tool', kind: 'tool', count: 1, from: ARTISANS_TOOLS, label: "Choose one type of Artisan's Tools" }],
    },
    {
      id: 'know-your-enemy',
      name: 'Know Your Enemy',
      level: 7,
      text: "After observing or interacting with a creature for 1 minute outside combat, learn whether it is your equal, superior or inferior in two of: STR, DEX or CON score, AC, current HP, total class levels, Fighter levels.",
    },
    { id: 'maneuvers-7', name: 'Additional Maneuvers', level: 7, hidden: true, text: 'You learn two more maneuvers.', choices: [{ id: 'maneuvers', kind: 'option', count: 2, group: 'maneuvers', label: 'Choose 2 maneuvers', options: MANEUVERS_2014 }] },
    {
      id: 'improved-combat-superiority',
      name: 'Improved Combat Superiority',
      level: 10,
      text: 'Your Superiority Dice become d10s, and d12s at Fighter level 18.',
      choices: [{ id: 'maneuvers', kind: 'option', count: 2, group: 'maneuvers', label: 'Choose 2 maneuvers', options: MANEUVERS_2014 }],
    },
    {
      id: 'relentless',
      name: 'Relentless',
      level: 15,
      text: 'When you roll Initiative with no Superiority Dice left, you regain one.',
      choices: [{ id: 'maneuvers', kind: 'option', count: 2, group: 'maneuvers', label: 'Choose 2 maneuvers', options: MANEUVERS_2014 }],
    },
  ],
};

const cavalier2014: SubclassDef = {
  id: 'cavalier-2014',
  classId: 'fighter',
  name: 'Cavalier (2014)',
  source: 'xge2014',
  summary: 'A mounted warrior and bodyguard who marks foes and shields those nearby.',
  features: [
    {
      id: 'bonus-proficiency',
      name: 'Bonus Proficiency',
      level: 3,
      text: 'Gain proficiency in Animal Handling, History, Insight, Performance or Persuasion, or learn one language.',
      choices: [
        {
          id: 'proficiency',
          kind: 'option',
          count: 1,
          options: [
            { id: 'skill', name: 'Skill', text: 'One of Animal Handling, History, Insight, Performance or Persuasion.', choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['animalHandling', 'history', 'insight', 'performance', 'persuasion'] }] },
            { id: 'language', name: 'Language', text: 'One language of your choice.', choices: [{ id: 'language', kind: 'language', count: 1 }] },
          ],
        },
      ],
    },
    {
      id: 'born-to-the-saddle',
      name: 'Born to the Saddle',
      level: 3,
      text: "You have Advantage on saves to avoid falling off your mount, land on your feet after falling 10 feet or less from it (if not Incapacitated), and mounting or dismounting costs only 5 feet of movement.",
    },
    {
      id: 'unwavering-mark',
      activation: 'bonus',
      name: 'Unwavering Mark',
      level: 3,
      uses: { count: 'mod:str', recharge: 'long' },
      roll: { dice: '{half}', kind: 'damage', label: 'Added to the Bonus Action attack (with Advantage)' },
      text: 'When you hit a creature with a melee weapon attack, mark it until the end of your next turn. While within 5 feet of you it has Disadvantage on attacks not aimed at you. If it damages someone else, on your next turn you can make a Bonus Action melee weapon attack against it with Advantage, adding half your Fighter level to the damage. That special attack can be used STR modifier times (minimum 1) per Long Rest.',
    },
    {
      id: 'warding-maneuver',
      roll: { dice: '1d8', kind: 'other', label: 'AC bonus' },
      name: 'Warding Maneuver',
      level: 7,
      activation: 'reaction',
      uses: { count: 'mod:con', recharge: 'long' },
      text: 'When you or a creature within 5 feet that you can see is hit by an attack, and you hold a melee weapon or shield, use your Reaction to add 1d8 to the target\'s AC against it; if it still hits, the target has Resistance to its damage. Uses equal your CON modifier (minimum 1) per Long Rest.',
    },
    {
      id: 'hold-the-line',
      name: 'Hold the Line',
      level: 10,
      text: 'Creatures provoke Opportunity Attacks from you when they move 5 feet or more within your reach, and a creature you hit with one has Speed 0 until the end of the turn.',
    },
    {
      id: 'ferocious-charger',
      name: 'Ferocious Charger',
      level: 15,
      text: 'Once per turn, if you move at least 10 feet straight toward a creature and then hit it with an attack, it makes a STR save (DC 8 + Proficiency Bonus + STR modifier) or falls Prone.',
    },
    {
      id: 'vigilant-defender',
      name: 'Vigilant Defender',
      level: 18,
      text: "On every other creature's turn you get a special Reaction usable only for an Opportunity Attack, and not on a turn when you used your normal Reaction.",
    },
  ],
};

const champion2014: SubclassDef = {
  id: 'champion-2014',
  classId: 'fighter',
  name: 'Champion (2014)',
  source: 'phb2014',
  summary: 'A fighter of raw physical excellence who lands critical hits more often.',
  features: [
    {
      id: 'improved-critical',
      name: 'Improved Critical',
      level: 3,
      text: 'Your weapon attacks score a critical hit on a roll of 19 or 20.',
    },
    {
      id: 'remarkable-athlete',
      grants: { mods: [{ target: 'check', value: 'halfPbUp', ability: ['str', 'dex', 'con'], when: 'notProficient' }] },
      name: 'Remarkable Athlete',
      level: 7,
      text: "Add half your Proficiency Bonus (round up) to STR, DEX and CON checks that don't already use it, and your running long jump grows by your STR modifier in feet.",
    },
    {
      id: 'additional-fighting-style',
      name: 'Additional Fighting Style',
      level: 10,
      text: 'You gain a second Fighting Style.',
      choices: [{ id: 'style', kind: 'feat', count: 1, featCategories: ['fightingStyle'] }],
    },
    {
      id: 'superior-critical',
      name: 'Superior Critical',
      level: 15,
      text: 'Your weapon attacks score a critical hit on a roll of 18–20.',
    },
    {
      id: 'survivor',
      roll: { dice: '5+{mod:con}', kind: 'heal' },
      name: 'Survivor',
      level: 18,
      text: 'At the start of each of your turns, if you have at least 1 HP but no more than half your HP, regain 5 + your CON modifier HP.',
    },
  ],
};

const echoKnight: SubclassDef = {
  id: 'echo-knight',
  classId: 'fighter',
  name: 'Echo Knight',
  source: 'egw2014',
  summary: 'A warrior who calls up echoes of alternate timelines to fight and swap places with.',
  features: [
    {
      id: 'manifest-echo',
      name: 'Manifest Echo',
      level: 3,
      activation: 'bonus',
      text: "As a Bonus Action, create a translucent echo of yourself in a space within 15 feet. It has AC 14 + Proficiency Bonus, 1 HP, immunity to all conditions, your save bonuses and your size, and lasts until destroyed, dismissed (Bonus Action), replaced, or you're Incapacitated; it is destroyed if it ends your turn more than 30 feet away. You can move it 30 feet on your turn (no action), swap places with it as a Bonus Action for 15 feet of movement, make any Attack-action attack from its space, and make Opportunity Attacks from its space when a creature moves 5+ feet away from it.",
    },
    {
      id: 'unleash-incarnation',
      name: 'Unleash Incarnation',
      level: 3,
      uses: { count: 'mod:con', recharge: 'long' },
      text: 'When you take the Attack action, make one extra melee attack from your echo\'s position. Uses equal your CON modifier (minimum 1) per Long Rest.',
    },
    {
      id: 'echo-avatar',
      name: 'Echo Avatar',
      level: 7,
      activation: 'action',
      text: 'As an action, see and hear through your echo for up to 10 minutes (you are Blinded and Deafened meanwhile); it can be up to 1,000 feet away during this time.',
    },
    {
      id: 'shadow-martyr',
      name: 'Shadow Martyr',
      level: 10,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: 'Before an attack roll against another creature you can see, use your Reaction to teleport your echo within 5 feet of it; the attack targets the echo instead. Once per Short or Long Rest.',
    },
    {
      id: 'reclaim-potential',
      roll: { dice: '2d6+{mod:con}', kind: 'temp' },
      name: 'Reclaim Potential',
      level: 15,
      uses: { count: 'mod:con', recharge: 'long' },
      text: 'When damage destroys your echo and you have no Temporary HP, gain 2d6 + CON modifier Temporary HP. Uses equal your CON modifier (minimum 1) per Long Rest.',
    },
    {
      id: 'legion-of-one',
      name: 'Legion of One',
      level: 18,
      text: 'Manifest Echo can create two echoes that coexist (a third destroys both), and either can be used for anything one echo could do. When you roll Initiative with no Unleash Incarnation uses left, you regain one.',
    },
  ],
};

const eldritchKnight2014: SubclassDef = {
  id: 'eldritch-knight-2014',
  classId: 'fighter',
  name: 'Eldritch Knight (2014)',
  source: 'phb2014',
  summary: 'A fighter who learns abjuration and evocation spells from the Wizard list.',
  spellcasting: {
    kind: 'third',
    ability: 'int',
    list: 'wizard',
    fromLevel: 3,
    cantrips: [0, 0, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
    prepared: [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13],
  },
  features: [
    {
      id: 'spellcasting',
      name: 'Spellcasting',
      level: 3,
      text: 'You cast Wizard spells with Intelligence: two cantrips (three at Fighter level 10) and the known spells on your table. Your leveled spells must be abjuration or evocation, except those learned at Fighter levels 3 (one of the first three), 8, 14 and 20, which can be any school. When you gain a Fighter level you can replace one known spell, following the same rule.',
    },
    {
      id: 'weapon-bond',
      name: 'Weapon Bond',
      level: 3,
      activation: 'bonus',
      text: "A 1-hour ritual (possible during a Short Rest) bonds you to a weapon within reach; you can have two. You can't be disarmed of a bonded weapon unless Incapacitated, and as a Bonus Action you can teleport one to your hand if it's on the same plane.",
    },
    {
      id: 'war-magic',
      name: 'War Magic',
      level: 7,
      activation: 'bonus',
      text: 'When you use your action to cast a cantrip, you can make one weapon attack as a Bonus Action.',
    },
    {
      id: 'eldritch-strike',
      name: 'Eldritch Strike',
      level: 10,
      text: 'A creature you hit with a weapon attack has Disadvantage on its next save against a spell you cast before the end of your next turn.',
    },
    {
      id: 'arcane-charge',
      name: 'Arcane Charge',
      level: 15,
      text: 'When you use Action Surge, you can teleport up to 30 feet to a space you can see, before or after the extra action.',
    },
    {
      id: 'improved-war-magic',
      name: 'Improved War Magic',
      level: 18,
      activation: 'bonus',
      text: 'When you use your action to cast any spell, you can make one weapon attack as a Bonus Action.',
    },
  ],
};

const psiWarrior2014: SubclassDef = {
  id: 'psi-warrior-2014',
  classId: 'fighter',
  name: 'Psi Warrior (2014)',
  source: 'tce2014',
  summary: 'A fighter who channels psionic energy into force strikes, shields and telekinesis.',
  features: [
    {
      id: 'psionic-power',
      name: 'Psionic Power',
      level: 3,
      uses: { count: 'f:2*pb', recharge: 'long' },
      roll: { dice: '{at:3=1d6,5=1d8,11=1d10,17=1d12}+{mod:int}', kind: 'damage', label: 'Force', onHit: { oncePerTurn: true, spends: true, name: 'Psionic Strike' } },
      text: 'You have Psionic Energy Dice equal to twice your Proficiency Bonus: d6, d8 at Fighter level 5, d10 at 11, d12 at 17. All return after a Long Rest; once per Short Rest you can regain one as a Bonus Action. Protective Field: when you or a creature within 30 feet takes damage, use your Reaction and a die to reduce it by the roll + INT modifier (minimum 1). Psionic Strike: once per turn, right after you hit a target within 30 feet with a weapon, spend a die to add the roll + INT modifier as Force damage. Telekinetic Movement: as an action, move a Large or smaller loose object or willing creature within 30 feet up to 30 feet (or a Tiny object to or from your hand); once per Short Rest, or spend a die to do it again.',
    },
    {
      id: 'protective-field',
      name: 'Protective Field',
      level: 3,
      activation: 'reaction',
      roll: { dice: '{at:3=1d6,5=1d8,11=1d10,17=1d12}+{mod:int}', kind: 'other', label: 'Damage prevented' },
      text: 'When you or a creature you can see within 30 feet takes damage, use your Reaction and expend one Psionic Energy Die: the damage drops by the roll + your INT modifier (minimum 1).',
    },
    {
      id: 'psionic-recovery',
      name: 'Psionic Recovery',
      level: 3,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'Part of Psionic Power. As a Bonus Action, regain one expended Psionic Energy Die. Once per Short or Long Rest.',
    },
    {
      id: 'telekinetic-movement',
      name: 'Telekinetic Movement',
      level: 3,
      activation: 'action',
      uses: { count: 1, recharge: 'short' },
      text: 'As an action, move a Large or smaller loose object or willing creature within 30 feet up to 30 feet to a space you can see, or move a Tiny object to or from your hand. Once per Short Rest, or expend a Psionic Energy Die to use it again.',
    },
    {
      id: 'psi-powered-leap',
      name: 'Psi-Powered Leap',
      level: 7,
      activation: 'bonus',
      uses: { count: 1, recharge: 'short' },
      text: 'As a Bonus Action, gain a Fly Speed equal to twice your walking Speed until the end of the turn. Once per Short Rest, or expend a Psionic Energy Die to use it again.',
    },
    {
      id: 'telekinetic-adept',
      name: 'Telekinetic Adept',
      level: 7,
      text: 'Psi-Powered Leap: as a Bonus Action gain a Fly Speed of twice your walking Speed until the end of the turn; once per Short Rest, or spend a die to repeat. Telekinetic Thrust: when your Psionic Strike deals damage, the target makes a STR save (DC 8 + Proficiency Bonus + INT modifier) or you knock it Prone or move it up to 10 feet horizontally.',
    },
    {
      id: 'guarded-mind',
      name: 'Guarded Mind',
      level: 10,
      text: 'You have Resistance to Psychic damage. If you start your turn Charmed or Frightened, you can spend a Psionic Energy Die to end every such effect on you.',
      grants: { resistances: ['psychic'] },
    },
    {
      id: 'bulwark-of-force',
      name: 'Bulwark of Force',
      level: 15,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, up to INT modifier (minimum 1) creatures you can see within 30 feet, you included, gain Half Cover for 1 minute or until you\'re Incapacitated. Once per Long Rest, or spend a Psionic Energy Die to use it again.',
    },
    {
      id: 'telekinetic-master',
      name: 'Telekinetic Master',
      level: 18,
      uses: { count: 1, recharge: 'long' },
      text: 'You can cast Telekinesis with no components, using Intelligence; on each turn you concentrate on it, you can make one weapon attack as a Bonus Action. Once per Long Rest, or spend a Psionic Energy Die to cast it again.',
      grants: { spells: [{ id: 'telekinesis', ability: 'int', free: 'feature' }] },
    },
  ],
};

/** Each rune is invoked once per Short or Long Rest, twice from Fighter level 15 (Master of Runes). */
const RUNE_USES = { count: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2], recharge: 'short' as const };
const adv = (skill: Skill) => ({ target: 'check' as const, value: 0, skill, advantage: true });
const RUNES: OptionDef[] = [
  { id: 'cloud-rune', name: 'Cloud Rune', activation: 'reaction', uses: RUNE_USES, grants: { mods: [adv('sleightOfHand'), adv('deception')] }, text: 'Advantage on DEX (Sleight of Hand) and CHA (Deception) checks. Invoke (Reaction, once per Short Rest): when you or a creature within 30 feet is hit by an attack, redirect it to another creature within 30 feet (not the attacker), using the same roll.' },
  { id: 'fire-rune', name: 'Fire Rune', uses: RUNE_USES, roll: { dice: '2d6', kind: 'damage', label: 'Fire', onHit: { name: 'Fire Rune', spends: true } }, text: 'Double your Proficiency Bonus on checks using a tool proficiency. Invoke (once per Short Rest): when you hit with a weapon, the target takes +2d6 Fire and makes a STR save or is Restrained by fiery shackles for 1 minute, taking 2d6 Fire at the start of each of its turns (save again at the end of each turn).' },
  { id: 'frost-rune', name: 'Frost Rune', activation: 'bonus', uses: RUNE_USES, grants: { mods: [adv('animalHandling'), adv('intimidation')] }, text: 'Advantage on WIS (Animal Handling) and CHA (Intimidation) checks. Invoke (Bonus Action, once per Short Rest): +2 to STR and CON checks and saves for 10 minutes.' },
  { id: 'stone-rune', name: 'Stone Rune', activation: 'reaction', uses: RUNE_USES, text: 'Advantage on WIS (Insight) checks and Darkvision 120 feet. Invoke (Reaction, once per Short Rest): a creature that ends its turn within 30 feet makes a WIS save or is Charmed for 1 minute (Speed 0, Incapacitated), saving again at the end of each turn.', grants: { darkvision: 120, mods: [adv('insight')] } },
  { id: 'hill-rune', name: 'Hill Rune', activation: 'bonus', uses: RUNE_USES, text: 'Advantage on saves against being Poisoned and Resistance to Poison damage. Invoke (Bonus Action, once per Short Rest): Resistance to Bludgeoning, Piercing and Slashing damage for 1 minute.', prerequisite: { level: 7 }, grants: { resistances: ['poison'], mods: [{ target: 'save', value: 0, advantage: true, vs: 'poisoned' }] } },
  { id: 'storm-rune', name: 'Storm Rune', activation: 'bonus', uses: RUNE_USES, text: "Advantage on INT (Arcana) checks and you can't be surprised unless Incapacitated. Invoke (Bonus Action, once per Short Rest): for 1 minute, when you or a creature within 60 feet makes an attack roll, save or check, use your Reaction to give it Advantage or Disadvantage.", prerequisite: { level: 7 }, grants: { mods: [adv('arcana')] } },
];

const runeKnight: SubclassDef = {
  id: 'rune-knight',
  classId: 'fighter',
  name: 'Rune Knight',
  source: 'tce2014',
  summary: 'A fighter who carves giant runes into gear and grows to giant size in battle.',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: "You gain proficiency with Smith's Tools and learn Giant.",
      grants: { tools: ["Smith's Tools"], languages: ['Giant'] },
    },
    {
      id: 'rune-carver',
      name: 'Rune Carver',
      level: 3,
      text: 'You know two runes (three at Fighter level 7, four at 10, five at 15) and can swap one each Fighter level. After a Long Rest, inscribe each rune you know on a different weapon, armor, shield, jewelry or other worn or held object until your next Long Rest; you get its passive benefit while wearing or carrying it. Each rune can be invoked once per Short or Long Rest. Saves use DC 8 + Proficiency Bonus + CON modifier.',
      choices: [{ id: 'runes', kind: 'option', count: 2, group: 'runes', label: 'Choose 2 runes', options: RUNES }],
    },
    {
      id: 'giants-might',
      roll: { dice: '{at:3=1d6,10=1d8,18=1d10}', kind: 'damage', onHit: { oncePerTurn: true, name: "Giant's Might", whileEffect: 'giants-might' } },
      name: "Giant's Might",
      level: 3,
      activation: 'bonus',
      uses: { count: 'pb', recharge: 'long' },
      text: 'As a Bonus Action, for 1 minute: you become Large if smaller and there is room, have Advantage on STR checks and saves, and once per turn one weapon or Unarmed Strike hit deals +1d6 damage. Uses equal your Proficiency Bonus per Long Rest.',
    },
    {
      id: 'runic-shield',
      name: 'Runic Shield',
      level: 7,
      activation: 'reaction',
      uses: { count: 'pb', recharge: 'long' },
      text: 'When another creature you can see within 60 feet is hit by an attack roll, use your Reaction to force the attacker to reroll the d20 and use the new roll. Uses equal your Proficiency Bonus per Long Rest.',
      choices: [{ id: 'runes', kind: 'option', count: 1, group: 'runes', label: 'Choose 1 rune', options: RUNES }],
    },
    {
      id: 'great-stature',
      name: 'Great Stature',
      level: 10,
      text: "You grow 3d4 inches taller, and Giant's Might's extra damage becomes 1d8.",
      choices: [{ id: 'runes', kind: 'option', count: 1, group: 'runes', label: 'Choose 1 rune', options: RUNES }],
    },
    {
      id: 'master-of-runes',
      name: 'Master of Runes',
      level: 15,
      text: 'You can invoke each rune twice per Short or Long Rest instead of once.',
      choices: [{ id: 'runes', kind: 'option', count: 1, group: 'runes', label: 'Choose 1 rune', options: RUNES }],
    },
    {
      id: 'runic-juggernaut',
      name: 'Runic Juggernaut',
      level: 18,
      text: "Giant's Might's extra damage becomes 1d10, and it can make you Huge, with 5 feet more reach while Huge.",
    },
  ],
};

const samurai: SubclassDef = {
  id: 'samurai',
  classId: 'fighter',
  name: 'Samurai',
  source: 'xge2014',
  summary: 'A warrior of unbreakable resolve whose fighting spirit drives precise, relentless strikes.',
  features: [
    {
      id: 'bonus-proficiency',
      name: 'Bonus Proficiency',
      level: 3,
      text: 'Gain proficiency in History, Insight, Performance or Persuasion, or learn one language.',
      choices: [
        {
          id: 'proficiency',
          kind: 'option',
          count: 1,
          options: [
            { id: 'skill', name: 'Skill', text: 'One of History, Insight, Performance or Persuasion.', choices: [{ id: 'skill', kind: 'skill', count: 1, from: ['history', 'insight', 'performance', 'persuasion'] }] },
            { id: 'language', name: 'Language', text: 'One language of your choice.', choices: [{ id: 'language', kind: 'language', count: 1 }] },
          ],
        },
      ],
    },
    {
      id: 'fighting-spirit',
      name: 'Fighting Spirit',
      level: 3,
      activation: 'bonus',
      uses: { count: 3, recharge: 'long' },
      text: 'As a Bonus Action, gain Advantage on weapon attack rolls until the end of the turn and 5 Temporary HP (10 at Fighter level 10, 15 at 15). Three uses per Long Rest.',
    },
    {
      id: 'elegant-courtier',
      name: 'Elegant Courtier',
      level: 7,
      text: 'Add your WIS modifier to CHA (Persuasion) checks. You gain proficiency in WIS saves (if you already have it, INT or CHA saves instead).',
      grants: { saves: ['wis'] },
    },
    {
      id: 'tireless-spirit',
      name: 'Tireless Spirit',
      level: 10,
      text: 'When you roll Initiative with no Fighting Spirit uses left, you regain one.',
    },
    {
      id: 'rapid-strike',
      name: 'Rapid Strike',
      level: 15,
      text: 'Once per turn, when you take the Attack action and have Advantage on an attack against a target, you can give up the Advantage to make one extra weapon attack against that target as part of the action.',
    },
    {
      id: 'strength-before-death',
      name: 'Strength before Death',
      level: 18,
      activation: 'reaction',
      uses: { count: 1, recharge: 'long' },
      text: 'When damage drops you to 0 HP, use your Reaction to put off falling Unconscious and take an extra turn right away. Damage during it still causes failed death saves; if you are still at 0 HP when it ends, you fall Unconscious. Once per Long Rest.',
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Monk (2014 "ki points" are the 2024 Monk's Focus Points)

const ascendantDragon: SubclassDef = {
  id: 'ascendant-dragon',
  classId: 'monk',
  name: 'Way of the Ascendant Dragon',
  source: 'ftd2014',
  summary: 'A monk who channels draconic ki into elemental breath, spectral wings and a fearsome aura.',
  features: [
    {
      id: 'draconic-disciple',
      name: 'Draconic Disciple',
      level: 3,
      text: 'Draconic Presence: when you fail a CHA (Intimidation or Persuasion) check, use your Reaction to reroll; once that turns a failure into a success, not again until a Long Rest. Draconic Strike: your Unarmed Strike damage can be Acid, Cold, Fire, Lightning or Poison. Tongue of Dragons: you learn Draconic or another language.',
      choices: [{ id: 'language', kind: 'language', count: 1, label: 'Draconic or another language' }],
    },
    {
      id: 'breath-of-the-dragon',
      roll: { dice: '{col:martial-arts}+{col:martial-arts}', kind: 'damage', label: 'Acid, Cold, Fire, Lightning or Poison' },
      name: 'Breath of the Dragon',
      level: 3,
      uses: { count: 'pb', recharge: 'long' },
      text: 'When you take the Attack action, replace one attack with a 20-foot cone or 30-foot line (5 ft wide) of Acid, Cold, Fire, Lightning or Poison: each creature in it makes a DEX save against your ki DC, taking two rolls of your Martial Arts die (three at Monk level 11), half on a success. Uses equal your Proficiency Bonus per Long Rest; with none left, spend 2 ki to use it.',
    },
    {
      id: 'wings-unfurled',
      name: 'Wings Unfurled',
      level: 6,
      uses: { count: 'pb', recharge: 'long' },
      text: 'When you use Step of the Wind, you can grow spectral wings that give a Fly Speed equal to your walking Speed until the end of your turn. Uses equal your Proficiency Bonus per Long Rest.',
    },
    {
      id: 'aspect-of-the-wyrm',
      name: 'Aspect of the Wyrm',
      level: 11,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'As a Bonus Action, project a 10-foot aura for 1 minute with one effect. Frightful Presence: when you create it and as a Bonus Action later, a creature in it makes a WIS save against your ki DC or is Frightened for 1 minute (save again each turn end). Resistance: you and allies in it resist one of Acid, Cold, Fire, Lightning or Poison. Once per Long Rest, or spend 3 ki to do it again.',
    },
    {
      id: 'ascendant-aspect',
      name: 'Ascendant Aspect',
      level: 17,
      text: 'Augment Breath: spend 1 ki to make Breath of the Dragon a 60-foot cone or 90-foot line dealing four rolls of your Martial Arts die. Blindsight 10 feet. Explosive Fury: when you start Aspect of the Wyrm, any creatures you choose in the aura make a DEX save against your ki DC or take 3d10 Acid, Cold, Fire, Lightning or Poison (your choice).',
      grants: { senses: ['Blindsight 10 ft'] },
    },
  ],
};

const astralSelf: SubclassDef = {
  id: 'astral-self',
  classId: 'monk',
  name: 'Way of the Astral Self',
  source: 'tce2014',
  summary: 'A monk who manifests spectral arms, a visage and finally a full astral body from ki.',
  features: [
    {
      id: 'arms-of-the-astral-self',
      name: 'Arms of the Astral Self',
      level: 3,
      activation: 'bonus',
      text: 'As a Bonus Action, spend 1 ki to summon spectral arms for 10 minutes; chosen creatures within 10 feet make a DEX save or take two rolls of your Martial Arts die as Force. While present: use WIS instead of STR for STR checks and saves; Unarmed Strikes with the arms have 5 feet more reach on your turn, can use WIS for attack and damage, and deal Force damage.',
    },
    {
      id: 'visage-of-the-astral-self',
      name: 'Visage of the Astral Self',
      level: 6,
      activation: 'bonus',
      text: 'As a Bonus Action (or with the arms), spend 1 ki to summon a spectral mask for 10 minutes. Astral Sight: see normally in magical and nonmagical darkness to 120 feet. Wisdom of the Spirit: Advantage on WIS (Insight) and CHA (Intimidation) checks. Word of the Spirit: speak so only one creature within 60 feet hears, or so everyone within 600 feet does.',
    },
    {
      id: 'body-of-the-astral-self',
      name: 'Body of the Astral Self',
      level: 11,
      text: 'With both arms and visage summoned, your astral body appears (no action). Deflect Energy: when you take Acid, Cold, Fire, Force, Lightning or Thunder damage, use your Reaction to reduce it by 1d10 + WIS modifier (minimum 1). Empowered Arms: once per turn, a hit with the astral arms deals extra damage equal to one Martial Arts die.',
    },
    {
      id: 'awakened-astral-self',
      name: 'Awakened Astral Self',
      level: 17,
      activation: 'bonus',
      text: 'As a Bonus Action, spend 5 ki to summon arms, visage and body together and awaken them for 10 minutes: +2 AC, and when Extra Attack lets you attack twice you can attack three times if all attacks use the astral arms.',
    },
  ],
};

const drunkenMaster: SubclassDef = {
  id: 'drunken-master',
  classId: 'monk',
  name: 'Way of the Drunken Master',
  source: 'xge2014',
  summary: 'A swaying, stumbling monk whose apparent clumsiness hides a masterful fighting dance.',
  features: [
    {
      id: 'bonus-proficiencies',
      name: 'Bonus Proficiencies',
      level: 3,
      text: "You gain proficiency in Performance and with Brewer's Supplies.",
      grants: { skills: ['performance'], tools: ["Brewer's Supplies"] },
    },
    {
      id: 'drunken-technique',
      name: 'Drunken Technique',
      level: 3,
      text: 'When you use Flurry of Blows, you also gain the Disengage benefit and +10 feet of walking Speed until the end of the turn.',
    },
    {
      id: 'tipsy-sway',
      name: 'Tipsy Sway',
      level: 6,
      text: 'Standing up from Prone costs only 5 feet of movement. When a creature misses you with a melee attack, spend 1 ki as a Reaction to make it hit another creature of your choice within 5 feet of you.',
    },
    {
      id: 'drunkards-luck',
      name: "Drunkard's Luck",
      level: 11,
      text: 'When you have Disadvantage on a check, attack roll or save, spend 2 ki to cancel it for that roll.',
    },
    {
      id: 'intoxicated-frenzy',
      name: 'Intoxicated Frenzy',
      level: 17,
      text: 'Flurry of Blows can make up to three extra attacks (five in total) as long as each attack targets a different creature this turn.',
    },
  ],
};

function discipline(id: string, name: string, text: string, spell?: string, level?: number, roll?: OptionDef['roll']): OptionDef {
  return {
    id,
    name,
    text,
    ...(roll ? { roll, activation: 'action' as const } : {}),
    // Discipline spells are cast with the ki in the text (the feature's cost), never with a slot.
    ...(spell ? { grants: { spells: [{ id: spell, ability: 'wis' as const, free: 'feature' as const, noSlots: true }] } } : {}),
    ...(level ? { prerequisite: { level } } : {}),
  };
}

const DISCIPLINES: OptionDef[] = [
  discipline('fangs-of-the-fire-snake', 'Fangs of the Fire Snake', 'When you take the Attack action, spend 1 ki: your Unarmed Strikes have 10 feet more reach this turn and deal Fire instead of Bludgeoning; spend 1 more ki on a hit for +1d10 Fire.'),
  discipline('fist-of-four-thunders', 'Fist of Four Thunders', 'Spend 2 ki to cast Thunderwave without Material components.', 'thunderwave'),
  discipline('fist-of-unbroken-air', 'Fist of Unbroken Air', 'As an action, spend 2 ki: a creature within 30 feet makes a STR save, taking 3d10 Bludgeoning (+1d10 per extra ki) and being pushed up to 20 feet and knocked Prone on a failure, or half damage only on a success.', undefined, undefined, { dice: '3d10', kind: 'damage', label: 'Bludgeoning (+1d10 per extra ki)' }),
  discipline('rush-of-the-gale-spirits', 'Rush of the Gale Spirits', 'Spend 2 ki to cast Gust of Wind without Material components.', 'gust-of-wind'),
  discipline('shape-the-flowing-river', 'Shape the Flowing River', "As an action, spend 1 ki to reshape ice or water in an area up to 30 feet on a side within 120 feet: turn water to ice or back, raise or lower it, dig trenches, raise walls or pillars, up to half the area's largest dimension. It can't trap or hurt creatures."),
  discipline('sweeping-cinder-strike', 'Sweeping Cinder Strike', 'Spend 2 ki to cast Burning Hands without Material components.', 'burning-hands'),
  discipline('water-whip', 'Water Whip', 'As an action, spend 2 ki: a creature you can see within 30 feet makes a DEX save, taking 3d10 Bludgeoning (+1d10 per extra ki) and being knocked Prone or pulled up to 25 feet closer on a failure, or half damage only on a success.', undefined, undefined, { dice: '3d10', kind: 'damage', label: 'Bludgeoning (+1d10 per extra ki)' }),
  discipline('clench-of-the-north-wind', 'Clench of the North Wind', 'Spend 3 ki to cast Hold Person without Material components.', 'hold-person', 6),
  discipline('gong-of-the-summit', 'Gong of the Summit', 'Spend 3 ki to cast Shatter without Material components.', 'shatter', 6),
  discipline('eternal-mountain-defense', 'Eternal Mountain Defense', 'Spend 5 ki to cast Stoneskin on yourself without Material components.', 'stoneskin', 17),
  discipline('flames-of-the-phoenix', 'Flames of the Phoenix', 'Spend 4 ki to cast Fireball without Material components.', 'fireball', 11),
  discipline('mist-stance', 'Mist Stance', 'Spend 4 ki to cast Gaseous Form on yourself without Material components.', 'gaseous-form', 11),
  discipline('ride-the-wind', 'Ride the Wind', 'Spend 4 ki to cast Fly on yourself without Material components.', 'fly', 11),
  discipline('breath-of-winter', 'Breath of Winter', 'Spend 6 ki to cast Cone of Cold without Material components.', 'cone-of-cold', 17),
  discipline('river-of-hungry-flame', 'River of Hungry Flame', 'Spend 5 ki to cast Wall of Fire without Material components.', 'wall-of-fire', 17),
  discipline('wave-of-rolling-earth', 'Wave of Rolling Earth', 'Spend 6 ki to cast Wall of Stone without Material components.', 'wall-of-stone', 17),
];

const fourElements2014: SubclassDef = {
  id: 'four-elements-2014',
  classId: 'monk',
  name: 'Way of the Four Elements (2014)',
  source: 'phb2014',
  summary: 'A monk who spends ki on elemental disciplines that strike, shape terrain and cast spells.',
  features: [
    {
      id: 'disciple-of-the-elements',
      name: 'Disciple of the Elements',
      level: 3,
      text: 'You know Elemental Attunement and one more discipline (one more at Monk levels 6, 11 and 17; each time you can swap one). Disciplines cost ki; spells they cast need no Material components. From Monk level 5 you can spend extra ki to cast a discipline spell 1 level higher per point, up to a total of 3 ki (levels 5–8), 4 (9–12), 5 (13–16) or 6 (17–20). Elemental Attunement: as an action, within 30 feet, make a harmless elemental sensory effect, light or snuff a small flame, chill or warm up to 1 pound of nonliving matter for 1 hour, or shape a 1-foot cube of earth, fire, water or mist into a crude form for 1 minute.',
      choices: [{ id: 'disciplines', kind: 'option', count: 1, group: 'disciplines', label: 'Choose 1 elemental discipline', options: DISCIPLINES }],
    },
    { id: 'discipline-6', name: 'Elemental Discipline', level: 6, hidden: true, text: 'You learn another elemental discipline.', choices: [{ id: 'disciplines', kind: 'option', count: 1, group: 'disciplines', label: 'Choose 1 elemental discipline', options: DISCIPLINES }] },
    { id: 'discipline-11', name: 'Elemental Discipline', level: 11, hidden: true, text: 'You learn another elemental discipline.', choices: [{ id: 'disciplines', kind: 'option', count: 1, group: 'disciplines', label: 'Choose 1 elemental discipline', options: DISCIPLINES }] },
    { id: 'discipline-17', name: 'Elemental Discipline', level: 17, hidden: true, text: 'You learn another elemental discipline.', choices: [{ id: 'disciplines', kind: 'option', count: 1, group: 'disciplines', label: 'Choose 1 elemental discipline', options: DISCIPLINES }] },
  ],
};

const kensei: SubclassDef = {
  id: 'kensei',
  classId: 'monk',
  name: 'Way of the Kensei',
  source: 'xge2014',
  summary: 'A monk who masters chosen weapons as extensions of the body, with the precision of a calligrapher.',
  features: [
    {
      id: 'path-of-the-kensei',
      name: 'Path of the Kensei',
      level: 3,
      text: "Kensei Weapons: pick one melee and one ranged weapon type (simple or martial without Heavy or Special; Longbow allowed); you are proficient and they count as Monk weapons. Pick one more type at Monk levels 6, 11 and 17. Agile Parry: if you make an Unarmed Strike in the Attack action while holding a melee kensei weapon, gain +2 AC until the start of your next turn. Kensei's Shot: as a Bonus Action, your ranged kensei weapon hits deal +1d4 damage this turn. Way of the Brush: proficiency with Calligrapher's or Painter's Supplies.",
      choices: [{ id: 'tool', kind: 'tool', count: 1, from: ["Calligrapher's Supplies", "Painter's Supplies"] }],
    },
    {
      id: 'one-with-the-blade',
      roll: { dice: '{col:martial-arts}', kind: 'damage', onHit: { oncePerTurn: true, name: 'Deft Strike (1 ki)' } },
      name: 'One with the Blade',
      level: 6,
      text: 'Kensei weapon attacks count as magical for overcoming resistance and immunity. Deft Strike: once per turn, when you hit with a kensei weapon, spend 1 ki to add one Martial Arts die of damage.',
    },
    {
      id: 'sharpen-the-blade',
      name: 'Sharpen the Blade',
      level: 11,
      activation: 'bonus',
      text: 'As a Bonus Action, spend up to 3 ki to give a kensei weapon you touch that bonus to attack and damage rolls for 1 minute (no effect on weapons that already have a bonus).',
    },
    {
      id: 'unerring-accuracy',
      name: 'Unerring Accuracy',
      level: 17,
      text: 'Once per turn, when you miss with a Monk weapon on your turn, you can reroll the attack.',
    },
  ],
};

const longDeath: SubclassDef = {
  id: 'long-death',
  classId: 'monk',
  name: 'Way of the Long Death',
  source: 'scag2014',
  summary: 'A monk obsessed with the moment of death, who feeds on dying foes and cheats death.',
  features: [
    {
      id: 'touch-of-death',
      roll: { dice: '{mod:wis}+{level}', kind: 'temp' },
      name: 'Touch of Death',
      level: 3,
      text: 'When you reduce a creature within 5 feet to 0 HP, gain Temporary HP equal to your WIS modifier + Monk level (minimum 1).',
    },
    {
      id: 'hour-of-reaping',
      name: 'Hour of Reaping',
      level: 6,
      activation: 'action',
      text: 'As an action, each creature within 30 feet that can see you makes a WIS save or is Frightened of you until the end of your next turn.',
    },
    {
      id: 'mastery-of-death',
      name: 'Mastery of Death',
      level: 11,
      text: 'When you drop to 0 HP, you can spend 1 ki (no action) to drop to 1 HP instead.',
    },
    {
      id: 'touch-of-the-long-death',
      roll: { dice: '2d10', kind: 'damage', label: 'Necrotic, per ki spent' },
      name: 'Touch of the Long Death',
      level: 17,
      activation: 'action',
      text: 'As an action, touch a creature within 5 feet and spend 1–10 ki: it makes a CON save, taking 2d10 Necrotic per ki on a failure, or half on a success.',
    },
  ],
};

const mercy2014: SubclassDef = {
  id: 'mercy-2014',
  classId: 'monk',
  name: 'Way of Mercy (2014)',
  source: 'tce2014',
  summary: 'A masked healer whose touch can mend wounds or end lives.',
  features: [
    {
      id: 'implements-of-mercy',
      name: 'Implements of Mercy',
      level: 3,
      text: 'You gain proficiency in Insight, Medicine and the Herbalism Kit, and a special mask of your design.',
      grants: { skills: ['insight', 'medicine'], tools: ['Herbalism Kit'] },
    },
    {
      id: 'hands-of-healing',
      roll: { dice: '{col:martial-arts}+{mod:wis}', kind: 'heal' },
      name: 'Hands of Healing',
      level: 3,
      activation: 'action',
      text: 'As an action, spend 1 ki to touch a creature and restore one Martial Arts die + WIS modifier HP. When you use Flurry of Blows, you can replace one of its strikes with this, without spending ki.',
    },
    {
      id: 'hands-of-harm',
      roll: { dice: '{col:martial-arts}+{mod:wis}', kind: 'damage', label: 'Necrotic', onHit: { oncePerTurn: true, name: 'Hands of Harm (1 ki)' } },
      name: 'Hands of Harm',
      level: 3,
      text: 'Once per turn, when you hit with an Unarmed Strike, spend 1 ki to deal extra Necrotic damage equal to one Martial Arts die + WIS modifier.',
    },
    {
      id: 'physicians-touch',
      name: "Physician's Touch",
      level: 6,
      text: 'Hands of Healing can also end one disease or one of Blinded, Deafened, Paralyzed, Poisoned or Stunned. Hands of Harm can also make the target Poisoned until the end of your next turn.',
    },
    {
      id: 'flurry-of-healing-and-harm',
      name: 'Flurry of Healing and Harm',
      level: 11,
      text: 'You can replace each Flurry of Blows strike with Hands of Healing at no ki cost, and use Hands of Harm with a Flurry strike without spending ki (still once per turn).',
    },
    {
      id: 'hand-of-ultimate-mercy',
      roll: { dice: '4d10+{mod:wis}', kind: 'heal' },
      name: 'Hand of Ultimate Mercy',
      level: 17,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As an action, touch the corpse of a creature dead for no more than 24 hours and spend 5 ki: it returns to life with 4d10 + WIS modifier HP, free of Blinded, Deafened, Paralyzed, Poisoned and Stunned. Once per Long Rest.',
    },
  ],
};

const openHand2014: SubclassDef = {
  id: 'open-hand-2014',
  classId: 'monk',
  name: 'Way of the Open Hand (2014)',
  source: 'phb2014',
  summary: 'The master of unarmed combat who topples foes, heals themself and kills with a touch.',
  features: [
    {
      id: 'open-hand-technique',
      name: 'Open Hand Technique',
      level: 3,
      text: "When you hit with a Flurry of Blows attack, pick one: the target makes a DEX save or falls Prone; it makes a STR save or you push it up to 15 feet; or it can't take Reactions until the end of your next turn.",
    },
    {
      id: 'wholeness-of-body',
      roll: { dice: '{level}+{level}+{level}', kind: 'heal' },
      name: 'Wholeness of Body',
      level: 6,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      text: 'As an action, regain HP equal to three times your Monk level. Once per Long Rest.',
    },
    {
      id: 'tranquility',
      name: 'Tranquility',
      level: 11,
      text: 'At the end of a Long Rest you gain the effect of Sanctuary until your next Long Rest (it can end early as usual); its save DC is 8 + WIS modifier + Proficiency Bonus.',
    },
    {
      id: 'quivering-palm',
      name: 'Quivering Palm',
      level: 17,
      text: 'When you hit with an Unarmed Strike, spend 3 ki to start lethal vibrations lasting a number of days equal to your Monk level. While on the same plane, use an action to trigger them: the target makes a CON save, dropping to 0 HP on a failure or taking 10d10 Necrotic on a success. One target at a time; you can end them harmlessly (no action).',
    },
  ],
};

const shadow2014: SubclassDef = {
  id: 'shadow-2014',
  classId: 'monk',
  name: 'Way of Shadow (2014)',
  source: 'phb2014',
  summary: 'A ninja-like monk who uses ki for shadow magic, stealth and teleporting between shadows.',
  features: [
    {
      id: 'shadow-arts',
      name: 'Shadow Arts',
      level: 3,
      activation: 'action',
      text: 'As an action, spend 2 ki to cast Darkness, Darkvision, Pass without Trace or Silence without Material components. You also know Minor Illusion.',
      grants: {
        spells: [
          { id: 'minor-illusion', ability: 'wis' },
          // Cast for 2 ki each (the feature's cost), never with a slot.
          { id: 'darkness', ability: 'wis', free: 'feature', noSlots: true },
          { id: 'darkvision', ability: 'wis', free: 'feature', noSlots: true },
          { id: 'pass-without-trace', ability: 'wis', free: 'feature', noSlots: true },
          { id: 'silence', ability: 'wis', free: 'feature', noSlots: true },
        ],
      },
    },
    {
      id: 'shadow-step',
      name: 'Shadow Step',
      level: 6,
      activation: 'bonus',
      text: 'While in dim light or darkness, as a Bonus Action teleport up to 60 feet to a space you can see that is also dim or dark; you then have Advantage on your first melee attack before the turn ends.',
    },
    {
      id: 'cloak-of-shadows',
      name: 'Cloak of Shadows',
      level: 11,
      activation: 'action',
      text: 'While in dim light or darkness, as an action become Invisible until you attack, cast a spell or are in bright light.',
    },
    {
      id: 'opportunist',
      name: 'Opportunist',
      level: 17,
      activation: 'reaction',
      text: 'When a creature within 5 feet of you is hit by an attack made by someone else, use your Reaction to make a melee attack against it.',
    },
  ],
};

const sunSoul: SubclassDef = {
  id: 'sun-soul',
  classId: 'monk',
  name: 'Way of the Sun Soul',
  source: 'xge2014',
  summary: 'A monk who hurls bolts and blasts of radiant soul-light.',
  features: [
    {
      id: 'radiant-sun-bolt',
      roll: { dice: '{col:martial-arts}+{mod:dex}', kind: 'damage', label: 'Radiant' },
      name: 'Radiant Sun Bolt',
      level: 3,
      text: 'You gain a ranged spell attack (30 feet) usable with the Attack action: proficient, adds DEX to hit and damage, deals Radiant damage with your Martial Arts die. When you use it in the Attack action, spend 1 ki to make it twice as a Bonus Action. With Extra Attack, every attack of the action can be this bolt.',
    },
    {
      id: 'searing-arc-strike',
      name: 'Searing Arc Strike',
      level: 6,
      activation: 'bonus',
      text: 'Right after you take the Attack action, spend 2 ki to cast Burning Hands as a Bonus Action; each extra ki raises its level by 1, up to a total of half your Monk level in ki.',
      grants: { spells: [{ id: 'burning-hands', ability: 'wis' }] },
    },
    {
      id: 'searing-sunburst',
      roll: { dice: '2d6', kind: 'damage', label: 'Radiant (+2d6 per ki)' },
      name: 'Searing Sunburst',
      level: 11,
      activation: 'action',
      text: 'As an action, hurl an orb to a point within 150 feet that bursts in a 20-foot-radius sphere: each creature in it not behind opaque total cover makes a CON save or takes 2d6 Radiant. Each ki spent (up to 3) adds 2d6.',
    },
    {
      id: 'sun-shield',
      name: 'Sun Shield',
      level: 17,
      activation: 'reaction',
      text: 'You shed bright light 30 feet and dim light 30 feet more (toggle as a Bonus Action). While it shines, when a creature hits you with a melee attack, use your Reaction to deal 5 + WIS modifier Radiant damage to it.',
    },
  ],
};

export const SUBCLASSES_2014_2: SubclassDef[] = [
  dreams,
  land2014,
  moon2014,
  shepherd,
  spores2014,
  stars2014,
  wildfire,
  arcaneArcher2014,
  banneret2014,
  battleMaster2014,
  cavalier2014,
  champion2014,
  echoKnight,
  eldritchKnight2014,
  psiWarrior2014,
  runeKnight,
  samurai,
  astralSelf,
  ascendantDragon,
  drunkenMaster,
  fourElements2014,
  kensei,
  longDeath,
  mercy2014,
  openHand2014,
  shadow2014,
  sunSoul,
];
