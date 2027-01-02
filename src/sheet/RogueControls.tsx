import { useState } from 'react';
import { View } from 'react-native';

import {
  absorbSpell,
  borrowedSkill,
  borrowedSkillEffect,
  borrowedTool,
  borrowedToolEffect,
  shuntDamage,
  takeDamage,
  toolEntries,
  chargeSaved,
  currentSpeed,
  endEffect,
  enhancementEffect,
  ghostWalkWithTrinket,
  initiativeTest,
  isActive,
  psionicDie,
  psionicRegainUsed,
  regainNamed,
  regainPsionic,
  regainRendMind,
  regainWithTalent,
  replenishTalent,
  rogueButtons,
  roll,
  rollDie,
  rollPsionicDie,
  rollTalent,
  secondTurnInitiative,
  setTrinkets,
  shrinkTalent,
  skillCheck,
  SKILL_LIST,
  spendGold,
  spendNamed,
  spendPsionic,
  startEffect,
  talentDie,
  toggleCunning,
  trinkets,
  wailsWithTrinket,
  type CunningKey,
  type CunningLine,
  type CunningOption,
  type EnhancementPick,
  type Feature,
  type RogueButton,
  type Skill,
} from '@/rules';
import { useLibrary } from '@/builder/useLibrary';
import { confirmThen } from '@/ui/alert';
import { Button, Chip, Row, Stepper, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import { rollTest, type SheetContext } from './context';

const small = { minHeight: 36, paddingHorizontal: Space.sm };

/** "Poison −1d6 · CON DC 15", for chips and lists. */
export function cunningLabel(t: SheetContext['t'], o: CunningOption): string {
  return [`${t(`rogue.cs.${o.key}`)} −${o.cost}d6`, o.save && o.dc ? t('rogue.saveDc', { ability: t(`abilities.${o.save}`), dc: o.dc }) : '', o.missingKit ? t('rogue.noKit') : ''].filter(Boolean).join(' · ');
}

/** The report lines of a Cunning Strike used on a hit. */
export function cunningLines(t: SheetContext['t'], lines: CunningLine[]): string[] {
  return lines.flatMap((l) => [
    t('rogue.csUsed', { name: t(`rogue.cs.${l.key}`), effect: t(`rogue.csEffect.${l.key}`) }),
    ...(l.save && l.dc ? [t('rogue.csSave', { name: t(`rogue.cs.${l.key}`), ability: t(`abilities.${l.save}`), dc: l.dc })] : []),
    ...(l.roll ? [t(l.roll.what === 'envenom' ? 'rogue.envenom' : 'rogue.parryRoll', { total: l.roll.total, dice: l.roll.dice })] : []),
    ...(l.versatile ? [t('rogue.versatile')] : []),
  ]);
}

/**
 * Cunning Strike on an attack row: the options, picked before rolling damage with Sneak Attack (one,
 * two with Improved Cunning Strike). Options that cost more dice than the Sneak Attack has are off.
 */
export function CunningStrikeChips({ ctx, options, max, dice, picks, onChange }: { ctx: SheetContext; options: CunningOption[]; max: number; dice: number; picks: CunningKey[]; onChange: (next: CunningKey[]) => void }) {
  const { t } = ctx;
  if (!options.length) return null;
  const spent = options.filter((o) => picks.includes(o.key)).reduce((n, o) => n + o.cost, 0);
  return (
    <View style={{ gap: Space.xs }}>
      <T kind="label">{t('rogue.cunningStrike', { count: max })}</T>
      <Row style={{ flexWrap: 'wrap', gap: Space.xs }}>
        {options.map((o) => {
          const on = picks.includes(o.key);
          return (
            <Chip
              key={o.key}
              label={cunningLabel(t, o)}
              selected={on}
              disabled={!on && o.cost > dice - (picks.length >= max ? spent - (options.find((x) => x.key === picks[0])?.cost ?? 0) : spent)}
              onPress={() => onChange(toggleCunning(picks, o.key, max))}
            />
          );
        })}
      </Row>
    </View>
  );
}

/**
 * Rogue buttons a plain Use can't do: Cunning Action, the checks a feature calls for, jump distances,
 * Thief's Reflexes, Psionic dice spent only on a success, the Psionic Talent die, soul trinkets,
 * borrowed proficiencies, Empower Sneak Attack and the like (see rogue.ts rogueButtons).
 */
export function RogueControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t } = ctx;
  const buttons = rogueButtons(ch, feature, currentSpeed(ch));
  if (!buttons.length) return null;
  return (
    <View style={{ gap: Space.xs }}>
      {buttons.map((b, i) => (
        <RogueButtonView key={`${b.kind}:${i}`} ctx={ctx} feature={feature} b={b} t={t} />
      ))}
    </View>
  );
}

