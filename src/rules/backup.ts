/**
 * Backup files: every character, campaign and homebrew pack in one JSON file, to keep them safe when
 * changing phones or reinstalling (updating the app keeps them anyway). Reading is forgiving: unknown
 * fields are kept, damaged entries are skipped and counted, and a single exported character works too.
 */
import type { ContentPack } from '../content/types';
import { normalizeCharacter } from './factory';
import type { Campaign, Character } from './types';

export const BACKUP_APP = 'ttrpg-global';
export const BACKUP_FORMAT = 1;

export interface BackupData {
  characters: Character[];
  campaigns: Campaign[];
  packs: { pack: ContentPack; enabled: boolean }[];
}

export function makeBackup(data: BackupData, now = Date.now()): string {
  return JSON.stringify({ app: BACKUP_APP, kind: 'backup', format: BACKUP_FORMAT, exportedAt: new Date(now).toISOString(), ...data }, null, 1);
}

export function backupFileName(now = Date.now()): string {
  return `ttrpg-global-backup-${new Date(now).toISOString().slice(0, 10)}.json`;
}

export type BackupRead = { ok: true; data: BackupData; skipped: number } | { ok: false; error: 'notJson' | 'notBackup' };

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isCharacter = (v: unknown): v is Character => isObject(v) && typeof v.id === 'string' && typeof v.name === 'string';

export function readBackup(text: string): BackupRead {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'notJson' };
  }
  // One character on its own (a shared sheet).
  if (isCharacter(raw) && !('characters' in raw)) return { ok: true, data: { characters: [normalizeCharacter(raw)], campaigns: [], packs: [] }, skipped: 0 };
  if (!isObject(raw) || !Array.isArray(raw.characters)) return { ok: false, error: 'notBackup' };
  let skipped = 0;
  const characters: Character[] = [];
  for (const c of raw.characters) {
    if (!isCharacter(c)) {
      skipped++;
      continue;
    }
    try {
      characters.push(normalizeCharacter(c));
    } catch {
      skipped++;
    }
  }
  const campaigns: Campaign[] = [];
  for (const c of Array.isArray(raw.campaigns) ? raw.campaigns : []) {
    if (isObject(c) && typeof c.id === 'string' && typeof c.name === 'string') campaigns.push({ modules: [], doomClocks: [], createdAt: 0, updatedAt: 0, ...c } as unknown as Campaign);
    else skipped++;
  }
  const packs: BackupData['packs'] = [];
  for (const p of Array.isArray(raw.packs) ? raw.packs : []) {
    if (isObject(p) && isObject(p.pack) && typeof p.pack.id === 'string') packs.push({ pack: p.pack as unknown as ContentPack, enabled: p.enabled !== false });
    else skipped++;
  }
  return { ok: true, data: { characters, campaigns, packs }, skipped };
}
