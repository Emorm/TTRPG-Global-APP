/**
 * Every ready-made character at every level (1–20), checked the way a player at the table would:
 * the numbers worked out by hand from the rules, the spells and features complete, items changing
 * what they should, and the printed sheet saying exactly what the app says.
 */
import { describe, expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { PREMADES } from '../../content/premades';
import {
  abilityModifier,
  ABILITIES,
  formatModifier,
  initiativeBonus,
  newCharacter,
  passivePerception,
  proficiencyBonus,
  saveBonus,
  skillBonus,
  spellAttackBonus,
  spellSaveDC,
  type Character,
  type Item,
} from '../../rules';
import { featureRollExpression, parseAttackBonus, damageRoll } from '../../rules/attacks';
import { applyStartingEquipment, buildLibrary, premadeBuild, refreshCharacter } from '../../rules/builder';
import { fixedMaxHp } from '../../rules/factory';
import { combineItems, itemFromDef, stripItems, summarizeItems } from '../../rules/items';
import { canAttune, maxAttuned } from '../../rules/inventory';
import { pactSlots, spellSlots } from '../../rules/spellcasting';
import { toOceanAbyss } from '../ocean/toOcean';
import { buildSheetHtml, defaultPrintOptions, presetOptions } from '../sheet';

const lib = buildLibrary(BUILT_IN_PACKS);
const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);

function premade(id: string, level: number): Character {
  const p = PREMADES.find((x) => x.id === id)!;
  return refreshCharacter(applyStartingEquipment(newCharacter({ name: p.name, premade: p.id }), premadeBuild(p, lib, level), lib), lib);
}

/** The sheet's JSON with the parts these checks read (toOceanAbyss always fills them). */
type Printed = {
  combat: Record<string, string>;
  hp: Record<string, string>;
  abilities: Record<string, { score: string; save: { bonus: string } }>;
  skills: Record<string, { bonus: string }>;
};
const asPrinted = (o: unknown) => o as Printed;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

