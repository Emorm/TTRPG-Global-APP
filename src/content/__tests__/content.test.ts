import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS } from '../index';
import { BUILT_IN_IDS } from '../packs';
import { subclassFits } from '../../rules/builder/library';
import type { ChoiceDef, FeatureDef, Grants, OptionDef } from '../types';

/** Every spell id content refers to (grants and `from` lists of spell/cantrip choices). */
function referencedSpells(): { id: string; where: string }[] {
  const out: { id: string; where: string }[] = [];
  const grants = (g: Grants | undefined, where: string) => {
    g?.spells?.forEach((s) => out.push({ id: s.id, where }));
    g?.listSpells?.forEach((id) => out.push({ id, where }));
  };
  const choice = (c: ChoiceDef, where: string) => {
    if ((c.kind === 'spell' || c.kind === 'cantrip') && c.from) c.from.forEach((id) => out.push({ id, where }));
    c.options?.forEach((o) => option(o, `${where}:${o.id}`));
  };
  const option = (o: OptionDef, where: string) => {
    grants(o.grants, where);
    o.choices?.forEach((c) => choice(c, where));
    o.features?.forEach((f) => feature(f, where));
  };
  const feature = (f: FeatureDef, where: string) => {
    grants(f.grants, `${where}/${f.id}`);
    f.choices?.forEach((c) => choice(c, `${where}/${f.id}`));
  };
  for (const p of BUILT_IN_PACKS) {
    p.classes.forEach((c) => c.features.forEach((f) => feature(f, c.id)));
    p.subclasses.forEach((c) => c.features.forEach((f) => feature(f, c.id)));
    p.species.forEach((c) => c.features.forEach((f) => feature(f, c.id)));
    p.optionalFeatures?.forEach((f) => feature(f, `optional:${f.classId}`));
    p.feats.forEach((f) => {
      grants(f.grants, f.id);
      f.choices?.forEach((c) => choice(c, f.id));
    });
  }
  return out;
}