function RogueButtonView({ ctx, feature, b, t }: { ctx: SheetContext; feature: Feature; b: RogueButton; t: SheetContext['t'] }) {
  const { ch, save, report, apply } = ctx;
  const [level, setLevel] = useState(1);
  const [feet, setFeet] = useState(5);
  const lib = useLibrary();
  const check = (skill: Skill, label: string, minD20?: number) => {
    const info = skillCheck(ch, skill);
    report(rollTest(t, t('rogue.check', { name: label, skill: t(`skills.${skill}`) }), minD20 && (info.minD20 ?? 0) < minD20 ? { ...info, minD20 } : info));
  };
  // Spend a Psionic Energy die only if the roll did it (Psi-Bolstered Knack, Homing Strikes).
  const tryDie = (key: 'knack' | 'homing') => {
    const r = rollPsionicDie(ch);
    if (r === undefined) return report([t('featureUse.noneLeft', { name: t(`rogue.button.${key}`) })]);
    report([t('rogue.psionicRolled', { name: t(`rogue.button.${key}`), roll: r, die: psionicDie(ch) ?? '' })]);
    confirmThen(t(`rogue.button.${key}`), t('rogue.psionicAsk', { roll: r }), t('rogue.psionicSpend'), t('common.cancel'), () => {
      const next = spendPsionic(ch);
      if (next) save(next);
    }, false);
  };
  const done = (next: ReturnType<typeof spendPsionic>, line: string, none: string) => {
    if (!next) return report([none]);
    save(next);
    report([line]);
  };

  switch (b.kind) {
    case 'skill':
      return <Button kind="secondary" label={t(`rogue.button.${b.key as 'hide'}`)} onPress={() => check(b.skill, t(`rogue.button.${b.key as 'hide'}`), b.minD20)} style={small} />;
    case 'report':
      return <Button kind="secondary" label={t(`rogue.button.${b.key}`)} onPress={() => report([t(`rogue.report.${b.key}`, b.values ?? {})])} style={small} />;
    case 'elusive':
      return <T kind="muted">{t(b.on ? 'rogue.elusiveOn' : 'rogue.elusiveOff')}</T>;
    case 'cunningList':
      return (
        <View style={{ gap: 2 }}>
          <T kind="muted">{t('rogue.cunningHint', { count: b.max })}</T>
          {b.options.map((o) => (
            <T key={o.key} kind="muted">{`• ${cunningLabel(t, o)}: ${t(`rogue.csEffect.${o.key}`)}`}</T>
          ))}
        </View>
      );
    case 'charge':
      return (
        <Button
          kind="secondary"
          label={t('rogue.button.charge')}
          onPress={() => {
            const r = rollDie(6);
            report([t(chargeSaved(r) ? 'rogue.chargeSaved' : 'rogue.chargeSpent', { roll: r })]);
          }}
          style={small}
        />
      );
    case 'gold':
      return <Button kind="secondary" label={t('rogue.button.gold', { amount: b.amount })} disabled={ch.currency.gp < b.amount} onPress={() => done(spendGold(ch, b.amount), t('rogue.goldSpent', { amount: b.amount, name: feature.name }), t('rogue.goldShort', { amount: b.amount }))} style={small} />;
    case 'secondTurn':
      return (
        <Button
          kind="secondary"
          label={t('rogue.button.secondTurn')}
          onPress={() => {
            let total = 0;
            const lines = rollTest(t, t('rogue.initiative'), initiativeTest(ch), (_n, sum) => {
              total = sum;
            });
            report([...lines, t('rogue.secondTurn', { first: total, second: secondTurnInitiative(total) })]);
          }}
          style={small}
        />
      );
    case 'psionicTry':
      return <Button kind="secondary" label={t(`rogue.button.${b.key}`)} onPress={() => tryDie(b.key)} style={small} />;
    case 'psionicTeleport':
      return (
        <Button
          kind="secondary"
          label={t('rogue.button.teleport')}
          onPress={() => {
            const r = rollPsionicDie(ch);
            const next = spendPsionic(ch);
            if (r === undefined || !next) return report([t('featureUse.noneLeft', { name: t('rogue.button.teleport') })]);
            save(next);
            report([t('rogue.teleported', { feet: r * b.per, roll: r })]);
          }}
          style={small}
        />
      );
    case 'psionicRegain':
      return <Button kind="secondary" label={t('rogue.button.psionicRegain')} disabled={psionicRegainUsed(ch)} onPress={() => done(regainPsionic(ch), t('rogue.psionicRegained'), t('rogue.nothingSpent'))} style={small} />;
    case 'rendRegain':
      return <Button kind="secondary" label={t('rogue.button.rendRegain')} disabled={!feature.uses?.used} onPress={() => done(regainRendMind(ch, feature), t('rogue.regained', { name: feature.name }), t('rogue.cantRegain', { name: feature.name }))} style={small} />;
    case 'talentRoll': {
      const d = talentDie(ch);
      return (
        <Row style={{ flexWrap: 'wrap' }}>
          <T kind="muted">{d?.gone ? t('rogue.talentGone') : t('rogue.talentDie', { sides: d?.sides ?? 0 })}</T>
          <Button
            kind="secondary"
            label={t('rogue.button.talentRoll', { sides: d?.sides ?? 0 })}
            disabled={!d || d.gone}
            onPress={() => {
              const r = rollTalent(ch);
              if (!r) return report([t('rogue.talentGone')]);
              save(r.character);
              report([t(`rogue.talent.${r.change}`, { roll: r.roll, sides: r.sides })]);
            }}
            style={small}
          />
        </Row>
      );
    }
    case 'talentShrink':
      return (
        <Button
          kind="secondary"
          label={t(`rogue.button.talent_${b.key}`, { feet: b.feet ?? 0 })}
          disabled={!talentDie(ch) || talentDie(ch)!.gone}
          onPress={() => done(shrinkTalent(ch), t(`rogue.talentShrunk_${b.key}`, { feet: b.feet ?? 0 }), t('rogue.talentGone'))}
          style={small}
        />
      );
    case 'talentReset':
      return <Button kind="secondary" label={t('rogue.button.talentReset', { sides: talentDie(ch)?.start ?? 0 })} disabled={!feature.uses || feature.uses.used >= feature.uses.max} onPress={() => done(replenishTalent(ch, feature), t('rogue.talentReset', { sides: talentDie(ch)?.start ?? 0 }), t('featureUse.noneLeft', { name: feature.name }))} style={small} />;
    case 'talentRegain':
      return <Button kind="secondary" label={t('rogue.button.talentRegain')} disabled={!feature.uses?.used} onPress={() => done(regainWithTalent(ch, feature), t('rogue.regained', { name: feature.name }), t('rogue.cantRegain', { name: feature.name }))} style={small} />;
    case 'trinkets': {
      const n = trinkets(ch);
      return (
        <View style={{ gap: Space.xs }}>
          <Stepper label={t('rogue.trinkets', { max: b.max })} value={n} min={0} max={b.max} onChange={(v) => save(setTrinkets(ch, v))} />
          <Row style={{ flexWrap: 'wrap' }}>
            <Button
              kind="secondary"
              label={t('rogue.button.trinketWails')}
              disabled={n < 1}
              onPress={() => {
                const r = wailsWithTrinket(ch);
                if (!r) return;
                save(r.character);
                const w = roll(r.dice);
                report([t('rogue.trinketWails', { total: w.total, dice: r.dice })]);
              }}
              style={small}
            />
            <Button kind="secondary" label={t('rogue.button.trinketGhost')} disabled={n < 1} onPress={() => done(ghostWalkWithTrinket(ch), t('rogue.regained', { name: 'Ghost Walk' }), t('rogue.cantRegain', { name: 'Ghost Walk' }))} style={small} />
          </Row>
          {n > 0 ? <T kind="muted">{t('rogue.trinketsOn')}</T> : null}
        </View>
      );
    }
    case 'wailsBoth': {
      const wails = ch.features.find((f) => f.name === 'Wails from the Grave');
      return (
        <Button
          kind="secondary"
          label={t('rogue.button.wailsBoth')}
          disabled={!wails?.roll || !wails.uses || wails.uses.used >= wails.uses.max}
          onPress={() => {
            const next = wails && spendNamed(ch, wails.name);
            if (!next || !wails?.roll) return report([t('featureUse.noneLeft', { name: wails?.name ?? feature.name })]);
            save(next);
            report([t('rogue.wailsBoth', { first: roll(wails.roll.dice).total, second: roll(wails.roll.dice).total, dice: wails.roll.dice })]);
          }}
          style={small}
        />
      );
    }
    case 'borrowSkill': {
      const picked = borrowedSkill(ch, feature);
      const pickedTool = borrowedTool(ch, feature);
      const toolDefs = Object.values(lib.items).filter((d) => d.category === 'tool' && (d.source === 'srd' || !d.source.endsWith('2014')));
      const own = toolEntries({ ...ch, effects: undefined }, toolDefs).map((x) => x.name.toLowerCase());
      const tools = toolDefs.map((d) => d.name).filter((n) => n === pickedTool || !own.some((o) => o.includes(n.toLowerCase()))).sort();
      return (
        <View style={{ gap: Space.xs }}>
          <T kind="muted">{t('rogue.borrowHint')}</T>
          <Row style={{ flexWrap: 'wrap', gap: Space.xs }}>
            {SKILL_LIST.filter((s) => !ch.skills[s] || s === picked).map((s) => (
              <Chip
                key={s}
                label={t(`skills.${s}`)}
                selected={picked === s}
                onPress={() => {
                  if (picked === s) return save(endEffect(ch, `feature:${feature.id}`));
                  save(startEffect(ch, borrowedSkillEffect(feature, s)));
                  report([t('rogue.borrowed', { name: feature.name, skill: t(`skills.${s}`) })]);
                }}
              />
            ))}
          </Row>
          {/* Or a tool: it counts as trained on the Tools card while the pick stands. */}
          <T kind="label">{t('rogue.borrowTool')}</T>
          <Row style={{ flexWrap: 'wrap', gap: Space.xs }}>
            {tools.map((name) => (
              <Chip
                key={name}
                label={name}
                selected={pickedTool === name}
                onPress={() => {
                  if (pickedTool === name) return save(endEffect(ch, `feature:${feature.id}`));
                  save(startEffect(ch, borrowedToolEffect(feature, name)));
                  report([t('rogue.borrowed', { name: feature.name, skill: name })]);
                }}
              />
            ))}
          </Row>
        </View>
      );
    }
    case 'shunt':
      return (
        <View style={{ gap: Space.xs }}>
          <Stepper label={t('rogue.shuntFeet')} value={feet} min={5} max={60} onChange={(v) => setFeet(Math.round(v / 5) * 5 || 5)} />
          <Button kind="secondary" label={t('rogue.button.shunt', { damage: shuntDamage(feet) })} onPress={() => apply(takeDamage(ch, shuntDamage(feet)), [t('rogue.shunted', { damage: shuntDamage(feet), feet })])} style={small} />
        </View>
      );
    case 'enhancement': {
      const on = (ch.effects ?? []).find((e) => e.id === `feature:${feature.id}`)?.options?.[0];
      return (
        <Row style={{ flexWrap: 'wrap', gap: Space.xs }}>
          {(['telepathy', 'speed', 'hp'] as EnhancementPick[]).map((k) => (
            <Chip
              key={k}
              label={t(`rogue.enhance.${k}`)}
              selected={on === k}
              onPress={() => {
                const base = isActive(ch, `feature:${feature.id}`) ? endEffect(ch, `feature:${feature.id}`) : ch;
                if (on === k) return save(base);
                save(startEffect(base, enhancementEffect(base, feature, k)));
                report([t('rogue.enhanced', { name: feature.name, pick: t(`rogue.enhance.${k}`) })]);
              }}
            />
          ))}
        </Row>
      );
    }
    case 'absorb':
      return (
        <View style={{ gap: Space.xs }}>
          <Stepper label={t('rogue.spellLevel')} value={level} min={1} max={9} onChange={setLevel} />
          <Button
            kind="secondary"
            label={t('rogue.button.absorb', { level })}
            disabled={!feature.uses || feature.uses.used >= feature.uses.max}
            onPress={() => {
              const next = absorbSpell(ch, feature, level);
              if (!next) return report([t('featureUse.noneLeft', { name: feature.name })]);
              save(next);
              report([t('rogue.absorbed', { level }), ...(b.dc ? [t('rogue.implosion', { dc: b.dc })] : [])]);
            }}
            style={small}
          />
        </View>
      );
    case 'spendOther':
      return <Button kind="secondary" label={t(`rogue.button.${b.key}`)} onPress={() => done(spendNamed(ch, b.owner), t('rogue.spentOther', { name: b.owner }), t('featureUse.noneLeft', { name: b.owner }))} style={small} />;
    case 'regainOther':
      return <Button kind="secondary" label={t(`rogue.button.${b.key}`)} onPress={() => done(regainNamed(ch, b.owner), t('rogue.regained', { name: b.owner }), t('rogue.cantRegain', { name: b.owner }))} style={small} />;
    default:
      return null;
  }
}
