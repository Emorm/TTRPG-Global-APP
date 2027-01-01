import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { TKey } from '@/i18n';
import { BasicActions } from './BasicActions';
import { useLibrary } from '@/builder/useLibrary';

import {
  ACTIVATIONS,
  castAs,
  readySpell,
  TURN_SECTIONS,
  addTurnItem,
  attackOutcome,
  masteryAfterRoll,
  attackTest,
  currentSpeed,
  damageRoll,
  FORM_ATTACK_PREFIX,
  hideTurnItem,
  hitExtras,
  newId,
  resetTurnLayout,
  rollAttackDamage,
  rollHitExtras,
  spendAmmo,
  ammoChoices,
  chooseAmmo,
  selectedAmmo,
  withAmmo,
  weaponExtras,
  findItemDef,
  CONJURED,
  suggestedCompanions,
  turnCandidates,
  turnKey,
  turnPlan,
  WEAPON_ATTACK_PREFIX,
  wildShapeLimits,
  usableItems,
  featureCost,
  usesLeft,
  type Attack,
  type D20Mode,
  type Feature,
  type Item,
  type TurnItem,
  type TurnNotes,
  type TurnSection,
} from '@/rules';
import { Button, Card, Chip, CommitField, Field, Panel, Row, Stepper, T } from '@/ui/kit';
import { RulesText } from '@/ui/RulesText';
import { Hint } from '@/ui/Hint';
import { Radius, Space, useColors } from '@/ui/theme';
import { TermText } from '@/ui/Terms';

import { rulesText } from '@/builder/labels';
import { confirmThen } from '@/ui/alert';
import { rollTest, type SheetContext } from './context';
import { FeatureControls } from './FeatureControls';
import { SpellRow } from './SpellsTab';
import { ItemRow } from './InventoryTab';
import { chooseShot, fireShot, selectedShot, shotChoices, shotResult, withShot } from '@/rules/customItems';

const TURN_KEYS: (keyof TurnNotes)[] = ['action', 'bonus', 'reaction', 'move'];

/** Like the Actions tab of an online sheet: attacks first, then features grouped by how they are used. */
export function ActionsTab({ ctx, toast }: { ctx: SheetContext; toast?: ReactNode }) {
  const { ch, t, save } = ctx;
  const [adding, setAdding] = useState(false);
  const grouped = ACTIVATIONS.filter((a) => a !== 'always')
    .map((a) => ({ a, features: ch.features.filter((f) => f.activation === a) }))
    .filter((g) => g.features.length > 0);

  const shapes = !!wildShapeLimits(ch) || ch.spells.some((s) => /polymorph/.test(s.spellId ?? s.id));
  const companions = ch.companions ?? [];
  const showCompanions = companions.length > 0 || suggestedCompanions(ch).length > 0;

  return (
    <>
      <Hint text="hints.actions" />
      {shapes ? <Button label={`🐾 ${t('wildShape.open')}`} onPress={() => router.push(`/character/${ch.id}/wildshape`)} /> : null}
      {showCompanions ? (
        <Button
          kind="secondary"
          label={`🦉 ${t('companions.open')}${companions.length ? ` · ${companions.map((x) => `${x.name} ${x.hp.current}/${x.hp.max}`).join(', ')}` : ''}`}
          onPress={() => router.push(`/character/${ch.id}/companions`)}
        />
      ) : null}
      <TurnCard ctx={ctx} toast={toast} />
      <TargetCard ctx={ctx} />
      <Card title={t('attacks.title')}>
        {ch.attacks.length === 0 && !adding ? <T kind="muted">{t('attacks.none')}</T> : null}
        {ch.attacks.map((a) => (
          <AttackRow key={a.id} ctx={ctx} attack={a} />
        ))}
        {adding ? (
          <AttackForm
            ctx={ctx}
            onDone={(attack) => {
              if (attack) save({ ...ch, attacks: [...ch.attacks, attack] });
              setAdding(false);
            }}
          />
        ) : (
          <>
            {ch.attacks.length ? <T kind="muted">{t('attacks.tapHint')}</T> : null}
            <T kind="muted">{t('attacks.fromWeapons')}</T>
            <Button kind="secondary" label={`+ ${t('attacks.add')}`} onPress={() => setAdding(true)} />
          </>
        )}
      </Card>

      <SpellActions ctx={ctx} />
      <ItemActions ctx={ctx} />

      <Card title={t('sheet.actionsByType')}>
        {grouped.length === 0 ? <T kind="muted">{t('sheet.noActionFeatures')}</T> : null}
        {grouped.map(({ a, features }) => (
          <View key={a} style={{ gap: Space.xs }}>
            <T kind="label">{t(`activations.${a}`)}</T>
            {features.map((f) => (
              <ActionFeatureRow key={f.id} ctx={ctx} feature={f} />
            ))}
          </View>
        ))}
      </Card>

      <BasicActions ctx={ctx} />
    </>
  );
}

