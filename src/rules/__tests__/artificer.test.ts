import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../builder';
import { hitExtras } from '../attacks';
import { artificerConstruct, artificerConstructs, suggestedCompanions } from '../companions';
import { abilityModifier } from '../abilities';
import { featureFoci, focusClasses } from '../components';
import { itemFromDef, summarizeItems } from '../items';
import { newCharacter } from '../factory';
import type { Character, Feature } from '../types';
import { buildRuleSet } from '../modules';
import { longRest } from '../vitals';
import { slotsAvailable } from '../spellcasting';
import { spellNumbers } from '../spellMath';
import {
  arcaneFirearmActive,
  chargeItem,
  cheatDeath,
  drainItem,
  knownPlans,
  orphanedReplicas,
  replicateCap,
  replicatedItems,
  replicateItem,
  replicateProblem,
  setArcaneFirearm,
  transmuteItem,
  tinkerGear,
  TINKER_GEAR,
  tinkerGearDef,
  replicatePerRest,
} from '../replicate';
import { castStoredSpell, storableSpells, storeSpell, storedSpell, storedSpellNumbers } from '../spellStoring';

const lib = buildLibrary(BUILT_IN_PACKS);
const artificer = (subclassId: string, level: number): Character => {
  const p = { ...PREMADES.find((x) => x.id === 'artificer')!, subclassId };
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
};
const spell = (c: Character, id: string) => c.spells.find((s) => s.spellId === id);
const feat = (text: string): Feature => ({ id: 'f', name: 'F', source: 'x', description: text }) as Feature;

