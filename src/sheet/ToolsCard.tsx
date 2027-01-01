/**
 * Tools on the Skills tab: roll a check, try one of the tool's uses against its DC, start crafting
 * something from its Craft list, work on projects a day at a time, and cook (Chef's treats).
 */
import { useState } from 'react';
import { View } from 'react-native';

import { useLibrary } from '@/builder/useLibrary';
import type { ItemDef } from '@/content/types';
import { bakeTreats, cancelCraft, carriedTool, craftItems, craftPlan, startCraft, toolCheck, toolEntries, toolUses, untrainedTools, workOnCraft } from '@/rules';
import { confirmThen } from '@/ui/alert';
import { Button, Card, Chip, Row, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';
import { RollRow } from './SkillsTab';
import { MagicCraft } from './MagicCraft';

export function ToolsCard({ ctx }: { ctx: SheetContext }) {
  const { ch, t, report, save } = ctx;
  const lib = useLibrary();
  const c = useColors();
  const [crafting, setCrafting] = useState<string>();
  const allItems = Object.values(lib.items).filter((d) => d.source === 'srd' || !d.source.endsWith('2014'));
  const toolDefs = allItems.filter((d) => d.category === 'tool');
  // Trained tools, then tools carried without training (no Proficiency Bonus, no crafting).
  const all = [...toolEntries(ch, toolDefs), ...untrainedTools(ch, toolDefs)];
  // Trained tools left at home fold into one line (a Bard knows more instruments than it carries).
  const away = all.filter((e) => !e.untrained && !carriedTool(ch, e.name, toolDefs));
  const tools = all.filter((e) => !away.includes(e));
  // Deryan's Helpful Homunculi: its spirits count as one crafting assistant (half the time).
  const homunculi = ch.spells.some((s) => s.spellId === 'deryans-helpful-homunculi');
  const crafters = homunculi ? 2 : 1;
  const chef = ch.features.some((f) => f.name === 'Chef' || f.name.startsWith('Chef:'));
  const projects = ch.crafting ?? [];
  if (!all.length && !projects.length) return null;

  const defOf = (name: string) => {
    const n = name.toLowerCase();
    return toolDefs.find((d) => n.includes(d.name.toLowerCase())) ?? toolDefs.find((d) => d.name.toLowerCase().includes(n));
  };

  const tryUse = (tool: string, ability: Parameters<typeof toolCheck>[1], trained: boolean, use: { text: string; dc: number }) => {
    let total = 0;
    const lines = rollTest(t, `${tool}: ${use.text}`, toolCheck(ch, ability, trained), (_, sum) => (total = sum));
    report([...lines, t(total >= use.dc ? 'tools.useSuccess' : 'tools.useFail', { dc: use.dc })]);
  };

  const begin = (def: ItemDef, tool: string) => {
    const plan = craftPlan(def, crafters);
    if (!plan) return;
    confirmThen(t('tools.startTitle', { name: def.name }), t('tools.startAsk', { name: def.name, gp: plan.gp, days: plan.days }), t('tools.start'), t('common.cancel'), () => {
      const next = startCraft(ch, def, tool, crafters);
      if (typeof next === 'string') return report([t(`tools.refused.${next}`)]);
      save(next);
      setCrafting(undefined);
      report([t('tools.started', { name: def.name, gp: plan.gp, days: plan.days })]);
    });
  };

  return (
    <Card title={t('tools.title')}>
      <T kind="muted">{t('tools.hint')}</T>
      {away.length ? <T kind="muted">{t('tools.notCarriedList', { names: away.map((e) => e.name).join(', ') })}</T> : null}
      {tools.map((tool) => {
        const def = defOf(tool.name);
        const uses = def ? toolUses(def.text) : [];
        const trained = !tool.untrained;
        // A tool is needed to use it (2024): without it in the inventory, no checks, uses or crafting.
        const carried = !!carriedTool(ch, tool.name, toolDefs);
        const scroll = (tool.crafts ?? []).some((n) => /spell scroll/i.test(n));
        const seen = new Set<string>();
        const makes = trained
          ? (tool.crafts ?? [])
              .filter((n) => !/spell scroll/i.test(n))
              .flatMap((n) => craftItems(n, allItems))
              .filter((d) => !seen.has(d.id) && !!seen.add(d.id))
              .map((d) => ({ name: d.name, def: d }))
          : [];
        const cook = /cook/i.test(tool.name);
        return (
          <View key={tool.name} style={{ gap: Space.xs, borderRadius: Radius.md, backgroundColor: crafting === tool.name ? c.surfaceAlt : 'transparent' }}>
            {tool.ability ? (
              <RollRow
                label={tool.name}
                sub={trained ? t(`abilities.${tool.ability}`) : `${t(`abilities.${tool.ability}`)} · ${t('tools.untrained')}`}
                bonus={toolCheck(ch, tool.ability, trained).modifier}
                level={trained ? 1 : 0}
                onPress={() => (carried ? report(rollTest(t, tool.name, toolCheck(ch, tool.ability!, trained))) : report([t('tools.notCarried', { name: tool.name })]))}
              />
            ) : (
              <T style={{ fontWeight: '600' }}>{tool.name}</T>
            )}
            {carried && tool.ability && uses.length ? (
              <Row>
                {uses.map((u) => (
                  <Chip key={u.text} label={t('tools.use', { text: u.text, dc: u.dc })} onPress={() => tryUse(tool.name, tool.ability!, trained, u)} />
                ))}
              </Row>
            ) : null}
            {trained && scroll ? <T kind="muted">{t('tools.scrollHint')}</T> : null}
            {carried && makes.length ? (
              crafting === tool.name ? (
                <>
                  <T kind="label">{t('tools.whatToMake')}</T>
                  <Row>
                    {makes.map((m) => {
                      const plan = m.def ? craftPlan(m.def, crafters) : undefined;
                      return m.def && plan ? (
                        <Chip key={m.name} label={t('tools.craftItem', { name: m.name, gp: plan.gp, days: plan.days })} onPress={() => begin(m.def!, tool.name)} />
                      ) : (
                        <T key={m.name} kind="muted">
                          {m.name}
                        </T>
                      );
                    })}
                  </Row>
                  <T kind="muted">{t('tools.craftRule')}</T>
                  {homunculi ? <T kind="muted">{t('tools.homunculi')}</T> : null}
                  <Button kind="secondary" label={t('common.cancel')} onPress={() => setCrafting(undefined)} />
                </>
              ) : (
                <Button kind="secondary" label={`🔨 ${t('tools.craft')}`} onPress={() => setCrafting(tool.name)} />
              )
            ) : null}
            {cook && chef ? (
              <Button
                kind="secondary"
                label={`🍪 ${t('tools.bake')}`}
                onPress={() => {
                  save(bakeTreats(ch, t('tools.treatName')));
                  report([t('tools.baked')]);
                }}
              />
            ) : null}
          </View>
        );
      })}
      <MagicCraft ctx={ctx} lib={lib} crafters={crafters} tools={tools.filter((e) => !e.untrained && carriedTool(ch, e.name, toolDefs)).map((e) => e.name)} />
      {projects.length ? (
        <>
          <T kind="label">{t('tools.projects')}</T>
          {projects.map((p) => (
            <View key={p.id} style={{ gap: Space.xs }}>
              <T style={{ fontWeight: '600' }}>{t('tools.project', { name: p.name, tool: p.tool, done: p.daysDone, days: p.daysNeeded })}</T>
              <Row>
                <Button
                  label={t('tools.workDay')}
                  onPress={() => {
                    const r = workOnCraft(ch, p.id, 1, lib.items[p.itemId], p.baseItemId ? lib.items[p.baseItemId] : undefined);
                    save(r.character);
                    report([r.done ? t('tools.finished', { name: r.done.name }) : t('tools.worked', { name: p.name, done: p.daysDone + 1, days: p.daysNeeded })]);
                  }}
                />
                {p.daysNeeded - p.daysDone > 7 ? (
                  <Button
                    kind="secondary"
                    label={t('tools.workWeek')}
                    onPress={() => {
                      const r = workOnCraft(ch, p.id, 7, lib.items[p.itemId], p.baseItemId ? lib.items[p.baseItemId] : undefined);
                      save(r.character);
                      report([t('tools.worked', { name: p.name, done: p.daysDone + 7, days: p.daysNeeded })]);
                    }}
                  />
                ) : null}
                <Button
                  kind="secondary"
                  label={t('tools.giveUp')}
                  onPress={() =>
                    confirmThen(t('tools.giveUpTitle'), t('tools.giveUpAsk', { name: p.name, gp: p.gp }), t('tools.giveUp'), t('common.cancel'), () => {
                      save(cancelCraft(ch, p.id));
                      report([t('tools.gaveUp', { name: p.name, gp: p.gp })]);
                    })
                  }
                />
              </Row>
            </View>
          ))}
        </>
      ) : null}
    </Card>
  );
}
