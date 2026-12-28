/** Web version of the pack file helpers: the browser's file picker and a download. */
import { exportPack, packFileName } from '@/content/packs';
import type { ContentPack } from '@/content/types';

/** Let the user pick a file and return its text, or null if they cancelled. */
export function pickPackFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,text/plain';
    input.onchange = () => {
      const file = input.files?.[0];
      resolve(file ? file.text() : null);
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

/** Download the pack as a .json file. */
export async function sharePackFile(pack: ContentPack): Promise<void> {
  const blob = new Blob([exportPack(pack)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = packFileName(pack);
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
