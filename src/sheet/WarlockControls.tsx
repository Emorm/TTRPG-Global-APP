import { View } from 'react-native';

import {
  addCompanion,
  canUseGiftOfProtectors,
  changeExhaustion,
  featureEffect,
  feyStepOptions,
  hasBewitchingMagic,
  heal,
  healCompanion,
  hitDiceAvailable,
  hitDicePools,
  hasLifedrinkerHeal,
  huskRevive,
  isPactRite,
  isSearingVengeance,
  lockUses,
  newId,
  pactRite,
  pactSlotsAvailable,
  roll,
  rollDie,
  searingVengeanceHeal,
  setPactSlotsUsed,
  spellSaveDC,
  spendHitDie,
  spendUses,
  startEffect,
  performPactRite,
  usesLeft,
  type Feature,
  type VitalsEvent,
} from '@/rules';
import { Button, Row, T } from '@/ui/kit';
import { Space } from '@/ui/theme';

import type { SheetContext } from './context';

/**
 * Warlock buttons a plain Use can't do: the Magical Cunning / Eldritch Master rite (Pact slots back,
 * with Celestial Resilience's Temporary HP), Lifedrinker's Hit Point Die and Searing Vengeance's
 * healing, Gift of the Protectors and the Husks (back from 0 HP), the Steps of the Fey riders, Bewitching
 * Magic's free Misty Step, the Accursed Specter and Vestige Recovery. Renders nothing for other features.
 */
