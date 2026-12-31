/**
 * Spell components on casting: the material item, a Component Pouch or a Spellcasting Focus of the
 * spell's class; costly components need the item itself, worth enough, and consumed ones are used up;
 * Verbal spells can't be cast while Silenced; a house rule turns the checks off. Also the focus in hand
 * (pact weapon, attuned staff) and the catalogue items made from the spells' material texts.
 */
import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import { newCharacter, type Character, type Item, type Spell } from '..';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter, spellFields } from '../builder';
import { componentCheck, componentItemName, componentItems, componentProblems, focusAfterAttuning, materialNoun, spendComponents } from '../components';
import { itemFromDef } from '../items';
import { bondPactWeapon, conjurePactWeapon } from '../pactWeapon';

const lib = buildLibrary(BUILT_IN_PACKS);

function premade(id: string, level: number): Character {
  const p = PREMADES.find((x) => x.id === id)!;
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
}
const item = (id: string, extra: Partial<Item> = {}): Item => ({ ...itemFromDef(lib.items[id]!), ...extra });
const spellOf = (id: string, classId?: string): Spell => ({ id, ...spellFields(lib.spells[id]!), spellId: id, classId, prepared: true }) as Spell;
const check = (c: Character, id: string, classId?: string) => componentCheck(c, spellOf(id, classId), lib.spells[id], lib.items);
const bare = (c: Character, items: Item[] = []): Character => ({ ...c, inventory: items, focusItemId: undefined });

describe('the catalogue has every material component', () => {
  it('names them in short, with the cost for costly ones', () => {
    expect(componentItemName('a diamond worth 300+ GP, consumed')).toBe('Diamond (300 GP)');
    expect(componentItemName('a tiny ball of bat guano and sulfur')).toBe('Bat guano and sulfur');
    expect(materialNoun('air, a pebble, ash and water in a gold-inlaid vial worth 400+ GP')).toBe('gold-inlaid vial');
    expect(materialNoun('clay, ash, and mandrake root, all of which the spell consumes, and a jewel-encrusted dagger worth at least 1,000 gp')).toBe('jewel-encrusted dagger');
    expect(materialNoun('25 gp worth of powdered silver, which the spell consumes')).toBe('powdered silver');
  });

  it('every spell with a material component has its item (except coins and the weapon you carry)', () => {
    const made = new Set(componentItems(Object.values(lib.spells)).map((d) => d.id));
    expect(made.size).toBeGreaterThan(350);
    expect(Object.values(lib.items).some((d) => d.category === 'component' && /bat guano and sulfur/i.test(d.name))).toBe(true);
    expect(Object.values(lib.items).some((d) => d.category === 'component' && /^copper wire$/i.test(d.name))).toBe(true);
    expect(lib.items['component-diamond-300-gp']?.cost).toBe(300);
    expect(lib.items['component-diamond-300-gp']?.text).toMatch(/Revivify/);
  });
});

