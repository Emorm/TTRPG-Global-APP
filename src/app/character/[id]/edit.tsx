import { router, Stack, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { CharacterMissing } from '@/ui/CharacterMissing';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { LANGUAGES, TOOLS } from '@/content/srd/equipment';
import { showAlert } from '@/ui/alert';
import { useLibrary } from '@/builder/useLibrary';
import { useCampaigns, useCharacter } from '@/data/hooks';
import { usePrefs } from '@/data/prefs';
import { builtDefaults, saveStatEdits } from '@/rules/builder';
import { deleteCharacter } from '@/db/db';
import { useI18n } from '@/i18n';
import {
  ABILITIES,
  ARMOR_TRAINING,
  CLASS_CASTER_TYPE,
  CLASS_SPELLCASTING,
  fixedMaxHp,
  SKILL_LIST,
  stripItems,
  SKILLS,
  type Ability,
  type CasterType,
  type Character,
  type HitDie,
  type ProficiencyLevel,
  type Training,
  WEAPON_TRAINING,
} from '@/rules';
import { Button, Card, Chip, Field, NumberField, Row, Screen, SwitchRow, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

const HIT_DICE: HitDie[] = [6, 8, 10, 12];
const CASTER_TYPES: CasterType[] = ['none', 'full', 'half', 'third', 'pact'];
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

/** Names in a comma-separated field ("Dwarvish, Elvish"), compared without case. */
const namesIn = (text: string) => text.split(',').map((s) => s.trim()).filter(Boolean);

/** Pick standard names (tools, languages) into a free-text, comma-separated field; typed extras stay. */
function ListChips({ all, text, onChange, label }: { all: readonly string[]; text: string; onChange: (text: string) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const names = namesIn(text);
  const has = (n: string) => names.some((x) => x.toLowerCase() === n.toLowerCase());
  return (
    <>
      <Button kind="secondary" label={open ? `▾ ${label}` : `▸ ${label}`} onPress={() => setOpen(!open)} />
      {open ? (
        <Row>
          {all.map((n) => (
            <Chip key={n} label={n} selected={has(n)} onPress={() => onChange((has(n) ? names.filter((x) => x.toLowerCase() !== n.toLowerCase()) : [...names, n]).join(', '))} />
          ))}
        </Row>
      ) : null}
    </>
  );
}

export default function EditCharacter() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { character, update, loaded } = useCharacter(id);
  if (!character) return <CharacterMissing loaded={loaded} />;
  // Edit the numbers without item effects (a +1 ring isn't part of the typed-in AC); saving puts them back.
  return <EditForm key={character.id} initial={stripItems(character)} update={update} />;
}

function EditForm({ initial, update }: { initial: Character; update: (next: Character) => Promise<void> }) {
  const { t } = useI18n();
  const c = useColors();
  const db = useSQLiteContext();
  const { data: campaigns } = useCampaigns();
  // Edits stay local until Save, so Cancel throws them away.
  const [draft, setDraft] = useState<Character>(initial);
  // Leaving with unsaved edits asks first (same pattern as the builder). Save, Cancel and Delete
  // turn the guard off, then navigate a moment later so the router sees it off.
  const navigation = useNavigation();
  const disablePrevention = usePreventRemove(draft !== initial, ({ data }) => {
    showAlert(t('edit.leaveTitle'), t('edit.leaveText'), [
      { text: t('builder.discardKeep'), style: 'cancel' },
      { text: t('builder.discard'), style: 'destructive', onPress: () => leaveThen(() => navigation.dispatch(data.action)) },
    ]);
  });
  function leaveThen(go: () => void) {
    disablePrevention();
    setTimeout(go, 100);
  }
  const lib = useLibrary();
  const { expert } = usePrefs();
  // A builder character: the builder decides class, level and the numbers. With Expert editing the
  // numbers can be typed over; they are kept as edits (✎) that History & repair can reset.
  const built = !!initial.build;
  const showNumbers = !built || expert;
  const defaults = useMemo(() => (built ? builtDefaults(initial, lib) : undefined), [built, initial, lib]);
  const stats = initial.overrides?.stats;
  const builderSays = (value: string | number | undefined) => (value === undefined ? null : <T kind="muted">{`✎ ${t('history.builderValue', { value })}`}</T>);

  const set = (patch: Partial<Character>) => setDraft({ ...draft, ...patch });
  const tr = draft.training;
  const setTraining = (patch: Partial<Training>) => set({ training: { ...tr, ...patch } });
  const casterLabel: Record<CasterType, string> = {
    none: t('edit.casterNone'),
    full: t('edit.casterFull'),
    half: t('edit.casterHalf'),
    third: t('edit.casterThird'),
    pact: t('edit.casterPact'),
  };
  const classKey = draft.className.trim().toLowerCase();
  const defaultCaster = CLASS_CASTER_TYPE[classKey] ?? 'none';
  const defaultAbility = CLASS_SPELLCASTING[classKey];
  const suggestedHp = fixedMaxHp(draft.hitDice.die, draft.level, draft.abilities.con);

  async function commit() {
    const d = draft;
    const level = clamp(d.level || 1, 1, 20);
    const max = Math.max(1, d.hp.max || 1);
    const next: Character = {
      ...d,
      name: d.name.trim() || initial.name,
      // A score or AC left empty keeps what it was (never 0).
      abilities: Object.fromEntries(ABILITIES.map((a) => [a, d.abilities[a] >= 1 ? d.abilities[a] : initial.abilities[a]])) as Character['abilities'],
      armorClass: d.armorClass >= 1 ? d.armorClass : initial.armorClass,
      level,
      hp: { ...d.hp, max, current: Math.min(d.hp.current, max) },
      hitDice: { ...d.hitDice, spent: Math.min(d.hitDice.spent, level) },
    };
    await update(built ? saveStatEdits(initial, next, lib) : next);
    leaveThen(() => router.back());
  }

  function confirmDelete() {
    showAlert(t('common.delete'), t('characters.deleteConfirm', { name: draft.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteCharacter(db, draft.id);
          leaveThen(() => router.dismissAll());
        },
      },
    ]);
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: t('edit.title') }} />
      <Row>
        <Button label={t('common.save')} onPress={commit} />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => router.back()} />
      </Row>

      <Card title={t('edit.basics')}>
        <Field label={t('characters.name')} value={draft.name} onChangeText={(name) => set({ name })} />
        {built ? (
          <T kind="muted">{t('edit.fromBuilder')}</T>
        ) : (
          <>
            <Field label={t('characters.species')} value={draft.species} onChangeText={(species) => set({ species })} />
            <Field label={t('characters.className')} value={draft.className} onChangeText={(className) => set({ className })} autoCapitalize="none" />
            <Field label={t('edit.subclass')} value={draft.subclass ?? ''} onChangeText={(subclass) => set({ subclass: subclass || undefined })} />
            <Field label={t('edit.background')} value={draft.background ?? ''} onChangeText={(background) => set({ background: background || undefined })} />
            <NumberField label={t('edit.level')} value={draft.level || undefined} onChange={(v) => set({ level: clamp(v ?? 0, 0, 20) })} />
          </>
        )}
        <NumberField label={t('edit.xp')} value={draft.xp} onChange={(xp) => set({ xp })} />
        <Field label={t('edit.player')} value={draft.player ?? ''} onChangeText={(player) => set({ player: player || undefined })} />
      </Card>

      {built && !expert ? (
        <Card title={t('settings.expert')}>
          <T kind="muted">{t('edit.expertOff')}</T>
        </Card>
      ) : null}
      {built && expert ? <T kind="muted">{t('edit.expertOn')}</T> : null}

      {showNumbers ? (
      <>
      <Card title={t('edit.abilityScores')}>
        <Row style={{ gap: Space.sm }}>
          {ABILITIES.map((a) => (
            <View key={a} style={{ flexBasis: '30%', flexGrow: 1 }}>
              <NumberField
                label={t(`abilities.${a}`)}
                value={draft.abilities[a] || undefined}
                onChange={(v) => set({ abilities: { ...draft.abilities, [a]: clamp(v ?? 0, 0, 30) } })}
              />
              {stats?.abilities?.[a] !== undefined ? builderSays(defaults?.abilities[a] !== undefined ? defaults.abilities[a] - (defaults.itemEffects?.abilities[a] ?? 0) : undefined) : null}
            </View>
          ))}
        </Row>
      </Card>

      <Card title={t('edit.combat')}>
        <NumberField label={t('edit.maxHp')} value={draft.hp.max || undefined} onChange={(v) => set({ hp: { ...draft.hp, max: v ?? 0 } })} />
        {stats?.maxHp !== undefined ? builderSays(defaults?.hp.max) : null}
        {!built ? <Button kind="secondary" label={t('edit.useFixedHp', { hp: suggestedHp })} onPress={() => set({ hp: { ...draft.hp, max: suggestedHp } })} /> : null}
        {!built ? (
          <>
            <T kind="label">{t('edit.hitDie')}</T>
            <Row>
              {HIT_DICE.map((d) => (
                <Chip key={d} label={`d${d}`} selected={draft.hitDice.die === d} onPress={() => set({ hitDice: { ...draft.hitDice, die: d } })} />
              ))}
            </Row>
          </>
        ) : null}
        <NumberField label={t('sheet.armorClass')} value={draft.armorClass || undefined} onChange={(v) => set({ armorClass: clamp(v ?? 0, 0, 40) })} />
        {stats?.armorClass !== undefined ? builderSays(defaults?.armorClass) : draft.acRules ? <T kind="muted">{built ? t('edit.acFixed') : t('edit.acAuto')}</T> : null}
        <SwitchRow label={t('edit.shield')} value={!!draft.shield} onChange={(shield) => set({ shield })} />
        <NumberField label={t('sheet.speed')} value={draft.speed} onChange={(v) => set({ speed: clamp(v ?? 0, 0, 200) })} />
        {stats?.speed !== undefined ? builderSays(defaults ? defaults.speed - (defaults.itemEffects?.speed ?? 0) : undefined) : null}
        <Field label={t('edit.size')} placeholder={t('edit.sizePlaceholder')} value={draft.size ?? ''} onChangeText={(size) => set({ size: size || undefined })} />
      </Card>

      <Card title={t('edit.spellcasting')}>
        <T kind="label">{t('edit.casterType')}</T>
        <Row>
          <Chip label={`${t('edit.classDefault')} (${casterLabel[defaultCaster]})`} selected={draft.casterType === undefined} onPress={() => set({ casterType: undefined })} />
          {CASTER_TYPES.map((ct) => (
            <Chip key={ct} label={casterLabel[ct]} selected={draft.casterType === ct} onPress={() => set({ casterType: ct })} />
          ))}
        </Row>
        <T kind="label">{t('sheet.spellSaveDC')}</T>
        <Row>
          <Chip
            label={`${t('edit.classDefault')}${defaultAbility ? ` (${t(`abilities.${defaultAbility}`)})` : ''}`}
            selected={draft.spellcastingAbility === undefined}
            onPress={() => set({ spellcastingAbility: undefined })}
          />
          {ABILITIES.map((a) => (
            <Chip key={a} label={t(`abilities.${a}`)} selected={draft.spellcastingAbility === a} onPress={() => set({ spellcastingAbility: a })} />
          ))}
        </Row>
      </Card>

      <Card title={t('training.title')}>
        <T kind="label">{t('training.armor')}</T>
        <Row>
          {ARMOR_TRAINING.map((a) => (
            <Chip key={a} label={t(`training.${a}`)} selected={tr.armor.includes(a)} onPress={() => setTraining({ armor: toggle(tr.armor, a) })} />
          ))}
        </Row>
        <T kind="label">{t('training.weapons')}</T>
        <Row>
          {WEAPON_TRAINING.map((w) => (
            <Chip key={w} label={t(`training.${w}`)} selected={tr.weapons.includes(w)} onPress={() => setTraining({ weapons: toggle(tr.weapons, w) })} />
          ))}
        </Row>
        <Field label={t('training.otherWeapons')} value={tr.otherWeapons} onChangeText={(otherWeapons) => setTraining({ otherWeapons })} />
        <Field label={t('training.tools')} value={tr.tools} onChangeText={(tools) => setTraining({ tools })} />
        <ListChips all={TOOLS} text={tr.tools} onChange={(tools) => setTraining({ tools })} label={t('training.pickTools')} />
        <Field label={t('training.languages')} value={tr.languages} onChangeText={(languages) => setTraining({ languages })} />
        <ListChips all={LANGUAGES} text={tr.languages} onChange={(languages) => setTraining({ languages })} label={t('training.pickLanguages')} />
        <Field
          label={t('training.senses')}
          placeholder={t('training.sensesPlaceholder')}
          value={draft.senses}
          onChangeText={(senses) => set({ senses })}
          multiline
          style={{ minHeight: 80, textAlignVertical: 'top', paddingTop: Space.sm }}
        />
      </Card>

      <Card title={t('edit.savingThrows')}>
        <Row>
          {ABILITIES.map((a: Ability) => (
            <Chip
              key={a}
              label={t(`abilities.${a}`)}
              selected={draft.savingThrows.includes(a)}
              onPress={() => set({ savingThrows: draft.savingThrows.includes(a) ? draft.savingThrows.filter((x) => x !== a) : [...draft.savingThrows, a] })}
            />
          ))}
        </Row>
      </Card>

      <Card title={t('edit.skillProficiencies')}>
        {[...SKILL_LIST]
          .sort((a, b) => t(`skills.${a}`).localeCompare(t(`skills.${b}`)))
          .map((s) => {
            const level = draft.skills[s] ?? 0;
            const next = ((level + 1) % 3) as ProficiencyLevel;
            return (
              <Pressable
                key={s}
                accessibilityRole="button"
                onPress={() => set({ skills: { ...draft.skills, [s]: next } })}
                style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: Space.sm }}>
                <T style={{ color: level ? c.accent : c.muted, width: 20, textAlign: 'center' }}>{level === 2 ? '◆' : level === 1 ? '●' : '○'}</T>
                <T style={{ flex: 1 }}>{t(`skills.${s}`)}</T>
                <T kind="muted">{t(`abilities.${SKILLS[s]}`)}</T>
              </Pressable>
            );
          })}
      </Card>
      </>
      ) : null}

      <Card title={t('sheet.campaign')}>
        <Row>
          <Chip label={t('sheet.noCampaign')} selected={!draft.campaignId} onPress={() => set({ campaignId: undefined })} />
          {campaigns.map((camp) => (
            <Chip key={camp.id} label={camp.name} selected={draft.campaignId === camp.id} onPress={() => set({ campaignId: camp.id })} />
          ))}
        </Row>
      </Card>

      <Row>
        <Button label={t('common.save')} onPress={commit} />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => router.back()} />
      </Row>
      <Button kind="danger" label={t('edit.danger')} onPress={confirmDelete} />
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';
