import { useRef, useState } from 'react';
import { Linking, Pressable, TextInput, View } from 'react-native';
import { realWorldLink } from '@/rules/realWorld';
import { checkLastCharge } from '@/rules/lastCharge';
import type { Character } from '@/rules/types';

import { useLibrary } from '@/builder/useLibrary';
import type { TKey } from '@/i18n';
import {
  activateItem,
  activationProblem,
  itemActivations,
  attunedCount,
  autoStore,
  containerContents,
  containerLoad,
  containerSpec,
  fitsIn,
  moveItem,
  overfull,
  canAttune,
  castFromItem,
  chargesLeft,
  equipConflict,
  itemActive,
  itemSpells,
  itemUse,
  readScroll,
  recoverAmmo,
  highestSlotLevel,
  scrollLevel,
  scrollNumbers,
  scrollSpellChoices,
  consumeItem,
  findItemDef,
  stripItems,
  summarizeItems,
  carriedWeight,
  carryingCapacity,
  loadState,
  COINS,
  DAMAGE_TYPES,
  ITEM_KINDS,
  maxAttuned,
  newId,
  removeItem,
  toggleAttunement,
  focusAfterAttuning,
  focusClasses,
  setFocus,
  upsertItem,
  addOrStack,
  mergeStacks,
  itemMatches,
  itemTags,
  ITEM_FILTERS,
  ITEM_SORTS,
  sortItems,
  type ItemSort,
  wealthInGp,
  type ItemFilter,
  type Coin,
  type Item,
  type ItemSpell,
  type ItemKind,
  type ItemWarning,
  curseActive,
  itemCurse,
  setCurseActive,
} from '@/rules';
import { offSources, type Library } from '@/rules/builder';
import { Button, Card, Chip, DecimalField, Field, NumberField, Row, Stepper, SwitchRow, T, useRevealOnMount } from '@/ui/kit';
import { RulesText } from '@/ui/RulesText';
import { TermText } from '@/ui/Terms';
import { Radius, Space, useColors } from '@/ui/theme';

import { Hint } from '@/ui/Hint';

import { locText } from '@/builder/labels';
import { confirmThen } from '@/ui/alert';
import type { SheetContext } from './context';
import { CustomItemsCard, ItemCounters } from './CustomItems';
import { ReplicateCard, TinkersMagicCard } from './ReplicateCard';
import { arcaneFirearmFeature, canBeFirearm, legacyFirearm, setArcaneFirearm } from '@/rules/replicate';
import { enspelledChoices, enspelledNumbers, enspelledRule, enspelledSpell } from '@/rules/enspelled';
import { gpText, WorthControls } from './WorthControls';
import { CombineItems } from './CombineItems';
import { useCurseGuard } from './curseGuard';
import { ItemTableCard } from './ItemTables';
import { ItemLinesCard } from './ItemLines';
import { copyFromScroll, copyPlan, spellbookClass } from '@/rules/spellbook';
import { ItemPicker, itemSubtitle } from './ItemPicker';

