import { View } from 'react-native';

import {
  canRelentlessEndurance,
  isActive,
  relentlessEndurance,
  revelationEffect,
  roll,
  setFeatureUsed,
  speciesAnnounces,
  speciesDice,
  speciesForms,
  speciesNotes,
  startEffect,
  applyRelentlessEndurance,
  type Feature,
} from '@/rules';
import type { TKey } from '@/i18n/translate';
import { confirmThen } from '@/ui/alert';
import { Button, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

const small = { minHeight: 36, paddingHorizontal: Space.sm };

/**
 * Species traits a plain Use can't do: reminders with the character's numbers, Relentless Endurance
 * at 0 Hit Points, the Celestial Revelation form buttons, roll buttons and a Use button for traits
 * that only announce an action. Renders nothing for other features.
 */
export function SpeciesControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report } = ctx;
  if (feature.origin !== 'species') return null;
  const notes = speciesNotes(ch, feature);
  const dice = speciesDice(ch, feature);
  const forms = speciesForms(ch, feature);
  const relentless = relentlessEndurance(ch)?.id === feature.id;
  const announce = speciesAnnounces(feature);
  if (!notes.length && !dice.length && !forms.length && !relentless && !announce) return null;

  const left = feature.uses ? feature.uses.max - feature.uses.used : 0;
  const formOn = isActive(ch, `feature:${feature.id}`);
  const startForm = (form: (typeof forms)[number]) => {
    const name = t(`species.forms.${form}`);
    confirmThen(t('turn.useTitle'), t('turn.useAsk', { name: feature.name, left: left - 1 }), t('effects.turnOn'), t('common.cancel'), () => {
      const spent = feature.uses ? setFeatureUsed(ch, feature.id, feature.uses.used + 1) : ch;
      save(startEffect(spent, revelationEffect(feature, form)));
      report([t('species.formStarted', { name: feature.name, form: name })]);
    }, false);
  };
  const rollDice = (d: { dice: string; label: string }) => {
    try {
      const r = roll(d.dice);
      report([t('species.rolled', { name: feature.name, total: r.total, dice: d.dice })]);
    } catch {
      report([t('species.rolled', { name: feature.name, total: d.dice, dice: d.dice })]);
    }
  };

  return (
    <View style={{ gap: Space.xs }}>
      {notes.map((n) => (
        <T key={n.key} kind="muted">
          {t(`species.notes.${n.key}` as TKey, n.params)}
        </T>
      ))}
      {relentless && canRelentlessEndurance(ch) ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <T style={{ fontWeight: '700', flexShrink: 1 }}>{t('species.relentlessReady')}</T>
          <Button
            label={t('species.relentlessButton')}
            style={small}
            onPress={() => {
              const next = applyRelentlessEndurance(ch);
              if (!next) return;
              save(next);
              report([t('species.relentlessUsed', { name: feature.name })]);
            }}
          />
        </Row>
      ) : null}
      {forms.length ? (
        <>
          <T kind="muted">{t('species.formsTitle')}</T>
          <Row style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {forms.map((form) => (
              <Button key={form} kind="secondary" style={small} label={t(`species.forms.${form}`)} disabled={formOn || (!!feature.uses && left <= 0)} onPress={() => startForm(form)} />
            ))}
          </Row>
        </>
      ) : null}
      {dice.length || announce ? (
        <Row style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {dice.map((d) => (
            <Button key={d.label} kind="secondary" style={small} label={t(`species.dice.${d.label}` as TKey, { dice: d.dice })} onPress={() => rollDice(d)} />
          ))}
          {announce ? <Button style={small} label={t('turn.use')} onPress={() => report([t('featureUse.usedFree', { name: feature.name })])} /> : null}
        </Row>
      ) : null}
    </View>
  );
}
