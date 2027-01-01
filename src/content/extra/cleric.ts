/**
 * Cleric Divine Domains beyond the SRD's Life Domain: Player's Handbook (2024), Heroes of Faerûn,
 * Ravenloft, Arcana Unleashed and World of Warcraft. Text is our own summary.
 */
import { ARTISANS_TOOLS } from '../srd/equipment';
import type { FeatureDef, SubclassDef } from '../types';

type SpellRow = [level: 3 | 5 | 7 | 9, spells: [id: string, name: string][]];

/** Domain Spells: one visible feature at level 3 listing every spell, hidden ones granting the later batches. */
function domainSpells(sub: string, title: string, rows: SpellRow[]): FeatureDef[] {
  const list = rows.map(([level, spells]) => `Level ${level}: ${spells.map((s) => s[1]).join(', ')}.`).join(' ');
  return rows.map(([level, spells], i) => {
    const names = spells.map((s) => s[1]);
    const joined = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    return {
      id: `${sub}-domain-spells-${level}`,
      name: `${title} Spells`,
      level,
      ...(i === 0 ? { text: `You always have these spells prepared. ${list}` } : { hidden: true, text: `${joined} ${names.length > 1 ? 'are' : 'is'} always prepared.` }),
      grants: { spells: spells.map(([id]) => ({ id })) },
    };
  });
}

const CLERIC_SKILLS = ['history', 'insight', 'medicine', 'persuasion', 'religion'] as const;

export const arcanaDomain: SubclassDef = {
  id: 'arcana',
  classId: 'cleric',
  name: 'Arcana Domain',
  source: 'arcanaUnleashed',
  summary: 'A priest of magic itself who borrows wizard cantrips, reshapes spells and ends up with wizard magic of the highest levels.',
  features: [
    ...domainSpells('arcana', 'Arcana Domain', [
      [3, [['detect-magic', 'Detect Magic'], ['magic-missile', 'Magic Missile'], ['magic-weapon', 'Magic Weapon'], ['arcanists-magic-aura', "Arcanist's Magic Aura"]]],
      [5, [['counterspell', 'Counterspell'], ['dispel-magic', 'Dispel Magic']]],
      [7, [['arcane-eye', 'Arcane Eye'], ['secret-chest', 'Secret Chest']]],
      [9, [['arcane-hand', 'Arcane Hand'], ['teleportation-circle', 'Teleportation Circle']]],
    ]),
    {
      id: 'modify-magic',
      name: 'Modify Magic',
      level: 3,
      cost: { feature: 'channel-divinity' },
      roll: { dice: '2d8+{level}', kind: 'temp', touch: true, label: 'Fortifying Spell' },
      text: 'Channel Divinity (no action, as you cast a spell): Fortifying Spell gives one of its targets 2d8 + your Cleric level Temporary Hit Points; or Tenacious Spell makes a creature you see that succeeds on a save against the spell subtract 1d6 from its next save against that spell.',
    },
    {
      id: 'student-of-arcana',
      name: 'Student of Arcana',
      level: 3,
      activation: 'always',
      text: 'Gain proficiency in Arcana or another Cleric skill, and learn two Wizard cantrips (they count as Cleric spells). Whenever you gain a Cleric level you can swap one for another Wizard cantrip.',
      choices: [
        { id: 'skill', kind: 'skill', count: 1, from: ['arcana', ...CLERIC_SKILLS] },
        { id: 'cantrips', kind: 'cantrip', count: 2, spellList: 'wizard' },
      ],
    },
    {
      id: 'dispelling-recovery',
      name: 'Dispelling Recovery',
      level: 6,
      uses: { count: 1, recharge: 'short' },
      grants: { spells: [{ id: 'dispel-magic', free: 'feature' }] },
      text: 'Right after you cast a spell with a slot that restores Hit Points or ends a condition, cast Dispel Magic without a slot as part of the same action, Bonus Action or Reaction (the free cast is on Dispel Magic in your spells). You can spend a Channel Divinity use (no action) to regain this.',
    },
    {
      id: 'magical-mastery',
      name: 'Magical Mastery',
      level: 17,
      activation: 'always',
      text: 'Learn one Wizard spell each of levels 6, 7, 8 and 9; they are always prepared. Whenever you gain a Cleric level you can replace one with another Wizard spell of the same level.',
      choices: [6, 7, 8, 9].map((lvl) => ({
        id: `wizard-${lvl}`,
        kind: 'spell' as const,
        count: 1,
        spellList: 'wizard',
        minSpellLevel: lvl,
        maxSpellLevel: lvl,
        alwaysPrepared: true,
        label: `Level ${lvl} Wizard spell`,
      })),
    },
  ],
};

