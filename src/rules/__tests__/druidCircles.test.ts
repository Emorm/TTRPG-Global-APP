import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { abilityModifier, pbOf, spellAttackBonus, spellSaveDC } from '../abilities';
import { featureRollExpression, hitExtras, rollHitExtras } from '../attacks';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { castSpell, castWays } from '../casting';
import { perSlotLevel } from '../cleric';
import { addCompanion, companionStats, suggestedCompanions } from '../companions';
import { druidSpirit, druidSpirits, poolPerUse, poolTempPerDie } from '../druidCircles';
import { featureEffect, startEffect } from '../effects';
import { featureSaveDc } from '../featureDc';
import { newCharacter } from '../factory';
import { slotRestoreLevel } from '../paladin';
import { concentrationSave, saveBonus, savingThrow, skillBonus, skillCheck } from '../proficiency';
import { featureCost, slotCost, spendFeature, usesLeft } from '../resources';
import { slotRecoveries } from '../slotRecovery';
import { spellNumbers } from '../spellMath';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const druid = (subclassId: string, level: number, opts: { classId?: string; prefer?: string[] } = {}): Character => {
  const base = PREMADES.find((x) => x.id === 'druid')!;
  const p = { ...base, subclassId, ...(opts.classId ? { classId: opts.classId } : {}), prefer: [...(opts.prefer ?? []), ...base.prefer] };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const feat = (c: Character, name: string) => {
  const f = c.features.find((x) => x.name === name);
  if (!f) throw new Error(`${name} missing: ${c.features.map((x) => x.name).join(', ')}`);
  return f;
};
const spell = (c: Character, spellId: string) => c.spells.find((s) => s.spellId === spellId)!;
const wis = (c: Character) => abilityModifier(c.abilities.wis);
/** Switch a feature's effect on the way the sheet does: pay its cost, then start it. */
const turnOn = (c: Character, name: string): Character => {
  const f = feat(c, name);
  const paid = featureCost(c, f) ? spendFeature(c, f)! : c;
  return refreshCharacter(startEffect(paid, featureEffect(paid, f)!), lib);
};
const wildShapeLeft = (c: Character) => usesLeft(feat(c, 'Wild Shape'));
const melee = (c: Character) => c.attacks.find((a) => !/Ammunition/.test(a.notes) && a.id.startsWith('b:weapon:'))!;

/** Every spell a druid circle in this audit grants must exist in the library. */
const AUDITED = ['titan', 'preservation', 'spores', 'dreams', 'land-2014', 'moon-2014', 'shepherd', 'spores-2014', 'stars-2014', 'wildfire', 'circle-of-the-primeval-ua2014', 'circle-of-stars-ua2014', 'circle-of-twilight-ua2014', 'circle-of-wildfire-ua2014', 'mage-of-prismari-druid-ua2014', 'mage-of-witherbloom-druid-ua2014'];

describe('Druid circles (2014, playtest)', { timeout: 120_000 }, () => {
  it('every audited circle exists and grants only spells the library has', () => {
    const missing: string[] = [];
    const walk = (x: { grants?: { spells?: { id: string }[] }; features?: unknown[]; choices?: { options?: unknown[] }[] }, where: string) => {
      for (const s of x.grants?.spells ?? []) if (!lib.spells[s.id]) missing.push(`${where}: ${s.id}`);
      for (const f of (x.features ?? []) as (typeof x)[]) walk(f, where);
      for (const ch of x.choices ?? []) for (const o of (ch.options ?? []) as (typeof x)[]) walk(o, where);
    };
    for (const id of AUDITED) {
      const sub = lib.subclasses[id];
      expect(sub, id).toBeDefined();
      for (const f of sub.features) walk(f as never, id);
    }
    expect(missing).toEqual([]);
  });

  it('Spores (2014): Symbiotic Entity spends Wild Shape, gives 4 × level Temp HP, 1d6 Necrotic on every melee hit and doubles the halo die', () => {
    const c = druid('spores-2014', 10);
    const halo = feat(c, 'Halo of Spores');
    expect(featureRollExpression(c, halo.roll!)).toBe('1d8');
    expect(featureSaveDc(c, halo)?.dc).toBe(spellSaveDC(c));
    expect(hitExtras(c, melee(c)).some((x) => x.name === 'Symbiotic Entity')).toBe(false);
    const on = turnOn(c, 'Symbiotic Entity');
    expect(wildShapeLeft(on)).toBe(wildShapeLeft(c) - 1);
    expect(on.hp.temp).toBe(40);
    expect(featureRollExpression(on, feat(on, 'Halo of Spores').roll!)).toBe('2d8');
    expect(featureRollExpression(on, feat(on, 'Spreading Spores').roll!)).toBe('2d8');
    expect(featureSaveDc(on, feat(on, 'Spreading Spores'))?.dc).toBe(spellSaveDC(c));
    const extra = hitExtras(on, melee(on)).find((x) => x.name === 'Symbiotic Entity')!;
    expect(extra).toMatchObject({ dice: '1d6', label: 'Necrotic', oncePerTurn: false, spends: false });
    // Rolling it on a hit costs nothing more.
    expect(wildShapeLeft(rollHitExtras(on, [extra]).character)).toBe(wildShapeLeft(on));
    expect(feat(druid('spores-2014', 14), 'Halo of Spores').roll?.dice).toBe('1d10');
    expect(feat(c, 'Fungal Infestation').uses).toMatchObject({ max: Math.max(1, wis(c)), recharge: 'long' });
  });

  it('Spores (playtest): the halo reaction scales 2d4 → 2d10, the melee rider is once per turn and free, Fungal Infestation heals 4 × level', () => {
    const c = druid('spores', 6);
    expect(featureRollExpression(c, feat(c, 'Halo of Spores').roll!)).toBe('2d6');
    expect(featureSaveDc(c, feat(c, 'Halo of Spores'))?.dc).toBe(spellSaveDC(c));
    const on = turnOn(c, 'Symbiotic Entity');
    expect(on.hp.temp).toBe(24);
    const extra = hitExtras(on, melee(on)).find((x) => x.name === 'Symbiotic Entity')!;
    expect(extra).toMatchObject({ dice: '1d6', oncePerTurn: true, spends: false });
    const fi = feat(c, 'Fungal Infestation');
    expect(featureRollExpression(c, fi.roll!)).toBe('6+6+6+6');
    expect(fi.roll?.also?.dice).toBe('1d6');
    expect(featureSaveDc(c, fi)?.dc).toBe(spellSaveDC(c));
    expect(feat(druid('spores', 14), 'Fungal Infestation').roll?.also?.dice).toBe('1d10');
  });

  it('Dreams: Balm pool of d6s = Druid level, at most half at once, 1 Temp HP per die; Hearth +5; Walker in Dreams free casts only', () => {
    const c = druid('dreams', 10);
    const balm = feat(c, 'Balm of the Summer Court');
    expect(balm.uses).toMatchObject({ max: 10, pool: 'dice', recharge: 'long' });
    expect(poolPerUse(c, balm)).toBe(5);
    expect(poolTempPerDie(balm)).toBe(true);
    const hearth = turnOn(c, 'Hearth of Moonlight and Shadow');
    expect(skillBonus(hearth, 'stealth') - skillBonus(c, 'stealth')).toBe(5);
    expect(skillBonus(hearth, 'perception') - skillBonus(c, 'perception')).toBe(5);
    expect(feat(c, 'Hidden Paths').uses).toMatchObject({ max: Math.max(1, wis(c)), recharge: 'long' });
    const d14 = druid('dreams', 14);
    const walker = feat(d14, 'Walker in Dreams');
    const scrying = spell(d14, 'scrying');
    const ways = castWays(d14, scrying);
    expect(ways.every((w) => w.kind === 'free')).toBe(true);
    const cast = castSpell(d14, scrying.id, ways[0])!.character;
    expect(usesLeft(feat(cast, 'Walker in Dreams'))).toBe(0);
    expect(castWays(cast, spell(cast, 'dream'))).toEqual([{ kind: 'free', left: 0, max: 1 }]);
    expect(walker.uses?.max).toBe(1);
  });

  it('Land (2014): Natural Recovery works on the 2014 Druid, circle spells of the land by level', () => {
    const c = druid('land-2014', 9, { classId: 'druid-2014', prefer: ['arctic'] });
    const rec = slotRecoveries(c).find((r) => r.feature.name === 'Natural Recovery');
    expect(rec).toMatchObject({ budget: 5, maxLevel: 5 });
    for (const id of ['hold-person', 'spike-growth', 'sleet-storm', 'slow', 'freedom-of-movement', 'ice-storm', 'commune-with-nature', 'cone-of-cold']) expect(spell(c, id)?.alwaysPrepared, id).toBe(true);
    const c14 = druid('land-2014', 14);
    expect(c14.defenses.immunities).toContain('poison');
    expect(featureSaveDc(c14, feat(c14, "Nature's Sanctuary"))?.dc).toBe(spellSaveDC(c14));
  });

  it('Moon (2014): Combat Wild Shape heals 1d8 per slot level; Elemental Wild Shape costs two uses; Thousand Forms is at will', () => {
    const c = druid('moon-2014', 14);
    const cws = feat(c, 'Combat Wild Shape');
    expect(slotCost(cws)).toBe(1);
    expect(perSlotLevel(cws)).toBe(true);
    expect(cws.roll).toMatchObject({ dice: '1d8', kind: 'heal' });
    expect(featureCost(c, feat(c, 'Elemental Wild Shape'))?.amount).toBe(2);
    expect(castWays(c, spell(c, 'alter-self'))).toEqual([{ kind: 'atWill' }]);
  });

  it('Shepherd: each totem spends the Spirit Totem use; Bear 5 + level Temp HP and STR Advantage, Hawk Perception, Unicorn heals the aura', () => {
    const c = druid('shepherd', 10);
    expect(c.training.languages).toContain('Sylvan');
    const bear = turnOn(c, 'Spirit Totem: Bear');
    expect(usesLeft(feat(bear, 'Spirit Totem'))).toBe(0);
    expect(featureRollExpression(c, feat(c, 'Spirit Totem: Bear').roll!)).toBe('5+10');
    expect(JSON.stringify(savingThrow(bear, 'str'))).toMatch(/advantage/i);
    expect(JSON.stringify(skillCheck(turnOn(c, 'Spirit Totem: Hawk'), 'perception'))).toMatch(/advantage/i);
    const uni = turnOn(c, 'Spirit Totem: Unicorn');
    const cure = spell(uni, 'cure-wounds');
    expect(spellNumbers(uni, cure, 1, true)[0].allyHeal).toEqual({ amount: 10, label: 'Spirit Totem: Unicorn', aura: true });
    expect(spellNumbers(c, cure, 1, true)[0].allyHeal).toBeUndefined();
    // No use left: a second totem can't start.
    expect(spendFeature(bear, feat(bear, 'Spirit Totem: Hawk'))).toBeUndefined();
    expect(featureRollExpression(c, feat(c, 'Guardian Spirit').roll!)).toBe('5');
    expect(featureRollExpression(druid('shepherd', 15), feat(druid('shepherd', 15), 'Guardian Spirit').roll!)).toBe('7');
  });

  it('Shepherd: Mighty Summoner gives summoned Beasts 2 HP per Hit Die', () => {
    const wolf = lib.beasts['dire-wolf'];
    const c = druid('shepherd', 6);
    const summoned = companionStats(c, { id: 'x', name: 'Wolf', kind: 'summon', beastId: 'dire-wolf', hp: { current: 0, max: 0, temp: 0 } }, lib.beasts)!;
    expect(summoned.hp).toBe(wolf.hp + 6);
    const plain = companionStats(druid('dreams', 6), { id: 'x', name: 'Wolf', kind: 'summon', beastId: 'dire-wolf', hp: { current: 0, max: 0, temp: 0 } }, lib.beasts)!;
    expect(plain.hp).toBe(wolf.hp);
  });

  it('Stars (2014): Star Map free Guiding Bolts (PB), Starry Form resistances from 14, Dragon floors INT/WIS checks and Concentration at 10', () => {
    const c = druid('stars-2014', 10);
    const gb = spell(c, 'guiding-bolt');
    const ways = castWays(c, gb);
    expect(ways.some((w) => w.kind === 'free')).toBe(true);
    expect(ways.some((w) => w.kind === 'slot')).toBe(true);
    expect(feat(c, 'Star Map').uses?.max).toBe(pbOf(c));
    const starry = turnOn(c, 'Starry Form');
    expect(wildShapeLeft(starry)).toBe(wildShapeLeft(c) - 1);
    expect(starry.defenses.resistances).not.toContain('slashing');
    expect(featureRollExpression(c, feat(c, 'Starry Form: Archer').roll!)).toBe(`2d8+${wis(c)}`);
    const dragon = turnOn(c, 'Starry Form: Dragon');
    expect(skillCheck(dragon, 'arcana').minD20).toBe(10);
    expect(concentrationSave(dragon).minD20).toBe(10);
    expect(featureEffect(c, feat(c, 'Starry Form: Dragon'))?.notes).toEqual(['hoverFly20']);
    const c14 = turnOn(druid('stars-2014', 14), 'Starry Form');
    expect(c14.defenses.resistances).toEqual(expect.arrayContaining(['bludgeoning', 'piercing', 'slashing']));
  });

  it('Wildfire (2014): summon spends Wild Shape; Enhanced Bond adds 1d8 to Fire spells and healing while it is out; the spirit has a stat block', () => {
    const c = druid('wildfire', 6);
    const summon = feat(c, 'Summon Wildfire Spirit');
    expect(featureSaveDc(c, summon)?.dc).toBe(spellSaveDC(c));
    const out = turnOn(c, 'Summon Wildfire Spirit');
    expect(wildShapeLeft(out)).toBe(wildShapeLeft(c) - 1);
    const burn = spellNumbers(out, spell(out, 'burning-hands'))[0];
    expect(burn.extraDice).toEqual([{ count: 1, sides: 8 }]);
    const heal = spellNumbers(out, spell(out, 'cure-wounds'))[0];
    expect(heal.extraDice).toEqual([{ count: 1, sides: 8 }]);
    expect(spellNumbers(c, spell(c, 'burning-hands'))[0].extraDice).toBeUndefined();
    // Before level 6 the spirit adds nothing.
    const early = turnOn(druid('wildfire', 3), 'Summon Wildfire Spirit');
    expect(spellNumbers(early, spell(early, 'burning-hands'))[0].extraDice).toBeUndefined();
    // Companion: HP 5 + 5 × level, AC 13, Flame Seed with the spell attack bonus for 1d6 + PB.
    expect(druidSpirits(c)).toEqual(['wildfire']);
    expect(suggestedCompanions(c)).toContain('spirit');
    const spirit = druidSpirit(c, 'wildfire');
    expect(spirit).toMatchObject({ ac: 13, hp: 35, type: 'Elemental', speed: { walk: 30, fly: 30, hover: true } });
    expect(spirit.actions[0]).toMatchObject({ toHit: spellAttackBonus(c), damage: `1d6 + ${pbOf(c)} Fire` });
    const withSpirit = addCompanion(c, { id: 's', name: 'Ember', kind: 'spirit', spirit: 'wildfire' }, lib.beasts);
    expect(withSpirit.companions![0].hp).toEqual({ current: 35, max: 35, temp: 0 });
    const c10 = druid('wildfire', 10);
    expect(feat(c10, 'Cauterizing Flames').roll).toMatchObject({ kind: 'heal', orDamage: 'Fire', touch: true });
    expect(feat(c10, 'Cauterizing Flames').uses?.max).toBe(pbOf(c10));
  });

  it('Wildfire (playtest): Summon Wildfire, Flames of Life and Blazing Endurance roll; its spirit is the playtest one', () => {
    const c = druid('circle-of-wildfire-ua2014', 14);
    expect(featureRollExpression(c, feat(c, 'Summon Wildfire').roll!)).toBe('2d10');
    expect(featureRollExpression(c, feat(c, 'Flames of Life').roll!)).toBe(`2d10+${wis(c)}`);
    const be = feat(c, 'Blazing Endurance');
    expect(featureRollExpression(c, be.roll!)).toBe('14+14+14+14+14');
    expect(be.roll?.also?.dice).toBe('2d10+14');
    expect(druidSpirit(c, 'wildfire-ua')).toMatchObject({ hp: 2 + wis(c) + 70, speed: { walk: 20, fly: 30 } });
    const out = turnOn(c, 'Summon Wildfire');
    expect(spellNumbers(out, spell(out, 'fireball'))[0].extraDice).toEqual([{ count: 1, sides: 8 }]);
  });

  it('Primeval (playtest): History +1d4, companion AC 13 + PB and HP 5 + 5 × level, Large from 10', () => {
    const c = druid('circle-of-the-primeval-ua2014', 10);
    expect(skillCheck(c, 'history').dice).toContain('1d4');
    const comp = druidSpirit(c, 'primeval');
    expect(comp).toMatchObject({ ac: 13 + pbOf(c), hp: 55, size: 'large' });
    expect(featureSaveDc(c, feat(c, 'Titanic Bond'))?.dc).toBe(spellSaveDC(c));
  });

  it('Stars (playtest): Augury and Guiding Bolt only through the Star Map; Star Flare comes back with a level 5 slot', () => {
    const c = druid('circle-of-stars-ua2014', 14);
    const aug = spell(c, 'augury');
    expect(castWays(c, aug).filter((w) => w.kind !== 'ritual').every((w) => w.kind === 'free')).toBe(true);
    expect(feat(c, 'Star Map').uses?.max).toBe(Math.max(1, wis(c)));
    const flare = feat(c, 'Star Flare');
    expect(slotRestoreLevel(flare)).toBe(5);
    expect(featureSaveDc(c, flare)?.dc).toBe(spellSaveDC(c));
    expect(featureRollExpression(c, feat(c, 'Starry Form: Chalice').roll!)).toBe('1d8+7');
    expect(turnOn(druid('circle-of-stars-ua2014', 10), 'Starry Form').defenses.resistances).toContain('piercing');
  });

  it("Twilight (playtest): Harvest's Scythe caps at half the level; Speech Beyond the Grave and Paths of the Dead are free casts of their features", () => {
    const c = druid('circle-of-twilight-ua2014', 14);
    const scythe = feat(c, "Harvest's Scythe");
    expect(scythe.uses).toMatchObject({ max: 14, pool: 'dice' });
    expect(poolPerUse(c, scythe)).toBe(7);
    for (const [id, owner] of [['speak-with-dead', 'Speech Beyond the Grave'], ['etherealness', 'Paths of the Dead']]) {
      const s = spell(c, id);
      const ways = castWays(c, s).filter((w) => w.kind !== 'ritual');
      expect(ways.every((w) => w.kind === 'free'), id).toBe(true);
      expect(usesLeft(feat(castSpell(c, s.id, ways[0])!.character, owner))).toBe(0);
    }
    expect(c.defenses.resistances).toEqual(expect.arrayContaining(['necrotic', 'radiant']));
  });

  it('Prismari (playtest): Favored Medium resistance, Impeccable Physicality floors DEX saves at 10', () => {
    const c = druid('mage-of-prismari-druid-ua2014', 14, { prefer: ['fire'] });
    expect(c.defenses.resistances).toContain('fire');
    expect(savingThrow(c, 'dex').minD20).toBe(10);
    expect(saveBonus(c, 'dex')).toBe(abilityModifier(c.abilities.dex) + pbOf(c));
    expect(featureRollExpression(c, feat(c, 'Kinetic Artistry').roll!)).toBe(`1d4+${wis(c)}`);
    expect(featureSaveDc(c, feat(c, 'Kinetic Artistry'))?.dc).toBe(spellSaveDC(c));
  });

  it('Witherbloom (playtest): Adept adds PB to healing and Necrotic spell damage; Brew makes PB potions', () => {
    const c = druid('mage-of-witherbloom-druid-ua2014', 10);
    const cure = spellNumbers(c, spell(c, 'cure-wounds'))[0];
    expect(cure.parts.find((p) => p.label === 'Witherbloom Adept')?.value).toBe(4);
    const inflict = spellNumbers(c, spell(c, 'inflict-wounds'))[0];
    expect(inflict.parts.find((p) => p.label === 'Witherbloom Adept')?.value).toBe(4);
    expect(feat(c, 'Witherbloom Brew').uses?.max).toBe(pbOf(c));
    const c17 = druid('mage-of-witherbloom-druid-ua2014', 17);
    expect(spellNumbers(c17, spell(c17, 'cure-wounds'))[0].parts.find((p) => p.label === 'Witherbloom Adept')?.value).toBe(6);
  });

  it('Titan (playtest): Titan Form spends Wild Shape and sets AC 13 + WIS, STR/DEX = WIS, Large, 4 × level Temp HP; slot actions scale', () => {
    const c = druid('titan', 10);
    const on = turnOn(c, 'Titan Form');
    expect(wildShapeLeft(on)).toBe(wildShapeLeft(c) - 1);
    expect(on.hp.temp).toBe(40);
    expect(on.abilities.str).toBe(c.abilities.wis);
    expect(on.armorClass).toBeGreaterThanOrEqual(13 + wis(c));
    expect(featureRollExpression(c, feat(c, 'Titan Form').roll!)).toBe(`2d8+${wis(c)}`);
    const breath = feat(c, 'Titan Form: Incandescent Breath');
    expect(slotCost(breath)).toBe(1);
    expect(perSlotLevel(breath)).toBe(true);
    expect(featureSaveDc(c, breath)?.dc).toBe(spellSaveDC(c));
    expect(slotCost(feat(c, 'Titan Form: Toxic Stench'))).toBe(1);
    const c14 = druid('titan', 14);
    expect(featureRollExpression(c14, feat(c14, 'Monstrous Appetite').roll!)).toBe(`${Math.max(1, wis(c14))}d12`);
  });

  it('Preservation (playtest): Preserved Land spends Wild Shape, adds WIS to CON saves from 6; Facilitated Restoration casts for free', () => {
    const c = druid('preservation', 10);
    const land = turnOn(c, 'Preserved Land');
    expect(wildShapeLeft(land)).toBe(wildShapeLeft(c) - 1);
    expect(saveBonus(land, 'con') - saveBonus(c, 'con')).toBe(Math.max(1, wis(c)));
    const early = druid('preservation', 3);
    expect(saveBonus(turnOn(early, 'Preserved Land'), 'con')).toBe(saveBonus(early, 'con'));
    const lr = spell(c, 'lesser-restoration');
    const free = castWays(c, lr).find((w) => w.kind === 'free')!;
    expect(free).toBeDefined();
    expect(castWays(c, lr).some((w) => w.kind === 'slot')).toBe(true);
    const cast = castSpell(c, lr.id, free)!.character;
    expect(usesLeft(feat(cast, 'Facilitated Restoration'))).toBe(Math.max(1, wis(c)) - 1);
    expect(featureSaveDc(c, feat(c, 'Improved Preservation'))?.dc).toBe(spellSaveDC(c));
  });
});
