import { useContent } from '@/data/content';
import type { Library } from '@/rules/builder';

/** Content the builder can use: built-in packs plus the user's enabled content packs. */
export function useLibrary(): Library {
  return useContent().lib;
}
