# TTRPG Global App: notes for Claude

The TTRPG Global App is Emir's player app for his tabletop games. Its first table is **Ocean Abyss**, his D&D 2024 campaign. It replaces D&D Beyond for his group and will later hold Pathfinder content and his own lore.

**Code rules live in `AGENTS.md`** (Expo, commands, i18n, rule modules, content packs, checks before declaring work done). This file adds the D&D and data rules; where both speak, follow both.

## Rules for any D&D / Ocean Abyss work
- **Everything must work with this app.** Store data as JSON that follows the schemas in this project. A printable file (Google Doc, PDF, HTML) is a view of that data, never the only copy.
- **Rules edition:** D&D 2024 (5.5e). The source of truth is dnd2024.wikidot.com. When it disagrees with a PDF or an older document, the website wins, because errata get applied there.
- **Extended sources are allowed and expected:** World of Warcraft (official), Arcana Unleashed, Heroes of Faerûn, Eberron, D&D Beyond Drops, Ravenloft. Check them before calling something missing or writing homebrew.
- **2014 content** is the lowest priority. Anything from 2014 must be tagged `2014`.
- **Homebrew must be labelled as homebrew.** Example: the Ranger uses "Ranger [Remastered] 5.24e" by Sax, and every change from the official class is marked "Remastered".
- **Printable output** gets page numbers. Spell and item text must be complete, so nobody at the table needs a phone.
- **Language:** sessions are run in Turkish, but names and documents stay in English.

## Character sheet (`character-sheet/`)
- `character.schema.json` is the contract for one character (JSON Schema 2020-12). `character.d.ts` contains the same types for TypeScript (`OceanAbyssCharacter`).
- `character-sheet.html` is the 24-page printable sheet. Every writable spot has `data-field="<json path>"` and `data-type` (`text`, `lines`, `image`, `bool`, `count` or `set`). Call `window.OASheet.load(character)` to fill it and `window.OASheet.export()` to read it back. Inside a cross-origin iframe, use postMessage `{type:'oa:load'}` / `{type:'oa:export'}`.
- Never read character data from a PDF or from the sheet's layout. Convert the app model to `OceanAbyssCharacter` in one function and validate it against the schema.
- Numbers are stored as text, exactly as a player would write them (`"+7"`, `"8d10"`). The app computes derived values (modifiers, save bonuses, passive scores) and writes them in.
- Fixed printed capacity: 40 features, 140 spells, 6 attacks, 4 factions, 2 companions, 3 Wild Shape forms, 3 notes pages, 5 magic items, 5 consumables.
- `example-character.json` is a valid sample (level 8 Gloom Stalker, Remastered Ranger).
- In the app: the print uses `assets/print/character-sheet.html` and `assets/print/character.schema.json` (same files as here; keep them identical), and `src/print/ocean/toOcean.ts` is the one function that turns an app character into `OceanAbyssCharacter` (types in `src/print/ocean/types.ts`).

## Items (`items/`)
- `item.schema.json` is the contract for magic items. `ocean-abyss-custom-items.json` holds the party's custom items (homebrew, plus official ones they need, such as the Energy Bow) and follows it.
- `item.d.ts` has the TypeScript types, and `IMPORT-ITEMS.md` says how to build the items into the app.
- `gmOnly` is secret. Strip it before an item reaches a player's device. This repository is public, so the items file here holds no `gmOnly`: the full file with secrets lives in the shared Drive folder, and `scripts/import-items.mjs` moves any secrets it finds into `items/gm-secrets.local.json` (git-ignored). Never commit secrets.
- `sheet` in each item is a fragment of `OceanAbyssCharacter`: append its arrays to the character when the item is given.
- `status: "proposal"` marks a suggestion Emir hasn't approved. Don't apply it as a rule.
- **Changing the items:** edit `items/ocean-abyss-custom-items.json`, then run `node scripts/import-items.mjs`. It validates the file against the schema and writes the player copy, without `gmOnly`, to `src/content/oceanAbyssItems.ts`. That copy is what ships in the app, and `src/rules/__tests__/oceanAbyssItems.test.ts` fails if it is stale or holds a secret. Never import the items file itself from app code.
- In the app: `src/rules/customItemDefs.ts` maps each item to a catalogue `ItemDef` (Ocean Abyss pack). An official item already in the catalogue, such as the Energy Bow, keeps its entry. `src/rules/customItems.ts` holds the counters, shots, dawn and sheet fragments, and `src/sheet/CustomItems.tsx` the Inventory card. GM-only counters need GM mode (Settings).
- `counters` are numbers the app keeps per character. `adjustable` means minus and plus buttons, `editable` means the number can be typed in. Example: the pearls on Atilla's crown.
- `shotOptions` are the choices shown when the player fires. The Energy Bow shows its own options plus those of every carried item in `shotOptionsFrom` (the Quiver of Elements). The player picks one per shot; `cost` is paid hit or miss.

## Where the content lives
- **Google Drive, "Ocean Abyss" folder:** campaign docs, class books (Cleric, Druid, Warlock, Ranger), All Spells, the Item Compendium, the GM Screen, the monster book.
- **Google Drive, "TTRPG Global App - Shared Files" folder:** copies of the files in this project, kept for Claude chats that can't see this repository.
