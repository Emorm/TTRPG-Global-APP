/**
 * Writes a Build onto a Character: everything the builder decides is regenerated, everything the
 * player added by hand on the sheet is kept.
 *
 * Generated features, spells and attacks have ids starting with `b:` and are replaced on every apply
 * (keeping how many uses were spent). Starting equipment is added once (applyStartingEquipment).
 */
import { findArmor, findWeapon } from '../../content/srd/equipment';
import type { Size } from '../../content/types';
import { abilityModifier, formatModifier, proficiencyBonus } from '../abilities';
import { newId } from '../factory';
import type { Attack, Character, CharacterClass, Feature, Item, Skill, Spell } from '../types';
import type { Build } from './build';
import type { Library } from './library';
import { resolve, type Resolution } from './resolve';

export const BUILD_PREFIX = 'b:';
const isGenerated = (id: string) => id.startsWith(BUILD_PREFIX);

const SIZE_NAMES: Record<Size, string> = { tiny: 'Tiny', small: 'Small', medium: 'Medium', large: 'Large' };

/** AC from equipped armor and shield (+ the Defense fighting style), or the best Unarmored Defense. */
export function computeArmorClass(c: Pick<Character, 'abilities' | 'inventory'>, featureIds: { id: string; classId?: string }[]): { ac: number; shield: boolean } {
  const dex = abilityModifier(c.abilities.dex);
  const equipped = c.inventory.filter((i) => i.equipped).map((i) => findArmor(i.name)).filter((a) => a !== undefined);
  const body = equipped.filter((a) => a.category !== 'shields').sort((a, b) => b.ac - a.ac)[0];
  const shield = equipped.some((a) => a.category === 'shields');
  let ac: number;
  if (body) {
    ac = body.ac + (body.dexCap === undefined ? dex : Math.min(dex, body.dexCap));
    // Defense fighting style: +1 AC while wearing armor.
    if (featureIds.some((f) => f.id === 'defense')) ac += 1;
  } else {
    ac = 10 + dex;
    for (const f of featureIds) {
      if (f.id !== 'unarmored-defense') continue;
      if (f.classId === 'barbarian') ac = Math.max(ac, 10 + dex + abilityModifier(c.abilities.con));
      if (f.classId === 'monk' && !shield) ac = Math.max(ac, 10 + dex + abilityModifier(c.abilities.wis));
    }
  }
  return { ac: ac + (shield ? 2 : 0), shield };
}

/** Attack rows for weapons in the inventory the builder recognizes. */
export function weaponAttacks(c: Pick<Character, 'abilities' | 'inventory' | 'level'>, res: Pick<Resolution, 'grants'>): Attack[] {
  const pb = proficiencyBonus(c.level);
  const str = abilityModifier(c.abilities.str);
  const dex = abilityModifier(c.abilities.dex);
  const attacks: Attack[] = [];
  const seen = new Set<string>();
  for (const item of c.inventory) {
    const w = findWeapon(item.name);
    if (!w || seen.has(w.name)) continue;
    seen.add(w.name);
    const finesse = w.properties.includes('Finesse');
    const mod = w.ranged ? dex : finesse ? Math.max(str, dex) : str;
    const proficient = res.grants.weapons.has(w.category) || res.grants.otherWeapons.has(w.name);
    const range = w.properties.find((p) => p.startsWith('Ammunition') || p.startsWith('Thrown'))?.replace(/^\D+/, '').replace(')', '') ?? (w.properties.includes('Reach') ? '10 ft' : '5 ft');
    const notes = [...w.properties, res.grants.masteries.has(w.name) ? `Mastery: ${w.mastery[0].toUpperCase()}${w.mastery.slice(1)}` : ''].filter(Boolean).join(', ');
    const [dice, type] = w.damage.split(' ');
    attacks.push({
      id: `${BUILD_PREFIX}weapon:${w.name}`,
      name: w.name,
      bonus: formatModifier(mod + (proficient ? pb : 0)),
      damage: `${dice}${mod ? formatModifier(mod) : ''} ${type}`,
      range,
      notes,
    });
  }
  return attacks;
}

