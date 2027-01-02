import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { damageTypeChoices } from '../attacks';
import { applyBuild, buildLibrary, newBuild, type Build } from '../builder';
import { damageReactions } from '../damageReactions';
import { featureEffect } from '../effects';
import { newCharacter } from '../factory';
import { WEAPON_ATTACK_PREFIX } from '../items';
import { martialLines } from '../martial';
import { markNotes } from '../ranger';
import type { Character } from '../types';
import { auditSubclasses, textOnlyFeatures } from './featureAudit';

const lib = buildLibrary(BUILT_IN_PACKS);

const build = (classId: string, level: number, subclassId?: string): Character => {
  const b: Build = {
    ...newBuild(),
    speciesId: 'human',
    size: 'medium',
    backgroundId: 'sage',
    bgBonus: { wis: 2, con: 1 },
    base: { str: 15, dex: 12, con: 14, int: 10, wis: 15, cha: 14 },
    classes: [{ classId, level, ...(subclassId ? { subclassId } : {}) }],
  };
  return applyBuild(newCharacter({ name: 'Martial' }), b, lib);
};
const feat = (c: Character, name: string) => {
  const f = c.features.find((x) => x.name === name);
  if (!f) throw new Error(`no feature ${name}: ${c.features.map((x) => x.name).join(', ')}`);
  return f;
};

for (const [label, classes] of [
  ['Fighter', ['fighter', 'fighter-2014']],
  ['Warlock', ['warlock', 'warlock-2014']],
  ['Barbarian', ['barbarian', 'barbarian-2014']],
  ['Ranger', ['ranger', 'ranger-2014']],
] as const) {
  describe(`${label}: every feature does something (audit)`, { timeout: 300_000 }, () => {
    for (const cls of classes) {
      for (const sub of [undefined, ...auditSubclasses(lib, cls)]) {
        it(`${cls} ${sub ?? '(base)'} at level 20`, () => expect(textOnlyFeatures(lib, cls, sub)).toEqual([]));
      }
    }
  });
}

describe('Fighter, Warlock, Barbarian and Ranger leftovers', () => {
  it('Improved and Ultimate Combat Superiority show the Superiority Die of their level', () => {
    const c10 = build('fighter', 10, 'battle-master');
    expect(martialLines(c10, feat(c10, 'Improved Combat Superiority'))).toEqual([{ key: 'dieNow', params: { name: 'Combat Superiority', dice: '1d10' } }]);
    const c18 = build('fighter', 18, 'battle-master');
    expect(martialLines(c18, feat(c18, 'Ultimate Combat Superiority'))[0].params?.dice).toBe('1d12');
  });

  it('Eldritch Strike shows the spell save DC; Manifest Echo the echo AC', () => {
    const ek = build('fighter', 10, 'eldritch-knight');
    // 8 + PB 4 + INT 0
    expect(martialLines(ek, feat(ek, 'Eldritch Strike'))[0].params).toEqual({ dc: 12 });
    const echo = build('fighter', 5, 'echo-knight');
    expect(martialLines(echo, feat(echo, 'Manifest Echo'))[0]).toMatchObject({ params: { ac: 17 }, use: true });
  });

  it('Hell Knight: hellfire damage types on weapon rows, a resistance to pick, the bargain roll', () => {
    const c = build('fighter', 18, 'hell-knight');
    expect(damageTypeChoices(c, { id: `${WEAPON_ATTACK_PREFIX}x`, damage: '1d8+2 Slashing' })).toEqual(['Cold', 'Fire', 'Necrotic']);
    expect(damageTypeChoices(c, { id: `${WEAPON_ATTACK_PREFIX}y`, damage: '1d8+2 Fire' })).toEqual(['Cold', 'Necrotic']);
    expect(featureEffect(c, feat(c, 'Infernal Equipment'))?.pickResistance).toEqual(['cold', 'fire', 'necrotic']);
    expect(martialLines(c, feat(c, 'Infernal Bargain'))[0].dice).toBe('3d6+18');
    expect(martialLines(c, feat(c, "Devil's Misfortune"))[0]).toMatchObject({ dice: '1d6', use: true });
  });

  it("Knight's Defender's Blade and the second Magic Arrow are effects", () => {
    const k = build('fighter', 18, 'knight-ua2014');
    expect(featureEffect(k, feat(k, "Defender's Blade"))?.mods).toEqual([{ target: 'ac', value: 1, when: 'armor' }]);
    const a = build('fighter', 3, 'arcane-archer-v2-ua2014');
    expect(featureEffect(a, feat(a, 'Magic Arrow'))?.mods).toHaveLength(2);
    const a2014 = build('fighter', 7, 'arcane-archer-2014');
    expect(featureEffect(a2014, feat(a2014, 'Magic Arrow'))).toBeUndefined();
  });

  it('Vestige Power resists the vestige damage type; the raven adds CHA to Perception', () => {
    const v = build('warlock', 6, 'vestige');
    expect(featureEffect(v, feat(v, 'Vestige Power'))?.resistances).toEqual(['radiant']);
    const r = build('warlock', 6, 'raven-queen-ua2014');
    expect(featureEffect(r, feat(r, 'Sentinel Raven'))?.mods).toEqual([{ target: 'check', value: 'mod:cha', skill: 'perception' }]);
    expect(featureEffect(r, feat(r, 'Soul of the Raven'))?.size).toBe('Tiny');
  });

  it('Guardian Grasp halves damage in the damage box; Celestial Resistance shows its rest Temporary HP', () => {
    const l = build('warlock', 6, 'lurker-in-the-deep-ua2014');
    expect(damageReactions(l).find((x) => x.name === 'Guardian Grasp')?.kind).toBe('halve');
    const c = build('warlock', 10, 'celestial-2014');
    // Warlock 10 + CHA 2; allies 5 + 2.
    expect(martialLines(c, feat(c, 'Celestial Resistance'))[0].params).toEqual({ self: 12, allies: 7 });
  });

  it('Unstable Backlash rerolls the Wild Surge; Magic Reserves rolls its die', () => {
    const w = build('barbarian', 10, 'wild-magic-barbarian');
    expect(martialLines(w, feat(w, 'Unstable Backlash'))[0].surge).toBe(true);
    const s = build('barbarian', 14, 'path-of-the-wild-soul-ua2014');
    expect(martialLines(s, feat(s, 'Magic Reserves'))[0].dice).toBe('1d6');
  });

  it('Precise Hunter adds its note to Hunter’s Mark; Mighty Swarm shows the 1d8', () => {
    const r = build('ranger', 17);
    expect(markNotes(r)).toContain('preciseHunter');
    const s = build('ranger', 11, 'swarmkeeper');
    expect(martialLines(s, feat(s, 'Mighty Swarm'))[0].params).toEqual({ name: 'Gathered Swarm', dice: '1d8' });
  });

  it("The 2014 Ranger's Land's Stride and the Scout's Natural Explorer get their lines", () => {
    const r = build('ranger-2014', 8);
    expect(martialLines(r, feat(r, "Land's Stride"))).toEqual([{ key: 'landsStride' }]);
    const s = build('fighter', 3, 'scout-ua2014');
    expect(martialLines(s, feat(s, 'Natural Explorer'))).toEqual([{ key: 'naturalExplorer' }]);
  });
});
