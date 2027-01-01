import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { loc, locText } from '@/builder/labels';
import { useI18n } from '@/i18n';
import { bookName } from '@/content/sources';
import type { ItemCategory, ItemDef } from '@/content/types';
import type { TKey } from '@/i18n';
import { baseItemOptions, itemFromDef, type Item } from '@/rules';
import { baseName, measurable } from '@/rules/measured';
import { ITEM_DEF_SORTS, sortItemDefs, type ItemDefSort } from '@/rules/inventoryFilter';
import type { Library } from '@/rules/builder';
import { Button, Card, Chip, DecimalField, Field, Row, T, useRevealOnMount } from '@/ui/kit';
import { TermText } from '@/ui/Terms';
import { RulesText } from '@/ui/RulesText';
import { Radius, Space, useColors } from '@/ui/theme';

type TFn = (key: TKey, params?: Record<string, string | number>) => string;

/** Filter groups shown as chips. */
const GROUPS = {
  all: [],
  weapons: ['weapon', 'ammunition'],
  armor: ['armor', 'shield'],
  gear: ['gear', 'pack', 'clothing', 'container', 'light', 'food', 'focus', 'trinket', 'poison'],
  tools: ['tool'],
  mounts: ['mount', 'vehicle', 'tack'],
  magic: [],
} as const satisfies Record<string, readonly ItemCategory[]>;
type Group = keyof typeof GROUPS;

const PAGE = 40;

/** A price in the coin that reads best: 25 GP, 5 SP, 1 CP (0.01 GP). */
export function priceText(t: TFn, gp: number): string {
  if (gp >= 1) return `${gp} ${t('coins.gp')}`;
  const cp = Math.round(gp * 100);
  return cp % 10 === 0 ? `${cp / 10} ${t('coins.sp')}` : `${cp} ${t('coins.cp')}`;
}

/** "Uncommon wondrous item · attunement" and the like. */
export function itemSubtitle(t: TFn, def: ItemDef): string {
  const parts = [t(`items.categories.${def.category}`)];
  if (def.rarity) parts.unshift(t(`items.rarities.${def.rarity}`));
  if (def.attunement) parts.push(t('items.attunement'));
  if (def.cost !== undefined && !def.rarity) parts.push(priceText(t, def.cost));
  return parts.join(' · ');
}

