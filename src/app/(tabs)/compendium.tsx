/** Browse every rule, option and story the app knows: lore, classes, species, feats, spells, items, creatures and conditions. */
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { loc, locSummary, locText, schoolName, spellFacts } from '@/builder/labels';
import { useLibrary } from '@/builder/useLibrary';
import { Tags, worldName, SHOWN_TAGS } from '@/builder/TagLine';
import { bookName, type ContentKind } from '@/content/sources';
import type { FeatureDef, LoreDef, Tagged } from '@/content/types';
import { useI18n, type TKey } from '@/i18n';
import { CONDITIONS } from '@/rules';
import type { Library } from '@/rules/builder';
import { matchesSpellFilter, sortSpells, type SpellFilter } from '@/rules/spellInfo';
import { ITEM_DEF_SORTS, sortItemDefs, type ItemDefSort } from '@/rules/inventoryFilter';
import { entryTags, matchesTagFilter, tagChoices, type EntryTags, type TagFilter } from '@/rules/tags';
import { loreFullText, loreLink, loreLinkTranslated } from '@/rules/lore';
import { compendiumHref } from '@/builder/compendiumLink';
import { BeastStats } from '@/sheet/BeastCard';
import { itemSubtitle } from '@/sheet/ItemPicker';
import { booksOf, SpellFilterBar } from '@/sheet/SpellFilterBar';
import { Button, Card, Chip, Field, Panel, Row, Screen, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

const KINDS = ['lore', 'classes', 'subclasses', 'species', 'backgrounds', 'feats', 'spells', 'items', 'beasts', 'rules'] as const;
type Kind = (typeof KINDS)[number];
const PAGE = 40;

const BOOK_KIND: Record<Exclude<Kind, 'rules'>, ContentKind> = {
  lore: 'class',
  classes: 'class',
  subclasses: 'subclass',
  species: 'species',
  backgrounds: 'background',
  feats: 'feat',
  spells: 'spell',
  items: 'item',
  beasts: 'beast',
};

interface Entry {
  id: string;
  name: string;
  source: string;
  /** One short line under the name. */
  sub: string;
  /** Rules version, world and mechanic tags (not for lore and rules). */
  tags?: EntryTags;
  render: () => React.ReactNode;
}

export default function CompendiumScreen() {
  const { t, language } = useI18n();
  const c = useColors();
  const lib = useLibrary();
  const [kind, setKind] = useState<Kind>(Object.keys(lib.lore).length ? 'lore' : 'classes');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SpellFilter>({});
  const [tagFilter, setTagFilter] = useState<TagFilter>({});
  const [level, setLevel] = useState<number>();
  const [open, setOpen] = useState<string>();
  const [limit, setLimit] = useState(PAGE);
  const [itemSort, setItemSort] = useState<ItemDefSort>('name');
  // Opened from elsewhere at one entry: /compendium?kind=feats&open=alert (see compendiumHref).
  const params = useLocalSearchParams<{ kind?: string; open?: string }>();
  const link = params.kind && (KINDS as readonly string[]).includes(params.kind) ? `${params.kind}|${params.open ?? ''}` : '';
  const [seenLink, setSeenLink] = useState('');
  if (link && link !== seenLink) {
    // A new link: show that entry (state set while rendering, as React suggests for props that change).
    setSeenLink(link);
    setKind(params.kind as Kind);
    setTagFilter({});
    setFilter({});
    setLevel(undefined);
    setQuery('');
    setOpen(params.open);
    setLimit(PAGE);
  }
  const off = useMemo(() => new Set(lib.off ?? []), [lib.off]);

  const all = useMemo(() => entries(lib, kind, t, language).filter((e) => !off.has(e.source)), [lib, kind, t, language, off]);
  const q = query.trim().toLocaleLowerCase(language);
  const matching = all.filter((e) => {
    if (q && !`${e.name} ${e.sub}`.toLocaleLowerCase(language).includes(q)) return false;
    if (e.tags && !matchesTagFilter(e.tags, tagFilter)) return false;
    if (kind === 'spells') {
      const s = lib.spells[e.id];
      if (level !== undefined && s.level !== level) return false;
      if (!matchesSpellFilter(s, filter)) return false;
    }
    return true;
  });
  const shown = kind === 'spells' ? sortSpells(matching, (e) => { const s = lib.spells[e.id]; return s && { name: e.name, level: s.level, school: s.school, ritual: s.ritual, concentration: s.concentration }; }, filter.sort, language) : kind === 'items' && itemSort !== 'name' ? sortItemDefs(matching, (e) => lib.items[e.id], itemSort, (e) => e.name, language) : matching;
  const choices = useMemo(() => tagChoices(all.flatMap((e) => (e.tags ? [e.tags] : []))), [all]);
  const shownTags = choices.tags.filter((x) => (SHOWN_TAGS as readonly string[]).includes(x));
  const pick = (k: Kind) => {
    setKind(k);
    setTagFilter({});
    setOpen(undefined);
    setLimit(PAGE);
  };

  return (
    <Screen tabs title={t('tabs.compendium')}>
      <Card>
        <T kind="muted">{t('compendium.intro')}</T>
        <Row>
          {KINDS.map((k) => (
            <Chip key={k} label={t(`compendium.kinds.${k}`)} selected={kind === k} onPress={() => pick(k)} />
          ))}
        </Row>
        <Field label={t('builder.search')} value={query} onChangeText={(v) => (setQuery(v), setLimit(PAGE))} />
        {kind === 'spells' ? (
          <>
            <Row>
              <Chip label={t('layout.all')} selected={level === undefined} onPress={() => setLevel(undefined)} />
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
                <Chip key={l} label={l === 0 ? t('spells.cantrips') : String(l)} selected={level === l} onPress={() => setLevel(level === l ? undefined : l)} />
              ))}
            </Row>
            <SpellFilterBar filter={filter} onChange={setFilter} books={booksOf(Object.values(lib.spells), lib.packs)} packs={lib.packs} />
          </>
        ) : null}
        {kind === 'items' ? (
          <Row>
            <T kind="label">{t('compendium.sortBy')}</T>
            {ITEM_DEF_SORTS.map((s) => (
              <Chip key={s} label={t(`inventory.sort.${s}`)} selected={itemSort === s} onPress={() => (setItemSort(s), setLimit(PAGE))} />
            ))}
          </Row>
        ) : null}
        {choices.versions.length > 1 ? (
          <Row>
            <T kind="label">{t('compendium.filterVersion')}</T>
            <Chip label={t('layout.all')} selected={!tagFilter.version} onPress={() => setTagFilter({ ...tagFilter, version: undefined })} />
            {choices.versions.map((v) => (
              <Chip key={v} label={t(`rulesVersions.${v}`)} selected={tagFilter.version === v} onPress={() => setTagFilter({ ...tagFilter, version: tagFilter.version === v ? undefined : v })} />
            ))}
          </Row>
        ) : null}
        {choices.settings.length ? (
          <Row>
            <T kind="label">{t('compendium.filterWorld')}</T>
            <Chip label={t('layout.all')} selected={!tagFilter.setting} onPress={() => setTagFilter({ ...tagFilter, setting: undefined })} />
            <Chip label={t('compendium.anyWorld')} selected={tagFilter.setting === 'none'} onPress={() => setTagFilter({ ...tagFilter, setting: tagFilter.setting === 'none' ? undefined : 'none' })} />
            {choices.settings.map((w) => (
              <Chip key={w} label={worldName(t, w)} selected={tagFilter.setting === w} onPress={() => setTagFilter({ ...tagFilter, setting: tagFilter.setting === w ? undefined : w })} />
            ))}
          </Row>
        ) : null}
        {shownTags.length ? (
          <Row>
            <T kind="label">{t('compendium.filterTag')}</T>
            <Chip label={t('layout.all')} selected={!tagFilter.tag} onPress={() => setTagFilter({ ...tagFilter, tag: undefined })} />
            {shownTags.map((x) => (
              <Chip key={x} label={t(`mechTags.${x}` as TKey)} selected={tagFilter.tag === x} onPress={() => setTagFilter({ ...tagFilter, tag: tagFilter.tag === x ? undefined : x })} />
            ))}
          </Row>
        ) : null}
        <T kind="muted">{t('compendium.found', { count: shown.length })}</T>
        {kind === 'lore' && all.length === 0 ? <T>{t('compendium.loreEmpty')}</T> : null}
      </Card>
      <Card>
        {(open && !shown.slice(0, limit).some((e) => e.id === open) ? [...shown.filter((e) => e.id === open), ...shown.slice(0, limit)] : shown.slice(0, limit)).map((e) => {
          const expanded = open === e.id;
          return (
            <View key={e.id} style={{ borderRadius: Radius.md, backgroundColor: expanded ? c.surfaceAlt : 'transparent' }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                onPress={() => setOpen(expanded ? undefined : e.id)}
                style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', padding: Space.sm, borderRadius: Radius.md, backgroundColor: pressed ? c.surfaceAlt : 'transparent' })}>
                <T style={{ fontWeight: '700' }}>{e.name}</T>
                <T kind="muted" style={{ fontSize: 13 }}>
                  {[e.sub, kind === 'rules' ? '' : bookName(lib.packs, e.source, kind === 'items' ? 'item' : BOOK_KIND[kind], kind === 'items' && !!lib.items[e.id]?.rarity)].filter(Boolean).join(' · ')}
                </T>
                {e.tags ? <Tags tags={e.tags} /> : null}
              </Pressable>
              {expanded ? <View style={{ gap: Space.sm, padding: Space.sm }}>{e.render()}</View> : null}
            </View>
          );
        })}
        {shown.length > limit ? <Button kind="secondary" label={t('items.more')} onPress={() => setLimit(limit + PAGE)} /> : null}
      </Card>
    </Screen>
  );
}

