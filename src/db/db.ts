/**
 * Local SQLite storage (offline first). Characters and campaigns are stored as JSON documents
 * with a few indexed columns; this keeps migrations cheap while the data model is still growing,
 * and maps directly onto a sync backend later.
 */
import type { SQLiteDatabase } from 'expo-sqlite';

import type { ContentPack } from '@/content/types';
import { CHARACTER_FORMAT, normalizeCharacter, type BackupData, type Campaign, type Character } from '@/rules';

/** Parse stored rows one by one: a damaged row is skipped (and left in place) instead of hiding every other one. */
function parseRows<X>(rows: { data: string }[], parse: (raw: never) => X): X[] {
  const out: X[] = [];
  for (const r of rows) {
    try {
      out.push(parse(JSON.parse(r.data) as never));
    } catch {
      // Kept in the database; a later version may be able to read it.
    }
  }
  return out;
}

export const DATABASE_NAME = 'ttrpg-global.db';

const MIGRATIONS: string[] = [
  // v1
  `
  CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  CREATE TABLE characters (
    id TEXT PRIMARY KEY NOT NULL,
    campaign_id TEXT,
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX characters_campaign ON characters (campaign_id);
  CREATE TABLE campaigns (
    id TEXT PRIMARY KEY NOT NULL,
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  // v2: the user's content packs (content editor)
  `
  CREATE TABLE content_packs (
    id TEXT PRIMARY KEY NOT NULL,
    data TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  // v3: earlier versions of each character, for Undo, Redo and History
  `
  CREATE TABLE character_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id TEXT NOT NULL,
    saved_at INTEGER NOT NULL,
    data TEXT NOT NULL
  );
  CREATE INDEX character_history_character ON character_history (character_id, id);
  `,
];

/** Passed to <SQLiteProvider onInit>: runs any migrations the database hasn't seen yet. */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
    });
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}

// ---- Settings ----

export async function getSetting(db: SQLiteDatabase, key: string): Promise<string | undefined> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value;
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
}

// ---- Characters ----

export async function listCharacters(db: SQLiteDatabase): Promise<Character[]> {
  const rows = await db.getAllAsync<{ data: string }>('SELECT data FROM characters ORDER BY updated_at DESC');
  return parseRows(rows, normalizeCharacter);
}

export async function getCharacter(db: SQLiteDatabase, id: string): Promise<Character | undefined> {
  const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM characters WHERE id = ?', id);
  return row ? normalizeCharacter(JSON.parse(row.data)) : undefined;
}

export async function saveCharacter(db: SQLiteDatabase, c: Character): Promise<void> {
  await db.runAsync(
    `INSERT INTO characters (id, campaign_id, data, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET campaign_id = excluded.campaign_id, data = excluded.data, updated_at = excluded.updated_at`,
    c.id,
    c.campaignId ?? null,
    JSON.stringify({ ...c, format: Math.max(CHARACTER_FORMAT, c.format ?? 0) }),
    c.updatedAt,
  );
}

export async function deleteCharacter(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM characters WHERE id = ?', id);
  await db.runAsync('DELETE FROM character_history WHERE character_id = ?', id);
}

// ---- Character history (Undo, Redo, History) ----

/** Versions kept per character; older ones are dropped. */
export const HISTORY_KEEP = 40;

export interface HistoryEntry {
  id: number;
  savedAt: number;
  character: Character;
}

/** Keep a copy of a character's current version before it is replaced. */
export async function pushHistory(db: SQLiteDatabase, c: Character, savedAt = Date.now()): Promise<void> {
  await db.runAsync('INSERT INTO character_history (character_id, saved_at, data) VALUES (?, ?, ?)', c.id, savedAt, JSON.stringify(c));
  await db.runAsync(
    `DELETE FROM character_history WHERE character_id = ? AND id NOT IN
     (SELECT id FROM character_history WHERE character_id = ? ORDER BY id DESC LIMIT ?)`,
    c.id,
    c.id,
    HISTORY_KEEP,
  );
}

/** Newest first. */
export async function listHistory(db: SQLiteDatabase, characterId: string): Promise<HistoryEntry[]> {
  const rows = await db.getAllAsync<{ id: number; saved_at: number; data: string }>('SELECT id, saved_at, data FROM character_history WHERE character_id = ? ORDER BY id DESC', characterId);
  const out: HistoryEntry[] = [];
  for (const r of rows) {
    try {
      out.push({ id: r.id, savedAt: r.saved_at, character: normalizeCharacter(JSON.parse(r.data)) });
    } catch {
      // A damaged copy is skipped.
    }
  }
  return out;
}

