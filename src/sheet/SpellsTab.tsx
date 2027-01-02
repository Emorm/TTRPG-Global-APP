/**
 * The Spells section: casting stats and slots, then every spell grouped by level. Each spell says how
 * it is cast (at will, free uses, Pact slot or spell slot) and where it comes from, and shows its final
 * healing or damage with every feature bonus. Casting spends the chosen resource, rolls the numbers and
 * warns before it would end the current Concentration.
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  abilityModifier,
  bardCastNotes,
  featureSaveDc,
  markCastTempHp,
  sharesSpell,
  roll as rollDice,
  breaksConcentration,
  castLevel,
  addCompanion,
  empowerFamiliar,
  canSkipConcentration,
  castSpell,
  spellEffect,
  summonForSpell,
  callingForSpell,
  summonStats,
  startEffect,
  castWays,
  defaultWayIndex,
  slotReady,
  castingBlocked,
  componentCheck,
  freeCastSkipsMaterial,
  potentRange,
  eldritchSpearRange,
  thrallTempHp,
  warlockSpellNotes,
  spellDamageTypeChoices,
  spellNumbersAs,
  type DamageType,
  skipsSomatic,
  skipsVerbal,
  spendComponents,
  formatModifier,
  newId,
  ORIGINS,
  pactSlots,
  pactSlotsAvailable,
  rollNumbersDetailed,
  type NumbersRoll,
  setTempHp,
  setPactSlotsUsed,
  setSlotsUsed,
  setSpellUsesUsed,
  slotMax,
  slotsAvailable,
  spellAttackBonus,
  spellCasting,
  spellcastingAbility,
  spellNumbers,
  spellSaveDC,
  spellArea,
  spellNumberParts,
  spellSlots,
  type CastWay,
  type Character,
  type Spell,
  type SpellNumbers,
} from '@/rules';
import { isOnHitSpell } from '@/rules/attacks';
import { scribePlan, scribeScroll } from '@/rules/scribe';
import { spellbookClass } from '@/rules/spellbook';
import { SpellbookCard } from './SpellbookCard';
import { bardCastLines } from './BardControls';
import { SpellFilterBar } from './SpellFilterBar';
import { SpellStoringCard } from './SpellStoringCard';
import { filterCount, matchesSpellFilter, sortSpells, type SpellFilter, type SpellLike } from '@/rules/spellInfo';
import type { SpellDef } from '@/content/types';
import { Button, Card, Chip, Field, Panel, PipButtons, Row, StatTile, Stepper, SwitchRow, T } from '@/ui/kit';
import { circleHelpOptions, helpCircle } from '@/rules/circleMagic';
import { TERM_STYLE, useExplain } from '@/ui/Terms';
import { splitTerms } from '@/rules/glossary';
import { RulesText } from '@/ui/RulesText';
import { Radius, Space, useColors } from '@/ui/theme';

import { ChoiceCard } from '@/builder/ChoiceCard';
import { componentsText, rulesText } from '@/builder/labels';
import { bookName } from '@/content/sources';
import { useLibrary } from '@/builder/useLibrary';
import { applyBuild, BUILD_PREFIX, editBuiltSpell, editedSpell, isBuilt, removedItems, removeSpell, resetChange, resetSpell, resolve, setChoice, togglePick, type ResolvedChoice } from '@/rules/builder';

import { Hint } from '@/ui/Hint';

import { confirmThen } from '@/ui/alert';
import type { SheetContext } from './context';
import { SpellPicker } from './SpellPicker';
import { SpellAreaGrid } from './SpellAreaGrid';
import { SpellLinesView, spellLineTexts } from './SpellLinesView';
import { SpellEffectOptions } from './SpellEffectOptions';
import { rollSpellEffect, spellEffectOptions } from '@/rules/spellEffects';
import { SlotRecoveryCard } from './SlotRecovery';
import { afterSorcererCast, payForCast, SorcererCastPanel, useSorcererCast } from './SorcererControls';
import { CallingPicker, type CallingPick } from './CallingPicker';
import { useCurseGuard } from './curseGuard';

const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
type TFn = SheetContext['t'];
type Filter = number | 'all' | 'free';

/** Spells cast without a slot (at will or with free uses), not counting cantrips. */
/** A sheet spell for the filters: the catalogue's facts when it has an entry, else its own. */
function sheetSpellLike(s: Spell, def: SpellDef | undefined): SpellLike {
  return def ?? { source: 'homebrew', school: s.school ?? '', castingTime: s.castingTime ?? '', components: { v: !!s.components?.v, s: !!s.components?.s, m: s.components?.m ? 'yes' : undefined }, concentration: !!s.concentration, ritual: !!s.ritual };
}

function isFreeSpell(ch: Character, s: Spell): boolean {
  const mode = spellCasting(ch, s).mode;
  return s.level > 0 && (mode === 'atWill' || mode === 'free');
}

function resourceLabel(t: TFn, ch: Character, spell: Spell): string {
  const how = spellCasting(ch, spell);
  // Not prepared: no slot, only a Ritual (if it is one).
  if (!slotReady(spell)) return spell.ritual ? t('spells.ritualOnlyRow') : t('spells.show.unprepared');
  if (how.mode === 'atWill') return t('spells.atWill');
  if (how.mode === 'pact') return t('spells.pactSlot');
  if (how.mode === 'slot' || !how.free) return t('spells.spellSlot');
  const f = how.free;
  const rest = f.recharge === 'short' ? t('features.rechargeShort') : t('features.rechargeLong');
  const base = t('spells.freeUses', { left: Math.max(0, f.max - f.used), max: f.max, rest });
  return how.slots ? `${base} · ${t('spells.orSlot')}` : base;
}

function wayLabel(t: TFn, w: CastWay): string {
  switch (w.kind) {
    case 'atWill':
      return t('spells.atWill');
    case 'ritual':
      return t('spells.ritualWay');
    case 'free':
      if (w.featureId) return w.featureName ? t('spells.featureWay', { name: w.featureName, left: w.left }) : t('spells.interventionWay');
      return w.level ? t('spells.freeWayRaised', { level: w.level, cost: w.cost ?? 0, left: w.left }) : t('spells.freeWay', { left: w.left });
    case 'slot':
      return t('spells.slotWay', { level: w.level, left: w.left });
    case 'pact':
      return t('spells.pactWay', { level: w.level, left: w.left });
  }
}

/** How a cast was paid for, for the report after casting (no counts: they changed). */
function paidLabel(t: TFn, w: CastWay): string {
  switch (w.kind) {
    case 'atWill':
      return t('spells.atWill');
    case 'ritual':
      return t('spells.ritualWay');
    case 'free':
      return t('spells.freeUsed');
    case 'slot':
      return t('spells.slotUsed', { level: w.level });
    case 'pact':
      return t('spells.pactUsed', { level: w.level });
  }
}

function numbersText(t: TFn, n: SpellNumbers): string {
  const formula = n.times > 1 ? `${n.times} × ${n.formula}` : n.formula;
  const main =
    n.kind === 'heal' ? t('spells.heals', { formula }) : n.kind === 'temp' ? t('spells.tempHp', { formula }) : n.type ? t('spells.dealsTyped', { formula, type: t(`damageTypes.${n.type}`) }) : t('spells.deals', { formula });
  return n.maxDice ? main : `${main} · ${t('spells.average', { avg: n.average })}`;
}

