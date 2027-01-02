import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { featureRollExpression, hitExtras } from '../attacks';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { canSkipConcentration, castSpell, castWays } from '../casting';
import { clericButtons, clericLines, destroyUndeadCr, divineInterventionFor, halfHpCap, hasBlessed, healDiceMaxed, lockUses, perSlotLevel, regainOwner, regainWithFeature, restLock } from '../cleric';
import { componentCheck, freeCastSkipsMaterial } from '../components';
import { slotRestoreLevel } from '../paladin';
import { featureEffect, startEffect } from '../effects';
import { featureSaveDc } from '../featureDc';
import { newCharacter } from '../factory';
import { spellSaveDC } from '../abilities';
import { buildRuleSet } from '../modules';
import { skillBonus } from '../proficiency';
import { featureCost, slotCost, spendFeature, usesLeft } from '../resources';
import { spellNumbers } from '../spellMath';
import type { Character } from '../types';
import { longRest, shortRest } from '../vitals';
import { auditSubclasses, textOnlyFeatures } from './featureAudit';

const lib = buildLibrary(BUILT_IN_PACKS);
const cleric = (subclassId: string, level: number, prefer?: string[]): Character => {
  const base = PREMADES.find((x) => x.id === 'cleric')!;
  const p = { ...base, subclassId, ...(prefer ? { prefer: [...prefer, ...base.prefer] } : {}) };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const feat = (c: Character, name: string) => c.features.find((f) => f.name === name)!;
const spell = (c: Character, spellId: string) => c.spells.find((s) => s.spellId === spellId)!;
const rest = (c: Character) => (longRest(c, buildRuleSet(), { place: 'standard' }) as { result: { character: Character } }).result.character;

describe('Cleric (2024)', { timeout: 60_000 }, () => {
  it('Channel Divinity: 2 uses, 3 at level 6, 4 at 18; one comes back on a Short Rest', () => {
    expect(feat(cleric('life', 2), 'Channel Divinity').uses?.max).toBe(2);
    expect(feat(cleric('life', 6), 'Channel Divinity').uses?.max).toBe(3);
    expect(feat(cleric('life', 18), 'Channel Divinity').uses?.max).toBe(4);
    const c = cleric('life', 6);
    let tired = spendFeature(c, feat(c, 'Divine Spark'))!;
    tired = spendFeature(tired, feat(tired, 'Turn Undead'))!;
    expect(usesLeft(feat(tired, 'Channel Divinity'))).toBe(1);
    expect(usesLeft(feat(shortRest(tired).character, 'Channel Divinity'))).toBe(2);
  });

  it('Divine Spark heals or harms 1d8 → 4d8 + WIS with the spell save DC; Turn Undead shows the DC too', () => {
    const at = (level: number) => {
      const c = cleric('life', level);
      return featureRollExpression(c, feat(c, 'Divine Spark').roll!);
    };
    expect(at(2)).toMatch(/^1d8\+\d$/);
    expect(at(7)).toMatch(/^2d8\+/);
    expect(at(13)).toMatch(/^3d8\+/);
    expect(at(18)).toMatch(/^4d8\+/);
    const c = cleric('life', 5);
    const spark = feat(c, 'Divine Spark');
    expect(spark.roll).toMatchObject({ kind: 'heal', touch: true, orDamage: 'Radiant or Necrotic' });
    expect(featureSaveDc(c, spark)?.dc).toBe(spellSaveDC(c));
    expect(featureSaveDc(c, feat(c, 'Turn Undead'))?.dc).toBe(spellSaveDC(c));
    // Sear Undead: WIS modifier d8s.
    const wis = Math.floor((c.abilities.wis - 10) / 2);
    expect(featureRollExpression(c, feat(c, 'Sear Undead').roll!)).toBe(`${Math.max(1, wis)}d8`);
  });

  it('Thaumaturge adds WIS (min +1) to Arcana and Religion; Protector gives Heavy armor and Martial weapons', () => {
    const protector = cleric('life', 1);
    expect(protector.training.armor).toContain('heavy');
    expect(protector.training.weapons).toContain('martial');
    const thaum = cleric('life', 1, ['thaumaturge']);
    const wis = Math.floor((thaum.abilities.wis - 10) / 2);
    expect(skillBonus(thaum, 'arcana') - skillBonus(protector, 'arcana')).toBe(Math.max(1, wis));
    expect(skillBonus(thaum, 'religion') - skillBonus(protector, 'religion')).toBe(Math.max(1, wis));
    expect(thaum.training.armor).not.toContain('heavy');
  });

  it('Blessed Strikes: Divine Strike 1d8 once per turn, 2d8 from level 14', () => {
    const c7 = cleric('life', 7);
    const mace = c7.attacks.find((a) => /mace/i.test(a.name));
    expect(mace).toBeDefined();
    expect(hitExtras(c7, mace!).find((x) => x.name.includes('Divine Strike'))?.dice).toBe('1d8');
    const c14 = cleric('life', 14);
    expect(hitExtras(c14, c14.attacks.find((a) => /mace/i.test(a.name))!).find((x) => x.name.includes('Divine Strike'))?.dice).toBe('2d8');
  });

  it('Potent Spellcasting adds WIS to Cleric cantrip damage, and Temporary Hit Points from level 14', () => {
    const c13 = cleric('life', 13, ['potent-spellcasting']);
    const flame = spell(c13, 'toll-the-dead');
    const n = spellNumbers(c13, flame)[0];
    expect(n.parts.some((p) => p.label === 'Potent Spellcasting')).toBe(true);
    expect(c13.features.some((f) => f.name === 'Potent Spellcasting: Temporary Hit Points')).toBe(false);
    const c14 = cleric('life', 14, ['potent-spellcasting']);
    const temp = feat(c14, 'Potent Spellcasting: Temporary Hit Points');
    const wis = Math.floor((c14.abilities.wis - 10) / 2);
    expect(featureRollExpression(c14, temp.roll!)).toBe(`${wis}+${wis}`);
    expect(temp.roll).toMatchObject({ kind: 'temp', touch: true });
  });

  it('Divine Intervention: once per Long Rest, any Cleric spell of level 1–5 that is not a Reaction', () => {
    const c = cleric('life', 10);
    const di = feat(c, 'Divine Intervention');
    expect(di.uses).toMatchObject({ max: 1, recharge: 'long' });
    expect(divineInterventionFor(c, spell(c, 'mass-cure-wounds'))?.id).toBe(di.id);
    expect(divineInterventionFor(c, spell(c, 'sacred-flame'))).toBeUndefined();
    const used = spendFeature(c, di)!;
    expect(divineInterventionFor(used, spell(used, 'mass-cure-wounds'))).toBeUndefined();
    // It is a real way to cast: free, spends the use, no slot.
    const mcw = spell(c, 'mass-cure-wounds');
    const way = castWays(c, mcw).find((w) => w.kind === 'free' && w.featureId === di.id)!;
    expect(way).toBeDefined();
    const cast = castSpell(c, mcw.id, way)!.character;
    expect(usesLeft(feat(cast, 'Divine Intervention'))).toBe(0);
    expect(cast.slotsUsed).toEqual(c.slotsUsed);
    expect(castWays(cast, mcw).some((w) => w.kind === 'free' && w.featureId)).toBe(false);
  });

  it('Greater Divine Intervention: Wish with the Divine Intervention use, then 2d4 Long Rests locked', () => {
    const c = cleric('life', 20);
    const wish = spell(c, 'wish');
    const ways = castWays(c, wish);
    expect(ways).toEqual([{ kind: 'free', left: 1, max: 1 }]);
    const cast = castSpell(c, wish.id, ways[0])!;
    expect(usesLeft(feat(cast.character, 'Divine Intervention'))).toBe(0);
    const gdi = feat(cast.character, 'Greater Divine Intervention');
    const lock = restLock(cast.character, gdi)!;
    expect(lock.dice).toBe('2d4');
    let locked = lockUses(cast.character, lock.owner.id, 3);
    locked = rest(locked);
    expect(usesLeft(feat(locked, 'Divine Intervention'))).toBe(0);
    locked = rest(locked);
    expect(usesLeft(feat(locked, 'Divine Intervention'))).toBe(0);
    locked = rest(locked);
    expect(usesLeft(feat(locked, 'Divine Intervention'))).toBe(1);
    expect(feat(locked, 'Divine Intervention').uses?.locked).toBeUndefined();
    // The lock survives a rebuild of the character.
    const rebuilt = refreshCharacter(lockUses(cast.character, lock.owner.id, 4), lib);
    expect(feat(rebuilt, 'Divine Intervention').uses?.locked).toBe(4);
  });
});

describe('Cleric domains', { timeout: 60_000 }, () => {
  it('Life: Disciple of Life and Blessed Healer on slot heals; Supreme Healing maxes Divine Spark; Preserve Life 5 × level', () => {
    const c = cleric('life', 6);
    const n = spellNumbers(c, spell(c, 'cure-wounds'), 1)[0];
    expect(n.parts.some((p) => p.label === 'Disciple of Life' && p.value === 3)).toBe(true);
    expect(n.selfHeal?.amount).toBe(3);
    expect(healDiceMaxed(c, feat(c, 'Divine Spark'))).toBe(false);
    const c17 = cleric('life', 17);
    expect(healDiceMaxed(c17, feat(c17, 'Divine Spark'))).toBe(true);
    expect(spellNumbers(c17, spell(c17, 'cure-wounds'), 1)[0].maxDice).toBe(true);
    expect(featureRollExpression(c17, feat(c17, 'Preserve Life').roll!)).toBe('85');
    expect(featureCost(c17, feat(c17, 'Preserve Life'))?.owner.name).toBe('Channel Divinity');
  });

  it('Light: Warding Flare WIS uses back on a Long Rest, on a Short Rest too from level 6; Radiance of the Dawn DC', () => {
    const c3 = cleric('light', 3);
    expect(feat(c3, 'Warding Flare').uses?.recharge).toBe('long');
    const c6 = cleric('light', 6);
    expect(feat(c6, 'Warding Flare').uses?.recharge).toBe('short');
    expect(feat(c6, 'Improved Warding Flare').roll).toMatchObject({ kind: 'temp', touch: true });
    expect(featureSaveDc(c6, feat(c6, 'Radiance of the Dawn'))?.dc).toBe(spellSaveDC(c6));
    expect(featureRollExpression(c6, feat(c6, 'Radiance of the Dawn').roll!)).toBe('2d10+6');
    const c17 = cleric('light', 17);
    expect(featureEffect(c17, feat(c17, 'Corona of Light'))?.notes).toContain('coronaOfLight');
  });

  it("War: War God's Blessing casts Shield of Faith and Spiritual Weapon with Channel Divinity, no Concentration", () => {
    const c = cleric('war', 6);
    const sof = spell(c, 'shield-of-faith');
    const ways = castWays(c, sof);
    expect(ways[0]).toMatchObject({ kind: 'free', left: 3 });
    expect(ways.some((w) => w.kind === 'slot')).toBe(true);
    expect(canSkipConcentration(c, sof, ways[0])).toBe(true);
    const cast = castSpell(c, sof.id, ways[0], { concentrate: false })!;
    expect(usesLeft(feat(cast.character, 'Channel Divinity'))).toBe(2);
    expect(cast.character.concentration).toBeUndefined();
    expect(castWays(c, spell(c, 'spiritual-weapon'))[0].kind).toBe('free');
    expect(feat(c, 'War Priest').uses).toMatchObject({ recharge: 'short' });
    expect(cleric('war', 17).defenses.resistances).toEqual(expect.arrayContaining(['bludgeoning', 'piercing', 'slashing']));
  });

  it('Trickery: Invoke Duplicity switches on for a Channel Divinity use; Improved Duplicity heals the Cleric level', () => {
    const c = cleric('trickery', 17);
    const dup = feat(c, 'Invoke Duplicity');
    expect(featureEffect(c, dup)?.notes).toContain('duplicity');
    expect(featureCost(c, dup)?.owner.name).toBe('Channel Divinity');
    expect(featureRollExpression(c, feat(c, 'Improved Duplicity').roll!)).toBe('17');
    const blessed = startEffect(c, featureEffect(c, feat(c, 'Blessing of the Trickster'))!);
    expect(blessed.effects?.[0].mods?.[0]).toMatchObject({ skill: 'stealth', advantage: true });
  });

  it('Knowledge: Mind Magic casts its Divination spells with Channel Divinity, higher ones at their levels', () => {
    const c3 = cleric('knowledge', 3);
    expect(lib.spells['mind-spike'].school.toLowerCase()).toBe('divination');
    expect(castWays(c3, spell(c3, 'detect-magic'))[0]).toMatchObject({ kind: 'free', left: 2 });
    expect(c3.spells.some((s) => s.spellId === 'tongues')).toBe(false);
    expect(castWays(c3, spell(c3, 'command'))[0].kind).toBe('slot');
    const c9 = cleric('knowledge', 9);
    expect(castWays(c9, spell(c9, 'scrying'))[0].kind).toBe('free');
    expect(castWays(c9, spell(c9, 'banishment'))[0].kind).toBe('slot');
    const c17 = cleric('knowledge', 17);
    expect(featureEffect(c17, feat(c17, 'Divine Foreknowledge'))?.mods?.every((m) => m.advantage)).toBe(true);
  });

  it('Grave: Keeper of Souls heals twice the Cleric level; Enhanced Necromancy spends Channel Divinity', () => {
    const c = cleric('grave', 17);
    expect(featureRollExpression(c, feat(c, 'Divine Reaper').roll!)).toBe('34');
    expect(featureCost(c, feat(c, 'Divine Reaper: Enhanced Necromancy'))?.owner.name).toBe('Channel Divinity');
  });

  it('Discipline and Shadow: Holy Bolt also heals; Dispersion gives Resistance; Devouring Plague heals you', () => {
    const d = cleric('discipline', 6);
    expect(feat(d, 'Holy Bolt').roll?.also?.kind).toBe('heal');
    expect(feat(d, 'Luminous Barrier').roll).toMatchObject({ kind: 'temp', touch: true });
    const s = cleric('shadow', 6);
    expect(featureEffect(s, feat(s, 'Dispersion'))?.resistances).toContain('slashing');
    expect(feat(s, 'Devouring Plague').roll?.kind).toBe('heal');
  });

  it('Arcana: Dispelling Recovery casts Dispel Magic with its own use', () => {
    const c = cleric('arcana', 6);
    expect(castWays(c, spell(c, 'dispel-magic'))[0]).toMatchObject({ kind: 'free', left: 1, max: 1 });
    expect(feat(c, 'Modify Magic').roll).toMatchObject({ kind: 'temp', touch: true });
  });
});

describe('Cleric: nothing left as text only', { timeout: 60_000 }, () => {
  it('Mind Magic casts need no Material component (Identify without its pearl)', () => {
    const c = { ...cleric('knowledge', 3), inventory: [] };
    const identify = spell(c, 'identify');
    expect(freeCastSkipsMaterial(c, identify)).toBe(true);
    expect(componentCheck(c, identify, lib.spells['identify'], lib.items).material?.missing).toBe(true);
    expect(componentCheck(c, identify, lib.spells['identify'], lib.items, { noMaterial: freeCastSkipsMaterial(c, identify) }).material).toBeUndefined();
    const war = cleric('war', 6);
    expect(freeCastSkipsMaterial(war, spell(war, 'shield-of-faith'))).toBe(false);
  });

  it('uses come back with a level 6+ slot (Divine Foreknowledge, Keeper of Souls) or a Channel Divinity use (Dispelling Recovery)', () => {
    expect(slotRestoreLevel(feat(cleric('knowledge', 17), 'Divine Foreknowledge'))).toBe(6);
    expect(slotRestoreLevel(feat(cleric('grave', 17), 'Divine Reaper'))).toBe(6);
    const c = cleric('arcana', 6);
    expect(regainOwner(c, feat(c, 'Dispelling Recovery'))?.name).toBe('Channel Divinity');
    const dispel = spell(c, 'dispel-magic');
    const cast = castSpell(c, dispel.id, castWays(c, dispel)[0])!.character;
    expect(usesLeft(feat(cast, 'Dispelling Recovery'))).toBe(0);
    const back = regainWithFeature(cast, feat(cast, 'Dispelling Recovery'))!;
    expect(usesLeft(feat(back, 'Dispelling Recovery'))).toBe(1);
    expect(usesLeft(feat(back, 'Channel Divinity'))).toBe(usesLeft(feat(cast, 'Channel Divinity')) - 1);
    expect(regainWithFeature(back, feat(back, 'Dispelling Recovery'))).toBeUndefined();
  });

  it('Ascending Volley is paid with a slot whose level is the number of extra bolts', () => {
    const c = cleric('discipline', 17);
    const up = feat(c, 'Ultimate Penitence');
    expect(slotCost(up)).toBe(1);
    expect(perSlotLevel(up)).toBe(true);
    expect(featureRollExpression(c, up.roll!)).toMatch(/^2d10\+\d$/);
  });

  it('Shadowform adds 1d6 to a Psychic or Necrotic slot spell; Atonement heals the blessed by the slot level', () => {
    const s = cleric('shadow', 3);
    const spike = spell(s, 'mind-spike');
    expect(spellNumbers(s, spike, 2)[0].parts.some((p) => p.label === 'Shadowform')).toBe(false);
    const on = startEffect(s, featureEffect(s, feat(s, 'Shadowform'))!);
    const n = spellNumbers(on, spike, 2)[0];
    expect(n.parts.find((p) => p.label === 'Shadowform')?.value).toBe('1d6');
    expect(n.extraDice).toEqual(expect.arrayContaining([{ count: 1, sides: 6 }]));
    const d = cleric('discipline', 3);
    expect(spellNumbers(d, spell(d, 'guiding-bolt'), 2)[0].allyHeal?.amount).toBe(2);
    expect(spellNumbers(s, spike, 2)[0].allyHeal).toBeUndefined();
  });

  it('Preserve Life heals you only up to half your Hit Point maximum', () => {
    const c = cleric('life', 5);
    const pl = feat(c, 'Preserve Life');
    const hurt = { ...c, hp: { ...c.hp, current: 3 } };
    expect(halfHpCap(hurt, pl, 25)).toBe(Math.floor(c.hp.max / 2) - 3);
    expect(halfHpCap({ ...c, hp: { ...c.hp, current: c.hp.max } }, pl, 25)).toBe(0);
    expect(halfHpCap(c, feat(c, 'Divine Spark'), 25)).toBeUndefined();
  });

  it('2014 Trickery: Invoke Duplicity and Cloak of Shadows switch on', () => {
    const c = cleric('trickery-2014', 6);
    expect(featureEffect(c, feat(c, 'Channel Divinity: Invoke Duplicity'))?.notes).toContain('duplicity');
    expect(featureEffect(c, feat(c, 'Channel Divinity: Cloak of Shadows'))).toBeDefined();
  });

  it('Magic Initiate (Cleric) cantrips are Cleric cantrips for Potent Spellcasting', () => {
    const c = cleric('life', 7, ['potent-spellcasting']);
    const flame = spell(c, 'sacred-flame');
    expect(flame.from).toBe('Magic Initiate (Cleric)');
    expect(spellNumbers(c, flame)[0].parts.some((p) => p.label === 'Potent Spellcasting')).toBe(true);
  });
});

describe('Cleric: every feature does something (audit)', { timeout: 300_000 }, () => {
  for (const cls of ['cleric', 'cleric-2014']) {
    for (const sub of [undefined, ...auditSubclasses(lib, cls)]) {
      it(`${cls} ${sub ?? '(base)'} at level 20`, () => expect(textOnlyFeatures(lib, cls, sub)).toEqual([]));
    }
  }

  it('2014 Destroy Undead: CR 1/2 at 5 up to CR 4 at 17', () => {
    expect(destroyUndeadCr(4)).toBeUndefined();
    expect(destroyUndeadCr(5)).toBe('1/2');
    expect(destroyUndeadCr(11)).toBe('2');
    expect(destroyUndeadCr(20)).toBe('4');
  });

  it('Improved Blessed Strikes shows 2d8 and twice WIS in Temporary HP', () => {
    const c = cleric('life', 14);
    const wis = Math.floor((c.abilities.wis - 10) / 2);
    expect(clericLines(c, feat(c, 'Improved Blessed Strikes'))).toEqual([{ key: 'blessedStrikes', params: { dice: '2d8', temp: 2 * wis } }]);
  });

  it('Atonement switches on: the blessed are tracked while its effect is on', () => {
    const c = cleric('discipline', 3);
    expect(hasBlessed(c)).toBe(false);
    const on = startEffect(c, featureEffect(c, feat(c, 'Atonement'))!);
    expect(hasBlessed(on)).toBe(true);
    expect(on.effects?.[0].notes).toContain('atonementBlessed');
  });

  it("Order's Wrath rolls 2d8; Twilight Shroud gives Half Cover", () => {
    const o = cleric('order', 17);
    expect(clericButtons(o, feat(o, "Order's Wrath"))).toEqual(expect.arrayContaining([{ kind: 'roll', dice: '2d8', label: 'ordersWrath' }]));
    const t = cleric('twilight', 17);
    expect(featureEffect(t, feat(t, 'Twilight Shroud'))?.notes).toContain('halfCover');
  });
});
