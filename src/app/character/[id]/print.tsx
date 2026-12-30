import * as Print from 'expo-print';
import { Stack, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { ActivityIndicator, Platform } from 'react-native';

import { showAlert } from '@/ui/alert';
import { useLibrary } from '@/builder/useLibrary';
import { useCharacter } from '@/data/hooks';
import { useI18n } from '@/i18n';
import { LANGUAGES, type Language } from '@/i18n/translate';
import { printHtmlOnWeb } from '@/print/webPrint';
import { classListSpells } from '@/print/classSpells';
import { buildSheetHtml, defaultPrintOptions, PAPER_SIZE, presetOptions, PRINT_PRESETS, PRINT_SECTIONS, type Paper, type PrintOptions, type PrintPreset, type PrintSection } from '@/print/sheet';
import type { Character } from '@/rules';
import { Button, Card, Chip, Row, Screen, SwitchRow, T } from '@/ui/kit';

const SECTION_LABEL = {
  core: 'print.sectionCore',
  profile: 'print.sectionProfile',
  features: 'print.sectionFeatures',
  spells: 'print.sectionSpells',
  companions: 'print.sectionCompanions',
  wildShape: 'print.sectionWildShape',
  notes: 'print.sectionNotes',
  gear: 'print.sectionGear',
} as const satisfies Record<PrintSection, string>;

/** iOS ignores CSS page margins, so pass them in points (about 9 mm). */
const IOS_MARGINS = { top: 26, right: 26, bottom: 26, left: 26 };

export default function PrintCharacter() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { character } = useCharacter(id);
  if (!character) return <Screen>{null}</Screen>;
  return <PrintForm key={character.id} ch={character} />;
}

