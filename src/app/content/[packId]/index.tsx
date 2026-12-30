import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import { showAlert } from '@/ui/alert';
import { loc } from '@/builder/labels';
import { copyItem, EDITABLE_KINDS, newItem, upsertItem, validatePack, type EditableItem, type EditableKind } from '@/content/packs';
import { BUILT_IN_LIBRARY, useContent } from '@/data/content';
import { sharePackFile } from '@/editor/files';
import { issueText } from '@/editor/issues';
import { AddByName } from '@/editor/parts';
import { useI18n } from '@/i18n';
import type { Library } from '@/rules/builder';
import type { ItemDef } from '@/content/types';
import { amalgamate } from '@/rules/amalgam';
import { Button, Card, Chip, CommitField, Field, MenuRow, Panel, Row, Screen, SwitchRow, T, Toast } from '@/ui/kit';

/** Library items of a kind, by id. */
function libraryItems(lib: Library, kind: EditableKind): Record<string, EditableItem> {
  return kind === 'species' ? lib.species : kind === 'backgrounds' ? lib.backgrounds : kind === 'feats' ? lib.feats : kind === 'items' ? lib.items : kind === 'lore' ? lib.lore : lib.subclasses;
}

export default function PackScreen() {
  const { packId } = useLocalSearchParams<{ packId: string }>();
  const i18n = useI18n();
  const { t, language } = i18n;
  const { packs, savePack, deletePack, setEnabled, lib } = useContent();
  const entry = packs.find((p) => p.pack.id === packId);
  const [copying, setCopying] = useState<EditableKind | null>(null);
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<string[]>([]);
  // Combine items: the parts picked so far and the new item's name (null = panel closed).
  const [parts, setParts] = useState<ItemDef[] | null>(null);
  const [fusedName, setFusedName] = useState('');

  const issues = useMemo(
    () => (entry ? validatePack(entry.pack, { feats: Object.keys(lib.feats), classes: Object.keys(lib.classes), spells: Object.keys(lib.spells) }) : []),
    [entry, lib],
  );

  if (!entry) {
    return (
      <Screen>
        <Stack.Screen options={{ title: t('content.title') }} />
        <T kind="muted">{t('content.notFound')}</T>
      </Screen>
    );
  }
  const pack = entry.pack;
  const open = (kind: EditableKind, id: string) => router.push({ pathname: '/content/[packId]/[kind]/[itemId]', params: { packId: pack.id, kind, itemId: id } });

  async function add(kind: EditableKind, name: string) {
    const taken = [...(pack[kind] ?? []).map((x) => x.id), ...Object.keys(libraryItems(lib, kind))];
    const item = newItem(kind, name, pack.id, taken, Object.keys(lib.classes)[0]);
    await savePack(upsertItem(pack, kind, item as never));
    open(kind, item.id);
  }

  async function copy(kind: EditableKind, item: EditableItem) {
    const c = copyItem(item, pack.id);
    await savePack(upsertItem(pack, kind, c as never));
    setCopying(null);
    setQuery('');
    open(kind, c.id);
  }

  async function fuse() {
    if (!parts || parts.length < 2) return;
    const taken = [...pack.items.map((x) => x.id), ...Object.keys(lib.items)];
    const name = fusedName.trim() || parts.map((p) => p.name).join(' + ');
    const shell = newItem('items', name, pack.id, taken);
    const item = amalgamate(parts, shell.id, name, pack.id);
    await savePack(upsertItem(pack, 'items', item as never));
    setParts(null);
    setFusedName('');
    setQuery('');
    open('items', item.id);
  }

  async function share() {
    try {
      await sharePackFile(pack);
    } catch {
      setMessages([t('content.exportFailed')]);
    }
  }

  function confirmDelete() {
    showAlert(t('content.deletePack'), t('content.deletePackConfirm', { name: pack.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          router.back();
          await deletePack(pack.id);
        },
      },
    ]);
  }

  const copyList = copying
    ? Object.values(libraryItems(lib, copying))
        .filter((x) => !(pack[copying] ?? []).some((p) => p.id === x.id))
        .filter((x) => {
          const q = query.trim().toLocaleLowerCase(language);
          return !q || loc(x, language).toLocaleLowerCase(language).includes(q) || x.name.toLowerCase().includes(q);
        })
        .sort((a, b) => loc(a, language).localeCompare(loc(b, language)))
    : [];
  const other = pack.classes.length + pack.spells.length;

  return (
    <Screen overlay={<Toast messages={messages} onHide={() => setMessages([])} />}>
      <Stack.Screen options={{ title: pack.name }} />
      <Card>
        <CommitField label={t('content.packName')} value={pack.name} onCommit={(name) => name && void savePack({ ...pack, name })} />
        <CommitField label={t('content.credit')} value={pack.credit} multiline onCommit={(credit) => void savePack({ ...pack, credit: credit || undefined })} />
        <SwitchRow label={t('content.enabled')} value={entry.enabled} onChange={(on) => void setEnabled(pack.id, on)} />
      </Card>

      {EDITABLE_KINDS.map((kind) => (
        <Card key={kind} title={t(`content.kinds.${kind}`)}>
          {((pack[kind] ?? []) as EditableItem[]).map((item) => (
            <MenuRow
              key={item.id}
              label={loc(item, language)}
              detail={libraryItems(BUILT_IN_LIBRARY, kind)[item.id] ? t('content.overrides') : undefined}
              onPress={() => open(kind, item.id)}
            />
          ))}
          <AddByName label={t('content.add', { kind: t(`content.kindOne.${kind}`) })} onAdd={(name) => void add(kind, name)} />
          <Button kind="secondary" label={t('content.copyFrom')} onPress={() => setCopying(kind)} />
          {kind === 'items' ? <Button kind="secondary" label={`⚗ ${t('content.amalgam.button')}`} onPress={() => setParts([])} /> : null}
        </Card>
      ))}

      {other ? <T kind="muted">{t('content.otherContent', { count: other })}</T> : null}

      <Card title={t('content.problems')}>
        {issues.length === 0 ? <T kind="muted">{t('content.noProblems')}</T> : null}
        {issues.slice(0, 30).map((issue, i) => (
          <T key={i}>• {issueText(issue, pack, i18n)}</T>
        ))}
      </Card>

      <Button label={t('content.export')} onPress={() => void share()} />
      <Button kind="danger" label={t('content.deletePack')} onPress={confirmDelete} />

      <Panel
        visible={copying !== null}
        title={copying ? t('content.copyTitle', { kind: t(`content.kindOne.${copying}`) }) : ''}
        onClose={() => {
          setCopying(null);
          setQuery('');
        }}>
        <Field label={t('builder.search')} value={query} onChangeText={setQuery} autoCorrect={false} />
        {copying
          ? copyList.map((x) => (
              <MenuRow key={x.id} label={loc(x, language)} detail={lib.packs.find((p) => p.id === x.source)?.name} onPress={() => void copy(copying, x)} />
            ))
          : null}
      </Panel>

      <Panel
        visible={parts !== null}
        title={t('content.amalgam.title')}
        onClose={() => {
          setParts(null);
          setQuery('');
        }}>
        <T kind="muted">{t('content.amalgam.hint')}</T>
        <Field label={t('content.amalgam.name')} value={fusedName} onChangeText={setFusedName} placeholder={parts?.map((p) => p.name).join(' + ')} />
        <T kind="label">{t('content.amalgam.chosen', { count: parts?.length ?? 0 })}</T>
        <Row>
          {(parts ?? []).map((p) => (
            <Chip key={p.id} label={`${loc(p, language)} ✕`} selected onPress={() => setParts((parts ?? []).filter((x) => x.id !== p.id))} />
          ))}
        </Row>
        <Button label={t('content.amalgam.create')} disabled={(parts?.length ?? 0) < 2} onPress={() => void fuse()} />
        <Field label={t('builder.search')} value={query} onChangeText={setQuery} autoCorrect={false} />
        {parts && query.trim()
          ? Object.values(lib.items)
              .filter((x) => !parts.some((p) => p.id === x.id))
              .filter((x) => {
                const q = query.trim().toLocaleLowerCase(language);
                return loc(x, language).toLocaleLowerCase(language).includes(q) || x.name.toLowerCase().includes(q);
              })
              .sort((a, b) => loc(a, language).localeCompare(loc(b, language)))
              .slice(0, 40)
              .map((x) => (
                <MenuRow
                  key={x.id}
                  label={loc(x, language)}
                  detail={lib.packs.find((p) => p.id === x.source)?.name}
                  onPress={() => {
                    setParts([...parts, x]);
                    setQuery('');
                  }}
                />
              ))
          : null}
      </Panel>
    </Screen>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';
