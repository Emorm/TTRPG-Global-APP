import { describe, expect, it } from 'vitest';

import { newCharacter, newId, type Character } from '../../rules';
import { buildSheetHtml, defaultPrintOptions, isExtraSpell, isKeyFeature, presetOptions, PRINT_SECTIONS, statBlocks, wildShapeUses, type PrintOptions } from '../sheet';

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
    const html = buildSheetHtml(cleric(), { ...defaultPrintOptions(cleric()), sections: all(true) });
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

  it('always prints all 24 pages and two more empty spell pages: 26 at least', () => {
    const pages = (html: string) => [...html.matchAll(/<div class="page" data-page="(\d+)"/g)].map((m) => Number(m[1]));
    const sheet = [...Array.from({ length: 18 }, (_, i) => i + 1), 18, 18, 19, 20, 21, 22, 23, 24];
    // Switched-off sections print empty, to write on by hand.
    const spellsOnly = buildSheetHtml(cleric(), { ...defaultPrintOptions(cleric()), sections: { ...all(false), spells: true } });
    expect(pages(spellsOnly)).toEqual(sheet);
    expect(spellsOnly).toContain('Sacred Flame');
    expect(spellsOnly).not.toContain('Temple of Dawn');
    expect(pages(buildSheetHtml(cleric(), { ...defaultPrintOptions(cleric()), sections: all(true) }))).toEqual(sheet);
    expect(pages(buildSheetHtml(undefined, { ...defaultPrintOptions(cleric()), mode: 'blank', sections: all(true) }))).toEqual(sheet);
  });

  it('adds an empty notes page when repeated pages make the count odd', () => {
    const c = cleric();
    // 41 features: one more than pages 3–6 hold, so page 3 prints again (27 pages) and a notes page evens it.
    const features = Array.from({ length: 41 }, (_, i) => ({ id: newId(), name: `Feat ${i}`, source: '', description: 'x' }));
    const html = buildSheetHtml({ ...c, features }, { ...defaultPrintOptions(c), sections: all(true), keyFeaturesOnly: false });
    const list = [...html.matchAll(/<div class="page" data-page="(\d+)"/g)].map((m) => Number(m[1]));
    expect(list).toHaveLength(28);
    expect(html).toContain('Page 3 (2)');
    expect(html).toContain('Page 23 (2)');
    expect(list.at(-1)).toBe(24);
  });

  it('writes values into the sheet\'s own fields', () => {
    const html = buildSheetHtml(cleric(), { ...defaultPrintOptions(cleric()), sections: all(true) });
    expect(html).toContain('data-field="identity.classAndLevel" data-type="text"><span class="oa-v">cleric 6</span>');
    expect(html).toMatch(/class="cb f" data-field="combat\.shield"/);
    expect(html).toMatch(/data-field="skills\.medicine\.expertise" data-type="bool"/);
    expect(html).toMatch(/class="[^"]* f" data-field="skills\.medicine\.expertise"/);
    // Channel Divinity: 1 of 3 used, one circle filled.
    expect(html).toMatch(/class="[^"]* f" data-field="features\[0\]\.usesSpent" data-index="0"/);
    expect(html).not.toMatch(/class="[^"]* f" data-field="features\[0\]\.usesSpent" data-index="1"/);
    // The character is also handed to the sheet's own script, with "<" made safe.
    expect(html).toContain('<script id="oa-character" type="application/json">{"schema":"ocean-abyss-character"');
    expect(html).toContain('Luna \\u003cTest>');
  });

  it('a blank sheet has no character data', () => {
    const html = buildSheetHtml(cleric(), { ...defaultPrintOptions(cleric()), mode: 'blank', sections: all(true) });
    expect(html).not.toContain('Luna');
    expect(html).not.toContain('Sacred Flame');
  });

  it('defaults to the pages the character needs', () => {
    const fighter = newCharacter({ name: 'Bo', className: 'fighter' });
    expect(defaultPrintOptions(fighter).sections.spells).toBe(false);
    expect(defaultPrintOptions(fighter).sections.wildShape).toBe(false);
    expect(defaultPrintOptions(cleric()).sections.spells).toBe(true);
    expect(defaultPrintOptions(newCharacter({ name: 'D', className: 'druid', level: 2 })).sections.wildShape).toBe(true);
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
    const html = buildSheetHtml(c, { ...defaultPrintOptions(c), sections: { ...all(false), spells: true } }, lib.beasts);
    expect(html).toContain('Heals 2d8 + 6'); // WIS +3, Disciple of Life +3
    expect(html).toContain('From Life Domain Spells');
  });

  it('fills the Wild Shape page from known forms', () => {
    let c = make('druid', 4);
    const l = wildShapeLimits(c)!;
    c = toggleKnownForm(toggleKnownForm(c, 'wolf', l), 'cat', l);
    const opts = defaultPrintOptions(c);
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
    const opts = defaultPrintOptions(c);
    expect(opts.sections.companions).toBe(true);
    const html = buildSheetHtml(c, { ...opts, sections: { ...all(false), companions: true } }, lib.beasts);
    expect(html).toContain('Fang');
    expect(html).toContain('Beast of the Land');
    expect(html).toContain('data-field="companions[0].hpMax" data-type="text"><span class="oa-v">30</span>'); // 5 + 5 × Ranger 5
    expect(html).toContain('Hoot');
    // The third companion gets a second copy of the companions page.
    expect(html).toContain('Pony');
    expect(html.match(/<div class="page" data-page="19"/g)?.length).toBe(2);
    expect(html).toContain('Page 19 (2)');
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
        { id: newId(), name: 'Calm Waters', source: 'Cleric 6', description: 'A quiet passive.', origin: 'subclass', activation: 'always', level: 6 },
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
    const opts = presetOptions(ch, defaultPrintOptions(ch), 'spells');
    expect(PRINT_SECTIONS.every((s) => opts.sections[s])).toBe(true);
    expect(opts.fillOnly).toContain('spells');
    expect(opts.fillOnly).not.toContain('core');
    const html = buildSheetHtml(ch, opts);
    const full = buildSheetHtml(ch, presetOptions(ch, defaultPrintOptions(ch), 'full'));
    // Every page is there; the empty ones are the sheet's own, to write on by hand.
    expect(html.match(/<div class="page"/g)!.length).toBeGreaterThanOrEqual(full.match(/<div class="page"/g)!.length);
    expect(full).toContain('Acolyte of the Tide');
    expect(html).not.toContain('Acolyte of the Tide');
    expect(html).not.toContain('Grew up by the sea.');
    expect(html.match(/<html/g)?.length).toBe(1);
    // Switching the other pages back on fills them.
    expect(buildSheetHtml(ch, { ...opts, fillOnly: undefined })).toContain('Acolyte of the Tide');
    // Misty Step (feat) and Sacred Flame (cantrip) go on the first two spell pages; the class spells start on the third.
    expect(html).toContain('data-field="spells[0].name" data-type="text"><span class="oa-v">Sacred Flame</span>');
    expect(html).toContain('data-field="spells[1].name" data-type="text"><span class="oa-v">Misty Step</span>');
    expect(html).toMatch(/data-field="spells\[20\]\.name" data-type="text"><span class="oa-v">(Bless|Cure Wounds)<\/span>/);
    expect(html).not.toContain('<span class="oa-v">Channel Divinity</span>');
  });

  it('spells + key features keeps used features and what the character starts with, and drops later passives', () => {
    const ch = extras();
    const html = buildSheetHtml(ch, presetOptions(ch, defaultPrintOptions(ch), 'spellsKey'));
    expect(html).toContain('<span class="oa-v">Channel Divinity</span>');
    expect(html).toContain('<span class="oa-v">Tidal Sight</span>');
    expect(html).not.toContain('Calm Waters');
  });

  it('full sheet turns every page on', () => {
    const ch = extras();
    const opts = presetOptions(ch, defaultPrintOptions(ch), 'full');
    expect(PRINT_SECTIONS.every((s) => opts.sections[s])).toBe(true);
    expect(opts.fillOnly).toBeUndefined();
  });

  it('tells extra spells and key features apart', () => {
    expect(isExtraSpell({ id: 'a', name: 'Bless', level: 1, prepared: true, notes: '', origin: 'subclass' })).toBe(false);
    expect(isExtraSpell({ id: 'b', name: 'Hex', level: 1, prepared: true, notes: '', origin: 'feat' })).toBe(true);
    expect(isKeyFeature({ id: 'c', name: 'Keen Senses', source: '', description: 'Perception.' })).toBe(false);
    expect(isKeyFeature({ id: 'c2', name: 'Keen Senses', source: '', description: 'Perception.', origin: 'species' })).toBe(true);
    expect(isKeyFeature({ id: 'c3', name: 'Druidic', source: '', description: 'A secret language.', origin: 'class', level: 1 })).toBe(true);
    expect(isKeyFeature({ id: 'd', name: 'Rage', source: '', description: 'x', uses: { max: 2, used: 0, recharge: 'long' } })).toBe(true);
  });
});