type TFn = ReturnType<typeof useI18n>['t'];
type Lang = ReturnType<typeof useI18n>['language'];

function Features({ features, language }: { features: FeatureDef[]; language: Lang }) {
  const { t } = useI18n();
  return (
    <>
      {features
        .filter((f) => !f.hidden)
        .map((f) => (
          <View key={f.id} style={{ gap: 2 }}>
            <T style={{ fontWeight: '700' }}>{`${loc(f, language)}${f.level > 1 ? ` · ${t('common.level', { level: f.level })}` : ''}`}</T>
            <T style={{ fontSize: 14 }}>{locText(f, language)}</T>
          </View>
        ))}
    </>
  );
}

const byName = <X extends { name: string }>(a: X, b: X) => a.name.localeCompare(b.name);

/** A lore entry's text, with a button to the full writing when it has a link. */
function LoreBody({ def }: { def: LoreDef }) {
  const { t, language } = useI18n();
  const [failed, setFailed] = useState(false);
  const url = loreLink(def, language);
  const english = language === 'tr' && !loreLinkTranslated(def, language);
  const full = loreFullText(def, language);
  const [reading, setReading] = useState(false);
  const name = loc(def, language);
  return (
    <>
      <T>{locText(def, language)}</T>
      {def.id === 'oa-pantheon' || def.id.startsWith('oa-god-') ? (
        <Button
          label={t(def.id === 'oa-pantheon' ? 'familyTree.open' : 'familyTree.showInTree')}
          onPress={() => router.push((def.id === 'oa-pantheon' ? '/lore/family-tree' : `/lore/family-tree?god=${def.id.slice('oa-god-'.length)}`) as Href)}
        />
      ) : null}
      {full ? <Button label={t(full.english ? 'compendium.readFullEnglish' : 'compendium.readFull')} onPress={() => setReading(true)} /> : null}
      {full ? (
        <Panel visible={reading} title={name} onClose={() => setReading(false)}>
          {full.english ? <T kind="muted">{t('compendium.readFullEnglishNote')}</T> : null}
          {full.paragraphs.map((p, i) =>
            p.startsWith('## ') ? (
              <T key={i} style={{ fontSize: 20, lineHeight: 28, fontWeight: '700', marginTop: 8 }}>
                {p.slice(3)}
              </T>
            ) : (
              <T key={i} style={{ fontSize: 17, lineHeight: 26 }}>
                {p}
              </T>
            ),
          )}
          {url ? <Button kind="secondary" label={t(english ? 'compendium.openDocEnglish' : 'compendium.openDoc')} onPress={() => void Linking.openURL(url)} /> : null}
        </Panel>
      ) : null}
      {url ? (
        <Button
          kind="secondary"
          label={t(english ? 'compendium.openDocEnglish' : 'compendium.openDoc')}
          onPress={() => Linking.openURL(url).then(() => setFailed(false), () => setFailed(true))}
        />
      ) : null}
      {failed && url ? <T kind="muted">{t('compendium.openDocFailed', { url })}</T> : null}
    </>
  );
}

