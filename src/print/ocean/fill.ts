/**
 * Fills the table's own 24-page sheet (assets/print/character-sheet.html) with a character, without
 * changing its layout: every value goes into the spot marked data-field, the way the sheet's own script
 * (OASheet.load) does it. Done here as text because the phone's print engine runs no scripts; in a
 * browser the sheet's script then loads the same JSON and refits the text itself.
 * Pure TypeScript, unit tested.
 */
import { OCEAN_FEATURE_CARD_BOXES, OCEAN_SPELL_CARD_BOXES, type OceanBox } from './boxes';
import type { OceanAbyssCharacter } from './types';

/** The sheet's sections (data-section on each page). */
export const OCEAN_SECTIONS = ['core', 'characterProfile', 'featuresAndTraits', 'spells', 'companions', 'wildShape', 'notes', 'gearAndQuickReference'] as const;
export type OceanSection = (typeof OCEAN_SECTIONS)[number];

export interface FillOptions {
  /** Sections to fill; the other pages print empty, to write on by hand (all when missing). */
  fill?: OceanSection[];
  /** Spell cards on each later spell page (8–18): the sheet's 12, or 10 or 8 bigger ones. */
  spellCards?: SpellCards;
  /** Feature cards on each feature page (3–6): the sheet's 10, or 8 or 6 bigger ones. */
  featureCards?: FeatureCards;
  /** Fields written on their pages even when those pages' section is not filled (the portrait). */
  always?: OceanAbyssCharacter;
}

/** Spell cards on pages 8–18: the sheet has 12 in six rows; 10 and 8 are the same grid with fewer, taller rows. */
export type SpellCards = 12 | 10 | 8;
export const SPELL_CARD_CHOICES: SpellCards[] = [12, 10, 8];
/** Feature cards on pages 3–6: the sheet has 10 in five rows; 8 and 6 are the same grid with fewer, taller rows. */
export type FeatureCards = 10 | 8 | 6;
export const FEATURE_CARD_CHOICES: FeatureCards[] = [10, 8, 6];

/** How many cards each card page holds. */
export interface CardLayout {
  spells: SpellCards;
  features: FeatureCards;
}

const FIRST_SPELL_CARDS = 8;
const SPELL_PAGES = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const FEATURE_PAGES = [3, 4, 5, 6];

/** The card pages: which list, the sheet's own count, the card's opening tag and where the page's cards start. */
const CARD_PAGES = {
  spells: { pages: SPELL_PAGES, sheet: 12, open: /<div class="card s6">/g, first: (n: number, per: number) => FIRST_SPELL_CARDS + (n - 8) * per },
  features: { pages: FEATURE_PAGES, sheet: 10, open: /<div class="card">/g, first: (n: number, per: number) => (n - 3) * per },
} as const;

/** Empty spell pages always printed after the spells, to write more spells on by hand. */
const SPARE_SPELL_PAGES = 2;
const SPELL_PAGE = 18;

/** With the tallest feature cards (6 a page), two empty feature pages follow the features, to write more on. */
const SPARE_FEATURE_PAGES = 2;
const FEATURE_PAGE = 6;

/** The empty notes page added when the page count is odd, so the sheet prints double-sided. */
const SPARE_PAGE = 23;
/** The notes pages (one entry each), and how many of them always print with nothing written on them. */
const NOTES_PAGES = [21, 22, 23];
const EMPTY_NOTES_PAGES = 2;

/** Pages printed again, with the card numbers moved on, when a list is longer than the sheet holds. */
interface Repeat {
  list: string;
  pages: number[];
  span: number;
  capacity: number;
  also?: { list: string; span: number };
}
function repeats(layout: CardLayout): Repeat[] {
  const spells = SPELL_PAGES.length * layout.spells;
  const features = FEATURE_PAGES.length * layout.features;
  return [
    { list: 'features', pages: FEATURE_PAGES, span: features, capacity: features },
    { list: 'spells', pages: SPELL_PAGES, span: spells, capacity: FIRST_SPELL_CARDS + spells, also: { list: 'spellPageLevels', span: SPELL_PAGES.length } },
    { list: 'companions', pages: [19], span: 2, capacity: 2 },
    { list: 'wildShape.forms', pages: [20], span: 3, capacity: 3 },
    { list: 'notes', pages: [21, 22, 23], span: 3, capacity: 3 },
  ];
}

