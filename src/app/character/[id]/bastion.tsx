/**
 * Bastion (2024 rules): the character's home base from level 5. Pick special facilities, give
 * them orders each Bastion turn (or maintain the Bastion and roll an event), and keep the log.
 */
import { RulesText } from '@/ui/RulesText';
import { CharacterMissing } from '@/ui/CharacterMissing';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { sourceName } from '@/builder/ChoiceCard';
import { useLibrary } from '@/builder/useLibrary';
import { BASIC_FACILITIES, FACILITIES, type BasicFacility, type FacilitySpace } from '@/content/bastions';
import { useCharacter } from '@/data/hooks';
import { useI18n } from '@/i18n';
import {
  addBasicRoom,
  addFacility,
  BASIC_ADD_COST,
  BASIC_ENLARGE_COST,
  BASTION_LEVEL,
  defenderCapacity,
  ENLARGE_SPECIAL_COST,
  enlargeBasicRoom,
  facilityDef,
  facilityProblem,
  neglectLeft,
  newBastion,
  removeBasicRoom,
  removeFacility,
  specialFacilityCount,
  takeBastionTurn,
  updateFacility,
  type Bastion,
  type BastionOrderPick,
  type BastionTurnLog,
  type Character,
} from '@/rules';
import { confirmThen, showAlert } from '@/ui/alert';
import { Button, Card, Chip, CommitField, Row, Screen, Stepper, SwitchRow, T, Toast } from '@/ui/kit';
import { Space } from '@/ui/theme';

type TFn = ReturnType<typeof useI18n>['t'];

const SIZES: FacilitySpace[] = ['cramped', 'roomy', 'vast'];

