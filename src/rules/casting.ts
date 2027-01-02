/**
 * Casting a spell from the sheet: which ways are open right now (free use, spell slot, Pact slot, at
 * will, ritual), spending the right resource, and keeping track of Concentration (one spell at a time,
 * a Constitution save when you take damage, lost when you drop to 0 HP or are Incapacitated).
 * Pure functions: they return a new Character and events for the UI.
 */
import { thrallTempHp } from './warlock';
import { sumMods } from './modifiers';
import { featureCost, spendFeature, spendUses } from './resources';
import { saveBonus } from './proficiency';
import { pactSlots, pactSlotsAvailable, slotsAvailable, spellSlots } from './spellcasting';
import type { Character, Spell, SpellCasting } from './types';
import { afterSchoolCast, type SchoolCastEvent } from './wizardSchools';
import { divineInterventionFor } from './cleric';
import { naturalRecoveryFor } from './druid';
import { psionicSorceryFor } from './sorcerer';
import { majestyCommandFor } from './bard';

export type CastWay =
  | { kind: 'atWill' }
  | { kind: 'ritual' }
  /** `level`/`cost`: a free cast raised with extra points (2014 Four Elements: 1 more ki per level). */
  /**
   * `featureName`: the feature paying it, when it isn't Divine Intervention (Natural Recovery);
   * `keepsMaterial`: that cast still needs its Material components (Divine Intervention's doesn't).
   */
  /** `points`: uses of `featureId` it spends (Psionic Sorcery: Sorcery Points equal to the spell level). `noCost`: it spends nothing (Mantle of Majesty's Command). */
  | { kind: 'free'; left: number; max: number; level?: number; cost?: number; featureId?: string; featureName?: string; keepsMaterial?: boolean; points?: number; noCost?: boolean }
  | { kind: 'slot'; level: number; left: number }
  | { kind: 'pact'; level: number; left: number };

export type CastEvent =
  /** Casting this ended Concentration on another spell. */
  | { type: 'concentrationEnded'; name: string }
  | { type: 'concentrating'; name: string }
  | { type: 'cast'; name: string; level: number; way: CastWay['kind'] }
  | SchoolCastEvent;

/** How a spell is cast; hand-added spells use slots (Pact slots for a Warlock). */
export function spellCasting(c: Character, spell: Spell): SpellCasting {
  if (spell.cast) return spell.cast;
  if (spell.level === 0) return { mode: 'atWill' };
  const pactOnly = pactSlots(c).count > 0 && spellSlots(c).length === 0;
  return { mode: pactOnly ? 'pact' : 'slot' };
}

/**
 * Slots cast only prepared spells (2024): an unprepared spellbook ritual is ritual-only. Always-prepared
 * spells and spells a feature lets you cast free or with slots (Magic Initiate) are ready too.
 */
export function slotReady(spell: Spell): boolean {
  return spell.level === 0 || spell.prepared || !!spell.alwaysPrepared || spell.cast?.mode === 'free' || spell.cast?.mode === 'atWill';
}

/**
 * Every way the spell can be cast right now, cheapest first: at will, free use, ritual (if it has the
 * tag; costs 10 extra minutes), then Pact slots and spell slots at each level from the spell's own.
 * In 2024 rules Pact slots and spell slots can both cast any spell you have prepared.
 */
