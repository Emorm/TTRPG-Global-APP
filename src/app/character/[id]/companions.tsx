/**
 * Companions: familiars, a Beast Master's Primal Companion, a Find Steed steed and any other
 * creature at the character's side. Each one keeps its own Hit Points and shows its stat block;
 * the Primal Companion and the steed are worked out from the character, so they grow with it.
 */
import { Stack, useLocalSearchParams } from 'expo-router';
import { CharacterMissing } from '@/ui/CharacterMissing';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useLibrary } from '@/builder/useLibrary';
import type { BeastDef } from '@/content/types';
import { useCharacter } from '@/data/hooks';
import { useI18n } from '@/i18n';
import { offSources } from '@/rules/builder';
import {
  addCompanion,
  beastSpeeds,
  ARTIFICER_CONSTRUCTS,
  artificerConstructs,
  type ArtificerConstruct,
  COMPANION_KINDS,
  DRUID_SPIRITS,
  druidSpirits,
  loreholdSpirits,
  type DruidSpirit,
  companionStats,
  damageCompanion,
  familiarForms,
  familiarFromWildCompanion,
  wildCompanionHours,
  formatCr,
  healCompanion,
  newId,
  removeCompanion,
  renameCompanion,
  setCompanionTempHp,
  suggestedCompanions,
  investmentResists,
  patronCreatures,
  resistedDamage,
  type PatronCreature,
  summonForSpell,
  SUMMONS,
  type Character,
  type Companion,
  type CompanionKind,
  type PrimalForm,
  type SteedType,
} from '@/rules';
import { useExplain } from '@/ui/Terms';
import { BeastStats } from '@/sheet/BeastCard';
import { showAlert } from '@/ui/alert';
import { Button, Card, Chip, CommitField, Field, Row, Screen, Stepper, T, Toast } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

const PRIMAL_FORMS: PrimalForm[] = ['land', 'sea', 'sky'];
const STEED_TYPES: SteedType[] = ['celestial', 'fey', 'fiend'];

export default function CompanionsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const lib = useLibrary();
  const { character: ch, update, loaded } = useCharacter(id);
  const [messages, setMessages] = useState<string[]>([]);
  const hide = useCallback(() => setMessages([]), []);

  if (!ch) return <CharacterMissing loaded={loaded} />;
  const list = ch.companions ?? [];
  return (
    <Screen overlay={<Toast messages={messages} onHide={hide} />}>
      <Stack.Screen options={{ title: t('companions.title') }} />
      <T kind="muted">{t('companions.intro')}</T>
      {list.length === 0 ? <T kind="muted">{t('companions.none')}</T> : null}
      {list.map((comp) => (
        <CompanionCard
          key={comp.id}
          ch={ch}
          comp={comp}
          beasts={lib.beasts}
          onChange={(next) => void update(next)}
          onRemove={() =>
            showAlert(t('companions.removeTitle', { name: comp.name }), t('companions.removeText'), [
              { text: t('common.cancel'), style: 'cancel' },
              { text: t('common.delete'), style: 'destructive', onPress: () => void update(removeCompanion(ch, comp.id)) },
            ])
          }
        />
      ))}
      <AddCompanion
        ch={ch}
        beasts={lib.beasts}
        off={offSources(ch.build, lib)}
        onAdd={(comp) => {
          void update(addCompanion(ch, comp, lib.beasts));
          setMessages([t('companions.added', { name: comp.name })]);
        }}
      />
    </Screen>
  );
}

