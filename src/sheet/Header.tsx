/**
 * The part of the sheet that never scrolls away: who the character is, the numbers needed every turn
 * (AC, Initiative, HP, Heroic Inspiration, Conditions), and the section strip. Everything else opens
 * from here in a panel: HP changes, conditions, rests, the dice tray and the More menu.
 */
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useContent } from '@/data/content';
import { shareJsonFile } from '@/editor/files';
import { useI18n } from '@/i18n';
import { useLibrary } from '@/builder/useLibrary';
import { PREMADES } from '@/content/premades';
import { characterShareFileName, makeCharacterShare, packsUsedBy } from '@/rules/backup';
import { resetToPremade } from '@/rules/builder';
import {
  concentrationSave,
  concentrationSaveBonus,
  endConcentration,
  endEffect,
  exhaustionD20Penalty,
  formatModifier,
  resolveConcentrationSave,
  revertShape,
  wildShapeLimits,
  initiativeBonus,
  initiativeMods,
  isDead,
  poolExpression,
  roll,
  rollD20,
  rollNumbers,
  spellNumbers,
  type AcPart,
  type DicePool,
  type RollResult,
} from '@/rules';
import { confirmThen } from '@/ui/alert';
import { titleCase } from '@/ui/format';
import { Button, MenuRow, Panel, Row, SegmentedTabs, Stepper, T } from '@/ui/kit';
import { Radius, Space, useColors } from '@/ui/theme';

import { d20Detail, rollTest, type SheetContext } from './context';
import { HitPoints } from './Overview';
import { SECTIONS, sectionLabel, type Section } from './sections';
import { PortraitBadge } from './Portrait';
import { SpellRow } from './SpellsTab';
import { Conditions, Rests } from './Status';

type PanelKey = 'hp' | 'conditions' | 'rest' | 'dice' | 'more' | 'sections' | 'ac' | 'init';

