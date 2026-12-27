/** Features grouped by level, each with its choices underneath; tap a feature to read its rules text. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useI18n } from '@/i18n';
import { groupChoices, isTopFeature, type Library, type ResolvedChoice, type ResolvedFeature } from '@/rules/builder';
import { T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import { ChoiceCard } from './ChoiceCard';
import { loc, locText } from './labels';

export function FeatureList({
  features,
  choices,
  lib,
  onChange,
  byLevel = true,
}: {
  features: ResolvedFeature[];
  choices: ResolvedChoice[];
  lib: Library;
  onChange: (key: string, picks: string[]) => void;
  byLevel?: boolean;
}) {
  const { t } = useI18n();
  const tops = features.filter((f) => isTopFeature(f.key));
  const { byFeature, loose } = groupChoices(tops, choices);
  const levels = byLevel ? [...new Set(tops.map((f) => f.level))].sort((a, b) => a - b) : [0];

  return (
    <View style={{ gap: Space.md }}>
      {loose.map((ch) => (
        <ChoiceCard key={ch.key} choice={ch} lib={lib} onChange={onChange} />
      ))}
      {levels.map((level) => (
        <View key={level} style={{ gap: Space.sm }}>
          {byLevel ? <T kind="label">{t('builder.featuresAt', { level })}</T> : null}
          {tops
            .filter((f) => !byLevel || f.level === level)
            .map((f) => (
              <FeatureRow key={f.key} feature={f} choices={byFeature.get(f.key) ?? []} lib={lib} onChange={onChange} />
            ))}
        </View>
      ))}
    </View>
  );
}

function FeatureRow({ feature, choices, lib, onChange }: { feature: ResolvedFeature; choices: ResolvedChoice[]; lib: Library; onChange: (key: string, picks: string[]) => void }) {
  const { t, language } = useI18n();
  const c = useColors();
  const [open, setOpen] = useState(false);
  const left = choices.reduce((s, ch) => s + ch.remaining, 0);
  return (
    <View style={{ gap: Space.sm, padding: Space.md, borderRadius: Radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ flexDirection: 'row', gap: Space.sm, alignItems: 'center' }}>
        <T style={{ fontWeight: '700', flex: 1 }}>{loc(feature, language)}</T>
        {feature.optional ? <T kind="label">{t('builder.optional.tag')}</T> : null}
        {feature.uses ? <T kind="muted">×{feature.uses.max}</T> : null}
        {left > 0 ? (
          <T kind="label" style={{ color: c.accent }}>
            {t('builder.left', { count: left })}
          </T>
        ) : null}
        <T kind="muted">{open ? '▴' : '▾'}</T>
      </Pressable>
      {open ? <T kind="muted">{locText({ text: feature.text, tr: feature.tr }, language)}</T> : null}
      {choices.map((ch) => (
        <ChoiceCard key={ch.key} choice={ch} lib={lib} onChange={onChange} />
      ))}
    </View>
  );
}
