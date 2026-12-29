/** Small tags under a content entry: rules version (2014, UA), world, and what it does (Summon, Healing…). */
import { View } from 'react-native';

import type { Tagged } from '@/content/types';
import { useI18n, type TKey } from '@/i18n';
import type { Library } from '@/rules/builder';
import { entryTags, type EntryTags } from '@/rules/tags';
import { T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

/** Mechanic tags that have a display name; others (creature subtypes like 'demon') stay internal. */
export const SHOWN_TAGS = ['damage', 'healing', 'summon', 'control', 'buff', 'debuff', 'defense', 'movement', 'detection', 'social', 'utility', 'shapechange'] as const;

export function worldName(t: ReturnType<typeof useI18n>['t'], setting: string): string {
  const key = `worlds.${setting}` as TKey;
  const name = t(key);
  return name === key ? setting : name;
}

export function TagLine({ entry, lib, version = true }: { entry: (Tagged & { source: string }) | undefined; lib: Library; version?: boolean }) {
  if (!entry) return null;
  return <Tags tags={entryTags(entry, lib.packs)} version={version} />;
}

export function Tags({ tags, version = true }: { tags: EntryTags; version?: boolean }) {
  const { t } = useI18n();
  const c = useColors();
  const shown = tags.tags.filter((x) => (SHOWN_TAGS as readonly string[]).includes(x));
  const old = version && tags.version !== '2024';
  if (!old && !tags.setting && !shown.length) return null;
  const pill = (label: string, color: string) => (
    <View key={label} style={{ paddingHorizontal: Space.xs + 2, paddingVertical: 1, borderRadius: Radius.sm, borderWidth: 1, borderColor: color }}>
      <T style={{ fontSize: 12, color }}>{label}</T>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Space.xs }}>
      {old ? pill(t(`rulesVersions.${tags.version}`), c.danger) : null}
      {tags.setting ? pill(`⚑ ${worldName(t, tags.setting)}`, c.accent) : null}
      {shown.map((x) => pill(t(`mechTags.${x}` as TKey), c.muted))}
    </View>
  );
}

/** The world as text (" · ⚑ Eberron"), for rows that only show text. Empty when it has none. */
export function worldSuffix(t: ReturnType<typeof useI18n>['t'], entry: Tagged & { source: string }, lib: Library): string {
  const { setting } = entryTags(entry, lib.packs);
  return setting ? ` · ⚑ ${worldName(t, setting)}` : '';
}
