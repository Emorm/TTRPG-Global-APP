import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Switch } from 'react-native';

import { confirmThen, showAlert } from '@/ui/alert';
import { useCampaign } from '@/data/hooks';
import { deleteCampaign } from '@/db/db';
import { useI18n } from '@/i18n';
import { advanceClock, ALL_MODULES, buildRuleSet, isClockFull, type Campaign, type DoomClock } from '@/rules';
import { Button, Card, Chip, Field, Pips, Row, Screen, T } from '@/ui/kit';
import { useColors } from '@/ui/theme';

const SEGMENT_CHOICES = [4, 6, 8];

export default function CampaignScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const c = useColors();
  const db = useSQLiteContext();
  const { campaign, loaded, update } = useCampaign(id);
  const [clockLabel, setClockLabel] = useState('');
  const [segments, setSegments] = useState(6);

  if (!campaign) {
    return <Screen>{loaded ? <T kind="muted">{t('sheet.notFound')}</T> : null}</Screen>;
  }

  const rules = buildRuleSet(campaign.modules);
  const save = (patch: Partial<Campaign>) => update({ ...campaign, ...patch });

  function toggleModule(moduleId: string, on: boolean) {
    const modules = on ? [...campaign!.modules, moduleId] : campaign!.modules.filter((m) => m !== moduleId);
    save({ modules });
  }

  function setClock(index: number, clock: DoomClock | undefined) {
    const doomClocks = [...campaign!.doomClocks];
    if (clock) doomClocks[index] = clock;
    else doomClocks.splice(index, 1);
    save({ doomClocks });
  }

  function addClock() {
    save({ doomClocks: [...campaign!.doomClocks, { label: clockLabel.trim(), segments, filled: 0 }] });
    setClockLabel('');
  }

  function confirmDelete() {
    showAlert(t('common.delete'), t('campaigns.deleteConfirm', { name: campaign!.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteCampaign(db, campaign!.id);
          router.back();
        },
      },
    ]);
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: campaign.name }} />

      <Card title={t('campaigns.modules')}>
        {ALL_MODULES.map((m) => (
          <Row key={m.id} style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
            <Row style={{ flex: 1, flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
              <T style={{ fontWeight: '700' }}>{t(m.nameKey)}</T>
              <T kind="muted">{t(m.descriptionKey)}</T>
            </Row>
            <Switch
              accessibilityLabel={t(m.nameKey)}
              value={m.locked || campaign.modules.includes(m.id)}
              disabled={m.locked}
              onValueChange={(on) => toggleModule(m.id, on)}
              trackColor={{ true: c.accent, false: c.border }}
              thumbColor={c.surface}
            />
          </Row>
        ))}
      </Card>

      {rules.doomClock ? (
        <Card title={t('campaigns.doomClocks')}>
          {campaign.doomClocks.map((clock, i) => (
            <Card key={i} style={{ backgroundColor: c.surfaceAlt }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T style={{ fontWeight: '700', flexShrink: 1 }}>{clock.label}</T>
                <T kind="muted">{t('campaigns.segments', { filled: clock.filled, segments: clock.segments })}</T>
              </Row>
              <Pips filled={clock.filled} total={clock.segments} color={isClockFull(clock) ? c.danger : c.gold} />
              {isClockFull(clock) ? <T style={{ color: c.danger, fontWeight: '700' }}>{t('campaigns.clockFull')}</T> : null}
              <Row>
                <Button kind="secondary" label="−" accessibilityLabel={`${clock.label}: −1`} style={{ minWidth: 44 }} disabled={clock.filled === 0} onPress={() => setClock(i, advanceClock(clock, -1))} />
                <Button kind="secondary" label="+" accessibilityLabel={`${clock.label}: +1`} style={{ minWidth: 44 }} disabled={isClockFull(clock)} onPress={() => setClock(i, advanceClock(clock, 1))} />
                <Button kind="secondary" label={t('common.delete')} onPress={() => confirmThen(t('common.delete'), t('common.deleteAsk', { name: clock.label }), t('common.delete'), t('common.cancel'), () => setClock(i, undefined))} />
              </Row>
            </Card>
          ))}
          <Field label={t('campaigns.clockLabel')} value={clockLabel} onChangeText={setClockLabel} />
          <Row>
            {SEGMENT_CHOICES.map((n) => (
              <Chip key={n} label={String(n)} selected={segments === n} onPress={() => setSegments(n)} />
            ))}
          </Row>
          <Button label={t('campaigns.addClock')} disabled={!clockLabel.trim()} onPress={addClock} />
        </Card>
      ) : null}

      <Button kind="danger" label={t('common.delete')} onPress={confirmDelete} />
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';
