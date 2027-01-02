import { useState, type ReactNode } from 'react';
import { router, type Href } from 'expo-router';
import { View } from 'react-native';

import {
  afterCastHooks,
  announceLine,
  announcesUse,
  apotheosisReady,
  canIncarnate,
  corruptedCasterTemp,
  defileDice,
  distantRange,
  empoweredCount,
  empoweredReroll,
  extendedDuration,
  featureEffect,
  formatModifier,
  graveAbility,
  heal,
  hitDiceAvailable,
  isWordOfPower,
  knownMetamagic,
  loreholdSpirits,
  metamagicAllowed,
  metamagicCost,
  metamagicLimit,
  metamagicProblem,
  metamagicTotal,
  addCompanion,
  newId,
  payIncarnate,
  payMetamagic,
  pointsToRestore,
  restoreWithPoints,
  roll,
  rollSurge,
  rollSorcererTalent,
  savingThrow,
  setTempHp,
  sorcererDice,
  sorcererInfo,
  sorcererSpellNumbers,
  surgeRowDice,
  TAMED_SURGE_ROWS,
  spendTamedSurge,
  sorceryPoints,
  talentDie,
  spendHitDiceForDamage,
  stacksFreely,
  startEffect,
  strengthOfTheGrave,
  surgeRow,
  takeDamage,
  tidesAfterCast,
  TRANSMUTE_TYPES,
  twinnedLevel,
  usesLeft,
  wildMagic,
  type CastWay,
  type Character,
  type DamageType,
  type Feature,
  type MetamagicId,
  type Spell,
  type SpellNumbers,
  type SurgeResult,
} from '@/rules';
import { Button, Chip, Row, Stepper, SwitchRow, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';

type TFn = SheetContext['t'];

/** The surge's lines: the d20 check and each table roll (the 2014 table is read from the book). */
export function surgeLines(t: TFn, ch: Character, s: SurgeResult): string[] {
  const edition = wildMagic(ch) ?? '2024';
  const lines: string[] = [];
  if (s.tides) lines.push(t('sorcerer.tidesBack'));
  if (s.check !== undefined) lines.push(t(s.rolls.length ? 'sorcerer.surgeYes' : 'sorcerer.surgeNo', { roll: s.check, need: edition === '2024' ? 20 : 1 }));
  for (const r of s.rolls) lines.push(edition === '2024' ? t('sorcerer.surgeRow', { roll: r, text: surgeRow(r).text }) : t('sorcerer.surge2014', { roll: r }));
  if (s.rolls.length > 1) lines.push(t('sorcerer.surgePick'));
  return lines;
}

/**
 * Sorcerer (and shared Strixhaven) buttons a plain Use can't do: Sorcery Incarnate's 2-point Innate
 * Sorcery, uses bought back with Sorcery Points, the Wild Magic surge, Strength of the Grave's save,
 * Defile and Empower's Hit Point Dice, dice of their own, worked-out numbers, the Lorehold spirit and
 * Word of Power's Psychic damage. Renders nothing for other features.
 */
export function SorcererControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report, apply } = ctx;
  const [damage, setDamage] = useState(10);
  const [count, setCount] = useState(1);
  const [row, setRow] = useState(1);
  const parts: ReactNode[] = [];
  const name = feature.name;

  // Worked-out numbers.
  for (const line of sorcererInfo(ch, feature)) {
    parts.push(
      <T key={`i-${line.key}`} kind="muted">
        {t(`sorcerer.info.${line.key as 'telepathy'}`, line.params)}
      </T>,
    );
  }
  // Metamagic options: the cost, paid from the cast panel.
  const meta = knownMetamagic(ch).find((m) => m.feature.id === feature.id);
  if (meta) parts.push(<T key="meta" kind="muted">{meta.id === 'twinned' && meta.legacy ? t('sorcerer.metaTwinned2014') : t('sorcerer.metaCost', { cost: metamagicCost(meta, 1) })}</T>);

  const buttons: ReactNode[] = [];
  // Sorcery Incarnate: Innate Sorcery for 2 points when its uses are gone.
  if (/^(?:innate sorcery|sorcery incarnate)$/i.test(name) && ch.features.some((f) => f.name === 'Sorcery Incarnate')) {
    const innate = ch.features.find((f) => /^innate sorcery$/i.test(f.name));
    buttons.push(
      <Button
        key="incarnate"
        kind="secondary"
        label={t('sorcerer.incarnate')}
        disabled={!canIncarnate(ch)}
        onPress={() => {
          const paid = payIncarnate(ch);
          const effect = paid && innate ? featureEffect(paid, innate) : undefined;
          if (!paid || !effect) return report([t('featureUse.noneLeft', { name: sorceryPoints(ch)?.name ?? name })]);
          save(startEffect(paid, effect));
          report([t('sorcerer.incarnated')]);
        }}
      />,
    );
  }
  // "Once per Long Rest, or restore it for 5 Sorcery Points."
  const restore = pointsToRestore(feature);
  if (restore) {
    const pool = sorceryPoints(ch);
    buttons.push(
      <Button
        key="restore"
        kind="secondary"
        label={t('sorcerer.restore', { points: restore })}
        disabled={!feature.uses?.used || !pool || usesLeft(pool) < restore}
        onPress={() => {
          const next = restoreWithPoints(ch, feature.id);
          if (!next) return;
          save(next);
          report([t('sorcerer.restored', { name, points: restore })]);
        }}
      />,
    );
  }
  // The Wild Magic surge: a d20 check, or straight to the table.
  if (/^wild magic surge$/i.test(name)) {
    buttons.push(<Button key="check" kind="secondary" label={t('sorcerer.surgeCheck')} onPress={() => report(surgeLines(t, ch, rollSurge(ch)))} />);
    buttons.push(<Button key="table" kind="secondary" label={t('sorcerer.surgeTable')} onPress={() => report(surgeLines(t, ch, rollSurge(ch, true)))} />);
  }
  // Dice of its own (Psionic Talent die, Bastion of Law's d8, Spellfire Burst).
  for (const d of sorcererDice(ch, feature)) {
    buttons.push(
      <Button
        key={`d-${d.label}`}
        kind="secondary"
        label={t(`sorcerer.dice.${d.label as 'ward'}`, { dice: d.dice })}
        disabled={d.talent !== undefined && !!talentDie(ch)?.gone}
        onPress={() => {
          // The tracked Psionic Talent die: a maximum shrinks it, a 1 grows it back.
          if (d.talent !== undefined) {
            const r = rollSorcererTalent(ch, d.talent);
            if (!r) return report([t('rogue.talentGone')]);
            save(r.character);
            return report([t('sorcerer.rolled', { name, dice: d.dice, total: r.total }), t(`rogue.talent.${r.change}`, { roll: r.roll, sides: r.sides })]);
          }
          try {
            report([t('sorcerer.rolled', { name, dice: d.dice, total: roll(d.dice).total })]);
          } catch {
            report([t('features.rollBad', { dice: d.dice })]);
          }
        }}
      />,
    );
  }
  // Actions with nothing to spend: the button says it was used.
  if (announcesUse(ch, feature)) {
    const extra = announceLine(ch, feature);
    buttons.push(<Button key="announce" label={t('turn.use')} onPress={() => report([t('featureUse.usedFree', { name }), ...(extra ? [t(`sorcerer.used.${extra.key as 'shadowWalk'}`, extra.params)] : [])])} />);
  }

  // Tamed Surge: pick a row of the surge table (not the last) instead of rolling; its dice are rolled.
  if (/^tamed surge$/i.test(name) && feature.uses) {
    const pick = TAMED_SURGE_ROWS[Math.min(row, TAMED_SURGE_ROWS.length) - 1];
    parts.push(<Stepper key="tamed-row" label={t('sorcerer.tamedRow')} value={row} min={1} max={TAMED_SURGE_ROWS.length} onChange={setRow} />);
    parts.push(<T key="tamed-text" kind="muted">{t('sorcerer.surgeRowRange', { from: pick.from, to: pick.to, text: pick.text })}</T>);
    buttons.push(
      <Button
        key="tamed"
        label={t('sorcerer.tamedUse')}
        disabled={usesLeft(feature) <= 0}
        onPress={() => {
          const next = spendTamedSurge(ch, feature, pick.index);
          if (!next) return report([t('featureUse.noneLeft', { name })]);
          save(next);
          const dice = surgeRowDice(pick.text);
          report([t('sorcerer.surgeRowRange', { from: pick.from, to: pick.to, text: pick.text }), ...(dice ? [t('sorcerer.rolled', { name, dice, total: roll(dice).total })] : [])]);
        }}
      />,
    );
  }

  // Sorcerous Versatility: the swap is made in the builder (Metamagic option or Sorcerer cantrip).
  if (/^sorcerous versatility$/i.test(name)) {
    buttons.push(<Button key="versatility" kind="secondary" label={t('sorcerer.versatilityButton')} onPress={() => router.push(`/character/build/${ch.id}?step=class` as Href)} />);
  }

  // Strength of the Grave: the save against 5 + the damage.
  if (/^strength of the grave$/i.test(name)) {
    const ability = graveAbility(feature);
    const ready = !feature.uses || usesLeft(feature) > 0;
    parts.push(<Stepper key="grave-dmg" label={t('sorcerer.damageTaken')} value={damage} min={0} max={500} onChange={setDamage} />);
    buttons.push(
      <Button
        key="grave"
        label={t('sorcerer.graveRoll', { dc: 5 + damage, ability: t(`abilities.${ability}`) })}
        disabled={!ready}
        onPress={() => {
          let total = 0;
          const lines = rollTest(t, t('sorcerer.graveSave'), savingThrow(ch, ability), (_n, sum) => {
            total = sum;
          });
          const r = strengthOfTheGrave(ch, feature, damage, total);
          save(r.character);
          report([...lines, r.success ? t('sorcerer.graveUp', { hp: r.hp }) : t('sorcerer.graveDown', { dc: r.dc })]);
        }}
      />,
    );
  }
  // Defile and Empower: Hit Point Dice rolled as extra damage (half the slot level, round up).
  if (/^defile and empower$/i.test(name)) {
    const most = Math.max(1, Math.min(defileDice(9), hitDiceAvailable(ch)));
    parts.push(<Stepper key="hd" label={t('sorcerer.hitDice')} value={Math.min(count, most)} min={1} max={most} onChange={setCount} />);
    buttons.push(
      <Button
        key="defile"
        label={t('sorcerer.defileRoll', { count: Math.min(count, most) })}
        disabled={hitDiceAvailable(ch) < 1}
        onPress={() => {
          const r = spendHitDiceForDamage(ch, Math.min(count, most));
          if (!r) return report([t('featureUse.noneLeft', { name: t('sorcerer.hitDice') })]);
          save(r.character);
          report([t('sorcerer.defileDone', { total: r.total, dice: r.dice.join(', ') })]);
        }}
      />,
    );
  }
  // Word of Power (Silverquill): Selfless Invocation's Psychic damage to you.
  if (isWordOfPower(feature)) {
    parts.push(<T key="wop" kind="muted">{t('sorcerer.info.wordOfPower')}</T>);
    parts.push(<Stepper key="wop-dmg" label={t('sorcerer.damageTaken')} value={damage} min={0} max={500} onChange={setDamage} />);
    buttons.push(<Button key="wop-b" label={t('sorcerer.selfless', { amount: damage })} onPress={() => apply(takeDamage(ch, damage), [t('sorcerer.selflessDone', { amount: damage })])} />);
  }
  // Ancient Companion (Lorehold): bind one of the spirits as a companion.
  if (/^ancient companion$/i.test(name)) {
    const spirits = loreholdSpirits(ch);
    parts.push(<T key="lore" kind="muted">{t('sorcerer.info.lorehold')}</T>);
    for (const s of spirits) {
      buttons.push(
        <Button
          key={s}
          kind="secondary"
          label={t(`companions.spirit.${s}`)}
          onPress={() => {
            // Binding a new spirit ends the old one.
            const rest = { ...ch, companions: (ch.companions ?? []).filter((x) => !(x.kind === 'spirit' && /^lorehold-/.test(x.spirit ?? ''))) };
            save(addCompanion(rest, { id: newId(), name: t(`companions.spirit.${s}`), kind: 'spirit', spirit: s }, {}));
            report([t('companions.summoned', { name: t(`companions.spirit.${s}`) })]);
          }}
        />,
      );
    }
  }
  if (!parts.length && !buttons.length) return null;
  return (
    <View style={{ gap: Space.xs }}>
      {parts}
      {buttons.length ? <Row style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>{buttons}</Row> : null}
    </View>
  );
}

