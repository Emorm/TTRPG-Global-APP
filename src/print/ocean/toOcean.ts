/**
 * The app's character as the table's own 24-page Ocean Abyss sheet sees it (OceanAbyssCharacter,
 * assets/print/character.schema.json). All numbers are worked out here and written as text, exactly as a
 * player would write them ("+7", "8d10"). Pure TypeScript: no React, unit tested.
 * The sheet stays in English (the table's documents are), so labels use the English strings.
 */
import { rulesText } from '../../builder/labels';
import type { BeastDef, ClassDef, ItemDef } from '../../content/types';
import { translate, type TKey, type TParams } from '../../i18n/translate';
import {
  abilityModifier,
  ABILITIES,
  beastSpeeds,
  companionStats,
  featureSaveDc,
  findItemDef,
  summonForSpell,
  summonStats,
  callingChoices,
  callingForSpell,
  CHAIN_FAMILIARS,
  familiarForms,
  otherworldlySteed,
  spellCreatures,
  currentSize,
  formatCr,
  formatModifier,
  initiativeBonus,
  isPortrait,
  pactSlots,
  passivePerception,
  pbOf,
  saveBonus,
  skillBonus,
  spellAttackBonus,
  spellCasting,
  spellcastingAbility,
  spellNumbers,
  spellSaveDC,
  spellSlots,
  wildShapeLimits,
  wildShapeUsesLeft,
  type Character,
  type Companion,
  type Feature,
  type Item,
  type Origin,
  type Skill,
  type Spell,
} from '../../rules';
import { mergeSheet, sheetFragment } from '../../rules/customItems';
import { OCEAN_BOXES, OCEAN_FEATURE_CARD_BOXES, OCEAN_SPELL_CARD_BOXES } from './boxes';
import type { FeatureCards, SpellCards } from './fill';
import type { OceanAbyssCharacter } from './types';

type OA = OceanAbyssCharacter;
type OAFeature = NonNullable<OA['features']>[number];
type OASpell = NonNullable<OA['spells']>[number];
type OACompanion = NonNullable<OA['companions']>[number];
type OAForm = NonNullable<NonNullable<OA['wildShape']>['forms']>[number];

export interface OceanOptions {
  /** Only features with uses, dice, an action to take or a long text. */
  keyFeaturesOnly?: boolean;
  /** Cantrips and spells from feats, species, items and invocations first; class spells start on a fresh page. */
  extrasFirst?: boolean;
  /** Leave the Prepared boxes empty, to fill in at each long rest. */
  blankPrepared?: boolean;
  /** Leave numbers that change empty (spell save DC and attack). */
  blankNumbers?: boolean;
  /** More spell cards (the class lists), added after the character's own. */
  listSpells?: Spell[];
  /** The content library's classes: for the number of spells a class can prepare. */
  classes?: Record<string, ClassDef>;
  /** Spell cards on each later spell page: the sheet's 12, or 10 or 8 taller ones. */
  spellCards?: SpellCards;
  /** Feature cards on each feature page: the sheet's 10, or 8 or 6 taller ones. */
  featureCards?: FeatureCards;
  /** Write the stat blocks of summoning spells (Battle Familiar, Summon Beast…) on the notes pages. */
  statBlocks?: boolean;
  /** Summoning spells not among the character's own whose stat blocks print too (the class lists). */
  statBlockSpells?: Spell[];
  /** Leave the portrait box empty. */
  noPortrait?: boolean;
  /** The content library's items: magic items get a card with their full text and charges. */
  items?: Record<string, ItemDef>;
}

/** Cards printed on the first spell page (under the spellcasting header) and on each later one. */
export const FIRST_SPELL_CARDS = 8;

const t = (key: TKey, params?: TParams) => translate('en', key, params);
const text = (s: string | number | undefined | null) => (s === undefined || s === null || s === '' ? undefined : String(s));

const SKILL_KEYS: Skill[] = ['athletics', 'acrobatics', 'sleightOfHand', 'stealth', 'arcana', 'history', 'investigation', 'nature', 'religion', 'animalHandling', 'insight', 'medicine', 'perception', 'survival', 'deception', 'intimidation', 'performance', 'persuasion'];

const FEATURE_FROM: Record<Origin, NonNullable<OAFeature['from']>[number]> = { class: 'Class', subclass: 'Subclass', species: 'Species', feat: 'Feat', background: 'Background', item: 'Item', other: 'Other' };
const SPELL_FROM: Record<Origin, NonNullable<OASpell['from']>[number]> = { class: 'Class', subclass: 'Subclass', species: 'Species', feat: 'Feat', background: 'Other', item: 'Item', other: 'Other' };
const USE_AS = { action: 'Action', bonus: 'Bonus Action', reaction: 'Reaction', always: 'Always on' } as const;
const COMPANION_SOURCE: Record<Companion['kind'], NonNullable<OACompanion['source']>[number]> = { familiar: 'Find Familiar', primal: 'Beast Master', steed: 'Find Steed', construct: 'Other', spirit: 'Other', beast: 'Other', summon: 'Summon spell', patron: 'Other', other: 'Other' };

/**
 * A feature worth a card when paper is short: it is used, rolled or long enough to forget, or it is one of
 * the things a character starts with (level 1 features, species traits such as Darkvision, the background
 * and the Origin feat).
 */
