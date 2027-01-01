/**
 * Artificer: the items made with Replicate Magic Item, making new ones from known plans, and Magic
 * Item Tinker (Charge, Drain, Transmute) and Cheat Death on them. Rules: src/rules/replicate.ts.
 */
import { useState } from 'react';
import { View } from 'react-native';

import type { Library } from '@/rules/builder';
import { chargesLeft, findItemDef, baseItemOptions } from '@/rules/items';
import {
  chargeFeature,
  chargeItem,
  cheatDeath,
  cheatDeathFeature,
  cheatDeathItems,
  drainFeature,
  drainItem,
  drainSlotLevel,
  dropReplicas,
  knownPlans,
  orphanedReplicas,
  planItems,
  replicateCap,
  replicatedItems,
  replicateItem,
  replicateProblem,
  replicatePerRest,
  TINKER_GEAR,
  tinkerGear,
  tinkersMagicFeature,
  hasTinkersTools,
  transmuteFeature,
  transmuteItem,
} from '@/rules/replicate';
import { usesLeft } from '@/rules/resources';
import { isDead } from '@/rules/vitals';
import { slotsAvailable, spellSlots } from '@/rules/spellcasting';
import type { Item } from '@/rules/types';
import { Button, Card, Chip, Field, Row, SwitchRow, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

/** Pick a plan, the item it makes, its base weapon or armor, and whether to attune now. */
function PlanPicker({ ctx, lib, replacing, onDone }: { ctx: SheetContext; lib: Library; replacing?: Item; onDone: () => void }) {
  const { ch, t, save, report } = ctx;
  const plans = knownPlans(ch);
  const [planId, setPlanId] = useState<string>();
  const [defId, setDefId] = useState<string>();
  const [baseId, setBaseId] = useState<string>();
  const [attune, setAttune] = useState(true);
  const [query, setQuery] = useState('');
  const plan = plans.find((p) => p.id === planId);
  const items = plan ? planItems(lib, plan).filter((d) => !query.trim() || d.name.toLowerCase().includes(query.trim().toLowerCase())) : [];
  const def = defId ? lib.items[defId] : undefined;
  const bases = def?.baseItem ? baseItemOptions(lib, def) : [];
  const problem = planId && defId ? replicateProblem(ch, lib, planId, defId, baseId, replacing?.id) : undefined;
  const existing = replicatedItems(ch);
  const willVanish = !replacing && existing.length >= replicateCap(ch) ? existing[0] : undefined;

  const make = () => {
    if (!planId || !defId) return;
    if (replacing) {
      const next = transmuteItem(ch, lib, replacing.id, planId, defId, { baseId, attune });
      if (!next) return;
      save(next);
      report([t('replicate.transmuted', { from: replacing.name, to: next.inventory[next.inventory.length - 1].name })]);
    } else {
      const r = replicateItem(ch, lib, planId, defId, { baseId, attune });
      if (!r) return;
      save(r.character);
      const made = r.character.inventory[r.character.inventory.length - 1];
      report([t('replicate.made', { name: made.name }), ...r.vanished.map((v) => t('replicate.vanished', { name: v.name }))]);
    }
    onDone();
  };

  return (
    <View style={{ gap: Space.sm }}>
      <T kind="muted">{t('replicate.pickPlan')}</T>
      <Row>
        {plans.map((p) => (
          <Chip key={p.featureId} label={p.name.replace(/ \(.*\)$/, '')} selected={p.id === planId} onPress={() => { setPlanId(p.id); setDefId(planItems(lib, p).length === 1 ? planItems(lib, p)[0].id : undefined); setBaseId(undefined); setQuery(''); }} />
        ))}
      </Row>
      {plan && !planItems(lib, plan).length ? <T kind="muted">{t('replicate.notInCatalogue')}</T> : null}
      {plan?.generic ? (
        <>
          <Field label={t('replicate.search')} value={query} onChangeText={setQuery} />
          {items.length > 40 ? <T kind="muted">{t('replicate.searchCount', { shown: 40, count: items.length })}</T> : null}
          <Row>
            {items.slice(0, 40).map((d) => (
              <Chip key={d.id} label={d.name} selected={d.id === defId} onPress={() => { setDefId(d.id); setBaseId(undefined); }} />
            ))}
          </Row>
        </>
      ) : null}
      {bases.length ? (
        <>
          <T kind="muted">{t('replicate.pickBase')}</T>
          <Row>
            {bases.map((b) => (
              <Chip key={b.id} label={b.name} selected={b.id === baseId} onPress={() => setBaseId(b.id)} />
            ))}
          </Row>
        </>
      ) : null}
      {def?.attunement ? <SwitchRow label={t('replicate.attuneNow')} value={attune} onChange={setAttune} /> : null}
      {problem && problem !== 'needsBase' ? <T kind="muted">{t(`replicate.problem.${problem}`)}</T> : null}
      {willVanish && def ? <T kind="muted">{t('replicate.capWarning', { name: willVanish.name })}</T> : null}
      <Row>
        <Button label={replacing ? t('replicate.transmute') : t('replicate.make')} disabled={!def || !!problem} onPress={make} />
        <Button kind="secondary" label={t('common.cancel')} onPress={onDone} />
      </Row>
    </View>
  );
}

/** Cheat Death buttons: pick replicated Uncommon/Rare items to destroy for 20 HP each (Soul of Artifice). */
export function CheatDeath({ ctx, lib }: { ctx: SheetContext; lib: Library }) {
  const { ch, t, rules, apply } = ctx;
  const [sacrifice, setSacrifice] = useState<string[]>([]);
  if (!cheatDeathFeature(ch) || ch.hp.current > 0 || isDead(ch)) return null;
  const fodder = cheatDeathItems(ch, lib);
  return (
    <View style={{ gap: Space.xs }}>
      <T style={{ fontWeight: '700' }}>{t('replicate.cheatDeath')}</T>
      {fodder.length ? (
        <>
          <T kind="muted">{t('replicate.cheatDeathHint')}</T>
          <Row>
            {fodder.map((i) => (
              <Chip key={i.id} label={i.name} selected={sacrifice.includes(i.id)} onPress={() => setSacrifice(sacrifice.includes(i.id) ? sacrifice.filter((x) => x !== i.id) : [...sacrifice, i.id])} />
            ))}
          </Row>
          <Button
            label={sacrifice.length ? t('replicate.cheatDeathButton', { hp: Math.min(ch.hp.max, 20 * sacrifice.length) }) : t('replicate.cheatDeathPick')}
            disabled={!sacrifice.length}
            onPress={() => {
              const r = cheatDeath(ch, lib, sacrifice, rules);
              if (!r) return;
              setSacrifice([]);
              apply(r, [t('replicate.cheatedDeath', { hp: r.character.hp.current })]);
            }}
          />
        </>
      ) : (
        <T kind="muted">{t('replicate.cheatDeathNone')}</T>
      )}
    </View>
  );
}

/** Tinker's Magic: make a piece of ordinary gear that lasts until the next Long Rest. */
export function TinkersMagicCard({ ctx, lib }: { ctx: SheetContext; lib: Library }) {
  const { ch, t, save, report } = ctx;
  const [open, setOpen] = useState(false);
  const f = tinkersMagicFeature(ch);
  if (!f) return null;
  const left = usesLeft(f);
  const tools = hasTinkersTools(ch);
  const made = ch.inventory.filter((i) => i.tinkered);
  return (
    <Card title={t('replicate.tinkerTitle')}>
      <T kind="muted">{t('replicate.tinkerSummary', { left, max: f.uses!.max })}</T>
      {made.length ? <T>{t('replicate.tinkerMade', { names: made.map((i) => i.name).join(', ') })}</T> : null}
      {!tools ? <T kind="muted">{t('replicate.problem.noTools')}</T> : null}
      {open ? (
        <Row>
          {TINKER_GEAR.map((name) => (
            <Chip
              key={name}
              label={name}
              onPress={() => {
                const next = tinkerGear(ch, lib, name);
                if (!next) return;
                save(next);
                setOpen(false);
                report([t('replicate.tinkered', { name })]);
              }}
            />
          ))}
        </Row>
      ) : null}
      <Button kind={open ? 'secondary' : 'primary'} label={open ? t('common.cancel') : t('replicate.tinkerButton')} disabled={!open && (!left || !tools)} onPress={() => setOpen(!open)} />
    </Card>
  );
}

export function ReplicateCard({ ctx, lib }: { ctx: SheetContext; lib: Library }) {
  const { ch, t, save, report } = ctx;
  const [making, setMaking] = useState(false);
  const [transmuting, setTransmuting] = useState<string>();
  const [charging, setCharging] = useState<string>();
  const plans = knownPlans(ch);
  if (!plans.length) return null;

  const items = replicatedItems(ch);
  const orphans = orphanedReplicas(ch);
  const charge = chargeFeature(ch);
  const drain = drainFeature(ch);
  const transmute = transmuteFeature(ch);
  const made = ch.replicatedSinceRest ?? 0;
  const levels = spellSlots(ch).map((_, i) => i + 1).filter((l) => slotsAvailable(ch, l) > 0);
  const per = replicatePerRest(ch);

  return (
    <Card title={t('replicate.title')}>
      <T kind="muted">{t('replicate.summary', { count: items.length, cap: replicateCap(ch), made, per })}</T>
      {orphans.length ? (
        <>
          <T>{t('replicate.orphans', { names: orphans.map((i) => i.name).join(', ') })}</T>
          <Button kind="secondary" label={t('replicate.removeOrphans')} onPress={() => save(dropReplicas(ch, orphans.map((i) => i.id)))} />
        </>
      ) : null}
      {items.map((item) => {
        const def = findItemDef(lib, item);
        const charges = chargesLeft(lib, item);
        const max = def?.charges?.max;
        return (
          <View key={item.id} style={{ gap: Space.xs }}>
            <T style={{ fontWeight: '700' }}>
              {item.name}
              {def?.rarity ? ` · ${t(`items.rarities.${def.rarity}`)}` : ''}
              {charges !== undefined ? ` · ${t('replicate.charges', { left: charges, max: max ?? charges })}` : ''}
            </T>
            <Row>
              {charge && charges !== undefined && (item.chargesUsed ?? 0) > 0 ? (
                <Button kind="secondary" label={t('replicate.charge')} onPress={() => setCharging(charging === item.id ? undefined : item.id)} />
              ) : null}
              {drain ? (
                <Button
                  kind="secondary"
                  label={t('replicate.drain', { level: drainSlotLevel(lib, item) })}
                  disabled={usesLeft(drain) < 1}
                  onPress={() => {
                    const next = drainItem(ch, lib, item.id);
                    if (!next) return;
                    save(next);
                    report([t('replicate.drained', { name: item.name, level: drainSlotLevel(lib, item) })]);
                  }}
                />
              ) : null}
              {transmute ? (
                <Button kind="secondary" label={t('replicate.transmute')} disabled={usesLeft(transmute) < 1} onPress={() => setTransmuting(transmuting === item.id ? undefined : item.id)} />
              ) : null}
            </Row>
            {charging === item.id ? (
              <Row>
                {levels.length ? (
                  levels.map((l) => (
                    <Chip
                      key={l}
                      label={t('replicate.chargeWith', { level: l })}
                      onPress={() => {
                        const next = chargeItem(ch, lib, item.id, l);
                        if (!next) return;
                        save(next);
                        setCharging(undefined);
                        report([t('replicate.charged', { name: item.name, count: Math.min(l, item.chargesUsed ?? 0) })]);
                      }}
                    />
                  ))
                ) : (
                  <T kind="muted">{t('replicate.noSlots')}</T>
                )}
              </Row>
            ) : null}
            {transmuting === item.id ? <PlanPicker ctx={ctx} lib={lib} replacing={item} onDone={() => setTransmuting(undefined)} /> : null}
          </View>
        );
      })}
      {making ? (
        <PlanPicker ctx={ctx} lib={lib} onDone={() => setMaking(false)} />
      ) : (
        <>
          <T kind="muted">{t('replicate.when')}</T>
          <Button label={t('replicate.makeNew')} disabled={made >= per} onPress={() => setMaking(true)} />
        </>
      )}
      <CheatDeath ctx={ctx} lib={lib} />
    </Card>
  );
}
