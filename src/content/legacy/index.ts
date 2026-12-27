/**
 * 2014 content, adapted to the 2024 rules: class versions `<class>-2014`, 2014 subclasses on the 2024
 * classes (the engine moves features below a class's subclass level up to it), races without ability
 * increases or languages, backgrounds reshaped to the 2024 form. Reprinted options keep both versions;
 * the 2014 one is `<id>-2014`, named "X (2014)". All text is in our own words.
 */
import type { BackgroundDef, BeastDef, ClassDef, FeatDef, ItemDef, OptionalFeatureDef, SpeciesDef, SpellDef, SubclassDef } from '../types';
import { BACKGROUNDS_2014_1 } from './backgrounds-1';
import { BEASTS_2014_AL } from './beasts-al';
import { BEASTS_2014_MZ } from './beasts-mz';
import { BACKGROUNDS_2014_2 } from './backgrounds-2';
import { CLASSES_2014_1, OPTIONALS_2014_1 } from './classes-1';
import { CLASSES_2014_2, OPTIONALS_2014_2 } from './classes-2';
import { CLASSES_2014_3, OPTIONALS_2014_3 } from './classes-3';
import { FEATS_2014 } from './feats';
import { ITEMS_2014_AB } from './items-ab';
import { ITEMS_2014_CG } from './items-cg';
import { ITEMS_2014_HM } from './items-hm';
import { ITEMS_2014_NR } from './items-nr';
import { ITEMS_2014_SZ } from './items-sz';
import { SPECIES_2014_1 } from './species-1';
import { SPECIES_2014_2 } from './species-2';
import { SPELLS_2014_A } from './spells-0-3';
import { SPELLS_2014_B } from './spells-4-9';
import { SUBCLASSES_2014_1 } from './subclasses-1';
import { SUBCLASSES_2014_2 } from './subclasses-2';
import { SUBCLASSES_2014_3 } from './subclasses-3';
import { SUBCLASSES_2014_4 } from './subclasses-4';
import { UA_SUBCLASSES_2014_1 } from './ua-subclasses-1';
import { UA_SUBCLASSES_2014_2 } from './ua-subclasses-2';
import { UA_CLASS_OPTIONALS_2014, UA_CLASS_SUBCLASSES_2014, UA_CLASSES_2014 } from './ua-classes';
import { UA_BACKGROUNDS_2014, UA_FEATS_2014, UA_SPECIES_2014, UA_SPELLS_2014 } from './ua-misc';

/** Content the agents filed under adventures that comes from The Book of Many Things. */
const BOMT = new Set(['rewarded', 'ruined', 'cartomancer']);
const fixSource = <T extends { id: string; source: string }>(x: T): T => (BOMT.has(x.id) ? { ...x, source: 'bomt2014' } : x);

export const LEGACY_CLASSES: ClassDef[] = [...CLASSES_2014_1, ...CLASSES_2014_2, ...CLASSES_2014_3, ...UA_CLASSES_2014];
export const LEGACY_SUBCLASSES: SubclassDef[] = [...SUBCLASSES_2014_1, ...SUBCLASSES_2014_2, ...SUBCLASSES_2014_3, ...SUBCLASSES_2014_4, ...UA_SUBCLASSES_2014_1, ...UA_SUBCLASSES_2014_2, ...UA_CLASS_SUBCLASSES_2014];
export const LEGACY_SPECIES: SpeciesDef[] = [...SPECIES_2014_1, ...SPECIES_2014_2, ...UA_SPECIES_2014];
export const LEGACY_BACKGROUNDS: BackgroundDef[] = [...BACKGROUNDS_2014_1, ...BACKGROUNDS_2014_2, ...UA_BACKGROUNDS_2014].map(fixSource);
export const LEGACY_FEATS: FeatDef[] = [...FEATS_2014, ...UA_FEATS_2014].map(fixSource);
export const LEGACY_OPTIONALS: OptionalFeatureDef[] = [...OPTIONALS_2014_1, ...OPTIONALS_2014_2, ...OPTIONALS_2014_3, ...UA_CLASS_OPTIONALS_2014];
export const LEGACY_SPELLS: SpellDef[] = [...SPELLS_2014_A, ...SPELLS_2014_B, ...UA_SPELLS_2014];
/** 2014 beasts (Wild Shape, Polymorph); filled in once their files exist. */
export const LEGACY_BEASTS: BeastDef[] = [...BEASTS_2014_AL, ...BEASTS_2014_MZ];
export const LEGACY_ITEMS: ItemDef[] = [...ITEMS_2014_AB, ...ITEMS_2014_CG, ...ITEMS_2014_HM, ...ITEMS_2014_NR, ...ITEMS_2014_SZ].map(fixSource);