export function SheetHeader({ ctx, section, onSection, toast }: { ctx: SheetContext; section: Section; onSection: (s: Section) => void; toast: ReactNode }) {
  const { ch, t, save, report } = ctx;
  const c = useColors();
  const [panel, setPanel] = useState<PanelKey | null>(null);
  const close = () => setPanel(null);
  const userPacks = useContent().packs.map((p) => p.pack);
  const lib = useLibrary();
  const premade = ch.premade ? PREMADES.find((p) => p.id === ch.premade) : undefined;
  const atZero = ch.hp.current === 0;
  const conditionCount = ch.conditions.length + (ch.exhaustion > 0 ? 1 : 0);
  const shapes = !!wildShapeLimits(ch) || ch.spells.some((s) => /polymorph/.test(s.spellId ?? s.id));

  const go = (path: 'edit' | 'print' | 'build' | 'wildshape' | 'companions' | 'bastion' | 'history') => {
    close();
    router.push(path === 'build' ? `/character/build/${ch.id}` : `/character/${ch.id}/${path}`);
  };

  const summary = `${t('characters.summary', { species: titleCase(ch.species), className: titleCase(ch.className), level: ch.level })}${ch.subclass ? ` · ${ch.subclass}` : ''}`;

  return (
    <>
      <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
        <Row style={{ flexWrap: 'nowrap', gap: Space.sm, flexShrink: 1 }}>
          {ch.profile.portrait ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('portrait.title')} onPress={() => onSection('background')}>
              <PortraitBadge ch={ch} size={40} />
            </Pressable>
          ) : null}
          <Text numberOfLines={1} style={{ color: c.muted, fontSize: 14, flexShrink: 1 }}>
            {summary}
          </Text>
        </Row>
        <Row style={{ flexWrap: 'nowrap', gap: Space.xs }}>
          {ctx.history.canUndo ? (
            <Button kind="secondary" label="↶" accessibilityLabel={t('history.undo')} onPress={ctx.history.undo} style={{ minWidth: 48, paddingHorizontal: 0 }} />
          ) : null}
          {ctx.history.canRedo ? (
            <Button kind="secondary" label="↷" accessibilityLabel={t('history.redo')} onPress={ctx.history.redo} style={{ minWidth: 48, paddingHorizontal: 0 }} />
          ) : null}
          <Button kind="secondary" label="⋯" accessibilityLabel={t('layout.more')} onPress={() => setPanel('more')} style={{ minWidth: 48, paddingHorizontal: 0 }} />
        </Row>
      </Row>

      <View style={styles.vitals}>
        <Vital label={t('sheet.armorClass')} value={String(ch.armorClass)} hint={t('explain.tapToSee')} onPress={() => setPanel('ac')} />
        <Vital label={t('sheet.initiative')} value={formatModifier(initiativeBonus(ch))} hint={t('explain.tapToSee')} onPress={() => setPanel('init')} />
        <Vital
          wide
          label={t('sheet.hitPoints')}
          value={`${ch.hp.current}/${ch.hp.max}`}
          badge={ch.hp.temp > 0 ? t('sheet.tempBadge', { temp: ch.hp.temp }) : undefined}
          color={atZero ? c.danger : undefined}
          hint={t('layout.hpHint')}
          onPress={() => setPanel('hp')}
        />
        <Vital
          label={t('sheet.inspiration')}
          value={ch.heroicInspiration ? '★' : '☆'}
          color={ch.heroicInspiration ? c.accent : c.muted}
          selected={ch.heroicInspiration}
          onPress={() =>
            ch.heroicInspiration
              ? confirmThen(t('sheet.inspiration'), t('explain.spendInspiration'), t('explain.spend'), t('common.cancel'), () => save({ ...ch, heroicInspiration: false }), false)
              : save({ ...ch, heroicInspiration: true })
          }
        />
        <Vital
          label={t('sheet.conditions')}
          value={conditionCount ? String(conditionCount) : '—'}
          color={conditionCount ? c.danger : c.muted}
          hint={conditionCount ? t('layout.conditionsActive', { count: conditionCount }) : t('sheet.noConditions')}
          onPress={() => setPanel('conditions')}
        />
      </View>

      {ch.concentration ? <ConcentrationBanner ctx={ctx} toast={toast} /> : null}
      {ch.effects?.length ? <EffectsBanner ctx={ctx} /> : null}
      {ch.wildShape?.active ? (
        <View style={[styles.conc, { borderColor: c.success, backgroundColor: c.surface }]}>
          <Text numberOfLines={1} style={{ color: c.success, fontWeight: '800', flex: 1 }}>
            🐾 {t('wildShape.active', { name: ch.wildShape.active.name })}
            {ch.wildShape.active.formHp ? ` · ${ch.wildShape.active.formHp.current}/${ch.wildShape.active.formHp.max}` : ''}
          </Text>
          <Button kind="secondary" label="⋯" accessibilityLabel={t('wildShape.open')} style={styles.concButton} onPress={() => go('wildshape')} />
          <Button kind="secondary" label={t('wildShape.revert')} style={styles.concButton} onPress={() => save(revertShape(ch))} />
        </View>
      ) : null}

      <Row style={{ flexWrap: 'nowrap', gap: Space.xs }}>
        <Button kind="secondary" label="☰" accessibilityLabel={t('layout.sections')} onPress={() => setPanel('sections')} style={{ minWidth: 44, paddingHorizontal: 0 }} />
        <View style={{ flex: 1 }}>
          <SegmentedTabs tabs={SECTIONS.map((key) => ({ key, label: sectionLabel(t, key) }))} value={section} onChange={onSection} />
        </View>
      </Row>

      <Panel visible={panel === 'ac'} title={`${t('sheet.armorClass')} ${ch.armorClass}`} onClose={close} overlay={toast}>
        <AcBreakdown ctx={ctx} />
      </Panel>
      <Panel visible={panel === 'init'} title={`${t('sheet.initiative')} ${formatModifier(initiativeBonus(ch))}`} onClose={close} overlay={toast}>
        <InitiativeBreakdown ctx={ctx} />
      </Panel>
      <Panel visible={panel === 'hp'} title={t('sheet.hitPoints')} onClose={close} overlay={toast}>
        <HitPoints ctx={ctx} />
      </Panel>
      <Panel visible={panel === 'conditions'} title={t('sheet.conditions')} onClose={close} overlay={toast}>
        <Conditions ctx={ctx} />
      </Panel>
      <Panel visible={panel === 'rest'} title={t('sheet.rests')} onClose={close} overlay={toast}>
        <Rests ctx={ctx} />
      </Panel>
      <Panel visible={panel === 'dice'} title={t('diceTray.title')} onClose={close}>
        <DiceTray />
      </Panel>
      <Panel visible={panel === 'more'} title={ch.name} onClose={close} overlay={toast}>
        <MenuRow label={t('layout.rest')} detail={`${t('sheet.shortRest')} · ${t('sheet.longRest')}`} onPress={() => setPanel(isDead(ch) ? null : 'rest')} />
        <MenuRow label={t('layout.dice')} detail={t('diceTray.hint')} onPress={() => setPanel('dice')} />
        <MenuRow label={t('builder.open')} onPress={() => go('build')} />
        <MenuRow label={t('layout.editCharacter')} onPress={() => go('edit')} />
        <MenuRow label={t('history.open')} detail={t('history.openDetail')} onPress={() => go('history')} />
        <MenuRow label={t('layout.printPdf')} onPress={() => go('print')} />
        <MenuRow
          label={t('share.character')}
          detail={t('share.characterHint')}
          onPress={() => {
            close();
            void shareJsonFile(characterShareFileName(ch), makeCharacterShare(ch, packsUsedBy(ch, userPacks))).catch(() => report([t('share.failed')]));
          }}
        />
        {shapes ? <MenuRow label={t('wildShape.open')} onPress={() => go('wildshape')} /> : null}
        <MenuRow label={t('companions.open')} detail={t('companions.openDetail')} onPress={() => go('companions')} />
        {ch.level >= 5 || ch.bastion ? <MenuRow label={t('bastion.open')} detail={t('bastion.openDetail')} onPress={() => go('bastion')} /> : null}
        {premade ? (
          <MenuRow
            label={t('premades.reset')}
            detail={t('premades.resetDetail', { level: ch.level })}
            onPress={() =>
              confirmThen(t('premades.resetTitle'), t('premades.resetAsk', { name: ch.name, level: ch.level }), t('premades.resetDo'), t('common.cancel'), () => {
                save(resetToPremade(ch, premade, lib));
                close();
                report([t('premades.resetDone', { name: ch.name })]);
              })
            }
          />
        ) : null}
      </Panel>
      <Panel visible={panel === 'sections'} title={t('layout.sections')} onClose={close}>
        {SECTIONS.map((key) => (
          <MenuRow
            key={key}
            label={sectionLabel(t, key, true)}
            selected={key === section}
            onPress={() => {
              onSection(key);
              close();
            }}
          />
        ))}
      </Panel>
    </>
  );
}