describe('long texts and spare pages', () => {
  it('the two spare spell pages are empty and numbered on', () => {
    const html = buildSheetHtml(cleric(), { ...defaultPrintOptions(cleric()), sections: all(true) });
    expect(html).toContain('Page 18 (2)');
    expect(html).toContain('Page 18 (3)');
    const spare = html.slice(html.indexOf('Page 18 (2)'));
    expect(spare.slice(0, spare.indexOf('data-page="19"'))).not.toContain('data-field');
  });

  it('a spell text too long for its card goes on to the next card', () => {
    const c = cleric();
    const long = Array.from({ length: 300 }, (_, i) => `Word${i}`).join(' ');
    const ch = { ...c, spells: [{ id: newId(), name: 'Long Spell', level: 1, prepared: true, notes: long, origin: 'class' as const }] };
    const html = buildSheetHtml(ch, { ...defaultPrintOptions(ch), sections: all(true), extrasFirst: false });
    expect(html).toMatch(/data-field="spells\[1\]\.name" data-type="text"><span class="oa-v"[^>]*>Long Spell \(continued\)<\/span>/);
    expect(html).toContain('Word299');
    expect(html).toContain(' …</div>');
  });
});

describe('magic items on cards', async () => {
  const { toOceanAbyss } = await import('../ocean/toOcean');
  const { BUILT_IN_PACKS } = await import('../../content');
  const { buildLibrary } = await import('../../rules/builder');
  const lib = buildLibrary(BUILT_IN_PACKS);
  it('fills Prepared (max) and My Turn at a Glance', () => {
    const c = cleric();
    const own = toOceanAbyss({ ...c, classes: [{ classId: 'cleric', name: 'Cleric', level: 6 } as never] }, {}, { classes: lib.classes });
    expect(own.spellcasting?.preparedMax).toBe(String(lib.classes['cleric'].spellcasting!.prepared[5]));
    expect(own.turn?.action).toContain('Attack: Mace');
    expect(own.turn?.reaction).toContain('Opportunity Attack');
    expect(own.turn?.move).toBe(`Speed ${c.speed} ft`);
    const noted = toOceanAbyss({ ...c, turnNotes: { ...c.turnNotes, action: 'Spirit Guardians first' } });
    expect(noted.turn?.action).toBe('Spirit Guardians first');
  });

  it('a magic item gets a feature card from Item with its text and charges; plain gear does not', () => {
    const c = cleric();
    const wand = Object.values(lib.items).find((d) => d.name === 'Wand of Magic Missiles')!;
    const ch = { ...c, inventory: [...c.inventory, { id: newId(), name: wand.name, itemId: wand.id, quantity: 1, weight: 1, equipped: false, requiresAttunement: false, attuned: false, notes: '', chargesUsed: 2 }] };
    const html = buildSheetHtml(ch, { ...defaultPrintOptions(ch), sections: all(true) }, {}, [], lib);
    expect(html).toMatch(/data-field="features\[\d+\]\.name" data-type="text"><span class="oa-v"[^>]*>Wand of Magic Missiles</);
    expect(html).toContain('Charges: 5 of 7 left');
    expect(html).not.toMatch(/data-field="features\[\d+\]\.name" data-type="text"><span class="oa-v"[^>]*>Chain Shirt</);
  });
});