function entries(lib: Library, kind: Kind, t: TFn, language: Lang): Entry[] {
  const list = rawEntries(lib, kind, t, language);
  if (kind === 'lore' || kind === 'rules') return list;
  const defs: Record<string, Tagged & { source: string }> = lib[kind];
  return list.map((e) => (defs[e.id] ? { ...e, tags: entryTags(defs[e.id], lib.packs) } : e));
}

function rawEntries(lib: Library, kind: Kind, t: TFn, language: Lang): Entry[] {
  switch (kind) {
    case 'lore':
      return Object.values(lib.lore)
        .sort((a, b) => (a.category ?? '').localeCompare(b.category ?? '') || byName(a, b))
        .map((x) => ({ id: x.id, name: loc(x, language), source: x.source, sub: (language === 'tr' && x.tr?.category) || x.category || '', render: () => <LoreBody def={x} /> }));
    case 'classes':
      return Object.values(lib.classes)
        .sort(byName)
        .map((x) => ({
          id: x.id,
          name: loc(x, language),
          source: x.source,
          sub: `d${x.hitDie}`,
          render: () => (
            <>
              <T>{locSummary(x, language)}</T>
              <Row>
                {Object.values(lib.subclasses)
                  .filter((s) => s.classId === x.id)
                  .sort(byName)
                  .map((s) => (
                    <Chip key={s.id} label={`📖 ${loc(s, language)}`} onPress={() => router.push(compendiumHref('subclasses', s.id))} />
                  ))}
              </Row>
              <Features features={x.features} language={language} />
            </>
          ),
        }));
    case 'subclasses': {
      // Listed by class (Artificer, Barbarian…), then by name, so a class's subclasses sit together.
      const cls = (id: string) => (lib.classes[id] ? loc(lib.classes[id], language) : id);
      return Object.values(lib.subclasses)
        .sort((a, b) => cls(a.classId).localeCompare(cls(b.classId)) || byName(a, b))
        .map((x) => ({
          id: x.id,
          name: loc(x, language),
          source: x.source,
          sub: lib.classes[x.classId] ? loc(lib.classes[x.classId], language) : x.classId,
          render: () => (
            <>
              <T>{locSummary(x, language)}</T>
              {lib.classes[x.classId] ? (
                <Row>
                  <Chip label={`📖 ${loc(lib.classes[x.classId], language)}`} onPress={() => router.push(compendiumHref('classes', x.classId))} />
                </Row>
              ) : null}
              <Features features={x.features} language={language} />
            </>
          ),
        }));
    }
    case 'species':
      return Object.values(lib.species)
        .sort(byName)
        .map((x) => ({
          id: x.id,
          name: loc(x, language),
          source: x.source,
          sub: `${x.creatureType} · ${x.sizes.map((s) => t(`builder.sizes.${s}`)).join('/')} · ${x.speed} ft`,
          render: () => (
            <>
              <T>{locSummary(x, language)}</T>
              <Features features={x.features} language={language} />
            </>
          ),
        }));
    case 'backgrounds':
      return Object.values(lib.backgrounds)
        .sort(byName)
        .map((x) => ({
          id: x.id,
          name: loc(x, language),
          source: x.source,
          sub: [x.abilities.map((a) => t(`abilities.${a}`)).join(', '), lib.feats[x.feat] ? loc(lib.feats[x.feat], language) : x.feat].join(' · '),
          render: () => (
            <>
              <T>{locSummary(x, language)}</T>
              <T kind="muted">{x.skills.map((s) => t(`skills.${s}`)).join(', ')}</T>
              {lib.feats[x.feat] ? (
                <Row>
                  <Chip label={`📖 ${loc(lib.feats[x.feat], language)}`} onPress={() => router.push(compendiumHref('feats', x.feat))} />
                </Row>
              ) : null}
              {x.features ? <Features features={x.features} language={language} /> : null}
            </>
          ),
        }));
    case 'feats':
      return Object.values(lib.feats)
        .sort(byName)
        .map((x) => ({ id: x.id, name: loc(x, language), source: x.source, sub: t(`content.fields.categories.${x.category}`), render: () => <T>{locText(x, language)}</T> }));
    case 'spells':
      return Object.values(lib.spells)
        .sort((a, b) => a.level - b.level || byName(a, b))
        .map((x) => ({
          id: x.id,
          name: loc(x, language),
          source: x.source,
          sub: `${x.level === 0 ? t('builder.cantrip') : t('builder.spellLevel', { level: x.level })} · ${schoolName(x.school, t)}`,
          render: () => (
            <>
              <T kind="muted">{spellFacts(x, t, lib)}</T>
              <T>{locText(x, language)}</T>
              {x.upcast ? <T kind="muted">{`${t('spells.upcast')}: ${x.upcast}`}</T> : null}
            </>
          ),
        }));
    case 'items':
      return Object.values(lib.items)
        .sort(byName)
        .map((x) => ({ id: x.id, name: loc(x, language), source: x.source, sub: itemSubtitle(t, x), render: () => <T>{x.text}</T> }));
    case 'beasts':
      return Object.values(lib.beasts)
        .sort((a, b) => a.cr - b.cr || byName(a, b))
        .map((x) => ({ id: x.id, name: x.name, source: x.source, sub: `${x.type} · CR ${crText(x.cr)}`, render: () => <BeastStats beast={x} /> }));
    case 'rules':
      return [
        ...CONDITIONS.map((k) => ({ id: `condition-${k}`, name: t(`conditions.${k}.name`), source: 'srd', sub: t('compendium.condition'), render: () => <T>{t(`conditions.${k}.summary`)}</T> })),
        ...(['ritual', 'components', 'concentration', 'slots', 'attack', 'always'] as const).map((k) => ({
          id: `spell-rule-${k}`,
          name: t(`print.spellRules.${k}Title` as TKey),
          source: 'srd',
          sub: t('compendium.spellRule'),
          render: () => <T>{t(`print.spellRules.${k}` as TKey)}</T>,
        })),
      ];
  }
}

function crText(cr: number): string {
  return cr === 0.125 ? '1/8' : cr === 0.25 ? '1/4' : cr === 0.5 ? '1/2' : String(cr);
}

export { ErrorBoundary } from '@/ui/ErrorScreen';