export async function latestHistory(db: SQLiteDatabase, characterId: string): Promise<{ id: number; savedAt: number; character: Character } | undefined> {
  const row = await db.getFirstAsync<{ id: number; saved_at: number; data: string }>('SELECT id, saved_at, data FROM character_history WHERE character_id = ? ORDER BY id DESC LIMIT 1', characterId);
  return row ? { id: row.id, savedAt: row.saved_at, character: normalizeCharacter(JSON.parse(row.data)) } : undefined;
}

export async function deleteHistoryEntry(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM character_history WHERE id = ?', id);
}

export async function countHistory(db: SQLiteDatabase, characterId: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM character_history WHERE character_id = ?', characterId);
  return row?.n ?? 0;
}

// ---- Campaigns ----

export async function listCampaigns(db: SQLiteDatabase): Promise<Campaign[]> {
  const rows = await db.getAllAsync<{ data: string }>('SELECT data FROM campaigns ORDER BY updated_at DESC');
  return parseRows(rows, (c: Campaign) => c);
}

export async function getCampaign(db: SQLiteDatabase, id: string): Promise<Campaign | undefined> {
  const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM campaigns WHERE id = ?', id);
  return row ? (JSON.parse(row.data) as Campaign) : undefined;
}

export async function saveCampaign(db: SQLiteDatabase, c: Campaign): Promise<void> {
  await db.runAsync(
    `INSERT INTO campaigns (id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    c.id,
    JSON.stringify(c),
    c.updatedAt,
  );
}

/** Deletes the campaign and moves its characters back to core rules. */
export async function deleteCampaign(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    const members = await db.getAllAsync<{ data: string }>('SELECT data FROM characters WHERE campaign_id = ?', id);
    for (const row of members) {
      const c = normalizeCharacter(JSON.parse(row.data));
      await saveCharacter(db, { ...c, campaignId: undefined, updatedAt: Date.now() });
    }
    await db.runAsync('DELETE FROM campaigns WHERE id = ?', id);
  });
}

// ---- Content packs ----

export interface StoredPack {
  pack: ContentPack;
  /** Disabled packs stay saved but the builder doesn't use them. */
  enabled: boolean;
  updatedAt: number;
}

/** Oldest first: later packs override earlier ones in the builder. */
export async function listContentPacks(db: SQLiteDatabase): Promise<StoredPack[]> {
  const rows = await db.getAllAsync<{ data: string; enabled: number; updated_at: number }>('SELECT data, enabled, updated_at FROM content_packs ORDER BY created_at, id');
  const out: StoredPack[] = [];
  for (const r of rows) {
    try {
      out.push({ pack: JSON.parse(r.data) as ContentPack, enabled: r.enabled === 1, updatedAt: r.updated_at });
    } catch {
      // A damaged row is skipped rather than breaking every screen.
    }
  }
  return out;
}

export async function saveContentPack(db: SQLiteDatabase, pack: ContentPack, enabled = true): Promise<void> {
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO content_packs (id, data, enabled, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET data = excluded.data, enabled = excluded.enabled, updated_at = excluded.updated_at`,
    pack.id,
    JSON.stringify(pack),
    enabled ? 1 : 0,
    now,
    now,
  );
}

export async function deleteContentPack(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM content_packs WHERE id = ?', id);
}

// ---- Backup ----

export async function readBackupData(db: SQLiteDatabase): Promise<BackupData> {
  const [characters, campaigns, packs] = await Promise.all([listCharacters(db), listCampaigns(db), listContentPacks(db)]);
  return { characters, campaigns, packs: packs.map((p) => ({ pack: p.pack, enabled: p.enabled })) };
}

/**
 * Restore a backup. A character, campaign or pack already here is replaced only when the backup's
 * copy is at least as new, so restoring an old file never undoes newer progress. Homebrew packs go
 * through the content context (so the builder sees them at once), not through here.
 */
export async function restoreBackup(db: SQLiteDatabase, data: BackupData): Promise<{ restored: number; keptNewer: number }> {
  let restored = 0;
  let keptNewer = 0;
  await db.withTransactionAsync(async () => {
    for (const c of data.characters) {
      const here = await db.getFirstAsync<{ updated_at: number }>('SELECT updated_at FROM characters WHERE id = ?', c.id);
      if (here && here.updated_at > c.updatedAt) keptNewer++;
      else {
        await saveCharacter(db, c);
        restored++;
      }
    }
    for (const c of data.campaigns) {
      const here = await db.getFirstAsync<{ updated_at: number }>('SELECT updated_at FROM campaigns WHERE id = ?', c.id);
      if (here && here.updated_at > c.updatedAt) keptNewer++;
      else await saveCampaign(db, c);
    }
  });
  return { restored, keptNewer };
}