export function castWays(c: Character, spell: Spell): CastWay[] {
  const how = spellCasting(c, spell);
  if (how.mode === 'atWill') return [{ kind: 'atWill' }];
  const ways: CastWay[] = [];
  const feature = how.mode === 'free' && how.featureId ? c.features.find((f) => f.id === how.featureId) : undefined;
  const paid = feature && !feature.uses ? featureCost(c, feature) : undefined;
  if (feature?.uses) ways.push({ kind: 'free', left: Math.max(0, feature.uses.max - feature.uses.used), max: feature.uses.max });
  // A feature without uses that spends another's (Shadow Arts: 1 Focus Point per Darkness).
  else if (paid?.owner.uses) {
    const per = paid.amount || 1;
    const pool = Math.max(0, paid.owner.uses.max - paid.owner.uses.used);
    ways.push({ kind: 'free', left: Math.floor(pool / per), max: Math.floor(paid.owner.uses.max / per) });
    // Four Elements (2014): extra ki raises a discipline spell 1 level per point, up to a total cap.
    const cap = spell.upcast && spell.level > 0 && /\/disciplines:/.test(feature?.id ?? "") ? disciplineKiCap(c) : 0;
    for (let level = spell.level + 1, cost = per + 1; level <= 9 && cost <= cap; level++, cost++) {
      ways.push({ kind: 'free', level, cost, left: Math.floor(pool / cost), max: Math.floor(paid.owner.uses.max / cost) });
    }
  }
  else if (how.mode === 'free' && how.free && !how.slotOnce) ways.push({ kind: 'free', left: Math.max(0, how.free.max - how.free.used), max: how.free.max });
  // 2024: a prepared Ritual spell can be cast as a ritual; a Wizard's Ritual Adept also casts the
  // rituals in the spellbook that aren't prepared.
  const adept = spell.classId === 'wizard' && c.features.some((f) => f.name === 'Ritual Adept');
  if (spell.ritual && (spell.prepared || adept)) ways.push({ kind: 'ritual' });
  // Cleric 10, Divine Intervention: any Cleric spell of level 1–5 (not a Reaction), free, once per Long Rest.
  const intervention = divineInterventionFor(c, spell);
  if (intervention) ways.push({ kind: 'free', left: 1, max: 1, featureId: intervention.id });
  // Circle of the Land 6, Natural Recovery: one level 1+ Circle of the Land spell free, once per Long Rest.
  const recovery = naturalRecoveryFor(c, spell);
  if (recovery?.uses) ways.push({ kind: 'free', left: Math.max(0, recovery.uses.max - recovery.uses.used), max: recovery.uses.max, featureId: recovery.id, featureName: recovery.name, keepsMaterial: true });
  // Mantle of Majesty (Glamour): Command without a slot while the majesty lasts.
  const majesty = majestyCommandFor(c, spell);
  if (majesty) ways.push({ kind: 'free', left: 1, max: 1, featureId: majesty.id, featureName: majesty.name, keepsMaterial: true, noCost: true });
  // Psionic Sorcery (Aberrant): a Psionic Spell for Sorcery Points equal to its level (no V or S; costly Materials still needed).
  const psionic = slotReady(spell) ? psionicSorceryFor(c, spell) : undefined;
  if (psionic?.pool.uses) {
    const left = Math.max(0, psionic.pool.uses.max - psionic.pool.uses.used);
    ways.push({ kind: 'free', left: Math.floor(left / psionic.cost), max: Math.floor(psionic.pool.uses.max / psionic.cost), featureId: psionic.pool.id, featureName: psionic.feature.name, keepsMaterial: true, points: psionic.cost });
  }
  if (how.mode === 'free' && !how.slots) return ways;
  if (!slotReady(spell)) return ways;
  // Once per Long Rest with a slot (2014 Bewitching Whispers): no slot ways once the use is spent.
  if (how.slotOnce && how.free && how.free.used >= how.free.max) return ways;
  const pact = pactSlots(c);
  if (pact.count > 0 && pact.level >= spell.level) ways.push({ kind: 'pact', level: pact.level, left: pactSlotsAvailable(c) });
  spellSlots(c).forEach((max, i) => {
    const level = i + 1;
    if (max > 0 && level >= spell.level) ways.push({ kind: 'slot', level, left: slotsAvailable(c, level) });
  });
  return ways;
}

/**
 * Why no spell can be cast right now (2024): while raging, or in a Wild Shape form (Beast Spells at
 * Druid level 18 lifts that, except for spells with a costly material component). Polymorph forms
 * can't cast either. A spell whose granting feature says it can be cast in Wild Shape (Circle of the
 * Moon spells) always can. 2014 Beast Spells gives no Material components at all; the 2014 Archdruid
 * adds those without a cost. Undefined when casting is fine.
 */
export function castingBlocked(c: Character, material?: string, spell?: Pick<Spell, 'from'>): 'rage' | 'wildShape' | 'polymorph' | undefined {
  // The Rage itself, not Rage of the Gods.
  if ((c.effects ?? []).some((e) => /^rage(?: \(2014\))?$/i.test(e.name))) return 'rage';
  const form = c.wildShape?.active;
  if (!form) return undefined;
  if (form.how === 'polymorph') return 'polymorph';
  // The granting feature, or the visible one a hidden later batch belongs to ("Circle of the Moon Spells (level 5)").
  const from = spell?.from ? c.features.find((f) => f.name === spell.from || spell.from!.startsWith(`${f.name} (`)) : undefined;
  if (from && /\bcast (?:them|these spells|it) while in (?:a )?Wild Shape\b/i.test(from.description ?? '')) return undefined;
  const beastSpells = c.features.find((f) => /^beast spells\b/i.test(f.name));
  const costly = /\d[\d,]*\+?\s*GP/i.test(material ?? '');
  const legacy = !!beastSpells && /2014/.test(`${beastSpells.name} ${beastSpells.source}`);
  const legacyArchdruid = c.features.some((f) => /^archdruid\b/i.test(f.name) && /2014/.test(`${f.name} ${f.source}`));
  if (legacy && material && !legacyArchdruid) return 'wildShape';
  return beastSpells && !costly ? undefined : 'wildShape';
}

