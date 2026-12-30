import { describe, expect, it } from 'vitest';

import { newCharacter, newId, type Character } from '../../rules';
import { buildSheetHtml, defaultPrintOptions, isExtraSpell, isKeyFeature, presetOptions, PRINT_SECTIONS, wildShapeUses, type PrintOptions } from '../sheet';

function cleric(): Character {
  const ch = newCharacter({ name: 'Luna <Test>', className: 'cleric', species: 'Human', level: 6, abilities: { str: 19, dex: 14, con: 14, int: 8, wis: 20, cha: 10 } });
  return {
    ...ch,
    subclass: 'Life Domain',
    background: 'Sage',
    player: 'Emir',
    shield: true,
    armorClass: 15,
    skills: { arcana: 1, history: 1, medicine: 2, religion: 1, persuasion: 1 },
    training: { armor: ['light', 'medium', 'heavy', 'shields'], weapons: ['simple', 'martial'], otherWeapons: '', tools: "Calligrapher's Supplies", languages: 'Common, Draconic, Elvish' },
    senses: 'Darkvision 60 ft',
    attacks: [{ id: newId(), name: 'Mace', bonus: '+7', damage: '1d6+4 Bludgeoning', range: '5 ft', notes: 'Sap' }],
    features: [
      { id: newId(), name: 'Channel Divinity', source: 'Cleric 2', description: 'Turn Undead or Divine Spark.', uses: { max: 3, used: 1, recharge: 'long' }, origin: 'class', activation: 'action', level: 2 },
    ],
    spells: [
      { id: newId(), name: 'Sacred Flame', level: 0, prepared: true, notes: '', origin: 'class', castingTime: '1A', range: '60 ft', attackOrSave: 'DEX DC 16', effect: '2d8 Radiant', components: { v: true, s: true, m: false } },
      { id: newId(), name: 'Bless', level: 1, prepared: true, alwaysPrepared: true, concentration: true, notes: 'Up to 3 creatures add 1d4.', origin: 'subclass', components: { v: true, s: true, m: true } },
    ],
    slotsUsed: [1],
    inventory: [
      { id: newId(), name: 'Chain Shirt', quantity: 1, weight: 20, equipped: true, requiresAttunement: false, attuned: false, notes: 'AC 13' },
      { id: newId(), name: 'Gauntlets of Ogre Power', quantity: 1, weight: 0, equipped: true, requiresAttunement: true, attuned: true, notes: '' },
      { id: newId(), name: 'Potion of Healing', quantity: 2, weight: 0.5, equipped: false, requiresAttunement: false, attuned: false, notes: '', kind: 'consumable' },
    ],
    currency: { cp: 0, sp: 4, ep: 0, gp: 15, pp: 0 },
    profile: { personality: 'Calm until the dead walk.', backstory: 'Raised in a temple library.', factions: [{ id: newId(), name: 'Temple of Dawn', rank: 'Acolyte', standing: 'ally', notes: '' }] },
    notes: 'Session 1: met the knights of House Carolus.',
  };
}

const all = (on: boolean) => Object.fromEntries(PRINT_SECTIONS.map((s) => [s, on])) as PrintOptions['sections'];

