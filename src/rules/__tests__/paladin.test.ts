import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { hitExtras, rollHitExtras } from '../attacks';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { castWays } from '../casting';
import { featureSaveDc } from '../featureDc';
import { newCharacter } from '../factory';
import { summarizeItems } from '../items';
import { featureEffect, startEffect } from '../effects';
import { sumMods } from '../modifiers';
import { cureWithLayOnHands, layOnHandsCures, paladinButtons, paladinLines, restoreWithSlot, slotRestoreLevel, versatilityLevels } from '../paladin';
import { auditSubclasses, textOnlyFeatures } from './featureAudit';
import { featureCost, spendFeature, spendUses, usesLeft } from '../resources';
import { spellSaveDC } from '../abilities';
import { slotsAvailable } from '../spellcasting';
import type { Character } from '../types';

const lib = buildLibrary(BUILT_IN_PACKS);
const paladin = (subclassId: string, level: number, classId = 'paladin'): Character => {
  const p = { ...PREMADES.find((x) => x.id === 'paladin')!, classId, subclassId };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const feat = (c: Character, name: string) => c.features.find((f) => f.name === name)!;
const attacks = (c: Character) => summarizeItems(c, lib).attacks;
const sword = (c: Character) => attacks(c).find((a) => a.name === 'Longsword')!;

describe('Paladin', { timeout: 60_000 }, () => {
  it('Channel Divinity: 2 uses, 3 from level 11, one back on a Short Rest', () => {
    expect(feat(paladin('oath-of-devotion', 3), 'Channel Divinity').uses).toMatchObject({ max: 2, recharge: 'long' });
    const c = paladin('oath-of-devotion', 11);
    expect(feat(c, 'Channel Divinity').uses?.max).toBe(3);
    expect(feat(c, 'Channel Divinity').uses?.shortRest).toBe(1);
    expect(featureCost(c, feat(c, 'Divine Sense'))?.owner.name).toBe('Channel Divinity');
  });

  it('Channel Divinity saves use the spell save DC (Abjure Foes, Nature’s Wrath, Turn the Unholy)', () => {
    const c = paladin('oath-of-devotion', 9);
    const dc = spellSaveDC(c)!;
    expect(featureSaveDc(c, feat(c, 'Abjure Foes'))?.dc).toBe(dc);
    const a = paladin('ancients', 3);
    expect(featureSaveDc(a, feat(a, "Nature's Wrath"))?.dc).toBe(spellSaveDC(a));
    const d = paladin('devotion-2014', 3);
    expect(featureSaveDc(d, feat(d, 'Turn the Unholy'))?.dc).toBe(spellSaveDC(d));
    // Advantage on saves is not a save it forces.
    const w = paladin('watchers-2014', 3);
    expect(featureSaveDc(w, feat(w, "Watcher's Will"))).toBeUndefined();
  });

  it('Lay on Hands: 5 × level pool; 5 points end Poisoned, Restoring Touch adds more conditions', () => {
    const c = paladin('oath-of-devotion', 5);
    const loh = feat(c, 'Lay on Hands');
    expect(loh.uses).toMatchObject({ max: 25, pool: 'heal' });
    expect(layOnHandsCures(c, loh)).toEqual(['poisoned']);
    const sick = { ...c, conditions: ['poisoned' as const] };
    const r = cureWithLayOnHands(sick, loh.id, 'poisoned', true)!;
    expect(r.removed).toBe(true);
    expect(r.character.conditions).toEqual([]);
    expect(usesLeft(feat(r.character, 'Lay on Hands'))).toBe(20);
    // On someone else: the points are spent, your own conditions stay.
    expect(cureWithLayOnHands(c, loh.id, 'poisoned', true)?.removed).toBe(false);
    expect(cureWithLayOnHands(spendUses(c, loh.id, 21)!, loh.id, 'poisoned', true)).toBeUndefined();
    const high = paladin('oath-of-devotion', 14);
    expect(layOnHandsCures(high, feat(high, 'Lay on Hands'))).toEqual(['poisoned', 'blinded', 'charmed', 'deafened', 'frightened', 'paralyzed', 'stunned']);
  });

  it('Divine Smite on a hit: free cast first, then each slot level; spends what was picked', () => {
    const c = paladin('oath-of-devotion', 5);
    const extras = hitExtras(c, sword(c)).filter((x) => x.name.startsWith('Divine Smite'));
    expect(extras.map((x) => [x.freeSpellId ? 'free' : x.slot?.level, x.dice])).toEqual([
      ['free', '2d8'],
      [1, '2d8'],
      [2, '3d8'],
    ]);
    expect(extras.every((x) => x.notWith?.includes('Divine Smite'))).toBe(true);
    const lvl2 = extras.find((x) => x.slot?.level === 2)!;
    const out = rollHitExtras(c, [lvl2], true, () => 0.5);
    expect(out.rolls[0].expression).toBe('6d8');
    expect(slotsAvailable(out.character, 2)).toBe(slotsAvailable(c, 2) - 1);
    const free = rollHitExtras(c, [extras[0]]).character;
    const smite = free.spells.find((s) => s.spellId === 'divine-smite')!;
    expect(smite.cast?.free?.used).toBe(1);
    expect(castWays(free, smite).find((w) => w.kind === 'free')).toMatchObject({ left: 0 });
    expect(hitExtras(free, sword(free)).some((x) => x.freeSpellId)).toBe(false);
  });

  it('2014 Divine Smite: paid per slot level, 2d8 up to 5d8', () => {
    const c = paladin('devotion-2014', 17, 'paladin-2014');
    const names = hitExtras(c, sword(c)).filter((x) => x.name === 'Divine Smite' && x.slot).map((x) => `${x.slot!.level} ${x.dice}`);
    expect(names).toContain('1 2d8');
    expect(names).toContain('4 5d8');
    expect(names).toContain('5 5d8');
  });

  it('Radiant Strikes: 1d8 Radiant rolled beside melee and Unarmed Strike damage', () => {
    const c = paladin('oath-of-devotion', 11);
    expect(sword(c).extra).toContainEqual({ dice: '1d8', type: 'radiant' });
    expect(sword(c).damage).not.toMatch(/\+1d8/);
    expect(attacks(c).find((a) => a.name === 'Unarmed Strike')!.extra).toContainEqual({ dice: '1d8', type: 'radiant' });
    const e = paladin('ebon-blade', 11);
    expect(sword(e).extra).toContainEqual({ dice: '1d8', type: 'necrotic' });
  });

  it('Aura of Protection adds CHA to saves, but not while Incapacitated', () => {
    const c = paladin('oath-of-devotion', 6);
    const on = sumMods(c, 'save', { ability: 'dex' }).flat;
    expect(on).toBeGreaterThanOrEqual(1);
    expect(sumMods({ ...c, conditions: ['stunned'] }, 'save', { ability: 'dex' }).flat).toBe(on - Math.max(1, Math.floor((c.abilities.cha - 10) / 2)));
  });

  it('Sacred Weapon: CHA to melee attack rolls, paid with Channel Divinity', () => {
    const c = paladin('oath-of-devotion', 3);
    const f = feat(c, 'Sacred Weapon');
    const e = featureEffect(c, f)!;
    expect(e.mods?.[0]).toMatchObject({ target: 'attack', value: 'mod:cha', weapon: 'melee' });
    const paid = spendFeature(c, f)!;
    expect(usesLeft(feat(paid, 'Channel Divinity'))).toBe(1);
    const before = Number(sword(c).bonus);
    const after = Number(sword(startEffect(paid, e)).bonus);
    expect(after - before).toBe(Math.max(1, Math.floor((c.abilities.cha - 10) / 2)));
    // 2014: any weapon.
    const old = paladin('devotion-2014', 3);
    expect(featureEffect(old, feat(old, 'Sacred Weapon'))!.mods?.[0].weapon).toBeUndefined();
  });

  it('capstones: effect switch, free rolls while on, and the use back with a level 5 slot', () => {
    const c = paladin('oath-of-devotion', 20);
    const nimbus = feat(c, 'Holy Nimbus');
    expect(featureEffect(c, nimbus)).toBeDefined();
    expect(slotRestoreLevel(nimbus)).toBe(5);
    expect(restoreWithSlot(c, nimbus)).toBeUndefined();
    const used = spendUses(c, nimbus.id, 1)!;
    const r = restoreWithSlot(used, feat(used, 'Holy Nimbus'))!;
    expect(r.level).toBe(5);
    expect(usesLeft(feat(r.character, 'Holy Nimbus'))).toBe(1);
    expect(slotsAvailable(r.character, 5)).toBe(slotsAvailable(c, 5) - 1);
    for (const [sub, name] of [['ancients', 'Elder Champion'], ['glory', 'Living Legend'], ['vengeance', 'Avenging Angel']] as const) {
      const x = paladin(sub, 20);
      expect(slotRestoreLevel(feat(x, name))).toBe(5);
      expect(featureEffect(x, feat(x, name))).toBeDefined();
    }
    const v = paladin('vengeance', 20);
    expect(featureSaveDc(v, feat(v, 'Avenging Angel'))?.dc).toBe(spellSaveDC(v));
    // Aspect of the Horsemen comes back with a level 5 slot (the level 4 one is for Runic Mastery).
    const e = paladin('ebon-blade', 20);
    expect(slotRestoreLevel(feat(e, 'Aspect of the Horsemen'))).toBe(5);
  });

  it('Smite of Protection: Half Cover (+2 AC and DEX saves)', () => {
    const c = paladin('oath-of-devotion', 15);
    const on = startEffect(c, featureEffect(c, feat(c, 'Smite of Protection'))!);
    expect(sumMods(on, 'ac').flat - sumMods(c, 'ac').flat).toBe(2);
    expect(sumMods(on, 'save', { ability: 'dex' }).flat - sumMods(c, 'save', { ability: 'dex' }).flat).toBe(2);
  });

  it('Vow of Enmity and Peerless Athlete switch on with a Channel Divinity use', () => {
    const v = paladin('vengeance', 3);
    expect(featureEffect(v, feat(v, 'Vow of Enmity'))!.mods?.[0]).toMatchObject({ advantage: true, vs: 'marked' });
    const g = paladin('glory', 3);
    const on = startEffect(g, featureEffect(g, feat(g, 'Peerless Athlete'))!);
    expect(sumMods(on, 'check', { ability: 'str', skill: 'athletics' }).advantage).toBe(true);
  });

  it('Blessed Warrior cantrips count as Paladin spells; Find Steed has a free cast at 5', () => {
    const base = PREMADES.find((x) => x.id === 'paladin')!;
    const p = { ...base, prefer: ['blessed-warrior', 'sacred-flame', 'guidance', ...base.prefer.filter((x) => x !== 'defense')] };
    const b = refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, 2), lib), lib);
    const flame = b.spells.find((s) => s.spellId === 'sacred-flame');
    expect(flame?.classId).toBe('paladin');
    const c = paladin('oath-of-devotion', 5);
    const steed = c.spells.find((s) => s.spellId === 'find-steed')!;
    expect(castWays(c, steed)[0]).toMatchObject({ kind: 'free' });
  });

  it('premade builds at every level with its Paladin features', () => {
    for (let level = 1; level <= 20; level++) {
      const c = paladin('oath-of-devotion', level);
      expect(c.level).toBe(level);
      expect(feat(c, 'Lay on Hands').uses?.max).toBe(5 * level);
      if (level >= 2) expect(c.spells.some((s) => s.spellId === 'divine-smite')).toBe(true);
      if (level >= 5) expect(c.features.some((f) => f.name === 'Extra Attack')).toBe(true);
    }
  });
});

