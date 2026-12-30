import { View } from 'react-native';

import { newId, type Faction, type ProfileField, type Standing } from '@/rules';
import { Button, Card, Chip, CommitField, Row } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import { confirmThen } from '@/ui/alert';
import { router, type Href } from 'expo-router';
import { compendiumHref, type CompendiumKind } from '@/builder/compendiumLink';
import { loc } from '@/builder/labels';
import { useLibrary } from '@/builder/useLibrary';
import type { SheetContext } from './context';
import { PortraitCard } from './Portrait';

/** Where the character comes from: species, background, origin feat and classes, each opening its Compendium entry. */
function OriginsCard({ ctx }: { ctx: SheetContext }) {
  const { ch, t, language } = ctx;
  const lib = useLibrary();
  const b = ch.build;
  if (!b) return null;
  const species = b.speciesId ? lib.species[b.speciesId] : undefined;
  const background = b.backgroundId ? lib.backgrounds[b.backgroundId] : undefined;
  const featId = b.backgroundId ? (b.choices['bg/feat']?.[0] ?? background?.feat) : undefined;
  const feat = featId ? lib.feats[featId] : undefined;
  const links: { label: string; kind: CompendiumKind; id: string }[] = [
    ...(species ? [{ label: `${t('profile.originSpecies')}: ${loc(species, language)}`, kind: 'species' as const, id: species.id }] : []),
    ...(background ? [{ label: `${t('profile.originBackground')}: ${loc(background, language)}`, kind: 'backgrounds' as const, id: background.id }] : []),
    ...(feat ? [{ label: `${t('profile.originFeat')}: ${loc(feat, language)}`, kind: 'feats' as const, id: feat.id }] : []),
    ...b.classes.flatMap((x) => {
      const cls = lib.classes[x.classId];
      const sub = x.subclassId ? lib.subclasses[x.subclassId] : undefined;
      return [
        ...(cls ? [{ label: `${loc(cls, language)} ${x.level}`, kind: 'classes' as const, id: cls.id }] : []),
        ...(sub ? [{ label: loc(sub, language), kind: 'subclasses' as const, id: sub.id }] : []),
      ];
    }),
  ];
  return (
    <Card title={t('profile.origins')}>
      <Row>
        {links.map((l) => (
          <Chip key={`${l.kind}:${l.id}`} label={`📖 ${l.label}`} onPress={() => router.push(compendiumHref(l.kind, l.id))} />
        ))}
      </Row>
      <Button kind="secondary" label={t('profile.changeOrigins')} onPress={() => router.push(`/character/build/${ch.id}?step=species` as Href)} />
    </Card>
  );
}

const APPEARANCE: ProfileField[] = ['age', 'height', 'weight', 'eyes', 'hair', 'skin', 'pronouns', 'alignment', 'faith', 'homeland', 'occupation', 'marks', 'clothing', 'voice'];
const PERSONALITY: ProfileField[] = ['personality', 'ideals', 'bonds', 'flaws'];
const STORY: ProfileField[] = ['backstory', 'allies', 'enemies', 'goals', 'secrets', 'otherNotes'];
const STANDINGS: Standing[] = ['ally', 'neutral', 'hostile'];

/** Who the character is: page 2 of the printed sheet. */
export function BackgroundTab({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const c = useColors();
  const profile = ch.profile;
  const factions = profile.factions ?? [];
  const setField = (k: ProfileField, text: string) => save({ ...ch, profile: { ...ch.profile, [k]: text || undefined } });
  const setFactions = (next: Faction[]) => save({ ...ch, profile: { ...ch.profile, factions: next } });
  const updateFaction = (id: string, patch: Partial<Faction>) => setFactions(factions.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const label = (k: ProfileField) => (k === 'secrets' ? `${t('profile.secrets')} ${t('profile.secretsHint')}` : t(`profile.${k}`));

  return (
    <>
      <PortraitCard ctx={ctx} />
      <OriginsCard ctx={ctx} />
      <Card title={t('profile.appearance')}>
        {APPEARANCE.map((k) => (
          <CommitField key={k} label={t(`profile.${k}`)} value={profile[k]} onCommit={(text) => setField(k, text)} />
        ))}
      </Card>
      <Card title={t('profile.personality')}>
        {PERSONALITY.map((k) => (
          <CommitField key={k} label={t(`profile.${k}`)} value={profile[k]} multiline onCommit={(text) => setField(k, text)} />
        ))}
      </Card>
      <Card title={t('profile.backstory')}>
        {STORY.map((k) => (
          <CommitField key={k} label={label(k)} value={profile[k]} multiline onCommit={(text) => setField(k, text)} />
        ))}
      </Card>
      <Card title={t('profile.factions')}>
        {factions.map((f) => (
          <View key={f.id} style={{ gap: Space.sm, padding: Space.sm, borderRadius: Radius.md, backgroundColor: c.surfaceAlt }}>
            <CommitField label={t('profile.faction')} value={f.name} onCommit={(name) => updateFaction(f.id, { name })} />
            <CommitField label={t('profile.rank')} value={f.rank} onCommit={(rank) => updateFaction(f.id, { rank })} />
            <Row>
              {STANDINGS.map((s) => (
                <Chip key={s} label={t(`profile.${s}`)} selected={f.standing === s} onPress={() => updateFaction(f.id, { standing: s })} />
              ))}
            </Row>
            <CommitField label={t('profile.factionNotes')} value={f.notes} onCommit={(notes) => updateFaction(f.id, { notes })} />
            <Button kind="secondary" label={t('common.delete')} onPress={() => confirmThen(t('explain.deleteTitle'), t('explain.deleteAsk', { name: f.name }), t('common.delete'), t('common.cancel'), () => setFactions(factions.filter((x) => x.id !== f.id)))} />
          </View>
        ))}
        <Button kind="secondary" label={`+ ${t('profile.addFaction')}`} onPress={() => setFactions([...factions, { id: newId(), name: '', rank: '', standing: 'neutral', notes: '' }])} />
      </Card>
    </>
  );
}