describe('material components', () => {
  it('every premade caster starts with something that covers a plain material component', () => {
    for (const [id, spell] of [
      ['wizard', 'mage-hand'],
      ['cleric', 'bless'],
      ['druid', 'goodberry'],
      ['bard', 'faerie-fire'],
      ['sorcerer', 'fireball'],
      ['warlock', 'hex'],
      ['paladin', 'shield-of-faith'],
      ['ranger', 'goodberry'],
      ['artificer', 'faerie-fire'],
    ] as const) {
      const c = premade(id, 5);
      const m = check(c, spell, id).material;
      if (m) expect(m.missing, `${id}: ${spell}`).toBe(false);
    }
  }, 30_000);

  it('a plain one: the item, a pouch or a focus of the right class, else missing', () => {
    const c = premade('wizard', 5);
    expect(check(bare(c), 'fireball', 'wizard').material?.missing).toBe(true);
    expect(componentProblems(check(bare(c), 'fireball', 'wizard'))).toEqual(['material']);
    expect(check(bare(c, [item('component-pouch')]), 'fireball', 'wizard').material?.by?.kind).toBe('pouch');
    expect(check(bare(c, [item('arcane-focus-orb')]), 'fireball', 'wizard').material?.by?.kind).toBe('focus');
    // A holy symbol is no focus for Wizard spells.
    expect(check(bare(c, [item('holy-symbol-amulet')]), 'fireball', 'wizard').material?.missing).toBe(true);
    const guano = Object.values(lib.items).find((d) => d.category === 'component' && /bat guano/i.test(d.name))!;
    expect(check(bare(c, [item(guano.id)]), 'fireball', 'wizard').material?.by?.kind).toBe('item');
  });

  it('Revivify needs a diamond worth 300+ GP and uses it up; a focus or pouch is not enough', () => {
    const c = premade('cleric', 5);
    expect(check(bare(c, [item('component-pouch'), item('holy-symbol-amulet')]), 'revivify', 'cleric').material?.missing).toBe(true);
    // A cheaper diamond is not enough; a dearer one is.
    expect(check(bare(c, [{ ...item('component-pouch'), id: 'd1', name: 'Diamond (100 GP)' }]), 'revivify', 'cleric').material?.missing).toBe(true);
    const withDiamond = bare(c, [{ ...item('component-diamond-300-gp'), id: 'd', quantity: 2 }]);
    const ok = check(withDiamond, 'revivify', 'cleric');
    expect(ok.material?.missing).toBe(false);
    expect(ok.material?.use).toEqual([{ itemId: 'd', name: 'Diamond (300 GP)', count: 1 }]);
    expect(spendComponents(withDiamond, ok).inventory.find((i) => i.id === 'd')?.quantity).toBe(1);
    // A hand-made "Diamond (500 GP)" counts too, and the last one is gone once used.
    const own = bare(c, [{ ...item('component-pouch'), id: 'own', itemId: undefined, name: 'Diamond (500 GP)', quantity: 1 }]);
    const used = spendComponents(own, check(own, 'revivify', 'cleric'));
    expect(used.inventory.some((i) => i.id === 'own')).toBe(false);
  });

  it('costly but not consumed: Identify keeps its pearl', () => {
    const c = bare(premade('wizard', 5), [{ ...item('component-pearl-100-gp'), id: 'p' }]);
    const r = check(c, 'identify', 'wizard');
    expect(r.material?.missing).toBe(false);
    expect(r.material?.use).toBeUndefined();
  });

  it('several diamonds add up (True Resurrection, 25,000 GP)', () => {
    const c = bare(premade('cleric', 17), [{ ...item('component-diamond-5-000-gp'), id: 'big', quantity: 5 }]);
    const r = check(c, 'true-resurrection', 'cleric');
    expect(r.material?.missing).toBe(false);
    expect(r.material?.use?.[0].count).toBe(5);
  });

  it('Booming Blade needs a weapon worth a few coins: any weapon you carry', () => {
    const c = premade('fighter', 5);
    expect(check(bare(c, [item('longsword')]), 'booming-blade').material?.missing).toBe(false);
    expect(check(bare(c), 'booming-blade').material?.missing).toBe(true);
  });
});