describe('printable sheet', () => {
  it('fills in the character and escapes HTML', () => {
    const html = buildSheetHtml(cleric(), { ...defaultPrintOptions(cleric(), 'en'), sections: all(true) });
    expect(html).toContain('Luna &lt;Test&gt;');
    expect(html).not.toContain('Luna <Test>');
    expect(html).toContain('Channel Divinity');
    expect(html).toContain('Sacred Flame');
    expect(html).toContain('DEX DC 16');
    expect(html).toContain('Temple of Dawn');
    expect(html).toContain('Gauntlets of Ogre Power');
    // Spell save DC 8 + 3 + 5 = 16, shown on the spells page.
    expect(html).toContain('>16<');
  });

  it('prints only the chosen pages', () => {
    const html = buildSheetHtml(cleric(), { ...defaultPrintOptions(cleric(), 'en'), sections: { ...all(false), spells: true } });
    expect(html.match(/<section class="page"/g)).toHaveLength(1);
    expect(html).not.toContain('Character Profile');
  });

  it('a blank sheet has no character data', () => {
    const html = buildSheetHtml(cleric(), { ...defaultPrintOptions(cleric(), 'en'), mode: 'blank', sections: all(true) });
    expect(html).not.toContain('Luna');
    expect(html).not.toContain('Sacred Flame');
  });

  it('uses the chosen language', () => {
    const html = buildSheetHtml(cleric(), { ...defaultPrintOptions(cleric(), 'tr'), sections: all(true) });
    expect(html).toContain('lang="tr"');
    expect(html).toContain('Karakter Kaydı');
  });

  it('defaults to the pages the character needs', () => {
    const fighter = newCharacter({ name: 'Bo', className: 'fighter' });
    expect(defaultPrintOptions(fighter, 'en').sections.spells).toBe(false);
    expect(defaultPrintOptions(fighter, 'en').sections.wildShape).toBe(false);
    expect(defaultPrintOptions(cleric(), 'en').sections.spells).toBe(true);
    expect(defaultPrintOptions(newCharacter({ name: 'D', className: 'druid', level: 2 }), 'en').sections.wildShape).toBe(true);
    expect([1, 2, 6, 17].map(wildShapeUses)).toEqual([0, 2, 3, 4]);
  });
});

describe('printable sheet with builder characters', async () => {
  const { BUILT_IN_PACKS } = await import('../../content');
  const { applyBuild, buildLibrary, newBuild } = await import('../../rules/builder');
  const { addCompanion, toggleKnownForm, wildShapeLimits } = await import('../../rules');
  const lib = buildLibrary(BUILT_IN_PACKS);
  const make = (classId: string, level: number, subclassId?: string) =>
    applyBuild(
      newCharacter({ name: 'P' }),
      { ...newBuild(), speciesId: 'human', size: 'medium', backgroundId: 'acolyte', base: { str: 10, dex: 14, con: 14, int: 10, wis: 16, cha: 12 }, classes: [{ classId, level, subclassId }] },
      lib,
    );

  it('prints final healing numbers and where spells come from', () => {
    const c = make('cleric', 5, 'life');
    const html = buildSheetHtml(c, { ...defaultPrintOptions(c, 'en'), sections: { ...all(false), spells: true } }, lib.beasts);
    expect(html).toContain('Heals 2d8 + 6'); // WIS +3, Disciple of Life +3
    expect(html).toContain('From Life Domain Spells');
  });

  it('fills the Wild Shape page from known forms', () => {
    let c = make('druid', 4);
    const l = wildShapeLimits(c)!;
    c = toggleKnownForm(toggleKnownForm(c, 'wolf', l), 'cat', l);
    const opts = defaultPrintOptions(c, 'en');
    expect(opts.sections.wildShape).toBe(true);
    const html = buildSheetHtml(c, { ...opts, sections: { ...all(false), wildShape: true } }, lib.beasts);
    expect(html).toContain(lib.beasts['wolf'].name);
    expect(html).toContain('Bite');
  });

  it('fills the companions pages, two per page', () => {
    let c = make('ranger', 5, 'beast-master');
    c = addCompanion(c, { id: 'a', name: 'Fang', kind: 'primal', primalForm: 'land' }, lib.beasts);
    c = addCompanion(c, { id: 'b', name: 'Hoot', kind: 'familiar', beastId: 'owl' }, lib.beasts);
    c = addCompanion(c, { id: 'd', name: 'Pony', kind: 'other', maxHpOverride: 11 }, lib.beasts);
    const opts = defaultPrintOptions(c, 'en');
    expect(opts.sections.companions).toBe(true);
    const html = buildSheetHtml(c, { ...opts, sections: { ...all(false), companions: true } }, lib.beasts);
    expect(html).toContain('Fang');
    expect(html).toContain('Beast of the Land');
    expect(html).toContain('30 / 30'); // 5 + 5 × Ranger 5
    expect(html).toContain('Hoot');
    expect(html).toContain('Pony');
    expect(html.match(/<section class="page">/g)?.length).toBe(2);
  });
});