function partLabel(t: TFn, label: string): string {
  return label === 'dice' ? t('spells.partDice') : label === 'base' ? t('spells.partBase') : label === 'ability' ? t('spells.partAbility') : label;
}

function partsText(t: TFn, n: SpellNumbers): string {
  return [
    ...(n.slotUp ? [t('spells.partSlotUp', { name: n.slotUp.label, levels: n.slotUp.levels })] : []),
    ...n.parts.map((p) => {
      const value = p.value === 'max' ? t('spells.partMax') : typeof p.value === 'number' && p.label !== 'base' ? formatModifier(p.value) : String(p.value);
      return `${partLabel(t, p.label)} ${value}`;
    }),
    ...(n.minDie ? [t('spells.partMinDie', { name: n.minDieLabel ?? '', min: n.minDie })] : []),
  ].join(' · ');
}

/** How one rolled total was made: each die, then every bonus by name (Disciple of Life +3…). */
function howText(t: TFn, n: SpellNumbers, r: NumbersRoll): string {
  const bits: string[] = [];
  if (n.dice.count || n.extraDice?.length) bits.push(n.maxDice ? `${t('spells.partDice')} ${n.max - n.flat} (${t('spells.partMax')})` : `🎲 ${r.dice.join(' + ')}`);
  for (const p of n.parts) {
    if (p.label === 'dice' || p.value === 'max' || typeof p.value !== 'number') continue;
    bits.push(`${partLabel(t, p.label)} ${p.label === 'base' ? String(p.value) : formatModifier(p.value)}`);
  }
  return `${bits.join(' · ')} = ${r.total}`;
}

/**
 * A character made in the builder prepares from its class list: the builder's "prepared" choices.
 * `setPrepared` prepares or unprepares a builder spell through its class's list and returns false
 * for a spell that isn't on one (then the spell's own flag is changed). Used wherever a spell can be
 * prepared: the Spells tab, the Actions tab and the concentration spell in the header.
 */
export function usePreparedSetter(ctx: SheetContext) {
  const { ch, t, save, report } = ctx;
  const lib = useLibrary();
  const build = ch.build;
  const res = useMemo(() => (build ? resolve(build, lib) : undefined), [build, lib]);
  const prepChoices = res?.choices.filter((x) => x.key.endsWith('/prepared')) ?? [];
  const changePrepared = (key: string, picks: string[]) => {
    if (build) save(applyBuild(ch, setChoice(build, key, picks), lib));
  };
  /** The prepared choice a builder spell belongs to (its class's), if any. */
  const prepChoiceOf = (spell: Spell): ResolvedChoice | undefined =>
    spell.id.startsWith(BUILD_PREFIX) && spell.spellId ? prepChoices.find((x) => x.classId === spell.classId && (x.picks.includes(spell.spellId!) || x.available.includes(spell.spellId!))) : undefined;
  const setPrepared = (spell: Spell, prepared: boolean): boolean => {
    const choice = prepChoiceOf(spell);
    if (!choice || !spell.spellId) return false;
    if (prepared === choice.picks.includes(spell.spellId)) return true;
    if (prepared && choice.remaining === 0) {
      report([t('spells.prepareFull', { count: choice.def.count })]);
      return true;
    }
    changePrepared(choice.key, togglePick(choice, spell.spellId));
    return true;
  };
  return { prepChoices, changePrepared, setPrepared };
}