export function InventoryTab({ ctx }: { ctx: SheetContext }) {
  const { ch, rules, t, save } = ctx;
  const c = useColors();
  const lib = useLibrary();
  const [adding, setAdding] = useState<'catalogue' | 'custom' | 'combine'>();
  // Filters and search: a long inventory narrowed down to one kind of item (Components, Weapons…).
  const [filter, setFilter] = useState<ItemFilter | undefined>(undefined);
  const [query, setQuery] = useState('');
  const defOf = (i: Item) => findItemDef(lib, i);
  const counts = Object.fromEntries(ITEM_FILTERS.map((f) => [f, ch.inventory.filter((i) => itemMatches(i, defOf(i), f)).length])) as Record<ItemFilter, number>;
  const narrowed = !!filter || !!query.trim();
  const [sort, setSort] = useState<ItemSort>('added');
  const [sorting, setSorting] = useState(false);
  const shown = narrowed ? sortItems(ch.inventory.filter((i) => itemMatches(i, defOf(i), filter, query)), defOf, sort) : [];
  const merged = mergeStacks(ch);
  const weight = carriedWeight(ch, rules.supplies);
  const capacity = carryingCapacity(ch);

  return (
    <>
      <Hint text="hints.inventory" />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T style={{ color: weight > capacity ? c.danger : c.text, fontWeight: '700' }}>{t('inventory.carried', { weight, capacity })}</T>
          <T kind="muted">{t('inventory.attunedCount', { count: attunedCount(ch), max: maxAttuned(ch) })}</T>
        </Row>
        {loadState(weight, capacity) !== 'ok' ? <T style={{ color: c.danger }}>{t(loadState(weight, capacity) === 'drag' ? 'inventory.overDrag' : 'inventory.overMax', { max: capacity * 2 })}</T> : null}
        <SwitchRow label={t('inventory.coinWeight')} value={!!ch.coinWeight} onChange={(on) => save({ ...ch, coinWeight: on || undefined, updatedAt: Date.now() })} />
      </Card>

      <ItemEffectsCard ctx={ctx} lib={lib} />

      <CustomItemsCard ctx={ctx} lib={lib} />

      <TinkersMagicCard ctx={ctx} lib={lib} />

      <ReplicateCard ctx={ctx} lib={lib} />

      <Coins ctx={ctx} />

      {adding === 'custom' ? (
        <ItemForm
          ctx={ctx}
          onDone={(item) => {
            if (item) ctx.save(upsertItem(ch, item));
            setAdding(undefined);
          }}
        />
      ) : adding === 'combine' ? (
        <CombineItems
          lib={lib}
          disabledSources={offSources(ch.build, lib)}
          onDone={(item) => {
            if (item) ctx.save(upsertItem(ch, item));
            setAdding(undefined);
          }}
        />
      ) : adding === 'catalogue' ? (
        <ItemPicker
          t={t}
          lib={lib}
          disabledSources={offSources(ch.build, lib)}
          onDone={(item) => {
            // The same item again stacks onto the one carried (Diamond dust ×2), instead of a second row.
            if (item) ctx.save(addOrStack(ch, autoStore(ch, lib, item)));
            setAdding(undefined);
          }}
        />
      ) : (
        <Row>
          <Button label={`+ ${t('items.fromCatalogue')}`} onPress={() => setAdding('catalogue')} />
          <Button kind="secondary" label={`+ ${t('items.custom')}`} onPress={() => setAdding('custom')} />
          <Button kind="secondary" label={`⚗ ${t('custom.open')}`} onPress={() => setAdding('combine')} />
        </Row>
      )}

      <Card>
        {ch.inventory.length === 0 ? <T kind="muted">{t('inventory.empty')}</T> : null}
        {ch.inventory.length > 0 ? (
          <>
            <Field label={t('inventory.search')} value={query} onChangeText={setQuery} />
            <Row>
              <Chip label={t('inventory.filters.all')} selected={!filter} onPress={() => setFilter(undefined)} />
              {ITEM_FILTERS.filter((f) => counts[f] > 0).map((f) => (
                <Chip key={f} label={`${t(`inventory.filters.${f}`)} (${counts[f]})`} selected={filter === f} onPress={() => setFilter(filter === f ? undefined : f)} />
              ))}
            </Row>
            <Row>
              <Chip label={t('inventory.sort.title', { by: t(`inventory.sort.${sort}`) })} selected={sorting || sort !== 'added'} onPress={() => setSorting(!sorting)} />
              {sorting
                ? ITEM_SORTS.map((x) => <Chip key={x} label={t(`inventory.sort.${x}`)} selected={sort === x} onPress={() => (setSort(x), setSorting(false))} />)
                : null}
            </Row>
            {merged !== ch ? <Button kind="secondary" label={t('inventory.mergeStacks')} onPress={() => ctx.save(merged)} /> : null}
          </>
        ) : null}
        {narrowed ? (
          shown.length ? (
            shown.map((item) => <ItemRow key={item.id} ctx={ctx} item={item} lib={lib} />)
          ) : (
            <T kind="muted">{t('inventory.noMatch')}</T>
          )
        ) : (
          sortItems(ch.inventory.filter((item) => !item.containerId || !ch.inventory.some((x) => x.id === item.containerId)), defOf, sort)
            .map((item) => <ItemTree key={item.id} ctx={ctx} item={item} lib={lib} depth={0} />)
        )}
      </Card>
    </>
  );
}

