/**
 * Crafting a magic item (DMG 2024), on the Tools card: pick the item, the plain weapon or armor it
 * starts from, and the tool; pays for the materials and starts a project worked a day at a time.
 */
import { useState } from 'react';
import { View } from 'react-native';

import type { Library } from '@/rules/builder';
import type { ItemDef } from '@/content/types';
import { baseItemOptions, magicCraftPlan, magicCraftTools, spellsNeeded, startMagicCraft } from '@/rules';
import { confirmThen } from '@/ui/alert';
import { Button, Chip, Field, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/s$/, '');

export function MagicCraft({ ctx, lib, tools, crafters }: { ctx: SheetContext; lib: Library; tools: string[]; crafters: number }) {
  const { ch, t, save, report } = ctx;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [def, setDef] = useState<ItemDef>();
  const [base, setBase] = useState<ItemDef>();
  const arcana = (ch.skills.arcana ?? 0) > 0;
  const off = new Set(lib.off ?? []);
  // The tool you carry and are trained in that can make this item, if any.
  const toolsFor = (d: ItemDef, b?: ItemDef) => magicCraftTools(d, b).flatMap((n) => tools.filter((x) => norm(x) === norm(n)));

  if (!tools.length) return null;
  if (!open) return <Button kind="secondary" label={`✨ ${t('magicCraft.open')}`} onPress={() => setOpen(true)} />;

  const close = () => {
    setOpen(false);
    setDef(undefined);
    setBase(undefined);
    setQuery('');
  };
  const begin = (d: ItemDef, tool: string, b?: ItemDef) => {
    const plan = magicCraftPlan(d, crafters)!;
    const name = b ? `${d.name} (${b.name})` : d.name;
    confirmThen(t('tools.startTitle', { name }), t('tools.startAsk', { name, gp: plan.gp, days: plan.days }), t('tools.start'), t('common.cancel'), () => {
      const next = startMagicCraft(ch, d, tool, { base: b, crafters });
      if (typeof next === 'string') return report([t(`magicCraft.refused.${next}`)]);
      save(next);
      report([t('tools.started', { name, gp: plan.gp, days: plan.days })]);
      close();
    });
  };

  if (!arcana) {
    return (
      <View style={{ gap: Space.xs }}>
        <T kind="muted">{t('magicCraft.needArcana')}</T>
        <Button kind="secondary" label={t('common.cancel')} onPress={close} />
      </View>
    );
  }

  if (def) {
    const needsBase = !!def.baseItem && !base;
    const bases = needsBase ? baseItemOptions(lib, def).filter((b) => toolsFor(def, b).length) : [];
    const usable = needsBase ? [] : toolsFor(def, base);
    const plan = magicCraftPlan(def, crafters);
    const spells = spellsNeeded(def).map((id) => lib.spells[id]?.name ?? id);
    return (
      <View style={{ gap: Space.xs }}>
        <T style={{ fontWeight: '700' }}>{base ? `${def.name} (${base.name})` : def.name}</T>
        {plan ? <T kind="muted">{t('magicCraft.cost', { gp: plan.gp, days: plan.days })}</T> : null}
        {spells.length ? <T kind="muted">{t('magicCraft.spells', { spells: spells.join(', ') })}</T> : null}
        {/^enspelled-/.test(def.id) ? <T kind="muted">{t('magicCraft.enspelled')}</T> : null}
        {needsBase ? (
          <>
            <T kind="label">{t('magicCraft.pickBase')}</T>
            <Row>
              {bases.map((b) => (
                <Chip key={b.id} label={b.name} onPress={() => setBase(b)} />
              ))}
            </Row>
            {!bases.length ? <T kind="muted">{t('magicCraft.noTool')}</T> : null}
          </>
        ) : (
          <>
            <T kind="label">{t('magicCraft.pickTool')}</T>
            <Row>
              {usable.map((tool) => (
                <Chip key={tool} label={tool} onPress={() => begin(def, tool, base)} />
              ))}
            </Row>
            {!usable.length ? <T kind="muted">{t('magicCraft.noTool')}</T> : null}
          </>
        )}
        <Button kind="secondary" label={t('items.back')} onPress={() => (base ? setBase(undefined) : setDef(undefined))} />
      </View>
    );
  }

  const q = query.trim().toLowerCase();
  // 2014 copies are left out when the 2024 item is there (Alchemy Jug, not Alchemy Jug (2014) too).
  const magic = Object.values(lib.items).filter((d) => !off.has(d.source) && magicCraftPlan(d) && !(d.id.endsWith('-2014') && lib.items[d.id.slice(0, -5)]));
  const canMake = (d: ItemDef) => (d.baseItem ? baseItemOptions(lib, d).some((b) => toolsFor(d, b).length) : toolsFor(d).length > 0);
  const all = magic.filter(canMake).sort((a, b) => a.name.localeCompare(b.name));
  const shown = q ? all.filter((d) => d.name.toLowerCase().includes(q)) : all;
  // Searched for something your tools can't make: say which tool it needs.
  const blocked = q ? magic.filter((d) => !canMake(d) && d.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 10) : [];
  return (
    <View style={{ gap: Space.xs }}>
      <T kind="muted">{t('magicCraft.rule')}</T>
      <Field label={t('magicCraft.search')} value={query} onChangeText={setQuery} />
      {shown.length > 30 ? <T kind="muted">{t('magicCraft.found', { shown: 30, count: shown.length })}</T> : null}
      <Row>
        {shown.slice(0, 30).map((d) => {
          const plan = magicCraftPlan(d, crafters)!;
          return <Chip key={d.id} label={t('tools.craftItem', { name: d.name, gp: plan.gp, days: plan.days })} onPress={() => setDef(d)} />;
        })}
      </Row>
      {q && !shown.length && !blocked.length ? <T kind="muted">{t('magicCraft.noMatch')}</T> : null}
      {blocked.map((d) => (
        <T key={d.id} kind="muted">
          {t('magicCraft.needsTool', { name: d.name, tools: magicCraftTools(d).slice(0, 3).join(' / ') })}
        </T>
      ))}
      <Button kind="secondary" label={t('common.cancel')} onPress={close} />
    </View>
  );
}
