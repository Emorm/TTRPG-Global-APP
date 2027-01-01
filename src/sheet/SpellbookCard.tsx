import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { ChoiceCard } from '@/builder/ChoiceCard';
import { useLibrary } from '@/builder/useLibrary';
import { applyBuild, resolve, setChoice } from '@/rules/builder';
import { highestSlotLevel } from '@/rules/scrolls';
import { copyPlan, copySpell, spellbookClass, spellbookSpells } from '@/rules/spellbook';
import { confirmThen } from '@/ui/alert';
import { Button, Card, Field, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';

/**
 * A Wizard's spellbook on the Spells tab: the spells gained by level (picked here, like in the
 * builder) and copying a found spell in (50 GP and 2 hours per level). Copying from a Spell Scroll is
 * on the scroll in the inventory.
 */
export function SpellbookCard({ ctx, onClose }: { ctx: SheetContext; onClose: () => void }) {
  const { ch, t, save, report, language } = ctx;
  const c = useColors();
  const lib = useLibrary();
  const [query, setQuery] = useState('');
  const classId = spellbookClass(ch, lib);
  const res = useMemo(() => (ch.build ? resolve(ch.build, lib) : undefined), [ch.build, lib]);
  const slotLevel = highestSlotLevel(ch);
  const inBook = useMemo(() => (classId ? spellbookSpells(ch, classId) : []), [ch, classId]);
  const found = useMemo(() => {
    if (!classId) return [];
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return Object.values(lib.spells)
      .filter((s) => s.level >= 1 && s.level <= slotLevel && s.classes.includes(classId) && !inBook.includes(s.id))
      .filter((s) => s.name.toLowerCase().includes(q) || (s.tr?.name ?? '').toLowerCase().includes(q))
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
      .slice(0, 20);
  }, [classId, query, lib.spells, slotLevel, inBook]);
  if (!classId || !ch.build) return null;
  // By level, a subclass's free spells (Evocation Savant…) and copied spells.
  const book = res?.choices.filter((x) => x.key.startsWith(`c:${classId}/`) && /\/(spellbook|copied)$/.test(x.key)) ?? [];

  const copy = (id: string) => {
    const name = lib.spells[id].name;
    const plan = copyPlan(ch, lib, id, slotLevel);
    if (plan.problems.length) return report(plan.problems.map((p) => t(`spellbook.problem.${p}`, { gp: plan.gp })));
    confirmThen(t('spellbook.copyTitle', { name }), t('spellbook.copyAsk', { name, gp: plan.gp, hours: plan.hours }), t('spellbook.copy'), t('common.cancel'), () => {
      const next = copySpell(ch, lib, id, slotLevel);
      if (!next) return;
      save(next);
      setQuery('');
      report([t('spellbook.copied', { name, gp: plan.gp, hours: plan.hours })]);
    }, false);
  };

  return (
    <Card title={t('spellbook.title')}>
      <T kind="muted">{t('spellbook.hint', { count: inBook.length })}</T>
      {book.map((choice) => (
        <ChoiceCard key={choice.key} choice={choice} lib={lib} onChange={(key, picks) => save(applyBuild(ch, setChoice(ch.build!, key, picks), lib))} />
      ))}
      <T kind="label">{t('spellbook.copyLabel')}</T>
      <T kind="muted">{t('spellbook.copyRule')}</T>
      <Field label={t('spellbook.search')} value={query} onChangeText={setQuery} />
      {found.map((s) => {
        const plan = copyPlan(ch, lib, s.id, slotLevel);
        return (
          <Pressable key={s.id} onPress={() => copy(s.id)} accessibilityRole="button" style={{ paddingVertical: Space.xs }}>
            <T style={{ fontWeight: '600' }}>{`${language === 'tr' && s.tr?.name ? s.tr.name : s.name} · ${t('spells.levelN', { level: s.level })}`}</T>
            <T kind="muted" style={{ color: plan.problems.length ? c.danger : c.muted }}>
              {plan.problems.length ? plan.problems.map((p) => t(`spellbook.problem.${p}`, { gp: plan.gp })).join(' ') : t('spellbook.cost', { gp: plan.gp, hours: plan.hours })}
            </T>
          </Pressable>
        );
      })}
      <View style={{ marginTop: Space.xs }}>
        <Button kind="secondary" label={t('common.done')} onPress={onClose} />
      </View>
    </Card>
  );
}