/** Search the item catalogue and add an item (picking the mundane base of a magic weapon or armor). */
export function ItemPicker({ t, lib, disabledSources = [], onDone }: { t: TFn; lib: Library; disabledSources?: string[]; onDone: (item?: Item) => void }) {
  const c = useColors();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<Group>('all');
  const [limit, setLimit] = useState(PAGE);
  const [sort, setSort] = useState<ItemDefSort>('name');
  const [pending, setPending] = useState<ItemDef>();
  const { language } = useI18n();
  // The item about to be added, shown first so a stray tap adds nothing (and you can read it).
  const [preview, setPreview] = useState<{ def: ItemDef; base?: ItemDef }>();
  // Goods measured by value (diamond dust): optionally add an amount worth so many GP instead of one unit.
  const [worth, setWorth] = useState<number | undefined>();
  const top = useRevealOnMount();

  const all = useMemo(() => Object.values(lib.items).filter((d) => !disabledSources.includes(d.source)).sort((a, b) => a.name.localeCompare(b.name)), [lib, disabledSources]);
  // The mundane items a magic weapon or armor can be ("Weapon, +1" → every weapon), for searches like "+1 longsword".
  const bases = useMemo(() => new Map(all.filter((d) => d.baseItem).map((d) => [d.id, baseItemOptions(lib, d)])), [all, lib]);
  const q = query.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  const own = (d: ItemDef, w: string) => d.name.toLowerCase().includes(w) || (d.tr?.name ?? '').toLowerCase().includes(w);
  /** The base the search names ("longsword" in "+1 longsword"), when the item's own name lacks those words. */
  const namedBase = (d: ItemDef): ItemDef | undefined => {
    const rest = words.filter((w) => !own(d, w));
    if (!rest.length) return undefined;
    return bases.get(d.id)?.find((b) => rest.every((w) => b.name.toLowerCase().includes(w)));
  };
  const filtered = all.filter((d) => {
    if (group === 'magic' ? !d.rarity : group !== 'all' && !(GROUPS[group] as readonly string[]).includes(d.category)) return false;
    return !words.length || words.every((w) => own(d, w)) || !!namedBase(d);
  });
  const matches = sort === 'name' ? filtered : sortItemDefs(filtered, (d) => d, sort);

  if (preview) {
    const { def, base } = preview;
    return (
      <Card title={t('items.addTitle', { name: base ? `${def.name} (${base.name})` : def.name })}>
        <T kind="muted">{`${itemSubtitle(t, def)} · ${bookName(lib.packs, def.source, 'item', !!def.rarity)}`}</T>
        {def.text ? <RulesText text={locText(def, language)} /> : null}
        {base?.weapon ? <TermText kind="muted" properties text={[base.weapon.damage, ...base.weapon.properties].join(', ')} /> : null}
        {measurable(itemFromDef(def, base), def) ? <DecimalField label={t('worth.addLabel')} value={worth} onChange={setWorth} /> : null}
        <Row>
          <Button
            label={t('items.addConfirm')}
            onPress={() => {
              const item = itemFromDef(def, base);
              onDone(worth ? { ...item, name: baseName(item.name), quantity: 1, gpAmount: worth } : item);
            }}
          />
          <Button kind="secondary" label={t('items.back')} onPress={() => setPreview(undefined)} />
        </Row>
      </Card>
    );
  }

  if (pending) {
    const options = baseItemOptions(lib, pending);
    return (
      <Card title={t('items.pickBase', { name: pending.name })}>
        <Row>
          {options.map((b) => (
            <Chip key={b.id} label={b.name} selected={false} onPress={() => {
                setPreview({ def: pending, base: b });
                setPending(undefined);
              }} />
          ))}
        </Row>
        <Button kind="secondary" label={t('common.cancel')} onPress={() => setPending(undefined)} />
      </Card>
    );
  }

  return (
    <View ref={top} collapsable={false}>
    <Card title={t('items.catalogue')}>
      <Field label={t('items.search')} value={query} onChangeText={(v) => {
          setQuery(v);
          setLimit(PAGE);
        }} autoFocus />
      <Row>
        {(Object.keys(GROUPS) as Group[]).map((g) => (
          <Chip key={g} label={t(`items.groups.${g}`)} selected={group === g} onPress={() => {
              setGroup(g);
              setLimit(PAGE);
            }} />
        ))}
      </Row>
      <Row>
        <T kind="label">{t('compendium.sortBy')}</T>
        {ITEM_DEF_SORTS.map((s) => (
          <Chip key={s} label={t(`inventory.sort.${s}`)} selected={sort === s} onPress={() => {
              setSort(s);
              setLimit(PAGE);
            }} />
        ))}
      </Row>
      <T kind="muted">{t('items.found', { count: matches.length })}</T>
      {matches.slice(0, limit).map((d) => (
        <Pressable
          key={d.id}
          accessibilityRole="button"
          onPress={() => {
            const named = namedBase(d);
            const options = d.baseItem ? (bases.get(d.id) ?? []) : [];
            if (named) setPreview({ def: d, base: named });
            else if (options.length > 1) setPending(d);
            else setPreview({ def: d, base: options[0] });
          }}
          style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingHorizontal: Space.sm, borderRadius: Radius.md, backgroundColor: pressed ? c.surfaceAlt : 'transparent' })}>
          <T style={{ fontWeight: '600' }}>{namedBase(d) ? `${loc(d, 'en')} (${namedBase(d)!.name})` : loc(d, 'en')}</T>
          <T kind="muted">{`${itemSubtitle(t, d)} · ${bookName(lib.packs, d.source, 'item', !!d.rarity)}`}</T>
        </Pressable>
      ))}
      <View style={{ gap: Space.sm }}>
        {matches.length > limit ? <Button kind="secondary" label={t('items.more')} onPress={() => setLimit(limit + PAGE)} /> : null}
        <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
      </View>
    </Card>
    </View>
  );
}