describe('print presets', () => {
  const extras = (): Character => {
    const ch = cleric();
    return {
      ...ch,
      features: [
        ...ch.features,
        { id: newId(), name: 'Tidal Sight', source: 'Human', description: 'You see in the dark.', origin: 'species', activation: 'always' },
      ],
      spells: [
        ...ch.spells,
        { id: newId(), name: 'Cure Wounds', level: 1, prepared: true, notes: '', origin: 'class' },
        { id: newId(), name: 'Misty Step', level: 2, prepared: false, notes: '', origin: 'feat', from: 'Fey Touched', cast: { mode: 'free', free: { max: 1, used: 0, recharge: 'long' } } },
      ],
    };
  };

  it('spells only: the whole sheet, empty except the spell pages', () => {
    const ch = { ...extras(), background: 'Acolyte of the Tide', profile: { ...extras().profile, backstory: 'Grew up by the sea.' } };
    const opts = presetOptions(ch, defaultPrintOptions(ch, 'en'), 'spells');
    expect(PRINT_SECTIONS.every((s) => opts.sections[s])).toBe(true);
    expect(opts.fillOnly).toContain('spells');
    expect(opts.fillOnly).not.toContain('core');
    const html = buildSheetHtml(ch, opts);
    const full = buildSheetHtml(ch, presetOptions(ch, defaultPrintOptions(ch, 'en'), 'full'));
    // Every page is there, as many as on the full sheet or more (blank pages get room to write).
    expect(html.match(/<section class="page">/g)!.length).toBeGreaterThanOrEqual(full.match(/<section class="page">/g)!.length - 2);
    expect(html).toContain('<header class="title">');
    expect(full).toContain('Acolyte of the Tide');
    expect(html).not.toContain('Acolyte of the Tide');
    expect(html).not.toContain('Grew up by the sea.');
    expect(html.match(/<html/g)?.length).toBe(1);
    // Switching the other pages back on fills them.
    expect(buildSheetHtml(ch, { ...opts, fillOnly: undefined })).toContain('Acolyte of the Tide');
    const extra = html.indexOf('Cantrips and extra spells');
    const cls = html.indexOf('Class spells');
    expect(extra).toBeGreaterThan(0);
    expect(cls).toBeGreaterThan(extra);
    // Misty Step (feat) and Sacred Flame (cantrip) sit with the extras, Cure Wounds with the class spells.
    expect(html.indexOf('Misty Step')).toBeLessThan(cls);
    expect(html.indexOf('Sacred Flame')).toBeLessThan(cls);
    expect(html.indexOf('Cure Wounds')).toBeGreaterThan(cls);
    expect(html).toContain('Spell list');
    expect(html).not.toContain('Channel Divinity');
  });

  it('spells + key features keeps used features and drops plain passives', () => {
    const ch = extras();
    const html = buildSheetHtml(ch, presetOptions(ch, defaultPrintOptions(ch, 'en'), 'spellsKey'));
    expect(html).toContain('Channel Divinity');
    expect(html).not.toContain('Tidal Sight');
  });

  it('full sheet turns every page on', () => {
    const ch = extras();
    const opts = presetOptions(ch, defaultPrintOptions(ch, 'en'), 'full');
    expect(PRINT_SECTIONS.every((s) => opts.sections[s])).toBe(true);
    expect(opts.spellList).toBe(true);
  });

  it('tells extra spells and key features apart', () => {
    expect(isExtraSpell({ id: 'a', name: 'Bless', level: 1, prepared: true, notes: '', origin: 'subclass' })).toBe(false);
    expect(isExtraSpell({ id: 'b', name: 'Hex', level: 1, prepared: true, notes: '', origin: 'feat' })).toBe(true);
    expect(isKeyFeature({ id: 'c', name: 'Keen Senses', source: '', description: 'Perception.' })).toBe(false);
    expect(isKeyFeature({ id: 'd', name: 'Rage', source: '', description: 'x', uses: { max: 2, used: 0, recharge: 'long' } })).toBe(true);
  });
});