// ---- The cast panel: Metamagic, Wild Magic and the subclass hooks ----

export interface SorcererCast {
  picks: MetamagicId[];
  setPicks: (p: MetamagicId[]) => void;
  transmute?: DamageType;
  setTransmute: (d: DamageType | undefined) => void;
  surge: boolean;
  setSurge: (v: boolean) => void;
  apotheosis: boolean;
  setApotheosis: (v: boolean) => void;
  /** The level the spell works at (Twinned, 2024: one higher). */
  level: number;
  /** No Verbal or Somatic, no plain Material (Subtle Spell, a Psionic Sorcery cast). */
  subtle: boolean;
  /** Points the options cost. */
  cost: number;
  affordable: boolean;
}

/** Metamagic and surge state for one spell's cast panel. */
export function useSorcererCast(ch: Character, spell: Spell, way: CastWay | undefined, wayLevel: number): SorcererCast {
  const [picks, setPicks] = useState<MetamagicId[]>([]);
  const [transmute, setTransmute] = useState<DamageType | undefined>(undefined);
  const [surge, setSurge] = useState(true);
  const [apotheosis, setApotheosis] = useState(true);
  const known = knownMetamagic(ch);
  const twinned = picks.includes('twinned') && !known.find((m) => m.id === 'twinned')?.legacy;
  const free = apotheosis && apotheosisReady(ch) ? mostExpensive(ch, picks, wayLevel) : undefined;
  const cost = metamagicTotal(ch, picks, wayLevel, free);
  const pool = sorceryPoints(ch);
  return {
    picks,
    setPicks,
    transmute,
    setTransmute,
    surge,
    setSurge,
    apotheosis,
    setApotheosis,
    level: twinned && spell.level > 0 ? twinnedLevel(wayLevel) : wayLevel,
    subtle: picks.includes('subtle') || (way?.kind === 'free' && way.points !== undefined),
    cost,
    affordable: cost === 0 || (!!pool && usesLeft(pool) >= cost),
  };
}

