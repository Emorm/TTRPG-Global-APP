/* Types for ocean-abyss-custom-items.json. The contract is item.schema.json (version 2). */
import type { OceanAbyssCharacter } from '../character-sheet/character';

export type Ability = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';
export interface Damage { dice?: string; flat?: string; max?: number; type: string; }
export interface Save { ability: Ability; dc: string; dcMax?: number; }
export interface Cost { item?: string; counter: string; amount: number; }

export interface ItemSpell {
  spell: string; uses: string; level?: string; castingTime?: string; range?: string;
  components?: string; duration?: string; source?: string; target?: string; text?: string;
}

export interface ItemProperty {
  name: string;
  text: string;
  activation?: 'passive' | 'action' | 'bonusAction' | 'reaction';
  uses?: string;
  recharge?: 'shortRest' | 'longRest' | 'dawn' | 'other';
  trigger?: string;
  condition?: string;
  range?: string;
  /** "proposal" is not a rule yet. Missing means final. */
  status?: 'final' | 'proposal';
  basedOn?: string;
  damage?: Damage;
  healing?: { dice?: string; plus?: string };
  save?: Save;
  spell?: ItemSpell;
  cost?: Cost;
  restore?: { counter: string; dice: string; max?: number };
  notWith?: string[];
  table?: { roll: number; text: string }[];
}

/** One choice when the player fires. Damage is added to the weapon's own damage unless replacesDamage is true. */
export interface ShotOption {
  id: string;
  name: string;
  replacesDamage?: boolean;
  damage?: Damage;
  /** Paid when the shot is fired, hit or miss. */
  cost?: Cost;
  effect?: {
    text: string; duration?: string; hazard?: string; source?: string; condition?: string;
    save?: Save; ends?: string;
    ongoing?: { dice: string; type: string; at: string };
  };
}

/** A number the app keeps for each character. */
export interface ItemCounter {
  id: string; label: string;
  min?: number; max?: number; start?: number; step?: number;
  /** Show minus and plus buttons. */
  adjustable?: boolean;
  /** Let the number be typed in. */
  editable?: boolean;
  /** Who may change it. Missing means the player. */
  editBy?: 'player' | 'gm';
  eventEvery?: number;
  restore?: { at: string; dice: string };
  note?: string;
}

export interface OceanAbyssItem {
  id: string;
  name: string;
  owner?: string;
  type: string;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Very Rare' | 'Legendary' | 'Artifact';
  edition: '2024' | '2014';
  /** "homebrew" or the book. */
  source: string;
  campaign?: string;
  attunement: { required: boolean; by?: string };
  cursed: boolean;
  appearance?: string;
  quote?: string;
  properties: ItemProperty[];
  curse?: ItemProperty[];
  armor?: { base: string; bonus: number; ac: number; strength: number; stealthDisadvantage: boolean };
  weapon?: {
    base: string; damage: Damage; category?: string; bonus?: number; ability?: string;
    range?: string; properties?: string[]; mastery?: string;
  };
  shotOptions?: ShotOption[];
  /** ids of other carried items whose shotOptions also show for this weapon. */
  shotOptionsFrom?: string[];
  worksWith?: string[];
  counters?: ItemCounter[];
  /** Secret. Never send this to a player's device. */
  gmOnly?: { hidden?: string; ending?: string };
  sheet?: Partial<OceanAbyssCharacter>;
}

export interface OceanAbyssItemsFile {
  schema: 'ocean-abyss-items';
  version: 2;
  updated?: string;
  items: OceanAbyssItem[];
}
