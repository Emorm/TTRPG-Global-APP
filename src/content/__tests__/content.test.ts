import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS, SRD_PACK } from '../index';
import { BUILT_IN_IDS } from '../packs';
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
    expect(BUILT_IN_PACKS.map((p) => p.id).sort()).toEqual([...BUILT_IN_IDS].sort());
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

  it('has unique ids', () => {
    for (const key of ['classes', 'subclasses', 'species', 'backgrounds', 'feats', 'spells'] as const) {
      const ids = BUILT_IN_PACKS.flatMap((p) => p[key].map((x) => x.id));
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), key).toEqual([]);
    }
  });

  it('gives every class 20-level tables and a subclass', () => {
    for (const c of SRD_PACK.classes) {
      c.columns?.forEach((col) => expect(col.values.length, `${c.id} ${col.id}`).toBe(20));
      if (c.spellcasting) {
        expect(c.spellcasting.prepared.length, c.id).toBe(20);
        if (c.spellcasting.cantrips) expect(c.spellcasting.cantrips.length, c.id).toBe(20);
      }
      expect(SRD_PACK.subclasses.some((s) => s.classId === c.id), c.id).toBe(true);
    }
  });

  it('gives every subclass a real class and features within its levels', () => {
    const classes = new Map(BUILT_IN_PACKS.flatMap((p) => p.classes.map((c) => [c.id, c] as const)));
    for (const sub of BUILT_IN_PACKS.flatMap((p) => p.subclasses)) {
      const cls = classes.get(sub.classId);
      expect(cls, `${sub.id} → ${sub.classId}`).toBeDefined();
      const ids = sub.features.map((f) => f.id);
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), sub.id).toEqual([]);
      for (const f of sub.features) {
        expect(f.level >= cls!.subclassLevel && f.level <= 20, `${sub.id}/${f.id} level ${f.level}`).toBe(true);
        expect(f.text.length, `${sub.id}/${f.id} text`).toBeGreaterThan(0);
      }
      if (sub.spellcasting) expect(sub.spellcasting.prepared.length, sub.id).toBe(20);
    }
  });

  it('puts spells on existing class lists', () => {
    const lists = new Set(SRD_PACK.classes.map((c) => c.spellcasting?.list).filter(Boolean));
    const bad = BUILT_IN_PACKS.flatMap((p) => p.spells).filter((s) => s.classes.some((c) => !lists.has(c)));
    expect(bad.map((s) => `${s.id}: ${s.classes.join(',')}`)).toEqual([]);
  });

  it('refers to background feats that exist', () => {
    const feats = new Set(SRD_PACK.feats.map((f) => f.id));
    for (const b of SRD_PACK.backgrounds) expect(feats.has(b.feat), b.id).toBe(true);
  });
});