export function SpellsTab({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save, report } = ctx;
  const slots = spellSlots(ch);
  const pact = pactSlots(ch);
  const [adding, setAdding] = useState<'list' | 'custom' | false>(false);
  const [only, setOnly] = useState<Filter>('all');
  // School, casting time, Concentration, Ritual… (the same filters as the compendium), and prepared or not.
  const [filter, setFilter] = useState<SpellFilter>({});
  const [prep, setPrep] = useState<'all' | 'prepared' | 'unprepared'>('all');
  const [explain, setExplain] = useState<'dc' | 'attack' | null>(null);
  const explainTerm = useExplain();
  const levels = LEVELS.filter((l) => ch.spells.some((s) => s.level === l));
  const libSpells = useLibrary().spells;
  const shown = ch.spells.filter((s) => {
    if (prep === 'prepared' && s.level > 0 && !slotReady(s)) return false;
    if (prep === 'unprepared' && (s.level === 0 || slotReady(s))) return false;
    return !filterCount(filter) || matchesSpellFilter(sheetSpellLike(s, s.spellId ? libSpells[s.spellId] : undefined), filter);
  });
  const sheetBooks = [...new Set(ch.spells.map((s) => (s.spellId ? libSpells[s.spellId]?.source : undefined)).filter((x): x is string => !!x))];
  const hasFree = ch.spells.some((s) => isFreeSpell(ch, s));
  const preparedCount = ch.spells.filter((s) => s.level > 0 && s.prepared && !s.alwaysPrepared).length;
  const ability = spellcastingAbility(ch);
  const dc = spellSaveDC(ch);
  const attack = spellAttackBonus(ch);
  const levelName = (l: number) => (l === 0 ? t('spells.cantrips') : t('spells.levelN', { level: l }));
  // The chosen order inside each level (Rituals first, School…); highest level first flips the groups.
  const order = (list: Spell[]) => sortSpells(list, (s) => ({ name: s.name, level: s.level, school: s.school, ritual: s.ritual, concentration: s.concentration }), filter.sort);

  const lib = useLibrary();
  const { prepChoices, changePrepared, setPrepared } = usePreparedSetter(ctx);
  const [preparing, setPreparing] = useState(false);
  const [booking, setBooking] = useState(false);
  const hasBook = !!spellbookClass(ch, lib);

  return (
    <>
      <Hint text="hints.spells" />
      {ability && dc !== undefined && attack !== undefined ? (
        <Row style={{ gap: Space.sm }}>
          <StatTile
            label={t(`abilityNames.${ability}`)}
            value={formatModifier(abilityModifier(ch.abilities[ability]))}
            accessibilityHint={t('explain.tapToSee')}
            onPress={() => explainTerm({ title: t(`abilityNames.${ability}`), text: t('glossary.castingAbilityText', { ability: t(`abilityNames.${ability}`) }) })}
          />
          <StatTile label={t('sheet.spellAttack')} value={formatModifier(attack)} accessibilityHint={t('explain.tapToSee')} onPress={() => setExplain('attack')} />
          <StatTile label={t('sheet.spellSaveDC')} value={String(dc)} accessibilityHint={t('explain.tapToSee')} onPress={() => setExplain('dc')} />
        </Row>
      ) : null}
      <Panel visible={!!explain} title={explain === 'dc' ? t('sheet.spellSaveDC') : t('sheet.spellAttack')} onClose={() => setExplain(null)}>
        {explain ? <SpellNumberBreakdown ctx={ctx} which={explain} /> : null}
      </Panel>
      {slots.length > 0 || pact.count > 0 ? (
        <Card title={t('spells.slots')}>
          {slots.map((_, i) => {
            const max = slotMax(ch, i + 1);
            return (
              <Row key={i} style={{ justifyContent: 'space-between' }}>
                <T>{t('spells.levelN', { level: i + 1 })}{ch.bonusSlots?.[i] ? ` ${t('spells.bonusSlots', { count: ch.bonusSlots[i] })}` : ''}</T>
                <PipButtons
                  label={t('spells.levelN', { level: i + 1 })}
                  total={max}
                  available={slotsAvailable(ch, i + 1)}
                  onChange={(available) => save(setSlotsUsed(ch, i + 1, max - available))}
                />
              </Row>
            );
          })}
          {pact.count > 0 ? (
            <Row style={{ justifyContent: 'space-between' }}>
              <T>{t('spells.pactSlots', { level: pact.level })}</T>
              <PipButtons
                label={t('spells.pactSlots', { level: pact.level })}
                total={pact.count}
                available={pactSlotsAvailable(ch)}
                onChange={(available) => save(setPactSlotsUsed(ch, pact.count - available))}
              />
            </Row>
          ) : null}
          <CircleHelp ctx={ctx} />
        </Card>
      ) : null}
      <SlotRecoveryCard ctx={ctx} />
      <SpellStoringCard ctx={ctx} />

      {adding === 'list' ? (
        <SpellPicker
          ch={ch}
          lib={lib}
          onDone={(spell) => {
            if (spell) {
              save({ ...ch, spells: [...ch.spells, spell] });
              report([t('spells.added', { name: spell.name })]);
            }
            setAdding(false);
          }}
        />
      ) : adding === 'custom' ? (
        <SpellForm
          ctx={ctx}
          onDone={(spell) => {
            if (spell) save({ ...ch, spells: [...ch.spells, spell] });
            setAdding(false);
          }}
        />
      ) : (
        <Row>
          {prepChoices.length ? <Button label={t('spells.prepare')} onPress={() => setPreparing(!preparing)} /> : null}
          {hasBook ? <Button kind="secondary" label={`📖 ${t('spellbook.title')}`} onPress={() => setBooking(!booking)} /> : null}
          <Button kind={prepChoices.length ? 'secondary' : 'primary'} label={`+ ${t('spells.fromList')}`} onPress={() => setAdding('list')} />
          <Button kind="secondary" label={`+ ${t('spells.custom')}`} onPress={() => setAdding('custom')} />
        </Row>
      )}

      {booking && hasBook ? <SpellbookCard ctx={ctx} onClose={() => setBooking(false)} /> : null}
      {preparing && prepChoices.length ? (
        <Card title={t('spells.prepare')}>
          <T kind="muted">{t('spells.prepareHint')}</T>
          {prepChoices.map((choice) => (
            <ChoiceCard key={choice.key} choice={choice} lib={lib} onChange={changePrepared} />
          ))}
          <Button kind="secondary" label={t('common.done')} onPress={() => setPreparing(false)} />
        </Card>
      ) : null}

      {ch.spells.length === 0 ? <T kind="muted">{t('spells.noSpells')}</T> : <T kind="muted">{t('spells.preparedCount', { count: preparedCount })}</T>}

      {ch.spells.length > 0 ? (
        <>
          <SpellFilterBar filter={filter} onChange={setFilter} books={sheetBooks} packs={lib.packs} />
          {ch.spells.some((s) => s.level > 0 && !slotReady(s)) ? (
            <Row>
              {(['all', 'prepared', 'unprepared'] as const).map((k) => (
                <Chip key={k} label={t(`spells.show.${k}`)} selected={prep === k} onPress={() => setPrep(k)} />
              ))}
            </Row>
          ) : null}
          {shown.length === 0 ? <T kind="muted">{t('spells.noneMatch')}</T> : null}
        </>
      ) : null}

      {levels.length > 1 || hasFree ? (
        <Row>
          <Chip label={t('layout.all')} selected={only === 'all'} onPress={() => setOnly('all')} />
          {hasFree ? <Chip label={t('spells.filterFree')} selected={only === 'free'} onPress={() => setOnly('free')} /> : null}
          {levels.map((l) => (
            <Chip key={l} label={l === 0 ? t('spells.cantrips') : String(l)} selected={only === l} onPress={() => setOnly(l)} />
          ))}
        </Row>
      ) : null}

      {only === 'free' ? (
        <Card title={t('spells.filterFree')}>
          {order(shown.filter((s) => isFreeSpell(ch, s))).map((spell) => (
              <SpellRow key={spell.id} ctx={ctx} spell={spell} setPrepared={setPrepared} />
            ))}
        </Card>
      ) : (
        <>
          {only !== 'all' && !levels.includes(only) ? <T kind="muted">{t('layout.noSpellsAtLevel')}</T> : null}
          {(only === 'all' ? levels : levels.filter((l) => l === only))
            .filter((l) => shown.some((s) => s.level === l))
            .sort((a, b) => (filter.sort === 'levelDesc' ? b - a : a - b))
            .map((level) => (
              <Card key={level} title={levelName(level)}>
                {order(shown.filter((s) => s.level === level)).map((spell) => (
                  <SpellRow key={spell.id} ctx={ctx} spell={spell} setPrepared={setPrepared} />
                ))}
              </Card>
            ))}
        </>
      )}
      <RemovedSpells ctx={ctx} />
    </>
  );
}

/** Builder spells the player removed, each with Restore. */
function RemovedSpells({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save, report } = ctx;
  const lib = useLibrary();
  const removed = useMemo(() => removedItems(ch, lib).spells, [ch, lib]);
  if (!removed.length) return null;
  return (
    <Card title={t('history.removedSpells', { count: removed.length })}>
      {removed.map((s) => (
        <Row key={s.id} style={{ justifyContent: 'space-between' }}>
          <T style={{ flex: 1 }}>{s.name}</T>
          <Button
            kind="secondary"
            label={t('history.restore')}
            onPress={() => {
              save(resetChange(ch, { kind: 'spell', id: s.id, name: s.name, removed: true }, lib));
              report([t('history.restored', { name: s.name })]);
            }}
          />
        </Row>
      ))}
    </Card>
  );
}

/** One spell: tap to open its details and Cast. `startOpen` shows it open (in "My turn at a glance"). */
/** The lines that make up the spell save DC or spell attack bonus, like the AC breakdown. */
export function SpellNumberBreakdown({ ctx, which }: { ctx: SheetContext; which: 'dc' | 'attack' }) {
  const { ch, t } = ctx;
  const parts = spellNumberParts(ch, which);
  const total = parts.reduce((n, p) => n + p.value, 0);
  return (
    <>
      {parts.map((p, i) => (
        <Row key={i} style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <T style={{ flex: 1 }}>{p.kind === 'ability' ? t('explain.spell.ability', { ability: t(`abilityNames.${p.ability ?? 'int'}`) }) : t(`explain.spell.${p.kind}`)}</T>
          <T style={{ fontWeight: '700' }}>{p.kind === 'base' ? String(p.value) : formatModifier(p.value)}</T>
        </Row>
      ))}
      <Row style={{ justifyContent: 'space-between' }}>
        <T style={{ fontWeight: '800' }}>{t('explain.total')}</T>
        <T kind="big">{which === 'dc' ? String(total) : formatModifier(total)}</T>
      </Row>
      <T kind="muted">{t(which === 'dc' ? 'explain.spell.dcHint' : 'explain.spell.attackHint')}</T>
    </>
  );
}