export function isKeyFeature(f: Feature): boolean {
  if (f.origin === 'species' || f.origin === 'background' || f.origin === 'feat') return true;
  if (f.level !== undefined && f.level <= 1 && f.origin !== 'item') return true;
  return !!f.uses || !!f.roll || (!!f.activation && f.activation !== 'always') || f.description.length >= 300;
}

/** A cantrip or a spell that does not come from the class list (feat, species, item, invocation…). */
export function isExtraSpell(s: Spell): boolean {
  if (s.level === 0) return true;
  if (s.cast && (s.cast.mode === 'free' || s.cast.mode === 'atWill')) return true;
  return !!s.origin && s.origin !== 'class' && s.origin !== 'subclass';
}

const bySpell = (a: Spell, b: Spell) => a.level - b.level || a.name.localeCompare(b.name);

/** With `extrasFirst`: the extras, and the rest. Otherwise everything is in `rest`. */
function spellGroups(ch: Character, opts: OceanOptions): { extras: Spell[]; rest: Spell[] } {
  const own = [...ch.spells].sort(bySpell);
  const listed = opts.listSpells?.length ? [...own, ...opts.listSpells].sort(bySpell) : own;
  if (!opts.extrasFirst) return { extras: [], rest: listed };
  return { extras: own.filter(isExtraSpell), rest: listed.filter((s) => !isExtraSpell(s)) };
}

/** Cards kept for the extras: the first two spell pages, or as many whole pages as they need. */
const extrasRoom = (n: number, per: number) => FIRST_SPELL_CARDS + Math.max(1, Math.ceil((n - FIRST_SPELL_CARDS) / per)) * per;

/** The smallest comfortable size (px) for a card's text: longer text goes on to the next card. */
const READABLE = 8;
const GLYPH = 0.54;

/** The ruled box of card `i` of a list; repeated pages have the same boxes as the sheet's own. */
function cardBox(list: 'spells' | 'features', i: number, per: number): [number, number] {
  const layout = list === 'spells' ? (per !== 12 && i >= FIRST_SPELL_CARDS ? OCEAN_SPELL_CARD_BOXES[per as 10 | 8] : undefined) : per !== 10 ? OCEAN_FEATURE_CARD_BOXES[per as 8 | 6] : undefined;
  if (layout) {
    const b = layout.description;
    return b && b[0] === 'l' ? [b[1], b[2]] : [345, 58];
  }
  const [cap, span] = list === 'spells' ? [140, 132] : [40, 40];
  let k = i;
  while (k >= cap) k -= span;
  const b = OCEAN_BOXES[`${list}[${k}].description`];
  return b && b[0] === 'l' ? [b[1], b[2]] : [345, 58];
}

/** As much of the text as fits the box at a readable size (at a word break), and the rest. */
export function splitCardText(s: string, [w, h]: [number, number], lineHeight = READABLE * 1.2): [string, string] {
  const perLine = Math.max(1, Math.floor(w / (GLYPH * READABLE)));
  const maxRows = Math.max(1, Math.floor(h / lineHeight));
  const rows = (x: string) => x.split('\n').reduce((n, para) => n + Math.max(1, Math.ceil(para.length / perLine)), 0);
  // One row is kept for the "…" that says the text goes on.
  if (rows(s) <= maxRows) return [s, ''];
  const words = s.split(/(?<=\s)/);
  let head = '';
  for (const word of words) {
    if (rows(head + word) > maxRows - 1 && head) break;
    head += word;
  }
  return [head.trimEnd(), s.slice(head.length).trimStart()];
}

/** The Upcast line holds one short line: a longer one goes at the end of the card's text instead. */
function upcastToText(c: OASpell): OASpell {
  const b = OCEAN_BOXES['spells[8].upcast'];
  const room = b && b[0] === 't' ? b[1] - b[5] : 130;
  if (!c.upcast || c.upcast.length * GLYPH * 6.5 <= room) return c;
  return { ...c, upcast: 'See text', description: [c.description, `Upcast: ${c.upcast}`].filter(Boolean).join('\n') };
}

/** Cards placed from card `start` on; a text too long for its card goes on in "(continued)" cards. */
function spreadCards<C extends { name?: string; level?: string; description?: string }>(list: 'spells' | 'features', cards: C[], start: number, per: number = list === 'spells' ? 12 : 10): C[] {
  const out: C[] = [];
  for (const c of cards) {
    let card = c;
    for (;;) {
      const [now, rest] = card.description ? splitCardText(card.description, cardBox(list, start + out.length, per)) : ['', ''];
      if (!rest) {
        out.push(card);
        break;
      }
      out.push({ ...card, description: `${now} …` });
      card = { name: `${c.name} (continued)`, level: c.level, description: rest } as C;
    }
  }
  return out;
}

/**
 * The spell cards in order. With `extrasFirst`, the extras get the first two spell pages (8 + 12 cards, room
 * to add more by hand) or as many whole pages as they need, and the class spells start on the next page.
 * A text too long for one card goes on to the next.
 */
function spellCards(ch: Character, opts: OceanOptions): OASpell[] {
  const { extras, rest } = spellGroups(ch, opts);
  const map = (list: Spell[]) => list.map((s) => upcastToText(spell(ch, s, opts)));
  const per = opts.spellCards ?? 12;
  if (!extras.length) return spreadCards('spells', map(rest), 0, per);
  const first = spreadCards('spells', map(extras), 0, per);
  const room = extrasRoom(first.length, per);
  return [...first, ...Array.from({ length: room - first.length }, () => ({}) as OASpell), ...spreadCards('spells', map(rest), room, per)];
}

