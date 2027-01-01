import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS } from '../../content';
import { applyBuild, buildLibrary, newBuild, refreshCharacter, type Build } from '../builder';
import { CONTENT_REVISION } from '../builder/apply';
import { atLevel, countFormula } from '../builder/resolve';
import { castWays } from '../casting';
import { addTurnItem, grappleDc, hideTurnItem, hitExtras, regainAmount, regainItemCharges, rollHitExtras, turnCandidates, turnPlan } from '../attacks';
import { newCharacter } from '../factory';
import { applyItems, FORM_ATTACK_PREFIX, stripItems, WEAPON_ATTACK_PREFIX } from '../items';
import { buildRuleSet, WILD_SHAPE_TEMP_ENDS } from '../modules';
import { featureCost, showsAsPool, spendFeature, spendFeatureWithSlot, spendPool } from '../resources';
import type { Attack, Character, Feature } from '../types';
import { revertShape, transform, wildShapeLimits } from '../wildShape';
import { deathSave, heal, hitDiceAvailable, hitDicePools, longRest, shortRest, spendHitDie, takeDamage } from '../vitals';
import { rollMode } from '../proficiency';

const lib = buildLibrary(BUILT_IN_PACKS);

function build(classId: string, level: number, subclassId?: string): Build {
  return {
    ...newBuild(),
    speciesId: 'human',
    size: 'medium',
    backgroundId: 'acolyte',
    base: { str: 8, dex: 14, con: 14, int: 16, wis: 16, cha: 16 },
    classes: [{ classId, level, subclassId }],
  };
}
const make = (b: Build): Character => refreshCharacter(applyBuild(newCharacter({ name: 'Test' }), b, lib), lib);
const feature = (c: Character, name: string): Feature => {
  const f = c.features.find((x) => x.name === name);
  if (!f) throw new Error(`no feature ${name}`);
  return f;
};

describe('level tables in feature dice', () => {
  it('picks the step the level has reached', () => {
    expect(atLevel('3=1d6,5=1d8,11=1d10,17=1d12', 3)).toBe('1d6');
    expect(atLevel('3=1d6,5=1d8,11=1d10,17=1d12', 10)).toBe('1d8');
    expect(atLevel('3=1d6,5=1d8,11=1d10,17=1d12', 20)).toBe('1d12');
  });
});

describe('Lay on Hands is a healing pool', () => {
  it('holds 5 × Paladin level points and heals only what is missing', () => {
    const pal = make(build('paladin', 4));
    const loh = feature(pal, 'Lay on Hands');
    expect(loh.uses).toMatchObject({ max: 20, used: 0, pool: 'heal' });
    expect(showsAsPool(loh)).toBe(true);
    const hurt = { ...pal, hp: { ...pal.hp, current: pal.hp.max - 6 } };
    const out = spendPool(hurt, loh.id, 10, true)!;
    expect(out.spent).toBe(6);
    expect(feature(out.character, 'Lay on Hands').uses!.used).toBe(6);
    expect(spendPool(pal, loh.id, 25)).toBeUndefined();
  });
});

describe('features that spend another feature', () => {
  it("Land's Aid spends a Wild Shape use", () => {
    const druid = make(build('druid', 3, 'land'));
    const aid = feature(druid, "Land's Aid");
    const cost = featureCost(druid, aid)!;
    expect(cost.owner.name).toBe('Wild Shape');
    expect(cost.amount).toBe(1);
    const after = spendFeature(druid, aid)!;
    expect(feature(after, 'Wild Shape').uses!.used).toBe(1);
    // Not enough left: nothing happens.
    const empty = { ...druid, features: druid.features.map((f) => (f.name === 'Wild Shape' ? { ...f, uses: { ...f.uses!, used: f.uses!.max } } : f)) };
    expect(spendFeature(empty, aid)).toBeUndefined();
    // Its dice grow with the level.
    expect(feature(make(build('druid', 10, 'land')), "Land's Aid").roll?.dice).toBe('3d6');
    // The same use also heals one creature: a second roll that grows with it.
    expect(feature(make(build('druid', 10, 'land')), "Land's Aid").roll?.also).toMatchObject({ dice: '3d6', kind: 'heal' });
    expect(feature(make(build('druid', 14, 'land')), "Land's Aid").roll?.also?.dice).toBe('4d6');
  });

  it('reads Focus and Channel Divinity costs from the text', () => {
    const c = {
      features: [
        { id: 'f', name: "Monk's Focus", source: '', description: '', uses: { max: 5, used: 0, recharge: 'short' as const } },
        { id: 'cd', name: 'Channel Divinity', source: '', description: '', uses: { max: 2, used: 0, recharge: 'short' as const } },
        { id: 's', name: 'Shadow Arts', source: '', description: 'You can spend 2 Focus Points to cast Darkness.' },
        { id: 'p', name: 'Preserve Life', source: '', description: 'As a Magic action, expend a use of your Channel Divinity to heal.' },
        { id: 'x', name: 'Watchful', source: '', description: 'When you use your Channel Divinity you also see invisible things.' },
      ],
    };
    expect(featureCost(c, c.features[2])).toMatchObject({ featureId: 'f', amount: 2 });
    expect(featureCost(c, c.features[3])).toMatchObject({ featureId: 'cd', amount: 1 });
    expect(featureCost(c, c.features[4])).toBeUndefined();
  });
});