export const disciplineDomain: SubclassDef = {
  id: 'discipline',
  classId: 'cleric',
  name: 'Discipline Domain',
  source: 'wow',
  summary: 'An atonement healer whose damaging spells mend the allies they have blessed, backed by holy bolts and barriers.',
  features: [
    ...domainSpells('discipline', 'Discipline Domain', [
      [3, [['arcane-vigor', 'Arcane Vigor'], ['guiding-bolt', 'Guiding Bolt'], ['magic-weapon', 'Magic Weapon'], ['shield-of-faith', 'Shield of Faith']]],
      [5, [['prayer-of-mending', 'Prayer of Mending'], ['protection-from-energy', 'Protection from Energy']]],
      [7, [['guardian-of-faith', 'Guardian of Faith'], ['stoneskin', 'Stoneskin']]],
      [9, [['circle-of-power', 'Circle of Power'], ['destructive-wave', 'Destructive Wave']]],
    ]),
    {
      id: 'holy-bolt',
      name: 'Holy Bolt',
      level: 3,
      activation: 'bonus',
      cost: { feature: 'channel-divinity' },
      roll: { dice: '2d10+{mod:wis}', kind: 'damage', label: 'Radiant', also: { dice: '1d10+{mod:wis}', kind: 'heal', label: 'Hit Points for a creature within 60 feet' } },
      text: 'Channel Divinity (Bonus Action): make a ranged spell attack against a creature within 60 feet, dealing 2d10 + your Wisdom modifier Radiant damage on a hit. A creature you can see within 60 feet also regains 1d10 + your Wisdom modifier Hit Points.',
    },
    {
      id: 'atonement',
      name: 'Atonement',
      level: 3,
      activation: 'always',
      text: "Creatures healed by a level 1+ spell you cast are blessed until the end of your next turn. Whenever you cast a damaging spell with a slot, each blessed creature regains Hit Points equal to the slot's level.",
    },
    {
      id: 'luminous-barrier',
      name: 'Luminous Barrier',
      level: 6,
      activation: 'bonus',
      cost: { feature: 'channel-divinity' },
      roll: { dice: '{level}+{mod:wis}', kind: 'temp', touch: true },
      text: 'Channel Divinity (Bonus Action): each creature blessed by Atonement gains Temporary Hit Points equal to your Cleric level + Wisdom modifier, and has Resistance to all damage while those Temporary Hit Points last.',
    },
    {
      id: 'ultimate-penitence',
      name: 'Ultimate Penitence',
      level: 17,
      roll: { dice: '2d10+{mod:wis}', kind: 'damage', label: 'Radiant (one extra bolt)' },
      text: "Holy Bolt improves. Ascending Step: teleport up to 30 feet to a space you can see before the attack. Ascending Volley: as part of Holy Bolt's Bonus Action, spend a spell slot to fire extra bolts equal to the slot's level, each with its own attack roll and 2d10 + your Wisdom modifier Radiant damage.",
    },
  ],
};