// Charges that never come back are marked Other (the card's text says so).
const ITEM_RECHARGE = { dawn: 'Long Rest', dusk: 'Long Rest', longRest: 'Long Rest', shortRest: 'Short Rest', never: 'Other' } as const;

/** A magic item (or one with charges) on a feature card, marked as from an Item, with its whole text. */
function itemCard(item: Item, def: ItemDef): OAFeature {
  const max = def.charges?.max;
  const used = item.lostMagic && max ? max : Math.min(max ?? 0, item.chargesUsed ?? 0);
  const circles = max !== undefined && max <= 6;
  const lines = [
    max !== undefined && !circles ? t('print.oa.charges', { left: max - used, max }) : '',
    def.charges?.regain ? t('print.oa.regain', { regain: def.charges.regain }) : '',
    item.attuned ? t('print.oa.attuned') : def.attunement ? t('print.oa.needsAttunement') : '',
    rulesText(def.text, 'en', t),
    item.notes,
  ];
  return {
    name: item.quantity > 1 ? `${item.name} ×${item.quantity}` : item.name,
    from: ['Item'],
    usesSpent: circles ? used : undefined,
    recharge: def.charges?.recharge ? [ITEM_RECHARGE[def.charges.recharge]] : undefined,
    description: text(lines.filter(Boolean).join('\n')),
  };
}

/** The character's magic items and items with charges, once each, as cards. */
function itemCards(ch: Character, items: Record<string, ItemDef> | undefined): OAFeature[] {
  if (!items) return [];
  const lib = { items };
  return ch.inventory.flatMap((i) => {
    // A custom item with a sheet fragment brings its own feature cards (customSheets).
    if (sheetFragment(i)) return [];
    const def = findItemDef(lib, i);
    const magic = !!def && (def.rarity !== undefined || !!def.charges || !!def.attunement || i.requiresAttunement);
    return def && magic && def.text ? [itemCard(i, def)] : [];
  });
}

function feature(ch: Character, f: Feature): OAFeature {
  const u = f.uses;
  const dc = featureSaveDc(ch, f);
  // The card has six circles: bigger pools and point pools are written into the text instead.
  const circles = !!u && !u.pool && u.max <= 6;
  const pool = u && !circles ? t('print.oa.pool', { left: u.max - u.used, max: u.max }) : '';
  const body = rulesText(f.description, 'en', t);
  return {
    name: f.name,
    level: text(f.level),
    from: f.origin ? [FEATURE_FROM[f.origin]] : undefined,
    useAs: f.activation ? [USE_AS[f.activation]] : undefined,
    usesSpent: circles ? u.used : undefined,
    recharge: u ? [u.recharge === 'short' ? 'Short Rest' : 'Long Rest'] : undefined,
    description: text([dc ? t('print.oa.saveDc', { dc: dc.dc }) : '', pool, body].filter(Boolean).join('\n')),
  };
}

/** One roll and at most a damage type: "1d10 Fire", "2d8 + mod", "Heals 1d4", "3d6+mod Psychic damage". */
export function isPlainRoll(effect: string): boolean {
  return /^\s*(heals?\s+|heal\s+)?\d*d\d+\s*(\+\s*(\d+|mod))?\s*([A-Za-z]+\.?)?\s*(damage|healing)?\s*$/i.test(effect) && !/^\s*\d*d\d+.*\b(prone|push|burn|blinded|stunned|poisoned)\b/i.test(effect);
}

function spell(ch: Character, s: Spell, opts: OceanOptions): OASpell {
  const how = spellCasting(ch, s);
  const free = how.mode === 'free' ? how.free : undefined;
  const res =
    how.mode === 'atWill'
      ? t('spells.atWill')
      : how.mode === 'pact'
        ? t('spells.pactSlot')
        : free
          ? t('spells.freeUses', { left: free.max - free.used, max: free.max, rest: free.recharge === 'short' ? t('print.sr') : t('print.lr') })
          : '';
  const nums = spellNumbers(ch, s);
  const computed = nums
    .map((n) => {
      const formula = n.times > 1 ? `${n.times} × ${n.formula}` : n.formula;
      return n.kind === 'heal' ? t('spells.heals', { formula }) : n.type ? t('spells.dealsTyped', { formula, type: t(`damageTypes.${n.type}`) }) : t('spells.deals', { formula });
    })
    .join(' / ');
  // Worked-out numbers replace the effect only when it is one plain roll ("1d10 Fire", "2d8 + mod"); a
  // richer effect ("3d10 Necrotic + Prone", "1d8 Slashing + 1d8 Fire") is printed as written, with the
  // worked-out numbers in the text, so nothing it says is lost.
  const simple = !s.effect || isPlainRoll(s.effect);
  const effect = computed && simple ? computed : s.effect;
  const now = computed && !simple ? t('print.oa.now', { numbers: computed }) : '';
  const note = [res, s.from ? t('spells.fromSource', { source: s.from }) : '', now, rulesText(s.notes, 'en', t)].filter(Boolean).join('\n');
  return {
    name: s.name,
    level: String(s.level),
    prepared: !opts.blankPrepared && s.level > 0 && !!s.prepared && !s.alwaysPrepared ? true : undefined,
    always: s.alwaysPrepared || undefined,
    concentration: s.concentration || undefined,
    ritual: s.ritual || undefined,
    verbal: s.components?.v || undefined,
    somatic: s.components?.s || undefined,
    material: s.components?.m || undefined,
    from: s.origin ? [SPELL_FROM[s.origin]] : undefined,
    castingTime: text(s.castingTime),
    range: text(s.range),
    duration: text(s.duration),
    attackOrSave: text(s.attackOrSave),
    effect: text(effect),
    description: text(note),
    upcast: text(rulesText(s.upcast, 'en', t)),
    freeCastsSpent: free && free.max <= 3 ? free.used : undefined,
    freeCastRecharge: free ? [free.recharge === 'short' ? 'SR' : 'LR'] : undefined,
  };
}