/** An item and, for a container, what it holds (indented beneath it). */
function ItemTree({ ctx, item, lib, depth }: { ctx: SheetContext; item: Item; lib: Library; depth: number }) {
  const c = useColors();
  const inside = depth < 4 ? containerContents(ctx.ch, item.id) : [];
  return (
    <View>
      <ItemRow ctx={ctx} item={item} lib={lib} />
      {inside.length ? (
        <View style={{ marginLeft: Space.md, paddingLeft: Space.sm, borderLeftWidth: 2, borderLeftColor: c.border }}>
          {inside.map((x) => (
            <ItemTree key={x.id} ctx={ctx} item={x} lib={lib} depth={depth + 1} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** "12/20 pieces", "18/30 lb", plus "weightless inside" for a Bag of Holding. */
function containerText(t: (key: TKey, params?: Record<string, string | number>) => string, spec: { lb?: number; count?: number; weightless?: boolean }, load: { lb: number; count: number }): string {
  const parts = [spec.count !== undefined ? t('containers.count', { count: load.count, max: spec.count }) : spec.lb !== undefined ? t('containers.lb', { lb: load.lb, max: spec.lb }) : t('containers.holding', { lb: load.lb })];
  if (spec.weightless) parts.push(t('containers.weightless'));
  return `🎒 ${parts.join(' · ')}`;
}

/** One line for an item warning. */
export function itemWarningText(t: (key: TKey, params?: Record<string, string | number>) => string, w: ItemWarning): string {
  switch (w.type) {
    case 'twoArmors':
    case 'twoShields':
      return t(`items.warnings.${w.type}`, { items: w.items.join(', ') });
    case 'slot':
      return t('items.warnings.slot', { slot: t(`items.slots.${w.slot}`), items: w.items.join(', '), max: w.max });
    case 'attunedMax':
      return t('items.warnings.attunedMax', { count: w.count });
    case 'strength':
      return t('items.warnings.strength', { item: w.item, need: w.need });
    case 'armorUntrained':
      return t('items.warnings.armorUntrained', { item: w.item, category: t(`training.${w.category}` as TKey) });
    case 'attuneRule':
      return t('items.warnings.attuneRule', { item: w.item, rule: w.rule });
    default:
      return t(`items.warnings.${w.type}`, { item: w.item });
  }
}

/** Warnings about worn and attuned items, and what active items add that the sheet can't show elsewhere. */
function ItemEffectsCard({ ctx, lib }: { ctx: SheetContext; lib: Library }) {
  const { ch, t } = ctx;
  const c = useColors();
  const s = summarizeItems(stripItems(ch), lib);
  if (!s.warnings.length && !s.notes.length && !s.senses.length) return null;
  return (
    <Card title={t('items.effects')}>
      {s.warnings.map((w, i) => (
        <T key={`w${i}`} style={{ color: c.danger }}>
          ⚠ {itemWarningText(t, w)}
        </T>
      ))}
      {[...s.senses, ...s.notes].map((n, i) => (
        <T key={`${i}:${n}`} kind="muted">
          {n}
        </T>
      ))}
    </Card>
  );
}

function Coins({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const c = useColors();
  // Typed text per coin; saved when editing ends or the field loses focus (the web has no end-editing event).
  const typed = useRef<Partial<Record<Coin, string>>>({});
  const setCoin = (coin: Coin) => {
    const text = typed.current[coin];
    if (text === undefined) return;
    delete typed.current[coin];
    const value = Math.max(0, Number(text.replace(/[^0-9]/g, '')) || 0);
    if (value !== ch.currency[coin]) save({ ...ch, currency: { ...ch.currency, [coin]: value } });
  };

  return (
    <Card title={t('inventory.currency')}>
      <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap', gap: Space.xs }}>
        {COINS.map((coin) => (
          <View key={coin} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
            <T kind="label">{t(`coins.${coin}`)}</T>
            <TextInput
              accessibilityLabel={t(`coins.${coin}`)}
              keyboardType="number-pad"
              selectTextOnFocus
              defaultValue={String(ch.currency[coin])}
              key={`${coin}-${ch.currency[coin]}`}
              onChangeText={(text) => {
                typed.current[coin] = text;
              }}
              onEndEditing={() => setCoin(coin)}
              onBlur={() => setCoin(coin)}
              style={{
                width: '100%',
                minHeight: 44,
                textAlign: 'center',
                fontSize: 16,
                fontWeight: '700',
                color: c.text,
                backgroundColor: c.surfaceAlt,
                borderRadius: Radius.sm,
              }}
            />
          </View>
        ))}
      </Row>
      <T kind="muted">{t('inventory.wealth', { gp: wealthInGp(ch) })}</T>
    </Card>
  );
}

export function ItemRow({ ctx, item, lib }: { ctx: SheetContext; item: Item; lib: Library }) {
  const { ch, t, save, report, rules } = ctx;
  const use = itemUse(item.itemId);
  const onUse = () => {
    const res = consumeItem(ch, item, rules);
    if (!res) return;
    const lines = [t('items.used', { name: item.name })];
    if (res.healed !== undefined) lines.push(t('items.usedHeal', { amount: res.healed }));
    if (res.temp) lines.push(t('items.usedTemp', { amount: res.temp }));
    if (res.effect) lines.push(t('effects.started', { name: res.effect }));
    if (res.boost) lines.push(t('items.usedBoost', { ability: t(`abilityNames.${res.boost.ability}`), score: res.boost.to }));
    if (res.slot) lines.push(t('items.usedSlot', { level: res.slot }));
    if (res.cured) lines.push(t('items.usedCured', { list: res.cured.map((x) => t(`conditions.${x}.name`)).join(', ') }));
    if (res.exhaustion) lines.push(t('items.usedExhaustion', { levels: res.exhaustion }));
    save(res.character);
    report(lines);
  };
  const c = useColors();
  const [open, setOpen] = useState(false);
  const def = findItemDef(lib, item);
  const charges = chargesLeft(lib, item);
  const link = realWorldLink(item.name, def?.id ?? item.itemId);
  const spells = itemSpells(lib, item);
  const active = spells.length > 0 && itemActive(lib, ch, item.id);
  const sLevel = scrollLevel(item);
  // Spending the last charge of a wand or staff can destroy it: roll and add what happened.
  const spent = (next: Character, lines: string[]) => {
    const r = checkLastCharge(ch, next, lib, item.id);
    if (r) lines.push(t(`items.lastCharge.${r.outcome}`, { name: item.name, roll: r.roll, text: r.text ?? '', amount: r.amount ?? 0 }));
    save(r?.character ?? next);
    report(lines);
  };
  const castSpell = (spellId: string, name: string, spend?: number) => {
    const res = castFromItem(ch, lib, item.id, spellId, true, Math.random, spend);
    if (!res) return;
    const lines: string[] = [];
    if (res.check) lines.push(t(res.check.success ? 'items.scrollCheckPassed' : 'items.scrollCheckFailed', { total: res.check.total, dc: res.check.dc }));
    if (res.check && !res.check.success) {
      save(res.character);
      report(lines);
      return;
    }
    lines.push(t('items.castFromLevel', { name, item: item.name, level: res.level }));
    for (const e of res.events) lines.push(e.type === 'concentrationEnded' ? t('spells.concentrationEndedOn', { name: e.name }) : t('effects.started', { name: e.name }));
    spent(res.character, lines);
  };
  const spec = containerSpec(lib, item);
  const full = spec ? overfull(ch, lib, item) : false;
  const homes = ch.inventory.filter((x) => x.id !== item.containerId && fitsIn(ch, lib, x, item));
  const holder = item.containerId ? ch.inventory.find((x) => x.id === item.containerId) : undefined;
  const badges = [
    ...itemTags(item, def).filter((x) => x !== 'other').map((x) => t(`inventory.filters.${x}`)),
    item.equipped ? t('inventory.equipped') : '',
    item.inHand ? t('inventory.filters.inHand') : '',
    item.attuned ? t('inventory.attuned') : '',
    item.lostMagic ? t('items.lostMagic') : '',
    curseActive(item) ? t('curses.badge') : '',
  ]
    .filter(Boolean)
    .join(' · ');
  // A Two-Handed weapon in hand while a Shield is on: it can be carried, not swung.
  const curse = itemCurse(item);
  const { guard, lift, panel } = useCurseGuard(ctx);
  /** This item as it is in `n` (a broken curse changed it), for handlers that run after a curse check. */
  const now = (n: Character) => n.inventory.find((x) => x.id === item.id) ?? item;
  const twoHandedWithShield = !!item.inHand && !!def?.weapon?.properties.some((p) => /^two-handed/i.test(p)) && ch.inventory.some((x) => x.equipped && findItemDef(lib, x)?.category === 'shield');

  return (
    <View style={{ borderRadius: Radius.md, backgroundColor: open ? c.surfaceAlt : 'transparent' }}>
      {panel}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: Space.sm, minHeight: 44, paddingHorizontal: Space.sm }}>
        <View style={{ flex: 1 }}>
          <T style={{ fontWeight: '600' }}>
            {item.name}
            {item.quantity !== 1 ? ` ×${item.quantity}` : ''}
            {item.gpAmount !== undefined ? ` · ${t('worth.short', { gp: gpText(item.gpAmount, ctx.language) })}` : ''}
          </T>
          {def ? <TermText kind="muted" text={itemSubtitle(t, def)} /> : null}
          {badges ? <TermText kind="muted" text={badges} /> : null}
          {spec ? <T kind="muted" style={full ? { color: c.danger } : undefined}>{containerText(t, spec, containerLoad(ch, item.id))}</T> : null}
        </View>
        <T kind="muted">{item.weight * item.quantity} lb</T>
      </Pressable>
      {open ? (
        <View style={{ padding: Space.sm, gap: Space.sm }}>
          {def ? <RulesText text={locText(def, ctx.language)} /> : null}
          <ItemCounters ctx={ctx} itemId={item.id} />
          <WorthControls ctx={ctx} item={item} def={def} />
          {def?.weapon ? <TermText kind="muted" properties text={[def.weapon.damage, ...def.weapon.properties, def.weapon.mastery ? t('items.masteryLine', { name: t(`print.ref.${def.weapon.mastery}Name` as TKey) }) : ''].filter(Boolean).join(', ')} /> : null}
          {item.notes ? <T kind="muted">{item.notes}</T> : null}
          {def?.effects?.chooseResistance ? (
            <>
              <T kind="label">{t('items.resistanceType')}</T>
              <Row>
                {(def.effects.chooseResistance.length ? def.effects.chooseResistance : DAMAGE_TYPES).map((dt) => (
                  <Chip key={dt} label={t(`damageTypes.${dt}`)} selected={item.choice === dt} onPress={() => save(upsertItem(ch, { ...item, choice: dt }))} />
                ))}
              </Row>
            </>
          ) : null}
          {def?.effects?.spellDamage?.chooseType ? (
            <>
              <T kind="label">{t('items.spellDamageType')}</T>
              <Row>
                {def.effects.spellDamage.chooseType.map((dt) => (
                  <Chip key={dt} label={t(`damageTypes.${dt}`)} selected={item.choice === dt} onPress={() => save(upsertItem(ch, { ...item, choice: dt }))} />
                ))}
              </Row>
            </>
          ) : null}
          {def?.effects?.toggle ? (
            <>
              <SwitchRow label={t('items.toggle', { label: def.effects.toggle.label })} value={!!item.switchedOn} onChange={(on) => save(upsertItem(ch, { ...item, switchedOn: on || undefined }))} />
              <T kind="muted">{t('items.toggleHint')}</T>
            </>
          ) : null}
          {charges !== undefined && def?.charges ? (
            <Row>
              <T style={{ flex: 1 }}>{t('items.charges', { left: charges, max: def.charges.max })}</T>
              <Button kind="secondary" label="−" accessibilityLabel={`${t('items.charges', { left: charges, max: def.charges.max })}: −1`} style={{ minWidth: 44 }} disabled={charges <= 0} onPress={() => spent(upsertItem(ch, { ...item, chargesUsed: (item.chargesUsed ?? 0) + 1 }), [])} />
              <Button kind="secondary" label="+" accessibilityLabel={`${t('items.charges', { left: charges, max: def.charges.max })}: +1`} style={{ minWidth: 44 }} disabled={charges >= def.charges.max} onPress={() => save(upsertItem(ch, { ...item, chargesUsed: Math.max(0, (item.chargesUsed ?? 0) - 1) }))} />
            </Row>
          ) : null}
          {sLevel !== undefined ? <ScrollPicker ctx={ctx} lib={lib} item={item} level={sLevel} /> : null}
          {enspelledRule(item.itemId) ? <EnspelledPicker ctx={ctx} lib={lib} item={item} /> : null}
          <ItemTableCard ctx={ctx} item={item} def={def} spent={spent} />
          <ItemLinesCard ctx={ctx} item={item} lib={lib} spent={spent} />
          {sLevel !== undefined && item.scrollSpellId && spellbookClass(ch, lib) && lib.spells[item.scrollSpellId]?.classes.includes(spellbookClass(ch, lib)!) ? (
            (() => {
              const plan = copyPlan(ch, lib, item.scrollSpellId!, highestSlotLevel(ch));
              const dc = 10 + sLevel;
              return (
                <View style={{ gap: Space.xs }}>
                  <T kind="muted">{t('spellbook.fromScrollHint', { dc, gp: plan.gp, hours: plan.hours })}</T>
                  {plan.problems.map((p) => (
                    <T key={p} style={{ color: c.danger }}>
                      {t(`spellbook.problem.${p}`, { gp: plan.gp })}
                    </T>
                  ))}
                  <Button
                    kind="secondary"
                    label={`📖 ${t('spellbook.fromScroll')}`}
                    disabled={plan.problems.length > 0}
                    onPress={() => {
                      const r = copyFromScroll(ch, lib, item.id, highestSlotLevel(ch));
                      if (!r) return;
                      save(r.character);
                      const name = lib.spells[item.scrollSpellId!].name;
                      report([t(r.success ? 'spellbook.scrollCopied' : 'spellbook.scrollFailed', { total: r.total, dc: r.dc, name, gp: plan.gp })]);
                    }}
                  />
                </View>
              );
            })()
          ) : null}
          {spells.length ? (
            <View style={{ gap: Space.xs }}>
              <T kind="label">{t('items.castsSpells')}</T>
              {spells.map((s) => (
                <ItemSpellRow key={s.spellId} ctx={ctx} spell={s} canCast={(active || !!s.scroll) && s.left >= 1 && !(s.scroll && !!s.def && !readScroll(ch, s.def).readable)} onCast={(spend) => castSpell(s.spellId, s.name, spend)} />
              ))}
              {!active && sLevel === undefined ? <T kind="muted">{t('items.castNeedsActive')}</T> : null}
            </View>
          ) : null}
          {itemActivations(def).map((a) => {
            const problem = activationProblem(ch, lib, item.id, a);
            const cost = [a.cost ? t('items.activationCost', { count: a.cost }) : '', a.once ? t('items.activationOnce') : '', a.duration ?? '', a.toggle ? t('items.activationToggle') : ''].filter(Boolean).join(' · ');
            return (
              <View key={a.index} style={{ gap: Space.xs, borderLeftWidth: 3, borderLeftColor: c.hlAction, paddingLeft: Space.sm }}>
                <T kind="label">{`${t(`activations.${a.kind}`)}${cost ? ` · ${cost}` : ''}`}</T>
                <RulesText text={a.text} />
                {problem ? <T kind="muted">{t(`items.activationProblem.${problem}`)}</T> : null}
                <Button
                  label={`✨ ${t('items.activate')}`}
                  disabled={!!problem}
                  onPress={() => {
                    const next = activateItem(ch, lib, item.id, a);
                    if (!next) return;
                    spent(next, [t('items.activated', { name: item.name }), a.text]);
                  }}
                />
              </View>
            );
          })}
          {use ? <Button label={use.boost ? t('items.study') : t('items.use')} onPress={onUse} /> : null}
          {link ? (
            <Button
              kind="secondary"
              label={t(`items.realWorld.${link.kind}`)}
              onPress={() => {
                report([t(`items.realWorld.${link.kind}Joke`, { name: item.name })]);
                void Linking.openURL(link.url).catch(() => report([t('items.realWorld.failed')]));
              }}
            />
          ) : null}
          {item.ammoSpent ? (
            <Button
              kind="secondary"
              label={t('items.recoverAmmo', { spent: item.ammoSpent, back: Math.floor(item.ammoSpent / 2) })}
              onPress={() => {
                const res = recoverAmmo(ch, item.id);
                if (res) {
                  save(res.character);
                  report([t('items.ammoRecovered', { count: res.recovered, name: item.name })]);
                }
              }}
            />
          ) : null}
          {homes.length || holder ? (
            <>
              <T kind="label">{holder ? t('containers.inside', { name: holder.name }) : t('containers.putIn')}</T>
              <Row>
                {holder ? <Chip label={t('containers.takeOut')} onPress={() => save(moveItem(ch, item.id, undefined))} /> : null}
                {homes.map((x) => (
                  <Chip key={x.id} label={`→ ${x.name}`} onPress={() => save(moveItem(ch, item.id, x.id))} />
                ))}
              </Row>
            </>
          ) : null}
          {item.gpAmount !== undefined ? null : <Row>
            <Button kind="secondary" label="−" accessibilityLabel={`${t('inventory.quantity')}: −1`} style={{ minWidth: 44 }} disabled={item.quantity <= 1} onPress={() => save(upsertItem(ch, { ...item, quantity: item.quantity - 1 }))} />
            <T kind="big" style={{ minWidth: 40, textAlign: 'center' }}>
              {item.quantity}
            </T>
            <Button kind="secondary" label="+" accessibilityLabel={`${t('inventory.quantity')}: +1`} style={{ minWidth: 44 }} onPress={() => save(upsertItem(ch, { ...item, quantity: item.quantity + 1 }))} />
          </Row>}
          <SwitchRow
            label={t('inventory.equipped')}
            value={item.equipped}
            onChange={(equipped) => {
              // A cursed item may refuse to come off (Demon Armor) or hurt going on (Scorpion Armor).
              if (!equipped) return guard(ch, item, 'remove', (n) => save(upsertItem(n, { ...now(n), equipped: false })));
              guard(ch, item, 'equip', (n) => {
                // One suit of armor and one Shield at a time: offer to take the other one off first.
                const clash = equipConflict(n, lib, item.id);
                if (!clash) return save(upsertItem(n, { ...now(n), equipped: true }));
                confirmThen(
                  t('inventory.equipClashTitle'),
                  t(clash.kind === 'shield' ? 'inventory.equipClashShield' : 'inventory.equipClashArmor', { other: clash.other.name, name: item.name }),
                  t('inventory.swap'),
                  t('common.cancel'),
                  () =>
                    guard(n, clash.other, 'remove', (m) => {
                      const other = m.inventory.find((x) => x.id === clash.other.id) ?? clash.other;
                      save(upsertItem(upsertItem(m, { ...other, equipped: false }), { ...now(m), equipped: true }));
                    }),
                  false,
                );
              });
            }}
          />
          {item.requiresAttunement ? (
            <SwitchRow
              label={`${t('inventory.attuned')} (${attunedCount(ch)}/${maxAttuned(ch)})`}
              value={item.attuned}
              onChange={() => {
                if (!item.attuned && !canAttune(ch, item)) {
                  report([t('inventory.cannotAttune')]);
                  return;
                }
                if (item.attuned) {
                  // A cursed item holds on to its attunement.
                  guard(ch, item, 'unattune', (n) => {
                    const next = now(n).attuned ? toggleAttunement(n, item.id) : n;
                    if (next) save(next);
                  });
                  return;
                }
                const next = toggleAttunement(ch, item.id);
                // A magic focus you attune to (a staff, a Moon Sickle) becomes the focus in hand.
                if (next) save(focusAfterAttuning(next, item.id, lib.items));
              }}
            />
          ) : null}
          {def?.weapon || item.pact ? <SwitchRow
              label={t('inventory.inHand')}
              value={!!item.inHand}
              onChange={(inHand) => (inHand ? save(upsertItem(ch, { ...item, inHand })) : guard(ch, item, 'drop', (n) => save(upsertItem(n, { ...now(n), inHand: false }))))}
            /> : null}
          {twoHandedWithShield ? <T style={{ color: c.danger }}>{t('inventory.twoHandedShield')}</T> : null}
          {focusClasses(item, def) ? (
            <SwitchRow label={t('inventory.focusInHand')} value={ch.focusItemId === item.id} onChange={(on) => save(setFocus(ch, on ? item.id : undefined))} />
          ) : null}
          {arcaneFirearmFeature(ch) && canBeFirearm(def, item.baseItemId ? lib.items[item.baseItemId] : undefined, legacyFirearm(ch)) ? (
            <SwitchRow label={t('inventory.arcaneFirearm')} value={!!item.arcaneFirearm} onChange={(on) => save(setArcaneFirearm(ch, on ? item.id : undefined))} />
          ) : null}
          {item.replicated ? <T kind="muted">{t('inventory.replicatedFrom')}</T> : null}
          {curse?.trigger === 'manual' && item.curse !== 'gone' ? (
            <SwitchRow label={t('curses.activeSwitch')} value={item.curse === 'active'} onChange={(on) => save(setCurseActive(ch, item.id, on))} />
          ) : null}
          {curseActive(item, curse) ? (
            <>
              <T style={{ color: c.danger }}>{t('curses.activeNote')}</T>
              <Button kind="secondary" label={t('curses.lift')} onPress={() => lift(item)} />
            </>
          ) : item.curse === 'broken' && curse ? (
            <T kind="muted">{t('curses.brokenNote')}</T>
          ) : null}
          <Button
            kind="secondary"
            label={t('common.delete')}
            onPress={() =>
              guard(ch, item, 'discard', (n) =>
                confirmThen(t('explain.deleteTitle'), t('explain.deleteAsk', { name: item.name }), t('common.delete'), t('common.cancel'), () => save(removeItem(n, item.id))),
              )
            }
          />
        </View>
      ) : null}
    </View>
  );
}

/**
 * A spell an item casts: tap the name to read what the spell does; items whose spell grows with extra
 * charges (Wand of Fireballs) pick how many to spend.
 */
function ItemSpellRow({ ctx, spell: s, canCast, onCast }: { ctx: SheetContext; spell: ItemSpell; canCast: boolean; onCast: (spend: number) => void }) {
  const { t, language } = ctx;
  const [open, setOpen] = useState(false);
  const [spend, setSpend] = useState(s.cost);
  const most = Math.min(s.maxCost, s.charges ?? s.maxCost);
  const pay = Math.max(s.cost, Math.min(spend, most));
  const level = Math.min(9, s.level + (pay - s.cost));
  return (
    <View style={{ gap: Space.xs }}>
      <Row style={{ flexWrap: 'nowrap' }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}>
          <T style={{ fontWeight: '700' }}>{`${s.name} ⓘ`}</T>
          <T kind="muted">
            {[s.cost ? t('items.spellCost', { cost: pay }) : s.left ? t('items.spellDaily') : t('items.spellUsed'), s.dc ? (s.atk !== undefined ? t('items.scrollNumbers', { dc: s.dc, atk: s.atk }) : t('itemLines.spellDc', { dc: s.dc })) : s.atk !== undefined ? t('itemLines.spellAttack', { atk: s.atk }) : '', s.level ? t('items.spellAtLevel', { level }) : t('spells.cantrips'), s.def?.castingTime, s.def?.duration, s.def?.concentration ? t('effects.concentration') : '']
              .filter(Boolean)
              .join(' · ')}
          </T>
        </Pressable>
        <Button label={t('spells.cast')} disabled={!canCast || (s.charges !== undefined && s.charges < pay)} onPress={() => onCast(pay)} />
      </Row>
      {s.maxCost > s.cost && most > s.cost ? <Stepper label={t('items.chargesToSpend')} value={pay} min={s.cost} max={most} onChange={setSpend} /> : null}
      {open && s.def ? <T>{locText(s.def, language)}</T> : null}
    </View>
  );
}

/** Enspelled Armor, Staff or Weapon: pick the spell it holds (fixed when it was made); it casts with the item's own numbers. */
function EnspelledPicker({ ctx, lib, item }: { ctx: SheetContext; lib: Library; item: Item }) {
  const { ch, t, save } = ctx;
  const rule = enspelledRule(item.itemId)!;
  const chosen = enspelledSpell(lib.spells, item);
  const [picking, setPicking] = useState(!chosen);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const choices = picking ? enspelledChoices(lib.spells, rule).filter((s) => !q || s.name.toLowerCase().includes(q)) : [];
  const schools = rule.schools ? rule.schools.map((s) => t(`spells.schools.${s}`)).join(', ') : t('items.enspelledAnySchool');
  return (
    <View style={{ gap: Space.xs }}>
      <T kind="label">{t('items.enspelledSpell')}</T>
      <T kind="muted">{t('items.enspelledRule', { schools, levels: rule.minLevel === 0 ? t('items.enspelledCantripTo', { max: rule.maxLevel }) : `${rule.minLevel}–${rule.maxLevel}` })}</T>
      {chosen && !picking ? (
        <Row>
          <View style={{ flex: 1 }}>
            <T style={{ fontWeight: '700' }}>{chosen.name}</T>
            <T kind="muted">{t('items.scrollNumbers', enspelledNumbers(chosen.level))}</T>
          </View>
          <Button kind="secondary" label={t('items.scrollChange')} onPress={() => setPicking(true)} />
        </Row>
      ) : null}
      {picking ? (
        <>
          <Field label={t('items.enspelledPick')} placeholder={t('items.scrollSearch')} value={query} onChangeText={setQuery} />
          <Row>
            {choices.slice(0, 40).map((s) => (
              <Chip
                key={s.id}
                label={`${s.name} (${s.level || t('spells.cantrips')})`}
                selected={item.enspelledSpellId === s.id}
                onPress={() => {
                  save(upsertItem(ch, { ...item, enspelledSpellId: s.id }));
                  setPicking(false);
                  setQuery('');
                }}
              />
            ))}
          </Row>
          {chosen ? <Button kind="secondary" label={t('common.cancel')} onPress={() => setPicking(false)} /> : null}
        </>
      ) : null}
    </View>
  );
}

/** Spell Scroll: pick the spell written on it, see its numbers and whether you can read it. */
function ScrollPicker({ ctx, lib, item, level }: { ctx: SheetContext; lib: Library; item: Item; level: number }) {
  const { ch, t, save } = ctx;
  const [picking, setPicking] = useState(!item.scrollSpellId);
  const [query, setQuery] = useState('');
  const nums = scrollNumbers(level);
  const chosen = item.scrollSpellId ? lib.spells[item.scrollSpellId] : undefined;
  const reading = chosen ? readScroll(ch, chosen) : undefined;
  const q = query.trim().toLowerCase();
  const choices = picking ? scrollSpellChoices(lib.spells, level).filter((s) => !q || s.name.toLowerCase().includes(q)) : [];
  return (
    <View style={{ gap: Space.xs }}>
      <T kind="label">{t('items.scrollSpell')}</T>
      <T kind="muted">{t('items.scrollNumbers', nums)}</T>
      <T kind="muted">{t('items.scrollHow')}</T>
      {chosen && !picking ? (
        <Row>
          <T style={{ flex: 1, fontWeight: '700' }}>{chosen.name}</T>
          <Button kind="secondary" label={t('items.scrollChange')} onPress={() => setPicking(true)} />
        </Row>
      ) : null}
      {reading && !picking && !reading.readable ? <T kind="muted">{t('items.scrollUnreadable')}</T> : null}
      {reading?.check && !picking ? <T kind="muted">{t('items.scrollNeedsCheck', { dc: reading.check.dc, bonus: signed(reading.check.bonus) })}</T> : null}
      {picking ? (
        <>
          <Field label={t('items.scrollPick')} placeholder={t('items.scrollSearch')} value={query} onChangeText={setQuery} />
          <Row>
            {choices.slice(0, 40).map((s) => (
              <Chip
                key={s.id}
                label={s.name}
                selected={item.scrollSpellId === s.id}
                onPress={() => {
                  save(upsertItem(ch, { ...item, scrollSpellId: s.id }));
                  setPicking(false);
                  setQuery('');
                }}
              />
            ))}
          </Row>
        </>
      ) : null}
    </View>
  );
}

const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

const KIND_LABEL = { gear: 'inventory.kindGear', consumable: 'inventory.kindConsumable', treasure: 'inventory.kindTreasure' } as const satisfies Record<ItemKind, string>;

function ItemForm({ ctx, onDone }: { ctx: SheetContext; onDone: (item?: Item) => void }) {
  const { t } = ctx;
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState<number | undefined>(1);
  const [weight, setWeight] = useState('');
  const [requiresAttunement, setRequiresAttunement] = useState(false);
  const [notes, setNotes] = useState('');
  const [worth, setWorth] = useState<number | undefined>();
  const [kind, setKind] = useState<ItemKind>('gear');
  const top = useRevealOnMount();

  return (
    <View ref={top} collapsable={false}>
    <Card title={t('inventory.add')}>
      <Field label={t('inventory.name')} value={name} onChangeText={setName} autoFocus />
      <Row style={{ flexWrap: 'nowrap' }}>
        <View style={{ flex: 1 }}>
          <NumberField label={t('inventory.quantity')} value={quantity} onChange={setQuantity} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label={t('inventory.weight')} keyboardType="decimal-pad" value={weight} onChangeText={setWeight} placeholder="0" />
        </View>
      </Row>
      <DecimalField label={t('worth.addLabel')} value={worth} onChange={setWorth} />
      <SwitchRow label={t('inventory.requiresAttunement')} value={requiresAttunement} onChange={setRequiresAttunement} />
      <T kind="label">{t('inventory.kind')}</T>
      <Row>
        {ITEM_KINDS.map((k) => (
          <Chip key={k} label={t(KIND_LABEL[k])} selected={kind === k} onPress={() => setKind(k)} />
        ))}
      </Row>
      <Field label={t('spells.notes')} value={notes} onChangeText={setNotes} multiline style={{ minHeight: 80, textAlignVertical: 'top', paddingTop: Space.sm }} />
      <Row>
        <Button
          label={t('common.add')}
          disabled={!name.trim()}
          onPress={() =>
            onDone({
              id: newId(),
              name: name.trim(),
              quantity: worth ? 1 : Math.max(1, quantity ?? 1),
              ...(worth ? { gpAmount: worth } : {}),
              weight: Math.max(0, parseFloat(weight.replace(',', '.')) || 0),
              equipped: false,
              requiresAttunement,
              attuned: false,
              notes: notes.trim(),
              kind,
            })
          }
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
      </Row>
    </Card>
    </View>
  );
}