describe('Artificer', { timeout: 60_000 }, () => {
  it("any Artisan's Tools or Thieves' Tools are an Artificer focus", () => {
    const smith = Object.values(lib.items).find((d) => /^Smith's Tools/.test(d.name))!;
    expect(focusClasses(itemFromDef(smith), smith)).toEqual(['artificer']);
    const thieves = Object.values(lib.items).find((d) => /^Thieves' Tools/.test(d.name))!;
    expect(focusClasses(itemFromDef(thieves), thieves)).toEqual(['artificer']);
  });

  it('feature foci: only features that make a weapon or armor a focus count', () => {
    expect(featureFoci([feat('You can store a spell in a Simple or Martial weapon or a Spellcasting Focus you touch.')]).weapon).toHaveLength(0);
    expect(featureFoci([feat('You can use a weapon as a Spellcasting Focus for your Artificer spells.')]).weapon).toHaveLength(1);
    expect(featureFoci([feat('The armor works as a Spellcasting Focus for your Artificer spells.')]).armor).toHaveLength(1);
  });

  it('Flash of Genius regains one use on a Short Rest only from level 14, all of them from 20', () => {
    const uses = (lvl: number) => artificer('alchemist', lvl).features.find((f) => f.id.endsWith('flash-of-genius'))!.uses!;
    expect(uses(13).shortRest).toBeUndefined();
    expect(uses(14).shortRest).toBe(1);
    expect(uses(20).recharge).toBe('short');
  });

  it('free casts from subclass features, also on spells that are always prepared', () => {
    const ff = spell(artificer('cartographer', 3), 'faerie-fire')!;
    expect(ff.cast?.mode).toBe('free');
    expect(ff.cast?.slots).toBe(true);
    expect(ff.alwaysPrepared).toBe(true);
    const rd = spell(artificer('reanimator', 17), 'raise-dead')!;
    expect(rd.cast?.mode).toBe('free');
    expect(rd.cast?.slots).toBe(true);
    const lr = spell(artificer('alchemist', 9), 'lesser-restoration')!;
    expect(lr.cast?.mode).toBe('free');
  });

  it('Battle Ready: INT for attack and damage rolls with a magic weapon, not with a mundane one', () => {
    const c0 = artificer('battle-smith', 5);
    const c = { ...c0, abilities: { ...c0.abilities, str: 8, dex: 10, int: 18 } };
    const plus = lib.items['weapon-plus-1'];
    const sword = lib.items['longsword'];
    const magic = { ...itemFromDef(plus, sword), equipped: true };
    const plain = { ...itemFromDef(sword), equipped: true };
    const atk = (it: typeof magic) => summarizeItems({ ...c, inventory: [it] }, lib).attacks[0];
    // +4 INT, +3 PB, +1 magic.
    expect(atk(magic).bonus).toBe('+8');
    // -1 STR, +3 PB.
    expect(atk(plain).bonus).toBe('+2');
  });

  it('Arcane Jolt: offered on hits with a magic weapon only', () => {
    const c = artificer('battle-smith', 9);
    const sword = lib.items['longsword'];
    const magic = { ...itemFromDef(lib.items['weapon-plus-1'], sword), equipped: true };
    const plain = { ...itemFromDef(sword), equipped: true };
    const jolt = (it: typeof magic) => {
      const ch = { ...c, inventory: [it] };
      return hitExtras(ch, summarizeItems(ch, lib).attacks[0]).some((x) => x.name === 'Arcane Jolt');
    };
    expect(jolt(magic)).toBe(true);
    expect(jolt(plain)).toBe(false);
  });

  it('constructs: stat blocks grow with the Artificer level and INT', () => {
    const smith = artificer('battle-smith', 6);
    const int = abilityModifier(smith.abilities.int);
    expect(artificerConstructs(smith)).toEqual(['defender']);
    expect(suggestedCompanions(smith)).toContain('construct');
    const d = artificerConstruct(smith, 'defender');
    expect(d.ac).toBe(12 + int);
    expect(d.hp).toBe(35);
    expect(d.actions[0].damage).toBe(`1d8 + ${2 + int} Force`);
    const gunner = artificer('artillerist', 9);
    const cannon = artificerConstruct(gunner, 'cannon');
    expect(cannon.hp).toBe(45);
    expect(cannon.bonusActions?.[0].damage).toBe('3d8 Fire');
    expect(cannon.reactions?.[0].name).toBe('Detonate');
    const doc = artificer('reanimator', 9);
    const z = artificerConstruct(doc, 'reanimated');
    expect(z.hp).toBe(50);
    expect(z.traits?.find((t) => t.name === 'Death Burst')?.text).toMatch(/4d4/);
    // The modifications picked in the builder change the block (Ferocity: d6 Dreadful Swipe).
    const ferocity = doc.features.some((f) => f.name.endsWith(': Ferocity'));
    expect(z.actions[0].damage).toMatch(ferocity ? /^1d6/ : /^1d4/);
  });

  it('Armorer: the armor model weapon is an attack while wearing armor, with INT and +1 from level 9', () => {
    const c0 = artificer('armorer', 9);
    const c = { ...c0, abilities: { ...c0.abilities, str: 10, int: 18 } };
    const model = c.features.find((f) => f.name.startsWith('Armor Model: '))!.name;
    expect(model).toBe('Armor Model: Dreadnaught');
    const mail = { ...itemFromDef(lib.items['chain-mail']), equipped: true };
    const row = summarizeItems({ ...c, inventory: [mail] }, lib).attacks.find((a) => a.name === 'Force Demolisher')!;
    // +4 INT, +1 Improved Arsenal, +4 PB.
    expect(row.bonus).toBe('+9');
    expect(row.damage).toBe('1d10+5 Force');
    expect(row.range).toBe('10 ft');
    expect(summarizeItems({ ...c, inventory: [] }, lib).attacks.some((a) => a.name === 'Force Demolisher')).toBe(false);
  });

  describe('Replicate Magic Item and Magic Item Tinker', () => {
    /** A level-N Artificer who knows these plans (plan option id → plan name). */
    const maker = (level: number, plans: Record<string, string>): Character => {
      const c = artificer('alchemist', level);
      const proto = c.features.find((f) => /plans:/.test(f.id))!;
      const mine = Object.entries(plans).map(([id, name]) => ({ ...proto, id: `b:c:artificer/replicate-magic-item/plans:${id}`, name: `Replicate Magic Item: ${name}` }));
      return { ...c, features: [...c.features.filter((f) => !/plans?:/.test(f.id)), ...mine] };
    };
    const PLANS = { 'bag-of-holding': 'Bag of Holding', 'wand-of-magic-missiles': 'Wand of Magic Missiles', 'weapon-1': 'Weapon +1', 'alchemy-jug': 'Alchemy Jug', 'common-magic-item': 'Common Magic Item (any non-cursed Common item that is not a Potion or Scroll)' };

    it('knows the picked plans and the Magic Items limit grows with level', () => {
      const c = maker(6, PLANS);
      expect(knownPlans(c).map((p) => p.id).sort()).toEqual(Object.keys(PLANS).sort());
      expect(knownPlans(c).find((p) => p.id === 'common-magic-item')?.generic).toBe('common');
      expect([2, 5, 6, 9, 10, 14, 18, 20].map((l) => replicateCap(artificer('alchemist', l)))).toEqual([2, 2, 3, 3, 4, 5, 6, 6]);
    });

    it('makes items, two per Long Rest, one per plan, and the oldest vanishes over the limit', () => {
      let c = maker(2, PLANS);
      const a = replicateItem(c, lib, 'bag-of-holding', 'bag-of-holding')!;
      expect(a.character.inventory.at(-1)).toMatchObject({ name: 'Bag of Holding', replicated: { plan: 'bag-of-holding', at: 1 } });
      c = a.character;
      expect(replicateProblem(c, lib, 'bag-of-holding', 'bag-of-holding')).toBe('samePlan');
      expect(replicateProblem(c, lib, 'weapon-1', 'weapon-plus-1')).toBe('needsBase');
      c = replicateItem(c, lib, 'weapon-1', 'weapon-plus-1', { baseId: 'longsword' })!.character;
      expect(c.inventory.at(-1)!.name).toBe('+1 Longsword');
      expect(replicateProblem(c, lib, 'alchemy-jug', 'alchemy-jug')).toBe('noneLeft');
      c = longRest(c, buildRuleSet(), { place: 'standard' }).ok ? (longRest(c, buildRuleSet(), { place: 'standard' }) as { result: { character: Character } }).result.character : c;
      expect(c.replicatedSinceRest).toBeUndefined();
      const r = replicateItem(c, lib, 'alchemy-jug', 'alchemy-jug')!;
      expect(r.vanished.map((i) => i.name)).toEqual(['Bag of Holding']);
      expect(replicatedItems(r.character).map((i) => i.name)).toEqual(['+1 Longsword', 'Alchemy Jug']);
      // A replicated weapon is an Artificer focus.
      const sword = r.character.inventory.find((i) => i.name === '+1 Longsword')!;
      expect(focusClasses(sword, lib.items['weapon-plus-1'])).toContain('artificer');
    });

    it('attunes on creation when asked, and items vanish when their plan is replaced', () => {
      const c = maker(6, { ...PLANS, 'cloak-of-elvenkind': 'Cloak of Elvenkind' });
      const made = replicateItem(c, lib, 'cloak-of-elvenkind', 'cloak-of-elvenkind', { attune: true })!.character;
      expect(made.inventory.at(-1)!.attuned).toBe(true);
      const forgot = { ...made, features: made.features.filter((f) => !f.id.endsWith('cloak-of-elvenkind')) };
      expect(orphanedReplicas(forgot).map((i) => i.name)).toEqual(['Cloak of Elvenkind']);
    });

    it('Charge spends a slot for charges; Drain turns an item into an extra slot until a Long Rest', () => {
      let c = maker(6, PLANS);
      c = replicateItem(c, lib, 'wand-of-magic-missiles', 'wand-of-magic-missiles')!.character;
      const wand = c.inventory.at(-1)!;
      c = { ...c, inventory: c.inventory.map((i) => (i.id === wand.id ? { ...i, chargesUsed: 5 } : i)) };
      const before = slotsAvailable(c, 2);
      const charged = chargeItem(c, lib, wand.id, 2)!;
      expect(charged.inventory.find((i) => i.id === wand.id)!.chargesUsed).toBe(3);
      expect(slotsAvailable(charged, 2)).toBe(before - 1);
      // Uncommon wand: a level 2 slot, above the normal number.
      const drained = drainItem(charged, lib, wand.id)!;
      expect(drained.inventory.some((i) => i.id === wand.id)).toBe(false);
      expect(slotsAvailable(drained, 2)).toBe(before);
      expect(drainItem(drained, lib, drained.inventory.find((i) => i.replicated)?.id ?? 'x')).toBeUndefined();
      const rested = longRest({ ...drained, slotsUsed: [] }, buildRuleSet(), { place: 'standard' });
      expect(rested.ok && rested.result.character.bonusSlots).toBeUndefined();
    });

    it('Transmute turns one item into another from a known plan, once per Long Rest', () => {
      let c = maker(6, PLANS);
      c = replicateItem(c, lib, 'bag-of-holding', 'bag-of-holding')!.character;
      const bag = c.inventory.at(-1)!;
      const t = transmuteItem(c, lib, bag.id, 'alchemy-jug', 'alchemy-jug')!;
      expect(replicatedItems(t).map((i) => i.name)).toEqual(['Alchemy Jug']);
      expect(transmuteItem(t, lib, replicatedItems(t)[0].id, 'bag-of-holding', 'bag-of-holding')).toBeUndefined();
    });

    it("needs Tinker's Tools; an Armorer from level 9 makes a third item per Long Rest, which must be armor", () => {
      const c = maker(9, { ...PLANS, 'shield-1': 'Shield +1' });
      const bare = { ...c, inventory: c.inventory.filter((i) => !/tinker/i.test(i.name)) };
      expect(replicateProblem(bare, lib, 'bag-of-holding', 'bag-of-holding')).toBe('noTools');
      expect(replicatePerRest(c)).toBe(2);
      const arm0 = artificer('armorer', 9);
      const arm = { ...arm0, features: [...arm0.features.filter((f) => !/plans?:/.test(f.id)), ...c.features.filter((f) => /plans?:/.test(f.id))] };
      expect(replicatePerRest(arm)).toBe(3);
      const two = { ...arm, replicatedSinceRest: 2 };
      expect(replicateProblem(two, lib, 'bag-of-holding', 'bag-of-holding')).toBe('armorOnly');
      expect(replicateProblem(two, lib, 'shield-1', 'shield-plus-1')).toBeUndefined();
      expect(replicateProblem({ ...arm, replicatedSinceRest: 3 }, lib, 'shield-1', 'shield-plus-1')).toBe('noneLeft');
    });

    it('Cheat Death: at 0 HP, destroyed Uncommon/Rare replicas give 20 HP each', () => {
      let c = maker(20, PLANS);
      c = replicateItem(c, lib, 'bag-of-holding', 'bag-of-holding')!.character;
      c = replicateItem(c, lib, 'alchemy-jug', 'alchemy-jug')!.character;
      const ids = replicatedItems(c).map((i) => i.id);
      expect(cheatDeath(c, lib, ids, buildRuleSet())).toBeUndefined(); // not at 0 HP
      const down: Character = { ...c, hp: { ...c.hp, current: 0 }, deathSaves: { successes: 1, failures: 2 }, conditions: ['unconscious'] };
      const up = cheatDeath(down, lib, ids, buildRuleSet())!.character;
      expect(up.hp.current).toBe(40);
      expect(up.deathSaves).toEqual({ successes: 0, failures: 0 });
      expect(up.conditions).not.toContain('unconscious');
      expect(replicatedItems(up)).toHaveLength(0);
    });
  });

  it('Arcane Firearm: an Artificer spell cast through the carved item adds 1d8 damage', () => {
    const c = artificer('artillerist', 5);
    const rod = { ...itemFromDef(lib.items['light-crossbow']), id: 'xb' };
    const heavy = { ...itemFromDef(lib.items['heavy-crossbow']), id: 'hx' };
    let g = setArcaneFirearm({ ...c, inventory: [...c.inventory, rod, heavy] }, 'hx');
    expect(focusClasses(g.inventory.find((i) => i.id === 'hx')!, lib.items['heavy-crossbow'])).toEqual(['artificer']);
    expect(arcaneFirearmActive(g)).toBe(false);
    g = { ...g, focusItemId: 'hx' };
    expect(arcaneFirearmActive(g)).toBe(true);
    const bolt = g.spells.find((s) => s.spellId === 'thunderwave')!;
    const n = spellNumbers(g, bolt)[0];
    expect(n.parts.some((p) => p.label === 'Arcane Firearm' && p.value === '1d8')).toBe(true);
    expect(spellNumbers({ ...g, focusItemId: undefined }, bolt)[0].parts.some((p) => p.label === 'Arcane Firearm')).toBe(false);
  });

  it("Tinker's Magic makes listed gear for a use; it vanishes on a Long Rest", () => {
    const c = artificer('alchemist', 3);
    for (const name of TINKER_GEAR) expect(tinkerGearDef(lib, name), name).toBeDefined();
    const made = tinkerGear(c, lib, 'Rope')!;
    expect(made.inventory.at(-1)).toMatchObject({ name: 'Rope', tinkered: true });
    expect(made.features.find((f) => f.name === "Tinker's Magic")!.uses!.used).toBe(1);
    expect(tinkerGear(c, lib, 'Longsword')).toBeUndefined();
    const rested = longRest(made, buildRuleSet(), { place: 'standard' });
    expect(rested.ok && rested.result.character.inventory.some((i) => i.tinkered)).toBe(false);
  });

  it('Spell-Storing Item: store a level 1–3 action spell in a weapon or focus and cast it 2 × INT times', () => {
    const c = artificer('battle-smith', 11);
    const spells = storableSpells(lib.spells);
    expect(spells.every((s) => s.level >= 1 && s.level <= 3 && s.classes.includes('artificer'))).toBe(true);
    expect(spells.some((s) => s.id === 'cure-wounds')).toBe(true);
    // Not an action (Shield is a Reaction), and not a Long Rest ritual-length spell.
    expect(spells.some((s) => s.id === 'shield')).toBe(false);
    const dagger = c.inventory.find((i) => i.name === 'Dagger')!;
    expect(storeSpell(c, lib, dagger.id, 'shield')).toBeUndefined();
    let s = storeSpell(c, lib, dagger.id, 'cure-wounds')!;
    expect(storedSpell(s, lib.spells)?.spell.id).toBe('cure-wounds');
    const f = () => s.features.find((x) => x.name === 'Spell-Storing Item')!.uses!;
    const max = f().max;
    expect(max).toBe(Math.max(2, 2 * abilityModifier(c.abilities.int)));
    expect(storedSpellNumbers(s).dc).toBe(8 + 4 + abilityModifier(c.abilities.int));
    for (let i = 0; i < max; i++) s = castStoredSpell(s, lib.spells)!;
    expect(s.storedSpell).toBeUndefined();
    expect(castStoredSpell(s, lib.spells)).toBeUndefined();
  });
});
