import * as Print from 'expo-print';
import { CharacterMissing } from '@/ui/CharacterMissing';
import { Stack, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Platform } from 'react-native';

import { showAlert } from '@/ui/alert';
import { useLibrary } from '@/builder/useLibrary';
import { useCharacter } from '@/data/hooks';
import { useI18n } from '@/i18n';
import { printHtmlOnWeb } from '@/print/webPrint';
import { classListSpells } from '@/print/classSpells';
import { buildSheetHtml, defaultPrintOptions, PAGE_SIZE, presetOptions, PRINT_PRESETS, PRINT_SECTIONS, FEATURE_CARD_CHOICES, SPELL_CARD_CHOICES, statBlocks, type PrintOptions, type PrintPreset, type PrintSection } from '@/print/sheet';
import { isPortrait, type Character } from '@/rules';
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

/** The sheet draws its own margins: print edge to edge. */
const NO_MARGINS = { top: 0, right: 0, bottom: 0, left: 0 };

export default function PrintCharacter() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { character, loaded } = useCharacter(id);
  if (!character) return <CharacterMissing loaded={loaded} />;
  return <PrintForm key={character.id} ch={character} />;
}

function PrintForm({ ch }: { ch: Character }) {
  const { t } = useI18n();
  const lib = useLibrary();
  const [opts, setOpts] = useState<PrintOptions>(() => defaultPrintOptions(ch, lib.beasts));
  const [busy, setBusy] = useState(false);
  const [preset, setPreset] = useState<PrintPreset | undefined>(undefined);
  const listSpells = useMemo(() => classListSpells(ch, lib), [ch, lib]);
  // Stat blocks: the character's own summoning spells, and the class-list ones it has not prepared.
  const ownBlocks = useMemo(() => statBlocks(ch, [], lib.beasts).length, [ch, lib.beasts]);
  const moreBlocks = useMemo(() => statBlocks(ch, listSpells, lib.beasts).length - ownBlocks, [ch, listSpells, lib.beasts, ownBlocks]);
  const set = (patch: Partial<PrintOptions>) => {
    setOpts({ ...opts, ...patch });
    setPreset(undefined);
  };
  const pick = (p: PrintPreset) => {
    setOpts(presetOptions(ch, opts, p));
    setPreset(p);
  };

  const job = () => ({
    html: buildSheetHtml(ch, opts, lib.beasts, opts.allClassSpells ? listSpells : [], lib, listSpells),
    ...PAGE_SIZE,
    ...(Platform.OS === 'ios' ? { margins: NO_MARGINS } : {}),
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

      {opts.mode === 'filled' && (
        <Card title={t('print.sections')}>
          <T kind="muted">{t('print.sectionsHint')}</T>
          {PRINT_SECTIONS.map((s) => (
            <SwitchRow key={s} label={t(SECTION_LABEL[s])} value={opts.sections[s]} onChange={(on) => set({ sections: { ...opts.sections, [s]: on } })} />
          ))}
          {opts.mode === 'filled' && opts.fillOnly ? (
            <>
              <T kind="muted">{t('print.fillOnly', { pages: opts.fillOnly.map((s) => t(SECTION_LABEL[s])).join(', ') })}</T>
              <SwitchRow label={t('print.fillOthers')} value={false} onChange={() => set({ fillOnly: undefined })} />
            </>
          ) : null}
        </Card>
      )}

      {(opts.mode === 'blank' || opts.sections.features) && (
        <Card title={t('print.featureCards')}>
          <Row>
            {FEATURE_CARD_CHOICES.map((n) => (
              <Chip key={n} label={t(n === 10 ? 'print.spellCardsSheet' : 'print.spellCardsN', { n })} selected={(opts.featureCards ?? 10) === n} onPress={() => set({ featureCards: n })} />
            ))}
          </Row>
          <T kind="muted">{t('print.featureCardsHint')}</T>
        </Card>
      )}

      {(opts.mode === 'blank' || opts.sections.spells) && (
        <Card title={t('print.spellCards')}>
          <Row>
            {SPELL_CARD_CHOICES.map((n) => (
              <Chip key={n} label={t(n === 12 ? 'print.spellCardsSheet' : 'print.spellCardsN', { n })} selected={(opts.spellCards ?? 12) === n} onPress={() => set({ spellCards: n })} />
            ))}
          </Row>
          <T kind="muted">{t('print.spellCardsHint')}</T>
        </Card>
      )}

      {opts.mode === 'filled' && opts.sections.notes && (ownBlocks > 0 || moreBlocks > 0) && (
        <Card title={t('print.statBlocksTitle')}>
          {ownBlocks > 0 ? (
            <>
              <SwitchRow label={t('print.statBlocks')} value={!!opts.statBlocks} onChange={(on) => set({ statBlocks: on })} />
              <T kind="muted">{t('print.statBlocksHint')}</T>
            </>
          ) : null}
          {moreBlocks > 0 ? (
            <>
              <SwitchRow label={t('print.unpreparedStatBlocks')} value={!!opts.unpreparedStatBlocks} onChange={(on) => set({ unpreparedStatBlocks: on })} />
              <T kind="muted">{t('print.unpreparedStatBlocksHint', { count: moreBlocks })}</T>
            </>
          ) : null}
        </Card>
      )}

      {opts.mode === 'filled' && opts.sections.profile && isPortrait(ch.profile?.portrait) && (
        <Card title={t('print.portraitTitle')}>
          <SwitchRow label={t('print.portrait')} value={opts.portrait !== false} onChange={(portrait) => set({ portrait })} />
          <T kind="muted">{t('print.portraitHint')}</T>
        </Card>
      )}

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
              <SwitchRow label={t('print.allClassSpells')} value={!!opts.allClassSpells} onChange={(allClassSpells) => set({ allClassSpells })} />
              <T kind="muted">{t('print.allClassSpellsHint')}</T>
              <SwitchRow label={t('print.blankNumbers')} value={!!opts.blankNumbers} onChange={(blankNumbers) => set({ blankNumbers })} />
              <T kind="muted">{t('print.blankNumbersHint')}</T>
            </>
          )}
        </Card>
      )}

      {busy ? (
        <Row>
          <ActivityIndicator />
          <T kind="muted">{t('print.working')}</T>
        </Row>
      ) : (
        <Row>
          <Button label={t('print.print')} onPress={print} />
          <Button kind="secondary" label={t('print.share')} onPress={share} />
        </Row>
      )}
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';