export default function BastionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const lib = useLibrary();
  const { character: ch, update, loaded } = useCharacter(id);
  const [messages, setMessages] = useState<string[]>([]);
  const hide = useCallback(() => setMessages([]), []);
  const [orders, setOrders] = useState<Record<string, string>>({});
  const [maintain, setMaintain] = useState(false);

  if (!ch) return <CharacterMissing loaded={loaded} />;
  const b = ch.bastion;
  const source = (s: string) => (s === 'dmg2024' ? t('bastion.dmg') : sourceName(lib, s));
  const save = (next: Bastion | undefined) => void update({ ...ch, bastion: next });

  if (!b) {
    return (
      <Screen>
        <Stack.Screen options={{ title: t('bastion.title') }} />
        <T kind="muted">{t('bastion.intro')}</T>
        {ch.level < BASTION_LEVEL ? (
          <T kind="muted">{t('bastion.tooLow', { level: BASTION_LEVEL })}</T>
        ) : (
          <Button label={t('bastion.found')} onPress={() => save(newBastion())} />
        )}
      </Screen>
    );
  }

  const max = specialFacilityCount(ch.level);
  const capacity = defenderCapacity(b);
  const left = neglectLeft(ch) ?? 0;
  const picks: BastionOrderPick[] = Object.entries(orders).map(([facility, option]) => ({ facility, option }));

  const takeTurn = () => {
    const r = takeBastionTurn(ch, { maintain, orders: picks });
    if (typeof r === 'string') {
      setMessages([t(r === 'level' ? 'bastion.tooLow' : 'bastion.none', { level: BASTION_LEVEL })]);
      return;
    }
    void update(r.character);
    setOrders({});
    setMaintain(false);
    setMessages(r.lost ? [t('bastion.lost')] : logLines(t, r.log, r.character));
  };

  return (
    <Screen overlay={<Toast messages={messages} onHide={hide} />}>
      <Stack.Screen options={{ title: b.name || t('bastion.title') }} />
      <Card title={t('bastion.overview')}>
        <CommitField label={t('bastion.name')} value={b.name} onCommit={(name) => save({ ...b, name: name || undefined })} />
        <T>{t('bastion.turns', { count: b.turn })}</T>
        <Stepper label={t('bastion.defenders', { max: capacity })} value={b.defenders} min={0} max={Math.max(capacity, b.defenders)} onChange={(v) => save({ ...b, defenders: v })} />
        <SwitchRow label={t('bastion.walled')} value={!!b.walled} onChange={(v) => save({ ...b, walled: v })} />
        <T kind="muted">{t('bastion.wallCost')}</T>
        {b.armoryStocked ? <T kind="muted">{t('bastion.armoryStocked')}</T> : null}
        {b.idleTurns > 0 ? <T kind="muted">{t('bastion.neglect', { count: left })}</T> : null}
      </Card>

      <Card title={t('bastion.facilities', { count: b.facilities.length, max })}>
        {b.facilities.length === 0 ? <T kind="muted">{t('bastion.noFacilities')}</T> : null}
        {b.facilities.map((f) => {
          const def = facilityDef(f.id);
          if (!def) return null;
          const shut = f.shutUntil !== undefined && f.shutUntil > b.turn;
          return (
            <View key={f.key} style={{ gap: Space.xs, paddingVertical: Space.sm }}>
              <T kind="label">{def.name}</T>
              <T kind="muted">
                {t('bastion.facilityLine', { space: t(`bastion.space.${def.space}`), hirelings: def.hirelings, order: t(`bastion.order.${def.order}`), source: source(def.source) })}
              </T>
              {def.prereq ? <T kind="muted">{t('bastion.prereq', { text: def.prereq })}</T> : null}
              {def.passive ? <T>{def.passive}</T> : null}
              {shut ? <T kind="muted">{t('bastion.shut')}</T> : null}
              {def.options.map((o) => (
                <View key={o.name}>
                  <Chip
                    label={o.name}
                    selected={orders[f.key] === o.name}
                    disabled={shut || maintain}
                    onPress={() =>
                      setOrders((prev) => {
                        const next = { ...prev };
                        if (next[f.key] === o.name) delete next[f.key];
                        else next[f.key] = o.name;
                        return next;
                      })
                    }
                  />
                  <T kind="muted">{o.text}</T>
                </View>
              ))}
              {def.enlarge ? (
                <SwitchRow label={t('bastion.enlarged', { gp: ENLARGE_SPECIAL_COST })} value={!!f.enlarged} onChange={(v) => save(updateFacility(b, f.key, { enlarged: v }))} />
              ) : null}
              {def.enlarge ? <T kind="muted">{def.enlarge}</T> : null}
              <CommitField label={t('bastion.note')} value={f.note} onCommit={(note) => save(updateFacility(b, f.key, { note: note || undefined }))} />
              <Button
                label={t('common.delete')}
                kind="secondary"
                onPress={() =>
                  showAlert(t('bastion.removeTitle', { name: def.name }), t('bastion.removeText'), [
                    { text: t('common.cancel'), style: 'cancel' },
                    { text: t('common.delete'), style: 'destructive', onPress: () => save(removeFacility(b, f.key)) },
                  ])
                }
              />
            </View>
          );
        })}
      </Card>

      {b.facilities.length < max ? <AddFacility b={b} level={ch.level} t={t} source={source} onAdd={(fid) => save(addFacility(b, ch.level, fid))} /> : null}

      <Card title={t('bastion.turnTitle')}>
        <T kind="muted">{t('bastion.turnIntro')}</T>
        <SwitchRow label={t('bastion.maintain')} value={maintain} onChange={setMaintain} />
        <T kind="muted">{maintain ? t('bastion.maintainHint') : t('bastion.ordersPicked', { count: picks.length })}</T>
        <Button label={t('bastion.takeTurn')} onPress={takeTurn} />
      </Card>

      <BasicRooms b={b} t={t} onChange={save} />

      {b.log.length ? (
        <Card title={t('bastion.log')}>
          {b.log.map((entry) => (
            <View key={entry.turn} style={{ paddingVertical: Space.xs }}>
              {logLines(t, entry, ch).map((line, i) => (
                <T key={i} kind={i === 0 ? 'body' : 'muted'}>
                  {line}
                </T>
              ))}
            </View>
          ))}
        </Card>
      ) : null}

      <Button
        label={t('bastion.abandon')}
        kind="secondary"
        onPress={() =>
          showAlert(t('bastion.abandonTitle'), t('bastion.abandonText'), [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('common.delete'), style: 'destructive', onPress: () => save(undefined) },
          ])
        }
      />
    </Screen>
  );
}