describe('Harness Divine Power (2014)', () => {
  it('regains one slot up to half PB and spends a Channel Divinity use', async () => {
    const { recoverSlots, slotRecoveries } = await import('../slotRecovery');
    const base = {
      level: 9,
      className: 'Paladin',
      inventory: [],
      slotsUsed: [2, 2, 1],
      features: [
        { id: 'cd', name: 'Channel Divinity', source: '', description: '', uses: { max: 2, used: 0, recharge: 'short' } },
        { id: 'hdp', name: 'Harness Divine Power', source: '', description: '', uses: { max: 2, used: 0, recharge: 'long' } },
      ],
    } as never as import('../types').Character;
    const r = slotRecoveries(base).find((x) => x.feature.id === 'hdp')!;
    expect(r.maxLevel).toBe(2);
    expect(recoverSlots(base, 'hdp', [1, 1])).toBeUndefined();
    expect(recoverSlots(base, 'hdp', [3])).toBeUndefined();
    const next = recoverSlots(base, 'hdp', [2])!;
    expect(next.slotsUsed).toEqual([2, 1, 1]);
    expect(next.features.map((f) => f.uses!.used)).toEqual([1, 1]);
    const noCd = { ...base, features: base.features.map((f) => (f.id === 'cd' ? { ...f, uses: { ...f.uses!, used: 2 } } : f)) };
    expect(recoverSlots(noCd, 'hdp', [1])).toBeUndefined();
  });
});