describe.each(PREMADES.map((p) => p.id))('%s at every level', (id) => {
  it.each(LEVELS)('level %i: the app is right and the print matches it', (level) => {
    const ch = premade(id, level);
    const problems: string[] = [];
    const check = (ok: boolean, what: string) => {
      if (!ok) problems.push(what);
    };
    const pb = proficiencyBonus(level);

    // ---- The character itself ----
    check(ch.level === level, `level ${ch.level}`);
    check((ch.classes ?? []).reduce((n, c) => n + c.level, 0) === level || !ch.classes?.length, 'class levels add up');
    for (const a of ABILITIES) check(ch.abilities[a] >= 3 && ch.abilities[a] <= (level >= 19 ? 30 : 20), `${a} score ${ch.abilities[a]}`);
    const base = fixedMaxHp(ch.hitDice.die, level, ch.abilities.con);
    // Boon of Fortitude: a flat +40 on top of any per-level bonus.
    const extra = ch.hp.max - base - (ch.features.some((f) => f.name === 'Boon of Fortitude') ? 40 : 0);
    check(extra >= 0 && extra % level === 0, `HP ${ch.hp.max} vs ${base} by the rules (difference ${extra} is not a whole bonus per level)`);
    check(ch.hp.current === ch.hp.max, 'starts at full HP');
    for (const a of ABILITIES) {
      const plain = abilityModifier(ch.abilities[a]) + (ch.savingThrows.includes(a) ? pb : 0);
      // Only features that say so change a save (Aura of Protection, Disciplined Survivor's re-roll is not a bonus).
      if (saveBonus(ch, a) !== plain && !ch.features.some((f) => /saving throw/i.test(f.description))) problems.push(`${a} save ${saveBonus(ch, a)} ≠ ${plain}`);
    }
    if (id === 'paladin' && level >= 6) for (const a of ABILITIES) check(saveBonus(ch, a) >= abilityModifier(ch.abilities[a]) + (ch.savingThrows.includes(a) ? pb : 0) + Math.max(1, abilityModifier(ch.abilities.cha)), `Aura of Protection on ${a} save`);
    if (ch.spellcastingAbility || ch.spells.length) {
      const dc = spellSaveDC(ch);
      if (dc !== undefined) {
        const ab = ch.spellcastingAbility!;
        if (ab) check(dc === 8 + pb + abilityModifier(ch.abilities[ab]), `spell DC ${dc}`);
        if (ab) check(spellAttackBonus(ch) === pb + abilityModifier(ch.abilities[ab]), `spell attack ${spellAttackBonus(ch)}`);
      }
    }

    // Spells: real, not twice, not above the slots the character has.
    const slots = spellSlots(ch);
    const pact = pactSlots(ch);
    const top = Math.max(slots.length, pact.count ? pact.level : 0);
    const seen = new Set<string>();
    for (const s of ch.spells) {
      const key = `${s.spellId ?? s.name}|${s.origin ?? ''}|${s.from ?? ''}|${s.classId ?? ''}`;
      check(!seen.has(key), `spell ${s.name} listed twice`);
      seen.add(key);
      if (s.spellId) check(!!lib.spells[s.spellId], `spell ${s.name} (${s.spellId}) not in the library`);
      // Mystic Arcanum: one free cast a day, no slot, so above the slots is right.
      const arcanum = s.cast?.mode === 'free' && !s.cast.slots;
      if (s.origin === 'class' && s.level > 0 && !arcanum) check(s.level <= top, `${s.name} (level ${s.level}) above the highest slot ${top}`);
      check(!!s.name.trim(), 'a spell without a name');
    }

    // Features: named, explained, every roll worked out.
    for (const f of ch.features) {
      check(!!f.name.trim(), 'a feature without a name');
      check(!!f.description?.trim(), `${f.name} (${f.source}) has no text`);
      check(!/\{at:|\{[a-z]+\}/.test(f.description ?? ""), `${f.name} text has an unfilled placeholder`);
      // A roll without dice is an effect offered on a hit (Stunning Strike).
      if (f.roll?.dice) {
        const expr = featureRollExpression(ch, f.roll);
        check(/^[\dd+\-× ]+$/.test(expr) && /\d/.test(expr), `${f.name} roll "${expr}"`);
        if (f.roll.also) check(/^\d+d\d+/.test(f.roll.also.dice), `${f.name} second roll "${f.roll.also.dice}"`);
      }
      if (f.uses) check((f.uses.max ?? 1) >= 1, `${f.name} uses ${f.uses.max}`);
    }

    // Attacks: a bonus and a damage roll the dice roller can read.
    for (const a of ch.attacks) {
      if (a.bonus) check(!!parseAttackBonus(a.bonus), `${a.name} bonus "${a.bonus}"`);
      if (a.damage && /\dd\d/.test(a.damage)) check(!!damageRoll(a.damage), `${a.name} damage "${a.damage}"`);
    }

    // ---- The print says what the app says ----
    const d = defaultPrintOptions(ch);
    const full = presetOptions(ch, d, 'full');
    const oa = asPrinted(toOceanAbyss(ch, lib.beasts, { ...full, items: lib.items, classes: lib.classes, statBlocks: full.statBlocks }));
    check(oa.combat.ac === String(ch.armorClass), `AC printed ${oa.combat.ac}, app ${ch.armorClass}`);
    check(oa.hp.max === String(ch.hp.max), `HP printed ${oa.hp.max}, app ${ch.hp.max}`);
    check(oa.combat.proficiencyBonus === formatModifier(pb), 'proficiency bonus');
    check(oa.combat.initiative === formatModifier(initiativeBonus(ch)), 'initiative');
    check(oa.combat.passivePerception === String(passivePerception(ch)), `Passive Perception printed ${oa.combat.passivePerception}, app ${passivePerception(ch)}`);
    for (const a of ABILITIES) {
      check(oa.abilities[a].score === String(ch.abilities[a]), `${a} score printed`);
      check(oa.abilities[a].save.bonus === formatModifier(saveBonus(ch, a)), `${a} save printed`);
    }
    for (const [s, v] of Object.entries(oa.skills)) check(v.bonus === formatModifier(skillBonus(ch, s as never)), `${s} printed`);
    const html = buildSheetHtml(ch, full, lib.beasts, [], lib);
    for (const f of ch.features) check(html.includes(`>${esc(f.name)}<`) || html.includes(`>${esc(f.name)} (continued)<`), `feature ${f.name} not printed`);
    for (const s of ch.spells) check(html.includes(esc(s.name)), `spell ${s.name} not printed`);
    for (const a of ch.attacks) check(html.includes(esc(a.name)), `attack ${a.name} not printed`);
    for (const i of ch.inventory) check(html.includes(esc(i.name)), `item ${i.name} not printed`);

    expect(problems).toEqual([]);
  }, 30_000);
});

// ---- Items: worked out by hand ----

function wear(ch: Character, items: Item[], opts: { keepArmor?: boolean } = {}): Character {
  const isArmor = (i: Item) => {
    const def = lib.items[i.baseItemId ?? i.itemId ?? ''];
    return !!def?.armor;
  };
  const inventory = [...ch.inventory.map((i) => (!opts.keepArmor && isArmor(i) ? { ...i, equipped: false } : i)), ...items.map((i) => ({ ...i, equipped: true, attuned: i.requiresAttunement }))];
  return refreshCharacter({ ...ch, inventory }, lib);
}
const item = (id: string) => itemFromDef(lib.items[id]!);
const unarmored = (ch: Character) => {
  const dex = abilityModifier(ch.abilities.dex);
  if (ch.features.some((f) => f.id === 'unarmored-defense' || /^unarmored defense/i.test(f.name))) {
    if (/barbarian/i.test(ch.className)) return 10 + dex + abilityModifier(ch.abilities.con);
    if (/monk/i.test(ch.className)) return 10 + dex + abilityModifier(ch.abilities.wis);
  }
  // 2024 Draconic Resilience: 10 + DEX + CHA. Ocean Abyss Naga Natural Armour: 10 + DEX + PB.
  if (ch.features.some((f) => /draconic resilience/i.test(f.name))) return 10 + dex + abilityModifier(ch.abilities.cha);
  if (ch.features.some((f) => /^natural armou?r$/i.test(f.name))) return 10 + dex + proficiencyBonus(ch.level);
  return 10 + dex;
};
/** Defense fighting style: +1 AC while wearing armor. */
const defense = (ch: Character) => (ch.features.some((f) => f.id === 'defense' || /^defense$/i.test(f.name)) ? 1 : 0);
/** A Shield's +2 needs Shield training (2024). */
const shieldAc = (ch: Character) => (ch.training.armor.includes('shields') ? 2 : 0);

describe.each(PREMADES.map((p) => p.id))('%s with items', (id) => {
  it.each([1, 5, 11, 20])('level %i: armor, shields and magic items change exactly what they should', (level) => {
    const ch = premade(id, level);
    const dex = abilityModifier(ch.abilities.dex);
    const problems: string[] = [];
    const check = (ok: boolean, what: string) => {
      if (!ok) problems.push(what);
    };
    const printed = (c: Character) => asPrinted(toOceanAbyss(c, lib.beasts, {}));

    const bare = wear(ch, []);
    check(bare.armorClass === unarmored(bare), `no armor: AC ${bare.armorClass}, expected ${unarmored(bare)}`);
    const leather = wear(ch, [item('leather-armor')]);
    const df = defense(ch);
    check(leather.armorClass === 11 + dex + df, `leather: AC ${leather.armorClass}, expected ${11 + dex + df}`);
    const shirt = wear(ch, [item('chain-shirt')]);
    check(shirt.armorClass === 13 + Math.min(dex, 2) + df, `chain shirt: AC ${shirt.armorClass}, expected ${13 + Math.min(dex, 2) + df}`);
    const plate = wear(ch, [item('plate-armor')]);
    check(plate.armorClass === 18 + df, `plate: AC ${plate.armorClass}`);
    const plateShield = wear(ch, [item('plate-armor'), item('shield')]);
    const ps = 18 + df + shieldAc(ch);
    check(plateShield.armorClass === ps, `plate and shield: AC ${plateShield.armorClass}, expected ${ps}`);
    check(printed(plateShield).combat.ac === String(ps), 'plate and shield printed');
    const plus1 = combineItems(lib, 'chain-mail', ['armor-plus-1'])!;
    const magicMail = wear(ch, [plus1]);
    check(magicMail.armorClass === 17 + df, `+1 chain mail: AC ${magicMail.armorClass}`);

    // Ring and Cloak of Protection: +1 AC and +1 to every save each.
    const protectedCh = wear(ch, [item('ring-of-protection'), item('cloak-of-protection')], { keepArmor: true });
    check(protectedCh.armorClass === ch.armorClass + 2, `ring + cloak: AC ${protectedCh.armorClass}, was ${ch.armorClass}`);
    for (const a of ABILITIES) check(saveBonus(protectedCh, a) === saveBonus(ch, a) + 2, `ring + cloak: ${a} save ${saveBonus(protectedCh, a)}, was ${saveBonus(ch, a)}`);
    check(printed(protectedCh).abilities.dex.save.bonus === formatModifier(saveBonus(protectedCh, 'dex')), 'ring + cloak saves printed');

    // Bracers of Defense: +2 with no armor and no shield, nothing with armor.
    const bracers = wear(ch, [item('bracers-of-defense')]);
    check(bracers.armorClass === unarmored(bracers) + 2, `bracers: AC ${bracers.armorClass}, expected ${unarmored(bracers) + 2}`);
    const bracersPlate = wear(ch, [item('bracers-of-defense'), item('plate-armor')]);
    check(bracersPlate.armorClass === 18 + df, `bracers with plate: AC ${bracersPlate.armorClass}`);

    // Amulet of Health: CON 19, so HP and CON saves follow.
    const amulet = wear(ch, [item('amulet-of-health')], { keepArmor: true });
    const con = Math.max(19, ch.abilities.con);
    check(amulet.abilities.con === con, `amulet: CON ${amulet.abilities.con}`);
    const hpBy = (c: number) => fixedMaxHp(ch.hitDice.die, level, c) - fixedMaxHp(ch.hitDice.die, level, ch.abilities.con);
    check(amulet.hp.max === ch.hp.max + hpBy(con), `amulet: HP max ${amulet.hp.max}, expected ${ch.hp.max + hpBy(con)}`);
    check(printed(amulet).hp.max === String(amulet.hp.max), 'amulet HP printed');

    // Gauntlets of Ogre Power: STR 19, so Strength weapons hit and hurt harder.
    const gauntlets = wear(ch, [item('gauntlets-of-ogre-power')], { keepArmor: true });
    check(gauntlets.abilities.str === Math.max(19, ch.abilities.str), `gauntlets: STR ${gauntlets.abilities.str}`);
    check(printed(gauntlets).abilities.str.score === String(gauntlets.abilities.str), 'gauntlets STR printed');

    // A +1 longsword: +1 to hit and damage over a plain one.
    const plain = wear(ch, [item('longsword')], { keepArmor: true });
    const magic = wear(ch, [combineItems(lib, 'longsword', ['weapon-plus-1'])!], { keepArmor: true });
    const row = (c: Character) => c.attacks.find((a) => /longsword/i.test(a.name) && a.id.includes('weapon'));
    const p = row(plain);
    const mr = magic.attacks.filter((a) => /longsword/i.test(a.name) && a.id.includes('weapon')).pop();
    // Battle Ready: a magic weapon may use INT in place of STR.
    const battleReady = ch.features.some((f) => /instead of STR or DEX for attack and damage rolls with magic weapons/i.test(f.description ?? ''));
    const shift = 1 + (battleReady ? Math.max(0, abilityModifier(ch.abilities.int) - abilityModifier(ch.abilities.str)) : 0);
    if (p && mr) {
      check(parseAttackBonus(mr.bonus)!.modifier === parseAttackBonus(p.bonus)!.modifier + shift, `+1 longsword to hit ${mr.bonus} vs ${p.bonus}`);
      const flat = (s: string) => Number(/[+-]\s*(\d+)/.exec(s.replace(/^\d+d\d+/, ''))?.[0].replace(/\s/g, '') ?? 0);
      check(flat(mr.damage) === flat(p.damage) + shift, `+1 longsword damage ${mr.damage} vs ${p.damage}`);
    } else check(false, 'longsword rows missing');

    // Attuned items up to the cap (3, more for an Artificer's Magic Item Adept/Savant/Master): the attune
    // button refuses one more, and one more set by hand is warned about.
    const cap = maxAttuned(ch);
    const named = ['ring-of-protection', 'cloak-of-protection', 'amulet-of-health', 'gauntlets-of-ogre-power'];
    const pool = [...named, ...Object.values(lib.items).filter((d) => d.attunement === true && !named.includes(d.id)).map((d) => d.id)];
    const full = wear(ch, pool.slice(0, cap).map(item), { keepArmor: true });
    const extra = { ...item(pool[cap]!), equipped: true };
    check(!canAttune({ ...full, inventory: [...full.inventory, extra] }, extra), `attunement number ${cap + 1} is allowed`);
    const over = wear(ch, pool.slice(0, cap + 1).map(item), { keepArmor: true });
    check(summarizeItems(stripItems(over), lib).warnings.some((w) => w.type === 'attunedMax'), `no warning for ${cap + 1} attuned items`);

    expect(problems).toEqual([]);
  }, 60_000);
});