/**
 * A card page (features 3–6, spells 8–18) with fewer cards than the sheet's: the last cards are taken off,
 * the grid gets fewer rows (so each card is taller, with more lines for its text), and the cards are
 * numbered on from the section's first page.
 */
export function cardPageLayout(page: string, n: number, layout: CardLayout): string {
  for (const list of ['spells', 'features'] as const) {
    const c = CARD_PAGES[list];
    const per = layout[list];
    if (per === c.sheet || !(c.pages as readonly number[]).includes(n)) continue;
    const starts = [...page.matchAll(c.open)].map((m) => m.index);
    // The grid closes right before the footer: the cards run from the first card to there.
    const end = page.lastIndexOf('</div>', page.indexOf('\n<div class="foot">'));
    if (starts.length !== c.sheet || end < 0) return page;
    const kept = page.slice(0, starts[per]) + page.slice(end);
    const from = c.first(n, c.sheet);
    const to = c.first(n, per);
    const rows = `grid-template-rows:repeat(${per / 2},1fr)`;
    const grid = list === 'spells' ? kept.replace('grid-template-rows:repeat(6,1fr)', rows) : kept.replace('<div class="cards f10">', `<div class="cards f10" style="${rows}">`);
    return grid.replace(new RegExp(`data-field="${list}\\[(\\d+)\\]`, 'g'), (_, i: string) => `data-field="${list}[${Number(i) - from + to}]`);
  }
  return page;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function parsePath(p: string): (string | number)[] {
  const out: (string | number)[] = [];
  p.replace(/([^.[\]]+)|\[(\d+)\]/g, (_, k: string | undefined, i: string | undefined) => {
    out.push(i !== undefined ? Number(i) : (k as string));
    return '';
  });
  return out;
}

export function getPath(obj: unknown, path: string): unknown {
  let o: unknown = obj;
  for (const k of parsePath(path)) {
    if (o === null || o === undefined) return undefined;
    o = (o as Record<string | number, unknown>)[k];
  }
  return o;
}

/** Average glyph width of the sheet's handwriting font (Source Sans 3, semibold), in ems, a little wide so text is never cut off. */
const GLYPH = 0.54;
const MIN_FONT = 6.5;
const READABLE_FONT = 8;

/** Font size (px) that fits one line of text into a box, like the sheet's own fit(). */
export function fitText(value: string, box: OceanBox | undefined): number | undefined {
  if (!box || box[0] !== 't') return undefined;
  const [, w, h, base, nowrap, pad] = box;
  const width = Math.max(1, w - pad);
  const fits = (fs: number) => {
    const long = value.length * GLYPH * fs;
    if (nowrap) return long <= width;
    return Math.ceil(long / width) * fs * 1.05 <= h + 1;
  };
  let fs = base;
  while (!fits(fs) && fs > MIN_FONT) fs -= 0.5;
  return fs === base ? undefined : Math.max(MIN_FONT, fs);
}

/** Line pitch, font size and top padding (px) for text written over a box of ruled lines. */
export function fitLines(value: string, box: OceanBox | undefined): { lineHeight: number; fontSize: number; padTop: number } {
  const [w, h, pitch, padTop] = box && box[0] === 'l' ? [box[1], box[2], box[4], box[5]] : [300, 60, 22.7, 1.8];
  const rows = (fs: number, lh: number) => {
    const perLine = Math.max(1, Math.floor(w / (GLYPH * fs)));
    const count = value.split('\n').reduce((n, para) => n + Math.max(1, Math.ceil(para.length / perLine)), 0);
    return count * lh <= h + 1;
  };
  let fontSize = Math.min(pitch * 0.58, 12.5);
  let lineHeight = pitch;
  // Smaller letters on the ruled lines down to a readable size; then closer lines; only then smaller still.
  while (!rows(fontSize, lineHeight) && fontSize > READABLE_FONT) fontSize -= 0.5;
  while (!rows(fontSize, lineHeight) && lineHeight > fontSize * 1.2) lineHeight = Math.max(fontSize * 1.2, lineHeight - 0.5);
  while (!rows(fontSize, lineHeight) && fontSize > MIN_FONT) {
    fontSize -= 0.5;
    lineHeight = fontSize * 1.2;
  }
  return { lineHeight, fontSize, padTop: lineHeight === pitch ? padTop : 0 };
}

const round = (n: number) => Math.round(n * 10) / 10;

/** Split the document into its head, the pages (by number) and its tail. */
function splitPages(html: string): { head: string; pages: { n: number; section: string; html: string }[]; tail: string } {
  const starts: number[] = [];
  const re = /<div class="page" data-page="(\d+)" data-section="([^"]+)">/g;
  for (let m = re.exec(html); m; m = re.exec(html)) starts.push(m.index);
  const end = html.indexOf('<script id="oa-field-map"');
  const pages = starts.map((s, i) => {
    const chunk = html.slice(s, i + 1 < starts.length ? starts[i + 1] : end);
    const m = /data-page="(\d+)" data-section="([^"]+)"/.exec(chunk)!;
    return { n: Number(m[1]), section: m[2], html: chunk };
  });
  return { head: html.slice(0, starts[0]), pages, tail: html.slice(end) };
}