/**
 * The way to offer first: one that can be used now, a normal casting before a ritual (which takes
 * 10 minutes longer); the first way when none can be used.
 */
export function defaultWayIndex(ways: CastWay[]): number {
  const ok = (w: CastWay) => !('left' in w) || w.left > 0;
  const i = ways.findIndex((w) => ok(w) && w.kind !== 'ritual');
  if (i >= 0) return i;
  return Math.max(0, ways.findIndex(ok));
}

/** Ways that can be used now (a free use or slot left). */
export function usableWays(c: Character, spell: Spell): CastWay[] {
  return castWays(c, spell).filter((w) => !('left' in w) || w.left > 0);
}

/** The slot level a way casts at (a free use or ritual casts at the spell's own level). */
export function castLevel(spell: Spell, way: CastWay): number {
  return way.kind === 'slot' || way.kind === 'pact' ? way.level : way.kind === 'free' && way.level ? way.level : spell.level;
}

/**
 * Way of the Four Elements (2014): most ki one discipline spell may cost with extra points for a higher
 * level: 3 at Monk level 5, 4 at 9, 5 at 13, 6 at 17 (0 = no raising).
 */
export function disciplineKiCap(c: Character): number {
  if (!c.features.some((f) => /spend extra ki to cast a discipline spell/i.test(f.description ?? ''))) return 0;
  const monk = c.classes?.find((x) => /^monk/.test(x.classId))?.level ?? (/monk/i.test(c.className) ? c.level : 0);
  return monk >= 17 ? 6 : monk >= 13 ? 5 : monk >= 9 ? 4 : monk >= 5 ? 3 : 0;
}

/** Casting `spell` now would end Concentration on this other spell. */
export function breaksConcentration(c: Character, spell: Spell, level?: number): string | undefined {
  if (!spell.concentration || !c.concentration || c.concentration.spellId === spell.id) return undefined;
  if (level !== undefined && !concentrationAtSlot(spell, level)) return undefined;
  return c.concentration.name;
}

/**
 * The slot level from which the spell needs no Concentration, read from its upcast text (Bestow Curse:
 * "level 5–6: 8 hours without Concentration"; 2014: "From 5th level up it does not need Concentration").
 */