function mostExpensive(ch: Character, picks: MetamagicId[], level: number): MetamagicId | undefined {
  const known = knownMetamagic(ch);
  let best: MetamagicId | undefined;
  let most = -1;
  for (const p of picks) {
    const m = known.find((x) => x.id === p);
    const c = m ? metamagicCost(m, level) : 0;
    if (c > most) {
      most = c;
      best = p;
    }
  }
  return best;
}

/** The Metamagic chips and the surge switch, shown above the Cast button. */
export function SorcererCastPanel({ ctx, spell, sorc, numbers, withSlot }: { ctx: SheetContext; spell: Spell; sorc: SorcererCast; numbers: SpellNumbers[]; withSlot: boolean }) {
  const { ch, t } = ctx;
  const known = knownMetamagic(ch);
  const damageType = numbers.find((n) => n.kind === 'damage')?.type;
  const wild = wildMagic(ch);
  const sorcererSpell = /^sorcerer/.test(spell.classId ?? 'sorcerer');
  // A multiclass caster: this Sorcerer spell's own DC and attack (Innate Sorcery counts only here).
  const own = sorcererSpellNumbers(ch, spell);
  const ownLine = own ? <T kind="muted">{t(own.advantage ? 'sorcerer.spellNumbersInnate' : 'sorcerer.spellNumbers', { dc: own.dc, attack: formatModifier(own.attack) })}</T> : null;
  if (!known.length && !(wild && withSlot && sorcererSpell && spell.level > 0)) return ownLine;
  const toggle = (id: MetamagicId) => {
    const next = sorc.picks.includes(id) ? sorc.picks.filter((x) => x !== id) : [...sorc.picks, id];
    // Over the limit: the newest counted option takes the place of the older one.
    const fits = metamagicAllowed(ch, next) ? next : [...sorc.picks.filter((x) => stacksFreely(x)), id];
    sorc.setPicks(metamagicAllowed(ch, fits) ? fits : [id]);
    if (id === 'transmuted' && !next.includes('transmuted')) sorc.setTransmute(undefined);
  };
  const range = sorc.picks.includes('distant') ? distantRange(spell.range) : undefined;
  const duration = sorc.picks.includes('extended') ? extendedDuration(spell.duration) : undefined;
  return (
    <View style={{ gap: Space.xs }}>
      {ownLine}
      {known.length ? (
        <>
          <T kind="label">{t('sorcerer.metamagic', { limit: metamagicLimit(ch), left: (() => { const p = sorceryPoints(ch); return p ? usesLeft(p) : 0; })() })}</T>
          <Row style={{ flexWrap: 'wrap' }}>
            {known.map((m) => {
              const problem = metamagicProblem(m.id, spell, damageType, m.legacy);
              const label = t(`sorcerer.meta.${m.id}`);
              const press = () => {
                if (!problem || sorc.picks.includes(m.id)) return toggle(m.id);
                ctx.report([t(`sorcerer.metaProblem.${problem}`, { name: label })]);
                // The 2014 target rule is read from the spell's text: a warning, the pick still goes on.
                if (problem === 'twinned2014') toggle(m.id);
              };
              return <Chip key={m.id} label={t('sorcerer.metaChip', { name: label, cost: metamagicCost(m, sorc.level) })} selected={sorc.picks.includes(m.id)} onPress={press} />;
            })}
          </Row>
          {sorc.picks.includes('transmuted') && damageType ? (
            <Row style={{ flexWrap: 'wrap' }}>
              {TRANSMUTE_TYPES.filter((x) => x !== damageType).map((x) => (
                <Chip key={x} label={t(`damageTypes.${x}`)} selected={sorc.transmute === x} onPress={() => sorc.setTransmute(sorc.transmute === x ? undefined : x)} />
              ))}
            </Row>
          ) : null}
          {apotheosisReady(ch) && sorc.picks.length ? <SwitchRow label={t('sorcerer.apotheosis')} value={sorc.apotheosis} onChange={sorc.setApotheosis} /> : null}
          {range ? <T kind="muted">{t('sorcerer.distantRange', { range })}</T> : null}
          {duration ? <T kind="muted">{t('sorcerer.extendedDuration', { duration })}</T> : null}
          {sorc.picks.length ? <T kind={sorc.affordable ? 'muted' : undefined}>{t(sorc.affordable ? 'sorcerer.metaPay' : 'sorcerer.metaShort', { cost: sorc.cost })}</T> : null}
        </>
      ) : null}
      {wild === '2024' && withSlot && sorcererSpell && spell.level > 0 ? <SwitchRow label={t('sorcerer.surgeSwitch')} value={sorc.surge} onChange={sorc.setSurge} /> : null}
      {wild === '2014' && spell.level > 0 && sorcererSpell ? <SwitchRow label={t('sorcerer.surgeSwitch2014')} value={sorc.surge} onChange={sorc.setSurge} /> : null}
    </View>
  );
}