/**
 * What the concentrated spell does (its row, as on the Spells tab), and for spells that keep dealing
 * damage on later turns (Moonbeam, Call Lightning, Spiritual Weapon) its damage rolled again without a slot.
 */
function ConcentrationDetail({ ctx }: { ctx: SheetContext }) {
  const { ch, t, report } = ctx;
  const conc = ch.concentration;
  const spell = conc ? ch.spells.find((s) => s.id === conc.spellId) : undefined;
  if (!conc || !spell) return <T kind="muted">{t('concentration.noDetail')}</T>;
  const level = conc.level ?? spell.level;
  const damage = spellNumbers(ch, spell, level, level > 0).filter((n) => n.kind === 'damage');
  const again = () => {
    const lines = [t('concentration.again', { name: spell.name, level })];
    for (const n of damage) {
      const rolls = rollNumbers(n).join(', ');
      lines.push(t('spells.rolledDamage', { rolls: n.type ? `${rolls} ${t(`damageTypes.${n.type}`)}` : rolls }));
    }
    report(lines);
  };
  return (
    <>
      {damage.length ? (
        <>
          <Button label={t('concentration.rollAgain', { level })} onPress={again} />
          <T kind="muted">{t('concentration.rollAgainHint')}</T>
        </>
      ) : null}
      <SpellRow ctx={ctx} spell={spell} setPrepared={() => false} startOpen />
    </>
  );
}

/**
 * Always on top while concentrating: which spell, an End button, and after taking damage the CON save
 * that is owed (DC and bonus) with a button that rolls it and keeps or drops the spell.
 */
