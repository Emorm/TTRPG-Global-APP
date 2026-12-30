/**
 * Make a custom item by combining catalogue items: a mundane base (Maul, Trident, Plate Armor) and
 * any magic items whose properties it takes on ("+1 Frost Brand Maul"). It is tagged Custom and works
 * like all its parts at once: bonuses, extra damage, resistances, spells and charges.
 */
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import type { ItemDef } from '@/content/types';
import { useI18n } from '@/i18n';
import { combineItems, combineMismatches, customItemName, type Item } from '@/rules';
import type { Library } from '@/rules/builder';
import { Button, Card, Chip, Field, Row, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

const LIMIT = 12;

export function CombineItems({ lib, disabledSources = [], onDone }: { lib: Library; disabledSources?: string[]; onDone: (item?: Item) => void }) {
  const { t } = useI18n();
  const c = useColors();
  const [base, setBase] = useState<ItemDef>();
  const [magic, setMagic] = useState<ItemDef[]>([]);
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const all = useMemo(() => Object.values(lib.items).filter((d) => !disabledSources.includes(d.source)), [lib, disabledSources]);
  const q = query.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  const hit = (d: ItemDef) => words.every((w) => d.name.toLowerCase().includes(w));
  // Step 1: a mundane base. Step 2: magic items (any; their properties all apply).
  const list = q ? all.filter((d) => (base ? !!d.rarity && !magic.includes(d) : !d.rarity && (d.weapon || d.armor || d.category === 'gear' || d.category === 'wondrous')) && hit(d)).slice(0, LIMIT) : [];
  const mismatched = base ? combineMismatches(lib, base.id, magic.map((m) => m.id)) : [];
  const auto = base && magic.length ? customItemName(base, magic) : '';
  return (
    <Card title={t('custom.title')}>
      <T kind="muted">{t('custom.intro')}</T>
      {base ? (
        <Row>
          <Chip label={`${t('custom.base')}: ${base.name} ✕`} selected onPress={() => { setBase(undefined); setMagic([]); }} />
          {magic.map((m) => (
            <Chip key={m.id} label={`${m.name} ✕`} selected onPress={() => setMagic(magic.filter((x) => x !== m))} />
          ))}
        </Row>
      ) : null}
      <Field label={base ? t('custom.searchMagic') : t('custom.searchBase')} value={query} onChangeText={setQuery} />
      {list.length ? (
        <Row>
          {list.map((d) => (
            <Chip
              key={d.id}
              label={d.name}
              onPress={() => {
                if (base) setMagic([...magic, d]);
                else setBase(d);
                setQuery('');
              }}
            />
          ))}
        </Row>
      ) : null}
      {base && mismatched.length ? <T style={{ color: c.danger }}>{`⚠ ${t('custom.mismatch', { items: mismatched.join(', '), base: base.name })}`}</T> : null}
      {auto ? (
        <View style={{ gap: Space.xs }}>
          <Field label={t('custom.name')} placeholder={auto} value={name} onChangeText={setName} />
          <Button
            label={t('custom.create', { name: name.trim() || auto })}
            onPress={() => {
              const item = combineItems(lib, base!.id, magic.map((m) => m.id), name);
              onDone(item ? { ...item, notes: t('custom.tag') } : undefined);
            }}
          />
        </View>
      ) : null}
      <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
    </Card>
  );
}