function AddFacility({ b, level, t, source, onAdd }: { b: Bastion; level: number; t: TFn; source: (s: string) => string; onAdd: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  // Tap a facility to read what it does first; Add puts it in the Bastion.
  const [reading, setReading] = useState<string>();
  const list = FACILITIES.filter((f) => !facilityProblem(b, level, f.id));
  return (
    <Card title={t('bastion.addFacility')}>
      {!open ? (
        <Button label={t('bastion.chooseFacility', { count: list.length })} kind="secondary" onPress={() => setOpen(true)} />
      ) : (
        list.map((f) => (
          <View key={f.id} style={{ gap: Space.xs, paddingVertical: Space.xs }}>
            <Row>
              <Chip label={f.name} selected={reading === f.id} onPress={() => setReading(reading === f.id ? undefined : f.id)} />
            </Row>
            {reading === f.id ? (
              <View style={{ gap: Space.xs }}>
                {f.passive ? <RulesText text={f.passive} /> : null}
                {f.options.map((o) => (
                  <RulesText key={o.name} text={`${o.name}: ${o.text}`} />
                ))}
                <Button
                  label={t('bastion.addThis', { name: f.name })}
                  onPress={() => {
                    onAdd(f.id);
                    setReading(undefined);
                    setOpen(false);
                  }}
                />
              </View>
            ) : null}
            <T kind="muted">
              {t('bastion.facilityPick', { level: f.level, space: t(`bastion.space.${f.space}`), order: t(`bastion.order.${f.order}`), source: source(f.source) })}
              {f.prereq ? ` · ${f.prereq}` : ''}
            </T>
          </View>
        ))
      )}
    </Card>
  );
}

function BasicRooms({ b, t, onChange }: { b: Bastion; t: TFn; onChange: (b: Bastion) => void }) {
  const [kind, setKind] = useState<BasicFacility>('bedroom');
  const [size, setSize] = useState<FacilitySpace>('cramped');
  const add = BASIC_ADD_COST[size];
  return (
    <Card title={t('bastion.basic')}>
      <T kind="muted">{t('bastion.basicIntro')}</T>
      {b.basic.map((r) => {
        const up = BASIC_ENLARGE_COST[r.size];
        return (
          <Row key={r.key} style={{ justifyContent: 'space-between' }}>
            <T>{`${t(`bastion.room.${r.kind}`)} · ${t(`bastion.space.${r.size}`)}`}</T>
            <Row>
              {up ? <Button label={t('bastion.enlarge', { gp: up.gp, days: up.days })} kind="secondary" onPress={() => onChange(enlargeBasicRoom(b, r.key))} /> : null}
              <Button
                label={t('common.delete')}
                kind="secondary"
                onPress={() => confirmThen(t('common.delete'), t('common.deleteAsk', { name: t(`bastion.room.${r.kind}`) }), t('common.delete'), t('common.cancel'), () => onChange(removeBasicRoom(b, r.key)))}
              />
            </Row>
          </Row>
        );
      })}
      <Row>
        {BASIC_FACILITIES.map((k) => (
          <Chip key={k} label={t(`bastion.room.${k}`)} selected={kind === k} onPress={() => setKind(k)} />
        ))}
      </Row>
      <Row>
        {SIZES.map((s) => (
          <Chip key={s} label={t(`bastion.space.${s}`)} selected={size === s} onPress={() => setSize(s)} />
        ))}
      </Row>
      <Button label={t('bastion.addRoom', { gp: add.gp, days: add.days })} onPress={() => onChange(addBasicRoom(b, kind, size))} />
    </Card>
  );
}

/** Readable lines for one Bastion turn. */
function logLines(t: TFn, log: BastionTurnLog, ch: Character): string[] {
  const lines = [t('bastion.turnN', { turn: log.turn })];
  const b = ch.bastion;
  const name = (key: string) => {
    const f = b?.facilities.find((x) => x.key === key);
    return (f && facilityDef(f.id)?.name) ?? key;
  };
  for (const o of log.orders) lines.push(t('bastion.orderDone', { facility: name(o.facility), option: o.option }));
  if (log.recruited) lines.push(t('bastion.recruited', { count: log.recruited }));
  if (log.cost) lines.push(t('bastion.costDue', { gp: log.cost }));
  const e = log.event;
  if (e) {
    lines.push(`${t(`bastion.event.${e.kind}`)} (d100 ${e.roll})`);
    if (e.guest) lines.push(t(`bastion.guest.${e.guest}`));
    if (e.dice?.length) lines.push(t('bastion.dice', { dice: e.dice.join(', ') }));
    if (e.refugees) lines.push(t('bastion.refugees', { count: e.refugees }));
    if (e.gold) lines.push(t('bastion.gold', { gp: e.gold }));
    if (e.cost) lines.push(t('bastion.costOffer', { gp: e.cost }));
    if (e.defendersLost) lines.push(t('bastion.defendersLost', { count: e.defendersLost }));
    if (e.defendersGained) lines.push(t('bastion.defendersGained', { count: e.defendersGained }));
    if (e.shut) lines.push(t('bastion.shutBy', { facility: name(e.shut) }));
  }
  if (!log.maintain && !log.orders.length) lines.push(t('bastion.idle'));
  return lines;
}

export { ErrorBoundary } from '@/ui/ErrorScreen';