function companion(ch: Character, comp: Companion, beasts: Record<string, BeastDef>): OACompanion {
  const s = companionStats(ch, comp, beasts);
  const attacks = (s?.actions ?? []).filter((x) => x.toHit !== undefined || x.damage);
  const shown = attacks.slice(0, 3);
  const traits = s ? [...(s.traits ?? []), ...attacks.slice(3), ...(s.actions ?? []).filter((x) => !attacks.includes(x)), ...(s.bonusActions ?? []), ...(s.reactions ?? [])].map((x) => `${x.name}. ${x.text}`).join('\n') : undefined;
  return {
    name: comp.name,
    speciesForm: text(s?.name),
    size: s ? t(`wildShape.sizes.${s.size}`) : undefined,
    type: text(s?.type),
    source: [COMPANION_SOURCE[comp.kind]],
    ac: text(s?.ac),
    hpCurrent: String(comp.hp.current),
    hpMax: String(comp.hp.max),
    tempHp: comp.hp.temp ? String(comp.hp.temp) : undefined,
    initiative: s ? formatModifier(abilityModifier(s.abilities.dex)) : undefined,
    speed: s ? beastSpeeds(s) : undefined,
    passivePerception: s?.senses.match(/Passive Perception (\d+)/i)?.[1],
    abilities: s ? Object.fromEntries(ABILITIES.map((a) => [a, `${s.abilities[a]} (${formatModifier(abilityModifier(s.abilities[a]))})`])) : undefined,
    attacks: shown.map((a) => ({ name: a.name, bonus: a.toHit !== undefined ? formatModifier(a.toHit) : undefined, damage: text(a.damage), notes: text(a.text) })),
    skills: text(s?.skills),
    senses: text(s?.senses),
    languages: text(s?.languages),
    commands: text([COMMANDS[comp.kind], comp.notes].filter(Boolean).join('\n')),
    traits: text(traits),
  };
}

const signed = (n: number) => (n >= 0 ? `+${n}` : String(n));