describe('saved characters pick up content changes', () => {
  it('remakes builder features made from older content once', () => {
    const pal = applyBuild(newCharacter({ name: 'Old' }), build('paladin', 4), lib);
    const old: Character = {
      ...pal,
      contentRevision: undefined,
      features: pal.features.map((f) => (f.name === 'Lay on Hands' ? { ...f, uses: { max: 1, used: 0, recharge: 'long' } } : f)),
    };
    const now = refreshCharacter(old, lib);
    expect(now.contentRevision).toBe(CONTENT_REVISION);
    expect(feature(now, 'Lay on Hands').uses?.max).toBe(20);
  });
});

describe('Wild Shape uses the form on the sheet', () => {
  it("takes the Beast's AC, Speed, physical scores and attacks, and gives them back", () => {
    const druid = make(build('druid', 4));
    const bear = Object.values(lib.beasts).find((b) => b.cr <= 0.5 && b.actions.some((a) => a.toHit !== undefined) && !b.speed.fly)!;
    const shaped = refreshCharacter(transform(druid, bear, 'wildShape', wildShapeLimits(druid)), lib);
    expect(shaped.armorClass).toBe(bear.ac);
    expect(shaped.speed).toBe(bear.speed.walk);
    expect(shaped.abilities.str).toBe(bear.abilities.str);
    expect(shaped.abilities.wis).toBe(druid.abilities.wis);
    expect(shaped.attacks.some((a) => a.id.startsWith(FORM_ATTACK_PREFIX))).toBe(true);
    expect(shaped.attacks.some((a) => a.id.startsWith(WEAPON_ATTACK_PREFIX))).toBe(false);
    expect(shaped.hp.temp).toBe(4);

    const back = refreshCharacter(revertShape(shaped), lib);
    expect(back.armorClass).toBe(druid.armorClass);
    expect(back.abilities).toEqual(druid.abilities);
    expect(back.speed).toBe(druid.speed);
    expect(back.attacks.some((a) => a.id.startsWith(FORM_ATTACK_PREFIX))).toBe(false);
    // By the rules the Temporary Hit Points stay; the house rule takes what is left of them.
    expect(back.hp.temp).toBe(4);
    expect(revertShape({ ...shaped, hp: { ...shaped.hp, temp: 3 } }, true).hp.temp).toBe(0);
  });

  it('turns the house rule on per character or per campaign', () => {
    expect(buildRuleSet([]).wildShapeTempHpEnds).toBe(false);
    expect(buildRuleSet([WILD_SHAPE_TEMP_ENDS.id]).wildShapeTempHpEnds).toBe(true);
  });
});

describe('extra damage on a hit', () => {
  const weapon = (notes: string): Attack => ({ id: `${WEAPON_ATTACK_PREFIX}x`, name: 'Blade', bonus: '+5', damage: '1d8+3 Slashing', range: '5 ft', notes });

  it('offers Sneak Attack only with Finesse or ranged weapons', () => {
    const rogue = make(build('rogue', 5));
    expect(hitExtras(rogue, weapon('Finesse, Light')).map((x) => x.name)).toContain('Sneak Attack');
    expect(hitExtras(rogue, weapon('Ammunition (80/320)')).map((x) => x.name)).toContain('Sneak Attack');
    expect(hitExtras(rogue, weapon('Heavy, Two-Handed'))).toHaveLength(0);
    expect(hitExtras(rogue, weapon('Finesse'))[0].dice).toBe('3d6');
  });

  it('Psionic Strike spends a Psionic Energy Die', () => {
    const psi = make(build('fighter', 5, 'psi-warrior'));
    const [strike] = hitExtras(psi, weapon('Versatile (1d10)'));
    expect(strike.name).toBe('Psionic Strike');
    expect(strike.dice).toBe('1d8+3');
    expect(strike.spends).toBe(true);
    const out = rollHitExtras(psi, [strike], false, () => 0.5);
    expect(out.rolls[0].total).toBe(8);
    expect(feature(out.character, 'Psionic Power').uses!.used).toBe(1);
  });
});

