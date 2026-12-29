/** Which book a piece of content comes from, for labels. The free SRD is a slice of the three 2024 core books. */
import type { SourceId } from './types';

export type ContentKind = 'class' | 'subclass' | 'species' | 'background' | 'feat' | 'spell' | 'item' | 'beast' | 'optional';

export const CORE_BOOKS = {
  phb: "Player's Handbook (2024)",
  dmg: "Dungeon Master's Guide (2024)",
  mm: 'Monster Manual (2024)',
} as const;

/** The core book an SRD entry is printed in: creatures in the Monster Manual, magic items in the DMG, the rest in the PHB. */
export function srdBook(kind?: ContentKind, magic?: boolean): string {
  if (kind === 'beast') return CORE_BOOKS.mm;
  if (kind === 'item' && magic) return CORE_BOOKS.dmg;
  return CORE_BOOKS.phb;
}

/** The book a spell is in, as a source id: SRD spells are part of the 2024 Player's Handbook. */
export function spellBook(source: SourceId): SourceId {
  return source === 'srd' ? 'phb2024' : source;
}

/** Display name of the book `source` names. `packs` gives the names of the other books. */
export function bookName(packs: readonly { id: string; name: string }[], source: SourceId, kind?: ContentKind, magic?: boolean): string {
  if (source === 'srd') return srdBook(kind, magic);
  return packs.find((p) => p.id === source)?.name ?? source;
}
