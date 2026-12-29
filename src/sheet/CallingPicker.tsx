import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { useI18n } from '@/i18n';
import { callingChoices, callingMaxCr, formatCr, type CallingDef } from '@/rules';
import type { BeastDef } from '@/content/types';
import { Chip, Field, Row, Stepper, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

export interface CallingPick {
  beastId?: string;
  count: number;
}

/**
 * Pick the creature a calling spell brings (Summon Greater Demon, Conjure Animals 2014…): only those
 * the slot level allows, with how many come; the number can be changed (the DM may decide).
 */
export function CallingPicker({ calling, slot, beasts, value, onChange }: { calling: CallingDef; slot: number; beasts: Record<string, BeastDef>; value: CallingPick; onChange: (v: CallingPick) => void }) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const choices = useMemo(() => callingChoices(calling, slot, beasts), [calling, slot, beasts]);
  const q = query.trim().toLowerCase();
  const shown = choices.filter((x) => !q || x.beast.name.toLowerCase().includes(q)).slice(0, 40);
  const picked = choices.find((x) => x.beast.id === value.beastId);

  if (!choices.length) return <T kind="muted">{t('callings.none')}</T>;
  return (
    <View style={{ gap: Space.xs }}>
      <T kind="muted">{calling.mode === 'single' ? t('callings.upToCr', { cr: formatCr(callingMaxCr(calling, slot)) }) : calling.mode === 'table' ? t('callings.table') : t('callings.count')}</T>
      {choices.length > 8 ? <Field label={t('callings.search')} value={query} onChangeText={setQuery} autoCorrect={false} /> : null}
      <Row style={{ gap: Space.xs }}>
        {shown.map((x) => (
          <Chip
            key={x.beast.id}
            label={`${x.beast.name} · ${t('wildShape.cr', { cr: formatCr(x.beast.cr) })}${x.count > 1 ? ` × ${x.count}` : ''}`}
            selected={value.beastId === x.beast.id}
            onPress={() => onChange({ beastId: x.beast.id, count: x.count })}
          />
        ))}
      </Row>
      {picked ? <Stepper label={t('callings.howMany')} value={value.count} min={1} max={Math.max(picked.count, value.count, 12)} onChange={(count) => onChange({ ...value, count })} /> : null}
    </View>
  );
}