describe('My turn at a glance can be changed', () => {
  it('takes a spell off, offers it on +, and puts it back', () => {
    const wiz = make(build('cleric', 3, 'life'));
    const before = turnPlan(wiz, 30).action;
    const spellRow = before.find((x) => x.kind === 'spell')!;
    expect(spellRow).toBeDefined();
    const hidden = hideTurnItem(wiz, 'action', spellRow);
    expect(turnPlan(hidden, 30).action.some((x) => x.id === spellRow.id)).toBe(false);
    // Still a spell of the character, so + offers it.
    expect(turnCandidates(hidden, 'action').some((x) => x.id === spellRow.id)).toBe(true);
    const back = addTurnItem(hidden, 'action', spellRow);
    expect(turnPlan(back, 30).action.some((x) => x.id === spellRow.id)).toBe(true);
    // A row can also go to another section, and come off it again.
    const moved = addTurnItem(wiz, 'bonus', spellRow);
    expect(turnPlan(moved, 30).bonus.some((x) => x.id === spellRow.id)).toBe(true);
    expect(turnPlan(hideTurnItem(moved, 'bonus', spellRow), 30).bonus.some((x) => x.id === spellRow.id)).toBe(false);
  });
});

describe('costs the text rules out', () => {
  it('"instead of expending" spends nothing', () => {
    const c = {
      features: [
        { id: 'cs', name: 'Combat Superiority', source: '', description: '', uses: { max: 4, used: 0, recharge: 'short' as const } },
        { id: 'r', name: 'Relentless', source: '', description: 'Once per turn you can roll 1d8 instead of expending a Superiority Die.' },
        { id: 'e', name: 'Eventide', source: '', description: 'You can expending a Superiority Die to do it.' },
      ],
    };
    expect(featureCost(c, c.features[1])).toBeUndefined();
    expect(featureCost(c, c.features[2])).toMatchObject({ featureId: 'cs' });
  });
});

describe('Short Rest refills (2024)', () => {
  it('Channel Divinity gives back one use; Bardic Inspiration all of them from level 5', () => {
    const cleric = make(build('cleric', 6));
    const spent = { ...cleric, features: cleric.features.map((f) => (f.name === 'Channel Divinity' && f.uses ? { ...f, uses: { ...f.uses, used: 3 } } : f)) };
    expect(feature(shortRest(spent).character, 'Channel Divinity').uses?.used).toBe(2);

    expect(feature(make(build('bard', 4)), 'Bardic Inspiration').uses?.recharge).toBe('long');
    expect(feature(make(build('bard', 5)), 'Bardic Inspiration').uses?.recharge).toBe('short');
  });
});

describe('spells that add damage on a hit', () => {
  it("Hex adds 1d6 Necrotic while you concentrate on it; the Ranger's own line replaces Hunter's Mark", () => {
    const attack: Attack = { id: 'x', name: 'Dagger', bonus: '+5', damage: '1d4+3', range: '5 ft.', notes: '' };
    const base = newCharacter({ name: 'W' });
    const hexed: Character = {
      ...base,
      spells: [{ id: 's1', name: 'Hex', spellId: 'hex', level: 1, prepared: true, notes: '', concentration: true }],
      concentration: { spellId: 's1', name: 'Hex' },
    };
    expect(hitExtras(hexed, attack).map((x) => `${x.name} ${x.dice} ${x.label}`)).toEqual(['Hex 1d6 Necrotic']);
    expect(hitExtras(base, attack)).toEqual([]);

    const ranger = make(build('ranger', 2));
    const marked: Character = { ...ranger, concentration: { spellId: 'item:i:hunters-mark', name: "Hunter's Mark" } };
    expect(hitExtras(marked, attack).filter((x) => x.name.startsWith("Hunter's Mark"))).toHaveLength(1);
  });
});