function ConcentrationBanner({ ctx, toast }: { ctx: SheetContext; toast: ReactNode }) {
  const { ch, t, save, report } = ctx;
  const c = useColors();
  const [open, setOpen] = useState(false);
  const conc = ch.concentration;
  if (!conc) return null;
  const bonus = concentrationSaveBonus(ch);
  const owed = conc.checkDC;
  const tint = owed ? c.danger : c.accent;
  return (
    <View accessibilityLiveRegion="polite" style={[styles.conc, { borderColor: tint, backgroundColor: c.surface }]}>
      <View style={{ flex: 1 }}>
        <Pressable accessibilityRole="button" accessibilityHint={t('concentration.tapHint')} onPress={() => setOpen(true)}>
          <Text numberOfLines={1} style={{ color: tint, fontWeight: '800' }}>
            ◎ {t('concentration.concentrating', { name: conc.name })} ⓘ
          </Text>
        </Pressable>
        {owed ? <Text style={{ color: c.text, fontSize: 13 }}>{t('concentration.saveOwed', { dc: owed, bonus: formatModifier(bonus) })}</Text> : null}
      </View>
      {owed ? (
        <Button
          kind="danger"
          label={t('concentration.roll')}
          style={styles.concButton}
          onPress={() => {
            const info = concentrationSave(ch);
            const r = rollD20(info.modifier, info.mode, Math.random, info.dice);
            const res = resolveConcentrationSave(ch, r.total);
            save(res.character);
            report([t(res.kept ? 'concentration.kept' : 'concentration.lost', { total: r.total, dc: owed, name: conc.name }), d20Detail(t, r, info.mode, info.modifier)]);
          }}
        />
      ) : null}
      <Button kind="secondary" label={t('concentration.end')} style={styles.concButton} onPress={() => save(endConcentration(ch))} />
      <Panel visible={open} title={conc.name} onClose={() => setOpen(false)} overlay={toast}>
        <ConcentrationDetail ctx={ctx} />
      </Panel>
    </View>
  );
}

/**
 * Spells and features switched on (Mage Armor, Bless, Rage…): one line each with what it reminds you
 * of and an End button. Their numbers are already in AC, attacks and saves.
 */
function EffectsBanner({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const c = useColors();
  return (
    <View accessibilityLabel={t('effects.title')} style={[styles.effects, { borderColor: c.success, backgroundColor: c.surface }]}>
      {(ch.effects ?? []).map((e) => (
        <Row key={e.id} style={{ flexWrap: 'nowrap', gap: Space.xs }}>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ color: c.success, fontWeight: '800' }}>
              ✦ {e.name}
              {e.concentration ? ` · ${t('effects.concentration')}` : ''}
            </Text>
            {e.notes?.length || e.scores || e.setScores ? (
              <Text numberOfLines={2} style={{ color: c.muted, fontSize: 12 }}>
                {[
                  ...Object.entries(e.setScores ?? {}).map(([a, n]) => `${a.toUpperCase()} ${n}`),
                  ...Object.entries(e.scores ?? {}).map(([a, n]) => `${a.toUpperCase()} ${n > 0 ? '+' : '−'}${Math.abs(n)}`),
                  ...(e.notes ?? []).map((n) => t(`effects.notes.${n}`)),
                ].join(' · ')}
              </Text>
            ) : null}
          </View>
          <Button kind="secondary" label={t('effects.end')} accessibilityLabel={t('effects.endNamed', { name: e.name })} style={styles.concButton} onPress={() => save(endEffect(ch, e.id))} />
        </Row>
      ))}
    </View>
  );
}

/** Each line that adds up to the Armor Class, as worked out from armor, items, features and spells. */
function AcBreakdown({ ctx }: { ctx: SheetContext }) {
  const { ch, t } = ctx;
  const parts = ch.itemEffects?.acParts;
  const name = (p: AcPart) => {
    switch (p.kind) {
      case 'dex':
        return p.cap !== undefined ? t('explain.ac.dexCapped', { cap: p.cap }) : t('explain.ac.dex');
      case 'ability':
        return t('explain.ac.ability', { ability: t(`abilityNames.${p.ability ?? 'dex'}`) });
      case 'unarmored':
        return p.name ? t('explain.ac.unarmoredNamed', { name: p.name }) : t('explain.ac.unarmored');
      default:
        return t(`explain.ac.${p.kind}`, { name: p.name ?? '' });
    }
  };
  if (!parts?.length) {
    return (
      <>
        <T>{t('explain.ac.typed', { ac: ch.armorClass })}</T>
        {ch.itemEffects?.ac ? <T kind="muted">{t('explain.ac.typedItems', { bonus: formatModifier(ch.itemEffects.ac) })}</T> : null}
      </>
    );
  }
  return (
    <>
      {parts.map((p, i) => (
        <Row key={i} style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <T style={{ flex: 1 }}>{name(p)}</T>
          <T style={{ fontWeight: '700' }}>{i === 0 || p.kind === 'fixed' ? String(p.value) : formatModifier(p.value)}</T>
        </Row>
      ))}
      <Row style={{ justifyContent: 'space-between' }}>
        <T style={{ fontWeight: '800' }}>{t('explain.total')}</T>
        <T kind="big">{ch.armorClass}</T>
      </Row>
      <T kind="muted">{t('explain.ac.hint')}</T>
    </>
  );
}