describe('spell cards per page', () => {
  const pageOf = (html: string, n: number) => {
    const at = html.indexOf(`<div class="page" data-page="${n}"`);
    return html.slice(at, html.indexOf('<div class="page"', at + 10));
  };
  const spellIndexes = (page: string) => [...new Set([...page.matchAll(/data-field="spells\[(\d+)\]/g)].map((m) => Number(m[1])))];

  it.each([12, 10, 8] as const)('%i cards: pages 8–18 hold that many, numbered on from page 8; page 7 keeps its 8', (n) => {
    const html = buildSheetHtml(undefined, { ...defaultPrintOptions(cleric()), mode: 'blank', spellCards: n });
    expect(pageOf(html, 8).match(/class="card s6"/g)?.length).toBe(n);
    expect(spellIndexes(pageOf(html, 8))).toEqual(Array.from({ length: n }, (_, i) => 8 + i));
    expect(spellIndexes(pageOf(html, 18))[0]).toBe(8 + 10 * n);
    expect(spellIndexes(pageOf(html, 7))).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(pageOf(html, 8)).toContain(`grid-template-rows:repeat(${n / 2},1fr)`);
  });

  it('with 8 cards a page, class spells start on page 9 and long texts need fewer continued cards', () => {
    const c = cleric();
    const long = Array.from({ length: 150 }, (_, i) => `Word${i}`).join(' ');
    const spells = Array.from({ length: 30 }, (_, i) => ({ id: newId(), name: `Spell ${i}`, level: 1, prepared: true, notes: long, origin: 'class' as const }));
    const ch = { ...c, spells: [...c.spells, ...spells] };
    const twelve = buildSheetHtml(ch, { ...defaultPrintOptions(ch), sections: all(true) });
    const eight = buildSheetHtml(ch, { ...defaultPrintOptions(ch), sections: all(true), spellCards: 8 });
    const continued = (html: string) => (html.match(/>Spell \d+ \(continued\)</g) ?? []).length;
    expect(continued(twelve)).toBeGreaterThanOrEqual(30);
    expect(continued(eight)).toBe(0);
    // Extras (Sacred Flame) on page 7, page 8 left for more, the class spells from card 16 (page 9).
    expect(eight).toMatch(/data-field="spells\[16\]\.name" data-type="text"><span class="oa-v"[^>]*>(Bless|Spell 0)</);
    expect(eight.match(/<div class="page"/g)!.length % 2).toBe(0);
  });
});

describe('feature cards per page', () => {
  const pageOf = (html: string, n: number) => {
    const at = html.indexOf(`<div class="page" data-page="${n}"`);
    return html.slice(at, html.indexOf('<div class="page"', at + 10));
  };
  const featureIndexes = (page: string) => [...new Set([...page.matchAll(/data-field="features\[(\d+)\]/g)].map((m) => Number(m[1])))];

  it.each([10, 8, 6] as const)('%i cards: pages 3–6 hold that many, numbered on from page 3', (n) => {
    const html = buildSheetHtml(undefined, { ...defaultPrintOptions(cleric()), mode: 'blank', featureCards: n });
    for (const p of [3, 4, 5, 6]) {
      expect(pageOf(html, p).match(/<div class="card"/g)?.length).toBe(n);
      expect(featureIndexes(pageOf(html, p))).toEqual(Array.from({ length: n }, (_, i) => (p - 3) * n + i));
    }
    if (n !== 10) expect(pageOf(html, 3)).toContain(`grid-template-rows:repeat(${n / 2},1fr)`);
  });

  it('with 6 cards a page, many features spread over extra copies of page 6 and every one is written', () => {
    const c = cleric();
    const features = Array.from({ length: 30 }, (_, i) => ({ id: newId(), name: `Feature ${i}`, source: 'Test', level: 1, text: `Text of feature ${i}.` }));
    const ch = { ...c, features: [...c.features, ...features] } as Character;
    const html = buildSheetHtml(ch, { ...defaultPrintOptions(ch), sections: all(true), featureCards: 6 });
    for (let i = 0; i < 30; i++) expect(html).toContain(`>Feature ${i}<`);
    expect(html.match(/<div class="page"/g)!.length % 2).toBe(0);
  });
});

describe('stat blocks on the notes pages', () => {
  const withSpell = (spellId: string, name: string, level: number) => {
    const c = cleric();
    return { ...c, spells: [...c.spells, { id: newId(), spellId, name, level, prepared: true, origin: 'class' as const }] } as Character;
  };

  it('Battle Familiar prints a stat block for each form when switched on', () => {
    const ch = withSpell('battle-familiar', 'Battle Familiar', 2);
    const blocks = statBlocks(ch);
    expect(blocks.length).toBeGreaterThanOrEqual(3);
    expect(defaultPrintOptions(ch).statBlocks).toBe(true);
    const html = buildSheetHtml(ch, { ...defaultPrintOptions(ch), sections: all(true) });
    expect(html).toContain('Stat blocks');
    expect(html).toContain('Battle Familiar: ');
    // Stat blocks add Notes pages; the total stays even (an empty Notes page evens it out).
    expect(html.match(/<div class="page"/g)!.length % 2).toBe(0);
    for (let extra = 1; extra <= 6; extra++) {
      const more = { ...ch, spells: [...ch.spells, ...['summon-undead', 'summon-fey', 'summon-construct', 'summon-elemental', 'summon-fiend', 'summon-dragon'].slice(0, extra).map((s) => ({ id: newId(), spellId: s, name: s, level: 5, prepared: true, origin: 'class' as const }))] } as Character;
      expect(buildSheetHtml(more, { ...defaultPrintOptions(more), sections: all(true) }).match(/<div class="page"/g)!.length % 2).toBe(0);
    }
    const off = buildSheetHtml(ch, { ...defaultPrintOptions(ch), sections: all(true), statBlocks: false });
    expect(off).not.toContain('Battle Familiar: ');
  });

  it('a character without summons has the switch off and no stat-block pages', () => {
    const ch = cleric();
    expect(statBlocks(ch)).toEqual([]);
    expect(defaultPrintOptions(ch).statBlocks).toBe(false);
  });

  it('summon stat blocks use the level the spell is cast at', () => {
    const blocks = statBlocks(withSpell('summon-undead', 'Summon Undead', 5)).join('\n');
    expect(blocks).toContain('level 5 spell');
    // AC 11 + 5, HP 30 + 10 × 2 for Ghostly.
    expect(blocks).toMatch(/AC 16/);
    expect(blocks).toMatch(/HP 50/);
    expect(blocks).not.toContain('..');
  });
});

describe('presets keep stat blocks, the portrait and spare feature pages', () => {
  // A 1×1 PNG.
  const PIX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const summoner = () => {
    const c = cleric();
    return {
      ...c,
      notes: 'MY OWN NOTE',
      profile: { ...c.profile, portrait: PIX },
      spells: [...c.spells, { id: newId(), spellId: 'summon-celestial', name: 'Summon Celestial', level: 5, prepared: true, origin: 'class' as const }],
    } as Character;
  };

  it.each(['spells', 'spellsKey'] as const)('the %s preset prints Summon Celestial’s stat blocks on the Notes pages, without the player’s own notes', (preset) => {
    const ch = summoner();
    const html = buildSheetHtml(ch, presetOptions(ch, defaultPrintOptions(ch), preset));
    expect(html).toContain('Summon Celestial: Avenger');
    expect(html).toContain('Summon Celestial: Defender');
    expect(html).not.toContain('MY OWN NOTE');
  });

  it.each([undefined, 'spells', 'spellsKey'] as const)('the portrait prints as an image (not only a background) with preset %s', (preset) => {
    const ch = summoner();
    const base = defaultPrintOptions(ch);
    const html = buildSheetHtml(ch, preset ? presetOptions(ch, base, preset) : base);
    // Page 2 (profile) and page 24 (quick reference) both have a portrait box.
    expect(html.match(/<img class="oa-img"[^>]*src="data:image\/png/g)?.length).toBe(2);
    expect(buildSheetHtml(ch, { ...base, portrait: false })).not.toContain('class="oa-img"');
  });

  it('6 feature cards a page add two empty feature pages right after the features; the count stays even', () => {
    const ch = summoner();
    const pages = (h: string) => h.match(/<div class="page"/g)!.length;
    const ten = buildSheetHtml(ch, { ...defaultPrintOptions(ch), featureCards: 10 });
    const six = buildSheetHtml(ch, { ...defaultPrintOptions(ch), featureCards: 6 });
    expect(pages(six) - pages(ten)).toBe(2);
    expect(pages(six) % 2).toBe(0);
    const order = [...six.matchAll(/<div class="foot">Page (\d+)/g)].map((m) => Number(m[1]));
    expect(order.slice(0, 8)).toEqual([1, 2, 3, 4, 5, 6, 6, 6]);
    expect(pages(buildSheetHtml(ch, { ...defaultPrintOptions(ch), featureCards: 8 }))).toBe(pages(ten));
  });
});

describe('stat blocks for summoning spells on the class-list cards', async () => {
  const { BUILT_IN_PACKS } = await import('../../content');
  const { PREMADES } = await import('../../content/premades');
  const { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } = await import('../../rules/builder');
  const { classListSpells } = await import('../classSpells');
  const lib = buildLibrary(BUILT_IN_PACKS);
  const p = PREMADES.find((x) => x.id === 'cleric')!;
  // The default Cleric at level 8 cannot cast Summon Celestial (a level 5 spell) yet: it prints only as a class-list card.
  const ch = refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, 8), lib), lib);
  const list = classListSpells(ch, lib);

  it('the level 8 default Cleric has Summon Celestial on the list, not among its own spells', () => {
    expect(ch.spells.some((s) => s.spellId === 'summon-celestial')).toBe(false);
    expect(list.some((s) => s.spellId === 'summon-celestial')).toBe(true);
    expect(statBlocks(ch, list).join('\n')).toContain('Summon Celestial: Avenger');
  });

  it.each(['spells', 'spellsKey'] as const)('the %s preset prints its stat blocks on the Notes pages', (preset) => {
    const opts = presetOptions(ch, defaultPrintOptions(ch), preset);
    expect(opts.statBlocks).toBe(true);
    const html = buildSheetHtml(ch, opts, lib.beasts, list, lib);
    expect(html).toContain('Summon Celestial: Avenger');
    expect(html).toContain('Summon Celestial: Defender');
    expect(html.match(/<div class="page"/g)!.length % 2).toBe(0);
  });

  it('the full sheet: an extra switch prints them, with or without the class-list cards', () => {
    const base = defaultPrintOptions(ch);
    expect(base.unpreparedStatBlocks).toBeFalsy();
    expect(buildSheetHtml(ch, base, lib.beasts, [], lib, list)).not.toContain('Summon Celestial: Avenger');
    // Switched on without printing the class-list cards.
    const on = buildSheetHtml(ch, { ...base, unpreparedStatBlocks: true }, lib.beasts, [], lib, list);
    expect(on).toContain('Summon Celestial: Avenger');
    // Class-list cards alone do not add stat blocks: that is the switch's job.
    expect(buildSheetHtml(ch, { ...base, allClassSpells: true }, lib.beasts, list, lib)).not.toContain('Summon Celestial: Avenger');
    expect(buildSheetHtml(ch, { ...base, allClassSpells: true, unpreparedStatBlocks: true }, lib.beasts, list, lib)).toContain('Summon Celestial: Avenger');
  });
});

describe('at least two empty notes pages', async () => {
  const { BUILT_IN_PACKS } = await import('../../content');
  const { PREMADES } = await import('../../content/premades');
  const { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } = await import('../../rules/builder');
  const { classListSpells } = await import('../classSpells');
  const lib = buildLibrary(BUILT_IN_PACKS);
  const notesPages = (html: string) =>
    html
      .split('<div class="page"')
      .slice(1)
      .filter((p) => /<div class="foot">Page 2[123]\b/.test(p));
  const blank = (html: string) => notesPages(html).filter((p) => !p.includes('Stat blocks') && !p.includes('MY OWN NOTE')).length;

  it.each(['wizard', 'druid', 'cleric', 'fighter'])('the level 8 %s, with every stat block and its own notes', (id) => {
    const p = PREMADES.find((x) => x.id === id)!;
    const ch = { ...refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, 8), lib), lib), notes: 'MY OWN NOTE' };
    const list = classListSpells(ch, lib);
    for (const opts of [
      defaultPrintOptions(ch, lib.beasts),
      { ...defaultPrintOptions(ch, lib.beasts), unpreparedStatBlocks: true },
      presetOptions(ch, defaultPrintOptions(ch, lib.beasts), 'spellsKey'),
    ]) {
      const html = buildSheetHtml(ch, opts, lib.beasts, opts.allClassSpells ? list : [], lib, list);
      const count = html.match(/<div class="page"/g)!.length;
      expect(count % 2).toBe(0);
      expect(count).toBeGreaterThanOrEqual(26);
      expect(blank(html)).toBeGreaterThanOrEqual(2);
    }
  });

  it('the empty sheet keeps its own three notes pages', () => {
    const ch = newCharacter({ name: 'Blank' });
    expect(blank(buildSheetHtml(ch, { ...defaultPrintOptions(ch), mode: 'blank' }))).toBeGreaterThanOrEqual(2);
  });
});
