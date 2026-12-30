/**
 * Builds the printable "Character Record" sheet as one HTML document (turned into a PDF by expo-print).
 * Pure TypeScript, no React Native, so it can be unit tested and previewed in a desktop browser.
 * The layout follows the table's own 22-page fan-made sheet; every label goes through translate().
 */
import { rulesText } from '../builder/labels';
import type { BeastDef } from '../content/types';
import { translate, type Language, type TKey, type TParams } from '../i18n/translate';
import {
  isPortrait,
  currentSize,
  ABILITIES,
  abilityModifier,
  ACTIVATIONS,
  ARMOR_TRAINING,
  beastSpeeds,
  companionStats,
  formatCr,
  formatModifier,
  initiativeBonus,
  ORIGINS,
  pactSlots,
  proficiencyBonus,
  saveBonus,
  skillBonus,
  spellAttackBonus,
  spellCasting,
  spellcastingAbility,
  spellNumbers,
  spellSaveDC,
  spellSlots,
  WEAPON_TRAINING,
  wildShapeLimits,
  wildShapeUsesLeft,
  type Ability,
  type Character,
  type Companion,
  type Feature,
  type Item,
  type ProfileField,
  type Skill,
  type Spell,
} from '../rules';

export const PRINT_SECTIONS = ['core', 'profile', 'features', 'spells', 'companions', 'wildShape', 'notes', 'gear'] as const;
export type PrintSection = (typeof PRINT_SECTIONS)[number];
export type Paper = 'a4' | 'letter';

export interface PrintOptions {
  /** 'blank' prints an empty sheet to fill in by hand. */
  mode: 'filled' | 'blank';
  sections: Record<PrintSection, boolean>;
  language: Language;
  paper: Paper;
  /** Rules boxes, familiar/Wild Shape reminders and the quick reference page. */
  reference: boolean;
  /** Empty feature and spell cards added after the filled ones. */
  extraCards: number;
  notesPages: number;
  /** Only features with uses, dice, an action to take or a long text (Land's Aid, Channel Divinity…). */
  keyFeaturesOnly: boolean;
  /** Cantrips and spells from feats, species, items and invocations first, then the class spells. */
  extrasFirst: boolean;
  /** Leave the Prepared boxes empty, to fill in at each long rest. */
  blankPrepared: boolean;
  /** A one-page table of every spell, with a box to tick when it is prepared. */
  spellList: boolean;
  /** Cards for every spell on the class lists (all levels), not only the character's own. */
  allClassSpells?: boolean;
  /** Leave numbers that change empty (spell save DC, attack, prepared count). */
  blankNumbers?: boolean;
  /**
   * Fill in only these pages; every other page that is switched on prints empty, as on a blank sheet
   * (the spell presets: the whole sheet to fill by hand, with the spell pages already done).
   */
  fillOnly?: PrintSection[];
}

export const PRINT_PRESETS = ['full', 'spells', 'spellsKey'] as const;
export type PrintPreset = (typeof PRINT_PRESETS)[number];

/** A feature worth a card when paper is short: it is used, rolled or long enough to forget. */
export function isKeyFeature(f: Feature): boolean {
  return !!f.uses || !!f.roll || (!!f.activation && f.activation !== 'always') || f.description.length >= 300;
}

/** A cantrip or a spell that does not come from the class list (feat, species, item, invocation…). */
export function isExtraSpell(s: Spell): boolean {
  if (s.level === 0) return true;
  if (s.cast && (s.cast.mode === 'free' || s.cast.mode === 'atWill')) return true;
  return !!s.origin && s.origin !== 'class' && s.origin !== 'subclass';
}

/** Options for a ready-made print job: the whole sheet, the spells, or the spells and key features. */
export function presetOptions(ch: Character, base: PrintOptions, preset: PrintPreset): PrintOptions {
  const casts = ch.spells.length > 0 || spellSlots(ch).length > 0 || pactSlots(ch).count > 0;
  if (preset === 'full') {
    const sections = Object.fromEntries(PRINT_SECTIONS.map((k) => [k, true])) as PrintOptions['sections'];
    return { ...base, sections, fillOnly: undefined, keyFeaturesOnly: false, extrasFirst: false, blankPrepared: false, spellList: casts, reference: true };
  }
  // The spell pages, plus the forms and creatures a caster calls on: Wild Shapes, polymorphs, companions.
  const shapes = !!wildShapeLimits(ch) || (isDruid(ch) && ch.level >= 2) || ch.spells.some((s) => /polymorph/.test(s.spellId ?? s.id));
  const pets = (ch.companions?.length ?? 0) > 0;
  // Every page prints; only these are filled in, the rest stay empty to write on by hand.
  const fillOnly = PRINT_SECTIONS.filter((k) => k === 'spells' || (preset === 'spellsKey' && k === 'features') || (k === 'wildShape' && shapes) || (k === 'companions' && pets));
  const sections = Object.fromEntries(PRINT_SECTIONS.map((k) => [k, true])) as PrintOptions['sections'];
  return { ...base, sections, fillOnly, reference: true, keyFeaturesOnly: preset === 'spellsKey', extrasFirst: true, blankPrepared: true, spellList: true, allClassSpells: true, blankNumbers: true, extraCards: Math.max(base.extraCards, 4) };
}

/** Page size in points (72 per inch), as expo-print wants it. */
export const PAPER_SIZE: Record<Paper, { width: number; height: number }> = {
  a4: { width: 595, height: 842 },
  letter: { width: 612, height: 792 },
};

/** Spell cards on the first two spell pages (8 under the header, then 12). */
const FIRST_SPELL_PAGES = 20;
/** Blank sheets get this many feature and spell cards (two pages each). */
const BLANK_CARDS = 20;
/** Circles printed for spell slots on a blank sheet, levels 1–9. */
const BLANK_SLOT_CIRCLES = [4, 3, 3, 3, 3, 2, 2, 1, 1];
/** Skills printed under each ability, in the sheet's order. */
const SKILLS_BY_ABILITY: Record<Ability, Skill[]> = {
  str: ['athletics'],
  dex: ['acrobatics', 'sleightOfHand', 'stealth'],
  con: [],
  int: ['arcana', 'history', 'investigation', 'nature', 'religion'],
  wis: ['animalHandling', 'insight', 'medicine', 'perception', 'survival'],
  cha: ['deception', 'intimidation', 'performance', 'persuasion'],
};

export function isDruid(ch: Pick<Character, 'className'>): boolean {
  return ch.className.trim().toLowerCase() === 'druid';
}

/** Wild Shape uses for a druid of this level (0 below level 2). */
export function wildShapeUses(level: number): number {
  return level >= 17 ? 4 : level >= 6 ? 3 : level >= 2 ? 2 : 0;
}

/** Sensible defaults: only the pages this character needs. */
export function defaultPrintOptions(ch: Character, language: Language): PrintOptions {
  const casts = ch.spells.length > 0 || spellSlots(ch).length > 0 || pactSlots(ch).count > 0;
  return {
    mode: 'filled',
    sections: {
      core: true,
      profile: true,
      features: true,
      spells: casts,
      companions: (ch.companions?.length ?? 0) > 0,
      wildShape: !!wildShapeLimits(ch) || (isDruid(ch) && ch.level >= 2),
      notes: true,
      gear: true,
    },
    language,
    paper: 'a4',
    reference: true,
    extraCards: 2,
    notesPages: 1,
    keyFeaturesOnly: false,
    extrasFirst: false,
    blankPrepared: false,
    spellList: false,
  };
}

