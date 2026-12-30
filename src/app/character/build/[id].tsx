/**
 * The character builder. `id` is "new" for a new character, or a character's id to level it up or
 * change its choices. The build is kept in memory until Save, then written to the sheet.
 */
import { router, Stack, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { showAlert } from '@/ui/alert';
import { AbilitiesStep, BackgroundStep, ClassStep, EquipmentStep, FinishStep, SpeciesStep } from '@/builder/Steps';
import { valueLabel } from '@/builder/labels';
import { useLibrary } from '@/builder/useLibrary';
import { useCharacter } from '@/data/hooks';
import { saveCharacter } from '@/db/db';
import { useI18n } from '@/i18n';
import { newCharacter, type Character } from '@/rules';
import { PREMADES } from '@/content/premades';
import { applyStartingEquipment, premadeBuild, BUILDER_STEPS, defaultBase, dropGrantedPicks, newBuild, pendingByStep, resolve, setChoice, setOptionalEnabled, type Build, type BuilderStep, type DroppedPick } from '@/rules/builder';
import { Hint } from '@/ui/Hint';
import { Button, Card, Screen, SegmentedTabs, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

export default function BuilderScreen() {
  const { id, step, premade, level } = useLocalSearchParams<{ id: string; step?: BuilderStep; premade?: string; level?: string }>();
  const { t } = useI18n();
  if (id === 'new' && premade) return <PremadeBuilder id={premade} level={Number(level) || 1} />;
  if (id === 'new') return <Builder initialBuild={{ ...newBuild(), base: defaultBase() }} initialStep="class" />;
  return <ExistingBuilder id={id} step={step} title={t('builder.title')} />;
}

/** A ready-made character: every pick already made, opened on the last step to name it and save. */
function PremadeBuilder({ id, level }: { id: string; level: number }) {
  const lib = useLibrary();
  const p = PREMADES.find((x) => x.id === id);
  const initial = useMemo(() => (p ? premadeBuild(p, lib, level) : { ...newBuild(), base: defaultBase() }), [p, lib, level]);
  return <Builder initialBuild={initial} initialStep={p ? 'finish' : 'class'} initialName={p?.name} premade={p?.id} />;
}

function ExistingBuilder({ id, step, title }: { id: string; step?: BuilderStep; title: string }) {
  const { character, update, rules, loaded } = useCharacter(id);
  if (!character || !loaded) return <Screen title={title}>{null}</Screen>;
  const build = character.build ?? { ...newBuild(), base: defaultBase() };
  // Optional class features start on or off from the campaign's rules; the player can switch them.
  const initialBuild = build.optional?.enabled === undefined ? setOptionalEnabled(build, rules.optionalFeatures) : build;
  return <Builder key={character.id} character={character} initialBuild={initialBuild} initialStep={step ?? 'class'} onUpdate={update} />;
}

function Builder({
  character,
  initialBuild,
  initialStep,
  onUpdate,
  initialName,
  premade,
}: {
  initialName?: string;
  /** Made from this ready-made character: remembered so it can be reset to it. */
  premade?: string;
  character?: Character;
  initialBuild: Build;
  initialStep: BuilderStep;
  onUpdate?: (c: Character) => Promise<void>;
}) {
  const { t, language } = useI18n();
  const db = useSQLiteContext();
  const lib = useLibrary();
  const [build, setBuild] = useState(initialBuild);
  // Picks taken back by the last change, because something chosen since gives them outright.
  const [dropped, setDropped] = useState<DroppedPick[]>([]);
  const [step, setStep] = useState<BuilderStep>(initialStep);
  const res = useMemo(() => resolve(build, lib), [build, lib]);
  const pending = pendingByStep(build, res);
  const totalPending = BUILDER_STEPS.reduce((s, k) => s + pending[k], 0);

  // Leaving with unsaved changes asks first (the build only reaches the sheet on Save); on web
  // the hook also adds the browser's "leave page?" prompt. Leave on purpose only through
  // `disablePrevention`, then navigate a moment later: the router only sees the guard is off
  // after that state update lands (navigating at once is blocked again, an endless loop on web).
  const disablePrevention = usePreventRemove(build !== initialBuild, ({ data }) => {
    showAlert(t('builder.discardTitle'), t('builder.discardText'), [
      { text: t('builder.discardKeep'), style: 'cancel' },
      { text: t('builder.discard'), style: 'destructive', onPress: () => leaveThen(() => navigation.dispatch(data.action)) },
    ]);
  });
  const navigation = useNavigation();
  function leaveThen(go: () => void) {
    disablePrevention();
    setTimeout(go, 100);
  }

  function change(next: Build) {
    const out = dropGrantedPicks(next, lib);
    setDropped(out.dropped);
    setBuild(out.build);
  }
  const props = { build, res, lib, update: change, onChoice: (key: string, picks: string[]) => change(setChoice(build, key, picks)) };

  async function save(name: string) {
    const base = character ?? newCharacter({ name, premade });
    const next = applyStartingEquipment({ ...base, name }, build, lib);
    if (onUpdate) {
      await onUpdate(next);
      leaveThen(() => router.back());
    } else {
      await saveCharacter(db, next);
      leaveThen(() => router.replace(`/character/${next.id}`));
    }
  }

  const index = BUILDER_STEPS.indexOf(step);
  const header = (
    <View style={{ gap: Space.xs }}>
      <SegmentedTabs
        tabs={BUILDER_STEPS.map((key) => ({ key, label: pending[key] ? t('builder.stepPending', { step: t(`builder.steps.${key}`), count: pending[key] }) : t(`builder.steps.${key}`) }))}
        value={step}
        onChange={setStep}
      />
      <T kind="muted">{totalPending ? t('builder.summary', { level: res.level, hp: res.maxHp, pending: totalPending }) : t('builder.summaryDone', { level: res.level, hp: res.maxHp })}</T>
    </View>
  );

  return (
    <Screen header={header} scrollKey={step}>
      <Stack.Screen options={{ title: character ? `${character.name} · ${t('builder.title')}` : t('builder.title') }} />
      {dropped.length ? (
        <Card title={t('builder.dropped.title')}>
          {dropped.map((d) => (
            <T key={`${d.key}/${d.value}`}>• {t('builder.dropped.line', { value: d.def ? valueLabel(d.def, d.value, lib, t, language) : d.value, source: d.grantedBy })}</T>
          ))}
        </Card>
      ) : null}
      <Hint text={`hints.build.${step}`} />
      {step === 'class' ? <ClassStep {...props} /> : null}
      {step === 'background' ? <BackgroundStep {...props} /> : null}
      {step === 'species' ? <SpeciesStep {...props} /> : null}
      {step === 'abilities' ? <AbilitiesStep {...props} /> : null}
      {step === 'equipment' ? <EquipmentStep {...props} /> : null}
      {step === 'finish' ? <FinishStep {...props} initialName={character?.name ?? initialName ?? ''} pending={totalPending} onSave={save} isNew={!character} /> : null}
      {index < BUILDER_STEPS.length - 1 ? <Button label={`${t('builder.next')} · ${t(`builder.steps.${BUILDER_STEPS[index + 1]}`)}`} onPress={() => setStep(BUILDER_STEPS[index + 1])} /> : null}
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';