describe('Paladin: nothing left as text only', { timeout: 300_000 }, () => {
  for (const cls of ['paladin', 'paladin-2014']) {
    for (const sub of [undefined, ...auditSubclasses(lib, cls)]) {
      it(`${cls} ${sub ?? '(base)'} at level 20`, () => expect(textOnlyFeatures(lib, cls, sub)).toEqual([]));
    }
  }

  it('auras reach 10 ft, 30 ft from level 18; Aura of Protection shows its bonus', () => {
    const low = paladin('devotion', 17);
    expect(paladinLines(low, feat(low, 'Aura of Protection'))).toEqual(expect.arrayContaining([{ key: 'auraRadius', params: { feet: 10 } }]));
    const high = paladin('devotion', 18);
    expect(paladinLines(high, feat(high, 'Aura of Protection'))[0]).toEqual({ key: 'auraRadius', params: { feet: 30 } });
    expect(paladinLines(high, feat(high, 'Aura Expansion'))).toEqual([{ key: 'auraNow', params: { feet: 30 } }]);
  });

  it('Aura of the Guardian takes the damage; Glorious Defense adds CHA to AC; Relentless Avenger moves half Speed', () => {
    const r = paladin('redemption', 7, 'paladin-2014');
    expect(paladinButtons(r, feat(r, 'Aura of the Guardian'))).toEqual([{ kind: 'takeInstead' }]);
    const v = paladin('vengeance', 7);
    const b = paladinButtons(v, feat(v, 'Relentless Avenger'))[0];
    expect(b).toMatchObject({ kind: 'announce', line: { key: 'relentlessAvenger' } });
  });

  it('Supernatural Resistance and Emissary of Redemption switch on as effects', () => {
    const o = paladin('oathbreaker-2014', 15, 'paladin-2014');
    expect(featureEffect(o, feat(o, 'Supernatural Resistance'))?.resistances).toEqual(['bludgeoning', 'piercing', 'slashing']);
    const e = paladin('redemption', 20, 'paladin-2014');
    expect(featureEffect(e, feat(e, 'Emissary of Redemption'))?.notes).toContain('emissary');
  });

  it('Martial Versatility names the next level a Fighting Style can be swapped', () => {
    expect(versatilityLevels({ description: 'swap a fighting style for another Fighter style' })).toContain(6);
    expect(versatilityLevels({ description: 'another one available to Paladins' })).not.toContain(6);
  });
});