export function applyBuild(ch: Character, build: Build, lib: Library, res: Resolution = resolve(build, lib)): Character {
  const species = build.speciesId ? lib.species[build.speciesId] : undefined;
  const bg = build.backgroundId ? lib.backgrounds[build.backgroundId] : undefined;
  const first = res.classes[0];

  const classes: CharacterClass[] = res.classes.map((c) => ({
    classId: c.def.id,
    name: c.def.name,
    level: c.level,
    subclass: c.subclassName,
    hitDie: c.def.hitDie,
    caster: c.spellcasting && c.level >= (c.spellcasting.fromLevel ?? 1) ? c.spellcasting.kind : 'none',
    spellAbility: c.spellcasting?.ability,
  }));

  // ---- Features (keep spent uses) ----
  const oldFeatures = new Map(ch.features.map((f) => [f.id, f]));
  const generatedFeatures: Feature[] = res.features
    .filter((f) => !f.hidden)
    .map((f) => {
      const id = `${BUILD_PREFIX}${f.key}`;
      const old = oldFeatures.get(id);
      return {
        id,
        name: f.name,
        source: f.source,
        description: f.text,
        level: f.level,
        origin: f.origin,
        activation: f.activation,
        uses: f.uses ? { ...f.uses, used: Math.min(old?.uses?.used ?? 0, f.uses.max) } : undefined,
      };
    });

  // ---- Spells ----
  const oldSpells = new Map(ch.spells.map((s) => [s.id, s]));
  const bySpell = new Map<string, Spell>();
  const castingAbility = first?.spellcasting?.ability;
  const addSpell = (id: string, opts: { prepared: boolean; alwaysPrepared: boolean; origin: Spell['origin']; ability?: string; source: string }) => {
    const def = lib.spells[id];
    if (!def) return;
    const sid = `${BUILD_PREFIX}${id}`;
    const existing = bySpell.get(sid);
    if (existing && (existing.alwaysPrepared || !opts.alwaysPrepared) && (existing.prepared || !opts.prepared)) return;
    const abilityNote = opts.ability && opts.ability !== castingAbility ? `Casts with ${opts.ability.toUpperCase()}. ` : '';
    bySpell.set(sid, {
      id: sid,
      name: def.name,
      level: def.level,
      prepared: opts.prepared || def.level === 0,
      alwaysPrepared: def.level > 0 && opts.alwaysPrepared ? true : undefined,
      concentration: def.concentration,
      ritual: def.ritual,
      notes: `${abilityNote}${def.text}`,
      origin: opts.origin,
      castingTime: def.castingTime,
      range: def.range,
      duration: def.duration,
      components: { v: def.components.v, s: def.components.s, m: !!def.components.m },
      attackOrSave: def.attackOrSave ?? oldSpells.get(sid)?.attackOrSave,
      effect: def.effect,
      upcast: def.upcast,
    });
  };
  for (const c of res.choices) {
    if (c.key.endsWith('/spellbook')) for (const id of c.picks) addSpell(id, { prepared: false, alwaysPrepared: false, origin: 'class', source: c.owner });
  }
  for (const s of res.spells) {
    const fromClassList = s.choiceKey?.endsWith('/prepared') || s.choiceKey?.endsWith('/cantrips');
    addSpell(s.id, { prepared: true, alwaysPrepared: !fromClassList && s.alwaysPrepared, origin: s.origin, ability: s.ability, source: s.source });
  }

  // ---- Skills ----
  const skills: Partial<Record<Skill, 0 | 1 | 2>> = {};
  for (const s of res.grants.skills) skills[s] = 1;
  for (const s of res.grants.expertise) skills[s] = 2;

  // ---- HP: keep damage taken ----
  const damage = Math.max(0, ch.hp.max - ch.hp.current);
  const hp = { ...ch.hp, max: res.maxHp, current: Math.max(0, Math.min(res.maxHp, res.maxHp - damage)) };

  const senses = [res.grants.darkvision ? `Darkvision ${res.grants.darkvision} ft` : '', ...res.grants.senses].filter(Boolean).join('; ');
  const union = <T extends string>(a: T[], b: Iterable<string>) => [...new Set([...a, ...(b as Iterable<T>)])];

  const base: Character = {
    ...ch,
    species: species?.name ?? ch.species,
    className: first?.def.name ?? ch.className,
    subclass: first?.subclassName,
    background: bg?.name ?? ch.background,
    size: SIZE_NAMES[build.size ?? species?.sizes[0] ?? 'medium'],
    level: res.level,
    classes,
    casterType: classes[0]?.caster,
    spellcastingAbility: classes.find((c) => c.spellAbility && c.caster !== 'none')?.spellAbility,
    abilities: res.abilities,
    savingThrows: [...res.grants.saves],
    skills,
    speed: (species?.speed ?? 30) + res.grants.speed,
    hp,
    hitDice: { die: first?.def.hitDie ?? ch.hitDice.die, spent: Math.min(ch.hitDice.spent, res.level) },
    features: [...ch.features.filter((f) => !isGenerated(f.id)), ...generatedFeatures],
    spells: [...ch.spells.filter((s) => !isGenerated(s.id)), ...bySpell.values()],
    training: {
      armor: [...res.grants.armor],
      weapons: [...res.grants.weapons],
      otherWeapons: [...res.grants.otherWeapons].join(', '),
      tools: [...res.grants.tools].join(', '),
      languages: [...res.grants.languages].join(', '),
    },
    senses,
    defenses: {
      ...ch.defenses,
      resistances: union(ch.defenses.resistances, res.grants.resistances),
      immunities: union(ch.defenses.immunities, res.grants.immunities),
      conditionImmunities: union(ch.defenses.conditionImmunities, res.grants.conditionImmunities),
    },
    build,
    updatedAt: Date.now(),
  };
  const { ac, shield } = computeArmorClass(base, res.features);
  return {
    ...base,
    armorClass: ac,
    shield,
    attacks: [...ch.attacks.filter((a) => !isGenerated(a.id)), ...weaponAttacks(base, res)],
  };
}

