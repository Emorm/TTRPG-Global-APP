/**
 * Character portraits: a small picture kept inside the character as an image data URI, so it
 * travels with backups, shared files and the printed sheet without separate files.
 */

/** About 450 KB of picture. Bigger ones are refused (crop tighter or pick a smaller one). */
export const PORTRAIT_MAX_CHARS = 600_000;

/** The side, in pixels, a portrait is shrunk to where the app can shrink it (the web). */
export const PORTRAIT_SIDE = 384;

const DATA_URI = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;

/** True for a picture the app will show and print: an image data URI of a known type, not too big. */
export function isPortrait(uri: unknown): uri is string {
  return typeof uri === 'string' && uri.length <= PORTRAIT_MAX_CHARS && DATA_URI.test(uri);
}

/** A data URI from the picker's base64 and mime type (JPEG when unknown). */
export function portraitFromBase64(base64: string, mimeType?: string | null): string {
  const type = mimeType && /^image\/(png|jpeg|jpg|webp|gif)$/.test(mimeType) ? mimeType : 'image/jpeg';
  return `data:${type};base64,${base64.replace(/\s+/g, '')}`;
}

export type PortraitProblem = 'tooBig' | 'notImage';

/** Why a picked picture can't be used, if it can't. */
export function portraitProblem(uri: string): PortraitProblem | undefined {
  if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(uri)) return 'notImage';
  if (uri.length > PORTRAIT_MAX_CHARS) return 'tooBig';
  return DATA_URI.test(uri) ? undefined : 'notImage';
}