/** One stat block as text: the creature a summoning spell calls, at the spell's own level. */
function statBlockText(b: BeastDef, title: string, upcast: string | undefined): string {
  const scores = ABILITIES.map((a) => `${a.toUpperCase()} ${b.abilities[a]} (${signed(abilityModifier(b.abilities[a]))})`).join('  ');
  const entry = (e: { name: string; text: string; toHit?: number; damage?: string }) =>
    `${e.name}${e.toHit !== undefined || e.damage ? ` (${[e.toHit !== undefined ? signed(e.toHit) : '', e.damage ?? ''].filter(Boolean).join(', ')})` : ''}. ${/[.!?)]$/.test(e.text.trim()) ? e.text.trim() : `${e.text.trim()}.`}`;
  const part = (label: string, list: { name: string; text: string }[] | undefined) => (list?.length ? `${label}: ${list.map(entry).join(' ')}` : '');
  return [
    `${title}`,
    `${t(`wildShape.sizes.${b.size}`)} ${b.type}. AC ${b.ac}, HP ${b.hp}, Speed ${beastSpeeds(b).replace(/\.$/, '')}.`,
    scores,
    [b.skills ? `Skills ${b.skills}` : '', b.senses ? `Senses ${b.senses}` : '', b.languages ? `Languages ${b.languages}` : ''].filter(Boolean).join('; '),
    part('Traits', b.traits),
    part('Actions', b.actions),
    part('Bonus Actions', b.bonusActions),
    part('Reactions', b.reactions),
    upcast ? `Higher levels: ${upcast}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/** One line for a creature in a list: its AC, HP and speeds. */
const creatureLine = (b: BeastDef) => `${b.name}: ${t(`wildShape.sizes.${b.size}`)} ${b.type}, AC ${b.ac}, HP ${b.hp}, Speed ${beastSpeeds(b).replace(/\.$/, '')}.`;

/**
 * The stat blocks of every creature the character's spells call, at each spell's own level: the
 * Tasha's-style templates one per form, the named creatures of a calling (Animate Dead, Find Greater
 * Steed), a "choose from" list for the CR-limited ones (Summon Greater Demon, the 2014 Conjure spells),
 * the three Otherworldly Steeds, Find Familiar's forms and the rest (spellCreatures.ts). `more` adds
 * the class-list spells printed as cards (a level 8 Cleric's Summon Celestial, not castable yet);
 * `beasts` is the library's creatures.
 */
export function statBlocks(ch: Character, more: Spell[] = [], beasts: Record<string, BeastDef> = {}): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const s of [...ch.spells, ...more]) {
    const id = s.spellId ?? s.id;
    const def = summonForSpell(id);
    if (def) {
      if (seen.has(def.id)) continue;
      seen.add(def.id);
      for (const form of def.forms) {
        const b = summonStats(ch, def.id, form.id, s.level || def.baseLevel);
        if (b) out.push(statBlockText(b, `${s.name}${def.forms.length > 1 ? `: ${form.name}` : ''} (level ${s.level || def.baseLevel} spell)`, s.upcast));
      }
      continue;
    }
    const calling = callingForSpell(id);
    if (calling) {
      if (seen.has(`calling:${calling.id}`)) continue;
      seen.add(`calling:${calling.id}`);
      if (calling.ids) {
        // Every creature the spell names, whatever slot it needs (Create Undead's mummy at 9th).
        const choices = callingChoices(calling, 9, beasts);
        choices.forEach(({ beast }, i) => out.push(statBlockText(beast, `${s.name}: ${beast.name}`, i === choices.length - 1 ? s.upcast : undefined)));
      } else {
        const choices = callingChoices(calling, calling.level, beasts);
        if (choices.length) {
          const list = choices.map(({ beast, count }) => `${beast.name} (CR ${formatCr(beast.cr)}${count > 1 ? `, ×${count}` : ''})`).join(', ');
          out.push([`${s.name} (level ${calling.level} spell): choose from`, `${list}.`, t('print.oa.callingHint'), s.upcast ? `Higher levels: ${s.upcast}` : ''].filter(Boolean).join('\n'));
        }
      }
      continue;
    }
    const extra = spellCreatures(id);
    if (!extra || seen.has(`extra:${id}`)) continue;
    seen.add(`extra:${id}`);
    const lvl = s.level || 1;
    const named = [...(extra.ids ?? []).map((b) => beasts[b]).filter((b): b is BeastDef => !!b), ...(extra.beasts ?? [])];
    if (extra.steed) for (const kind of ['celestial', 'fey', 'fiend'] as const) named.push(otherworldlySteed(ch, Math.max(2, lvl), kind));
    const blocks = named.map((b) => statBlockText(b, `${s.name}: ${b.name}${extra.steed ? ` (level ${Math.max(2, lvl)} spell)` : ''}`, undefined));
    if (extra.familiar) {
      // One line per animal: the 2014 version only when there is no newer one of the same name.
      const all = familiarForms(Object.values(beasts));
      const names = new Set(all.map((b) => b.name));
      const forms = all.filter((b) => !(/ \(2014\)$/.test(b.name) && names.has(b.name.replace(/ \(2014\)$/, '')))).sort((a, b) => a.name.localeCompare(b.name));
      const chain = CHAIN_FAMILIARS.map((b) => beasts[b]).filter((b): b is BeastDef => !!b);
      if (forms.length) blocks.push([`${s.name}: forms (CR 0 Beasts; the familiar is a Celestial, Fey or Fiend)`, ...forms.map(creatureLine)].join('\n'));
      if (chain.length) blocks.push([`${s.name}: Pact of the Chain forms`, ...chain.map(creatureLine)].join('\n'));
    }
    if (extra.text) blocks.push(`${s.name} (level ${lvl} spell)\n${extra.text}`);
    if (!blocks.length) continue;
    const notes = [extra.note, s.upcast && !extra.text ? `Higher levels: ${s.upcast}` : ''].filter(Boolean).join('\n');
    if (notes) blocks[blocks.length - 1] += `\n${notes}`;
    out.push(...blocks);
  }
  return out;
}

/** Texts packed onto notes pages: as many whole blocks as fit a page, a long one going on to the next. */
function packNotes(blocks: string[]): string[] {
  const b = OCEAN_BOXES['notes[0].text'];
  const box: [number, number] = b && b[0] === 'l' ? [b[1], b[2] - b[5]] : [716, 987];
  // Written on the page's own ruled lines, one text line to each, never squeezed between them.
  const pitch = b && b[0] === 'l' ? b[4] : 23.4;
  const split = (s: string) => splitCardText(s, box, pitch);
  const pages: string[] = [];
  let page = '';
  for (const block of blocks) {
    const joined = page ? `${page}\n\n${block}` : block;
    if (!split(joined)[1]) {
      page = joined;
      continue;
    }
    if (page) pages.push(page);
    let rest = block;
    for (;;) {
      const [now, more] = split(rest);
      if (!more) {
        page = now;
        break;
      }
      pages.push(now);
      rest = more;
    }
  }
  if (page) pages.push(page);
  return pages;
}

/** How each kind of companion takes orders in a fight, in short. */
const COMMANDS: Partial<Record<Companion['kind'], string>> = {
  primal: 'Acts on your turn. Moves and reacts on its own, but only Dodges unless you use a Bonus Action to command it (or give up one of your attacks).',
  familiar: 'Rolls its own Initiative and acts on its own turn. It cannot attack; it can deliver your touch spells.',
  steed: 'Shares your Initiative and acts right after you. While you ride it, it is a controlled mount.',
  summon: 'Shares your Initiative and acts right after you. Obeys your spoken commands (no action); without one, it Dodges and keeps out of harm.',
};

/** Spells a class can prepare at its level (several classes: each one's count). */
function preparedMax(ch: Character, classes: Record<string, ClassDef> | undefined): string | undefined {
  if (!classes) return undefined;
  const counts = (ch.classes ?? []).map((c) => classes[c.classId]?.spellcasting?.prepared?.[c.level - 1] ?? 0).filter((n) => n > 0);
  return counts.length ? counts.join(' + ') : undefined;
}

/** The player's notes, then (if asked) the stat blocks of its summoning spells. */
function notesPages(ch: Character, opts: OceanOptions, beasts: Record<string, BeastDef>): OA['notes'] {
  const own = ch.notes ? [{ text: ch.notes }] : [];
  const blocks = opts.statBlocks ? packNotes(statBlocks(ch, opts.statBlockSpells, beasts)).map((text) => ({ session: t('print.oa.statBlocks'), text })) : [];
  const all = [...own, ...blocks];
  return all.length ? all : undefined;
}

/** What the character can do on a turn, from its own notes or else from its attacks, features and spells. */
function turnAtAGlance(ch: Character): OA['turn'] {
  const own = ch.turnNotes;
  const ready = ch.spells.filter((s) => s.level === 0 || s.prepared || s.alwaysPrepared || s.cast?.mode === 'free' || s.cast?.mode === 'atWill');
  const spellsBy = (re: RegExp) => ready.filter((s) => re.test(s.castingTime ?? '')).map((s) => s.name);
  const featuresBy = (a: Feature['activation']) => ch.features.filter((f) => f.activation === a).map((f) => f.name);
  const list = (names: string[]) => [...new Set(names)].join(', ');
  const attacks = ch.attacks.map((a) => a.name);
  // Every action spell would crowd the box: a line for spells, and the actions anyone can take.
  const spells = spellsBy(/^(1\s*A|action|1 action)\b/i).length ? 'Cast a spell' : '';
  const action = [attacks.length ? `Attack: ${list(attacks)}` : '', list([...featuresBy('action'), spells].filter(Boolean)), 'Dash, Disengage, Dodge, Help, Hide, Influence, Ready, Search, Study, Utilize'];
  return {
    action: text(own.action) ?? text(action.filter(Boolean).join('\n')),
    bonusAction: text(own.bonus) ?? text(list([...spellsBy(/bonus|\bBA\b/i), ...featuresBy('bonus')])),
    reaction: text(own.reaction) ?? text(list(['Opportunity Attack', ...spellsBy(/reaction|\b1?R\b/i), ...featuresBy('reaction')])),
    move: text(own.move) ?? `Speed ${ch.speed} ft`,
  };
}

function beastForm(b: BeastDef): OAForm {
  const attacks = b.actions.filter((a) => a.toHit !== undefined || a.damage);
  const shown = attacks.slice(0, 2);
  const traits = [...(b.traits ?? []), ...attacks.slice(2), ...b.actions.filter((a) => a.toHit === undefined && !a.damage), ...(b.bonusActions ?? []), ...(b.reactions ?? [])].map((e) => `${e.name}. ${e.text}`).join('\n');
  const score = (a: 'str' | 'dex' | 'con') => `${b.abilities[a]} (${formatModifier(abilityModifier(b.abilities[a]))})`;
  return {
    name: b.name,
    cr: formatCr(b.cr),
    size: t(`wildShape.sizes.${b.size}`),
    ac: String(b.ac),
    hp: String(b.hp),
    speed: beastSpeeds(b),
    str: score('str'),
    dex: score('dex'),
    con: score('con'),
    senses: text(b.senses),
    skills: text(b.skills),
    attacks: shown.map((a) => ({ name: a.name, toHit: a.toHit !== undefined ? formatModifier(a.toHit) : undefined, damage: text(a.damage), effect: text(a.text) })),
    traits: text(traits),
  };
}

/** The level range of the spells on one card page ("1–2", "3"), for the page's "Levels on this page" line. */
function levelsOn(cards: OASpell[]): string | undefined {
  const levels = cards.filter((s) => s.level !== undefined).map((s) => Number(s.level));
  if (!levels.length) return undefined;
  const lo = Math.min(...levels);
  const hi = Math.max(...levels);
  const name = (l: number) => (l === 0 ? t('print.oa.cantrip') : String(l));
  return lo === hi ? name(lo) : `${name(lo)}–${name(hi)}`;
}

/** The whole character in the sheet's own JSON shape. Empty values are left out. */
export function toOceanAbyss(ch: Character, beasts: Record<string, BeastDef> = {}, opts: OceanOptions = {}): OA {
  const pb = pbOf(ch);
  const classAndLevel = ch.classes && ch.classes.length > 1 ? ch.classes.map((c) => `${c.name} ${c.level}`).join(' / ') : `${ch.className} ${ch.level}`.trim();
  const subclass = ch.classes && ch.classes.length > 1 ? ch.classes.map((c) => c.subclass).filter(Boolean).join(' / ') : ch.subclass;

  const abilities = Object.fromEntries(
    ABILITIES.map((a) => [a, { score: String(ch.abilities[a]), mod: formatModifier(abilityModifier(ch.abilities[a])), save: { proficient: ch.savingThrows.includes(a) || undefined, bonus: formatModifier(saveBonus(ch, a)) } }]),
  ) as OA['abilities'];
  const skills = Object.fromEntries(
    SKILL_KEYS.map((s) => {
      const level = ch.skills[s] ?? 0;
      return [s, { proficient: level >= 1 || undefined, expertise: level === 2 || undefined, bonus: formatModifier(skillBonus(ch, s)) }];
    }),
  ) as OA['skills'];

  const d = ch.defenses;
  const defense = (key: TKey, names: string[]) => (names.length ? `${t(key)}: ${names.join(', ')}` : '');
  const sensesAndEffects = [
    ch.senses,
    defense('defenses.resistances', d.resistances.map((x) => t(`damageTypes.${x}`))),
    defense('defenses.immunities', d.immunities.map((x) => t(`damageTypes.${x}`))),
    defense('defenses.vulnerabilities', d.vulnerabilities.map((x) => t(`damageTypes.${x}`))),
    defense('defenses.conditionImmunities', [...d.conditionImmunities.map((x) => t(`conditions.${x}.name`)), ...(d.exhaustionImmune ? [t('sheet.exhaustion')] : [])]),
    ch.conditions.length ? `${t('print.oa.conditions')}: ${ch.conditions.map((x) => t(`conditions.${x}.name`)).join(', ')}` : '',
    ch.concentration ? t('print.oa.concentrating', { spell: ch.concentration.name }) : '',
  ]
    .map((x) => x.trim())
    .filter(Boolean)
    .join('\n');

  const p = ch.profile;
  // Ocean Abyss custom items each add a fragment of the sheet (items/item.schema.json: `sheet`).
  const fragments = ch.inventory.map((i) => sheetFragment(i)).filter((f): f is Record<string, unknown> => !!f);
  const fromItems = (key: string) => mergeSheet({ list: [] as never[] }, { list: fragments.flatMap((f) => (Array.isArray(f[key]) ? (f[key] as never[]) : [])) }).list;
  const featureList = mergeSheet({ list: [...ch.features.filter((f) => !opts.keyFeaturesOnly || isKeyFeature(f)).map((f) => feature(ch, f)), ...itemCards(ch, opts.items)] }, { list: fromItems('features') as OAFeature[] }).list;
  const features = spreadCards('features', featureList, 0, opts.featureCards ?? 10);

  const spells = mergeSheet({ list: spellCards(ch, opts) }, { list: fromItems('spells') as OASpell[] }).list;
  const per = opts.spellCards ?? 12;
  const pageLevels = Array.from({ length: Math.max(11, Math.ceil((spells.length - FIRST_SPELL_CARDS) / per)) }, (_, i) => levelsOn(spells.slice(FIRST_SPELL_CARDS + i * per, FIRST_SPELL_CARDS + (i + 1) * per)));
  const slots = spellSlots(ch);
  const pact = pactSlots(ch);
  const ability = spellcastingAbility(ch);
  const casts = ch.spells.length > 0 || slots.length > 0 || pact.count > 0;
  const dc = casts ? spellSaveDC(ch) : undefined;
  const atk = casts ? spellAttackBonus(ch) : undefined;

  const limits = wildShapeLimits(ch);
  const ws = wildShapeUsesLeft(ch);
  const known = (ch.wildShape?.known ?? []).map((id) => beasts[id]).filter((b): b is BeastDef => !!b);
  const active = ch.wildShape?.active ? beasts[ch.wildShape.active.beastId] : undefined;
  const formCards = active ? [active, ...known.filter((b) => b !== active)] : known;

  // Custom items with a fragment are listed by it (magicItems, consumables), not by their inventory line.
  const items = ch.inventory.filter((i) => !sheetFragment(i));
  const magic = items.filter((i) => i.requiresAttunement);
  const consumables = items.filter((i) => i.kind === 'consumable' && !i.requiresAttunement);
  const treasure = items.filter((i) => i.kind === 'treasure' && !i.requiresAttunement);
  const gear = items.filter((i) => !i.requiresAttunement && i.kind !== 'consumable' && i.kind !== 'treasure').sort((a, b) => Number(b.equipped) - Number(a.equipped));
  const itemLine = (i: (typeof items)[number]) => `${i.name}${i.gpAmount !== undefined ? ` (${i.gpAmount} GP)` : ''}${i.quantity > 1 ? ` ×${i.quantity}` : ''}${i.notes ? ` (${i.notes})` : ''}`;
  const armor = [...gear, ...ch.inventory.filter((i) => sheetFragment(i))].find((i) => i.equipped && /armor|mail|plate|leather|shirt|breastplate|hide\b/i.test(i.name));
  // The Magic Items box has five lines: anything past them goes to the equipment list.
  const magicLines = mergeSheet({ list: magic.map((i) => ({ attuned: i.attuned || undefined, name: itemLine(i) })) }, { list: fromItems('magicItems') as { attuned?: boolean; name?: string }[] }).list;
  const consumableLines = mergeSheet({ list: consumables.map((i) => ({ name: itemLine(i) })) }, { list: fromItems('consumables') as { name?: string }[] }).list;
  const moreMagic = magicLines.slice(5);
  const moreConsumables = consumableLines.slice(5);
  // A custom weapon's attack line, unless the weapon already has a row of its own.
  const attackRows = [...ch.attacks.map((a) => ({ name: a.name, bonus: text(a.bonus), damage: text(a.damage), range: text(a.range), notes: text(a.notes) }))];
  for (const a of fromItems('attacks') as { name?: string }[]) {
    const owner = ch.inventory.find((i) => sheetFragment(i)?.attacks && (a.name ?? '').toLowerCase().includes(i.name.toLowerCase()));
    if (!attackRows.some((r) => r.name.toLowerCase() === (a.name ?? '').toLowerCase() || (owner && r.name.toLowerCase().includes(owner.name.toLowerCase())))) attackRows.push(a as never);
  }

  const hitDice = ch.hitDice.pools?.length ? ch.hitDice.pools.map((x) => `${x.count}d${x.die}`).join(' + ') : `${ch.level}d${ch.hitDice.die}`;

  return {
    schema: 'ocean-abyss-character',
    version: 1,
    identity: { name: text(ch.name), classAndLevel: text(classAndLevel), subclass: text(subclass), species: text(ch.species), background: text(ch.background), player: text(ch.player), xp: text(ch.xp) },
    combat: {
      ac: String(ch.armorClass),
      shield: ch.shield || undefined,
      proficiencyBonus: formatModifier(pb),
      initiative: formatModifier(initiativeBonus(ch)),
      speed: `${ch.speed} ft`,
      size: text(currentSize(ch)),
      passivePerception: String(passivePerception(ch)),
      heroicInspiration: ch.heroicInspiration || undefined,
      exhaustion: ch.exhaustion || undefined,
    },
    hp: { current: String(ch.hp.current), max: String(ch.hp.max), temp: ch.hp.temp ? String(ch.hp.temp) : undefined },
    hitDice: { total: hitDice, spent: ch.hitDice.spent ? String(ch.hitDice.spent) : undefined },
    deathSaves: { successes: ch.deathSaves.successes || undefined, failures: ch.deathSaves.failures || undefined },
    abilities,
    skills,
    attacks: attackRows.slice(0, 6),
    turn: turnAtAGlance(ch),
    training: {
      armor: { light: ch.training.armor.includes('light') || undefined, medium: ch.training.armor.includes('medium') || undefined, heavy: ch.training.armor.includes('heavy') || undefined, shields: ch.training.armor.includes('shields') || undefined },
      weapons: { simple: ch.training.weapons.includes('simple') || undefined, martial: ch.training.weapons.includes('martial') || undefined },
      otherWeapons: text(ch.training.otherWeapons),
      tools: text(ch.training.tools),
      languages: text(ch.training.languages),
    },
    sensesAndEffects: text(sensesAndEffects),
    profile: {
      portrait: !opts.noPortrait && isPortrait(p.portrait) ? p.portrait : undefined,
      age: text(p.age),
      height: text(p.height),
      weight: text(p.weight),
      size: text(currentSize(ch)),
      eyes: text(p.eyes),
      hair: text(p.hair),
      skin: text(p.skin),
      pronouns: text(p.pronouns),
      alignment: text(p.alignment),
      faithDeity: text(p.faith),
      homeland: text(p.homeland),
      occupation: text(p.occupation),
      marksAndScars: text(p.marks),
      clothingAndStyle: text(p.clothing),
      voiceAndManner: text(p.voice),
      personalityTraits: text(p.personality),
      ideals: text(p.ideals),
      bonds: text(p.bonds),
      flaws: text(p.flaws),
      backstory: text(p.backstory),
      allies: text(p.allies),
      enemies: text(p.enemies),
      goals: text(p.goals),
      secrets: text(p.secrets),
      otherNotes: text(p.otherNotes),
    },
    factions: (p.factions ?? []).slice(0, 4).map((f) => ({ name: text(f.name), rank: text(f.rank), standing: f.standing ? [f.standing === 'ally' ? 'Ally' : f.standing === 'hostile' ? 'Hostile' : 'Neutral'] : undefined, notes: text(f.notes) })),
    features,
    spellcasting: casts
      ? {
          castingAbility: ability ? t(`abilities.${ability}`) : undefined,
          saveDC: opts.blankNumbers ? undefined : text(dc),
          spellAttackBonus: opts.blankNumbers || atk === undefined ? undefined : formatModifier(atk),
          slots: Object.fromEntries(slots.map((n, i) => [`l${i + 1}`, n ? { total: String(n), spent: ch.slotsUsed[i] || undefined } : {}])),
          preparedMax: opts.blankNumbers ? undefined : preparedMax(ch, opts.classes),
          pact: pact.count ? { slotsSpent: ch.pactSlotsUsed || undefined, slotLevel: String(pact.level) } : undefined,
        }
      : undefined,
    spells,
    spellPageLevels: pageLevels.map((x) => x ?? ''),
    companions: (ch.companions ?? []).map((c) => companion(ch, c, beasts)),
    wildShape:
      limits || known.length || ws
        ? {
            usesSpent: ws ? ws.max - ws.left : undefined,
            duration: limits ? t('print.oa.hours', { n: Math.floor(limits.druidLevel / 2) }) : undefined,
            tempHp: limits?.tempHp ? String(limits.tempHp) : undefined,
            knownForms: known.slice(0, 8).map((b) => ({ beast: b.name, cr: formatCr(b.cr), fly: b.speed.fly ? '✓' : '—' })),
            forms: formCards.map(beastForm),
          }
        : undefined,
    notes: notesPages(ch, opts, beasts),
    equipment: { armorWorn: armor ? armor.name : undefined, items: text([...gear.filter((i) => i !== armor).map(itemLine), ...moreMagic.map((x) => x.name ?? ''), ...moreConsumables.map((x) => x.name ?? '')].join('\n')) },
    magicItems: magicLines.slice(0, 5),
    consumables: consumableLines.length ? consumableLines.slice(0, 5) : undefined,
    coins: { cp: text(ch.currency.cp || undefined), sp: text(ch.currency.sp || undefined), ep: text(ch.currency.ep || undefined), gp: text(ch.currency.gp || undefined), pp: text(ch.currency.pp || undefined) },
    treasure: text(treasure.map(itemLine).join('\n')),
  };
}