export const graveDomain: SubclassDef = {
  id: 'grave',
  classId: 'cleric',
  name: 'Grave Domain',
  source: 'ravenloft',
  summary: 'A guardian of the border between life and death who punishes the wounded, rescues the dying and cheats death.',
  features: [
    ...domainSpells('grave', 'Grave Domain', [
      [3, [['detect-evil-and-good', 'Detect Evil and Good'], ['false-life', 'False Life'], ['gentle-repose', 'Gentle Repose'], ['ray-of-enfeeblement', 'Ray of Enfeeblement'], ['spare-the-dying', 'Spare the Dying']]],
      [5, [['revivify', 'Revivify'], ['vampiric-touch', 'Vampiric Touch']]],
      [7, [['blight', 'Blight'], ['death-ward', 'Death Ward']]],
      [9, [['dispel-evil-and-good', 'Dispel Evil and Good'], ['raise-dead', 'Raise Dead']]],
    ]),
    {
      id: 'circle-of-mortality',
      name: 'Circle of Mortality',
      level: 3,
      activation: 'always',
      roll: { dice: '{at:3=1d4,11=1d6}', kind: 'damage', label: 'Necrotic', onHit: { oncePerTurn: true, name: 'Circle of Mortality (target below max HP)' } },
      text: 'Once per turn, a creature below its Hit Point maximum that you damage with a spell or attack takes an extra 1d4 Necrotic damage (1d6 from Cleric level 11). You can cast Spare the Dying as a Bonus Action, and healing dice from your spells or Channel Divinity are maximized on a creature at 0 Hit Points.',
    },
    {
      id: 'path-to-the-grave',
      name: 'Path to the Grave',
      level: 3,
      activation: 'bonus',
      cost: { feature: 'channel-divinity' },
      text: 'Channel Divinity (Bonus Action): curse a creature you can see within 30 feet until the start of your next turn, giving it Disadvantage on attack rolls and saving throws. When you or an ally hits it with an attack roll, you can end the curse to deal extra Necrotic or Radiant damage equal to your Cleric level.',
    },
    {
      id: 'sentinel-at-deaths-door',
      name: "Sentinel at Death's Door",
      level: 6,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'When you or a Bloodied creature you can see within 60 feet is hit by an attack roll, halve the damage. If the hit was a Critical Hit, it loses its extra Critical Hit effects.',
    },
    {
      id: 'divine-reaper',
      name: 'Divine Reaper',
      level: 17,
      uses: { count: 1, recharge: 'short' },
      roll: { dice: '{at:17=34,18=36,19=38,20=40}', kind: 'heal', touch: true },
      text: 'Keeper of Souls: when an enemy dies within 60 feet, you or a creature you see within 60 feet regains Hit Points equal to twice your Cleric level, unless you are Incapacitated. Once per Short Rest; you can also regain the use by spending a level 6+ spell slot (no action).',
    },
    {
      id: 'enhanced-necromancy',
      name: 'Divine Reaper: Enhanced Necromancy',
      level: 17,
      cost: { feature: 'channel-divinity' },
      text: 'When you cast a Necromancy spell of level 5 or lower that targets one creature, or any Grave Domain spell, spend a Channel Divinity use to have it target a second creature in range (pay costly or consumed Material components for each).',
    },
  ],
};