/** Potions, scrolls and spell-casting items: use them right here (tap one to open it). */
function ItemActions({ ctx }: { ctx: SheetContext }) {
  const lib = useLibrary();
  const items = usableItems(lib, ctx.ch);
  if (!items.length) return null;
  return (
    <Card title={ctx.t('sheet.itemActions')}>
      {items.map((i) => (
        <ItemRow key={i.id} ctx={ctx} item={i} lib={lib} />
      ))}
    </Card>
  );
}

/** Spells you can cast now, by the part of the turn they take: cast and roll them right here. */
function SpellActions({ ctx }: { ctx: SheetContext }) {
  const { ch, t } = ctx;
  const groups = TURN_SECTIONS.map((k) => ({ k, spells: ch.spells.filter((s) => readySpell(s) && castAs(s) === k).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)) })).filter((g) => g.spells.length);
  if (!groups.length) return null;
  return (
    <Card title={t('sheet.spellActions')}>
      {groups.map(({ k, spells }) => (
        <View key={k} style={{ gap: Space.xs }}>
          <T kind="label">{t(`turn.${k}`)}</T>
          {spells.map((s) => (
            <SpellRow key={s.id} ctx={ctx} spell={s} setPrepared={() => false} />
          ))}
        </View>
      ))}
    </Card>
  );
}

/**
 * My turn at a glance: what you can do with your Action, Bonus Action and Reaction (attacks,
 * features with that activation and ready spells) and how far you can move, each with your notes.
 */