export function WarlockControls({ ctx, feature }: { ctx: SheetContext; feature: Feature }) {
  const { ch, t, save, report, apply, rules } = ctx;

  if (isPactRite(feature)) {
    const rite = pactRite(ch, feature);
    const left = feature.uses ? feature.uses.max - feature.uses.used : 0;
    const perform = () => {
      const r = performPactRite(ch, feature.id);
      if (!r) return report([t('warlock.riteNone')]);
      save(r.character);
      report([
        t('warlock.riteDone', { name: feature.name, count: r.regained }),
        ...(r.tempHp !== undefined ? [t('warlock.riteTemp', { name: 'Celestial Resilience', hp: r.tempHp, allies: r.alliesTempHp ?? 0 })] : []),
        ...r.restored.map((name) => t('warlock.riteRestored', { name })),
      ]);
    };
    return (
      <View style={{ gap: Space.xs }}>
        {rite?.all ? <T kind="muted">{t('warlock.riteAll')}</T> : null}
        {rite && rite.regain === 0 ? <T kind="muted">{t('warlock.riteNone')}</T> : null}
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button label={t('warlock.rite', { count: rite?.regain ?? 0 })} disabled={!rite || rite.regain < 1 || left < 1} onPress={perform} />
        </Row>
      </View>
    );
  }

  if (hasLifedrinkerHeal(feature)) {
    const drink = () => {
      const pool = hitDicePools(ch).find((p) => p.spent < p.count);
      if (!pool) return report([t('warlock.noHitDice')]);
      const die = rollDie(pool.die);
      const r = spendHitDie(ch, die, rules, pool.die);
      if (!r) return report([t('warlock.noHitDice')]);
      apply(r, [t('warlock.lifedrinkerDone', { name: feature.name, roll: die })]);
    };
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={t('warlock.lifedrinkerHeal')} disabled={hitDiceAvailable(ch) < 1} onPress={drink} />
      </Row>
    );
  }

  const husk = huskRevive(ch, feature);
  if (husk) {
    const back = () => {
      const spent = spendUses(ch, feature.id, 1);
      if (!spent) return;
      const healed = heal(spent, husk.hp, rules);
      const events: VitalsEvent[] = [...healed.events];
      let next = healed.character;
      // The feature's own Exhaustion level (the Ocean Abyss revive rule already gives one).
      if (!rules.exhaustionOnRevive) {
        const tired = changeExhaustion(next, 1);
        next = tired.character;
        events.push(...tired.events);
      }
      const lines = [t('warlock.huskBack', { name: feature.name, hp: husk.hp })];
      if (husk.lockDice) {
        const rests = roll(husk.lockDice).total;
        next = lockUses(next, feature.id, rests);
        lines.push(t('features.restLocked', { name: feature.name, count: rests }));
      }
      apply({ character: next, events }, lines);
    };
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={t('warlock.huskButton', { hp: husk.hp })} disabled={ch.hp.current > 0 || usesLeft(feature) < 1} onPress={back} />
      </Row>
    );
  }

  if (/(?:^|: )gift of the protectors$/i.test(feature.name) && feature.uses) {
    const save1 = () => {
      const spent = spendUses(ch, feature.id, 1);
      if (spent) apply(heal(spent, 1, rules), [t('warlock.giftDone', { name: feature.name })]);
    };
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={t('warlock.giftButton')} disabled={!canUseGiftOfProtectors(ch, feature)} onPress={save1} />
      </Row>
    );
  }

  if (/^steps of the fey$/i.test(feature.name)) {
    const steps = feyStepOptions(ch);
    const dc = spellSaveDC(ch) ?? 0;
    const disappear = () => {
      const e = featureEffect(ch, { ...feature, id: `${feature.id}-disappearing`, name: 'Steps of the Fey: Disappearing Step' });
      if (e) save(startEffect(ch, e));
      report([t('warlock.feyDisappearing')]);
    };
    const dread = () => {
      const r = roll('2d10');
      report([t('warlock.feyDreadful', { dc, total: r.total })]);
    };
    return (
      <Row style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        {steps.includes('taunting') ? <Button kind="secondary" label={t('warlock.feyTauntingButton')} onPress={() => report([t('warlock.feyTaunting', { dc })])} /> : null}
        {steps.includes('disappearing') ? <Button kind="secondary" label={t('warlock.feyDisappearingButton')} onPress={disappear} /> : null}
        {steps.includes('dreadful') ? <Button kind="secondary" label={t('warlock.feyDreadfulButton')} onPress={dread} /> : null}
      </Row>
    );
  }

  if (/^bewitching magic$/i.test(feature.name) && hasBewitchingMagic(ch)) {
    const known = ch.spells.some((x) => (x.spellId ?? x.id) === 'misty-step');
    const steps = feyStepOptions(ch);
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button
          kind="secondary"
          label={t('warlock.bewitchingButton')}
          onPress={() => report([t('warlock.bewitchingDone'), ...(steps.length ? [t('warlock.bewitchingSteps')] : []), ...(known ? [] : [t('warlock.bewitchingUnknown')])])}
        />
      </Row>
    );
  }

  if (/^accursed specter$/i.test(feature.name) && feature.uses) {
    const raise = () => {
      const spent = spendUses(ch, feature.id, 1);
      if (!spent) return;
      save(addCompanion(spent, { id: newId(), name: 'Specter', kind: 'patron', patronCreature: 'specter' }, {}));
      report([t('warlock.specterDone')]);
    };
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={t('warlock.specterButton')} disabled={usesLeft(feature) < 1} onPress={raise} />
      </Row>
    );
  }

  if (/^vestige recovery$/i.test(feature.name) && feature.uses) {
    const vestige = (ch.companions ?? []).find((x) => x.kind === 'patron' && (x.patronCreature ?? 'vestige') === 'vestige');
    const recover = () => {
      if (!vestige) return;
      const spent = spendUses(ch, feature.id, 1);
      if (!spent) return;
      const paid = setPactSlotsUsed(spent, (spent.pactSlotsUsed ?? 0) + 1);
      save(healCompanion(paid, vestige.id, vestige.hp.max));
      report([t('warlock.vestigeRecovered', { name: vestige.name })]);
    };
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={t('warlock.vestigeButton')} disabled={!vestige || usesLeft(feature) < 1 || pactSlotsAvailable(ch) < 1} onPress={recover} />
      </Row>
    );
  }

  if (isSearingVengeance(feature)) {
    const hp = searingVengeanceHeal(ch);
    return (
      <Row style={{ justifyContent: 'flex-end' }}>
        <Button kind="secondary" label={t('warlock.searingHeal', { hp })} disabled={ch.hp.current > 0} onPress={() => apply(heal(ch, hp, rules), [t('warlock.searingDone', { name: feature.name, hp })])} />
      </Row>
    );
  }
  return null;
}
