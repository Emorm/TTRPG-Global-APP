/** The builder's step screens. All rules live in @/rules/builder; these only show and edit a Build. */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { randomName } from '@/content/names';
import { bookName } from '@/content/sources';
import type { Size } from '@/content/types';
import { useI18n } from '@/i18n';
import { abilityModifier, formatModifier, roll } from '@/rules';
import {
  addClass,
  assignStandardArray,
  canRaisePointBuy,
  characterLevel,
  pointBuySpent,
  MANUAL_MAX,
  optionalEnabled,
  optionalFeaturesOf,
  MANUAL_MIN,
  POINT_BUY_BUDGET,
  POINT_BUY_MIN,
  removeClass,
  rollAbilityScore,
  scoresValid,
  setAbilityMethod,
  setBackgroundBonus,
  setClassLevel,
  setHpRoll,
  setOptionalEnabled,
  setSourceEnabled,
  sourceEnabled,
  optionalTaken,
  setOptionalTaken,
  setStartingClass,
  setSubclass,
  STANDARD_ARRAY,
  stepOfChoice,
  baseClassId,
  higherLevelStart,
  rollHigherGold,
  subclassesOf,
  type BuildProblem,
  type Build,
  type Library,
  type Resolution,
} from '@/rules/builder';
import { ABILITIES, type Ability, type Skill } from '@/rules/types';
import { Button, Card, Chip, Field, MenuRow, Panel, RollInput, Row, Stepper, SwitchRow, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

import { noteText, sourceName } from './ChoiceCard';
import { FeatureList } from './FeatureList';
import { loc, locSummary, valueLabel } from './labels';
import { worldSuffix } from './TagLine';

export interface StepProps {
  build: Build;
  res: Resolution;
  lib: Library;
  update: (b: Build) => void;
  onChoice: (key: string, picks: string[]) => void;
}

const abilityList = (abilities: Ability[], t: ReturnType<typeof useI18n>['t']) => abilities.map((a) => t(`abilities.${a}`)).join(' / ');

// ---------------------------------------------------------------- Class

export function ClassStep({ build, res, lib, update, onChoice }: StepProps) {
  const { t, language } = useI18n();
  const c = useColors();
  const [picking, setPicking] = useState(false);
  const [adding, setAdding] = useState(false);
  const classes = Object.values(lib.classes)
    .filter((x) => sourceEnabled(build, x.source, lib) || build.classes.some((cl) => cl.classId === x.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  const level = characterLevel(build);

  if (!build.classes.length || picking) {
    return (
      <>
      <SourcesCard build={build} res={res} lib={lib} update={update} onChoice={onChoice} />
      <T kind="label">{t('builder.chooseClass')}</T>
      <SourceGroups
        items={classes}
        lib={lib}
        render={(cls) => (
          <MenuRow
            key={cls.id}
            label={loc(cls, language)}
            selected={build.classes[0]?.classId === cls.id}
            detail={`${locSummary(cls, language)}\n${t('builder.hitDie', { die: cls.hitDie })} · ${t('builder.primary', { abilities: abilityList(cls.primary, t) })}`}
            onPress={() => {
              update(setStartingClass(build, cls.id));
              setPicking(false);
            }}
          />
        )}
      />
      </>
    );
  }

  return (
    <>
      <SourcesCard build={build} res={res} lib={lib} update={update} onChoice={onChoice} />
      {build.classes.map((cl, index) => {
        const cls = lib.classes[cl.classId];
        if (!cls) return null;
        const others = level - cl.level;
        const mcProblem = res.problems.find((p): p is Extract<BuildProblem, { kind: 'multiclass' }> => p.kind === 'multiclass' && p.classId === cls.id);
        const subs = subclassesOf(lib, cls.id).filter((s) => sourceEnabled(build, s.source, lib) || cl.subclassId === s.id);
        return (
          <Card key={cls.id} title={`${loc(cls, language)} ${cl.level}`}>
            <Row>
              {index === 0 ? (
                <Button kind="secondary" label={t('builder.change')} onPress={() => setPicking(true)} />
              ) : (
                <Button kind="danger" label={t('builder.removeClass', { name: loc(cls, language) })} onPress={() => update(removeClass(build, cls.id))} />
              )}
            </Row>
            <Stepper label={t('builder.classLevel', { name: loc(cls, language) })} value={cl.level} min={1} max={20 - others} onChange={(v) => update(setClassLevel(build, cls.id, v))} />
            {mcProblem ? <T style={{ color: c.danger }}>{t('builder.multiclassNeeds', { abilities: abilityList(mcProblem.requires, t) })}</T> : null}

            <T kind="label">{t('builder.subclass')}</T>
            {cl.level >= cls.subclassLevel ? (
              <Row>
                {subs.map((s) => (
                  <Chip key={s.id} label={`${loc(s, language)}${worldSuffix(t, s, lib)}`} selected={cl.subclassId === s.id} onPress={() => update(setSubclass(build, cls.id, cl.subclassId === s.id ? undefined : s.id))} />
                ))}
              </Row>
            ) : (
              <T kind="muted">{t('builder.chooseSubclass', { level: cls.subclassLevel })}</T>
            )}
            {cl.subclassId && lib.subclasses[cl.subclassId] ? <T kind="muted">{locSummary(lib.subclasses[cl.subclassId], language)}</T> : null}

            <FeatureList
              features={res.features.filter((f) => f.classId === cls.id && f.key.startsWith(`c:${cls.id}/`))}
              choices={res.choices.filter((ch) => ch.key.startsWith(`c:${cls.id}/`))}
              lib={lib}
              onChange={onChoice}
            />
          </Card>
        );
      })}

      <OptionalFeaturesCard build={build} res={res} lib={lib} update={update} onChoice={onChoice} />
      <HitPointsCard build={build} res={res} lib={lib} update={update} onChoice={onChoice} />

      {level < 20 ? <Button kind="secondary" label={t('builder.addClass')} onPress={() => setAdding(true)} /> : null}
      <Panel visible={adding} title={t('builder.addClass')} onClose={() => setAdding(false)}>
        {classes
          // Not the same class twice, nor another version of it (Fighter and Fighter (2014)).
          .filter((cls) => !build.classes.some((x) => baseClassId(lib, x.classId) === baseClassId(lib, cls.id)))
          .map((cls) => {
            const req = cls.multiclass.requires;
            const ok = cls.multiclass.requireAny ? req.some((a) => res.abilities[a] >= 13) : req.every((a) => res.abilities[a] >= 13);
            return (
              <MenuRow
                key={cls.id}
                label={loc(cls, language)}
                detail={`${ok ? '' : '⚠ '}${t('builder.multiclassNeeds', { abilities: abilityList(req, t) })}`}
                onPress={() => {
                  update(addClass(build, cls.id));
                  setAdding(false);
                }}
              />
            );
          })}
      </Panel>
    </>
  );
}

/** A list split into one card per book, in the library's order (2024 first); 2014 books start folded. */
function SourceGroups<X extends { id: string; source: string }>({ items, lib, render }: { items: X[]; lib: Library; render: (x: X) => ReactNode }) {
  const { t } = useI18n();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const order = lib.packs.map((p) => p.id);
  const sources = [...new Set(items.map((x) => x.source))].sort((a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999));
  return (
    <>
      {sources.map((source) => {
        const list = items.filter((x) => x.source === source);
        const shown = open[source] ?? !/2014$/.test(source);
        const title = bookName(lib.packs, source, 'class');
        return (
          <Card key={source} title={`${title} · ${list.length}`}>
            {shown ? list.map(render) : null}
            <Button kind="secondary" label={shown ? t('builder.groupHide') : t('builder.groupShow', { count: list.length })} onPress={() => setOpen({ ...open, [source]: !shown })} />
          </Card>
        );
      })}
    </>
  );
}

/** Switch whole content sources (books) on or off for this character. */
function SourcesCard({ build, lib, update }: StepProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const appOff = lib.off ?? [];
  const packs = lib.packs.filter((p) => p.id !== 'srd' && !appOff.includes(p.id));
  const offCount = (build.disabledSources ?? []).filter((id) => !appOff.includes(id)).length;
  const size = (p: (typeof packs)[number]) => p.classes.length + p.subclasses.length + p.species.length + p.backgrounds.length + p.feats.length + p.spells.length + (p.optionalFeatures?.length ?? 0) + (p.items?.length ?? 0) + (p.beasts?.length ?? 0);
  return (
    <Card title={offCount ? `${t('builder.sources.title')} · −${offCount}` : t('builder.sources.title')}>
      <Button
        kind="secondary"
        label={open ? t('builder.sources.hide') : t('builder.sources.show', { on: packs.filter((p) => sourceEnabled(build, p.id)).length, total: packs.length })}
        onPress={() => setOpen(!open)}
      />
      {open ? (
        <>
          <T kind="muted">{t('builder.sources.hint')}</T>
          <T kind="muted">✓ {t('builder.sources.core')}</T>
          {appOff.length ? <T kind="muted">{t('builder.sources.appOff', { count: appOff.length })}</T> : null}
          {packs.map((p) => (
            <View key={p.id} style={{ gap: Space.xs }}>
              <SwitchRow label={p.name} value={sourceEnabled(build, p.id)} onChange={(v) => update(setSourceEnabled(build, p.id, v))} />
              <T kind="muted">{t('builder.sources.counts', { count: size(p) })}</T>
            </View>
          ))}
        </>
      ) : null}
    </Card>
  );
}

/** Every warning of the build, in words. */
export function warningText(w: Resolution['warnings'][number], lib: Library, t: ReturnType<typeof useI18n>['t'], language: ReturnType<typeof useI18n>['language']): string {
  if (w.kind === 'sourceOff') {
    const item = w.what === 'class' ? lib.classes[w.id] : w.what === 'subclass' ? lib.subclasses[w.id] : w.what === 'species' ? lib.species[w.id] : lib.backgrounds[w.id];
    return t('builder.warnings.sourceOff', { name: item ? loc(item, language) : w.id, source: sourceName(lib, w.source) });
  }
  const named = lib.spells[w.value] ?? lib.feats[w.value];
  return t('builder.warnings.choice', { value: named ? loc(named, language) : w.value, note: noteText(w.note, lib, t) });
}

/** D&D Beyond-style "Optional features": one switch for the character, then each feature can be declined. */
function OptionalFeaturesCard({ build, lib, update }: StepProps) {
  const { t, language } = useI18n();
  const groups = build.classes
    .map((cl) => ({ cl, cls: lib.classes[cl.classId], list: optionalFeaturesOf(lib, cl.classId, cl.subclassId).filter((f) => !f.partOf) }))
    .filter((g) => g.cls);
  if (!groups.length) return null;
  const on = optionalEnabled(build);
  return (
    <Card title={t('builder.optional.title')}>
      <SwitchRow label={t('builder.optional.enable')} value={on} onChange={(v) => update(setOptionalEnabled(build, v))} />
      <T kind="muted">{t('builder.optional.hint')}</T>
      {on
        ? groups.map(({ cl, cls, list }) => (
            <View key={cl.classId} style={{ gap: Space.sm }}>
              <T kind="label">{loc(cls!, language)}</T>
              {list.length === 0 ? <T kind="muted">{t('builder.optional.none', { name: loc(cls!, language) })}</T> : null}
              {list.map((f) => {
                const owner = f.subclassId ? lib.subclasses[f.subclassId] : cls;
                const replaced = (f.replaces ?? []).map((id) => owner?.features.find((x) => x.id === id)).filter((x) => !!x);
                const detail = [
                  t('builder.optional.level', { level: f.level }) + (f.level > cl.level ? ` · ${t('builder.optional.later')}` : ''),
                  replaced.length ? t('builder.optional.replaces', { names: replaced.map((x) => loc(x!, language)).join(', ') }) : t('builder.optional.adds'),
                ].join(' · ');
                return (
                  <View key={f.id} style={{ gap: Space.xs }}>
                    <SwitchRow label={loc(f, language)} value={optionalTaken(build, f)} onChange={(v) => update(setOptionalTaken(build, f.id, v, f.optIn))} />
                    <T kind="muted">{detail}</T>
                  </View>
                );
              })}
            </View>
          ))
        : null}
    </Card>
  );
}

function HitPointsCard({ build, res, lib, update }: StepProps) {
  const { t, language } = useI18n();
  return (
    <Card title={`${t('builder.hitPoints')} · ${t('builder.maxHp', { hp: res.maxHp })}`}>
      <Row>
        <Chip label={t('builder.hpFixed')} selected={build.hpMode === 'fixed'} onPress={() => update({ ...build, hpMode: 'fixed' })} />
        <Chip label={t('builder.hpRolled')} selected={build.hpMode === 'rolled'} onPress={() => update({ ...build, hpMode: 'rolled' })} />
      </Row>
      {build.hpMode === 'rolled' ? <T kind="muted">{t('builder.ownRollHint')}</T> : null}
      {build.hpMode === 'rolled'
        ? build.classes.flatMap((cl, index) => {
            const cls = lib.classes[cl.classId];
            if (!cls) return [];
            return Array.from({ length: cl.level }, (_, i) => i + 1)
              .filter((l) => !(index === 0 && l === 1))
              .map((l) => {
                const value = cl.hpRolls?.[l - 1];
                return (
                  <Row key={`${cls.id}-${l}`} style={{ justifyContent: 'space-between' }}>
                    <T>{t('builder.hpLevel', { name: loc(cls, language), level: l })}</T>
                    <Row>
                      <RollInput label={t('builder.ownRollHp', { name: loc(cls, language), level: l })} value={value} min={1} max={cls.hitDie} onChange={(v) => update(setHpRoll(build, cls.id, l, v))} />
                      <Button kind="secondary" label={`${t('builder.roll')} d${cls.hitDie}`} onPress={() => update(setHpRoll(build, cls.id, l, roll(`1d${cls.hitDie}`).total))} />
                    </Row>
                  </Row>
                );
              });
          })
        : null}
    </Card>
  );
}

// ---------------------------------------------------------------- Background

export function BackgroundStep({ build, res, lib, update, onChoice }: StepProps) {
  const { t, language } = useI18n();
  const c = useColors();
  const [picking, setPicking] = useState(false);
  const bg = build.backgroundId ? lib.backgrounds[build.backgroundId] : undefined;
  const choices = res.choices.filter((ch) => stepOfChoice(ch.key) === 'background');

  if (!bg || picking) {
    return (
      <>
        <Card title={t('builder.chooseBackground')}>
          {Object.values(lib.backgrounds)
            .filter((b) => sourceEnabled(build, b.source, lib) || build.backgroundId === b.id)
            .map((b) => (
            <MenuRow
              key={b.id}
              label={`${loc(b, language)}${worldSuffix(t, b, lib)}`}
              selected={b.id === build.backgroundId}
              detail={`${locSummary(b, language)}\n${abilityList(b.abilities, t)} · ${lib.feats[b.feat] ? loc(lib.feats[b.feat], language) : b.feat}`}
              onPress={() => {
                // A new background has different abilities and choices: start them fresh.
                const choicesLeft = Object.fromEntries(Object.entries(build.choices).filter(([k]) => !k.startsWith('bg/')));
                update({ ...build, backgroundId: b.id, bgBonus: {}, choices: choicesLeft, equipment: { ...build.equipment, backgroundPick: undefined } });
                setPicking(false);
              }}
            />
          ))}
        </Card>
        <FeatureList features={[]} choices={choices.filter((ch) => !ch.key.startsWith('bg/'))} lib={lib} onChange={onChoice} byLevel={false} />
      </>
    );
  }

  const bonusBad = res.problems.some((p) => p.kind === 'bgBonus');
  return (
    <>
      <Card title={loc(bg, language)}>
        <T kind="muted">{locSummary(bg, language)}</T>
        <Button kind="secondary" label={t('builder.change')} onPress={() => setPicking(true)} />
        <T kind="label">{t('builder.skills')}</T>
        <T>{bg.skills.map((s: Skill) => t(`skills.${s}`)).join(', ')}</T>
        {typeof bg.tool === 'string' ? (
          <>
            <T kind="label">{t('builder.tool')}</T>
            <T>{bg.tool}</T>
          </>
        ) : (
          <FeatureList features={[]} choices={choices.filter((ch) => ch.key === 'bg/tool')} lib={lib} onChange={onChoice} byLevel={false} />
        )}
      </Card>

      <Card title={t('builder.abilityBonus')}>
        <T kind="muted">{t('builder.bonusHint')}</T>
        {bg.abilities.map((a) => (
          <Row key={a} style={{ justifyContent: 'space-between' }}>
            <T style={{ fontWeight: '700' }}>
              {t(`abilityNames.${a}`)} · {res.abilities[a]}
            </T>
            <Row>
              {([0, 1, 2] as const).map((v) => (
                <Chip key={v} label={v === 0 ? '—' : `+${v}`} selected={(build.bgBonus[a] ?? 0) === v} onPress={() => update({ ...build, bgBonus: setBackgroundBonus(build.bgBonus, bg.abilities, a, v) })} />
              ))}
            </Row>
          </Row>
        ))}
        {bonusBad ? <T style={{ color: c.accent }}>{t('builder.problems.bgBonus')}</T> : null}
      </Card>

      <Card title={t('builder.originFeat')}>
        <FeatureList features={res.features.filter((f) => f.key.startsWith('bg/feat='))} choices={choices.filter((ch) => ch.key.startsWith('bg/feat='))} lib={lib} onChange={onChoice} byLevel={false} />
      </Card>

      <Card title={t('builder.languages')}>
        <T kind="muted">{t('builder.languagesHint')}</T>
        <FeatureList features={[]} choices={choices.filter((ch) => ch.key.startsWith('origin/'))} lib={lib} onChange={onChoice} byLevel={false} />
      </Card>

      {build.bonusFeats?.length ? (
        <Card title={t('features.bonusFeats')}>
          <FeatureList features={res.features.filter((f) => f.key.startsWith('extra/feat='))} choices={choices.filter((ch) => ch.key.startsWith('extra/'))} lib={lib} onChange={onChoice} byLevel={false} />
        </Card>
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------- Species

const SIZES: Size[] = ['tiny', 'small', 'medium', 'large'];

export function SpeciesStep({ build, res, lib, update, onChoice }: StepProps) {
  const { t, language } = useI18n();
  const [picking, setPicking] = useState(false);
  const sp = build.speciesId ? lib.species[build.speciesId] : undefined;

  if (!sp || picking) {
    return (
      <Card title={t('builder.chooseSpecies')}>
        {Object.values(lib.species)
          .filter((s) => sourceEnabled(build, s.source, lib) || build.speciesId === s.id)
          .map((s) => (
          <MenuRow
            key={s.id}
            label={`${loc(s, language)} · ${bookName(lib.packs, s.source, 'species')}${worldSuffix(t, s, lib)}`}
            selected={s.id === build.speciesId}
            detail={locSummary(s, language)}
            onPress={() => {
              const choicesLeft = Object.fromEntries(Object.entries(build.choices).filter(([k]) => !k.startsWith('sp/')));
              update({ ...build, speciesId: s.id, size: s.sizes.length === 1 ? s.sizes[0] : undefined, choices: choicesLeft });
              setPicking(false);
            }}
          />
        ))}
      </Card>
    );
  }

  return (
    <>
      <Card title={loc(sp, language)}>
        <T kind="muted">{locSummary(sp, language)}</T>
        <T>
          {sp.creatureType} · {t('builder.speed', { speed: sp.speed + res.grants.speed })}
        </T>
        <Button kind="secondary" label={t('builder.change')} onPress={() => setPicking(true)} />
        {sp.sizes.length > 1 ? (
          <>
            <T kind="label">{t('builder.size')}</T>
            <Row>
              {SIZES.filter((s) => sp.sizes.includes(s)).map((s) => (
                <Chip key={s} label={t(`builder.sizes.${s}`)} selected={(build.size ?? sp.sizes[0]) === s} onPress={() => update({ ...build, size: s })} />
              ))}
            </Row>
          </>
        ) : null}
      </Card>
      <FeatureList features={res.features.filter((f) => f.key.startsWith('sp/'))} choices={res.choices.filter((ch) => ch.key.startsWith('sp/'))} lib={lib} onChange={onChoice} />
    </>
  );
}

// ---------------------------------------------------------------- Abilities

export function AbilitiesStep({ build, res, update }: StepProps) {
  const { t } = useI18n();
  const c = useColors();
  const spent = build.method === 'pointBuy' ? pointBuySpent(build.base) : 0;

  return (
    <>
      <Card title={t('builder.method')}>
        <Row>
          {(['standard', 'pointBuy', 'manual'] as const).map((m) => (
            <Chip key={m} label={t(`builder.methods.${m}`)} selected={build.method === m} onPress={() => update(setAbilityMethod(build, m))} />
          ))}
        </Row>
        {build.method === 'pointBuy' ? <T kind="big">{t('builder.pointsLeft', { points: POINT_BUY_BUDGET - spent })}</T> : null}
        {build.method === 'manual' ? <T kind="muted">{t('builder.ownRollHint')}</T> : null}
        {build.method === 'manual' ? (
          <Button
            kind="secondary"
            label={t('builder.rollAll')}
            onPress={() => update({ ...build, base: Object.fromEntries(ABILITIES.map((a) => [a, rollAbilityScore()])) as Build['base'] })}
          />
        ) : null}
        {!scoresValid(build) ? <T style={{ color: c.danger }}>{t('builder.scoresInvalid')}</T> : null}
      </Card>

      {ABILITIES.map((a) => {
        const base = build.base[a];
        const total = res.abilities[a];
        return (
          <Card key={a}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T style={{ fontWeight: '700' }}>{t(`abilityNames.${a}`)}</T>
              <T kind="big">
                {total} ({formatModifier(abilityModifier(total))})
              </T>
            </Row>
            <T kind="muted">
              {t('builder.base')} {base} · {t('builder.bonus')} {formatModifier(total - base)}
            </T>
            {build.method === 'standard' ? (
              <Row>
                {STANDARD_ARRAY.map((v) => (
                  <Chip key={v} label={String(v)} selected={base === v} onPress={() => update({ ...build, base: assignStandardArray(build.base, a, v) })} />
                ))}
              </Row>
            ) : null}
            {build.method === 'pointBuy' ? (
              <Stepper
                label={t('builder.base')}
                value={base}
                min={POINT_BUY_MIN}
                max={canRaisePointBuy(build.base, a) ? base + 1 : base}
                onChange={(v) => update({ ...build, base: { ...build.base, [a]: v } })}
              />
            ) : null}
            {build.method === 'manual' ? (
              <Row style={{ justifyContent: 'space-between' }}>
                <Stepper label={t('builder.base')} value={base} min={MANUAL_MIN} max={MANUAL_MAX} onChange={(v) => update({ ...build, base: { ...build.base, [a]: v } })} />
                <Row>
                  <RollInput label={t('builder.ownRollScore', { ability: t(`abilityNames.${a}`) })} value={base} min={MANUAL_MIN} max={MANUAL_MAX} onChange={(v) => update({ ...build, base: { ...build.base, [a]: v } })} />
                  <Button kind="secondary" label={`${t('builder.roll')} 4d6`} onPress={() => update({ ...build, base: { ...build.base, [a]: rollAbilityScore() } })} />
                </Row>
              </Row>
            ) : null}
          </Card>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- Equipment

export function EquipmentStep({ build, lib, update }: StepProps) {
  const { t, language } = useI18n();
  const cls = build.classes[0] ? lib.classes[build.classes[0].classId] : undefined;
  const bg = build.backgroundId ? lib.backgrounds[build.backgroundId] : undefined;
  if (build.equipment.applied) {
    return (
      <Card>
        <T>{t('builder.equipmentAdded')}</T>
      </Card>
    );
  }
  const sources = [
    { key: 'classPick' as const, name: cls ? loc(cls, language) : undefined, eq: cls?.equipment },
    { key: 'backgroundPick' as const, name: bg ? loc(bg, language) : undefined, eq: bg?.equipment },
  ];
  const level = build.classes.reduce((n, c) => n + c.level, 0);
  const higher = higherLevelStart(level);
  return (
    <>
      <T kind="muted">{t('builder.equipmentNote')}</T>
      {higher ? (
        <Card title={t('builder.higherTitle', { level })}>
          <T kind="muted">{t('builder.higherHint')}</T>
          {higher.gold || higher.perRoll ? (
            <SwitchRow
              label={build.equipment.higherGold ? t('builder.higherGoldRolled', { gold: build.equipment.higherGold }) : t('builder.higherGold', { gold: higher.gold, per: higher.perRoll })}
              value={!!build.equipment.higherGold}
              onChange={(on) => update({ ...build, equipment: { ...build.equipment, higherGold: on ? rollHigherGold(level) : undefined } })}
            />
          ) : null}
          <T>
            {t('builder.higherItems', {
              items: (['common', 'uncommon', 'rare', 'veryRare'] as const)
                .filter((r) => higher.items[r])
                .map((r) => `${higher.items[r]} × ${t(`items.rarities.${r}`)}`)
                .join(', '),
            })}
          </T>
        </Card>
      ) : null}
      {sources.map(({ key, name, eq }) =>
        eq && name ? (
          <Card key={key} title={t('builder.equipmentFrom', { name })}>
            <Chip label={t('builder.takeItems', { gold: eq.gold })} selected={build.equipment[key] === 'items'} onPress={() => update({ ...build, equipment: { ...build.equipment, [key]: 'items' } })} />
            <View style={{ paddingLeft: Space.md }}>
              {eq.items.map((it) => (
                <T key={it.name} kind="muted">
                  {(it.quantity ?? 1) > 1 ? `${it.quantity}× ` : ''}
                  {build.choices['bg/tool']?.[0] && /same as above/i.test(it.name) ? build.choices['bg/tool'][0] : it.name}
                </T>
              ))}
            </View>
            <Chip label={t('builder.takeGold', { gold: eq.goldInstead })} selected={build.equipment[key] === 'gold'} onPress={() => update({ ...build, equipment: { ...build.equipment, [key]: 'gold' } })} />
          </Card>
        ) : null,
      )}
    </>
  );
}

// ---------------------------------------------------------------- Finish

export function problemText(p: BuildProblem, lib: Library, t: ReturnType<typeof useI18n>['t'], language: ReturnType<typeof useI18n>['language'], res?: Resolution): string {
  switch (p.kind) {
    case 'missing':
      return p.what === 'subclass' ? t('builder.problems.subclass', { name: p.classId && lib.classes[p.classId] ? loc(lib.classes[p.classId], language) : '' }) : t(`builder.problems.${p.what}`);
    case 'bgBonus':
      return t('builder.problems.bgBonus');
    case 'scores':
      return t('builder.scoresInvalid');
    case 'multiclass':
      return t('builder.problems.multiclass', { name: lib.classes[p.classId] ? loc(lib.classes[p.classId], language) : p.classId, abilities: p.requires.map((a) => t(`abilities.${a}`)).join(' / ') });
    case 'featPrerequisite':
      return t('builder.problems.featPrerequisite', { name: lib.feats[p.featId] ? loc(lib.feats[p.featId], language) : p.featId });
    case 'duplicate': {
      const def = res?.choices.find((ch) => ch.key === p.key)?.def;
      const value = def ? valueLabel(def, p.value, lib, t, language) : lib.spells[p.value] ? loc(lib.spells[p.value], language) : lib.feats[p.value] ? loc(lib.feats[p.value], language) : p.value;
      return p.grantedBy !== undefined ? t('builder.problems.duplicateGranted', { value, source: p.grantedBy }) : t('builder.problems.duplicate', { value });
    }
    case 'abilityCap':
      return t('builder.problems.abilityCap', { ability: t(`abilities.${p.ability}`), max: p.max });
    case 'optionPrerequisite':
      return t('builder.problems.optionPrerequisite', { name: p.option ? loc(p.option, language) : lib.spells[p.value] ? loc(lib.spells[p.value], language) : p.value });
    case 'size':
      return t('builder.problems.size');
  }
}

export function FinishStep({
  res,
  lib,
  initialName,
  pending,
  onSave,
  isNew,
}: StepProps & { initialName: string; pending: number; onSave: (name: string) => void; isNew: boolean }) {
  const { t, language } = useI18n();
  const c = useColors();
  // Kept here so typing doesn't re-render the whole builder.
  const [name, setName] = useState(initialName);
  // A name from the table's list, new each time; saving without typing one uses it.
  const [suggested, setSuggested] = useState(() => randomName());
  return (
    <>
      <Card>
        <Field label={t('builder.name')} placeholder={t('builder.namePlaceholder', { name: suggested })} value={name} onChangeText={setName} />
        <Button
          kind="secondary"
          label={`🎲 ${t('builder.randomName')}`}
          onPress={() => {
            const next = randomName(name || suggested);
            setSuggested(next);
            setName(next);
          }}
        />
        <T kind="big">{pending ? t('builder.summary', { level: res.level, hp: res.maxHp, pending }) : t('builder.summaryDone', { level: res.level, hp: res.maxHp })}</T>
        {res.problems.map((p, i) => (
          <T key={i} style={{ color: p.kind === 'multiclass' || p.kind === 'featPrerequisite' || p.kind === 'duplicate' ? c.danger : c.accent }}>
            • {problemText(p, lib, t, language, res)}
          </T>
        ))}
        <T kind="muted">{pending ? t('builder.stillOpen', { count: pending }) : t('builder.allDone')}</T>
        {res.warnings.length ? <T kind="label">⚠ {t('builder.warnings.title')}</T> : null}
        {res.warnings.map((w, i) => (
          <T key={`w${i}`} style={{ color: c.danger }}>
            • {warningText(w, lib, t, language)}
          </T>
        ))}
        <Button label={isNew ? t('builder.save') : t('builder.saveChanges')} onPress={() => onSave(name.trim() || suggested)} />
      </Card>
    </>
  );
}