describe('2024 options, feats and costs that act like abilities', () => {
  it('a picked Metamagic option spends Sorcery Points itself (no separate copy)', () => {
    const b = { ...build('sorcerer', 3), choices: { 'c:sorcerer/metamagic/metamagic': ['quickened-spell', 'careful-spell'] } };
    const sorc = make(b);
    const quick = sorc.features.find((f) => f.name.endsWith('Quickened Spell'))!;
    expect(featureCost(sorc, quick)).toMatchObject({ amount: 2 });
    expect(featureCost(sorc, quick)?.owner.name).toBe('Font of Magic');
    expect(sorc.features.filter((f) => f.name.includes('Quickened Spell'))).toHaveLength(1);
  });

  it('Patient Defense can be used free or for a Focus Point; Wild Companion can take a spell slot', () => {
    const monk = make(build('monk', 2));
    expect(featureCost(monk, feature(monk, 'Patient Defense'))).toMatchObject({ amount: 1, optional: true });
    const druid = make(build('druid', 2));
    const wc = feature(druid, 'Wild Companion');
    expect(featureCost(druid, wc)?.orSlot).toBe(1);
    const paid = spendFeatureWithSlot(druid, wc)!;
    expect(paid.slotsUsed[0]).toBe(1);
  });

  it('use counts can be a formula (Arcane Ward: twice the Wizard level + INT)', () => {
    expect(countFormula('2*level+int', { level: 3, pb: 2, abilities: { str: 10, dex: 10, con: 10, int: 16, wis: 10, cha: 10 } })).toBe(9);
    expect(countFormula('pb-1', { level: 1, pb: 3, abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } })).toBe(2);
    const abj = make(build('wizard', 3, 'abjurer'));
    expect(feature(abj, 'Arcane Ward').uses).toMatchObject({ max: 9, pool: 'points' });
  });
});

describe('2024 rules fixes', () => {
  const rules = buildRuleSet([]);

  it('Frightened gives Disadvantage on checks and attacks, not saves', () => {
    const c = { ...newCharacter({ name: 'F' }), conditions: ['frightened' as const] };
    expect(rollMode(c, 'attack').mode).toBe('disadvantage');
    expect(rollMode(c, 'check').mode).toBe('disadvantage');
    expect(rollMode(c, 'save', 'wis').mode).toBe('normal');
  });

  it('a multiclass character has a Hit Dice pool per die size', () => {
    const b: Build = { ...build('fighter', 1), classes: [{ classId: 'fighter', level: 1 }, { classId: 'wizard', level: 5 }] };
    const c = { ...make({ ...b, base: { str: 13, dex: 14, con: 14, int: 16, wis: 10, cha: 8 } }), hp: { current: 1, max: 40, temp: 0 } };
    expect(hitDicePools(c).map((p) => `${p.count}d${p.die}`)).toEqual(['1d10', '5d6']);
    const after = spendHitDie(c, 4, rules, 6)!.character;
    expect(hitDicePools(after).map((p) => p.spent)).toEqual([0, 1]);
    expect(hitDiceAvailable(after)).toBe(5);
    const rested = longRest(after, rules, { place: 'standard' });
    if (rested.ok) expect(hitDiceAvailable(rested.result.character)).toBe(6);
  });

  it('death saves count bonuses and penalties, but a natural 1 still fails twice', () => {
    const dying = { ...newCharacter({ name: 'D' }), hp: { current: 0, max: 10, temp: 0 } };
    expect(deathSave(dying, 8, rules, 11).character.deathSaves.successes).toBe(1);
    expect(deathSave(dying, 11, rules, 9).character.deathSaves.failures).toBe(1);
    expect(deathSave(dying, 1, rules, 12).character.deathSaves.failures).toBe(2);
  });

  it('Spell Mastery spells cast without a slot; Signature Spells once per Short Rest', () => {
    // Both come from the spellbook; Spell Mastery needs a casting time of an action (not Shield, a Reaction).
    const book = ['magic-missile', 'shield', 'fireball', 'counterspell'];
    const b = { ...build('wizard', 20), choices: { 'c:wizard/spellbook': book, 'c:wizard/spell-mastery/level-1': ['magic-missile'], 'c:wizard/signature-spells/spells': ['fireball', 'counterspell'] } };
    const w = make(b);
    expect(w.spells.find((s) => s.spellId === 'magic-missile')?.cast).toMatchObject({ mode: 'atWill' });
    const shielded = make({ ...b, choices: { ...b.choices, 'c:wizard/spell-mastery/level-1': ['shield'] } });
    expect(shielded.spells.find((s) => s.spellId === 'shield')?.cast?.mode).not.toBe('atWill');
    const notInBook = make({ ...b, choices: { ...b.choices, 'c:wizard/signature-spells/spells': ['lightning-bolt'] } });
    expect(notInBook.spells.find((s) => s.spellId === 'lightning-bolt')).toBeUndefined();
    expect(w.spells.find((s) => s.spellId === 'fireball')?.cast).toMatchObject({ mode: 'free', free: { max: 1, recharge: 'short' } });
  });
});