function CompanionCard({
  ch,
  comp,
  beasts,
  onChange,
  onRemove,
}: {
  ch: Character;
  comp: Companion;
  beasts: Record<string, BeastDef>;
  onChange: (next: Character) => void;
  onRemove: () => void;
}) {
  const { t } = useI18n();
  const c = useColors();
  const [amount, setAmount] = useState('');
  const [open, setOpen] = useState(false);
  const stats = companionStats(ch, comp, beasts);
  const n = Number.parseInt(amount, 10);
  const valid = Number.isFinite(n) && n > 0;
  const act = (fn: (c: Character, id: string, n: number) => Character) => {
    if (!valid) return;
    onChange(fn(ch, comp.id, n));
    setAmount('');
  };
  const down = comp.hp.current === 0;
  const explain = useExplain();
  return (
    <Card>
      <View style={styles.head}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ color: c.text, fontWeight: '800', fontSize: 18 }}>
            {comp.name}
          </Text>
          <Text numberOfLines={2} accessibilityRole="button" onPress={() => explain({ title: t(`companions.kinds.${comp.kind}`), text: t(`companions.hints.${comp.kind}`) })} style={{ color: c.muted, fontSize: 13 }}>
            {[`${t(`companions.kinds.${comp.kind}`)} ⓘ`, stats && stats.name !== comp.name ? stats.name : '', stats ? `${t('wildShape.ac')} ${stats.ac} · ${beastSpeeds(stats)}` : '']
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {comp.notes ? <Text style={{ color: c.muted, fontSize: 12 }}>{comp.notes}</Text> : null}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: down ? c.danger : c.text, fontWeight: '800', fontSize: 22, fontVariant: ['tabular-nums'] }}>
            {`${comp.hp.current}/${comp.hp.max}`}
            {comp.hp.temp ? <Text style={{ color: c.accent, fontSize: 16 }}>{` +${comp.hp.temp}`}</Text> : null}
          </Text>
          <Text style={{ color: c.muted, fontSize: 12 }}>{down ? t('companions.down') : t('sheet.hitPoints')}</Text>
        </View>
      </View>
      <Field label={t('sheet.amount')} value={amount} onChangeText={setAmount} keyboardType="number-pad" placeholder="0" />
      <Row>
        <Button kind="danger" label={t('sheet.damage')} onPress={() => act(damageCompanion)} disabled={!valid} />
        {investmentResists(ch, comp) ? (
          <Button kind="danger" label={t('companions.damageResisted')} onPress={() => act((x, id, m) => damageCompanion(x, id, resistedDamage(m)))} disabled={!valid} />
        ) : null}
        <Button label={t('sheet.heal')} onPress={() => act(healCompanion)} disabled={!valid} />
        <Button kind="secondary" label={t('sheet.temp')} onPress={() => act(setCompanionTempHp)} disabled={!valid} />
      </Row>
      <Row>
        <Button kind="secondary" label={open ? t('companions.hideStats') : t('companions.showStats')} onPress={() => setOpen(!open)} />
        <Button kind="secondary" label={t('companions.remove')} onPress={onRemove} />
      </Row>
      {open ? <CommitField label={t('companions.name')} value={comp.name} onCommit={(name) => name && onChange(renameCompanion(ch, comp.id, name))} /> : null}
      {open && stats ? <BeastStats beast={stats} /> : null}
    </Card>
  );
}