describe('built-in content', () => {
  const spellIds = new Set(BUILT_IN_PACKS.flatMap((p) => p.spells.map((s) => s.id)));

  it('refers only to spells that exist', () => {
    const missing = referencedSpells().filter((r) => !spellIds.has(r.id));
    expect(missing).toEqual([]);
  });

  it('lists built-in pack ids so user packs cannot take them', () => {
    expect(BUILT_IN_PACKS.map((p) => p.id).filter((id) => !BUILT_IN_IDS.includes(id))).toEqual([]);
  });

  it('points optional features at real classes and the features they replace', () => {
    const classes = new Map(BUILT_IN_PACKS.flatMap((p) => p.classes.map((c) => [c.id, c] as const)));
    const subclasses = new Map(BUILT_IN_PACKS.flatMap((p) => p.subclasses.map((c) => [c.id, c] as const)));
    const ids = BUILT_IN_PACKS.flatMap((p) => (p.optionalFeatures ?? []).map((f) => f.id));
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    for (const f of BUILT_IN_PACKS.flatMap((p) => p.optionalFeatures ?? [])) {
      const owner = f.subclassId ? subclasses.get(f.subclassId) : classes.get(f.classId);
      expect(owner, f.id).toBeDefined();
      for (const r of f.replaces ?? []) expect(owner!.features.some((x) => x.id === r), `${f.id} replaces ${r}`).toBe(true);
      if (f.partOf) expect(ids, `${f.id} partOf`).toContain(f.partOf);
    }
  });

  it('refers only to feats, species and classes that exist', () => {
    const all = <K extends 'feats' | 'species' | 'classes'>(k: K) => new Set(BUILT_IN_PACKS.flatMap((p) => p[k] as { id: string }[]).map((x) => x.id));
    const feats = all('feats');
    const species = all('species');
    const classes = all('classes');
    const bad: string[] = [];
    for (const f of BUILT_IN_PACKS.flatMap((p) => p.feats)) {
      f.prerequisite?.feats?.forEach((id) => feats.has(id) || bad.push(`${f.id} needs feat ${id}`));
      f.prerequisite?.species?.forEach((id) => species.has(id) || bad.push(`${f.id} needs species ${id}`));
      f.prerequisite?.classes?.forEach((id) => classes.has(id) || bad.push(`${f.id} needs class ${id}`));
    }
    const choice = (c: ChoiceDef, where: string): void => {
      if (c.kind === 'feat') c.from?.forEach((id) => feats.has(id) || bad.push(`${where} offers feat ${id}`));
      c.options?.forEach((o) => {
        o.choices?.forEach((x) => choice(x, `${where}:${o.id}`));
        o.features?.forEach((f) => f.choices?.forEach((x) => choice(x, `${where}:${o.id}/${f.id}`)));
      });
    };
    for (const p of BUILT_IN_PACKS) {
      for (const owner of [...p.classes, ...p.subclasses, ...p.species]) owner.features.forEach((f) => f.choices?.forEach((c) => choice(c, `${owner.id}/${f.id}`)));
      p.feats.forEach((f) => f.choices?.forEach((c) => choice(c, f.id)));
    }
    expect(bad).toEqual([]);
  });

  it('has unique ids', () => {
    for (const key of ['classes', 'subclasses', 'species', 'backgrounds', 'feats', 'spells'] as const) {
      const ids = BUILT_IN_PACKS.flatMap((p) => p[key].map((x) => x.id));
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), key).toEqual([]);
    }
  });

  it('gives every class 20-level tables and a subclass', () => {
    const allSubs = BUILT_IN_PACKS.flatMap((p) => p.subclasses);
    for (const c of BUILT_IN_PACKS.flatMap((p) => p.classes)) {
      c.columns?.forEach((col) => expect(col.values.length, `${c.id} ${col.id}`).toBe(20));
      if (c.spellcasting) {
        expect(c.spellcasting.prepared.length, c.id).toBe(20);
        if (c.spellcasting.cantrips) expect(c.spellcasting.cantrips.length, c.id).toBe(20);
      }
      expect(allSubs.some((s) => subclassFits(c, s)), c.id).toBe(true);
    }
  });

  it('gives every subclass a real class and features within its levels', () => {
    const all = BUILT_IN_PACKS.flatMap((p) => p.classes);
    const classes = new Map(all.map((c) => [c.id, c] as const));
    for (const sub of BUILT_IN_PACKS.flatMap((p) => p.subclasses)) {
      const cls = classes.get(sub.classId);
      expect(cls, `${sub.id} → ${sub.classId}`).toBeDefined();
      // 2014 subclasses keep their 2014 levels: the lowest subclass level of any class version they fit.
      const minLevel = Math.min(...all.filter((c) => subclassFits(c, sub)).map((c) => c.subclassLevel));
      const ids = sub.features.map((f) => f.id);
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), sub.id).toEqual([]);
      for (const f of sub.features) {
        expect(f.level >= minLevel && f.level <= 20, `${sub.id}/${f.id} level ${f.level}`).toBe(true);
        expect(f.text.length, `${sub.id}/${f.id} text`).toBeGreaterThan(0);
      }
      if (sub.spellcasting) expect(sub.spellcasting.prepared.length, sub.id).toBe(20);
    }
  });

  it('puts spells on existing class lists', () => {
    const lists = new Set(BUILT_IN_PACKS.flatMap((p) => p.classes).map((c) => c.spellcasting?.list).filter(Boolean));
    const bad = BUILT_IN_PACKS.flatMap((p) => p.spells).filter((s) => s.classes.some((c) => !lists.has(c)));
    expect(bad.map((s) => `${s.id}: ${s.classes.join(',')}`)).toEqual([]);
  });

  it('has a consistent item catalogue', () => {
    const items = BUILT_IN_PACKS.flatMap((p) => p.items ?? []);
    const ids = new Map<string, number>();
    for (const i of items) ids.set(i.id, (ids.get(i.id) ?? 0) + 1);
    expect([...ids].filter(([, n]) => n > 1).map(([id]) => id)).toEqual([]);
    const spells = new Set(BUILT_IN_PACKS.flatMap((p) => p.spells).map((s) => s.id));
    const classes = new Set(BUILT_IN_PACKS.flatMap((p) => p.classes).map((c) => c.id));
    const species = new Set(BUILT_IN_PACKS.flatMap((p) => p.species).map((s) => s.id));
    const mundane = new Map(items.filter((i) => !i.rarity).map((i) => [i.id, i]));
    for (const i of items) {
      expect(i.text.trim().length, `${i.id} text`).toBeGreaterThan(0);
      for (const sp of i.spells ?? []) expect(spells.has(sp.id), `${i.id} → spell ${sp.id}`).toBe(true);
      if (i.attunement && i.attunement !== true) {
        for (const c of i.attunement.classes ?? []) expect(classes.has(c), `${i.id} → class ${c}`).toBe(true);
        for (const sp of i.attunement.species ?? []) expect(species.has(sp), `${i.id} → species ${sp}`).toBe(true);
      }
      for (const o of i.baseItem?.options ?? []) {
        if (o.includes(':') || o === 'weapon' || o === 'armor' || o === 'ammunition') continue;
        expect(mundane.has(o), `${i.id} → base ${o}`).toBe(true);
      }
      if (i.rarity) expect(i.weapon || i.armor ? !!i.baseItem || !!i.weapon || !!i.armor : true).toBe(true);
    }
  });

  it('refers to background feats that exist', () => {
    const feats = new Set(BUILT_IN_PACKS.flatMap((p) => p.feats).map((f) => f.id));
    for (const b of BUILT_IN_PACKS.flatMap((p) => p.backgrounds)) expect(feats.has(b.feat), `${b.id} → ${b.feat}`).toBe(true);
  });
});