describe('magic item charges', () => {
  it('refill by their regain dice at dawn, not on a Short Rest or by the Long Rest step itself', () => {
    const wand = Object.values(lib.items).find((x) => x.charges?.regain && x.charges.regain !== 'all' && (x.charges.recharge ?? 'dawn') === 'dawn')!;
    const inv = [{ id: 'w', name: wand.name, itemId: wand.id, quantity: 1, equipped: true, chargesUsed: wand.charges!.max }] as Character['inventory'];
    expect(regainItemCharges(lib, inv, 'short').regained).toEqual([]);
    // A Long Rest brings its dawn through dawnTick (rules/dawn.ts), so the rest step alone leaves dawn items.
    expect(regainItemCharges(lib, inv, 'long').regained).toEqual([]);
    const r = regainItemCharges(lib, inv, 'dawn', () => 0.999);
    expect(r.regained[0].amount).toBeGreaterThan(0);
    expect(r.inventory[0].chargesUsed).toBeLessThan(wand.charges!.max);
  });

  it('charges that never come back stay spent (Ring of Three Wishes)', () => {
    const inv = [{ id: 'r', name: 'Ring', itemId: 'ring-of-three-wishes', quantity: 1, equipped: true, chargesUsed: 2 }] as Character['inventory'];
    for (const on of ['short', 'long', 'dawn'] as const) expect(regainItemCharges(lib, inv, on).inventory[0].chargesUsed).toBe(2);
  });

  it('a regain written in words never crashes a rest', () => {
    expect(regainAmount('1d4 at midnight', 4, () => 0.999)).toBe(4);
    expect(regainAmount('all, 24 hours after the last is spent', 3)).toBe(3);
    expect(regainAmount('none (found with 1d4 − 1)', 3)).toBe(0);
    expect(regainAmount('1d6 + 1', 10, () => 0)).toBe(2);
    expect(regainAmount('2d8+4; 1d6', 30, () => 0)).toBe(6);
    expect(regainAmount('', 3)).toBe(0);
  });
});

describe('0 Hit Points', () => {
  it('knocks you Unconscious, and healing wakes you', () => {
    const c = { ...newCharacter({ name: 'U' }), hp: { current: 5, max: 10, temp: 0 } };
    const down = takeDamage(c, 7).character;
    expect(down.conditions).toContain('unconscious');
    expect(heal(down, 3, buildRuleSet([])).character.conditions).not.toContain('unconscious');
  });
});

describe('condition rules the sheet mentions', () => {
  it('Grappled notes attacks, Blinded and Deafened note checks; Petrified resists all damage', () => {
    const c = { ...newCharacter({ name: 'G' }), conditions: ['grappled' as const, 'blinded' as const] };
    expect(rollMode(c, 'attack').conditionNotes).toEqual(['grappledAttack']);
    expect(rollMode(c, 'check').conditionNotes).toEqual(['blindedCheck']);
    const stone = applyItems({ ...newCharacter({ name: 'P' }), conditions: ['petrified' as const] }, lib);
    expect(stone.defenses.resistances).toContain('fire');
    expect(stripItems(stone).defenses.resistances).toEqual([]);
  });
});

describe('Human Resourceful', () => {
  it('gives Heroic Inspiration after a Long Rest', () => {
    const human = { ...make(build('fighter', 1)), heroicInspiration: false };
    const r = longRest(human, buildRuleSet([]), { place: 'standard' });
    expect(r.ok && r.result.character.heroicInspiration).toBe(true);
  });
});

describe('ritual casting (2024)', () => {
  it('needs the spell prepared, except a Wizard with Ritual Adept', () => {
    const base = newCharacter({ name: 'R' });
    const spell = { id: 's', name: 'Detect Magic', spellId: 'detect-magic', level: 1, ritual: true, prepared: false, notes: '', classId: 'wizard' } as Character['spells'][number];
    expect(castWays(base, spell).some((w) => w.kind === 'ritual')).toBe(false);
    expect(castWays(base, { ...spell, prepared: true }).some((w) => w.kind === 'ritual')).toBe(true);
    const wiz = make(build('wizard', 1));
    expect(castWays(wiz, spell).some((w) => w.kind === 'ritual')).toBe(true);
  });
});

describe('Grapple and Shove (2024)', () => {
  it('DC 8 + STR modifier + Proficiency Bonus', () => {
    const c = newCharacter({ name: 'G', level: 5, abilities: { str: 16, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } });
    expect(grappleDc(c)).toBe(14);
  });
});