export function noConcentrationFrom(spell: Pick<Spell, 'upcast'>): number | undefined {
  const up = spell.upcast ?? '';
  const m = /level (\d)[^;.]*?without Concentration/i.exec(up) ?? /from (\d)(?:st|nd|rd|th)? level (?:up|or higher)[^.;]*?(?:does not|doesn['’]t) need Concentration/i.exec(up);
  return m ? +m[1] : undefined;
}

/** Cast at this slot level, the spell needs Concentration. */
export function concentrationAtSlot(spell: Pick<Spell, 'concentration' | 'upcast'>, level: number): boolean {
  if (!spell.concentration) return false;
  const from = noConcentrationFrom(spell);
  return from === undefined || level < from;
}

/** This way of casting may go without Concentration (a free cast of Favored Enemy, Remastered). */
export function canSkipConcentration(c: Character, spell: Spell, way: CastWay): boolean {
  // Create Thrall (Great Old One 14): Summon Aberration without Concentration, however it is cast.
  if (spell.concentration && thrallTempHp(c, spell) !== undefined) return true;
  return !!spell.concentration && way.kind === 'free' && !!spellCasting(c, spell).skipConcentration;
}

/** Cast a spell: spend the resource, start Concentration (ending the old one). Undefined if the way isn't open. */
export function castSpell(c: Character, spellId: string, way: CastWay, opts: { concentrate?: boolean; /** Cast as a Circle spell whose Circle version needs no Concentration. */ circleNoConcentration?: boolean } = {}): { character: Character; events: CastEvent[] } | undefined {
  const spell = c.spells.find((s) => s.id === spellId);
  if (!spell) return undefined;
  const same = (w: CastWay) =>
    w.kind === way.kind &&
    ('level' in w || 'level' in way ? 'level' in w && 'level' in way && w.level === way.level : true) &&
    (w.kind === 'free' ? w.featureId === (way as { featureId?: string }).featureId : true);
  if (!usableWays(c, spell).some(same)) return undefined;
  let next: Character = { ...c, updatedAt: Date.now() };
  if (way.kind === 'free' && way.noCost) {
    // Nothing to pay (Mantle of Majesty's Command).
  } else if (way.kind === 'free' && way.featureId) {
    const spent = spendUses(next, way.featureId, way.points ?? 1);
    if (!spent) return undefined;
    next = spent;
  } else if (way.kind === 'free' && spellCasting(c, spell).featureId) {
    const fid = spellCasting(c, spell).featureId;
    const feature = c.features.find((f) => f.id === fid);
    const raised = way.cost && feature ? featureCost(c, feature) : undefined;
    const paid = raised ? spendUses(next, raised.featureId, way.cost!) : feature && !feature.uses ? spendFeature(next, feature) : undefined;
    if (paid) next = paid;
    else next.features = c.features.map((f) => (f.id === fid && f.uses ? { ...f, uses: { ...f.uses, used: f.uses.used + 1 } } : f));
  } else if (way.kind === 'free') {
    const how = spellCasting(c, spell);
    const free = how.free!;
    next.spells = free.once && free.used + 1 >= free.max ? c.spells.filter((s) => s.id !== spellId) : c.spells.map((s) => (s.id === spellId ? { ...s, cast: { ...how, free: { ...free, used: free.used + 1 } } } : s));
  } else if (way.kind === 'pact') {
    next.pactSlotsUsed = c.pactSlotsUsed + 1;
  } else if (way.kind === 'slot') {
    const used = [...c.slotsUsed];
    while (used.length < way.level) used.push(0);
    used[way.level - 1] += 1;
    next.slotsUsed = used;
  }
  // Once per Long Rest with a slot: the slot paid, the use is spent too.
  const howCast = spellCasting(c, spell);
  if ((way.kind === 'pact' || way.kind === 'slot') && howCast.slotOnce && howCast.free) next.spells = (next.spells ?? c.spells).map((s) => (s.id === spellId ? { ...s, cast: { ...howCast, free: { ...howCast.free!, used: howCast.free!.used + 1 } } } : s));
  const events: CastEvent[] = [{ type: 'cast', name: spell.name, level: castLevel(spell, way), way: way.kind }];
  // Arcane Ward, Expert Divination: spells cast with a spell slot.
  const school = afterSchoolCast(next, spell, way.kind === 'slot' || way.kind === 'pact' ? castLevel(spell, way) : undefined);
  next = school.character;
  events.push(...school.events);
  // Bestow Curse with a level 5+ slot: no Concentration at that level.
  if (spell.concentration && concentrationAtSlot(spell, castLevel(spell, way)) && !opts.circleNoConcentration && !(opts.concentrate === false && canSkipConcentration(c, spell, way))) {
    const old = breaksConcentration(c, spell);
    if (old) events.push({ type: 'concentrationEnded', name: old });
    next.concentration = { spellId: spell.id, name: spell.name, level: castLevel(spell, way) };
    events.push({ type: 'concentrating', name: spell.name });
  }
  return { character: next, events };
}

/** Settle the owed Concentration save with a rolled total: keep the spell (clearing the DC) or lose it. */
export function resolveConcentrationSave(c: Character, total: number): { character: Character; kept: boolean } {
  const conc = c.concentration;
  if (!conc?.checkDC) return { character: c, kept: true };
  const kept = total >= conc.checkDC;
  return { character: { ...c, concentration: kept ? { spellId: conc.spellId, name: conc.name } : undefined, updatedAt: Date.now() }, kept };
}

export function endConcentration(c: Character): Character {
  if (!c.concentration) return c;
  return { ...c, concentration: undefined, updatedAt: Date.now() };
}

/** Free uses come back on a rest of their kind (a Long Rest brings back both). */
export function rechargeSpellUses(spells: Spell[], on: 'short' | 'long'): Spell[] {
  return spells.map((s) =>
    s.cast?.free && !s.cast.free.once && s.cast.free.used > 0 && (on === 'long' || s.cast.free.recharge === 'short')
      ? { ...s, cast: { ...s.cast, free: { ...s.cast.free, used: 0 } } }
      : s,
  );
}

export function setSpellUsesUsed(c: Character, spellId: string, used: number): Character {
  return {
    ...c,
    spells: c.spells.map((s) =>
      s.id === spellId && s.cast?.free ? { ...s, cast: { ...s.cast, free: { ...s.cast.free, used: Math.min(Math.max(used, 0), s.cast.free.max) } } } : s,
    ),
    updatedAt: Date.now(),
  };
}

/** 2024: DC 10 or half the damage (round down), whichever is higher, up to 30. */
export function concentrationDC(damage: number): number {
  return Math.min(30, Math.max(10, Math.floor(Math.max(0, damage) / 2)));
}

/** Constitution saving throw bonus for Concentration (proficiency if the character has the save). */
export function concentrationSaveBonus(c: Character): number {
  return saveBonus(c, 'con') + sumMods(c, 'concentration').flat;
}

/** Things that end Concentration on their own: 0 HP, Incapacitated (or a condition that includes it). */
export function concentrationLost(c: Character): boolean {
  if (c.hp.current === 0) return true;
  return c.conditions.some((x) => x === 'incapacitated' || x === 'paralyzed' || x === 'petrified' || x === 'stunned' || x === 'unconscious');
}
