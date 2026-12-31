# TTRPG Global

A D&D 2024 companion app for Android and iPhone: character sheets, dice, compendium and campaign tools, with **rule modules** that each campaign can switch on (the first one is the Ocean Abyss table rules).

Built with Expo (React Native + TypeScript). Offline first: everything is stored on the device in SQLite.

## Running it

```bash
npm install          # first time only
npx expo start       # then scan the QR code with Expo Go (Android / iPhone)
npx expo start --android   # or open it on the Android emulator
```

Checks (run all three before committing):

```bash
npm test             # rules engine + translation tests (Vitest)
npm run typecheck
npx expo lint
```

## Project layout

| Folder | What lives there |
|---|---|
| `src/rules/` | The rules engine. Pure TypeScript, no React, fully unit tested. Dice, ability scores, HP, Hit Dice, Exhaustion, rests, doom clocks, rule modules. |
| `src/rules/builder/` | The character builder engine: a `Build` (the player's choices) is resolved against content into features, choices with their legal options, scores and HP, then applied to the sheet. |
| `src/content/` | Game content as data: SRD 5.2.1 classes, subclasses, species, backgrounds, feats, spells and equipment, plus the Ocean Abyss pack, the 2024 Player's Handbook subclasses and spells and the table's supplement/homebrew books (`extra/`, one pack per source), and optional features (Sax's Remastered Ranger). Rules text is our own wording. |
| `src/builder/` | The builder's screens (step views, choice pickers). |
| `src/editor/` | The content editor's forms (features, grants, choices) and pack file import/export. `src/content/packs.ts` holds its pure rules. |
| `src/i18n/` | English (`en.ts`, the source of keys) and Turkish (`tr.ts`). A test fails if a key or placeholder is missing. |
| `src/db/` | SQLite storage and migrations. Characters and campaigns are stored as JSON documents. |
| `src/data/` | React hooks that load and save data for screens. |
| `src/ui/` | Theme (light/dark "Abyss" palette) and shared components. |
| `src/app/` | Screens (Expo Router: every file is a route). |
| `items/` | The Ocean Abyss custom items: `ocean-abyss-custom-items.json` (without the GM secrets, which stay in the shared Drive folder), its schema and types, and `IMPORT-ITEMS.md`. `node scripts/import-items.mjs` writes the player copy the app ships (`src/content/oceanAbyssItems.ts`) and moves any `gmOnly` it finds to the git-ignored `items/gm-secrets.local.json`. |
| `character-sheet/` | The 24-page Ocean Abyss character sheet with its schema, types, field map and an example character. The print uses the copy in `assets/print/`. See `CLAUDE.md`. |

## Rule modules

A campaign holds a list of enabled module ids. `buildRuleSet()` in `src/rules/modules.ts` merges the core module with the enabled ones into one `RuleSet` that the engine reads. To add a house-rule pack, add a module there, plus its name/description in both language files.

**Ocean Abyss** module: Long Rests only in a Haven (full) or Proper Camp (no automatic HP, costs 1 Supply, Exhaustion removed only on a successful camp check), Supplies tracking, +1 Exhaustion when brought back up from 0 HP, doom clocks.

## Content and licensing

Content beyond the SRD 5.2.1 (CC-BY-4.0) and our homebrew is built in by the owner's decision, one pack per source (`src/content/extra/`), so any source can be switched off per character or dropped before a public release. Everything is written in our own words. Never copy text from the Player's Handbook, Dungeon Master's Guide or Monster Manual.

This app includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, licensed under CC-BY-4.0. It is not affiliated with Wizards of the Coast.

## Roadmap

1. ✅ Foundation: rules engine, EN/TR, local database, dice, basic sheet, campaigns with modules and doom clocks
2. ✅ Character sheet: fixed header (AC, Initiative, HP, Inspiration, Conditions), one section at a time (abilities, skills, actions, spells, inventory, features, defenses, training, background, notes), dice tray, rests, print/PDF on the table's own sheet
3. ✅ Character builder: class (any level 1–20, multiclass, subclass, every feature choice), background (strict +2/+1 or +1/+1/+1), species, Standard Array / Point Buy / rolled scores, starting equipment, level up from the sheet.
3b. ✅ Every subclass from the table's books (59 in all), every spell from the All Spells book (536), optional class features (on by default in Ocean Abyss), ability score caps checked one increase at a time.
3c. ✅ The 2024 wiki and UA catalogue (Artificer, Psion, 121 subclasses, 49 species, 77 backgrounds, 258 feats, 554 spells), a per-character source filter, and interaction warnings (spells a species already grants, saves you already have, untrained masteries, sources switched off).
3d. ✅ Item catalogue (904 items: weapons, armor, gear, tools, packs, foci, mounts, vehicles, poisons and every 2024 magic item) with an item picker in the inventory. Equipped and attuned items work out AC, attacks, scores, saves, spell attack/DC, initiative, speeds, senses and defenses on every save, and warn about armor or shields without training, missing Strength, Stealth Disadvantage, a second armor or shield, full worn slots, a fourth attunement, unmet attunement requirements and duplicate items.
3e. ✅ 2014 content adapted to the 2024 rules (`src/content/legacy/`): 2014 versions of the 13 classes (`<class>-2014`) with Tasha's optional features, every official 2014 subclass (moved up to the class's subclass level on a 2024 class), races without ability increases or languages, backgrounds reshaped to the 2024 form with their 2014 feats, 2014 feats and epic boons, spells and magic items; reprints keep both versions ("X (2014)"). Adventurers League and Plane Shift are marked, and 2014 Unearthed Arcana (incl. the Revised Ranger and the Mystic) is marked as playtest. On by default; each source can be switched off per character.
3f. ✅ Play helpers: every spell shows how it is cast (at will, free uses per rest, Pact slot, spell slot) and which feature it comes from; casting picks the resource and rolls the final healing or damage with feature bonuses (Disciple of Life, Supreme Healing, Agonizing Blast, Potent Spellcasting…); a Concentration banner warns before a second concentration spell and asks for the CON save after damage; a Wild Shape / Polymorph picker (SRD 2024, 2024 MM and 2014 beasts) filtered by what the character can use. Print fills spell sources, final numbers, free casts and the Wild Shape page.
3g. Release: Android APK through EAS (`npx eas-cli@latest build -p android --profile preview`); iOS is configured (`com.emorm.ttrpgglobal`) but needs an Apple Developer account.
4. ✅ Content editor (Settings → Content packs): your own species, backgrounds, feats and subclasses in packs you can turn on or off, copy-and-fix of built-in content (a copy replaces the original in the builder), editing as JSON, and sharing/importing pack files.
5. Compendium: SRD 5.2.1 content + Ocean Abyss homebrew (items, loot tables, NPCs, lore)
6. DM tools: party view, initiative tracker, loot, session notes
7. Accounts and live shared campaigns (sync)