/** What Initiative adds up to and why it has Advantage, with the roll. */
function InitiativeBreakdown({ ctx }: { ctx: SheetContext }) {
  const { ch, t, report } = ctx;
  const mods = initiativeMods(ch);
  const invisible = ch.conditions.includes('invisible');
  const adv = invisible || !!mods.advantage;
  const exhaustion = exhaustionD20Penalty(ch.exhaustion);
  const lines: [string, string][] = [[t('explain.ac.dex'), formatModifier(Math.floor((ch.abilities.dex - 10) / 2))]];
  if (ch.itemEffects?.initiative) lines.push([t('explain.items'), formatModifier(ch.itemEffects.initiative)]);
  for (const p of mods.parts) lines.push([p.label, typeof p.value === 'number' ? formatModifier(p.value) : `+${p.value}`]);
  if (exhaustion) lines.push([t('sheet.exhaustion'), formatModifier(exhaustion)]);
  const rollIt = () => {
    const advantageFrom = [...(invisible ? [t('conditions.invisible.name')] : []), ...(mods.advantageFrom ?? [])];
    report(rollTest(t, t('sheet.initiative'), { modifier: initiativeBonus(ch) + exhaustion, mode: adv ? 'advantage' : 'normal', reasons: [], dice: mods.dice, advantageFrom }));
  };
  return (
    <>
      {lines.map(([label, value], i) => (
        <Row key={i} style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <T style={{ flex: 1 }}>{label}</T>
          <T style={{ fontWeight: '700' }}>{value}</T>
        </Row>
      ))}
      {adv ? <T>{t('explain.advantageFrom', { from: [...(invisible ? [t('conditions.invisible.name')] : []), ...(mods.advantageFrom ?? [])].join(', ') })}</T> : null}
      <T kind="muted">{t('explain.initiativeHint')}</T>
      <Button label={`🎲 ${t('explain.rollInitiative')}`} onPress={rollIt} />
    </>
  );
}

