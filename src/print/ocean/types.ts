// Copied from the sheet's character.d.ts (assets/print/character.schema.json is the contract).
/* Generated from character.schema.json: the data model behind the Ocean Abyss 24-page character sheet.
   Every property is optional. Text fields hold exactly what is written on the sheet. */

export interface OceanAbyssCharacter {
  schema?: "ocean-abyss-character";
  version?: 1;
  identity?: {
    /** Character Name */
    name?: string;
    /** Class & Level */
    classAndLevel?: string;
    /** Subclass */
    subclass?: string;
    /** Species */
    species?: string;
    /** Background */
    background?: string;
    /** Player */
    player?: string;
    /** XP */
    xp?: string;
  };
  combat?: {
    /** Armor Class */
    ac?: string;
    /** Shield */
    shield?: boolean;
    /** Proficiency Bonus */
    proficiencyBonus?: string;
    /** Initiative */
    initiative?: string;
    /** Speed */
    speed?: string;
    /** Size */
    size?: string;
    /** Passive Perception */
    passivePerception?: string;
    /** Heroic Inspiration */
    heroicInspiration?: boolean;
    /** Exhaustion level (filled circles, 0–6) */
    exhaustion?: number;
  };
  hp?: {
    /** Current HP */
    current?: string;
    /** Max HP */
    max?: string;
    /** Temp HP */
    temp?: string;
  };
  hitDice?: {
    /** Hit Dice total */
    total?: string;
    /** Hit Dice spent */
    spent?: string;
  };
  deathSaves?: {
    /** Death save successes (filled circles, 0–3) */
    successes?: number;
    /** Death save failures (filled circles, 0–3) */
    failures?: number;
  };
  abilities?: {
    str?: {
      /** Strength score */
      score?: string;
      /** Strength modifier */
      mod?: string;
      save?: {
        /** Strength saving throw proficient */
        proficient?: boolean;
        /** Strength saving throw bonus */
        bonus?: string;
      };
    };
    dex?: {
      /** Dexterity score */
      score?: string;
      /** Dexterity modifier */
      mod?: string;
      save?: {
        /** Dexterity saving throw proficient */
        proficient?: boolean;
        /** Dexterity saving throw bonus */
        bonus?: string;
      };
    };
    con?: {
      /** Constitution score */
      score?: string;
      /** Constitution modifier */
      mod?: string;
      save?: {
        /** Constitution saving throw proficient */
        proficient?: boolean;
        /** Constitution saving throw bonus */
        bonus?: string;
      };
    };
    int?: {
      /** Intelligence score */
      score?: string;
      /** Intelligence modifier */
      mod?: string;
      save?: {
        /** Intelligence saving throw proficient */
        proficient?: boolean;
        /** Intelligence saving throw bonus */
        bonus?: string;
      };
    };
    wis?: {
      /** Wisdom score */
      score?: string;
      /** Wisdom modifier */
      mod?: string;
      save?: {
        /** Wisdom saving throw proficient */
        proficient?: boolean;
        /** Wisdom saving throw bonus */
        bonus?: string;
      };
    };
    cha?: {
      /** Charisma score */
      score?: string;
      /** Charisma modifier */
      mod?: string;
      save?: {
        /** Charisma saving throw proficient */
        proficient?: boolean;
        /** Charisma saving throw bonus */
        bonus?: string;
      };
    };
  };
  skills?: {
    athletics?: {
      /** Athletics expertise */
      expertise?: boolean;
      /** Athletics proficient */
      proficient?: boolean;
      /** Athletics bonus */
      bonus?: string;
    };
    acrobatics?: {
      /** Acrobatics expertise */
      expertise?: boolean;
      /** Acrobatics proficient */
      proficient?: boolean;
      /** Acrobatics bonus */
      bonus?: string;
    };
    sleightOfHand?: {
      /** Sleight of Hand expertise */
      expertise?: boolean;
      /** Sleight of Hand proficient */
      proficient?: boolean;
      /** Sleight of Hand bonus */
      bonus?: string;
    };
    stealth?: {
      /** Stealth expertise */
      expertise?: boolean;
      /** Stealth proficient */
      proficient?: boolean;
      /** Stealth bonus */
      bonus?: string;
    };
    arcana?: {
      /** Arcana expertise */
      expertise?: boolean;
      /** Arcana proficient */
      proficient?: boolean;
      /** Arcana bonus */
      bonus?: string;
    };
    history?: {
      /** History expertise */
      expertise?: boolean;
      /** History proficient */
      proficient?: boolean;
      /** History bonus */
      bonus?: string;
    };
    investigation?: {
      /** Investigation expertise */
      expertise?: boolean;
      /** Investigation proficient */
      proficient?: boolean;
      /** Investigation bonus */
      bonus?: string;
    };
    nature?: {
      /** Nature expertise */
      expertise?: boolean;
      /** Nature proficient */
      proficient?: boolean;
      /** Nature bonus */
      bonus?: string;
    };
    religion?: {
      /** Religion expertise */
      expertise?: boolean;
      /** Religion proficient */
      proficient?: boolean;
      /** Religion bonus */
      bonus?: string;
    };
    animalHandling?: {
      /** Animal Handling expertise */
      expertise?: boolean;
      /** Animal Handling proficient */
      proficient?: boolean;
      /** Animal Handling bonus */
      bonus?: string;
    };
    insight?: {
      /** Insight expertise */
      expertise?: boolean;
      /** Insight proficient */
      proficient?: boolean;
      /** Insight bonus */
      bonus?: string;
    };
    medicine?: {
      /** Medicine expertise */
      expertise?: boolean;
      /** Medicine proficient */
      proficient?: boolean;
      /** Medicine bonus */
      bonus?: string;
    };
    perception?: {
      /** Perception expertise */
      expertise?: boolean;
      /** Perception proficient */
      proficient?: boolean;
      /** Perception bonus */
      bonus?: string;
    };
    survival?: {
      /** Survival expertise */
      expertise?: boolean;
      /** Survival proficient */
      proficient?: boolean;
      /** Survival bonus */
      bonus?: string;
    };
    deception?: {
      /** Deception expertise */
      expertise?: boolean;
      /** Deception proficient */
      proficient?: boolean;
      /** Deception bonus */
      bonus?: string;
    };
    intimidation?: {
      /** Intimidation expertise */
      expertise?: boolean;
      /** Intimidation proficient */
      proficient?: boolean;
      /** Intimidation bonus */
      bonus?: string;
    };
    performance?: {
      /** Performance expertise */
      expertise?: boolean;
      /** Performance proficient */
      proficient?: boolean;
      /** Performance bonus */
      bonus?: string;
    };
    persuasion?: {
      /** Persuasion expertise */
      expertise?: boolean;
      /** Persuasion proficient */
      proficient?: boolean;
      /** Persuasion bonus */
      bonus?: string;
    };
  };
  /** Weapons & damage cantrips */
  attacks?: {
    /** Weapons & damage cantrips: name */
    name?: string;
    /** Weapons & damage cantrips: bonus */
    bonus?: string;
    /** Weapons & damage cantrips: damage */
    damage?: string;
    /** Weapons & damage cantrips: range */
    range?: string;
    /** Weapons & damage cantrips: notes */
    notes?: string;
  }[];
  turn?: {
    /** Action (multi-line text, about 3 printed line(s); use \n for new lines) */
    action?: string;
    /** Bonus Action (multi-line text, about 2 printed line(s); use \n for new lines) */
    bonusAction?: string;
    /** Reaction (multi-line text, about 2 printed line(s); use \n for new lines) */
    reaction?: string;
    /** Move (multi-line text, about 1 printed line(s); use \n for new lines) */
    move?: string;
  };
  training?: {
    armor?: {
      /** armor training: Light */
      light?: boolean;
      /** armor training: Medium */
      medium?: boolean;
      /** armor training: Heavy */
      heavy?: boolean;
      /** armor training: Shields */
      shields?: boolean;
    };
    weapons?: {
      /** weapons training: Simple */
      simple?: boolean;
      /** weapons training: Martial */
      martial?: boolean;
    };
    /** Other weapons (multi-line text, about 1 printed line(s); use \n for new lines) */
    otherWeapons?: string;
    /** Tools (multi-line text, about 1 printed line(s); use \n for new lines) */
    tools?: string;
    /** Languages (multi-line text, about 1 printed line(s); use \n for new lines) */
    languages?: string;
  };
  /** Senses, Resistances & Active Effects (multi-line text, about 60 printed line(s); use \n for new lines) */
  sensesAndEffects?: string;
  profile?: {
    /** Portrait (image URL or data URL) */
    portrait?: string;
    /** Age */
    age?: string;
    /** Height */
    height?: string;
    /** Weight */
    weight?: string;
    /** Size */
    size?: string;
    /** Eyes */
    eyes?: string;
    /** Hair */
    hair?: string;
    /** Skin */
    skin?: string;
    /** Pronouns */
    pronouns?: string;
    /** Alignment */
    alignment?: string;
    /** Faith / Deity */
    faithDeity?: string;
    /** Homeland */
    homeland?: string;
    /** Occupation */
    occupation?: string;
    /** Marks & scars (multi-line text, about 1 printed line(s); use \n for new lines) */
    marksAndScars?: string;
    /** Clothing & style (multi-line text, about 1 printed line(s); use \n for new lines) */
    clothingAndStyle?: string;
    /** Voice & manner (multi-line text, about 1 printed line(s); use \n for new lines) */
    voiceAndManner?: string;
    /** Personality Traits (multi-line text, about 3 printed line(s); use \n for new lines) */
    personalityTraits?: string;
    /** Ideals (multi-line text, about 3 printed line(s); use \n for new lines) */
    ideals?: string;
    /** Bonds (multi-line text, about 3 printed line(s); use \n for new lines) */
    bonds?: string;
    /** Flaws (multi-line text, about 3 printed line(s); use \n for new lines) */
    flaws?: string;
    /** Backstory (multi-line text, about 60 printed line(s); use \n for new lines) */
    backstory?: string;
    /** Allies & Contacts (multi-line text, about 60 printed line(s); use \n for new lines) */
    allies?: string;
    /** Enemies & Rivals (multi-line text, about 60 printed line(s); use \n for new lines) */
    enemies?: string;
    /** Goals & Motivations (multi-line text, about 4 printed line(s); use \n for new lines) */
    goals?: string;
    /** Secrets (multi-line text, about 4 printed line(s); use \n for new lines) */
    secrets?: string;
    /** Other Notes (multi-line text, about 4 printed line(s); use \n for new lines) */
    otherNotes?: string;
  };
  /** Factions & Organizations */
  factions?: {
    /** Factions & Organizations: name */
    name?: string;
    /** Factions & Organizations: rank */
    rank?: string;
    /** Factions & Organizations: standing */
    standing?: ("Ally" | "Neutral" | "Hostile")[];
    /** Factions & Organizations: notes */
    notes?: string;
  }[];
  /** Features & traits */
  features?: {
    /** Feature name */
    name?: string;
    /** Level gained */
    level?: string;
    /** Feature source */
    from?: ("Class" | "Subclass" | "Species" | "Feat" | "Background" | "Item" | "Other")[];
    /** Action type */
    useAs?: ("Action" | "Bonus Action" | "Reaction" | "Always on")[];
    /** Uses spent (filled circles, 0–6) */
    usesSpent?: number;
    /** Uses come back on */
    recharge?: ("Short Rest" | "Long Rest" | "Other")[];
    /** What it does (multi-line text, about 60 printed line(s); use \n for new lines) */
    description?: string;
  }[];
  spellcasting?: {
    /** Casting Ability */
    castingAbility?: string;
    /** Spell Save DC */
    saveDC?: string;
    /** Spell Attack Bonus */
    spellAttackBonus?: string;
    /** Prepared (max) */
    preparedMax?: string;
    slots?: {
      l1?: {
        /** Level 1 slots total */
        total?: string;
        /** Level 1 slots spent (filled circles, 0–4) */
        spent?: number;
      };
      l2?: {
        /** Level 2 slots total */
        total?: string;
        /** Level 2 slots spent (filled circles, 0–3) */
        spent?: number;
      };
      l3?: {
        /** Level 3 slots total */
        total?: string;
        /** Level 3 slots spent (filled circles, 0–3) */
        spent?: number;
      };
      l4?: {
        /** Level 4 slots total */
        total?: string;
        /** Level 4 slots spent (filled circles, 0–3) */
        spent?: number;
      };
      l5?: {
        /** Level 5 slots total */
        total?: string;
        /** Level 5 slots spent (filled circles, 0–3) */
        spent?: number;
      };
      l6?: {
        /** Level 6 slots total */
        total?: string;
        /** Level 6 slots spent (filled circles, 0–2) */
        spent?: number;
      };
      l7?: {
        /** Level 7 slots total */
        total?: string;
        /** Level 7 slots spent (filled circles, 0–2) */
        spent?: number;
      };
      l8?: {
        /** Level 8 slots total */
        total?: string;
        /** Level 8 slots spent (filled circles, 0–1) */
        spent?: number;
      };
      l9?: {
        /** Level 9 slots total */
        total?: string;
        /** Level 9 slots spent (filled circles, 0–1) */
        spent?: number;
      };
    };
    pact?: {
      /** Pact Magic slots spent (filled circles, 0–4) */
      slotsSpent?: number;
      /** Pact Magic slot level */
      slotLevel?: string;
    };
  };
  /** Spells */
  spells?: {
    /** Spell name */
    name?: string;
    /** Spell level (0 = cantrip) */
    level?: string;
    /** Prepared */
    prepared?: boolean;
    /** Always */
    always?: boolean;
    /** Conc. */
    concentration?: boolean;
    /** Ritual */
    ritual?: boolean;
    /** V */
    verbal?: boolean;
    /** S */
    somatic?: boolean;
    /** M */
    material?: boolean;
    /** Spell source */
    from?: ("Class" | "Subclass" | "Feat" | "Species" | "Item" | "Other")[];
    /** Casting time */
    castingTime?: string;
    /** Range */
    range?: string;
    /** Duration */
    duration?: string;
    /** Attack / save */
    attackOrSave?: string;
    /** Damage / effect */
    effect?: string;
    /** Spell notes (multi-line text, about 60 printed line(s); use \n for new lines) */
    description?: string;
    /** Upcast */
    upcast?: string;
    /** Free casts spent (filled circles, 0–3) */
    freeCastsSpent?: number;
    /** Free casts come back on */
    freeCastRecharge?: ("SR" | "LR")[];
  }[];
  /** Spell levels on this page */
  spellPageLevels?: string[];
  /** Companions */
  companions?: {
    /** Name */
    name?: string;
    /** Species / Form */
    speciesForm?: string;
    /** Size */
    size?: string;
    /** Type */
    type?: string;
    /** Companion source */
    source?: ("Find Familiar" | "Wild Companion" | "Beast Master" | "Find Steed" | "Pact of the Chain" | "Summon spell" | "Other")[];
    /** AC */
    ac?: string;
    /** HP current */
    hpCurrent?: string;
    /** HP max */
    hpMax?: string;
    /** Temp HP */
    tempHp?: string;
    /** Initiative */
    initiative?: string;
    /** Speed: walk / fly / swim / climb */
    speed?: string;
    /** Passive Perc. */
    passivePerception?: string;
    abilities?: {
      /** STR score */
      str?: string;
      /** DEX score */
      dex?: string;
      /** CON score */
      con?: string;
      /** INT score */
      int?: string;
      /** WIS score */
      wis?: string;
      /** CHA score */
      cha?: string;
    };
    /** Companion attacks */
    attacks?: {
      /** Companion attacks: name */
      name?: string;
      /** Companion attacks: bonus */
      bonus?: string;
      /** Companion attacks: damage */
      damage?: string;
      /** Companion attacks: notes */
      notes?: string;
    }[];
    /** Skills (multi-line text, about 1 printed line(s); use \n for new lines) */
    skills?: string;
    /** Senses (multi-line text, about 1 printed line(s); use \n for new lines) */
    senses?: string;
    /** Resist / Immune (multi-line text, about 1 printed line(s); use \n for new lines) */
    resistances?: string;
    /** Languages (multi-line text, about 1 printed line(s); use \n for new lines) */
    languages?: string;
    /** Commands / Tricks (multi-line text, about 3 printed line(s); use \n for new lines) */
    commands?: string;
    /** Traits & notes (multi-line text, about 60 printed line(s); use \n for new lines) */
    traits?: string;
    /** Conditions */
    conditions?: string;
  }[];
  wildShape?: {
    /** Wild Shape uses spent (filled circles, 0–4) */
    usesSpent?: number;
    /** Duration */
    duration?: string;
    /** Temp HP on transform */
    tempHp?: string;
    /** Known forms */
    knownForms?: {
      /** Known forms: beast */
      beast?: string;
      /** Known forms: cr */
      cr?: string;
      /** Known forms: fly */
      fly?: string;
      /** Known forms: page */
      page?: string;
    }[];
    /** Beast forms */
    forms?: {
      /** Beast form */
      name?: string;
      /** CR */
      cr?: string;
      /** Size */
      size?: string;
      /** AC */
      ac?: string;
      /** HP */
      hp?: string;
      /** Speed: walk / fly / swim / climb */
      speed?: string;
      /** STR */
      str?: string;
      /** DEX */
      dex?: string;
      /** CON */
      con?: string;
      /** Senses */
      senses?: string;
      /** Skills */
      skills?: string;
      /** Beast attacks */
      attacks?: {
        /** Beast attacks: name */
        name?: string;
        /** Beast attacks: toHit */
        toHit?: string;
        /** Beast attacks: damage */
        damage?: string;
        /** Beast attacks: effect */
        effect?: string;
      }[];
      /** Traits (multi-line text, about 2 printed line(s); use \n for new lines) */
      traits?: string;
    }[];
  };
  /** Notes pages */
  notes?: {
    /** Session */
    session?: string;
    /** Date */
    date?: string;
    /** Where */
    where?: string;
    /** Session notes (multi-line text, about 60 printed line(s); use \n for new lines) */
    text?: string;
  }[];
  equipment?: {
    /** Armor worn (multi-line text, about 1 printed line(s); use \n for new lines) */
    armorWorn?: string;
    /** Equipment (multi-line text, about 60 printed line(s); use \n for new lines) */
    items?: string;
  };
  /** Magic items */
  magicItems?: {
    /** Attuned */
    attuned?: boolean;
    /** Magic item (multi-line text, about 1 printed line(s); use \n for new lines) */
    name?: string;
  }[];
  /** Consumables */
  consumables?: {
    /** Consumable (multi-line text, about 1 printed line(s); use \n for new lines) */
    name?: string;
    /** Uses spent (filled circles, 0–5) */
    usesSpent?: number;
  }[];
  coins?: {
    /** CP */
    cp?: string;
    /** SP */
    sp?: string;
    /** EP */
    ep?: string;
    /** GP */
    gp?: string;
    /** PP */
    pp?: string;
  };
  /** Treasure & loot (multi-line text, about 60 printed line(s); use \n for new lines) */
  treasure?: string;
}

export type FieldType = "text" | "lines" | "image" | "bool" | "count" | "set";
export interface SheetField { path: string; type: FieldType; label: string; pages: number[]; options?: string[]; max?: number; lines?: number; }

/** The sheet page exposes window.OASheet once loaded. */
export interface OASheetAPI {
  load(character: OceanAbyssCharacter): void;
  export(): OceanAbyssCharacter;
  clear(): void;
  fields: SheetField[];
}
