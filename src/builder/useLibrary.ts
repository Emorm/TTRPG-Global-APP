import { useMemo } from 'react';

import { BUILT_IN_PACKS } from '@/content';
import { buildLibrary, type Library } from '@/rules/builder';

const BUILT_IN = buildLibrary(BUILT_IN_PACKS);

/** Content the builder can use. User content packs will be merged in here. */
export function useLibrary(): Library {
  return useMemo(() => BUILT_IN, []);
}
