import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useCharacter } from '@/data/hooks';
import { usePrefs } from '@/data/prefs';
import { useI18n } from '@/i18n';
import { isDead, type VitalsResult } from '@/rules';
import { ActionsTab } from '@/sheet/ActionsTab';
import { BackgroundTab } from '@/sheet/BackgroundTab';
import { describeEvent, type RollLines, type SheetContext } from '@/sheet/context';
import { FeaturesTab, NotesTab } from '@/sheet/FeaturesTab';
import { InventoryTab } from '@/sheet/InventoryTab';
import { DiceFab, SheetHeader } from '@/sheet/Header';
import { DeathSaves } from '@/sheet/Overview';
import type { Section } from '@/sheet/sections';
import { SkillsTab } from '@/sheet/SkillsTab';
import { SpellsTab } from '@/sheet/SpellsTab';
import { AbilitiesSection, DefensesSection, TrainingSection } from '@/sheet/StatsSections';
import { Card, Screen, T, Toast } from '@/ui/kit';

export default function CharacterSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, language } = useI18n();
  const { character: ch, rules, loaded, update, undo, redo, canUndo, canRedo } = useCharacter(id);
  const { expert } = usePrefs();
  const [messages, setMessages] = useState<string[]>([]);
  const [section, setSection] = useState<Section>('abilities');
  const [reroll, setReroll] = useState<RollLines['reroll']>();
  const hideMessages = useCallback(() => {
    setMessages([]);
    setReroll(undefined);
  }, []);
  const show = (lines: string[]) => {
    setMessages(lines);
    setReroll(() => (lines as RollLines).reroll);
  };

  if (!ch) {
    return <Screen>{loaded ? <T kind="muted">{t('sheet.notFound')}</T> : null}</Screen>;
  }

  const ctx: SheetContext = {
    ch,
    rules,
    t,
    language,
    save: (next) => void update(next),
    report: show,
    apply: (result: VitalsResult, extra: string[] = []) => {
      void update(result.character);
      const lines = [...extra, ...result.events.map((e) => describeEvent(t, e))];
      if (lines.length) show(lines);
    },
    expert,
    goTo: setSection,
    history: {
      undo: () => void undo().then((ok) => setMessages([t(ok ? 'history.undone' : 'history.nothingToUndo')])),
      redo: () => void redo().then((ok) => ok && setMessages([t('history.redone')])),
      canUndo,
      canRedo,
    },
  };

  // Heroic Inspiration: spend it to roll the last D20 Test again; the new roll counts.
  const action =
    reroll && ch.heroicInspiration
      ? {
          label: t('sheet.rerollInspiration'),
          onPress: () => {
            void update({ ...ch, heroicInspiration: false });
            show([t('sheet.rerolled'), ...reroll()]);
            setReroll(undefined);
          },
        }
      : undefined;
  const toast = <Toast messages={messages} onHide={hideMessages} action={action} />;
  // At 0 HP the death saves stay on top of every section until the character is stable, healed or dead.
  const dying = ch.hp.current === 0 && !isDead(ch);

  return (
    <Screen overlay={<><DiceFab />{toast}</>} scrollKey={section} header={<SheetHeader ctx={ctx} section={section} onSection={setSection} toast={toast} />}>
      <Stack.Screen options={{ title: ch.name }} />
      {dying ? (
        <Card>
          <DeathSaves ctx={ctx} />
        </Card>
      ) : null}
      {section === 'abilities' ? <AbilitiesSection ctx={ctx} /> : null}
      {section === 'skills' ? <SkillsTab ctx={ctx} /> : null}
      {section === 'actions' ? <ActionsTab ctx={ctx} toast={toast} /> : null}
      {section === 'spells' ? <SpellsTab ctx={ctx} /> : null}
      {section === 'inventory' ? <InventoryTab ctx={ctx} /> : null}
      {section === 'features' ? <FeaturesTab ctx={ctx} /> : null}
      {section === 'defenses' ? <DefensesSection ctx={ctx} /> : null}
      {section === 'training' ? <TrainingSection ctx={ctx} /> : null}
      {section === 'background' ? <BackgroundTab ctx={ctx} /> : null}
      {section === 'notes' ? <NotesTab ctx={ctx} /> : null}
      {/* Room under the last card so the dice button doesn't cover it. */}
      <View style={{ height: 56 }} />
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';