/** Pay the Metamagic before casting. Undefined when the points aren't there. */
export function payForCast(ch: Character, sorc: SorcererCast, wayLevel: number): Character | undefined {
  const free = sorc.apotheosis && apotheosisReady(ch) ? mostExpensive(ch, sorc.picks, wayLevel) : undefined;
  return payMetamagic(ch, sorc.picks, wayLevel, free)?.character;
}

/**
 * After the numbers are rolled: the Metamagic reminders and rerolls, Tides of Chaos and the surge,
 * and subclass hooks (Nourishing Fire, Power of the Chosen, Spell Bombardment, Corrupted Caster is in the slot card).
 */
export function afterSorcererCast(
  ctx: SheetContext,
  next: Character,
  spell: Spell,
  sorc: SorcererCast,
  o: { withSlot: boolean; level: number; damage?: { dice: number[]; sides: number }[]; damageType?: DamageType },
): { character: Character; lines: string[] } {
  const { t, rules } = ctx;
  const lines: string[] = [];
  let character = next;
  const name = (id: MetamagicId) => t(`sorcerer.meta.${id}`);
  if (sorc.picks.length) lines.push(t('sorcerer.metaUsed', { names: sorc.picks.map(name).join(', '), cost: sorc.cost }));
  for (const id of sorc.picks) {
    if (id === 'empowered' && o.damage?.length) {
      let left = empoweredCount(character);
      for (const d of o.damage) {
        if (left < 1) break;
        const r = empoweredReroll(d.dice, d.sides, left);
        left -= r.rerolled;
        if (r.rerolled) lines.push(t('sorcerer.empowered', { count: r.rerolled, dice: r.dice.join(', '), gain: r.gain >= 0 ? `+${r.gain}` : String(r.gain) }));
      }
    } else if (id === 'transmuted' && sorc.transmute) lines.push(t('sorcerer.transmuted', { type: t(`damageTypes.${sorc.transmute}`) }));
    else if (id === 'distant') lines.push(t('sorcerer.distantRange', { range: distantRange(spell.range) ?? '' }));
    else if (id === 'extended') lines.push(t('sorcerer.extendedDuration', { duration: extendedDuration(spell.duration) ?? '' }));
    else if (id === 'twinned') lines.push(t('sorcerer.metaNote.twinned', { level: o.level }));
    else if (id === 'careful') lines.push(t('sorcerer.metaNote.careful', { count: Math.max(1, Math.floor((character.abilities.cha - 10) / 2)) }));
    else lines.push(t(`sorcerer.metaNote.${id as 'quickened'}`));
  }
  // Tides of Chaos comes back on a slot cast (and surges); otherwise the optional d20 check.
  const sorcererSpell = /^sorcerer/.test(spell.classId ?? 'sorcerer');
  const tides = tidesAfterCast(character, spell, o.withSlot);
  if (tides) {
    character = tides.character;
    lines.push(...surgeLines(t, character, tides.surge));
  } else if (sorc.surge && sorcererSpell && spell.level > 0 && ((wildMagic(character) === '2024' && o.withSlot) || wildMagic(character) === '2014')) {
    lines.push(...surgeLines(t, character, rollSurge(character)));
  }
  // Subclass hooks after a cast.
  const first = o.damage?.[0];
  for (const h of afterCastHooks(character, spell, { slotLevel: o.level, withSlot: o.withSlot, damageType: sorc.transmute ?? o.damageType, damage: first })) {
    if (h.heal) {
      character = heal(character, h.amount, rules).character;
      lines.push(t(`sorcerer.hook.${h.key}`, { amount: h.amount }));
    } else lines.push(t(`sorcerer.hook.${h.key}`, { amount: h.amount, die: first ? `d${first.sides}` : '' }));
  }
  return { character, lines };
}

/** Corrupted Caster (UA Defiled): the Temporary HP when points become a slot. */
export function corruptedCasterAfterSlot(t: TFn, ch: Character, level: number): { character: Character; line?: string } {
  const temp = corruptedCasterTemp(ch, level);
  if (temp === undefined) return { character: ch };
  return { character: temp > ch.hp.temp ? setTempHp(ch, temp).character : ch, line: t('sorcerer.corruptedTemp', { amount: temp }) };
}