describe('focuses from items and features', () => {
  it('a Moon Sickle is a focus for Druid spells once attuned', () => {
    const c = premade('druid', 5);
    const sickle = item('moon-sickle-plus-1', { id: 'ms', requiresAttunement: true, attuned: false });
    expect(check(bare(c, [sickle]), 'goodberry', 'druid').material?.missing).toBe(true);
    const on = bare(c, [{ ...sickle, attuned: true }]);
    expect(check(on, 'goodberry', 'druid').material?.by).toEqual({ kind: 'focus', name: sickle.name });
    expect(check(on, 'fireball', 'wizard').material?.missing).toBe(true);
    expect(focusAfterAttuning(on, 'ms', lib.items).focusItemId).toBe('ms');
  });

  it('the pact weapon is the Warlock’s focus, chosen as the focus in hand', () => {
    const c = bare(premade('warlock', 5));
    const conjured = conjurePactWeapon(c, lib.items['longsword']!);
    expect(conjured.focusItemId).toBe(conjured.inventory[0].id);
    expect(check(conjured, 'hex', 'warlock').material?.by?.kind).toBe('focus');
    const bonded = bondPactWeapon(bare(c, [item('greatsword', { id: 'gs' })]), 'gs');
    expect(bonded.focusItemId).toBe('gs');
  });

  it('the focus in hand is used first when several fit', () => {
    const c = { ...bare(premade('wizard', 5), [item('arcane-focus-orb', { id: 'orb' }), item('arcane-focus-wand', { id: 'wand' })]), focusItemId: 'wand' };
    expect(check(c, 'fireball', 'wizard').material?.by?.name).toBe(lib.items['arcane-focus-wand']!.name);
  });

  it('a feature that makes any weapon a focus', () => {
    const c = bare(premade('fighter', 5), [item('longsword')]);
    const f = { id: 'x', name: 'Weapon Bond Focus', source: 'test', description: 'You can use a Simple or Martial weapon as a Spellcasting Focus.' } as Character['features'][number];
    expect(check(c, 'fireball').material?.missing).toBe(true);
    expect(check({ ...c, features: [...c.features, f] }, 'fireball').material?.by?.kind).toBe('focus');
  });
});

describe('verbal components, exemptions and the house rule', () => {
  it('no Verbal spell while Silenced', () => {
    const c = premade('wizard', 5);
    const silenced = { ...c, effects: [...(c.effects ?? []), { id: 's', name: 'Silence' }] } as Character;
    expect(check(silenced, 'fireball', 'wizard').silenced).toBe(true);
    expect(componentProblems(check(silenced, 'fireball', 'wizard'))).toContain('silenced');
  });

  it('trait spells that need no material component', () => {
    const c = bare(premade('wizard', 5));
    const f = { id: 'y', name: 'Children of the Woods', source: 'test', description: 'You know Druidcraft (Wisdom). These trait spells need no material components.' } as Character['features'][number];
    const spell = { ...spellOf('fireball'), from: 'Children of the Woods' };
    expect(componentCheck({ ...c, features: [f] }, spell, lib.spells['fireball'], lib.items).exempt).toBe('feature');
  });

  it('the house rule skips every check', () => {
    const c = bare(premade('cleric', 5));
    expect(componentCheck(c, spellOf('revivify', 'cleric'), lib.spells['revivify'], lib.items, { skip: true })).toEqual({ exempt: 'rule' });
  });
});

describe('the Silenced condition', () => {
  it('blocks Verbal spells only, and gives Immunity to Thunder damage', async () => {
    const { adjustDamage, liveDefenses } = await import('../vitals');
    const c = premade('wizard', 5);
    const silenced = { ...c, conditions: [...c.conditions, 'silenced' as const] };
    expect(check(silenced, 'fireball', 'wizard').silenced).toBe(true);
    const somatic = { ...lib.spells['fireball']!, components: { v: false, s: true, m: undefined } };
    expect(componentCheck(silenced, spellOf('fireball', 'wizard'), somatic, lib.items).silenced).toBeUndefined();
    expect(adjustDamage(20, 'thunder', liveDefenses(silenced))).toBe(0);
    expect(adjustDamage(20, 'thunder', liveDefenses(c))).toBe(20);
  });
});

describe('premades can cast all their spells', () => {
  it('the level 5 Cleric carries a diamond for Revivify', () => {
    const c = premade('cleric', 5);
    expect(c.inventory.some((i) => i.itemId === 'component-diamond-300-gp')).toBe(true);
    expect(check(c, 'revivify', 'cleric').material?.missing).toBe(false);
  });

  it('every premade at every level has the components of every spell it has (and its whole class list)', async () => {
    const { PREMADE_LEVELS, spellsOnList } = await import('../builder');
    const { spellSlots, pactSlots } = await import('../spellcasting');
    const missing: string[] = [];
    for (const p of PREMADES) {
      for (const level of PREMADE_LEVELS) {
        const c = premade(p.id, level);
        const top = Math.max(spellSlots(c).length, pactSlots(c).count ? pactSlots(c).level : 0);
        const list = ['cleric', 'druid', 'paladin', 'ranger', 'artificer'].includes(p.classId)
          ? spellsOnList(lib, lib.classes[p.classId]?.spellcasting?.list, 1, top).filter((d) => d.source === 'srd' || d.source === 'phb2024')
          : [];
        const spells = [...c.spells, ...list.map((d) => spellOf(d.id, p.classId))];
        for (const s of spells) {
          const def = s.spellId ? lib.spells[s.spellId] : undefined;
          const r = componentCheck(c, s, def, lib.items);
          if (r.material?.missing) missing.push(`${p.id} ${level}: ${s.name} (${r.material.text})`);
        }
      }
    }
    expect(missing).toEqual([]);
  }, 120_000);
});

