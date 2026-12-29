/**
 * Tags shown on content and used by filters: the rules version (2024, 2014, playtest), the world an
 * entry belongs to (its own `setting`, else its pack's) and mechanic tags ('summon', 'healing'…).
 */
import type { Setting, Tagged } from '../content/types';
import { versionTag } from './versions';

export type RulesVersion = '2024' | '2014' | 'UA';

export interface EntryTags {
  version: RulesVersion;
  setting?: Setting;
  tags: string[];
}

interface PackLike {
  id: string;
  setting?: Setting;
}

/** The tags of one entry. Entries without a 2014 or playtest book count as 2024 rules. */
export function entryTags(entry: Tagged & { source: string }, packs: readonly PackLike[]): EntryTags {
  return {
    version: versionTag(entry.source) ?? '2024',
    setting: entry.setting ?? packs.find((p) => p.id === entry.source)?.setting,
    tags: entry.tags ?? [],
  };
}

export interface TagFilter {
  version?: RulesVersion;
  /** A world, or 'none' for entries tied to no world. */
  setting?: Setting | 'none';
  tag?: string;
}

export function matchesTagFilter(tags: EntryTags, f: TagFilter): boolean {
  if (f.version && tags.version !== f.version) return false;
  if (f.setting && (f.setting === 'none' ? !!tags.setting : tags.setting !== f.setting)) return false;
  if (f.tag && !tags.tags.includes(f.tag)) return false;
  return true;
}

/** The worlds and mechanic tags that occur in a list, sorted, for filter chips. */
export function tagChoices(list: EntryTags[]): { versions: RulesVersion[]; settings: Setting[]; tags: string[] } {
  const versions = new Set<RulesVersion>();
  const settings = new Set<Setting>();
  const tags = new Set<string>();
  for (const x of list) {
    versions.add(x.version);
    if (x.setting) settings.add(x.setting);
    for (const tag of x.tags) tags.add(tag);
  }
  const order: RulesVersion[] = ['2024', '2014', 'UA'];
  return { versions: order.filter((v) => versions.has(v)), settings: [...settings].sort(), tags: [...tags].sort() };
}