export const knowledgeDomain: SubclassDef = {
  id: 'knowledge',
  classId: 'cleric',
  name: 'Knowledge Domain',
  source: 'faerun',
  summary: 'A keeper of secrets with expert lore, free divinations, telepathy and divine foresight.',
  features: [
    ...domainSpells('knowledge', 'Knowledge Domain', [
      [3, [['command', 'Command'], ['comprehend-languages', 'Comprehend Languages'], ['detect-magic', 'Detect Magic'], ['detect-thoughts', 'Detect Thoughts'], ['identify', 'Identify'], ['mind-spike', 'Mind Spike']]],
      [5, [['dispel-magic', 'Dispel Magic'], ['nondetection', 'Nondetection'], ['tongues', 'Tongues']]],
      [7, [['arcane-eye', 'Arcane Eye'], ['banishment', 'Banishment'], ['confusion', 'Confusion']]],
      [9, [['legend-lore', 'Legend Lore'], ['scrying', 'Scrying'], ['synaptic-static', 'Synaptic Static']]],
    ]),
    {
      id: 'blessings-of-knowledge',
      name: 'Blessings of Knowledge',
      level: 3,
      activation: 'always',
      text: "Gain proficiency with one kind of Artisan's Tools, and proficiency and Expertise in two of these skills: Arcana, History, Nature or Religion.",
      choices: [
        { id: 'tool', kind: 'tool', count: 1, from: ARTISANS_TOOLS, label: "Artisan's Tools" },
        { id: 'skills', kind: 'skill', count: 2, from: ['arcana', 'history', 'nature', 'religion'] },
        { id: 'expertise', kind: 'expertise', count: 2, from: ['arcana', 'history', 'nature', 'religion'] },
      ],
    },
    {
      id: 'mind-magic',
      name: 'Mind Magic',
      level: 3,
      activation: 'action',
      cost: { feature: 'channel-divinity' },
      grants: {
        spells: ['comprehend-languages', 'detect-magic', 'detect-thoughts', 'identify', 'mind-spike'].map((id) => ({ id, free: 'feature' as const })),
        atLevel: [
          { level: 5, grants: { spells: [{ id: 'tongues', free: 'feature' }] } },
          { level: 7, grants: { spells: [{ id: 'arcane-eye', free: 'feature' }] } },
          { level: 9, grants: { spells: [{ id: 'legend-lore', free: 'feature' }, { id: 'scrying', free: 'feature' }] } },
        ],
      },
      text: 'Channel Divinity (Magic action): cast one Divination spell you have prepared from your Knowledge Domain list without a spell slot or Material components (the free casts are on those spells: Comprehend Languages, Detect Magic, Detect Thoughts, Identify, Mind Spike; Tongues from level 5, Arcane Eye from 7, Legend Lore and Scrying from 9).',
    },
    {
      id: 'unfettered-mind',
      name: 'Unfettered Mind',
      level: 6,
      activation: 'always',
      text: 'You have telepathy out to 60 feet and can be linked with a number of creatures up to your Wisdom modifier at once. Gain proficiency in Intelligence saving throws (or another save if you already have it).',
      grants: { saves: ['int'], senses: ['Telepathy 60 ft'] },
    },
    {
      id: 'divine-foreknowledge',
      name: 'Divine Foreknowledge',
      level: 17,
      activation: 'bonus',
      uses: { count: 1, recharge: 'long' },
      text: 'For 1 hour you have Advantage on all D20 Tests. You can regain this use by spending a level 6+ spell slot (no action).',
    },
  ],
};

export const lightDomain: SubclassDef = {
  id: 'light',
  classId: 'cleric',
  name: 'Light Domain',
  source: 'phb2024',
  summary: 'A bearer of dawn and fire who scorches foes with radiance and spoils their attacks with flashes of light.',
  features: [
    ...domainSpells('light', 'Light Domain', [
      [3, [['burning-hands', 'Burning Hands'], ['faerie-fire', 'Faerie Fire'], ['scorching-ray', 'Scorching Ray'], ['see-invisibility', 'See Invisibility']]],
      [5, [['daylight', 'Daylight'], ['fireball', 'Fireball']]],
      [7, [['arcane-eye', 'Arcane Eye'], ['wall-of-fire', 'Wall of Fire']]],
      [9, [['flame-strike', 'Flame Strike'], ['scrying', 'Scrying']]],
    ]),
    {
      id: 'radiance-of-the-dawn',
      name: 'Radiance of the Dawn',
      level: 3,
      activation: 'action',
      cost: { feature: 'channel-divinity' },
      roll: { dice: '2d10+{level}', kind: 'damage', label: 'Radiant' },
      text: 'Channel Divinity (Magic action): dispel magical Darkness in a 30-foot Emanation. Creatures of your choice in it make a CON save, taking 2d10 + your Cleric level Radiant damage on a failure, half on a success.',
    },
    {
      id: 'warding-flare',
      name: 'Warding Flare',
      level: 3,
      activation: 'reaction',
      uses: { count: 'mod:wis', recharge: 'long', shortFrom: 6 },
      text: 'When a creature you can see within 30 feet makes an attack roll, impose Disadvantage on that roll with a burst of light.',
    },
    {
      id: 'improved-warding-flare',
      name: 'Improved Warding Flare',
      level: 6,
      roll: { dice: '2d6+{mod:wis}', kind: 'temp', touch: true },
      text: 'You regain all uses of Warding Flare on a Short or Long Rest, and the target of the warded attack gains 2d6 + your Wisdom modifier Temporary Hit Points.',
    },
    {
      id: 'corona-of-light',
      name: 'Corona of Light',
      level: 17,
      activation: 'action',
      uses: { count: 'mod:wis', recharge: 'long' },
      text: 'Magic action: for 1 minute you shed Bright Light in a 60-foot radius and Dim Light 30 feet beyond. Enemies in the Bright Light have Disadvantage on saves against Radiance of the Dawn and spells that deal Fire or Radiant damage.',
    },
  ],
};

