import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { useCharacter } from '@/data/hooks';
import { useI18n } from '@/i18n';
import type { VitalsResult } from '@/rules';
import { ActionsTab } from '@/sheet/ActionsTab';
import { BackgroundTab } from '@/sheet/BackgroundTab';
import { describeEvent, type SheetContext } from '@/sheet/context';
import { FeaturesTab, NotesTab } from '@/sheet/FeaturesTab';
import { InventoryTab } from '@/sheet/InventoryTab';
import { Abilities, HitPoints, QuickStats, SummaryRow } from '@/sheet/Overview';
import { SkillsTab } from '@/sheet/SkillsTab';
import { SpellsTab } from '@/sheet/SpellsTab';
import { Conditions, Rests } from '@/sheet/Status';
import { Screen, SegmentedTabs, T, Toast } from '@/ui/kit';

type Tab = 'skills' | 'actions' | 'spells' | 'inventory' | 'features' | 'background' | 'notes';

export default function CharacterSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const { character: ch, rules, loaded, update } = useCharacter(id);
  const [messages, setMessages] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>('skills');
  const hideMessages = useCallback(() => setMessages([]), []);

  if (!ch) {
    return <Screen>{loaded ? <T kind="muted">{t('sheet.notFound')}</T> : null}</Screen>;
  }

  const ctx: SheetContext = {
    ch,
    rules,
    t,
    save: (next) => void update(next),
    report: setMessages,
    apply: (result: VitalsResult, extra: string[] = []) => {
      void update(result.character);
      const lines = [...extra, ...result.events.map((e) => describeEvent(t, e))];
      if (lines.length) setMessages(lines);
    },
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'skills', label: t('sheet.tabSkills') },
    { key: 'actions', label: t('sheet.tabActions') },
    { key: 'spells', label: t('sheet.tabSpells') },
    { key: 'inventory', label: t('sheet.tabInventory') },
    { key: 'features', label: t('sheet.tabFeatures') },
    { key: 'background', label: t('sheet.tabBackground') },
    { key: 'notes', label: t('sheet.tabNotes') },
  ];

  return (
    <Screen overlay={<Toast messages={messages} onHide={hideMessages} />}>
      <Stack.Screen options={{ title: ch.name }} />
      <SummaryRow ctx={ctx} />
      <QuickStats ctx={ctx} />
      <HitPoints ctx={ctx} />
      <Abilities ctx={ctx} />
      <Conditions ctx={ctx} />
      <Rests ctx={ctx} />
      <SegmentedTabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'skills' ? <SkillsTab ctx={ctx} /> : null}
      {tab === 'actions' ? <ActionsTab ctx={ctx} /> : null}
      {tab === 'spells' ? <SpellsTab ctx={ctx} /> : null}
      {tab === 'inventory' ? <InventoryTab ctx={ctx} /> : null}
      {tab === 'features' ? <FeaturesTab ctx={ctx} /> : null}
      {tab === 'background' ? <BackgroundTab ctx={ctx} /> : null}
      {tab === 'notes' ? <NotesTab ctx={ctx} /> : null}
    </Screen>
  );
}