export function SpellRow({ ctx, spell, setPrepared, startOpen = false }: { ctx: SheetContext; spell: Spell; setPrepared: (spell: Spell, prepared: boolean) => boolean; startOpen?: boolean }) {
  const { ch, t, save, report, expert } = ctx;
  const c = useColors();
  const lib = useLibrary();
  const [open, setOpen] = useState(startOpen);
  const [editing, setEditing] = useState(false);
  // Builder spells change only with Expert editing; edits and removals are kept as edits (Reset, Restore).
  const built = !!ch.build && isBuilt(spell.id);
  const edited = built && editedSpell(ch, spell.id);
  const canEdit = !built || expert;
  const [wayIdx, setWayIdx] = useState<number | undefined>(undefined);
  const [confirm, setConfirm] = useState(false);

  const how = spellCasting(ch, spell);
  const summary = spellNumbers(ch, spell)[0];
  const explainTerm = useExplain();
  const tags = [spell.concentration ? 'C' : '', spell.ritual ? 'R' : ''].filter(Boolean).join(' ');
  const resourceColor = how.mode === 'atWill' ? c.success : how.mode === 'free' ? c.accent : c.muted;
  const sub = [resourceLabel(t, ch, spell), spell.from ? t('spells.fromSource', { source: spell.from }) : ''].filter(Boolean).join(' · ');

  const updateSpell = (patch: Partial<Spell>) => save({ ...ch, spells: ch.spells.map((s) => (s.id === spell.id ? { ...s, ...patch } : s)) });

  if (editing) {
    return (
      <SpellForm
        ctx={ctx}
        initial={spell}
        onDone={(next) => {
          if (next) save(built ? editBuiltSpell(ch, next, lib) : { ...ch, spells: ch.spells.map((s) => (s.id === spell.id ? next : s)) });
          setEditing(false);
        }}
      />
    );
  }

  return (
    <View style={{ borderRadius: Radius.md, backgroundColor: open ? c.surfaceAlt : 'transparent' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${spell.name}, ${sub}`}
        onPress={() => setOpen(!open)}
        style={styles.rowHead}>
        {spell.level > 0 ? (
          <T style={{ color: spell.prepared || spell.alwaysPrepared ? c.accent : c.muted, width: 18 }}>{spell.prepared || spell.alwaysPrepared ? '●' : '○'}</T>
        ) : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ color: c.hlSpell, fontWeight: '700', fontSize: 16 }}>
            {spell.name}
          </Text>
          <Text numberOfLines={1} style={{ color: resourceColor, fontSize: 12, fontWeight: '600' }}>
            {sub}
          </Text>
        </View>
        {summary ? (
          <Text style={{ color: summary.kind === 'heal' ? c.success : c.danger, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
            {summary.times > 1 ? `${summary.times}×` : ''}
            {summary.formula}
          </Text>
        ) : null}
        {tags ? (
          <T kind="muted">
            {spell.concentration ? (
              <Text accessibilityRole="link" accessibilityLabel={t('spells.concentration')} onPress={() => explainTerm('concentration')} style={TERM_STYLE}>
                C
              </Text>
            ) : null}
            {spell.concentration && spell.ritual ? ' ' : ''}
            {spell.ritual ? (
              <Text accessibilityRole="link" accessibilityLabel={t('spells.ritual')} onPress={() => explainTerm('ritual')} style={TERM_STYLE}>
                R
              </Text>
            ) : null}
          </T>
        ) : null}
      </Pressable>
      {open ? (
        <SpellDetails
          ctx={ctx}
          spell={spell}
          wayIdx={wayIdx}
          setWayIdx={setWayIdx}
          confirm={confirm}
          setConfirm={setConfirm}
          onCast={(lines, next) => {
            save(next);
            report(lines);
          }}
          onUpdate={updateSpell}
          onPrepared={(prepared) => setPrepared(spell, prepared) || updateSpell({ prepared })}
          onDelete={
            canEdit
              ? () =>
                  confirmThen(
                    t(built ? 'explain.removeTitle' : 'explain.deleteTitle'),
                    t(built ? 'explain.removeAsk' : 'explain.deleteAsk', { name: spell.name }),
                    built ? t('history.remove') : t('common.delete'),
                    t('common.cancel'),
                    () => {
                      save(removeSpell(ch, spell.id, lib));
                      report([t(built ? 'history.removedBuilt' : 'history.deleted', { name: spell.name })]);
                    },
                  )
              : undefined
          }
          onEdit={canEdit ? () => setEditing(true) : undefined}
          onReset={edited ? () => save(resetSpell(ch, spell.id, lib)) : undefined}
          onFreeUses={(used) => save(setSpellUsesUsed(ch, spell.id, used))}
          howFree={how.mode === 'free' ? how.free : undefined}
        />
      ) : null}
    </View>
  );
}

function SpellDetails({
  ctx,
  spell,
  wayIdx,
  setWayIdx,
  confirm,
  setConfirm,
  onCast,
  onUpdate,
  onPrepared,
  onDelete,
  onEdit,
  onReset,
  onFreeUses,
  howFree,
}: {
  ctx: SheetContext;
  spell: Spell;
  wayIdx: number | undefined;
  setWayIdx: (i: number) => void;
  confirm: boolean;
  setConfirm: (v: boolean) => void;
  onCast: (lines: string[], next: Character) => void;
  onUpdate: (patch: Partial<Spell>) => void;
  onPrepared: (prepared: boolean) => void;
  onDelete?: () => void;
  onEdit?: () => void;
  onReset?: () => void;
  onFreeUses: (used: number) => void;
  howFree?: { max: number; used: number };
}) {
  const { ch, t } = ctx;
  const c = useColors();
  const ways = castWays(ch, spell);
  const way: CastWay | undefined = ways[Math.min(wayIdx ?? defaultWayIndex(ways), ways.length - 1)];
  const wayLevel = way ? castLevel(spell, way) : spell.level;
  // Sorcerer: Metamagic picked for this cast (Twinned raises the level), the surge check.
  const sorc = useSorcererCast(ch, spell, way, wayLevel);
  const level = sorc.level;
  const baseNumbers = spellNumbers(ch, spell, level, way?.kind === 'slot' || way?.kind === 'pact');
  // Psychic Spells (Great Old One), Necrotic (Undead): the damage can switch type.
  const typeChoices = spellDamageTypeChoices(ch, spell, baseNumbers);
  const [dmgType, setDmgType] = useState<DamageType | undefined>(undefined);
  const numbers = spellNumbersAs(baseNumbers, sorc.transmute ?? (dmgType && typeChoices.includes(dmgType) ? dmgType : undefined));
  const usable = !!way && (!('left' in way) || way.left > 0);
  // Favored Enemy (Remastered): a free cast may skip Concentration. Asked each time; the default keeps
  // what you are already concentrating on.
  const skippable = !!way && canSkipConcentration(ch, spell, way);
  const [concentrate, setConcentrate] = useState(!ch.concentration);
  const lib = useLibrary();
  // Circle Magic (Heroes of Faerûn): cast with helpers for the stronger version in the spell's text.
  const circleDef = spell.spellId ? lib.spells[spell.spellId]?.circle : undefined;
  const [asCircle, setAsCircle] = useState(false);
  const [helpers, setHelpers] = useState(circleDef?.minHelpers ?? 1);
  const circleOn = !!circleDef && asCircle;
  const circleNoConc = circleOn && circleDef!.concentration === false;
  const skip = (skippable && !concentrate) || circleNoConc;
  const conflict = skip ? undefined : breaksConcentration(ch, spell, level);
  // Enlarge or Reduce, Enhance Ability's ability, Alter Self's form: picked before casting.
  const effectOptions = spellEffectOptions(spell);
  const [effectOption, setEffectOption] = useState(effectOptions?.[0]);
  const effect = spellEffect(ch, spell, level, effectOption ? [effectOption] : undefined);
  const [withEffect, setWithEffect] = useState(true);
  const summon = summonForSpell(spell.spellId);
  const [withSummon, setWithSummon] = useState(true);
  // Battle Familiar on an existing Find Familiar familiar: empower it instead of summoning a new one.
  const familiar = summon?.id === 'battle-familiar' ? ch.companions?.find((x) => x.kind === 'familiar') : undefined;
  const [empower, setEmpower] = useState(true);
  const [summonForm, setSummonForm] = useState(summon?.forms[0].id);
  // Spells that call creatures from a list (Summon Greater Demon, Conjure Animals 2014).
  const calling = summon ? undefined : callingForSpell(spell.spellId);
  const [callPick, setCallPick] = useState<CallingPick>({ count: 1 });
  // The area on a battle map (Burning Hands' Cone, Holy Nova's Emanation), shown on request.
  const area = useMemo(() => spellArea(spell.range, spell.notes, spell.effect), [spell.range, spell.notes, spell.effect]);
  const [showArea, setShowArea] = useState(false);
  const def = spell.spellId ? lib.spells[spell.spellId] : undefined;
  const blocked = castingBlocked(ch, def?.components.m, spell);
  // Components: the material item, a pouch or a focus; a costly one used up; no Verbal spell while Silenced.
  const [pick, setPick] = useState<string | undefined>(undefined);
  // Divine Intervention casts need no Material component (Natural Recovery's free cast still does).
  const noMaterial = way?.kind === 'free' && ((!!way.featureId && !way.keepsMaterial) || freeCastSkipsMaterial(ch, spell));
  const comps = useMemo(() => componentCheck(ch, spell, def, lib.items, { skip: ctx.rules.skipComponents, pick, noMaterial, subtle: sorc.subtle }), [ch, spell, def, lib.items, ctx.rules.skipComponents, pick, noMaterial, sorc.subtle]);
  const picked = comps.material?.use?.[0]?.itemId ?? pick;
  const [useUp, setUseUp] = useState(true);
  const { guard, panel: cursePanel } = useCurseGuard(ctx);
  const usedNames = (comps.material?.use ?? []).map((u) => (u.gp !== undefined ? `${u.name} (${u.gp} GP)` : u.count > 1 ? `${u.name} ×${u.count}` : u.name)).join(', ');
  const warnings = [
    conflict ? t('spells.breaksConcentration', { name: conflict }) : '',
    comps.silenced ? t('spells.silenced') : '',
    comps.handsFull ? t('spells.handsFull', { items: comps.handsFull.join(', ') }) : '',
    comps.material?.missing ? t(comps.material.gp ? 'spells.materialMissingCostly' : 'spells.materialMissing', { text: comps.material.text }) : '',
  ].filter(Boolean);
  const shownComponents = def?.components ?? spell.components;
  // Improved Illusions: no Verbal component for Illusion spells.
  const componentsLine = componentsText(shownComponents && (skipsVerbal(ch, spell) || skipsSomatic(ch, spell)) ? { ...shownComponents, v: shownComponents.v && !skipsVerbal(ch, spell), s: shownComponents.s && !skipsSomatic(ch, spell) } : shownComponents);
  const explainTerm = useExplain();
  const facts = [
    spell.castingTime,
    // Improved Elemental Fury: Potent Spellcasting adds 300 feet to Druid cantrips.
    potentRange(ch, spell) ?? eldritchSpearRange(ch, spell) ?? spell.range,
    spell.duration,
    componentsLine,
    spell.attackOrSave,
    def ? t('spells.tags.book', { book: bookName(lib.packs, def.source, 'spell') }) : '',
  ].filter(Boolean);

  const cast = () => {
    if (!way) return;
    // Metamagic's Sorcery Points first.
    const paidMeta = payForCast(ch, sorc, wayLevel);
    if (!paidMeta) return ctx.report([t('sorcerer.metaShort', { cost: sorc.cost })]);
    const res = castSpell(paidMeta, spell.id, way, { concentrate: skippable ? concentrate : undefined, circleNoConcentration: circleNoConc });
    if (!res) return;
    const lines = [t('spells.castDone', { name: spell.name, how: paidLabel(t, way) })];
    if (circleOn) lines.push(t('spells.circleCast', { helpers, level: circleDef!.helperSlot }));
    // The DC or attack bonus, targets and duration at this slot, and the spell's own reminder.
    lines.push(...spellLineTexts(t, ch, spell, level));
    let tempGained = 0;
    const damageDice: { dice: number[]; sides: number }[] = [];
    for (const n of numbers) {
      const detail = rollNumbersDetailed(n);
      if (n.kind === 'damage' && n.dice.sides) for (const r of detail) damageDice.push({ dice: r.dice, sides: n.dice.sides });
      const rolled = detail.map((r) => r.total);
      const rolls = rolled.join(', ');
      const how = () => {
        if (n.parts.length > 1 || (n.dice.count && !n.maxDice)) for (const r of detail) lines.push(t('spells.rolledHow', { how: howText(t, n, r) }));
      };
      if (n.kind === 'temp') {
        // Self spells (False Life, Armor of Agathys) give the Temporary Hit Points to the caster.
        if (/^self/i.test(spell.range ?? '')) tempGained = Math.max(tempGained, rolled[0]);
        lines.push(t('spells.rolledTemp', { rolls }));
        how();
        continue;
      }
      // Hunter's Mark, Hex: the damage comes on each hit, from the attack's "add on this hit" button.
      if (n.kind === 'damage' && isOnHitSpell(spell.spellId ?? spell.id)) {
        lines.push(t('spells.damageOnHit', { name: spell.name }));
        continue;
      }
      lines.push(t(n.kind === 'heal' ? 'spells.rolledHeal' : 'spells.rolledDamage', { rolls: n.type ? `${rolls} ${t(`damageTypes.${n.type}`)}` : rolls }));
      how();
      if (n.selfHeal) lines.push(t('spells.selfHeal', { label: n.selfHeal.label, amount: n.selfHeal.amount }));
      if (n.allyHeal) lines.push(t(n.allyHeal.aura ? 'spells.allyHealAura' : 'spells.allyHeal', { label: n.allyHeal.label, amount: n.allyHeal.amount }));
    }
    // Hunter's Rime (Winter Walker): Temporary Hit Points when you cast Hunter's Mark.
    // Bard: Beguiling Magic's save, Battle Magic, Words of Creation, Empowered Channeling's d6, Lunar Vitality.
    lines.push(...bardCastLines(t, bardCastNotes(ch, spell, way.kind === 'slot' || way.kind === 'pact', numbers.map((n) => n.kind)), (f) => featureSaveDc(ch, f)?.dc));
    const rime = markCastTempHp(ch, spell);
    if (rime) {
      const got = rollDice(rime.dice).total;
      tempGained = Math.max(tempGained, got);
      lines.push(t('ranger.rimeTemp', { name: rime.name, amount: got, expression: rime.dice }));
    }
    // Share Spells (Beast Master 15): a spell on yourself can also affect your beast within 30 feet.
    if (sharesSpell(ch, spell)) lines.push(t('ranger.shareSpells', { name: spell.name }));
    for (const e of res.events) {
      if (e.type === 'concentrationEnded') lines.push(t('spells.concentrationEndedOn', { name: e.name }));
      else if (e.type === 'wardRaised') lines.push(t('wizard.ward.raised', { hp: e.hp }));
      else if (e.type === 'wardRestored') lines.push(t('wizard.ward.restoredBy', { amount: e.amount, hp: e.hp }));
      else if (e.type === 'slotRegained') lines.push(t('wizard.expertDivination', { level: e.level }));
    }
    let next = res.character;
    if (useUp && comps.material?.use?.length) {
      next = spendComponents(next, comps);
      lines.push(t('spells.componentsUsed', { items: usedNames }));
    }
    if (tempGained > next.hp.temp) {
      next = setTempHp(next, tempGained).character;
      lines.push(t('spells.tempGained', { amount: tempGained }));
    }
    if (summon && withSummon && familiar && empower) {
      next = empowerFamiliar(next, familiar.id, summon.id, summonForm, level);
      lines.push(t('companions.empowered', { name: familiar.name, hp: summonStats(ch, summon.id, summonForm, level)?.hp ?? 0 }));
    } else if (summon && withSummon) {
      const stats = summonStats(ch, summon.id, summonForm, level);
      next = addCompanion(
        next,
        { id: newId(), name: stats?.name ?? summon.name, kind: 'summon', summonId: summon.id, summonForm, slotLevel: level, concentrationSpellId: spell.concentration ? spell.id : undefined },
        lib.beasts,
      );
      lines.push(t('companions.summoned', { name: stats?.name ?? summon.name }));
      // Create Thrall: the Aberration arrives with Temporary Hit Points.
      const thrall = thrallTempHp(ch, spell);
      if (thrall) {
        next = { ...next, companions: (next.companions ?? []).map((x, i, all) => (i === all.length - 1 ? { ...x, hp: { ...x.hp, temp: thrall } } : x)) };
        lines.push(t('warlock.thrallTemp', { hp: thrall }));
      }
    }
    const called = calling && withSummon && callPick.beastId ? lib.beasts[callPick.beastId] : undefined;
    if (called) {
      for (let i = 0; i < callPick.count; i++) {
        next = addCompanion(
          next,
          { id: newId(), name: callPick.count > 1 ? `${called.name} ${i + 1}` : called.name, kind: 'summon', beastId: called.id, slotLevel: level, concentrationSpellId: spell.concentration ? spell.id : undefined },
          lib.beasts,
        );
      }
      lines.push(t('callings.called', { name: called.name, count: callPick.count }));
    }
    if (effect && withEffect) {
      // Heroes' Feast: the 2d10 Hit Point maximum is rolled once, here.
      const rolled = rollSpellEffect(effect, spell);
      next = startEffect(next, skip ? { ...rolled.effect, concentration: undefined, lasts: 'short' } : rolled.effect);
      if (rolled.rolled) lines.push(t('spellLines.maxHpRolled', { name: spell.name, ...rolled.rolled }));
      lines.push(t('effects.started', { name: spell.name }));
    }
    // Sorcerer: Metamagic reminders and rerolls, Tides of Chaos and the surge, subclass hooks.
    const sorcAfter = afterSorcererCast(ctx, next, spell, sorc, { withSlot: way.kind === 'slot' || way.kind === 'pact', level, damage: damageDice, damageType: numbers.find((n) => n.kind === 'damage')?.type });
    next = sorcAfter.character;
    lines.push(...sorcAfter.lines);
    setConfirm(false);
    onCast(lines, next);
  };

  return (
    <View style={{ padding: Space.sm, gap: Space.sm }}>
      {cursePanel}
      {facts.length ? (
        <T kind="muted">
          {/* Coloured like the All Spells doc: casting time teal, Concentration purple, attack or save red. */}
          {facts.map((f, i) => {
            // Tap a fact to read the rule behind it: components, attack or save, Concentration, Bonus Action…
            const why = f === componentsLine ? 'components' : f === spell.attackOrSave ? 'attack' : splitTerms(f ?? '').find((p) => p.term)?.term;
            const onPress = !why ? undefined : why === 'components' || why === 'attack' ? () => explainTerm({ title: t(`print.spellRules.${why}Title`), text: t(`print.spellRules.${why}`) }) : () => explainTerm(why);
            return (
              <Text key={i} onPress={onPress} style={[i === 0 ? { color: c.hlAction, fontWeight: '700' } : f === spell.attackOrSave ? { color: c.hlRoll, fontWeight: '700' } : /Concentration|Konsantrasyon|Yoğunlaşma/.test(f ?? '') ? { color: c.hlConcentration, fontWeight: '700' } : undefined, onPress ? TERM_STYLE : null]}>
                {i ? ' · ' : ''}
                {f}
              </Text>
            );
          })}
        </T>
      ) : null}
      {numbers.map((n, i) => (
        <View key={i} style={[styles.numbers, { borderColor: n.kind === 'damage' ? c.hlDamage : c.hlHealing }]}>
          <Text style={{ color: n.kind === 'damage' ? c.hlDamage : c.hlHealing, fontWeight: '800', fontSize: 16 }}>{numbersText(t, n)}</Text>
          <Text style={{ color: c.muted, fontSize: 13 }}>{partsText(t, n)}</Text>
          {n.selfHeal ? <Text style={{ color: c.success, fontSize: 13 }}>{t('spells.selfHeal', { label: n.selfHeal.label, amount: n.selfHeal.amount })}</Text> : null}
          {n.allyHeal ? <Text style={{ color: c.success, fontSize: 13 }}>{t(n.allyHeal.aura ? 'spells.allyHealAura' : 'spells.allyHeal', { label: n.allyHeal.label, amount: n.allyHeal.amount })}</Text> : null}
        </View>
      ))}
      {typeChoices.length ? (
        <Row>
          <Chip label={t('warlock.typeNormal')} selected={!dmgType} onPress={() => setDmgType(undefined)} />
          {typeChoices.map((x) => (
            <Chip key={x} label={t('warlock.typeAs', { type: t(`damageTypes.${x}`) })} selected={dmgType === x} onPress={() => setDmgType(x)} />
          ))}
        </Row>
      ) : null}
      {numbers.length === 0 && spell.effect ? <RulesText text={spell.effect} /> : null}
      <SpellLinesView ctx={ctx} spell={spell} level={level} />
      {spell.upcast ? <RulesText kind="muted" text={`${t('spells.upcast')}: ${rulesText(spell.upcast, ctx.language, t)}`} /> : null}
      {spell.notes ? <RulesText kind="muted" text={rulesText(spell.notes, ctx.language, t)} /> : null}
      {/* Invocations and patron features on this spell (Repelling Blast, Psychic Spells, Create Thrall…). */}
      {warlockSpellNotes(ch, spell).map((n) => (
        <T key={n.key} kind="muted">
          {t(`warlock.notes.${n.key}`, n.params)}
        </T>
      ))}
      {area ? <Button kind="secondary" label={showArea ? t('area.hide') : `▦ ${t('area.show')}`} onPress={() => setShowArea(!showArea)} /> : null}
      {area && showArea ? <SpellAreaGrid ctx={ctx} area={area} /> : null}

      {howFree ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <T>{t('spells.freeUsesLabel')}</T>
          <PipButtons label={t('spells.freeUsesLabel')} total={howFree.max} available={howFree.max - howFree.used} onChange={(available) => onFreeUses(howFree.max - available)} />
        </Row>
      ) : null}

      {ways.length === 0 ? (
        <T style={{ color: c.danger }}>{t(slotReady(spell) ? 'spells.noSlotsLeft' : 'spells.prepareToCast')}</T>
      ) : (
        <>
          {ways.length > 1 ? (
            <>
              <T kind="label">{t('spells.castWith')}</T>
              <Row>
                {ways.map((w, i) => (
                  <Chip key={`${w.kind}-${'level' in w ? w.level : ''}`} label={wayLabel(t, w)} selected={w === way} onPress={() => setWayIdx(i)} />
                ))}
              </Row>
            </>
          ) : null}
          {!slotReady(spell) && ways.every((w) => w.kind === 'ritual') ? <T kind="muted">{t('spells.ritualOnly')}</T> : null}
          {skippable ? (
            <>
              <SwitchRow label={t('spells.concentrateOn')} value={concentrate} onChange={setConcentrate} />
              <T kind="muted">{t(concentrate ? 'spells.concentrateYes' : 'spells.concentrateNo')}</T>
            </>
          ) : null}
          {circleDef ? (
            <>
              <SwitchRow label={t('spells.circleSwitch')} value={asCircle} onChange={setAsCircle} />
              {asCircle ? (
                <>
                  <Stepper label={t('spells.circleHelpers')} value={helpers} min={circleDef.minHelpers} max={circleDef.maxHelpers ?? 20} onChange={setHelpers} />
                  <T kind="muted">{t('spells.circleRule', { min: circleDef.minHelpers, level: circleDef.helperSlot })}</T>
                  {circleDef.concentration === false ? <T kind="muted">{t('spells.circleNoConcentration')}</T> : null}
                </>
              ) : null}
            </>
          ) : null}
          <SorcererCastPanel ctx={ctx} spell={spell} sorc={sorc} numbers={baseNumbers} withSlot={way?.kind === 'slot' || way?.kind === 'pact'} />
          {effect ? <SwitchRow label={t('effects.onMe')} value={withEffect} onChange={setWithEffect} /> : null}
          {effect && withEffect ? <SpellEffectOptions ctx={ctx} options={effectOptions} value={effectOption} onChange={setEffectOption} /> : null}
          {summon ? (
            <>
              <SwitchRow label={t('companions.summonOnCast')} value={withSummon} onChange={setWithSummon} />
              {withSummon && familiar ? <SwitchRow label={t('companions.empowerFamiliar', { name: familiar.name })} value={empower} onChange={setEmpower} /> : null}
              {withSummon ? (
                <Row>
                  {summon.forms.map((f) => (
                    <Chip key={f.id} label={f.name} selected={summonForm === f.id} onPress={() => setSummonForm(f.id)} />
                  ))}
                </Row>
              ) : null}
            </>
          ) : null}
          {calling ? (
            <>
              <SwitchRow label={t('companions.summonOnCast')} value={withSummon} onChange={setWithSummon} />
              {withSummon ? <CallingPicker calling={calling} slot={level} beasts={lib.beasts} value={callPick} onChange={setCallPick} /> : null}
            </>
          ) : null}
          {comps.exempt === 'rule' && def?.components.m ? <T kind="muted">{t('spells.materialFree')}</T> : null}
          {comps.exempt === 'feature' ? <T kind="muted">{t('spells.materialFeature', { name: spell.from ?? '' })}</T> : null}
          {comps.material?.by ? <T kind="muted">{t('spells.materialBy', { name: comps.material.by.name })}</T> : null}
          {comps.material?.options ? (
            <Row>
              {comps.material.options.map((o) => (
                <Chip key={o.itemId} label={o.name} selected={o.itemId === (picked ?? comps.material?.options?.[0].itemId)} onPress={() => setPick(o.itemId)} />
              ))}
            </Row>
          ) : null}
          {comps.heldWeapons?.length ? (
            <Row>
              {comps.heldWeapons.flatMap((w) => [
                <Chip
                  key={`d${w.id}`}
                  label={t('spells.dropItem', { name: w.name })}
                  onPress={() => {
                    const it = ch.inventory.find((i) => i.id === w.id);
                    if (!it) return;
                    // A cursed weapon you won't part with (Berserker Axe) asks first.
                    guard(ch, it, 'drop', (n) => {
                      ctx.save({ ...n, inventory: n.inventory.map((i) => (i.id === w.id ? { ...i, inHand: false } : i)), updatedAt: Date.now() });
                      ctx.report([t('spells.dropped', { name: w.name })]);
                    });
                  }}
                />,
                <Chip
                  key={`s${w.id}`}
                  label={t('spells.stowItem', { name: w.name })}
                  onPress={() => {
                    const it = ch.inventory.find((i) => i.id === w.id);
                    if (!it) return;
                    // Stowing lets go of it too: a cursed weapon you won't part with asks first.
                    guard(ch, it, 'drop', (n) => {
                      ctx.save({ ...n, inventory: n.inventory.map((i) => (i.id === w.id ? { ...i, inHand: false } : i)), updatedAt: Date.now() });
                      ctx.report([t('spells.stowed', { name: w.name })]);
                    });
                  }}
                />,
              ])}
            </Row>
          ) : null}
          {comps.material?.use?.length ? <SwitchRow label={t('spells.useUpComponent', { items: usedNames })} value={useUp} onChange={setUseUp} /> : null}
          {confirm && warnings.length ? (
            <View style={[styles.warn, { borderColor: c.danger }]}>
              {warnings.map((w) => (
                <T key={w} style={{ color: c.danger, fontWeight: '700' }}>
                  {w}
                </T>
              ))}
              <Row>
                <Button kind="danger" label={t('spells.castAnyway')} onPress={cast} />
                <Button kind="secondary" label={t('common.cancel')} onPress={() => setConfirm(false)} />
              </Row>
            </View>
          ) : (
            <Button
              label={`${t('spells.cast')}${ways.length === 1 && way ? ` · ${wayLabel(t, way)}` : ''}`}
              disabled={!usable || !!blocked || !sorc.affordable}
              onPress={() => (warnings.length ? setConfirm(true) : cast())}
            />
          )}
          {!confirm
            ? warnings.map((w) => (
                <T key={w} style={{ color: c.danger }}>
                  {w}
                </T>
              ))
            : null}
          {blocked ? <T style={{ color: c.danger }}>{t(`spells.blocked.${blocked}`)}</T> : null}
        </>
      )}
      {spell.level > 0 && !spell.alwaysPrepared ? <SwitchRow label={t('spells.prepared')} value={spell.prepared} onChange={onPrepared} /> : null}
      <ScribeBox ctx={ctx} spell={spell} def={def} />
      <Row>
        {onEdit ? <Button kind="secondary" label={t('common.edit')} onPress={onEdit} /> : null}
        {onReset ? <Button kind="secondary" label={t('history.reset')} onPress={onReset} /> : null}
        {onDelete ? <Button kind="secondary" label={isBuilt(spell.id) && ch.build ? t('history.remove') : t('common.delete')} onPress={onDelete} /> : null}
      </Row>
      {!onDelete ? <T kind="muted">{t('history.builtLocked')}</T> : null}
    </View>
  );
}

/** Scribe a Spell Scroll of this spell (PHB): Arcana or Calligrapher's Supplies, the spell prepared, its materials and the gold. */
function ScribeBox({ ctx, spell, def }: { ctx: SheetContext; spell: Spell; def: SpellDef | undefined }) {
  const { t, ch } = ctx;
  const c = useColors();
  const lib = useLibrary();
  const [open, setOpen] = useState(false);
  const plan = useMemo(() => (open ? scribePlan(ch, spell, def, lib.items) : undefined), [open, ch, spell, def, lib.items]);
  if (!open) return <Button kind="secondary" label={`✒ ${t('scribe.button')}`} onPress={() => setOpen(true)} />;
  if (!plan) return null;
  const scribe = () => {
    const res = scribeScroll(ch, spell, def, lib.items);
    if (!res) return;
    const lines = [t('scribe.done', { name: res.scroll.name, gp: res.plan.gp, days: res.plan.days })];
    if (res.plan.uses.length) lines.push(t('spells.componentsUsed', { items: res.plan.uses.map((u) => (u.gp !== undefined ? `${u.name} (${u.gp} GP)` : u.name)).join(', ') }));
    ctx.save(res.character);
    ctx.report(lines);
    setOpen(false);
  };
  return (
    <View style={[styles.warn, { borderColor: c.border }]}>
      <T kind="label">{t('scribe.title')}</T>
      <T>{t('scribe.cost', { gp: plan.gp, days: plan.days })}</T>
      <T kind="muted">{t('scribe.rules')}</T>
      {plan.by ? <T kind="muted">{t(`scribe.by.${plan.by}`)}</T> : null}
      {plan.problems.map((p) => (
        <T key={p} style={{ color: c.danger }}>
          {t(`scribe.problem.${p}`, { gp: plan.gp })}
        </T>
      ))}
      <Row>
        <Button label={t('scribe.confirm')} disabled={plan.problems.length > 0} onPress={scribe} />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => setOpen(false)} />
      </Row>
    </View>
  );
}

function SpellForm({ ctx, initial, onDone }: { ctx: SheetContext; initial?: Spell; onDone: (spell?: Spell) => void }) {
  const { t } = ctx;
  const [d, setD] = useState<Spell>(() => initial ?? { id: newId(), name: '', level: 1, prepared: true, notes: '', components: { v: true, s: true, m: false } });
  const set = (patch: Partial<Spell>) => setD({ ...d, ...patch });
  const comp = d.components ?? { v: false, s: false, m: false };
  const text = (k: 'castingTime' | 'range' | 'duration' | 'attackOrSave' | 'effect' | 'upcast', label: string, placeholder?: string) => (
    <Field label={label} placeholder={placeholder} value={d[k] ?? ''} onChangeText={(v) => set({ [k]: v })} />
  );

  return (
    <Card title={initial ? t('spells.editSpell') : t('spells.addSpell')}>
      <Field label={t('spells.name')} value={d.name} onChangeText={(name) => set({ name })} autoFocus={!initial} />
      <T kind="label">{t('spells.spellLevel')}</T>
      <Row>
        {LEVELS.map((l) => (
          <Chip key={l} label={l === 0 ? t('spells.cantrips') : String(l)} selected={d.level === l} onPress={() => set({ level: l })} />
        ))}
      </Row>
      <T kind="label">{t('spells.from')}</T>
      <Row>
        {ORIGINS.map((o) => (
          <Chip key={o} label={t(`origins.${o}`)} selected={d.origin === o} onPress={() => set({ origin: d.origin === o ? undefined : o })} />
        ))}
      </Row>
      {text('castingTime', t('spells.castingTime'))}
      {text('range', t('spells.range'))}
      {text('duration', t('spells.duration'))}
      <T kind="label">{t('spells.components')}</T>
      <Row>
        {(['v', 's', 'm'] as const).map((k) => (
          <Chip key={k} label={k.toUpperCase()} selected={comp[k]} onPress={() => set({ components: { ...comp, [k]: !comp[k] } })} />
        ))}
      </Row>
      {text('attackOrSave', t('spells.attackOrSave'), t('spells.attackOrSavePlaceholder'))}
      {text('effect', t('spells.effect'), t('spells.effectPlaceholder'))}
      {text('upcast', t('spells.upcast'))}
      <SwitchRow label={t('spells.concentration')} value={!!d.concentration} onChange={(concentration) => set({ concentration })} />
      <SwitchRow label={t('spells.ritual')} value={!!d.ritual} onChange={(ritual) => set({ ritual })} />
      {d.level > 0 ? <SwitchRow label={t('spells.alwaysPrepared')} value={!!d.alwaysPrepared} onChange={(alwaysPrepared) => set({ alwaysPrepared })} /> : null}
      <Field label={t('spells.notes')} value={d.notes} onChangeText={(notes) => set({ notes })} multiline style={{ minHeight: 80, textAlignVertical: 'top', paddingTop: Space.sm }} />
      <Row>
        <Button
          label={initial ? t('common.save') : t('common.add')}
          disabled={!d.name.trim()}
          onPress={() => {
            const clean = (v: string | undefined) => v?.trim() || undefined;
            onDone({
              ...d,
              name: d.name.trim(),
              notes: d.notes.trim(),
              castingTime: clean(d.castingTime),
              range: clean(d.range),
              duration: clean(d.duration),
              attackOrSave: clean(d.attackOrSave),
              effect: clean(d.effect),
              upcast: clean(d.upcast),
            });
          }}
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={() => onDone()} />
      </Row>
    </Card>
  );
}

const styles = StyleSheet.create({
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, minHeight: 52, paddingHorizontal: Space.sm, paddingVertical: Space.xs },
  numbers: { borderLeftWidth: 3, paddingLeft: Space.sm, gap: 2 },
  warn: { borderWidth: 1.5, borderRadius: Radius.md, padding: Space.sm, gap: Space.sm },
});

/** Circle Magic: spend a slot to help another caster's Circle spell (only when Circle spells are in use). */
function CircleHelp({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save, report } = ctx;
  const lib = useLibrary();
  const [open, setOpen] = useState(false);
  const off = new Set(lib.off ?? []);
  if (!Object.values(lib.spells).some((s) => s.circle && !off.has(s.source))) return null;
  const options = circleHelpOptions(ch);
  if (!options.length) return null;
  if (!open) return <Button kind="secondary" label={`◎ ${t('spells.circleHelp')}`} onPress={() => setOpen(true)} />;
  return (
    <View style={{ gap: Space.xs }}>
      <T kind="muted">{t('spells.circleHelpHint')}</T>
      <Row>
        {options.map((o) => (
          <Chip
            key={`${o.kind}${o.level}`}
            label={t('spells.levelN', { level: o.level })}
            onPress={() => {
              const next = helpCircle(ch, o);
              if (!next) return;
              save(next);
              report([t('spells.circleHelped', { level: o.level })]);
              setOpen(false);
            }}
          />
        ))}
      </Row>
      <Button kind="secondary" label={t('common.cancel')} onPress={() => setOpen(false)} />
    </View>
  );
}