describe('a dearer component does too', () => {
  it('Revivify takes a 1,000 GP diamond when that is all you have, and the 300 GP one first when you have both', () => {
    const c = premade('cleric', 5);
    const big = { ...item('component-diamond-1-000-gp'), id: 'big' };
    const only = bare(c, [big]);
    expect(check(only, 'revivify', 'cleric').material?.use).toEqual([{ itemId: 'big', name: 'Diamond (1,000 GP)', count: 1 }]);
    const both = bare(c, [big, { ...item('component-diamond-300-gp'), id: 'small' }]);
    expect(check(both, 'revivify', 'cleric').material?.use?.[0].itemId).toBe('small');
  });
});

describe('the player picks the component', () => {
  it('offers every item that would do and uses the one picked', () => {
    const c = bare(premade('cleric', 5), [
      { ...item('component-diamond-1-000-gp'), id: 'big' },
      { ...item('component-diamond-300-gp'), id: 'small' },
    ]);
    const spell = spellOf('revivify', 'cleric');
    const r = componentCheck(c, spell, lib.spells['revivify'], lib.items);
    expect(r.material?.options?.map((o) => o.itemId)).toEqual(['small', 'big']);
    expect(componentCheck(c, spell, lib.spells['revivify'], lib.items, { pick: 'big' }).material?.use?.[0].itemId).toBe('big');
  });
});

describe('Summon Aberration', () => {
  it('needs the platinum-inlaid vial worth 400+ GP, keeps it, and both versions share the item', () => {
    const c = premade('wizard', 5);
    expect(check(bare(c, [item('component-pouch'), item('arcane-focus-orb')]), 'summon-aberration', 'wizard').material?.missing).toBe(true);
    const vial = { ...item('component-platinum-inlaid-vial-400-gp'), id: 'v' };
    const r = check(bare(c, [vial]), 'summon-aberration', 'wizard');
    expect(r.material?.missing).toBe(false);
    expect(r.material?.use).toBeUndefined();
    expect(check(bare(c, [vial]), 'summon-aberration-2014', 'wizard').material?.missing).toBe(false);
    const own = { ...vial, itemId: undefined, name: 'Platinum inlaid vial (400 GP)' };
    expect(check(bare(c, [own]), 'summon-aberration', 'wizard').material?.missing).toBe(false);
  });
});