export const shadowDomain: SubclassDef = {
  id: 'shadow',
  classId: 'cleric',
  name: 'Shadow Domain',
  source: 'wow',
  summary: 'A shadow priest whose dark form empowers psychic and necrotic magic, draining life and slipping away as mist.',
  features: [
    ...domainSpells('shadow', 'Shadow Domain', [
      [3, [['crown-of-madness', 'Crown of Madness'], ['dissonant-whispers', 'Dissonant Whispers'], ['mind-spike', 'Mind Spike'], ['shadow-word-pain', 'Shadow Word: Pain']]],
      [5, [['summon-undead', 'Summon Undead'], ['vampiric-touch', 'Vampiric Touch']]],
      [7, [['black-tentacles', 'Black Tentacles'], ['psychic-horror', 'Psychic Horror']]],
      [9, [['dominate-person', 'Dominate Person'], ['void-eruption', 'Void Eruption']]],
    ]),
    {
      id: 'shadowform',
      name: 'Shadowform',
      level: 3,
      activation: 'bonus',
      cost: { feature: 'channel-divinity' },
      text: 'Channel Divinity (Bonus Action): for 1 minute you can Hide as a Bonus Action in Dim Light or Darkness, and add 1d6 to one damage roll of each slot spell that deals Psychic or Necrotic damage. It ends early if you are Incapacitated or deal Radiant damage with a spell.',
    },
    {
      id: 'devouring-plague',
      name: 'Devouring Plague',
      level: 3,
      uses: { count: 'mod:wis', recharge: 'long' },
      roll: { dice: '1d10', kind: 'heal', label: 'Necrotic' },
      text: 'When a creature you can see within 30 feet fails a saving throw, it takes 1d10 Necrotic damage and you regain that many Hit Points (the roll heals you; tell the GM the same number as damage). The source gives no action cost; agree one with your GM.',
    },
    {
      id: 'dispersion',
      name: 'Dispersion',
      level: 6,
      activation: 'reaction',
      uses: { count: 1, recharge: 'short' },
      text: "When an attack roll hits you, gain Resistance to all damage (including that hit) and a 40-foot Fly Speed until the end of your next turn, but you can't take actions, Bonus Actions or Reactions. When it ends, you can spend up to half your Hit Point Dice to heal.",
    },
    {
      id: 'vampiric-embrace',
      name: 'Vampiric Embrace',
      level: 17,
      activation: 'always',
      text: 'Whenever you roll the Shadowform 1d6 bonus damage, one creature of your choice within 30 feet regains that many Hit Points.',
    },
  ],
};

