/** Display names and rules text for builder content in the current language. */
import { turkishRulesText } from '../content';
import { bookName } from '../content/sources';
import type { ChoiceDef, SpellDef, SpellSchool } from '@/content/types';
import { materialOf } from '../rules/spellInfo';
import { withVersionTag } from '../rules/versions';
import type { Language, TKey } from '@/i18n';
import type { Library } from '@/rules/builder';
import type { DamageType, Skill } from '@/rules/types';

type T = (key: TKey, params?: Record<string, string | number>) => string;

/**
 * The name in the current language. Content from a 2014 book or a playtest gets its version
 * tag ("Oath of Conquest (2014)", "Life Siphon (UA)") unless the name already carries one,
 * so older versions are never mistaken for 2024 rules.
 */
export function loc(x: { name: string; tr?: { name?: string }; source?: string }, language: Language): string {
  return withVersionTag((language === 'tr' && x.tr?.name) || x.name, x.source);
}

/**
 * Rules text a character copied from the content (feature descriptions, spell notes, upcast lines), in
 * the current language: the Turkish version when the text is unchanged built-in text, else as written.
 */
export function rulesText(text: string | undefined, language: Language, t: T): string {
  if (!text) return '';
  if (language !== 'tr') return text;
  const m = /^Casts with ([A-Z]{3})\. /.exec(text);
  const body = m ? text.slice(m[0].length) : text;
  const tr = turkishRulesText(body);
  if (!tr) return text;
  return m ? `${t('spells.castsWith', { ability: m[1] })} ${tr}` : tr;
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

export function schoolName(school: string, t: T): string {
  return t(`spells.schools.${school as SpellSchool}`);
}

/** "V, S, M (a diamond worth 300+ GP, consumed)": the material is spelled out only when it costs GP or is used up. */
export function componentsText(comp: { v: boolean; s: boolean; m?: string | boolean } | undefined): string {
  if (!comp) return '';
  const mat = materialOf(comp.m);
  const m = comp.m ? (mat && (mat.gp || mat.consumed) ? `M (${mat.text})` : 'M') : '';
  return [comp.v ? 'V' : '', comp.s ? 'S' : '', m].filter(Boolean).join(', ');
}

/** Components, Concentration and Ritual on one line. */
export function spellTags(s: SpellDef, t: T): string {
  return [componentsText(s.components), s.concentration ? t('spells.concentration') : '', s.ritual ? t('spells.ritual') : ''].filter(Boolean).join(' · ');
}

/** Two lines for a spell in a list: level, school, time and range; then tags and its book. */
export function spellFacts(s: SpellDef, t: T, lib: Pick<Library, 'packs'>): string {
  const head = [spellLine(s, t), schoolName(s.school, t), s.castingTime, s.range].filter(Boolean).join(' · ');
  return `${head}\n${[spellTags(s, t), bookName(lib.packs, s.source, 'spell')].filter(Boolean).join(' · ')}`;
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

/** Text for a value (spells, feats, options) in the picker: short facts, and the longer rules text. */
export function valueDetail(def: ChoiceDef, v: string, lib: Library, t: T, language: Language): { facts?: string; body?: string } | undefined {
  if (def.kind === 'cantrip' || def.kind === 'spell') {
    const s = lib.spells[v];
    return s ? { facts: spellFacts(s, t, lib), body: locText(s, language) } : undefined;
  }
  if (def.kind === 'feat') {
    const f = lib.feats[v];
    return f ? { facts: bookName(lib.packs, f.source, 'feat'), body: locText(f, language) } : undefined;
  }
  if (def.kind === 'option') {
    const o = def.options?.find((x) => x.id === v);
    return o ? { body: locText(o, language) } : undefined;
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