/**
 * A field's box; a field on a repeated page has the same box as on the sheet's own page, and a card on a
 * 10- or 8-card spell page has the box measured for that layout.
 */
function boxFor(boxes: Record<string, OceanBox>, path: string, layout: CardLayout): OceanBox | undefined {
  const spell = layout.spells !== 12 ? /^spells\[(\d+)\]\.(.+)$/.exec(path) : null;
  if (spell && Number(spell[1]) >= FIRST_SPELL_CARDS) return OCEAN_SPELL_CARD_BOXES[layout.spells as 10 | 8][spell[2]];
  const feature = layout.features !== 10 ? /^features\[(\d+)\]\.(.+)$/.exec(path) : null;
  if (feature) return OCEAN_FEATURE_CARD_BOXES[layout.features as 8 | 6][feature[2]];
  if (boxes[path]) return boxes[path];
  for (const r of repeats(layout)) {
    const m = new RegExp(`^${r.list.replace('.', '\\.')}\\[(\\d+)\\]`).exec(path);
    if (!m) continue;
    let i = Number(m[1]);
    while (i >= r.capacity) i -= r.span;
    return boxes[`${r.list}[${i}]${path.slice(m[0].length)}`];
  }
  return undefined;
}

/** Write every value into one page; reports whether anything was written. */
function fillPage(page: string, data: OceanAbyssCharacter, boxes: Record<string, OceanBox>, layout: CardLayout): { html: string; filled: boolean } {
  let filled = false;
  const out = page.replace(/<(\w+)((?:\s[^>]*?)?)\sdata-field="([^"]+)"([^>]*)>/g, (tag, name: string, before: string, path: string, after: string) => {
    const attrs = `${before} data-field="${path}"${after}`;
    const type = /data-type="(\w+)"/.exec(attrs)?.[1];
    const value = getPath(data, path);
    const addClass = (cls: string) => {
      filled = true;
      return /\sclass="/.test(attrs) ? `<${name}${attrs.replace(/\sclass="([^"]*)"/, ` class="$1 ${cls}"`)}>` : `<${name} class="${cls}"${attrs}>`;
    };
    switch (type) {
      case 'text': {
        if (value === undefined || value === null || value === '') return tag;
        filled = true;
        const s = String(value);
        const fs = fitText(s, boxFor(boxes, path, layout));
        return `${tag}<span class="oa-v"${fs ? ` style="font-size:${round(fs)}px"` : ''}>${esc(s)}</span>`;
      }
      case 'lines': {
        if (value === undefined || value === null || value === '') return tag;
        filled = true;
        const s = Array.isArray(value) ? value.join('\n') : String(value);
        const f = fitLines(s, boxFor(boxes, path, layout));
        return `${tag}<div class="oa-lt" style="line-height:${round(f.lineHeight)}px;font-size:${round(f.fontSize)}px;padding-top:${round(f.padTop)}px">${esc(s)}</div>`;
      }
      case 'image': {
        if (typeof value !== 'string' || !value) return tag;
        filled = true;
        // A real <img> as well as the background: browsers leave background images out when printing
        // unless "background graphics" is ticked, so the picture is drawn as an image.
        const src = esc(value);
        return `<${name}${attrs} style="position:relative;overflow:hidden;background-image:url(&quot;${esc(value.replace(/"/g, '%22'))}&quot;)" data-src="${src}"><img class="oa-img" alt="" src="${src}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`;
      }
      case 'bool':
        return value ? addClass('f') : tag;
      case 'count': {
        const index = Number(/data-index="(\d+)"/.exec(attrs)?.[1] ?? 0);
        return (Number(value) || 0) > index ? addClass('f') : tag;
      }
      case 'set': {
        const v = /data-value="([^"]*)"/.exec(attrs)?.[1];
        return Array.isArray(value) && v !== undefined && value.includes(v.replace(/&amp;/g, '&')) ? addClass('f') : tag;
      }
      default:
        return tag;
    }
  });
  return { html: out, filled };
}

const shift = (html: string, list: string, by: number) =>
  html.replace(new RegExp(`data-field="${list.replace('.', '\\.')}\\[(\\d+)\\]`, 'g'), (_, i: string) => `data-field="${list}[${Number(i) + by}]`);

/** A page with its fields taken off, so nothing is ever written on it (not even by the sheet's own script). */
const empty = (html: string) => html.replace(/\sdata-field="[^"]*"/g, '');

/** Its footer: "Page 8 (2) · Spells", so every printed page has its own number. */
const numberCopy = (html: string, k: number) => html.replace(/(<div class="foot">Page \d+)/, `$1 (${k + 1})`);

const listLength = (data: OceanAbyssCharacter, list: string) => {
  const v = getPath(data, list);
  return Array.isArray(v) ? v.length : 0;
};

/**
 * The filled sheet, ready to print. `data` undefined = the empty sheet. The sheet's own toolbar is hidden,
 * and the character is also placed where the sheet's script looks for it (oa-character).
 */
export function fillOceanSheet(html: string, data: OceanAbyssCharacter | undefined, boxes: Record<string, OceanBox>, opts: FillOptions = {}): string {
  const layout: CardLayout = { spells: opts.spellCards ?? 12, features: opts.featureCards ?? 10 };
  const split = splitPages(html);
  const { head, tail } = split;
  const pages = split.pages.map((p) => ({ ...p, html: cardPageLayout(p.html, p.n, layout) }));
  const fill = new Set<string>(opts.fill ?? OCEAN_SECTIONS);

  // Lists longer than the sheet: print their pages again with the card numbers moved on.
  let all = pages.map((p) => ({ ...p, copy: 0 }));
  if (data) {
    for (const r of repeats(layout)) {
      const extra = listLength(data, r.list) - r.capacity;
      if (extra <= 0) continue;
      const copies = Math.ceil(extra / r.span);
      const last = Math.max(...r.pages);
      const at = all.findIndex((p) => p.n === last && p.copy === 0) + 1;
      const added = [];
      for (let k = 1; k <= copies; k++) {
        for (const p of pages.filter((x) => r.pages.includes(x.n))) {
          let out = shift(p.html, r.list, k * r.span);
          if (r.also) out = shift(out, r.also.list, k * r.also.span);
          out = numberCopy(out, k);
          added.push({ ...p, copy: k, html: out });
        }
      }
      all = [...all.slice(0, at), ...added, ...all.slice(at)];
    }
  }

  // Every page of the sheet prints; a repeated page only when something is written on it.
  const kept = all
    .map((p) => {
      if (!data || !fill.has(p.section)) {
        if (p.copy) return { ...p, html: '' };
        // A section printed empty still shows the always-written fields (the portrait).
        return { ...p, html: opts.always ? fillPage(p.html, opts.always, boxes, layout).html : p.html };
      }
      const { html: out, filled } = fillPage(p.html, data, boxes, layout);
      return { ...p, html: !filled && p.copy ? '' : out };
    })
    .filter((p) => p.html);
  // Two more spell pages, empty, after the last spell page and numbered on from its printed copies.
  const spellPage = pages.find((p) => p.n === SPELL_PAGE);
  const lastSpell = kept.map((p) => p.section).lastIndexOf('spells') + 1;
  const copies = kept.filter((p) => p.n === SPELL_PAGE).length;
  const spare = spellPage ? Array.from({ length: SPARE_SPELL_PAGES }, (_, i) => numberCopy(empty(spellPage.html), copies + i)) : [];
  // Two more feature pages, empty, after the last feature page, when the cards are the tallest (6 a page).
  const featurePage = pages.find((p) => p.n === FEATURE_PAGE);
  const lastFeature = kept.map((p) => p.section).lastIndexOf('featuresAndTraits') + 1;
  const featureCopies = kept.filter((p) => p.n === FEATURE_PAGE).length;
  const spareFeatures = featurePage && layout.features === 6 ? Array.from({ length: SPARE_FEATURE_PAGES }, (_, i) => numberCopy(empty(featurePage.html), featureCopies + i)) : [];
  // At least two notes pages with nothing on them (the player's notes and stat blocks take the first ones).
  const notesPage = pages.find((p) => p.n === SPARE_PAGE);
  const noteCount = data && fill.has('notes') ? listLength(data, 'notes') : 0;
  const blankNotes = kept.filter((p) => NOTES_PAGES.includes(p.n) && p.copy * NOTES_PAGES.length + NOTES_PAGES.indexOf(p.n) >= noteCount).length;
  const lastNotes = kept.map((p) => p.section).lastIndexOf('notes') + 1;
  let notesCopies = kept.filter((p) => p.n === SPARE_PAGE).length;
  const spareNotes = notesPage && lastNotes > 0 ? Array.from({ length: Math.max(0, EMPTY_NOTES_PAGES - blankNotes) }, () => numberCopy(empty(notesPage.html), notesCopies++)) : [];
  const keptHtml = kept.map((p) => p.html);
  const after = (i: number, list: string[]) => (i > 0 ? list : []);
  const printed = keptHtml.flatMap((h, i) => [
    h,
    ...(i === lastFeature - 1 ? after(lastFeature, spareFeatures) : []),
    ...(i === lastSpell - 1 ? after(lastSpell, spare) : []),
    ...(i === lastNotes - 1 ? spareNotes : []),
  ]);
  // An even number of pages, so it prints double-sided: one more empty notes page when needed.
  if (printed.length % 2 && notesPage) printed.splice(printed.length - 1, 0, numberCopy(empty(notesPage.html), notesCopies));
  const body = printed.join('');

  const style = '<style>#oa-toolbar{display:none!important}body{background:none!important;padding:0!important}</style>';
  const withStyle = head.replace('</head>', `${style}</head>`);
  // The sheet's script reloads the same character in a browser (and refits text there). On pages printed
  // empty, it must not fill them again, so it only gets the data of the filled sections' fields.
  const json = data ? JSON.stringify(data).replace(/</g, '\\u003c') : '';
  const script = data && fill.size === OCEAN_SECTIONS.length ? json : '';
  const outTail = tail.replace('<script id="oa-character" type="application/json"></script>', `<script id="oa-character" type="application/json">${script}</script>`);
  return withStyle + body + outTail;
}