function TurnCard({ ctx, toast }: { ctx: SheetContext; toast?: ReactNode }) {
  const { ch, t, save } = ctx;
  const c = useColors();
  const [open, setOpen] = useState<TurnItem | null>(null);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState<TurnSection | null>(null);
  const plan = turnPlan(ch, currentSpeed(ch));
  const items = (k: keyof TurnNotes): TurnItem[] => (k === 'move' ? [] : plan[k]);
  const label = (x: TurnItem) => (x.kind === 'basic' ? t(`turn.basic.${x.name as 'opportunityAttack'}`) : x.name);
  const chipText = (x: TurnItem) => (
    <T style={{ fontSize: 13 }}>
      {x.kind === 'spell' ? '✦ ' : ''}
      {label(x)}
      {x.detail ? <T kind="muted" style={{ fontSize: 12 }}>{` ${x.kind === 'spell' ? t('turn.spellLevel', { level: x.detail }) : x.detail}`}</T> : null}
    </T>
  );
  const candidates = adding ? turnCandidates(ch, adding) : [];
  return (
    <Card title={t('turn.title')}>
      <Row style={{ justifyContent: 'flex-end' }}>
        {editing && ch.turnLayout ? <Button kind="secondary" label={t('turn.reset')} onPress={() => save(resetTurnLayout(ch))} /> : null}
        <Button kind="secondary" label={editing ? t('turn.done') : `✎ ${t('turn.edit')}`} onPress={() => setEditing(!editing)} />
      </Row>
      {editing ? <T kind="muted">{t('turn.editHint')}</T> : null}
      {TURN_KEYS.map((k) => (
        <View key={k} style={{ gap: Space.xs }}>
          <T kind="label">{`${t(`turn.${k}`)} · ${t(`turn.${k}Hint`)}`}</T>
          {k === 'move' ? <T style={{ fontWeight: '700' }}>{t('sheet.speedValue', { speed: plan.speed })}</T> : null}
          {items(k).length || (editing && k !== 'move') ? (
            <Row style={{ gap: Space.xs }}>
              {items(k).map((x) => (
                <Pressable
                  key={turnKey(x)}
                  accessibilityRole="button"
                  accessibilityLabel={editing ? t('turn.remove', { name: label(x) }) : undefined}
                  accessibilityHint={editing ? undefined : t('turn.tapHint')}
                  onPress={() => (editing ? save(hideTurnItem(ch, k as TurnSection, x)) : setOpen(x))}
                  style={{ borderRadius: Radius.md, borderWidth: 1, borderColor: x.kind === 'spell' ? c.accent : c.border, paddingHorizontal: Space.sm, paddingVertical: 6, minHeight: 36, justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {chipText(x)}
                  {editing ? <T style={{ color: c.danger, fontWeight: '800' }}>×</T> : null}
                </Pressable>
              ))}
              {editing && k !== 'move' ? <Chip label={t('turn.add')} onPress={() => setAdding(k as TurnSection)} /> : null}
            </Row>
          ) : null}
          <CommitField label={t('turn.notes')} value={ch.turnNotes[k]} multiline onCommit={(text) => save({ ...ch, turnNotes: { ...ch.turnNotes, [k]: text } })} />
        </View>
      ))}
      {editing ? null : <T kind="muted">{t('turn.tapHint')}</T>}
      <Panel visible={!!open} title={open ? label(open) : ''} onClose={() => setOpen(null)} overlay={toast}>
        {open ? <TurnItemDetail ctx={ctx} item={open} /> : null}
      </Panel>
      <Panel visible={!!adding} title={adding ? t('turn.addTitle', { section: t(`turn.${adding}`) }) : ''} onClose={() => setAdding(null)} overlay={toast}>
        {candidates.length ? (
          <Row style={{ gap: Space.xs }}>
            {candidates.map((x) => (
              <Pressable
                key={turnKey(x)}
                accessibilityRole="button"
                onPress={() => {
                  save(addTurnItem(ch, adding!, x));
                  setAdding(null);
                }}
                style={{ borderRadius: Radius.md, borderWidth: 1, borderColor: x.kind === 'spell' ? c.accent : c.border, paddingHorizontal: Space.sm, paddingVertical: 6, minHeight: 40, justifyContent: 'center' }}>
                {chipText(x)}
              </Pressable>
            ))}
          </Row>
        ) : (
          <T kind="muted">{t('turn.nothingToAdd')}</T>
        )}
      </Panel>
    </Card>
  );
}

/** A feature on the Actions tab: its name and what is left; tap to open its controls (Use, dice, pool). */
function ActionFeatureRow({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const cost = featureCost(ctx.ch, feature);
  const left = feature.uses ? `${feature.uses.max - feature.uses.used}/${feature.uses.max}` : cost ? `${cost.owner.name} ${usesLeft(cost.owner)}/${cost.owner.uses?.max ?? 0}` : '';
  return (
    <View style={{ borderRadius: Radius.md, backgroundColor: open ? c.surfaceAlt : 'transparent', padding: Space.xs, gap: Space.xs }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ minHeight: 40, justifyContent: 'center' }}>
        <T>
          {feature.name}
          {left ? <T kind="muted">{`  ${left}`}</T> : null}
        </T>
      </Pressable>
      {open ? (
        <>
          {feature.description ? <RulesText text={rulesText(feature.description, ctx.language, ctx.t)} /> : null}
          <FeatureControls ctx={ctx} feature={feature} />
        </>
      ) : null}
    </View>
  );
}

/** What one "My turn" option does, and a way to use it right there (spending a use asks first). */
function TurnItemDetail({ ctx, item }: { ctx: SheetContext; item: TurnItem }) {
  const { ch, t } = ctx;
  if (item.kind === 'basic') return <T>{t('turn.basicHelp.opportunityAttack')}</T>;
  if (item.kind === 'attack') {
    const attack = ch.attacks.find((a) => a.id === item.id);
    if (!attack) return null;
    return (
      <>
        <T kind="muted">{t('turn.attackHelp')}</T>
        <AttackRow ctx={ctx} attack={attack} />
      </>
    );
  }
  if (item.kind === 'spell') {
    const spell = ch.spells.find((s) => s.id === item.id);
    if (!spell) return null;
    // The same row as on the Spells tab, already open: Cast picks the slot or free use.
    return <SpellRow ctx={ctx} spell={spell} setPrepared={() => false} startOpen />;
  }
  const feature = ch.features.find((f) => f.id === item.id);
  if (!feature) return null;
  const uses = feature.uses;
  return (
    <>
      {feature.description ? <RulesText text={rulesText(feature.description, ctx.language, t)} /> : null}
      {uses ? <T style={{ fontWeight: '700' }}>{t('turn.usesLeft', { left: uses.max - uses.used, max: uses.max })}</T> : null}
      <FeatureControls ctx={ctx} feature={feature} />
    </>
  );
}

/** What you are attacking: a name and its AC, so attack rolls say hit or miss. */
function TargetCard({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const target = ch.target;
  if (!target) {
    return <Button kind="secondary" label={`🎯 ${t('attacks.target.set')}`} onPress={() => save({ ...ch, target: { name: '', ac: 12 } })} />;
  }
  return (
    <Card title={`🎯 ${t('attacks.target.title')}`}>
      <CommitField label={t('attacks.target.name')} value={target.name} onCommit={(name) => save({ ...ch, target: { ...target, name } })} />
      <Stepper label={t('attacks.target.ac')} value={target.ac ?? 10} min={1} max={40} onChange={(ac) => save({ ...ch, target: { ...target, ac } })} />
      <Button kind="secondary" label={t('attacks.target.clear')} onPress={() => save({ ...ch, target: undefined })} />
    </Card>
  );
}

/** "Arrows ×20", with the container it is in when another stack has the same name ("Arrows ×20 · Quiver"). */
function ammoLabel(i: Item, all: Item[], inventory: Item[]): string {
  const base = `${i.name} ×${i.quantity}`;
  if (!all.some((x) => x !== i && x.name === i.name)) return base;
  const box = i.containerId ? inventory.find((x) => x.id === i.containerId)?.name : undefined;
  return box ? `${base} · ${box}` : base;
}

function AttackRow({ ctx, attack: row }: { ctx: SheetContext; attack: Attack }) {
  const { ch, t, save, report } = ctx;
  const c = useColors();
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const lib = useLibrary();
  // The ammunition the next shot uses: +N, a damage type or extra damage of its own goes into the rolls.
  const ammoPick = ammoChoices(ch, lib, row.id);
  const shot = selectedAmmo(ch, lib, row.id);
  const shotDef = shot ? findItemDef(lib, shot) : undefined;
  // A weapon with a shot picker (Energy Bow, plus the Quiver of Elements' arrows): one pick per shot.
  const weaponItem = row.id.startsWith(WEAPON_ATTACK_PREFIX) ? ch.inventory.find((i) => i.id === row.id.slice(WEAPON_ATTACK_PREFIX.length).split(':')[0]) : undefined;
  const shots = weaponItem ? shotChoices(ch, weaponItem) : [];
  const shotPick = weaponItem && shots.length ? selectedShot(ch, weaponItem) : undefined;
  const attack = withShot(withAmmo(row, shotDef, weaponExtras), shotPick?.option);

  if (editing) {
    return (
      <AttackForm
        ctx={ctx}
        initial={row}
        onDone={(next) => {
          if (next) save({ ...ch, attacks: ch.attacks.map((a) => (a.id === attack.id ? next : a)) });
          setEditing(false);
        }}
      />
    );
  }
  const test = attackTest(ch, attack);
  const dmg = damageRoll(attack.damage);
  const fromWeapon = attack.id.startsWith(WEAPON_ATTACK_PREFIX) || attack.id.startsWith(FORM_ATTACK_PREFIX);
  const extras = hitExtras(ch, attack);
  const chosen = extras.filter((x) => picked.includes(x.featureId));

  const rollHit = (mode?: D20Mode) => {
    if (!test) return;
    // Ammunition: no shot without a piece to fire.
    if (ammoPick.needs && !ammoPick.selected && shots.length <= 1) return report([t('attacks.noAmmo')]);
    let natural: number | undefined;
    let total = 0;
    const lines = rollTest(t, t('attacks.rollHit', { name: attack.name }), mode ? { ...test, mode, reasons: [] } : test, (n, sum) => {
      natural = n;
      total = sum;
    });
    const target = ch.target;
    if (target?.ac) {
      const out = attackOutcome(total, natural, target.ac);
      lines.push(t(`attacks.target.${out}`, { name: target.name || t('attacks.target.it'), ac: target.ac }));
      const m = masteryAfterRoll(attack, out);
      if (m) lines.push(t(`mastery.${m.key}` as TKey, { dc: m.dc ?? 0, graze: m.graze ?? 0 }));
    } else if (natural === 20) lines.push(t('attacks.crit'));
    else if (natural === 1) lines.push(t('attacks.natOne'));
    // On a hit (or with no target set), remind what can be added before rolling damage.
    const usable = extras.filter((x) => !x.spends || x.left);
    if (usable.length && natural !== 1 && !(target?.ac && attackOutcome(total, natural, target.ac) === 'miss')) {
      lines.push(t('attacks.extrasAfterHit', { names: usable.map((x) => x.name).join(', ') }));
    }
    // The picked shot: its cost is paid hit or miss; its effect only lands on a hit.
    const fired = weaponItem && shotPick ? fireShot(ch, weaponItem.id, shotPick.option.id) : undefined;
    if (fired) {
      const o = fired.choice.option;
      const counter = fired.choice.cost ? fired.choice.from.counters?.find((k) => k.id === fired.choice.cost!.counter) : undefined;
      lines.push(counter ? t('shots.firedPaid', { name: o.name, counter: counter.label, left: fired.left ?? 0 }) : t('shots.fired', { name: o.name }));
      const missed = natural === 1 || (!!target?.ac && attackOutcome(total, natural, target.ac) === 'miss');
      if (missed) lines.push(t('shots.miss'));
      else {
        const r = shotResult(o, true);
        if (r.noWeaponDamage) lines.push(t('shots.noDamage'));
        if (r.effect) lines.push(t(target?.ac ? 'shots.hitEffect' : 'shots.ifHit', { text: r.effect }));
        if (r.save) lines.push(t('shots.save', { dc: r.save.dc, ability: t(`abilities.${r.save.ability.toLowerCase()}` as TKey) }));
      }
    }
    const afterShot = fired?.character ?? ch;
    // Ammunition: one piece per shot. A weapon with a shot picker (Energy Bow) makes its own arrows.
    const ammo = shots.length > 1 ? undefined : spendAmmo(afterShot, lib, attack.id);
    if (ammo?.missing) lines.push(t('attacks.noAmmo'));
    else if (ammo?.conjured) lines.push(t('attacks.conjuredShot'));
    else if (ammo?.item) lines.push(t('attacks.ammoLeft', { name: ammo.item.name, left: ammo.item.quantity }));
    const next = ammo?.item ? ammo.character : afterShot;
    if (next !== ch) save(next);
    report(lines);
  };
  const rollDamage = (crit: boolean) => {
    const r = rollAttackDamage(attack, crit);
    if (!r) return;
    const lines = [t('attacks.damageResult', { name: attack.name, total: r.total, type: r.type }), t('attacks.damageDetail', { dice: r.dice.join(', '), expression: r.expression })];
    if (r.raised) lines.push(t(attack.rolls?.rerollLow ? 'attacks.gwfReroll' : 'attacks.gwfRaised'));
    if (r.other !== undefined) lines.push(t('attacks.savage', { other: r.other }));
    // The weapon's own extra damage of another type (Frost Brand's Cold), doubled dice on a crit.
    let typedTotal = 0;
    for (const x of attack.extra ?? []) {
      const e = rollAttackDamage({ damage: `${x.dice} ${x.type}` }, crit);
      if (!e) continue;
      typedTotal += e.total;
      lines.push(t('attacks.extraTyped', { total: e.total, type: x.type, dice: `${e.expression} · ${e.dice.join(', ')}` }));
    }
    if (typedTotal && !chosen.length) lines.push(t('attacks.totalWithExtras', { total: r.total + typedTotal }));
    if (!chosen.length) return report(lines);
    // Extras the player switched on (Sneak Attack, Psionic Strike): rolled on their own, uses spent.
    const out = rollHitExtras(ch, chosen, crit);
    for (const x of chosen) if (!out.rolls.some((y) => y.name === x.name)) lines.push(t('attacks.extraNone', { name: x.name }));
    for (const x of out.rolls) lines.push(t('attacks.extraRolled', { name: x.name, total: x.total, label: x.label ?? '', dice: x.expression }));
    lines.push(t('attacks.totalWithExtras', { total: r.total + typedTotal + out.rolls.reduce((a, x) => a + x.total, 0) }));
    setPicked([]);
    if (out.character !== ch) save(out.character);
    report(lines);
  };

  return (
    <View style={{ borderRadius: Radius.md, backgroundColor: c.surfaceAlt, padding: Space.xs, gap: Space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Space.xs, minHeight: 48 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: Space.xs }}>
          <T style={{ fontWeight: '700' }}>{attack.name}</T>
          {attack.range || attack.notes ? <TermText kind="muted" properties text={[attack.range, attack.notes].filter(Boolean).join(' · ')} /> : null}
          {shot && shotDef?.effects?.bonus ? <T kind="muted">{t('attacks.magicAmmo', { bonus: shotDef.effects.bonus, name: shot.name })}</T> : null}
        </Pressable>
        {attack.bonus ? (
          test ? (
            <Button label={attack.bonus} accessibilityLabel={t('attacks.rollHitAria', { name: attack.name })} onPress={() => rollHit()} style={{ minHeight: 40, paddingHorizontal: Space.sm }} />
          ) : (
            <T style={{ fontWeight: '800', color: c.accent }}>{attack.bonus}</T>
          )
        ) : null}
        {attack.damage ? (
          dmg ? (
            <Button kind="secondary" label={`${attack.damage}${(attack.extra ?? []).map((x) => ` +${x.dice} ${x.type}`).join("")}`} accessibilityLabel={t('attacks.rollDamageAria', { name: attack.name })} onPress={() => rollDamage(false)} style={{ minHeight: 40, paddingHorizontal: Space.sm, maxWidth: 150 }} />
          ) : (
            <T>{attack.damage}</T>
          )
        ) : null}
      </View>
      {/* What it fires: regular or magic ammunition, or what the weapon conjures (Energy Bow). */}
      {shots.length > 1 ? null : ammoPick.needs && ammoPick.ammo.length + (ammoPick.conjures ? 1 : 0) > 1 ? (
        <Row style={{ paddingHorizontal: Space.xs }}>
          <T kind="label">{t('attacks.firing')}</T>
          {ammoPick.conjures ? (
            <Chip label={t('attacks.conjured')} selected={ammoPick.selected === CONJURED} onPress={() => save(chooseAmmo(ch, ammoPick.weaponItemId!, CONJURED))} />
          ) : null}
          {ammoPick.ammo.map((i) => (
            <Chip key={i.id} label={ammoLabel(i, ammoPick.ammo, ch.inventory)} selected={ammoPick.selected === i.id} onPress={() => save(chooseAmmo(ch, ammoPick.weaponItemId!, i.id))} />
          ))}
        </Row>
      ) : ammoPick.needs && ammoPick.selected === CONJURED ? (
        <T kind="muted" style={{ paddingHorizontal: Space.xs }}>{t('attacks.firingConjured')}</T>
      ) : null}
      {/* The shot picker: the bow's own shots and the quiver's elements (greyed out with no arrows left). */}
      {weaponItem && shots.length > 1 ? (
        <Row style={{ paddingHorizontal: Space.xs }}>
          <T kind="label">{t('shots.label')}</T>
          {shots.map((x) => (
            <Chip
              key={x.option.id}
              label={x.cost ? t('shots.withLeft', { name: x.option.name, left: x.left ?? 0 }) : x.option.name}
              selected={shotPick?.option.id === x.option.id}
              disabled={x.disabled}
              onPress={() => save(chooseShot(ch, weaponItem.id, x.option.id))}
            />
          ))}
        </Row>
      ) : null}
      {shotPick?.option.effect && shots.length > 1 ? <T kind="muted" style={{ paddingHorizontal: Space.xs }}>{shotPick.option.effect.text}</T> : null}
      {/* On-hit extras (Psionic Strike, Sneak Attack, smites) stay in sight: pick them after a hit, then roll damage. */}
      {extras.length && dmg ? (
        <View style={{ gap: Space.xs, paddingHorizontal: Space.xs }}>
          <T kind="label">{t('attacks.extras')}</T>
          <Row style={{ gap: Space.xs }}>
            {extras.map((x) => (
              <Chip
                key={x.featureId}
                selected={picked.includes(x.featureId)}
                disabled={x.spends && !x.left}
                label={[`${x.name} ${x.dice}${x.featureId.startsWith('item:') && x.label ? ` ${x.label}` : ''}`, x.condition ? t('attacks.onlyIf', { condition: x.condition }) : '', x.oncePerTurn ? t('attacks.oncePerTurn') : '', x.spends ? t('attacks.spendsOne', { left: x.left ?? 0 }) : ''].filter(Boolean).join(' · ')}
                onPress={() => {
                  if (picked.includes(x.featureId)) return setPicked(picked.filter((y) => y !== x.featureId));
                  // Extras that don't add up (the Crown's Choir and Hunter's Mark): picking one drops the other.
                  const clash = (a: (typeof extras)[number], b: (typeof extras)[number]) => !!a.notWith?.some((n) => b.name.startsWith(n)) || !!b.notWith?.some((n) => a.name.startsWith(n));
                  setPicked([...picked.filter((y) => { const o = extras.find((e) => e.featureId === y); return !o || !clash(o, x); }), x.featureId]);
                }}
              />
            ))}
          </Row>
          {open ? <T kind="muted">{t('attacks.extrasHint')}</T> : null}
        </View>
      ) : null}
      {open ? (
        <View style={{ gap: Space.sm, paddingHorizontal: Space.xs, paddingBottom: Space.xs }}>
          {attack.mastery ? <T kind="muted">{t(`mastery.${attack.mastery.kind}`, { dc: attack.mastery.dc, graze: attack.mastery.graze })}</T> : null}
          <Row>
            {test ? <Button kind="secondary" label={t('attacks.advantage')} onPress={() => rollHit('advantage')} /> : null}
            {test ? <Button kind="secondary" label={t('attacks.disadvantage')} onPress={() => rollHit('disadvantage')} /> : null}
            {dmg ? <Button kind="secondary" label={t('attacks.critDamage')} onPress={() => rollDamage(true)} /> : null}
          </Row>
          {fromWeapon ? (
            <Row>
              <T kind="muted" style={{ flex: 1 }}>{t('attacks.weaponRow')}</T>
              {ctx.goTo ? <Button kind="secondary" label={t('attacks.toInventory')} onPress={() => ctx.goTo?.('inventory')} /> : null}
            </Row>
          ) : (
            <Row>
              <Button kind="secondary" label={t('common.edit')} onPress={() => setEditing(true)} />
              <Button kind="secondary" label={t('common.delete')} onPress={() => confirmThen(t('explain.deleteTitle'), t('explain.deleteAsk', { name: attack.name }), t('common.delete'), t('common.cancel'), () => save({ ...ch, attacks: ch.attacks.filter((a) => a.id !== attack.id) }))} />
            </Row>
          )}
        </View>
      ) : null}
    </View>
  );
}

function AttackForm({ ctx, initial, onDone }: { ctx: SheetContext; initial?: Attack; onDone: (attack?: Attack) => void }) {
  const { ch, t, save } = ctx;
  const [d, setD] = useState<Attack>(() => initial ?? { id: newId(), name: '', bonus: '', damage: '', range: '', notes: '' });
  const set = (patch: Partial<Attack>) => setD({ ...d, ...patch });

  return (
    <View style={{ gap: Space.sm }}>
      <Field label={t('attacks.name')} value={d.name} onChangeText={(name) => set({ name })} autoFocus={!initial} />
      <Field label={t('attacks.bonus')} placeholder={t('attacks.bonusPlaceholder')} value={d.bonus} onChangeText={(bonus) => set({ bonus })} />
      <Field label={t('attacks.damage')} placeholder={t('attacks.damagePlaceholder')} value={d.damage} onChangeText={(damage) => set({ damage })} />
      <Field label={t('attacks.range')} value={d.range} onChangeText={(range) => set({ range })} />
      <Field label={t('attacks.notes')} value={d.notes} onChangeText={(notes) => set({ notes })} />
      <Row>
        <Button
          label={initial ? t('common.save') : t('common.add')}
          disabled={!d.name.trim()}
          onPress={() => onDone({ ...d, name: d.name.trim(), bonus: d.bonus.trim(), damage: d.damage.trim(), range: d.range.trim(), notes: d.notes.trim() })}
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
        {initial ? (
          <Button
            kind="secondary"
            label={t('common.delete')}
            onPress={() =>
              confirmThen(t('explain.deleteTitle'), t('explain.deleteAsk', { name: initial.name }), t('common.delete'), t('common.cancel'), () => {
                save({ ...ch, attacks: ch.attacks.filter((a) => a.id !== initial.id) });
                onDone();
              })
            }
          />
        ) : null}
      </Row>
    </View>
  );
}