function PrintForm({ ch }: { ch: Character }) {
  const { t, language } = useI18n();
  const [opts, setOpts] = useState<PrintOptions>(() => defaultPrintOptions(ch, language));
  const [busy, setBusy] = useState(false);
  const [preset, setPreset] = useState<PrintPreset | undefined>(undefined);
  const lib = useLibrary();
  const set = (patch: Partial<PrintOptions>) => {
    setOpts({ ...opts, ...patch });
    setPreset(undefined);
  };
  const pick = (p: PrintPreset) => {
    setOpts(presetOptions(ch, opts, p));
    setPreset(p);
  };

  const job = () => ({
    html: buildSheetHtml(ch, opts, lib.beasts, opts.allClassSpells ? classListSpells(ch, lib) : []),
    ...PAPER_SIZE[opts.paper],
    ...(Platform.OS === 'ios' ? { margins: IOS_MARGINS } : {}),
  });

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      showAlert(t('print.title'), t('print.failed', { error: e instanceof Error ? e.message : String(e) }));
    } finally {
      setBusy(false);
    }
  }

  const print = () => run(() => (Platform.OS === 'web' ? printHtmlOnWeb(job().html) : Print.printAsync(job())));
  const share = () =>
    run(async () => {
      // The browser's print dialog has "Save as PDF": there is no share sheet to send a file to.
      if (Platform.OS === 'web') return printHtmlOnWeb(job().html);
      const { uri } = await Print.printToFileAsync(job());
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: ch.name });
    });

  const noPages = !PRINT_SECTIONS.some((s) => opts.sections[s]);

  return (
    <Screen>
      <Stack.Screen options={{ title: t('print.title') }} />
      <T kind="muted">{t('print.intro')}</T>

      <Card title={t('print.mode')}>
        <Row>
          <Chip label={t('print.filled')} selected={opts.mode === 'filled'} onPress={() => set({ mode: 'filled' })} />
          <Chip label={t('print.blank')} selected={opts.mode === 'blank'} onPress={() => set({ mode: 'blank' })} />
        </Row>
      </Card>

      {opts.mode === 'filled' && (
        <Card title={t('print.presets')}>
          <T kind="muted">{t('print.presetsHint')}</T>
          <Row>
            {PRINT_PRESETS.map((p) => (
              <Chip key={p} label={t(`print.preset.${p}`)} selected={preset === p} onPress={() => pick(p)} />
            ))}
          </Row>
          {preset && <T kind="muted">{t(`print.presetHint.${preset}`)}</T>}
        </Card>
      )}

      <Card title={t('print.sections')}>
        {PRINT_SECTIONS.map((s) => (
          <SwitchRow key={s} label={t(SECTION_LABEL[s])} value={opts.sections[s]} onChange={(on) => set({ sections: { ...opts.sections, [s]: on } })} />
        ))}
        {opts.mode === 'filled' && opts.fillOnly ? (
          <>
            <T kind="muted">{t('print.fillOnly', { pages: opts.fillOnly.map((s) => t(SECTION_LABEL[s])).join(', ') })}</T>
            <SwitchRow label={t('print.fillOthers')} value={false} onChange={() => set({ fillOnly: undefined })} />
          </>
        ) : null}
        <SwitchRow label={t('print.reference')} value={opts.reference} onChange={(reference) => set({ reference })} />
        <T kind="muted">{t('print.referenceHint')}</T>
      </Card>

      {opts.mode === 'filled' && (opts.sections.features || opts.sections.spells) && (
        <Card title={t('print.layout')}>
          {opts.sections.features && (
            <>
              <SwitchRow label={t('print.keyFeaturesOnly')} value={opts.keyFeaturesOnly} onChange={(keyFeaturesOnly) => set({ keyFeaturesOnly })} />
              <T kind="muted">{t('print.keyFeaturesOnlyHint')}</T>
            </>
          )}
          {opts.sections.spells && (
            <>
              <SwitchRow label={t('print.extrasFirst')} value={opts.extrasFirst} onChange={(extrasFirst) => set({ extrasFirst })} />
              <T kind="muted">{t('print.extrasFirstHint')}</T>
              <SwitchRow label={t('print.blankPrepared')} value={opts.blankPrepared} onChange={(blankPrepared) => set({ blankPrepared })} />
              <T kind="muted">{t('print.blankPreparedHint')}</T>
              <SwitchRow label={t('print.spellList')} value={opts.spellList} onChange={(spellList) => set({ spellList })} />
              <T kind="muted">{t('print.spellListHint')}</T>
              <SwitchRow label={t('print.allClassSpells')} value={!!opts.allClassSpells} onChange={(allClassSpells) => set({ allClassSpells })} />
              <T kind="muted">{t('print.allClassSpellsHint')}</T>
              <SwitchRow label={t('print.blankNumbers')} value={!!opts.blankNumbers} onChange={(blankNumbers) => set({ blankNumbers })} />
              <T kind="muted">{t('print.blankNumbersHint')}</T>
            </>
          )}
        </Card>
      )}

      <Card title={t('print.extraCards')}>
        <T kind="muted">{t('print.extraCardsHint')}</T>
        <Row>
          {[0, 2, 4, 8].map((n) => (
            <Chip key={n} label={String(n)} selected={opts.extraCards === n} onPress={() => set({ extraCards: n })} />
          ))}
        </Row>
        <T kind="label">{t('print.notesPages')}</T>
        <Row>
          {[1, 2, 3].map((n) => (
            <Chip key={n} label={String(n)} selected={opts.notesPages === n} onPress={() => set({ notesPages: n })} />
          ))}
        </Row>
      </Card>

      <Card title={t('print.language')}>
        <Row>
          {LANGUAGES.map((l: Language) => (
            <Chip key={l} label={l === 'en' ? t('settings.english') : t('settings.turkish')} selected={opts.language === l} onPress={() => set({ language: l })} />
          ))}
        </Row>
        <T kind="label">{t('print.paper')}</T>
        <Row>
          {(['a4', 'letter'] as Paper[]).map((p) => (
            <Chip key={p} label={t(`print.${p}`)} selected={opts.paper === p} onPress={() => set({ paper: p })} />
          ))}
        </Row>
      </Card>

      {busy ? (
        <Row>
          <ActivityIndicator />
          <T kind="muted">{t('print.working')}</T>
        </Row>
      ) : (
        <Row>
          <Button label={t('print.print')} onPress={print} disabled={noPages} />
          <Button kind="secondary" label={t('print.share')} onPress={share} disabled={noPages} />
        </Row>
      )}
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';
