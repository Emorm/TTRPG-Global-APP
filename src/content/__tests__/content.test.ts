import { describe, expect, it } from 'vitest';
import { BUILT_IN_PACKS, SRD_PACK } from '../index';
import type { ChoiceDef, FeatureDef, Grants, OptionDef } from '../types';

/** Every spell id content refers to (grants and `from` lists of spell/cantrip choices). */
function referencedSpells(): { id: string; where: string }[] {
  const out: { id: string; where: string }[] = [];
  const grants = (g: Grants | undefined, where: string) => g?.spells?.forEach((s) => out.push({ id: s.id, where }));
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
    p.feats.forEach((f) => {
      grants(f.grants, f.id);
      f.choices?.forEach((c) => choice(c, f.id));
    });
  }
  return out;
}

describe('built-in content', () => {
  const spellIds = new Set(SRD_PACK.spells.map((s) => s.id));

  it('refers only to spells that exist', () => {
    const missing = referencedSpells().filter((r) => !spellIds.has(r.id));
    expect(missing).toEqual([]);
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

  it('puts spells on existing class lists', () => {
    const lists = new Set(SRD_PACK.classes.map((c) => c.spellcasting?.list).filter(Boolean));
    const bad = SRD_PACK.spells.filter((s) => s.classes.some((c) => !lists.has(c)));
    expect(bad.map((s) => `${s.id}: ${s.classes.join(',')}`)).toEqual([]);
  });

  it('refers to background feats that exist', () => {
    const feats = new Set(SRD_PACK.feats.map((f) => f.id));
    for (const b of SRD_PACK.backgrounds) expect(feats.has(b.feat), b.id).toBe(true);
  });
});