const esc = (s: string | number | undefined | null) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const check = (on: boolean, label: string) => `<span class="chk${on ? ' on' : ''}"></span>${esc(label)}`;
const dots = (total: number, filled = 0) => Array.from({ length: total }, (_, i) => `<span class="dot${i < filled ? ' on' : ''}"></span>`).join('');
const diamond = (on: boolean) => `<span class="dia${on ? ' on' : ''}"></span>`;

/** The d20 emblem used in page headers (original artwork, drawn here). */
const EMBLEM = `<svg class="emblem" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#7b1e1e" stroke-width="5" stroke-linejoin="round"><polygon points="50,4 90,27 90,73 50,96 10,73 10,27"/><polygon points="50,26 74,66 26,66"/><path d="M50,4 50,26 M90,27 74,66 M10,27 26,66 M50,96 74,66 M50,96 26,66 M90,73 74,66 M10,73 26,66 M90,27 50,26 M10,27 50,26"/></g></svg>`;

/**
 * `beasts` (the content library's) lets the Wild Shape page print the stat blocks of the known forms.
 */
export function buildSheetHtml(ch: Character | undefined, opts: PrintOptions, beasts: Record<string, BeastDef> = {}, listSpells: Spell[] = []): string {
  if (opts.fillOnly && opts.mode === 'filled' && ch) {
    // Page by page, in the sheet's order: the chosen pages filled, every other one as on a blank sheet.
    const fill = new Set(opts.fillOnly);
    let doc = '';
    const bodies: string[] = [];
    for (const k of PRINT_SECTIONS) {
      if (!opts.sections[k]) continue;
      const only = Object.fromEntries(PRINT_SECTIONS.map((s) => [s, s === k])) as PrintOptions['sections'];
      const filledPage = fill.has(k);
      const html = buildSheetHtml(filledPage ? ch : undefined, { ...opts, fillOnly: undefined, sections: only, mode: filledPage ? 'filled' : 'blank' }, beasts, filledPage ? listSpells : []);
      if (!doc) doc = html;
      bodies.push(html.slice(html.indexOf('<body>') + 6, html.lastIndexOf('</body>')));
    }
    if (!doc) return buildSheetHtml(ch, { ...opts, fillOnly: undefined }, beasts, listSpells);
    const head = doc.slice(0, doc.indexOf('<body>')).replace(/<title>[^<]*<\/title>/, `<title>${esc(ch.name)}</title>`);
    return `${head}<body>${bodies.join('')}</body></html>`;
  }
  const lang = opts.language;
  const t = (key: TKey, params?: TParams) => translate(lang, key, params);
  const filled = opts.mode === 'filled' && ch !== undefined;
  const c = filled ? ch : undefined;
  const v = (value: string | number | undefined | null) => (c ? esc(value) : '');
  const sections: string[] = [];

  const header = (title: string, intro?: string) =>
    `<header class="ph">${EMBLEM}<h1>${esc(title)}</h1>${intro ? `<p>${esc(intro)}</p>` : ''}</header>`;
  const footer = (label: string) => `<footer>◆ ${esc(label)} · ${esc(t('print.footer'))} ◆</footer>`;
  const box = (title: string, body: string, cls = '', hint = '') =>
    `<div class="box ${cls}"><div class="bt">${esc(title)}${hint ? ` <small>${esc(hint)}</small>` : ''}</div><div class="bb">${body}</div></div>`;
  const lines = (text: string | undefined, rows: number) =>
    `<div class="lines" style="min-height:${rows * 6.2}mm">${c && text ? esc(text) : ''}</div>`;
  const field = (label: string, value: string | number | undefined) => `<div class="f"><div class="fv">${v(value)}</div><div class="fl">${esc(label)}</div></div>`;

  // ---------- Page 1: core ----------
  if (opts.sections.core) {
    const prof = c ? proficiencyBonus(c.level) : undefined;
    const classLevel = c ? `${c.className} ${c.level}` : '';
    const abilities = ABILITIES.map((a) => {
      const skills = SKILLS_BY_ABILITY[a]
        .map((s) => {
          const level = c?.skills[s] ?? 0;
          return `<div class="sk">${dots(1, level >= 1 ? 1 : 0)}${diamond(level === 2)}<span class="sv">${c ? formatModifier(skillBonus(c, s)) : ''}</span><b>${esc(t(`skills.${s}`))}</b> <small>${esc(t(`print.skillHints.${s}`))}</small></div>`;
        })
        .join('');
      return `<div class="ab"><div class="abh"><div><h3>${esc(t(`abilityNames.${a}`))}</h3><small>${esc(t(`print.abilityHints.${a}`))}</small></div><div class="mod">${c ? formatModifier(abilityModifier(c.abilities[a])) : ''}<small>${esc(t('print.mod'))}</small></div><div class="score">${v(c?.abilities[a])}<small>${esc(t('print.score'))}</small></div></div><div class="sk">${dots(1, c?.savingThrows.includes(a) ? 1 : 0)}<span class="nodia"></span><span class="sv">${c ? formatModifier(saveBonus(c, a)) : ''}</span><b>${esc(t('print.savingThrow'))}</b></div>${skills}</div>`;
    }).join('');

    const attackRows = Math.max(6, c?.attacks.length ?? 0);
    const attacks = Array.from({ length: attackRows }, (_, i) => {
      const a = c?.attacks[i];
      return `<tr><td>${esc(a?.name)}</td><td>${esc(a?.bonus)}</td><td>${esc(a?.damage)}</td><td>${esc(a?.range)}</td><td>${esc(a?.notes)}</td></tr>`;
    }).join('');

    const turn = (['action', 'bonus', 'reaction', 'move'] as const)
      .map((k) => `<div class="turn"><div><b>${esc(t(`turn.${k}`))}</b><small>${esc(t(`turn.${k}Hint`))}</small></div>${lines(c?.turnNotes[k], k === 'action' ? 3 : 2)}</div>`)
      .join('');

    const d = c?.defenses;
    const defenseRow = (label: string, names: string[] | undefined) => `<div class="kv"><span>${esc(label)}</span><span>${v(names?.length ? names.join(', ') : undefined)}</span></div>`;
    const defenses = [
      defenseRow(t('defenses.resistances'), d?.resistances.map((x) => t(`damageTypes.${x}`))),
      defenseRow(t('defenses.immunities'), d?.immunities.map((x) => t(`damageTypes.${x}`))),
      defenseRow(t('defenses.vulnerabilities'), d?.vulnerabilities.map((x) => t(`damageTypes.${x}`))),
      defenseRow(t('defenses.conditionImmunities'), d && [...d.conditionImmunities.map((x) => t(`conditions.${x}.name`)), ...(d.exhaustionImmune ? [t('sheet.exhaustion')] : [])]),
    ].join('');
    const training = `<div class="row">${esc(t('training.armor'))}: ${ARMOR_TRAINING.map((a) => check(!!c?.training.armor.includes(a), t(`training.${a}`))).join(' ')} &nbsp; ${esc(t('training.weapons'))}: ${WEAPON_TRAINING.map((w) => check(!!c?.training.weapons.includes(w), t(`training.${w}`))).join(' ')}</div>
      <div class="kv"><span>${esc(t('training.otherWeapons'))}</span><span>${v(c?.training.otherWeapons)}</span></div>
      <div class="kv"><span>${esc(t('training.tools'))}</span><span>${v(c?.training.tools)}</span></div>
      <div class="kv"><span>${esc(t('training.languages'))}</span><span>${v(c?.training.languages)}</span></div>`;

    sections.push(`<section class="page">
      <header class="title">${EMBLEM}<div><h1>${esc(t('print.sheetTitle'))}</h1><p>${esc(t('print.sheetSubtitle'))}</p></div>${EMBLEM}</header>
      <div class="top">
        <div class="box id"><div class="bb">
          <div class="f big"><div class="fv">${v(c?.name)}</div><div class="fl">${esc(t('print.characterName'))}</div></div>
          <div class="g3">${field(t('print.classLevel'), classLevel)}${field(t('edit.subclass'), c?.subclass)}${field(t('characters.species'), c?.species)}</div>
          <div class="g3">${field(t('edit.background'), c?.background)}${field(t('print.player'), c?.player)}${field(t('print.xp'), c?.xp)}</div>
        </div></div>
        ${box(t('sheet.armorClass'), `<div class="shieldbox">${v(c?.armorClass)}</div><small>${esc(t('print.acHint'))}</small><div>${check(!!c?.shield, t('print.shield'))}</div>`, 'ac center')}
        ${box(t('sheet.hitPoints'), `<div class="hp"><div class="cell tall">${v(c?.hp.current)}<small>${esc(t('print.current'))}</small></div><div class="col"><div class="cell">${v(c?.hp.max)}<small>${esc(t('print.max'))}</small></div><div class="cell">${c && c.hp.temp ? c.hp.temp : ''}<small>${esc(t('sheet.temp'))}</small></div></div></div>`, 'hpbox')}
        ${box(t('sheet.hitDice'), `${field(t('print.hdTotal'), c ? (c.hitDice.pools?.length ? c.hitDice.pools.map((p) => `${p.count}d${p.die}`).join(' + ') : `${c.level}d${c.hitDice.die}`) : '')}${field(t('print.spent'), c ? c.hitDice.spent : '')}<small>${esc(t('print.hdHint'))}</small>`, 'center')}
        ${box(t('deathSaves.title'), `<div class="row">${esc(t('print.success'))} ${dots(3, c?.deathSaves.successes)}</div><div class="row">${esc(t('print.failure'))} ${dots(3, c?.deathSaves.failures)}</div><small>${esc(t('print.deathSavesHint'))}</small>`, 'center')}
      </div>
      <div class="stats">
        ${box(t('sheet.proficiency'), `<div class="big">${prof ? formatModifier(prof) : ''}</div><small>${esc(t('print.profHint'))}</small>`, 'center')}
        ${box(t('sheet.initiative'), `<div class="big">${c ? formatModifier(initiativeBonus(c)) : ''}</div><small>${esc(t('print.initHint'))}</small>`, 'center')}
        ${box(t('sheet.speed'), `<div class="big">${v(c?.speed)}</div><small>${esc(t('print.speedHint'))}</small>`, 'center')}
        ${box(t('print.size'), `<div class="big">${v(c ? currentSize(c) : undefined)}</div>`, 'center')}
        ${box(t('sheet.passivePerception'), `<div class="big">${c ? 10 + skillBonus(c, 'perception') : ''}</div><small>${esc(t('print.ppHint'))}</small>`, 'center')}
        ${box(t('sheet.inspiration'), `<div class="big">${dots(1, c?.heroicInspiration ? 1 : 0)}</div><small>${esc(t('print.inspirationHint'))}</small>`, 'center')}
        ${box(t('sheet.exhaustion'), `<div class="big">${dots(6, c?.exhaustion)}</div><small>${esc(t('print.exhaustionHint'))}</small>`, 'center wide')}
      </div>
      <div class="legend">${dots(1, 1)} ${esc(t('print.proficientLegend'))} &nbsp; ${diamond(true)} ${esc(t('print.expertiseLegend'))}</div>
      <div class="main">
        <div class="left">${abilities}</div>
        <div class="right">
          ${box(t('attacks.title'), `<table class="grid"><thead><tr><th>${esc(t('attacks.name'))}</th><th>${esc(t('attacks.bonus'))}</th><th>${esc(t('attacks.damage'))}</th><th>${esc(t('attacks.range'))}</th><th>${esc(t('attacks.notes'))}</th></tr></thead><tbody>${attacks}</tbody></table><small>${esc(t('print.attackHint'))}</small>`)}
          ${box(t('turn.title'), turn, '', t('turn.hint'))}
          ${box(t('training.title'), training)}
          ${box(t('defenses.title'), defenses)}
          ${box(t('training.senses'), lines(c?.senses, 5))}
        </div>
      </div>
      ${footer(t('print.sectionCore'))}
    </section>`);
  }

  // ---------- Page 2: profile ----------
  if (opts.sections.profile) {
    const p = (k: ProfileField) => c?.profile[k];
    const grid = (['age', 'height', 'weight', 'eyes', 'hair', 'skin', 'pronouns', 'alignment', 'faith', 'homeland', 'occupation'] as const)
      .map((k) => field(t(`profile.${k}`), p(k)))
      .concat(field(t('print.size'), c ? currentSize(c) : undefined))
      .join('');
    const wide = (['marks', 'clothing', 'voice'] as const).map((k) => `<div class="kv"><span>${esc(t(`profile.${k}`))}</span><span>${v(p(k))}</span></div>`).join('');
    const factions = c?.profile.factions ?? [];
    const factionRows = Array.from({ length: Math.max(4, factions.length) }, (_, i) => {
      const f = factions[i];
      return `<tr><td>${esc(f?.name)}</td><td>${esc(f?.rank)}</td><td>${(['ally', 'neutral', 'hostile'] as const).map((s) => check(f?.standing === s, t(`profile.${s}`))).join(' ')}</td><td>${esc(f?.notes)}</td></tr>`;
    }).join('');
    sections.push(`<section class="page">
      ${header(t('profile.title'), t('profile.intro'))}
      <div class="g-portrait">${box(t('profile.portrait'), c && isPortrait(c.profile.portrait) ? `<div class="portrait"><img src="${c.profile.portrait}" alt=""></div>` : '<div class="portrait"></div>')}${box(t('profile.appearance'), `<div class="g4">${grid}</div>${wide}`)}</div>
      <div class="g4">${(['personality', 'ideals', 'bonds', 'flaws'] as const).map((k) => box(t(`profile.${k}`), lines(p(k), 3))).join('')}</div>
      <div class="g-back">${box(t('profile.backstory'), lines(p('backstory'), 18))}<div class="stack">${box(t('profile.allies'), lines(p('allies'), 8), '', t('profile.alliesHint'))}${box(t('profile.enemies'), lines(p('enemies'), 8))}</div></div>
      ${box(t('profile.factions'), `<table class="grid"><thead><tr><th>${esc(t('profile.faction'))}</th><th>${esc(t('profile.rank'))}</th><th>${esc(t('profile.standing'))}</th><th>${esc(t('profile.factionNotes'))}</th></tr></thead><tbody>${factionRows}</tbody></table>`)}
      <div class="g3">${box(t('profile.goals'), lines(p('goals'), 4))}${box(t('profile.secrets'), lines(p('secrets'), 4), '', t('profile.secretsHint'))}${box(t('profile.otherNotes'), lines(p('otherNotes'), 4))}</div>
      ${footer(t('print.sectionProfile'))}
    </section>`);
  }

  // ---------- Pages 3–4: features ----------
  if (opts.sections.features) {
    const list: (Feature | undefined)[] = c ? c.features.filter((f) => !opts.keyFeaturesOnly || isKeyFeature(f)) : [];
    const blanks = c ? opts.extraCards : BLANK_CARDS + opts.extraCards;
    for (let i = 0; i < blanks; i++) list.push(undefined);
    const cards = list
      .map((f) => {
        const u = f?.uses;
        const circles = u ? dots(u.max, u.used) : f ? '—' : dots(6);
        return `<div class="card"><div class="kv"><span>${esc(t('print.feature'))}</span><span><b>${esc(f?.name)}</b>${f?.source ? ` <small>(${esc(f.source)})</small>` : ''}</span><span>${esc(t('print.lvl'))}</span><span class="short">${esc(f?.level)}</span></div>
          <div class="row">${esc(t('print.from'))}: ${ORIGINS.map((o) => check(f?.origin === o, t(`origins.${o}`))).join(' ')}</div>
          <div class="row">${esc(t('print.useItAs'))}: ${ACTIVATIONS.map((a) => check(f?.activation === a, t(`activations.${a}`))).join(' ')}</div>
          <div class="row">${esc(t('print.uses'))}: ${circles} &nbsp; ${esc(t('print.getBackOn'))}: ${check(u?.recharge === 'short', t('sheet.shortRest'))} ${check(u?.recharge === 'long', t('sheet.longRest'))} ${check(false, t('print.other'))}</div>
          <div class="red">${esc(t('print.whatItDoes'))}</div>${lines(f ? rulesText(f.description, lang, t) : undefined, 4)}</div>`;
      })
      .join('');
    sections.push(`<section class="page">${header(t('print.featuresTitle'), t('print.featuresIntro'))}<div class="cards">${cards}</div>${footer(t('print.sectionFeatures'))}</section>`);
  }

  // ---------- Pages 5+: spells ----------
  if (opts.sections.spells) {
    const ability = c ? spellcastingAbility(c) : undefined;
    const dc = c ? spellSaveDC(c) : undefined;
    const atk = c ? spellAttackBonus(c) : undefined;
    const slots = c ? spellSlots(c) : [];
    const pact = c ? pactSlots(c) : { count: 0, level: 0 };
    const slotCells = BLANK_SLOT_CIRCLES.map((blank, i) => {
      const total = c ? (slots[i] ?? 0) : 0;
      const circles = c ? dots(total, c.slotsUsed[i] ?? 0) : dots(blank);
      return `<div class="slot"><b>${i + 1}</b><span class="line">${c && total ? total : ''}</span>${circles}</div>`;
    }).join('');
    const rules = opts.reference
      ? `<div class="g3 rules">${(['ritual', 'components', 'concentration', 'slots', 'attack', 'always'] as const)
          .map((k) => `<div class="note"><b>${esc(t(`print.spellRules.${k}Title`))}</b><p>${esc(t(`print.spellRules.${k}`))}</p></div>`)
          .join('')}</div>`
      : '';
    const sorted = c ? [...c.spells].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)) : [];
    const blanks = c ? opts.extraCards : BLANK_CARDS + opts.extraCards;
    const withBlanks = (spells: Spell[], n: number): (Spell | undefined)[] => [...spells, ...Array.from({ length: n }, () => undefined)];
    // Extras first: their own page(s) with room for more, then the class spells.
    const split = opts.extrasFirst && !!c;
    // Extras fill the first two spell pages (8 cards, then 12), so class spells start on the third.
    const extras = sorted.filter(isExtraSpell);
    const extraSlots = Math.max(FIRST_SPELL_PAGES, extras.length <= 8 ? 8 : 8 + Math.ceil((extras.length - 8) / 12) * 12);
    const list = split ? withBlanks(extras, Math.max(blanks, extraSlots - extras.length)) : withBlanks(sorted, blanks);
    const own = sorted.filter((s) => !isExtraSpell(s));
    const fullList = opts.allClassSpells ? [...own, ...listSpells].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)) : own;
    const classList = split ? withBlanks(fullList, blanks) : [];
    /** How the spell is cast and what it comes from, e.g. "Pact slot · From Fiend Patron". */
    const castNote = (s: Spell) => {
      if (!c) return '';
      const how = spellCasting(c, s);
      const res =
        how.mode === 'atWill'
          ? t('spells.atWill')
          : how.mode === 'pact'
            ? t('spells.pactSlot')
            : how.mode === 'free' && how.free
              ? t('spells.freeUses', { left: how.free.max - how.free.used, max: how.free.max, rest: how.free.recharge === 'short' ? t('print.sr') : t('print.lr') })
              : t('spells.spellSlot');
      return [res, s.from ? t('spells.fromSource', { source: s.from }) : ''].filter(Boolean).join(' · ');
    };
    /** Final healing/damage with every bonus, or the spell's own effect text. */
    const effectText = (s: Spell | undefined) => {
      if (!s || !c) return s?.effect;
      const nums = spellNumbers(c, s);
      if (!nums.length) return s.effect;
      return nums
        .map((n) => {
          const formula = n.times > 1 ? `${n.times} × ${n.formula}` : n.formula;
          return n.kind === 'heal' ? t('spells.heals', { formula }) : n.type ? t('spells.dealsTyped', { formula, type: t(`damageTypes.${n.type}`) }) : t('spells.deals', { formula });
        })
        .join(' / ');
    };
    const card = (s: Spell | undefined) => {
        const comp = s?.components;
        const how = s && c ? spellCasting(c, s) : undefined;
        const free = how?.mode === 'free' ? how.free : undefined;
        const note = s ? [castNote(s), rulesText(s.notes, lang, t)].filter(Boolean).join('\n') : undefined;
        return `<div class="card"><div class="kv"><span>${esc(t('print.spell'))}</span><span><b>${esc(s?.name)}</b></span><span>${esc(t('print.lvl'))}</span><span class="short">${s ? (s.level === 0 ? '0' : s.level) : ''}</span></div>
          <div class="row">${check(!!s?.prepared && !opts.blankPrepared, t('print.prepared'))} ${check(!!s?.alwaysPrepared, t('print.always'))} ${check(!!s?.concentration, t('print.conc'))} ${check(!!s?.ritual, t('print.ritual'))}</div>
          <div class="row red">${esc(t('print.from'))}: ${ORIGINS.filter((o) => o !== 'background').map((o) => check(s?.origin === o, t(`origins.${o}`))).join(' ')}</div>
          <div class="g3s">${field(t('print.time'), s?.castingTime)}${field(t('print.range'), s?.range)}${field(t('print.duration'), s?.duration)}<div class="row">${check(!!comp?.v, 'V')} ${check(!!comp?.s, 'S')} ${check(!!comp?.m, 'M')}</div></div>
          <div class="kv"><span>${esc(t('print.atkSave'))}</span><span>${esc(s?.attackOrSave)}</span><span class="red">${esc(t('print.damageEffect'))}</span><span>${esc(effectText(s))}</span></div>
          ${lines(note, 3)}
          <div class="kv dashed"><span>${esc(t('print.upcast'))}</span><span>${esc(s ? rulesText(s.upcast, lang, t) : undefined)}</span><span>${esc(t('print.freeCasts'))} ${free ? dots(free.max, free.used) : dots(3)} ${check(free?.recharge === 'short', t('print.sr'))} ${check(!!free && free.recharge !== 'short', t('print.lr'))}</span></div></div>`;
    };
    // Like the paper sheet: 8 cards under the spell header, then 12 a page, each page its own section
    // so the class spells always start on a fresh page (the third, with extras first).
    const chunks = <T,>(xs: T[], n: number): T[][] => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
    const firstPage = split ? list.slice(0, 8) : list;
    const cards = firstPage.map(card).join('');
    const morePages = (xs: (Spell | undefined)[], title: string, intro?: string) =>
      chunks(xs, 12).map((page, i) => `<section class="page">${header(title, i === 0 ? intro : undefined)}<div class="cards">${page.map(card).join('')}</div>${footer(t('print.sectionSpells'))}</section>`);
    sections.push(`<section class="page">${header(t('print.spellsTitle'), t('print.spellsIntro'))}
      <div class="spelltop">
        ${box(t('print.castingAbility'), `<div class="big">${ability ? esc(t(`abilities.${ability}`)) : ''}</div><small>${esc(t('print.castingAbilityHint'))}</small>`, 'center')}
        ${box(t('print.spellSaveDc'), `<div class="big">${opts.blankNumbers ? '' : v(dc)}</div><small>${esc(t('print.spellSaveDcHint'))}</small>`, 'center')}
        ${box(t('print.spellAttack'), `<div class="big">${atk !== undefined && !opts.blankNumbers ? formatModifier(atk) : ''}</div><small>${esc(t('print.spellAttackHint'))}</small>`, 'center')}
        ${box(t('print.preparedMax'), `<div class="big"></div><small>${esc(t('print.preparedMaxHint'))}</small>`, 'center')}
        ${box(t('print.spellSlots'), `<div class="slots">${slotCells}</div>`, 'wide3', t('print.spellSlotsHint'))}
        ${box(`${t('print.pactMagic')} ${t('print.pactMagicSub')}`, `<div class="row">${esc(t('print.slots'))} ${c ? dots(pact.count, c.pactSlotsUsed) : dots(4)}</div>${field(t('print.slotLevel'), c && pact.count ? pact.level : '')}<small>${esc(t('print.pactHint'))}</small>`)}
      </div>
      ${rules}
      ${split ? `<h2 class="sub">${esc(t('print.extraSpellsTitle'))}</h2><small>${esc(t('print.extraSpellsHint'))}</small>` : ''}
      <div class="cards">${cards}</div>${footer(t('print.sectionSpells'))}</section>`);
    if (split) {
      sections.push(...morePages(list.slice(8), t('print.extraSpellsTitle')));
      sections.push(...morePages(classList, t('print.classSpellsTitle'), t('print.classSpellsIntro')));
    }
    if (opts.spellList) {
      const rowsWanted = Math.max(28, sorted.length + 4);
      const rows = Array.from({ length: rowsWanted }, (_, i) => {
        const s = sorted[i];
        const tick = s?.alwaysPrepared ? check(true, '') : check(!!s?.prepared && !opts.blankPrepared && s.level > 0, '');
        const flags = s ? [s.concentration ? t('print.conc') : '', s.ritual ? t('print.ritual') : ''].filter(Boolean).join(', ') : '';
        const where = s ? (s.from ?? (s.origin ? t(`origins.${s.origin}`) : '')) : '';
        return `<tr><td class="ck">${s && s.level === 0 ? '—' : tick}</td><td class="ck">${s ? (s.level === 0 ? '0' : s.level) : ''}</td><td><b>${esc(s?.name)}</b></td><td>${esc(s?.castingTime)}</td><td>${esc(s?.range)}</td><td>${esc(flags)}</td><td>${esc(where)}</td></tr>`;
      }).join('');
      sections.push(`<section class="page">${header(t('print.spellListTitle'), t('print.spellListIntro'))}<table class="grid slist"><thead><tr><th>${esc(t('print.prepared'))}</th><th>${esc(t('print.lvl'))}</th><th>${esc(t('print.spell'))}</th><th>${esc(t('print.time'))}</th><th>${esc(t('print.range'))}</th><th>${esc(t('print.conc'))} / ${esc(t('print.ritual'))}</th><th>${esc(t('print.from'))}</th></tr></thead><tbody>${rows}</tbody></table>${footer(t('print.sectionSpells'))}</section>`);
    }
  }

  // ---------- Companions ----------
  if (opts.sections.companions) {
    const SOURCE_OF = { familiar: 'findFamiliar', primal: 'beastMaster', steed: 'findSteed', beast: 'other', summon: 'summon', other: 'other' } as const;
    const card = (n: number, comp?: Companion) => {
      const s = c && comp ? companionStats(c, comp, beasts) : undefined;
      const cell = (label: string, value?: string | number) => `<div class="cell">${v(value)}<small>${esc(label)}</small></div>`;
      const abil = ABILITIES.map((a) => {
        const score = s?.abilities[a];
        return `<div class="mini"><b>${esc(t(`abilities.${a}`))}</b><div class="cell">${score !== undefined ? v(`${score} (${formatModifier(abilityModifier(score))})`) : ''}</div><small>${esc(t('print.mod'))} | ${esc(t('print.save'))}</small></div>`;
      }).join('');
      const source = comp ? SOURCE_OF[comp.kind] : undefined;
      const sources = (['findFamiliar', 'wildCompanion', 'beastMaster', 'findSteed', 'pactOfTheChain', 'summon', 'other'] as const)
        .map((k) => check(!!c && k === source, t(`print.companionSources.${k}`)))
        .join(' ');
      const kvValue = { skills: s?.skills, senses: s?.senses, resistImmune: undefined, languages: s?.languages, commands: undefined } as const;
      const kv = (['skills', 'senses', 'resistImmune', 'languages', 'commands'] as const).map((k) => `<div class="kv"><span>${esc(t(`print.${k}`))}</span><span>${v(kvValue[k])}</span></div>`).join('');
      const attacks = (s?.actions ?? []).filter((x) => x.toHit !== undefined || x.damage).slice(0, 3);
      const rows = [0, 1, 2]
        .map((i) => {
          const a = attacks[i];
          return a && c ? `<tr><td>${esc(a.name)}</td><td>${a.toHit !== undefined ? esc(formatModifier(a.toHit)) : ''}</td><td>${esc(a.damage ?? '')}</td><td>${esc(a.text)}</td></tr>` : '<tr><td></td><td></td><td></td><td></td></tr>';
        })
        .join('');
      const traits = s
        ? [...(s.traits ?? []), ...(s.actions ?? []).filter((x) => !attacks.includes(x)), ...(s.bonusActions ?? []), ...(s.reactions ?? [])].map((x) => `${x.name}. ${x.text}`).join('\n')
        : undefined;
      const passive = s?.senses.match(/Passive Perception (\d+)/i)?.[1];
      const hp = comp ? `${comp.hp.current} / ${comp.hp.max}` : undefined;
      return box(
        t('print.companion', { n }),
        `<div class="g4">${field(t('print.name'), comp?.name)}${field(t('print.speciesForm'), s?.name)}${field(t('print.size'), s ? t(`wildShape.sizes.${s.size}`) : undefined)}${field(t('print.type'), s?.type)}</div>
        <div class="row">${esc(t('print.source'))}: ${sources}</div>
        <div class="g6">${cell(t('sheet.armorClass'), s?.ac)}${cell(t('print.hpCurrentMax'), hp)}${cell(t('print.tempHp'), comp?.hp.temp || undefined)}${cell(t('sheet.initiative'), s ? formatModifier(abilityModifier(s.abilities.dex)) : undefined)}${cell(t('print.speeds'), s ? beastSpeeds(s) : undefined)}${cell(t('print.passivePerc'), passive)}</div>
        <div class="g6">${abil}</div>
        <div class="g2"><div><table class="grid"><thead><tr><th>${esc(t('print.attackAction'))}</th><th>${esc(t('print.bonusDc'))}</th><th>${esc(t('print.damageType'))}</th><th>${esc(t('print.notes'))}</th></tr></thead><tbody>${rows}</tbody></table>${kv}</div><div><div class="red">${esc(t('print.traits'))}</div>${lines(traits, 9)}<div class="kv"><span>${esc(t('print.conditions'))}</span><span></span></div></div></div>`,
      );
    };
    const reminder = opts.reference ? `<div class="note"><b>${esc(t('print.familiarTitle'))}</b><p>${esc(t('print.familiar'))}</p></div>` : '';
    // Two companions per page; at least one page (blank cards to fill in by hand).
    const list = c?.companions ?? [];
    const pages = Math.max(1, Math.ceil(list.length / 2));
    for (let p = 0; p < pages; p++) {
      const a = list[p * 2];
      const b = list[p * 2 + 1];
      sections.push(
        `<section class="page">${header(t('print.companionsTitle'), t('print.companionsIntro'))}${card(p * 2 + 1, a)}${card(p * 2 + 2, b)}${p === pages - 1 ? reminder : ''}${footer(t('print.sectionCompanions'))}</section>`,
      );
    }
  }

  // ---------- Wild Shape ----------
  if (opts.sections.wildShape) {
    const limits = c ? wildShapeLimits(c) : undefined;
    const tracked = c ? wildShapeUsesLeft(c) : undefined;
    const uses = tracked?.max ?? (c && isDruid(c) ? wildShapeUses(c.level) : 4);
    const druidLevel = limits?.druidLevel ?? (c && isDruid(c) ? c.level : undefined);
    const tempHp = limits ? limits.tempHp || '' : (druidLevel ?? '');
    const tracker = `<div class="row">${esc(t('print.uses'))} ${dots(uses, tracked ? tracked.max - tracked.left : 0)}</div>${field(t('print.wsDuration'), druidLevel ? Math.floor(druidLevel / 2) : '')}${field(t('print.wsTempHp'), tempHp)}<small>${esc(t('print.wsUsesHint'))}</small>`;
    const known = (c?.wildShape?.known ?? []).map((id) => beasts[id]).filter((b): b is BeastDef => !!b);
    const formRows = Array.from({ length: Math.max(8, known.length) }, (_, i) => {
      const b = known[i];
      return `<tr><td>${esc(b?.name)}</td><td>${b ? formatCr(b.cr) : ''}</td><td>${b ? (b.speed.fly ? '✓' : '—') : ''}</td><td>${b ? `${t('wildShape.ac')} ${b.ac} · ${t('wildShape.hp')} ${b.hp}` : ''}</td></tr>`;
    }).join('');
    const forms = `<table class="grid"><thead><tr><th>${esc(t('print.beast'))}</th><th>${esc(t('print.cr'))}</th><th>${esc(t('print.fly'))}</th><th>${esc(t('print.page'))}</th></tr></thead><tbody>${formRows}</tbody></table><small>${esc(t('print.formsHint'))}</small>`;
    const beast = (b?: BeastDef) => {
      const attacks = b ? b.actions.filter((a) => a.toHit !== undefined || a.damage) : [];
      const rows = Array.from({ length: Math.max(2, attacks.length) }, (_, i) => {
        const a = attacks[i];
        return `<tr><td>${esc(a?.name)}</td><td>${a?.toHit !== undefined ? formatModifier(a.toHit) : ''}</td><td>${esc(a?.damage)}</td><td>${esc(a?.text)}</td></tr>`;
      }).join('');
      const traits = b ? [...(b.traits ?? []), ...b.actions.filter((a) => a.toHit === undefined && !a.damage), ...(b.bonusActions ?? []), ...(b.reactions ?? [])].map((e) => `${e.name}. ${e.text}`).join('\n') : undefined;
      const mod = (a: 'str' | 'dex' | 'con') => (b ? `${b.abilities[a]} (${formatModifier(abilityModifier(b.abilities[a]))})` : '');
      return `<div class="card"><div class="g6">${field(t('print.beastForm'), b?.name)}${field(t('print.cr'), b ? formatCr(b.cr) : '')}${field(t('print.size'), b ? t(`wildShape.sizes.${b.size}`) : '')}${field(t('sheet.armorClass'), b?.ac)}${field('HP', b?.hp)}${field(t('print.speeds'), b ? beastSpeeds(b) : '')}</div>
      <div class="g6">${field('STR', mod('str'))}${field('DEX', mod('dex'))}${field('CON', mod('con'))}${field(t('print.senses'), b?.senses)}<div></div>${field(t('print.skills'), b?.skills)}</div>
      <table class="grid"><thead><tr><th>${esc(t('print.attack'))}</th><th>${esc(t('print.toHit'))}</th><th>${esc(t('print.damageType'))}</th><th>${esc(t('print.effect'))}</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="kv"><span>${esc(t('print.traits'))}</span><span></span></div><div class="lines" style="min-height:${3 * 6.2}mm">${esc(traits)}</div></div>`;
    };
    const active = c?.wildShape?.active ? beasts[c.wildShape.active.beastId] : undefined;
    const cardsFor: (BeastDef | undefined)[] = [active, ...known.filter((b) => b !== active)].filter((b): b is BeastDef => !!b);
    while (cardsFor.length < 3) cardsFor.push(undefined);
    const reminder = opts.reference ? `<div class="note"><b>${esc(t('print.whileShiftedTitle'))}</b><p>${esc(t('print.whileShifted'))}</p></div>` : '';
    sections.push(`<section class="page">${header(t('print.wildShapeTitle'), t('print.wildShapeIntro'))}<div class="g-ws">${box(t('print.wildShapeTracker'), tracker)}${box(t('print.knownForms'), forms, '', t('print.knownFormsHint'))}</div>${cardsFor.map((b) => beast(b)).join('')}${reminder}${footer(t('print.sectionWildShape'))}</section>`);
  }

  // ---------- Notes ----------
  if (opts.sections.notes) {
    for (let i = 0; i < Math.max(1, opts.notesPages); i++) {
      const text = i === 0 ? c?.notes : undefined;
      sections.push(`<section class="page">${header(i === 0 ? t('print.notesTitle') : `${t('print.notesTitle')} ${t('print.continued')}`, t('print.notesIntro'))}
        <div class="g3s notehead">${field(t('print.session'), '')}${field(t('print.date'), '')}${field(t('print.where'), '')}</div>
        <div class="box"><div class="bb">${lines(text, 38)}</div></div>${footer(t('print.sectionNotes'))}</section>`);
    }
  }

  // ---------- Gear & quick reference ----------
  if (opts.sections.gear) {
    const items = c?.inventory ?? [];
    const magic = items.filter((i) => i.requiresAttunement);
    const consumables = items.filter((i) => i.kind === 'consumable' && !i.requiresAttunement);
    const treasure = items.filter((i) => i.kind === 'treasure' && !i.requiresAttunement);
    const gear = items.filter((i) => !i.requiresAttunement && i.kind !== 'consumable' && i.kind !== 'treasure').sort((a, b) => Number(b.equipped) - Number(a.equipped));
    const itemLine = (i: Item | undefined) => `<div class="li">${i ? `${esc(i.name)}${i.quantity > 1 ? ` ×${i.quantity}` : ''}${i.notes ? ` <small>· ${esc(i.notes)}</small>` : ''}` : ''}</div>`;
    const pad = <T,>(list: T[], n: number): (T | undefined)[] => [...list, ...Array.from({ length: Math.max(0, n - list.length) }, () => undefined)];
    const left = `
      ${box(t('print.equipment'), `<div class="kv"><span>${esc(t('print.armorWorn'))}</span><span>${esc(gear.find((i) => i.equipped && /armor|zırh|mail|plate|leather|shirt/i.test(i.name))?.name)}</span></div>${pad(gear, 13).map(itemLine).join('')}`)}
      ${box(t('print.magicItems'), pad(magic, 5).map((i) => `<div class="li">${check(!!i?.attuned, '')} ${esc(i?.name)}</div>`).join(''), '', t('print.magicItemsHint'))}
      ${box(t('print.consumables'), pad(consumables, 5).map((i) => `<div class="li">${esc(i?.name)}<span class="right">${i ? `×${i.quantity}` : dots(5)}</span></div>`).join(''), '', t('print.consumablesHint'))}
      ${box(t('print.coins'), `<div class="g5">${(['cp', 'sp', 'ep', 'gp', 'pp'] as const).map((k) => `<div class="cell">${c ? c.currency[k] : ''}<small>${k.toUpperCase()}</small></div>`).join('')}</div><small>${esc(t('print.coinRates'))}</small>`)}
      ${box(t('print.treasure'), pad(treasure, 10).map(itemLine).join(''), '', t('print.treasureHint'))}`;
    const def = (name: string, text: string) => `<div class="def"><b>${esc(name)}</b><span>${esc(text)}</span></div>`;
    const R = (k: string) => t(`print.ref.${k}` as TKey);
    const ref = opts.reference
      ? `<div class="ref">
        <h4>${esc(R('turnTitle'))}</h4>
        <div class="g2">${(
          [
            ['move', 'turn.move'],
            ['action', 'turn.action'],
            ['bonus', 'turn.bonus'],
            ['reaction', 'turn.reaction'],
          ] as const
        )
          .map(([k, label]) => `<div class="mini-note"><b class="red">${esc(t(label))}</b><span>${esc(R(k))}</span></div>`)
          .join('')}</div><p>${esc(R('freeStuff'))}</p>
        <h4>${esc(R('actionsTitle'))}</h4>${['attack', 'magic', 'dash', 'disengage', 'dodge', 'help', 'hide', 'influence', 'ready', 'search', 'study', 'utilize'].map((k) => def(R(`${k}Name`), R(k))).join('')}
        <h4>${esc(R('diceTitle'))}</h4><p>${esc(R('d20'))}</p><p>${esc(R('advantage'))}</p><p>${esc(R('natural'))}</p>
        <h4>${esc(R('knowTitle'))}</h4>${['opportunity', 'cover', 'zero', 'shortRest', 'longRest'].map((k) => def(R(`${k}Name`), R(k))).join('')}
        <h4>${esc(R('conditionsTitle'))}</h4>${(['blinded', 'charmed', 'deafened', 'frightened', 'grappled', 'incapacitated', 'invisible', 'paralyzed', 'petrified', 'poisoned', 'prone', 'restrained', 'stunned', 'unconscious'] as const)
          .map((k) => def(t(`conditions.${k}.name`), t(`conditions.${k}.summary`)))
          .join('')}${def(t('sheet.exhaustion'), R('exhaustion'))}
        <h4>${esc(R('grappleTitle'))}</h4><p>${esc(R('grapple'))}</p>
        <h4>${esc(R('masteryTitle'))}</h4>${['cleave', 'graze', 'nick', 'push', 'sap', 'slow', 'topple', 'vex'].map((k) => def(R(`${k}Name`), R(k))).join('')}
        <h4>${esc(R('movingTitle'))}</h4>${['difficult', 'longJump', 'highJump', 'falling', 'twoWeapons'].map((k) => def(R(`${k}Name`), R(k))).join('')}
        <h4>${esc(R('lightTitle'))}</h4>${['dim', 'dark', 'darkvision'].map((k) => def(R(`${k}Name`), R(k))).join('')}
        <h4>${esc(R('extrasTitle'))}</h4>${['potions', 'readySpell', 'armorTraining', 'inspiration'].map((k) => def(R(`${k}Name`), R(k))).join('')}
      </div>`
      : '';
    sections.push(`<section class="page"><div class="g-gear${opts.reference ? '' : ' solo'}"><div class="stack">${left}</div>${ref}</div>${footer(`${t('print.sectionGear')}${opts.reference ? ` · ${t('print.referenceFooter')}` : ''}`)}</section>`);
  }

  const size = opts.paper === 'a4' ? 'A4' : 'letter';
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(c?.name || t('print.sheetTitle'))}</title><style>@page{size:${size};margin:9mm}${CSS}</style></head><body>${sections.join('')}</body></html>`;
}

const CSS = `
*{box-sizing:border-box}
body{margin:0;font-family:"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;font-size:7.6pt;color:#222;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h3,h4,.bt{font-family:Georgia,"Times New Roman",serif;letter-spacing:.06em;text-transform:uppercase}
small{font-size:6.2pt;color:#666}
b{font-weight:600}
.page{break-before:page;page-break-before:always}
.page:first-child{break-before:auto;page-break-before:auto}
.red{color:#7b1e1e;font-size:6.6pt;text-transform:uppercase;letter-spacing:.03em}
.emblem{width:12mm;height:12mm;flex:none}
header.title{display:flex;align-items:center;justify-content:space-between;margin-bottom:3mm;border-bottom:1.2pt solid #7b1e1e;padding-bottom:1.5mm}
header.title div{text-align:center}
header.title h1{font-size:20pt;margin:0;letter-spacing:.25em}
header.title p{margin:0;color:#7b1e1e;font-style:italic;font-family:Georgia,serif}
header.ph{display:flex;align-items:center;gap:3mm;border-bottom:3pt double #7b1e1e;padding-bottom:1.5mm;margin-bottom:3mm}
header.ph h1{font-size:15pt;margin:0;white-space:nowrap}
header.ph p{margin:0;font-size:7pt;color:#444}
footer{text-align:center;font-size:6pt;color:#7b1e1e;margin-top:2mm}
.box{border:.8pt solid #222;border-radius:2.2mm;overflow:hidden;break-inside:avoid;margin-bottom:2mm;background:#fff}
.bt{background:#efe8dc;border-bottom:.6pt solid #222;padding:1mm 2mm;font-size:7.4pt;font-weight:700;text-align:center}
.bt small{text-transform:none;letter-spacing:0;font-family:"Segoe UI",Arial,sans-serif;font-weight:400}
.bb{padding:1.4mm 2mm}
.center .bb{text-align:center}
.big{font-size:14pt;font-weight:600;min-height:8mm;display:flex;align-items:center;justify-content:center;gap:1mm}
.f{display:flex;flex-direction:column;justify-content:flex-end;min-width:0}
.fv{border-bottom:.6pt solid #999;min-height:4.6mm;font-size:8.6pt;padding:0 .5mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.f.big .fv{font-size:13pt;min-height:8mm;border-bottom-color:#222}
.fl{font-size:5.8pt;color:#666;text-transform:uppercase;letter-spacing:.04em}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:2mm}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:2mm}
.g3s{display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:1.5mm;align-items:end}
.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm}
.g5{display:grid;grid-template-columns:repeat(5,1fr);gap:1.5mm}
.g6{display:grid;grid-template-columns:repeat(6,1fr);gap:1.5mm;margin:1mm 0}
.top{display:grid;grid-template-columns:2.3fr .8fr 1.5fr .95fr 1.05fr;gap:2mm}
.stats{display:grid;grid-template-columns:repeat(6,1fr) 1.8fr;gap:2mm}
.stats .bt,.spelltop .bt{font-size:6.6pt}
.legend{font-size:6.6pt;margin:0 0 1.5mm}
.main{display:grid;grid-template-columns:.78fr 1.22fr;gap:2.5mm}
.ab{border:.8pt solid #222;border-radius:2.2mm;padding:1.2mm 2mm;margin-bottom:1.8mm;break-inside:avoid}
.abh{display:flex;align-items:center;gap:1.5mm;border-bottom:.6pt solid #222;padding-bottom:1mm;margin-bottom:.8mm}
.abh>div:first-child{flex:1}
.abh h3{margin:0;font-size:10pt}
.mod{width:11mm;height:11mm;border:1.4pt solid #7b1e1e;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11pt;font-weight:700}
.score{width:9mm;height:8mm;border:.6pt solid #222;border-radius:1.5mm;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:9pt}
.mod small,.score small{font-size:4.6pt;font-weight:400;text-transform:uppercase}
.sk{display:flex;align-items:center;gap:1mm;line-height:4.2mm;white-space:nowrap;overflow:hidden}
.sk small{overflow:hidden;text-overflow:ellipsis}
.sv{display:inline-block;width:6mm;border-bottom:.6pt solid #222;text-align:center;font-weight:600}
.dot{display:inline-block;width:2.8mm;height:2.8mm;border:.7pt solid #222;border-radius:50%;margin:0 .35mm;vertical-align:middle}
.dot.on{background:#222}
.dia{display:inline-block;width:2.3mm;height:2.3mm;border:.7pt solid #7b1e1e;transform:rotate(45deg);margin:0 .6mm;vertical-align:middle}
.dia.on{background:#7b1e1e}
.nodia{display:inline-block;width:3.5mm}
.chk{display:inline-block;width:2.6mm;height:2.6mm;border:.7pt solid #222;border-radius:.6mm;margin:0 .6mm 0 1mm;vertical-align:middle}
.chk.on{background:#222}
.row{margin:.6mm 0;white-space:nowrap;overflow:hidden}
.kv{display:flex;align-items:flex-end;gap:1.5mm;margin:.8mm 0}
.kv>span:first-child{font-size:6pt;color:#555;text-transform:uppercase;white-space:nowrap}
.kv>span:nth-child(2){flex:1;border-bottom:.6pt solid #999;min-height:4mm;font-size:8pt}
.kv>span.short{flex:0 0 8mm;border-bottom:.6pt solid #999;min-height:4mm}
.kv.dashed{border-top:.6pt dashed #999;padding-top:.8mm}
.shieldbox{width:16mm;height:12mm;margin:0 auto 1mm;border:1pt solid #222;border-radius:1mm 1mm 50% 50%/1mm 1mm 40% 40%;font-size:15pt;font-weight:700;display:flex;align-items:center;justify-content:center}
.hp{display:grid;grid-template-columns:1.3fr 1fr;gap:1.5mm}
.hp .col{display:grid;gap:1.5mm}
.cell{border:.6pt solid #999;border-radius:1.2mm;min-height:8mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:.6mm;font-size:11pt;font-weight:600}
.cell small{font-size:5.4pt;font-weight:400;text-transform:uppercase}
.cell.tall{min-height:17.5mm;font-size:17pt}
.mini{border:.6pt solid #222;border-radius:1.2mm;text-align:center;overflow:hidden}
.mini b{display:block;background:#efe8dc;font-family:Georgia,serif}
.mini .cell{border:0;min-height:6mm}
table.grid{width:100%;border-collapse:collapse;table-layout:fixed}
table.slist td,table.slist th{height:6.4mm}table.slist .ck{text-align:center}table.slist th:nth-child(-n+2){width:9%}table.slist th:nth-child(3){width:28%}
h2.sub{font-size:11pt;margin:2mm 0 0}
.grid th{font-size:5.8pt;text-align:left;text-transform:uppercase;border-bottom:1pt solid #222;padding:.5mm}
.grid td{border:.5pt solid #bbb;height:6.2mm;padding:.5mm 1mm;font-size:7.6pt;overflow:hidden}
.turn{display:grid;grid-template-columns:24mm 1fr;gap:2mm;border-bottom:.5pt dashed #bbb;padding:.6mm 0}
.turn b{color:#7b1e1e;display:block}
.lines{background-image:repeating-linear-gradient(to bottom,transparent 0,transparent 5.8mm,#b8b0a0 5.8mm,#b8b0a0 6.2mm);line-height:6.2mm;white-space:pre-wrap;font-size:8pt;font-family:"Segoe Print","Bradley Hand",cursive,sans-serif;overflow:hidden}
.g-portrait{display:grid;grid-template-columns:.9fr 2.6fr;gap:2mm}
.portrait{height:48mm;border:.6pt dashed #999;border-radius:1.5mm;overflow:hidden}
.portrait img{width:100%;height:100%;object-fit:cover;display:block}
.g-back{display:grid;grid-template-columns:1.5fr 1fr;gap:2mm}
.stack{display:flex;flex-direction:column}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:2mm}
.card{border:.8pt solid #222;border-radius:2.2mm;padding:1.5mm 2mm;break-inside:avoid;page-break-inside:avoid;margin-bottom:0}
.spelltop{display:grid;grid-template-columns:repeat(4,.75fr) 3fr 1.2fr;gap:2mm}
.slots{display:grid;grid-template-columns:repeat(3,1fr);gap:.6mm 2mm}
.slot{display:flex;align-items:center;gap:.8mm;white-space:nowrap}
.slot .line{display:inline-block;width:5mm;border-bottom:.6pt solid #222;text-align:center}
.note{border:.6pt solid #999;border-radius:1.5mm;padding:1mm 1.5mm;background:#faf7f1;margin-bottom:2mm;break-inside:avoid}
.note b{font-family:Georgia,serif;color:#7b1e1e;text-transform:uppercase;font-size:7pt}
.note p{margin:.5mm 0 0;font-size:6.6pt}
.rules{gap:1.5mm}
.rules .note{margin:0 0 1.5mm}
.notehead{margin-bottom:2mm}
.g-ws{display:grid;grid-template-columns:1fr 1.6fr;gap:2mm}
.g-gear{display:grid;grid-template-columns:1fr 2.1fr;gap:3mm}
.g-gear.solo{grid-template-columns:1fr}
.li{border-bottom:.5pt solid #b8b0a0;min-height:5.2mm;padding-top:1mm;font-size:7.6pt;display:flex;justify-content:space-between;gap:2mm}
.li .right{white-space:nowrap}
.ref{column-count:2;column-gap:4mm;font-size:6.5pt}
.ref h4{background:#222;color:#fff;margin:1.5mm 0 1mm;padding:.6mm 1.5mm;font-size:7.4pt;border-radius:.8mm;break-after:avoid}
.ref p{margin:.4mm 0}
.def{display:grid;grid-template-columns:17mm 1fr;gap:1.5mm;margin:.4mm 0;break-inside:avoid}
.mini-note{border:.6pt solid #222;border-radius:1mm;padding:.6mm 1mm;display:flex;flex-direction:column;break-inside:avoid}
`;
