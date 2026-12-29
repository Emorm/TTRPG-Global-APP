/** Display names for builder content in the current language (option names in Turkish, rules text in English). */
import type { ChoiceDef, SpellDef } from '@/content/types';
import type { Language, TKey } from '@/i18n';
import type { Library } from '@/rules/builder';
import type { DamageType, Skill } from '@/rules/types';

type T = (key: TKey, params?: Record<string, string | number>) => string;

export function loc(x: { name: string; tr?: { name?: string } }, language: Language): string {
  return (language === 'tr' && x.tr?.name) || x.name;
}

export function locText(x: { text: string; tr?: { text?: string } }, language: Language): string {
  return (language === 'tr' && x.tr?.text) || x.text;
}

export function locSummary(x: { summary: string; tr?: { summary?: string } }, language: Language): string {
  return (language === 'tr' && x.tr?.summary) || x.summary;
}

export function spellLine(s: SpellDef, t: T): string {
  return s.level === 0 ? t('builder.cantrip') : t('builder.spellLevel', { level: s.level });
}

/** The name shown for one value of a choice. */
export function valueLabel(def: ChoiceDef, v: string, lib: Library, t: T, language: Language): string {
  switch (def.kind) {
    case 'skill':
    case 'expertise':
      return t(`skills.${v as Skill}`);
    case 'skillOrTool':
      return v in SKILL_KEYS ? t(`skills.${v as Skill}`) : v;
    case 'ability':
      return t(`abilityNames.${v as 'str'}`);
    case 'cantrip':
    case 'spell': {
      const s = lib.spells[v];
      return s ? loc(s, language) : v;
    }
    case 'feat': {
      const f = lib.feats[v];
      return f ? loc(f, language) : v;
    }
    case 'option': {
      const o = def.options?.find((x) => x.id === v);
      return o ? loc(o, language) : v;
    }
    case 'damageType':
      return t(`damageTypes.${v as DamageType}`);
    default:
      return v;
  }
}

/** Longer text for a value (spells, feats, options), shown in the picker. */
export function valueDetail(def: ChoiceDef, v: string, lib: Library, t: T, language: Language): string | undefined {
  if (def.kind === 'cantrip' || def.kind === 'spell') {
    const s = lib.spells[v];
    return s ? `${spellLine(s, t)} · ${s.school} · ${s.castingTime} · ${s.range}\n${locText(s, language)}` : undefined;
  }
  if (def.kind === 'feat') {
    const f = lib.feats[v];
    return f ? locText(f, language) : undefined;
  }
  if (def.kind === 'option') {
    const o = def.options?.find((x) => x.id === v);
    return o ? locText(o, language) : undefined;
  }
  return undefined;
}

/** `owner` names the feature offering the choice: "Choose 2: Eldritch Invocations" reads better than "option". */
export function choiceTitle(def: ChoiceDef, t: T, language: Language, owner?: string): string {
  if (language === 'tr' && def.tr?.label) return def.tr.label;
  if (def.label) return def.label;
  if (def.kind === 'option' && owner) return t('builder.chooseCount', { count: def.count, kind: owner });
  return t('builder.chooseCount', { count: def.count, kind: t(`builder.kinds.${def.kind}`) });
}

const SKILL_KEYS: Record<string, true> = {
  acrobatics: true,
  animalHandling: true,
  arcana: true,
  athletics: true,
  deception: true,
  history: true,
  insight: true,
  intimidation: true,
  investigation: true,
  medicine: true,
  nature: true,
  perception: true,
  performance: true,
  persuasion: true,
  religion: true,
  sleightOfHand: true,
  stealth: true,
  survival: true,
};
