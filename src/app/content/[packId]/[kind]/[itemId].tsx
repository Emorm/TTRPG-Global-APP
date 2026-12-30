import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { showAlert } from '@/ui/alert';
import { loc } from '@/builder/labels';
import { EDITABLE_KINDS, isBreaking, removeItem, tidy, upsertItem, validateItem, type EditableItem, type EditableKind } from '@/content/packs';
import { useContent } from '@/data/content';
import { ItemForm } from '@/editor/ItemForm';
import { issueText } from '@/editor/issues';
import { TextBox } from '@/editor/fields';
import { useI18n } from '@/i18n';
import { Button, Card, Row, Screen, SegmentedTabs, T, Toast } from '@/ui/kit';
import { Space } from '@/ui/theme';

/** Edits save on their own shortly after typing stops (and when leaving the screen). */
const SAVE_DELAY_MS = 600;

export default function ItemScreen() {
  const params = useLocalSearchParams<{ packId: string; kind: string; itemId: string }>();
  const kind = (EDITABLE_KINDS as readonly string[]).includes(params.kind) ? (params.kind as EditableKind) : undefined;
  const i18n = useI18n();
  const { t, language } = i18n;
  const { packs, savePack, lib } = useContent();
  const entry = packs.find((p) => p.pack.id === params.packId);
  const stored = kind ? (entry?.pack[kind] as EditableItem[] | undefined)?.find((x) => x.id === params.itemId) : undefined;

  const [draft, setDraft] = useState<EditableItem | undefined>(stored);
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState<'form' | 'json'>('form');
  const [json, setJson] = useState('');
  /** Bumped when the item is replaced from JSON, so the form's text fields start over. */
  const [revision, setRevision] = useState(0);
  const [messages, setMessages] = useState<string[]>([]);

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<(() => void) | undefined>(undefined);
  const flush = () => {
    clearTimeout(timer.current);
    const save = pending.current;
    pending.current = undefined;
    save?.();
  };
  // Save what's left when the screen closes.
  useEffect(() => flush, []);

  const known = useMemo(() => ({ feats: new Set(Object.keys(lib.feats)), classes: new Set(Object.keys(lib.classes)), spells: new Set(Object.keys(lib.spells)) }), [lib]);
  const issues = useMemo(() => (kind && draft ? validateItem(kind, draft, known) : []), [kind, draft, known]);

  if (!kind || !entry || !draft) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <T kind="muted">{t('content.notFound')}</T>
      </Screen>
    );
  }
  const pack = entry.pack;
  const itemKind: EditableKind = kind;
  const savedId = params.itemId;

  function change(next: EditableItem) {
    setDraft(next);
    setDirty(true);
    pending.current = () => {
      void savePack(upsertItem(pack, itemKind, tidy(next) as never, savedId)).then(() => setDirty(false));
    };
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  }

  function showJson() {
    flush();
    setJson(JSON.stringify(tidy(draft), null, 2));
    setMode('json');
  }

  async function applyJson() {
    let data: unknown;
    try {
      data = JSON.parse(json);
    } catch (e) {
      setMessages([t('content.jsonInvalid', { detail: e instanceof Error ? e.message : String(e) })]);
      return;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      setMessages([t('content.jsonInvalid', { detail: '{ }' })]);
      return;
    }
    const next = { ...(data as EditableItem), source: pack.id };
    const blocking = validateItem(itemKind, next).filter((i) => isBreaking(i) || i.code === 'value');
    const idTaken = typeof next.id === 'string' && next.id !== savedId && ((pack[itemKind] ?? []) as EditableItem[]).some((x) => x.id === next.id);
    if (typeof next.id !== 'string' || !next.id || typeof next.name !== 'string' || blocking.length || idTaken) {
      const problem = idTaken
        ? t('content.issue.duplicateId', { where: next.name, detail: next.id })
        : blocking.length
          ? issueText(blocking[0], undefined, i18n)
          : t('content.issue.required', { where: '', detail: typeof next.id !== 'string' || !next.id ? 'id' : 'name' });
      setMessages([t('content.jsonShape', { problem })]);
      return;
    }
    pending.current = undefined;
    clearTimeout(timer.current);
    await savePack(upsertItem(pack, itemKind, next as never, savedId));
    setDraft(next);
    setDirty(false);
    setRevision((r) => r + 1);
    if (next.id !== savedId) router.setParams({ itemId: next.id });
    setMessages([t('content.jsonApplied')]);
  }

  function confirmDelete() {
    showAlert(t('content.deleteItem', { kind: t(`content.kindOne.${itemKind}`) }), t('content.deleteConfirm', { name: loc(draft!, language) }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          pending.current = undefined;
          clearTimeout(timer.current);
          router.back();
          await savePack(removeItem(pack, itemKind, savedId));
        },
      },
    ]);
  }

  return (
    <Screen
      overlay={<Toast messages={messages} onHide={() => setMessages([])} />}
      header={
        <View style={{ gap: Space.xs }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <SegmentedTabs
              tabs={[
                { key: 'form', label: t('content.form') },
                { key: 'json', label: t('content.json') },
              ]}
              value={mode}
              onChange={(m) => (m === 'json' ? showJson() : setMode('form'))}
            />
            <T kind="muted">{dirty ? '…' : `✓ ${t('content.saved')}`}</T>
          </Row>
        </View>
      }
      scrollKey={mode}>
      <Stack.Screen options={{ title: loc(draft, language) || t(`content.kindOne.${itemKind}`) }} />
      {mode === 'form' ? (
        <View key={revision} style={{ gap: Space.lg }}>
          <ItemForm kind={kind} item={draft} onChange={change} lib={lib} />
        </View>
      ) : (
        <Card>
          <T kind="muted">{t('content.jsonHint')}</T>
          <TextBox key={`json-${revision}`} label={t('content.json')} value={json} onChange={setJson} multiline />
          <Button label={t('content.jsonApply')} onPress={() => void applyJson()} />
        </Card>
      )}
      <Card title={t('content.problems')}>
        {issues.length === 0 ? <T kind="muted">{t('content.noProblems')}</T> : null}
        {issues.map((issue, i) => (
          <T key={i}>• {issueText(issue, undefined, i18n)}</T>
        ))}
      </Card>
      <Button kind="danger" label={t('content.deleteItem', { kind: t(`content.kindOne.${itemKind}`) })} onPress={confirmDelete} />
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';