/** One number in the header: big value over a small label (and a highlighted extra, like Temp HP). */
function Vital({
  label,
  value,
  onPress,
  hint,
  color,
  wide,
  selected,
  badge,
}: {
  label: string;
  value: string;
  badge?: string;
  onPress?: () => void;
  hint?: string;
  color?: string;
  wide?: boolean;
  selected?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${label} ${value}${badge ? `, ${badge}` : ''}`}
      accessibilityHint={hint}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.vital,
        { flex: wide ? 1.7 : 1, borderColor: color === c.danger ? c.danger : c.border, backgroundColor: pressed ? c.surfaceAlt : c.surface },
      ]}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.vitalValue, { color: color ?? c.text }]}>
        {value}
      </Text>
      {badge ? (
        <Text numberOfLines={1} style={[styles.vitalBadge, { color: c.onAccent, backgroundColor: c.accent }]}>
          {badge}
        </Text>
      ) : null}
      <Text numberOfLines={2} style={[styles.vitalLabel, { color: c.muted }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const DICE = [4, 6, 8, 10, 12, 20, 100];

/** A round dice button floating over the sheet: opens the dice tray from any section. */
export function DiceFab() {
  const { t } = useI18n();
  const c = useColors();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('diceTray.title')}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.fab, { backgroundColor: c.accent, opacity: pressed ? 0.8 : 1 }]}>
        <Text style={{ fontSize: 26 }}>🎲</Text>
      </Pressable>
      <Panel visible={open} title={t('diceTray.title')} onClose={() => setOpen(false)}>
        <DiceTray />
      </Panel>
    </>
  );
}

/** Pick any mix of dice and a modifier, then roll them together. Keeps the last few rolls. */
function DiceTray() {
  const { t } = useI18n();
  const c = useColors();
  const [pool, setPool] = useState<DicePool>({});
  const [modifier, setModifier] = useState(0);
  const [results, setResults] = useState<RollResult[]>([]);
  const expression = poolExpression(pool, modifier);

  return (
    <>
      <T kind="muted">{t('diceTray.hint')}</T>
      <Row style={{ gap: Space.sm }}>
        {DICE.map((sides) => {
          const count = pool[sides] ?? 0;
          return (
            <Pressable
              key={sides}
              accessibilityRole="button"
              accessibilityLabel={`d${sides}${count ? `, ${count}` : ''}`}
              onPress={() => setPool({ ...pool, [sides]: count + 1 })}
              style={({ pressed }) => [styles.die, { borderColor: c.accent, backgroundColor: count ? c.accent : pressed ? c.surfaceAlt : c.surface }]}>
              <Text style={{ color: count ? c.onAccent : c.accent, fontWeight: '800', fontSize: 16 }}>d{sides}</Text>
              {count ? <Text style={{ color: c.onAccent, fontWeight: '700', fontSize: 12 }}>×{count}</Text> : null}
            </Pressable>
          );
        })}
      </Row>
      <Stepper label={t('diceTray.modifier')} value={modifier} min={-20} max={20} onChange={setModifier} />
      <T kind="big">{expression || t('diceTray.empty')}</T>
      <Row>
        <Button label={t('dice.roll')} disabled={!expression} onPress={() => setResults([roll(expression), ...results].slice(0, 6))} />
        <Button
          kind="secondary"
          label={t('dice.clear')}
          onPress={() => {
            setPool({});
            setModifier(0);
          }}
        />
      </Row>
      {results.map((r, i) => (
        <View key={results.length - i} style={[styles.result, { borderColor: i === 0 ? c.accent : c.border }]}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T kind={i === 0 ? 'body' : 'muted'}>{r.expression}</T>
            <T kind="big" style={i === 0 ? { fontSize: 32, lineHeight: 38 } : { fontSize: 18, color: c.muted }}>
              {r.total}
            </T>
          </Row>
          {i === 0 ? <T kind="muted">{describeRoll(r)}</T> : null}
        </View>
      ))}
    </>
  );
}

/** "d20: 14 · d6: 3, 5 · +2" */
function describeRoll(r: RollResult): string {
  return r.terms
    .map((x) => (x.term.kind === 'const' ? formatModifier(x.subtotal) : `d${x.term.sides}: ${x.rolls.join(', ')}`))
    .join(' · ');
}

const styles = StyleSheet.create({
  vitals: { flexDirection: 'row', gap: Space.xs },
  conc: { flexDirection: 'row', alignItems: 'center', gap: Space.xs, borderWidth: 1.5, borderRadius: Radius.md, paddingVertical: Space.xs, paddingLeft: Space.sm, paddingRight: Space.xs },
  concButton: { minHeight: 40, paddingHorizontal: Space.sm },
  effects: { gap: Space.xs, borderWidth: 1.5, borderRadius: Radius.md, paddingVertical: Space.xs, paddingLeft: Space.sm, paddingRight: Space.xs },
  vitalBadge: { fontSize: 11, fontWeight: '800', borderRadius: Radius.sm, paddingHorizontal: 4, overflow: 'hidden' },
  vital: { minHeight: 60, minWidth: 0, borderWidth: StyleSheet.hairlineWidth, borderRadius: Radius.md, paddingHorizontal: 2, paddingVertical: Space.xs, alignItems: 'center', justifyContent: 'center' },
  vitalValue: { fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  vitalLabel: { fontSize: 10, fontWeight: '700', textAlign: 'center', lineHeight: 12 },
  fab: { position: 'absolute', right: Space.lg, bottom: Space.xl, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
  die: { width: 60, height: 56, borderRadius: Radius.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  result: { borderWidth: 1, borderRadius: Radius.md, padding: Space.md, gap: Space.xs },
});
