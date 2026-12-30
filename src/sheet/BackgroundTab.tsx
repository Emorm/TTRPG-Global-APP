import { View } from 'react-native';

import { newId, type Faction, type ProfileField, type Standing } from '@/rules';
import { Button, Card, Chip, CommitField, Row } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import { confirmThen } from '@/ui/alert';
import type { SheetContext } from './context';
import { PortraitCard } from './Portrait';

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
