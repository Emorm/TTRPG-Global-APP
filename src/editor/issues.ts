import { loc } from '@/builder/labels';
import { PACK_LISTS, type PackIssue } from '@/content/packs';
import type { ContentPack } from '@/content/types';
import type { useI18n } from '@/i18n';

type I18n = ReturnType<typeof useI18n>;

/** "species[0].features[2].level" → "Naga › features[2].level" (the item's name instead of its index). */
export function issueWhere(path: string, pack: ContentPack | undefined, language: I18n['language']): string {
  const m = /^([a-z]+)\[(\d+)\]\.?(.*)$/.exec(path);
  if (!m || !pack || !(PACK_LISTS as readonly string[]).includes(m[1])) return path;
  const item = (pack[m[1] as (typeof PACK_LISTS)[number]] as { name: string; tr?: { name?: string } }[])[Number(m[2])];
  const name = item ? loc(item, language) : `${m[1]}[${m[2]}]`;
  return m[3] ? `${name} › ${m[3]}` : name;
}

export function issueText(issue: PackIssue, pack: ContentPack | undefined, { t, language }: Pick<I18n, 't' | 'language'>): string {
  return t(`content.issue.${issue.code}`, { where: issueWhere(issue.path, pack, language) || '—', detail: issue.detail ?? '' });
}