export const trickeryDomain: SubclassDef = {
  id: 'trickery',
  classId: 'cleric',
  name: 'Trickery Domain',
  source: 'phb2024',
  summary: 'A mischievous agent of deception who blesses stealth and fights beside an illusory double.',
  features: [
    ...domainSpells('trickery', 'Trickery Domain', [
      [3, [['charm-person', 'Charm Person'], ['disguise-self', 'Disguise Self'], ['invisibility', 'Invisibility'], ['pass-without-trace', 'Pass without Trace']]],
      [5, [['hypnotic-pattern', 'Hypnotic Pattern'], ['nondetection', 'Nondetection']]],
      [7, [['confusion', 'Confusion'], ['dimension-door', 'Dimension Door']]],
      [9, [['dominate-person', 'Dominate Person'], ['modify-memory', 'Modify Memory']]],
    ]),
    {
      id: 'blessing-of-the-trickster',
      name: 'Blessing of the Trickster',
      level: 3,
      activation: 'action',
      text: 'Magic action: you or a willing creature within 30 feet has Advantage on Dexterity (Stealth) checks until you finish a Long Rest or use this again.',
    },
    {
      id: 'invoke-duplicity',
      name: 'Invoke Duplicity',
      level: 3,
      activation: 'bonus',
      cost: { feature: 'channel-divinity' },
      text: 'Channel Divinity (Bonus Action): create an intangible illusion of yourself within 30 feet for 1 minute. You can cast spells from its space, have Advantage on attacks against a creature when you and the illusion are both within 5 feet of it, and move it 30 feet as a Bonus Action (staying within 120 feet).',
    },
    {
      id: 'tricksters-transposition',
      name: "Trickster's Transposition",
      level: 6,
      text: 'When you create or move your illusion with a Bonus Action, you can teleport to swap places with it.',
    },
    {
      id: 'improved-duplicity',
      name: 'Improved Duplicity',
      level: 17,
      roll: { dice: '{level}', kind: 'heal', touch: true },
      text: 'You and your allies have Advantage on attacks against creatures within 5 feet of the illusion. When it ends, you or a creature of your choice within 5 feet of it regains Hit Points equal to your Cleric level.',
    },
  ],
};

export const warDomain: SubclassDef = {
  id: 'war',
  classId: 'cleric',
  name: 'War Domain',
  source: 'phb2024',
  summary: 'A battle priest who makes extra attacks, guides blows home and keeps weapon spells running for free.',
  features: [
    ...domainSpells('war', 'War Domain', [
      [3, [['guiding-bolt', 'Guiding Bolt'], ['magic-weapon', 'Magic Weapon'], ['shield-of-faith', 'Shield of Faith'], ['spiritual-weapon', 'Spiritual Weapon']]],
      [5, [['crusaders-mantle', "Crusader's Mantle"], ['spirit-guardians', 'Spirit Guardians']]],
      [7, [['fire-shield', 'Fire Shield'], ['freedom-of-movement', 'Freedom of Movement']]],
      [9, [['hold-monster', 'Hold Monster'], ['steel-wind-strike', 'Steel Wind Strike']]],
    ]),
    {
      id: 'guided-strike',
      name: 'Guided Strike',
      level: 3,
      activation: 'reaction',
      cost: { feature: 'channel-divinity' },
      text: 'Channel Divinity: when you or a creature within 30 feet misses with an attack roll, add +10 to that roll. Doing it for another creature takes your Reaction.',
    },
    {
      id: 'war-priest',
      name: 'War Priest',
      level: 3,
      activation: 'bonus',
      uses: { count: 'mod:wis', recharge: 'short' },
      text: 'Bonus Action: make one attack with a weapon or an Unarmed Strike.',
    },
    {
      id: 'war-gods-blessing',
      name: "War God's Blessing",
      level: 6,
      cost: { feature: 'channel-divinity' },
      grants: { spells: [{ id: 'shield-of-faith', free: 'feature', skipConcentration: true }, { id: 'spiritual-weapon', free: 'feature', skipConcentration: true }] },
      text: 'Spend a Channel Divinity use instead of a slot to cast Shield of Faith or Spiritual Weapon. Cast this way it lasts 1 minute without Concentration, ending early if you cast it again, are Incapacitated or die.',
    },
    {
      id: 'avatar-of-battle',
      name: 'Avatar of Battle',
      level: 17,
      activation: 'always',
      text: 'You have Resistance to Bludgeoning, Piercing and Slashing damage.',
      grants: { resistances: ['bludgeoning', 'piercing', 'slashing'] },
    },
  ],
};

export const CLERIC_SUBCLASSES: SubclassDef[] = [arcanaDomain, disciplineDomain, graveDomain, knowledgeDomain, lightDomain, shadowDomain, trickeryDomain, warDomain];
