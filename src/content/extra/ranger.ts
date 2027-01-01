/**
 * Ranger subclasses beyond the SRD Hunter: Beast Master, Fey Wanderer and Gloom Stalker (Player's Handbook
 * 2024), Demon Hunter (World of Warcraft), Hollow Warden (Ravenloft: The Horrors Within) and
 * Winter Walker (Heroes of Faerûn). The subclasses hold the official rules; the changes from Sax's
 * "Ranger [Remastered]" are optional subclass features in RANGER_SUBCLASS_OPTIONALS.
 *
 * All text is our own summary.
 */
import type { FeatureDef, OptionalFeatureDef, SubclassDef } from '../types';

/** Hidden later-level subclass spell features (like the SRD Life Domain). */
const laterSpells = (prefix: string, name: string, level: number, ids: string[], names: string): FeatureDef => ({
  id: `${prefix}-spells-${level}`,
  name,
  level,
  hidden: true,
  text: `${names} ${ids.length > 1 ? 'are' : 'is'} always prepared.`,
  grants: { spells: ids.map((id) => ({ id })) },
});

export const beastMaster: SubclassDef = {
  id: 'beast-master',
  classId: 'ranger',
  name: 'Beast Master',
  source: 'phb2024',
  summary: 'Bonded to a primal beast of land, sea or sky that fights at your side.',
  features: [
    {
      id: 'primal-companion',
      name: 'Primal Companion',
      level: 3,
      activation: 'action',
      text: "A primal Beast bonds with you; it is Friendly to you and your allies, obeys you and vanishes if you die. It acts on your turn and only Dodges unless you command it with a Bonus Action, or give up one of your attacks to command Beast's Strike; it acts freely if you are Incapacitated. If it died within the last hour, a Magic action and a spell slot of any level bring it back after 1 minute with full HP; after a Long Rest you can summon a different one.",
      choices: [
        {
          id: 'beast',
          kind: 'option',
          count: 1,
          label: 'Choose your beast',
          options: [
            {
              id: 'beast-of-the-land',
              name: 'Beast of the Land',
              text: "Medium, Darkvision 60 ft, AC 13 + your WIS mod, HP 5 + 5 per Ranger level, Speed 40 ft and Climb 40 ft. Beast's Strike: your spell attack bonus, reach 5 ft, 1d8 + 2 + WIS Bludgeoning, Piercing or Slashing. Charge: after moving 20+ ft straight at the target it deals +1d6, and a Large or smaller target must pass a STR save or fall Prone.",
            },
            {
              id: 'beast-of-the-sea',
              name: 'Beast of the Sea',
              text: "Medium, Darkvision 90 ft, AC 13 + your WIS mod, HP 5 + 5 per Ranger level, Speed 5 ft and Swim 60 ft, breathes air and water. Beast's Strike: your spell attack bonus, reach 5 ft, 1d6 + 2 + WIS Bludgeoning or Piercing, and the target is Grappled (escape DC = your spell save DC).",
            },
            {
              id: 'beast-of-the-sky',
              name: 'Beast of the Sky',
              text: "Small, Darkvision 60 ft, AC 13 + your WIS mod, HP 4 + 4 per Ranger level, Speed 10 ft and Fly 60 ft. Beast's Strike: your spell attack bonus, reach 5 ft, 1d4 + 3 + WIS Slashing. Flyby: it doesn't provoke Opportunity Attacks when it flies out of reach.",
            },
          ],
        },
      ],
    },
    {
      id: 'exceptional-training',
      name: 'Exceptional Training',
      level: 7,
      text: 'Once per turn, when you use a Bonus Action or one of your attacks to command your beast, you can also have it Dash, Disengage, Dodge or Help with its own Bonus Action. Its attacks can deal Force damage instead of their usual type.',
    },
    {
      id: 'bestial-fury',
      name: 'Bestial Fury',
      level: 11,
      text: "When you command Beast's Strike, the beast can use it twice. The first time each turn it hits the creature marked by your Hunter's Mark, it deals extra Force damage equal to that spell's bonus damage.",
    },
    {
      id: 'share-spells',
      name: 'Share Spells',
      level: 15,
      text: 'When you cast a spell that targets only you, it can also affect your beast if the beast is within 30 feet of you.',
    },
  ],
};

