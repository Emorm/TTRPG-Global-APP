/** Reading and sharing content pack files (the only part of the editor that touches the device). */
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { exportPack, packFileName } from '@/content/packs';
import type { ContentPack } from '@/content/types';

/**
 * Let the user pick a file and return its text, or null if they cancelled. Uses the file system's
 * own picker: the file it returns is readable (a document-picker copy isn't, inside Expo Go).
 */
export async function pickPackFile(): Promise<string | null> {
  // Any type: shared .json files often arrive as text/plain or application/octet-stream.
  const res = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (res.canceled || !res.result) return null;
  return res.result.text();
}

/** Write the pack to a .json file in the cache and open the share sheet. */
export async function sharePackFile(pack: ContentPack): Promise<void> {
  const file = new File(Paths.cache, packFileName(pack));
  file.create({ overwrite: true });
  await file.write(exportPack(pack));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: pack.name });
}

/** Write any JSON text (a backup) to a file in the cache and open the share sheet, to save it to Drive, Files… */
export async function shareJsonFile(name: string, text: string): Promise<void> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: name });
}