/** The starting items and gold the build's equipment picks give. */
export function startingEquipment(build: Build, lib: Library): { items: Item[]; gold: number } {
  const items: Item[] = [];
  let gold = 0;
  const sources = [
    { eq: build.classes[0] ? lib.classes[build.classes[0].classId]?.equipment : undefined, pick: build.equipment.classPick },
    { eq: build.backgroundId ? lib.backgrounds[build.backgroundId]?.equipment : undefined, pick: build.equipment.backgroundPick },
  ];
  for (const { eq, pick } of sources) {
    if (!eq) continue;
    if (pick === 'gold') {
      gold += eq.goldInstead;
      continue;
    }
    gold += eq.gold;
    for (const raw of eq.items) {
      // "Gaming Set (same as above)" and the like become the tool the player picked.
      const toolPick = build.choices['bg/tool']?.[0];
      const it = toolPick && /same as above/i.test(raw.name) ? { ...raw, name: toolPick } : raw;
      const armor = findArmor(it.name);
      const weapon = findWeapon(it.name);
      items.push({
        id: newId(),
        name: it.name,
        kind: it.kind ?? 'gear',
        quantity: it.quantity ?? 1,
        weight: it.weight ?? armor?.weight ?? weapon?.weight ?? 0,
        equipped: !!armor || !!weapon,
        requiresAttunement: false,
        attuned: false,
        notes: '',
      });
    }
  }
  return { items, gold };
}

/** Add the starting equipment once, then re-apply the build (AC and attacks depend on it). */
export function applyStartingEquipment(ch: Character, build: Build, lib: Library): Character {
  if (build.equipment.applied) return applyBuild(ch, build, lib);
  const { items, gold } = startingEquipment(build, lib);
  const nextBuild: Build = { ...build, equipment: { ...build.equipment, applied: true } };
  const withItems: Character = { ...ch, inventory: [...ch.inventory, ...items], currency: { ...ch.currency, gp: ch.currency.gp + gold } };
  return applyBuild(withItems, nextBuild, lib);
}