function AddCompanion({ ch, beasts, off, onAdd }: { ch: Character; beasts: Record<string, BeastDef>; off: string[]; onAdd: (comp: Omit<Companion, 'hp'>) => void }) {
  const { t } = useI18n();
  const c = useColors();
  const suggested = suggestedCompanions(ch);
  const [kind, setKind] = useState<CompanionKind>(suggested[0] ?? 'familiar');
  const [name, setName] = useState('');
  const [form, setForm] = useState<PrimalForm>('land');
  const [steed, setSteed] = useState<SteedType>('celestial');
  const constructs = artificerConstructs(ch);
  const [construct, setConstruct] = useState<ArtificerConstruct>(constructs[0] ?? 'defender');
  // Druid circle spirits, and the Lorehold Ancient Companion's (Mages of Strixhaven).
  const spirits = [...druidSpirits(ch), ...loreholdSpirits(ch)];
  const [spirit, setSpirit] = useState<DruidSpirit>(spirits[0] ?? 'wildfire');
  const patrons = patronCreatures(ch);
  const [patron, setPatron] = useState<PatronCreature>(patrons[0] ?? 'vestige');
  const [slot, setSlot] = useState(2);
  const [maxHp, setMaxHp] = useState(10);
  const [query, setQuery] = useState('');
  const [beastId, setBeastId] = useState<string | undefined>(undefined);
  // Summoning spells the character knows come first.
  const known = SUMMONS.filter((s) => ch.spells.some((x) => summonForSpell(x.spellId)?.id === s.id));
  const [summonId, setSummonId] = useState<string | undefined>(known[0]?.id);
  const summon = SUMMONS.find((s) => s.id === summonId);
  const [summonForm, setSummonForm] = useState<string | undefined>(undefined);

  const choices = useMemo(() => {
    const hidden = new Set(off);
    const all = Object.values(beasts).filter((b) => !hidden.has(b.source));
    const pool = kind === 'familiar' ? familiarForms(all, ch) : all;
    const q = query.trim().toLowerCase();
    return pool
      .filter((b) => !q || b.name.toLowerCase().includes(q))
      .sort((a, b) => a.cr - b.cr || a.name.localeCompare(b.name))
      .slice(0, 30);
  }, [beasts, kind, query, off, ch]);

  const picksBeast = kind === 'familiar' || kind === 'beast' || (kind === 'summon' && !summon);
  const picked = beastId ? beasts[beastId] : undefined;
  const preview: Omit<Companion, 'hp'> = {
    id: newId(),
    name: name.trim(),
    kind,
    ...(picksBeast && beastId ? { beastId } : {}),
    ...(kind === 'primal' ? { primalForm: form } : {}),
    ...(kind === 'steed' ? { steedType: steed, slotLevel: slot } : {}),
    ...(kind === 'construct' ? { construct } : {}),
    ...(kind === 'spirit' ? { spirit } : {}),
    ...(kind === 'patron' ? { patronCreature: patron } : {}),
    ...(kind === 'summon' && summon ? { summonId: summon.id, summonForm: summonForm ?? summon.forms[0].id, slotLevel: Math.max(slot, summon.baseLevel) } : {}),
    ...(kind === 'other' || (picksBeast && !beastId) ? { maxHpOverride: maxHp } : {}),
    // Wild Companion: the Fey familiar vanishes when the Druid finishes a Long Rest (2024), or after
    // half the Druid level in hours (2014: noted on it, the app keeps no clock).
    ...(kind === 'familiar' && familiarFromWildCompanion(ch)
      ? wildCompanionHours(ch)
        ? { notes: t('companions.lastsHours', { hours: wildCompanionHours(ch)! }) }
        : { untilLongRest: true }
      : {}),
  };
  const stats = companionStats(ch, { ...preview, hp: { current: 0, max: 0, temp: 0 } }, beasts);
  const defaultName = stats?.name ?? '';
  const ready = !!(name.trim() || defaultName);

  return (
    <Card title={t('companions.add')}>
      <Row>
        {COMPANION_KINDS.filter((k) => (k !== 'construct' || constructs.length) && (k !== 'spirit' || spirits.length) && (k !== 'patron' || patrons.length)).map((k) => (
          <Chip
            key={k}
            label={suggested.includes(k) ? `★ ${t(`companions.kinds.${k}`)}` : t(`companions.kinds.${k}`)}
            selected={kind === k}
            onPress={() => {
              setKind(k);
              setBeastId(undefined);
            }}
          />
        ))}
      </Row>
      <T kind="muted">{t(`companions.hints.${kind}`)}</T>

      {kind === 'primal' ? (
        <Row>
          {PRIMAL_FORMS.map((f) => (
            <Chip key={f} label={t(`companions.primal.${f}`)} selected={form === f} onPress={() => setForm(f)} />
          ))}
        </Row>
      ) : null}

      {kind === 'construct' ? (
        <Row>
          {(constructs.length ? constructs : ARTIFICER_CONSTRUCTS).map((k) => (
            <Chip key={k} label={t(`companions.construct.${k}`)} selected={construct === k} onPress={() => setConstruct(k)} />
          ))}
        </Row>
      ) : null}

      {kind === 'spirit' ? (
        <Row>
          {(spirits.length ? spirits : DRUID_SPIRITS).map((k) => (
            <Chip key={k} label={t(`companions.spirit.${k}`)} selected={spirit === k} onPress={() => setSpirit(k)} />
          ))}
        </Row>
      ) : null}

      {kind === 'patron' && patrons.length > 1 ? (
        <Row>
          {patrons.map((k) => (
            <Chip key={k} label={t(`companions.patron.${k}`)} selected={patron === k} onPress={() => setPatron(k)} />
          ))}
        </Row>
      ) : null}

      {kind === 'steed' ? (
        <>
          <Row>
            {STEED_TYPES.map((s) => (
              <Chip key={s} label={t(`companions.steed.${s}`)} selected={steed === s} onPress={() => setSteed(s)} />
            ))}
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <T>{t('companions.slotLevel')}</T>
            <Stepper label={t('companions.slotLevel')} value={slot} min={2} max={9} onChange={setSlot} />
          </Row>
        </>
      ) : null}

      {kind === 'summon' ? (
        <>
          <Row>
            {SUMMONS.map((s) => (
              <Chip
                key={s.id}
                label={`${known.includes(s) ? '★ ' : ''}${s.name}`}
                selected={summonId === s.id}
                onPress={() => {
                  setSummonId(summonId === s.id ? undefined : s.id);
                  setSummonForm(undefined);
                  setSlot((n) => Math.max(n, s.baseLevel));
                }}
              />
            ))}
          </Row>
          {summon ? (
            <>
              <Row>
                {summon.forms.map((f) => (
                  <Chip key={f.id} label={f.name} selected={(summonForm ?? summon.forms[0].id) === f.id} onPress={() => setSummonForm(f.id)} />
                ))}
              </Row>
              <Row style={{ justifyContent: 'space-between' }}>
                <T>{t('companions.slotLevel')}</T>
                <Stepper label={t('companions.slotLevel')} value={Math.max(slot, summon.baseLevel)} min={summon.baseLevel} max={9} onChange={setSlot} />
              </Row>
            </>
          ) : (
            <T kind="muted">{t('companions.summonOther')}</T>
          )}
        </>
      ) : null}

      {picksBeast ? (
        <>
          <Field label={t('wildShape.search')} value={query} onChangeText={setQuery} autoCorrect={false} />
          <View style={{ gap: Space.xs }}>
            {choices.map((b) => {
              const on = b.id === beastId;
              return (
                <Pressable
                  key={b.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setBeastId(on ? undefined : b.id)}
                  style={[styles.pick, { borderColor: on ? c.accent : c.border, backgroundColor: on ? c.surfaceAlt : c.surface }]}>
                  <Text numberOfLines={1} style={{ color: c.text, fontWeight: '700', flex: 1 }}>
                    {on ? '✓ ' : ''}
                    {b.name}
                  </Text>
                  <Text style={{ color: c.muted, fontSize: 12 }}>{`${t('wildShape.cr', { cr: formatCr(b.cr) })} · ${t('wildShape.ac')} ${b.ac} · ${t('wildShape.hp')} ${b.hp}`}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}

      {kind === 'other' || (picksBeast && !picked) ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <T>{t('companions.maxHp')}</T>
          <Stepper label={t('companions.maxHp')} value={maxHp} min={1} max={999} onChange={setMaxHp} />
        </Row>
      ) : null}

      {stats ? <T kind="muted">{`${stats.name} · ${t('wildShape.ac')} ${stats.ac} · ${t('wildShape.hp')} ${stats.hp} · ${beastSpeeds(stats)}`}</T> : null}
      <Field label={t('companions.name')} value={name} onChangeText={setName} placeholder={defaultName || t('companions.namePlaceholder')} />
      <Button
        label={t('companions.addButton')}
        disabled={!ready}
        onPress={() => {
          onAdd({ ...preview, name: name.trim() || defaultName });
          setName('');
          setBeastId(undefined);
          setQuery('');
        }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  pick: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, borderWidth: 1, borderRadius: Radius.md, paddingVertical: Space.sm, paddingHorizontal: Space.md },
});

export { ErrorBoundary } from '@/ui/ErrorScreen';
