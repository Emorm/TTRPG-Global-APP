# Ocean Abyss Character Sheet: app files

The 24-page D&D 2024 character sheet, rebuilt so an app can read and write it without touching a PDF.

**The rule:** the character is a JSON object. The sheet only displays it. Your app should never parse the sheet's layout or a PDF. It reads and writes JSON that follows `character.schema.json`.

## Files

| File | What it is |
|---|---|
| `character-sheet.html` | The same 24 pages as the print sheet. Open it in a browser to fill it in by hand, load or save a character as JSON, and print it. |
| `character.schema.json` | JSON Schema (draft 2020-12) for one character. This is the contract between the app and the sheet. |
| `character.d.ts` | TypeScript types generated from the schema: `OceanAbyssCharacter`, `SheetField`, `OASheetAPI`. |
| `field-map.json` | Flat list of all 269 fields: path, type, label, page numbers, options and maximum. Use it to build forms or for checking. |
| `example-character.json` | A filled-in sample character (a level 8 Gloom Stalker using Ranger Remastered). It passes the schema check. |

## How the sheet is wired

Every spot a player writes on has `data-field="<json path>"` and a `data-type`:

| data-type | JSON value | On the sheet |
|---|---|---|
| `text` | string | a write-in line or box (numbers are kept as text, e.g. `"+5"`, `"8d10"`) |
| `lines` | string with `\n` | ruled lines; the text flows over them |
| `image` | string (URL or data URL) | portrait frames (page 2 and page 24 share `profile.portrait`) |
| `bool` | boolean | a single tick box or dot (proficiency, expertise, attuned…) |
| `count` | integer | a row of circles; the number is how many are filled (slots spent, death saves, exhaustion) |
| `set` | string[] | a group of tick boxes; the array holds the ticked labels (e.g. `"from": ["Class","Subclass"]`) |

Repeated blocks are arrays with a fixed number of printed slots: `features` 40, `spells` 140, `attacks` 6, `factions` 4, `companions` 2, `wildShape.forms` 3, `notes` 3, `magicItems` 5, `consumables` 5.

## Using it from TypeScript

```ts
import type { OceanAbyssCharacter } from './character';

// 1) Same page or iframe you control
const frame = document.querySelector('iframe#sheet') as HTMLIFrameElement;
frame.contentWindow!.OASheet.load(character);           // fill
const edited: OceanAbyssCharacter = frame.contentWindow!.OASheet.export(); // read back

// 2) Cross-origin iframe: postMessage
frame.contentWindow!.postMessage({ type: 'oa:load', character }, '*');
frame.contentWindow!.postMessage({ type: 'oa:export' }, '*');
window.addEventListener('message', e => { if (e.data?.type === 'oa:character') save(e.data.character); });

// 3) Server-side or a print queue: put the JSON inside the page before serving it
html.replace('<script id="oa-character" type="application/json"></script>',
  `<script id="oa-character" type="application/json">${JSON.stringify(character)}</script>`);
```

Events: `oa:ready` fires when the sheet is set up, and `oa:loaded` after `load()`.

## Tips for converting your app's character model

- Map your app's model to `OceanAbyssCharacter` in one function, and validate the result against the schema (for example with Ajv) before showing it.
- Derived numbers (modifiers, save bonuses, passive scores) are plain text on the sheet. Let the app work them out and write the result.
- Every field is optional. Leave unknown values out instead of writing empty strings.
- If a character has more than 40 features or 140 spells, the rest won't fit on the printed pages. Print a second copy of those pages, or shorten the list.
- `export()` returns only the fields that are filled in, plus `schema` and `version`. Comparing a character before and after the sheet should give no differences; this was tested with the example file.

## Rebuilding

`character-sheet.html` is generated from the print sheet. The generator scripts are not included here; ask Claude to rebuild it if the sheet's layout changes.