export const demonHunter: SubclassDef = {
  id: 'demon-hunter',
  classId: 'ranger',
  name: 'Demon Hunter',
  source: 'wow',
  summary: 'An Illidari empowered by demon blood: soul fragments, fel magic, spectral sight and one of three specializations.',
  features: [
    {
      id: 'demon-hunter-spells-3',
      name: 'Demon Hunter Spells',
      level: 3,
      text: 'You always have these spells prepared, plus those of your specialization. Level 3: Throw Glaive. Level 5: Sigil of Flame. Level 9: Metamorphosis. Level 13: Chaos Nova. Level 17: Destructive Wave. Demon Hunter spells on the Ranger list can be prepared only by Demon Hunters.',
      grants: { spells: [{ id: 'throw-glaive' }] },
    },
    laterSpells('demon-hunter', 'Demon Hunter Spells', 5, ['sigil-of-flame'], 'Sigil of Flame'),
    laterSpells('demon-hunter', 'Demon Hunter Spells', 9, ['metamorphosis'], 'Metamorphosis'),
    laterSpells('demon-hunter', 'Demon Hunter Spells', 13, ['chaos-nova'], 'Chaos Nova'),
    laterSpells('demon-hunter', 'Demon Hunter Spells', 17, ['destructive-wave'], 'Destructive Wave'),
    {
      id: 'hero-class-and-specialization',
      name: 'Hero Class and Specialization',
      level: 3,
      text: 'A hero class meant to start at level 3 (with GM approval you can start at level 1 but must pick this subclass at creation). You use an Arcane Focus instead of a Druidic Focus, and Deft Explorer languages can include Eredun and Nathrezim. Choose a specialization, which sets your Weapon Mastery weapons, Fighting Style and extra spells.',
      choices: [
        {
          id: 'specialization',
          kind: 'option',
          count: 1,
          label: 'Choose a specialization',
          options: [
            {
              id: 'devourer',
              name: 'Devourer',
              text: 'Weapon Mastery with Handaxes, Scimitars or Shortswords. Fighting Style: Void Warrior, which teaches you two Warlock cantrips (Chill Touch and Mind Sliver suggested) that count as Ranger spells and use Wisdom; swap one whenever you gain a Ranger level. Spells: Consume Soul (3), Misty Step (5), Soul Reap (9), Collapsing Star (13), Steel Wind Strike (17).',
              grants: { spells: [{ id: 'consume-soul' }] },
              choices: [{ id: 'void-warrior', kind: 'cantrip', count: 2, spellList: 'warlock', label: 'Void Warrior: choose 2 Warlock cantrips' }],
              features: [
                laterSpells('devourer', 'Devourer Spells', 5, ['misty-step'], 'Misty Step'),
                laterSpells('devourer', 'Devourer Spells', 9, ['soul-reap'], 'Soul Reap'),
                laterSpells('devourer', 'Devourer Spells', 13, ['collapsing-star'], 'Collapsing Star'),
                laterSpells('devourer', 'Devourer Spells', 17, ['steel-wind-strike'], 'Steel Wind Strike'),
              ],
            },
            {
              id: 'havoc',
              name: 'Havoc',
              text: 'Weapon Mastery with Handaxes, Scimitars or Shortswords. Fighting Style: Two-Weapon Fighting. Spells: Fel Rush (3), Eye Beam (5), Blink (9), Fire Shield (13), Conjure Volley (17).',
              grants: { spells: [{ id: 'fel-rush' }] },
              features: [
                laterSpells('havoc', 'Havoc Spells', 5, ['eye-beam'], 'Eye Beam'),
                laterSpells('havoc', 'Havoc Spells', 9, ['blink'], 'Blink'),
                laterSpells('havoc', 'Havoc Spells', 13, ['fire-shield'], 'Fire Shield'),
                laterSpells('havoc', 'Havoc Spells', 17, ['conjure-volley'], 'Conjure Volley'),
              ],
            },
            {
              id: 'vengeance',
              name: 'Vengeance',
              text: 'Weapon Mastery with Battleaxes or Longswords. Fighting Style: Interception. Spells: Infernal Strike (3), Fiery Brand (5), Demon Spikes (9), Banishment (13), Sigil of Chains (17).',
              grants: { spells: [{ id: 'infernal-strike' }] },
              features: [
                laterSpells('vengeance', 'Vengeance Spells', 5, ['fiery-brand'], 'Fiery Brand'),
                laterSpells('vengeance', 'Vengeance Spells', 9, ['demon-spikes'], 'Demon Spikes'),
                laterSpells('vengeance', 'Vengeance Spells', 13, ['banishment'], 'Banishment'),
                laterSpells('vengeance', 'Vengeance Spells', 17, ['sigil-of-chains'], 'Sigil of Chains'),
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'soul-fragments',
      name: 'Soul Fragments',
      level: 3,
      // WIS modifier, +1 from level 13 and +1 more from level 17.
      uses: { count: 'f:wis+lv13+lv17', recharge: 'long' },
      roll: { dice: '{at:3=1d12,15=2d12}+{mod:wis}', kind: 'damage', label: 'Psychic (Soul Cleave)' },
      text: 'After a Long Rest you gain soul fragments equal to your WIS mod (min 1; +1 from level 13, +2 from level 17); they crumble at your next Long Rest. Spend 1 to cast Feather Fall or Jump without a slot, or once per turn to replace one attack with a 10-ft Emanation: each creature in it makes a DEX save against your spell save DC, taking 1d12 + WIS Psychic on a failure, and you heal WIS HP. When an enemy you can see within 30 ft dies, your Reaction regains one fragment.',
      grants: { spells: [{ id: 'feather-fall', free: 'feature', noSlots: true }, { id: 'jump', free: 'feature', noSlots: true }] },
    },
    {
      id: 'spectral-sight',
      name: 'Spectral Sight',
      level: 3,
      text: 'You have Blindsight with a range of 10 feet.',
      grants: { senses: ['Blindsight 10 ft'] },
    },
    {
      id: 'torment',
      name: 'Torment',
      roll: { dice: '1d8', kind: 'damage', label: 'Fire', onHit: { oncePerTurn: true, name: 'Torment (Hunter\'s Mark target)' } },
      level: 7,
      text: "A creature marked by your Hunter's Mark has Disadvantage on attacks against anyone but you. Once per turn, when you hit it with a weapon or Ranger spell, either it subtracts 1d4 from its next saving throw before the end of your next turn, or it takes an extra 1d8 Fire damage.",
    },
    {
      id: 'illidari-knowledge',
      name: 'Illidari Knowledge',
      level: 11,
      text: 'Spend 2 soul fragments to cast Counterspell when its trigger occurs, using your spellcasting ability. As a Bonus Action, spend 1 fragment to cast Throw Glaive without a spell slot (see Illidari Knowledge: Throw Glaive).',
      cost: { feature: 'soul-fragments', amount: 2 },
      grants: { spells: [{ id: 'counterspell', free: 'feature', noSlots: true }] },
    },
    {
      id: 'illidari-knowledge-glaive',
      name: 'Illidari Knowledge: Throw Glaive',
      level: 11,
      activation: 'bonus',
      text: 'As a Bonus Action, spend 1 soul fragment to cast Throw Glaive without a spell slot. You can still cast it with your spell slots.',
      cost: { feature: 'soul-fragments', amount: 1 },
      grants: { spells: [{ id: 'throw-glaive', free: 'feature' }] },
    },
    {
      id: 'soul-shatter',
      name: 'Soul Shatter',
      level: 15,
      text: 'Your Soul Cleave deals 2d12 + your WIS mod Psychic damage. When you roll Initiative with no soul fragments left, you regain one.',
    },
    {
      id: 'improved-spectral-sight',
      name: 'Improved Spectral Sight',
      level: 18,
      text: 'In place of Feral Senses, you gain Truesight with a range of 30 feet.',
      grants: { senses: ['Truesight 30 ft'] },
    },
  ],
};

export const feyWanderer: SubclassDef = {
  id: 'fey-wanderer',
  classId: 'ranger',
  name: 'Fey Wanderer',
  source: 'phb2024',
  summary: 'Touched by the Feywild: psychic strikes, otherworldly charm and misty steps.',
  features: [
    {
      id: 'fey-wanderer-spells-3',
      name: 'Fey Wanderer Spells',
      level: 3,
      text: 'You always have these spells prepared. Level 3: Charm Person. Level 5: Misty Step. Level 9: Summon Fey. Level 13: Dimension Door. Level 17: Mislead.',
      grants: { spells: [{ id: 'charm-person' }] },
    },
    laterSpells('fey-wanderer', 'Fey Wanderer Spells', 5, ['misty-step'], 'Misty Step'),
    laterSpells('fey-wanderer', 'Fey Wanderer Spells', 9, ['summon-fey'], 'Summon Fey'),
    laterSpells('fey-wanderer', 'Fey Wanderer Spells', 13, ['dimension-door'], 'Dimension Door'),
    laterSpells('fey-wanderer', 'Fey Wanderer Spells', 17, ['mislead'], 'Mislead'),
    {
      id: 'dreadful-strikes',
      name: 'Dreadful Strikes',
      roll: { dice: '{at:3=1d4,11=1d6}', kind: 'damage', label: 'Psychic', onHit: { oncePerTurn: true } },
      level: 3,
      text: 'When you hit a creature with a weapon, you can deal an extra 1d4 Psychic damage to it, no more than once per turn per target. The extra damage becomes 1d6 at Ranger level 11.',
    },
    {
      id: 'feywild-gifts',
      name: 'Feywild Gifts',
      level: 3,
      roll: { dice: '1d6', kind: 'other', label: 'Feywild Gift (1 butterflies, 2 flowers, 3 scent, 4 shadow, 5 horns, 6 colours)' },
      text: 'You carry a harmless fey trait (roll a d6 or choose): illusory butterflies while you rest, flowers in your hair each dawn, a comforting herbal scent, a shadow that dances when unwatched, horns or antlers, or skin and hair that change colour each dawn.',
    },
    {
      id: 'otherworldly-glamour',
      grants: { mods: [{ target: 'check', value: 'mod:wis', ability: 'cha', min: 1 }] },
      name: 'Otherworldly Glamour',
      level: 3,
      text: 'Add your Wisdom modifier (minimum +1) to your Charisma checks. You gain proficiency in Deception, Performance or Persuasion.',
      choices: [{ id: 'glamour-skill', kind: 'skill', count: 1, from: ['deception', 'performance', 'persuasion'] }],
    },
    {
      id: 'beguiling-twist',
      name: 'Beguiling Twist',
      level: 7,
      activation: 'reaction',
      text: 'You have Advantage on saves to avoid or end Charmed or Frightened. When you or a creature you can see within 120 ft succeeds on such a save, your Reaction forces another creature you can see within 120 ft to make a WIS save against your spell save DC or be Charmed or Frightened (your choice) for 1 minute, repeating the save at the end of each of its turns.',
    },
    {
      id: 'fey-reinforcements',
      name: 'Fey Reinforcements',
      level: 11,
      uses: { count: 1, recharge: 'long' },
      text: 'You can cast Summon Fey without a Material component, and once per Long Rest without a spell slot. When you cast it, you can make it last 1 minute without needing Concentration.',
      grants: { spells: [{ id: 'summon-fey', free: 'feature' }] },
    },
    {
      id: 'misty-wanderer',
      name: 'Misty Wanderer',
      level: 15,
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'You can cast Misty Step without a spell slot a number of times equal to your WIS mod (min 1) per Long Rest. When you cast it, one willing creature you can see within 5 ft can teleport with you to a space within 5 ft of where you arrive.',
      grants: { spells: [{ id: 'misty-step', free: 'feature' }] },
    },
  ],
};

export const gloomStalker: SubclassDef = {
  id: 'gloom-stalker',
  classId: 'ranger',
  name: 'Gloom Stalker',
  source: 'phb2024',
  summary: 'At home in the dark: strikes first, sees what others cannot and terrifies its prey.',
  features: [
    {
      id: 'gloom-stalker-spells-3',
      name: 'Gloom Stalker Spells',
      level: 3,
      text: 'You always have these spells prepared. Level 3: Disguise Self. Level 5: Rope Trick. Level 9: Fear. Level 13: Greater Invisibility. Level 17: Seeming.',
      grants: { spells: [{ id: 'disguise-self' }] },
    },
    laterSpells('gloom-stalker', 'Gloom Stalker Spells', 5, ['rope-trick'], 'Rope Trick'),
    laterSpells('gloom-stalker', 'Gloom Stalker Spells', 9, ['fear'], 'Fear'),
    laterSpells('gloom-stalker', 'Gloom Stalker Spells', 13, ['greater-invisibility'], 'Greater Invisibility'),
    laterSpells('gloom-stalker', 'Gloom Stalker Spells', 17, ['seeming'], 'Seeming'),
    {
      id: 'dread-ambusher',
      roll: { dice: '{at:3=2d6,11=2d8}', kind: 'damage', label: 'Psychic', onHit: { oncePerTurn: true, spends: true, name: 'Dreadful Strike' } },
      grants: { mods: [{ target: 'initiative', value: 'mod:wis' }] },
      name: 'Dread Ambusher',
      level: 3,
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'Add your WIS mod to Initiative rolls, and your Speed is 10 ft higher during your first turn of each combat. Once per turn when you hit with a weapon, you can deal an extra 2d6 Psychic damage, a number of times equal to your WIS mod (min 1) per Long Rest.',
    },
    {
      id: 'umbral-sight',
      name: 'Umbral Sight',
      level: 3,
      text: 'You gain Darkvision 60 ft (or 60 ft more if you already have it). While entirely in Darkness, you are Invisible to creatures that rely on Darkvision to see you.',
      grants: { darkvision: 60 },
    },
    {
      id: 'iron-mind',
      name: 'Iron Mind',
      level: 7,
      text: 'You gain proficiency in Wisdom saving throws; if you already have it, take Intelligence or Charisma saves instead.',
      grants: { saves: ['wis'], savesOr: ['int', 'cha'] },
    },
    {
      id: 'stalkers-flurry',
      name: "Stalker's Flurry",
      level: 11,
      text: 'Your Dreadful Strike deals 2d8 Psychic, and when you use it you can add one effect: make another attack with the same weapon against a different creature within 5 ft of the target, or force the target and every creature within 10 ft of it to make a WIS save against your spell save DC or be Frightened until the start of your next turn.',
    },
    {
      id: 'shadowy-dodge',
      name: 'Shadowy Dodge',
      level: 15,
      activation: 'reaction',
      text: 'When a creature makes an attack roll against you, your Reaction gives that roll Disadvantage. Hit or miss, you can then teleport up to 30 ft to an unoccupied space you can see.',
    },
  ],
};

export const hollowWarden: SubclassDef = {
  id: 'hollow-warden',
  classId: 'ranger',
  name: 'Hollow Warden',
  source: 'ravenloft',
  summary: 'A dread guardian of ancient woods whose monstrous form frightens foes and feeds on violence.',
  features: [
    {
      id: 'hollow-warden-spells-3',
      name: 'Hollow Warden Spells',
      level: 3,
      text: 'You always have these spells prepared. Level 3: Wrathful Smite. Level 5: Alter Self. Level 9: Phantom Steed. Level 13: Dominate Beast. Level 17: Steel Wind Strike.',
      grants: { spells: [{ id: 'wrathful-smite' }] },
    },
    laterSpells('hollow-warden', 'Hollow Warden Spells', 5, ['alter-self'], 'Alter Self'),
    laterSpells('hollow-warden', 'Hollow Warden Spells', 9, ['phantom-steed'], 'Phantom Steed'),
    laterSpells('hollow-warden', 'Hollow Warden Spells', 13, ['dominate-beast'], 'Dominate Beast'),
    laterSpells('hollow-warden', 'Hollow Warden Spells', 17, ['steel-wind-strike'], 'Steel Wind Strike'),
    {
      id: 'wrath-of-the-wild',
      name: 'Wrath of the Wild',
      level: 3,
      activation: 'bonus',
      text: 'Spend a Favored Enemy use to transform for 1 minute (ends early if you are Incapacitated, die or dismiss it). While transformed you gain +1 AC (+2 from level 11); your Reaction can make an Opportunity Attack against a creature within 5 ft that just damaged you or an ally; and when you transform and at the start of your turns, chosen creatures in a 10-ft Emanation must make a WIS save against your spell save DC or be Frightened until the start of your next turn.',
    },
    {
      id: 'hungering-might',
      name: 'Hungering Might',
      level: 7,
      roll: { dice: '1d10+{mod:wis}', kind: 'heal', label: 'Transformed and Bloodied, once per turn on a hit' },
      grants: { mods: [{ target: 'save', value: 'mod:wis', min: 1, ability: 'con' }] },
      text: 'Add your WIS mod (min +1) to Constitution saving throws. Once per turn, when you hit with an attack roll while transformed and Bloodied, you regain 1d10 + your WIS mod Hit Points.',
    },
    {
      id: 'rot-and-violence',
      name: 'Rot and Violence',
      level: 11,
      text: "While transformed, a creature that fails its save against your Unnerving Aura also can't regain HP or take Reactions until the start of your next turn. When you hit with a weapon, you can apply the Sap or Slow mastery property on top of the weapon's own mastery property.",
    },
    {
      id: 'ancient-might',
      name: 'Ancient Might',
      level: 15,
      roll: { dice: '{mod:wis}', kind: 'damage', onHit: { name: 'Ancient Might (Frightened target)' } },
      text: 'Hitting a Frightened creature with an attack roll deals extra damage equal to your WIS mod. You are immune to Exhaustion. (Its last stand is Ancient Might: Undying.)',
      grants: { exhaustionImmunity: true },
    },
    {
      id: 'ancient-might-undying',
      name: 'Ancient Might: Undying',
      level: 15,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '{level}+{level}', kind: 'heal', label: 'HP become twice your Ranger level' },
      text: "If you drop to 0 HP while transformed and aren't killed outright, your HP become twice your Ranger level instead. Once per Long Rest, or spend a level 4+ spell slot to do it again.",
    },
  ],
};

export const winterWalker: SubclassDef = {
  id: 'winter-walker',
  classId: 'ranger',
  name: 'Winter Walker',
  source: 'faerun',
  summary: 'A hunter of the frozen north with cold-touched strikes, icy protection and a ghostly snow form.',
  features: [
    {
      id: 'winter-walker-spells-3',
      name: 'Winter Walker Spells',
      level: 3,
      text: 'You always have these spells prepared. Level 3: Ice Knife. Level 5: Hold Person. Level 9: Remove Curse. Level 13: Ice Storm. Level 17: Cone of Cold.',
      grants: { spells: [{ id: 'ice-knife' }] },
    },
    laterSpells('winter-walker', 'Winter Walker Spells', 5, ['hold-person'], 'Hold Person'),
    laterSpells('winter-walker', 'Winter Walker Spells', 9, ['remove-curse'], 'Remove Curse'),
    laterSpells('winter-walker', 'Winter Walker Spells', 13, ['ice-storm'], 'Ice Storm'),
    laterSpells('winter-walker', 'Winter Walker Spells', 17, ['cone-of-cold'], 'Cone of Cold'),
    {
      id: 'frigid-explorer',
      name: 'Frigid Explorer',
      level: 3,
      roll: { dice: '{at:3=1d4,11=1d6}', kind: 'damage', label: 'Cold', onHit: { oncePerTurn: true } },
      text: 'You have Resistance to Cold damage, and your weapon attacks, Ranger spells and Ranger features ignore Cold Resistance. Once per turn, a weapon hit deals an extra 1d4 Cold damage (1d6 from Ranger level 11).',
      grants: { resistances: ['cold'] },
    },
    {
      id: 'hunters-rime',
      name: "Hunter's Rime",
      level: 3,
      roll: { dice: '1d10+{level}', kind: 'temp' },
      text: "When you cast Hunter's Mark, you gain 1d10 + your Ranger level Temporary Hit Points. The marked creature can't take the Disengage action.",
    },
    {
      id: 'fortifying-soul',
      name: 'Fortifying Soul',
      level: 7,
      activation: 'action',
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '1d10+{level}', kind: 'heal' },
      text: 'Magic action: up to your WIS mod (min 1) creatures you can see each regain 1d10 + your Ranger level HP and have Advantage on saves to avoid or end Frightened for 1 hour.',
    },
    {
      id: 'chilling-retribution',
      name: 'Chilling Retribution',
      level: 11,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'When a creature hits you with an attack roll, your Reaction forces it to make a WIS save against your spell save DC or be Stunned, with Speed 0, until the end of your next turn. Uses equal to your WIS mod (min 1) per Long Rest.',
    },
    {
      id: 'frozen-haunt',
      name: 'Frozen Haunt',
      level: 15,
      uses: { count: 1, recharge: 'long' },
      roll: { dice: '2d4', kind: 'damage', label: 'Cold' },
      text: "When you cast Hunter's Mark you can take a ghostly snow form until the spell ends (once per Long Rest, or spend a level 4+ slot). In it you are immune to Cold damage and to Grappled, Prone and Restrained; creatures you choose in a 15-ft Emanation take 2d4 Cold when you transform and at the start of your turns; and you can move through creatures and objects as Difficult Terrain, taking 1d10 Force if you end a turn inside one.",
    },
  ],
};

export const RANGER_SUBCLASSES: SubclassDef[] = [beastMaster, demonHunter, feyWanderer, gloomStalker, hollowWarden, winterWalker];

const sax = { source: 'saxRanger', classId: 'ranger' } as const;

/** A Remastered later-level subclass spell feature, hidden (its level 3 feature lists them all). */
const saxLaterSpells = (sub: string, name: string, level: number, ids: string[], names: string, replace: boolean): OptionalFeatureDef => ({
  ...sax,
  subclassId: sub,
  ...laterSpells(`sax-${sub}`, name, level, ids, names),
  ...(replace ? { replaces: [`${sub}-spells-${level}`] } : {}),
  partOf: `sax-${sub}-spells-3`,
});

export const RANGER_SUBCLASS_OPTIONALS: OptionalFeatureDef[] = [
  // Beast Master: subclass spells and Beast Master's Command are new.
  {
    ...sax,
    subclassId: 'beast-master',
    id: 'sax-beast-master-spells-3',
    name: 'Beast Master Spells (Remastered)',
    level: 3,
    text: 'You always have these spells prepared. Level 3: Animal Friendship, Speak with Animals. Level 5: Beast Sense, Summon Beast. Level 9: Conjure Animals, Haste. Level 13: Dominate Beast, Polymorph. Level 17: Awaken, Commune with Nature.',
    grants: { spells: [{ id: 'animal-friendship' }, { id: 'speak-with-animals' }] },
  },
  saxLaterSpells('beast-master', 'Beast Master Spells (Remastered)', 5, ['beast-sense', 'summon-beast'], 'Beast Sense and Summon Beast', false),
  saxLaterSpells('beast-master', 'Beast Master Spells (Remastered)', 9, ['conjure-animals', 'haste'], 'Conjure Animals and Haste', false),
  saxLaterSpells('beast-master', 'Beast Master Spells (Remastered)', 13, ['dominate-beast', 'polymorph'], 'Dominate Beast and Polymorph', false),
  saxLaterSpells('beast-master', 'Beast Master Spells (Remastered)', 17, ['awaken', 'commune-with-nature'], 'Awaken and Commune with Nature', false),
  {
    ...sax,
    subclassId: 'beast-master',
    id: 'sax-beast-master-beast-masters-command',
    name: "Beast Master's Command",
    level: 3,
    activation: 'bonus',
    text: "When you use a Bonus Action to cast Hunter's Mark or move its mark, you can also command your companion to use Beast's Strike as part of that same Bonus Action.",
  },

  // Fey Wanderer: two spells per level, and Beguiling Strikes in place of Dreadful Strikes.
  {
    ...sax,
    subclassId: 'fey-wanderer',
    id: 'sax-fey-wanderer-spells-3',
    name: 'Fey Wanderer Spells (Remastered)',
    level: 3,
    replaces: ['fey-wanderer-spells-3'],
    text: 'You always have these spells prepared. Level 3: Charm Person, Hideous Laughter. Level 5: Mirror Image, Misty Step. Level 9: Hypnotic Pattern, Summon Fey. Level 13: Charm Monster, Dimension Door. Level 17: Mislead, Modify Memory.',
    grants: { spells: [{ id: 'charm-person' }, { id: 'hideous-laughter' }] },
  },
  saxLaterSpells('fey-wanderer', 'Fey Wanderer Spells (Remastered)', 5, ['mirror-image', 'misty-step'], 'Mirror Image and Misty Step', true),
  saxLaterSpells('fey-wanderer', 'Fey Wanderer Spells (Remastered)', 9, ['hypnotic-pattern', 'summon-fey'], 'Hypnotic Pattern and Summon Fey', true),
  saxLaterSpells('fey-wanderer', 'Fey Wanderer Spells (Remastered)', 13, ['charm-monster', 'dimension-door'], 'Charm Monster and Dimension Door', true),
  saxLaterSpells('fey-wanderer', 'Fey Wanderer Spells (Remastered)', 17, ['mislead', 'modify-memory'], 'Mislead and Modify Memory', true),
  {
    ...sax,
    subclassId: 'fey-wanderer',
    id: 'sax-fey-wanderer-beguiling-strikes',
    name: 'Beguiling Strikes',
    level: 3,
    replaces: ['dreadful-strikes'],
    roll: { dice: '', kind: 'other', label: 'WIS save or Charmed or Frightened', onHit: { oncePerTurn: true, name: "Beguiling Strikes (Hunter's Mark target)" } },
    text: "Once per turn, when you hit the creature marked by your Hunter's Mark with a weapon, it must pass a WIS save against your spell save DC or be Charmed or Frightened (your choice) until the start of your next turn.",
  },

  // Gloom Stalker: two spells per level, Dreadful Strike recovers on a Short Rest, Skulker's Mark, and a selective Mass Fear.
  {
    ...sax,
    subclassId: 'gloom-stalker',
    id: 'sax-gloom-stalker-spells-3',
    name: 'Gloom Stalker Spells (Remastered)',
    level: 3,
    replaces: ['gloom-stalker-spells-3'],
    text: 'You always have these spells prepared. Level 3: Bane, Disguise Self. Level 5: Darkness, Rope Trick. Level 9: Fear, Hunger of Hadar. Level 13: Greater Invisibility, Phantasmal Killer. Level 17: Dream, Seeming.',
    grants: { spells: [{ id: 'bane' }, { id: 'disguise-self' }] },
  },
  saxLaterSpells('gloom-stalker', 'Gloom Stalker Spells (Remastered)', 5, ['darkness', 'rope-trick'], 'Darkness and Rope Trick', true),
  saxLaterSpells('gloom-stalker', 'Gloom Stalker Spells (Remastered)', 9, ['fear', 'hunger-of-hadar'], 'Fear and Hunger of Hadar', true),
  saxLaterSpells('gloom-stalker', 'Gloom Stalker Spells (Remastered)', 13, ['greater-invisibility', 'phantasmal-killer'], 'Greater Invisibility and Phantasmal Killer', true),
  saxLaterSpells('gloom-stalker', 'Gloom Stalker Spells (Remastered)', 17, ['dream', 'seeming'], 'Dream and Seeming', true),
  {
    ...sax,
    subclassId: 'gloom-stalker',
    id: 'sax-gloom-stalker-dread-ambusher',
    roll: { dice: '{at:3=2d6,11=2d8}', kind: 'damage', label: 'Psychic', onHit: { oncePerTurn: true, spends: true, name: 'Dreadful Strike' } },
    grants: { mods: [{ target: 'initiative', value: 'mod:wis' }] },
    name: 'Dread Ambusher (Remastered)',
    level: 3,
    replaces: ['dread-ambusher'],
    uses: { count: 'mod:wis', recharge: 'long', shortRest: 1 },
    text: 'Add your WIS mod to Initiative rolls, and your Speed is 10 ft higher during your first turn of each combat. Once per turn when you hit with a weapon, you can deal an extra 2d6 Psychic damage, WIS mod (min 1) times; you regain one use on a Short Rest and all on a Long Rest.',
  },
  {
    ...sax,
    subclassId: 'gloom-stalker',
    id: 'sax-gloom-stalker-umbral-sight',
    name: 'Umbral Sight (Remastered)',
    level: 3,
    replaces: ['umbral-sight'],
    text: "You gain Darkvision 60 ft (or 60 ft more if you already have it), and while entirely in Darkness you are Invisible to creatures relying on Darkvision. Skulker's Mark: you can see the creature marked by your Hunter's Mark through normal or magical Darkness and even if it is Invisible.",
    grants: { darkvision: 60 },
  },
  {
    ...sax,
    subclassId: 'gloom-stalker',
    id: 'sax-gloom-stalker-stalkers-flurry',
    name: "Stalker's Flurry (Remastered)",
    level: 11,
    replaces: ['stalkers-flurry'],
    text: 'Your Dreadful Strike deals 2d8 Psychic, and when you use it you can add one effect: make another attack with the same weapon against a different creature within 5 ft of the target, or force the target and any creatures you choose within 10 ft of it to make a WIS save against your spell save DC or be Frightened until the start of your next turn.',
  },
];