describe('a free hand', () => {
  const sword = () => item('longsword', { id: 'sw', equipped: true, inHand: true });
  const shield = () => item('shield', { id: 'sh', equipped: true });
  it('sword and shield: no Somatic spell, unless War Caster; a focus in hand does', () => {
    const c = premade('cleric', 5);
    const full = bare(c, [sword(), shield(), item('component-pouch')]);
    expect(check(full, 'cure-wounds', 'cleric').handsFull).toEqual([sword().name, shield().name]);
    expect(componentProblems(check(full, 'cure-wounds', 'cleric'))).toContain('hands');
    const wc = { ...full, features: [...full.features, { id: 'wc', name: 'War Caster', source: 'feat', description: '' } as Character['features'][number]] };
    expect(check(wc, 'cure-wounds', 'cleric').handsFull).toBeUndefined();
    // A Holy Symbol emblem on the Shield is a focus in hand.
    const emblem = { ...item('component-pouch'), id: 'em', itemId: undefined, name: 'Holy Symbol (Emblem)' };
    expect(check(bare(c, [sword(), shield(), emblem]), 'cure-wounds', 'cleric').handsFull).toBeUndefined();
  });

  it('a hand free, or a Verbal-only spell, is fine', () => {
    const c = premade('cleric', 5);
    expect(check(bare(c, [sword(), item('component-pouch')]), 'cure-wounds', 'cleric').handsFull).toBeUndefined();
    expect(check(bare(c, [sword(), shield()]), 'healing-word', 'cleric').handsFull).toBeUndefined();
  });

  it('a Two-Handed weapon fills both hands; War Caster still needs a hand for a costly component', () => {
    const c = premade('cleric', 5);
    const great = item('greatsword', { id: 'gs', equipped: true, inHand: true });
    expect(check(bare(c, [great, item('component-pouch')]), 'cure-wounds', 'cleric').handsFull).toEqual([great.name]);
    const wc = { ...bare(c, [great, { ...item('component-diamond-300-gp'), id: 'd' }]), features: [{ id: 'wc', name: 'War Caster', source: 'feat', description: '' } as Character['features'][number]] };
    expect(check(wc, 'revivify', 'cleric').handsFull).toEqual([great.name]);
  });

  it('equipped is not in hand: no default character starts with its hands full', () => {
    for (const p of PREMADES) {
      const c = premade(p.id, 5);
      const full = c.spells.filter((s) => componentCheck(c, s, s.spellId ? lib.spells[s.spellId] : undefined, lib.items).handsFull);
      expect(full.map((s) => `${p.id}: ${s.name}`)).toEqual([]);
    }
    const c = premade('cleric', 5);
    expect(check(bare(c, [item('longsword', { id: 'sw', equipped: true }), shield(), item('component-pouch')]), 'cure-wounds', 'cleric').handsFull).toBeUndefined();
  }, 60_000);

  it('a Warlock’s pact weapon is the focus in hand', () => {
    const c = conjurePactWeapon(bare(premade('warlock', 5), [shield()]), lib.items['longsword']!);
    expect(check(c, 'hex', 'warlock').handsFull).toBeUndefined();
  });
});

describe('diamond and diamond dust', () => {
  it('Revivify takes no powdered diamond or diamond dust; Greater Restoration takes a whole diamond', () => {
    const c = premade('cleric', 9);
    const dust = { ...item('component-diamond-dust-100-gp'), id: 'dust', quantity: 5 };
    const powder = { ...item('component-pouch'), id: 'pw', itemId: undefined, name: 'Powdered diamond (1,000 GP)' };
    expect(check(bare(c, [dust, powder]), 'revivify', 'cleric').material?.missing).toBe(true);
    expect(check(bare(c, [{ ...item('component-diamond-300-gp'), id: 'd' }]), 'greater-restoration', 'cleric').material?.missing).toBe(false);
  });

  it('several piles of diamond dust add up', () => {
    const c = premade('cleric', 9);
    const small = { ...item('component-diamond-dust-25-gp'), id: 's', quantity: 2 };
    const other = { ...item('component-pouch'), id: 'o', itemId: undefined, name: 'Diamond dust (50 GP)' };
    const r = check(bare(c, [small, other]), 'greater-restoration', 'cleric');
    expect(r.material?.missing).toBe(false);
    expect(r.material?.use?.reduce((n, u) => n + u.count, 0)).toBe(3);
  });
});

describe('dropping or stowing a weapon to free a hand', () => {
  it('names the weapons in hand, and casting is fine once one is out of hand', () => {
    const c = premade('cleric', 5);
    const mace = item('mace', { id: 'm', equipped: true, inHand: true });
    const full = bare(c, [mace, item('shield', { id: 'sh', equipped: true }), item('component-pouch')]);
    const r = check(full, 'cure-wounds', 'cleric');
    expect(r.heldWeapons).toEqual([{ id: 'm', name: mace.name }]);
    const freed = { ...full, inventory: full.inventory.map((i) => (i.id === 'm' ? { ...i, inHand: false } : i)) };
    expect(check(freed, 'cure-wounds', 'cleric').handsFull).toBeUndefined();
  });
});
