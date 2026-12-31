# Task: add the Ocean Abyss custom items to the app

Read `CLAUDE.md` first. Then look at how the app already stores items, characters and attacks, and fit this in. Don't build a second item system next to an existing one. Show Emir a short plan before changing code.

## Files
| File | What it is |
|---|---|
| `ocean-abyss-custom-items.json` | The seven items (data) |
| `item.schema.json` | The format of that data |
| `item.d.ts` | The same format as TypeScript types. It imports `../character-sheet/character.d.ts`. |

`CLAUDE.md` mentions the folders `items/` and `character-sheet/`. In the shared Drive folder all files lie side by side. Put them into those two folders in the repository, or change the paths in `CLAUDE.md`.

## What to build
1. **Import.** Validate the JSON against the schema, then map it to the app's own item model in one function.
2. **Give an item to a character.** The `owner` field says whose it is. `sheet` is a fragment of the character: append its arrays, don't overwrite. Giving the same item twice must not create duplicates.
3. **Remove an item.** Take away what `sheet` added.
4. **Attunement.** Only items with `attunement.required: true` use one of the three attunement slots.
5. **Counters.** Save the value per character. `adjustable`: minus and plus buttons. `editable`: the number can be typed. `editBy: "gm"`: only the GM can change it. Stay inside `min` and `max`. If there is no `start`, ask for the number.
   - Crown of the Drowned Choir: pearls. Haunted sleep DC = 10 + pearls, at most 20. At 10 or more pearls, roll twice on the table.
   - Drowned Rosary: 4 beads, +1d4 at dawn.
   - Quiver of Elements: elemental arrows, +2d4 + 2 at dawn, never more than 10.
6. **Arrow picker.** When Hertta fires the Energy Bow, show the bow's `shotOptions` and those of every carried item listed in `shotOptionsFrom`. She picks one for each shot.
   - Normal damage is `weapon`: 1d8 + DEX + 1 Force. The option's damage is added, unless `replacesDamage` is true.
   - Take the `cost` when the arrow is fired, hit or miss. With 0 elemental arrows left, the five elements can't be picked.
7. **Dawn button.** Restores beads and arrows, and rolls Atilla's haunted sleep save.
8. **Secrets.** `gmOnly` must never reach a player's device. Remove it on the server or when exporting, not only in the interface.

## Check
- Hertta fires a Fire arrow and misses: one arrow less, no damage, no burning.
- Hertta fires Arrow of Restraint: no arrow used, no damage, DC 15 Strength save.
- Pearls set to 12: the DC shows 20, and the table is rolled twice.
- Dawn with 8 arrows: the quiver never shows more than 10.
- Luna, the Warlock and the Druid don't lose an attunement slot for these items.
- A player's copy of any item has no `gmOnly`.

## In this repository
The repository is public, so `ocean-abyss-custom-items.json` here has no `gmOnly`. The full file with secrets stays in the shared Drive folder. If you copy it in, `node scripts/import-items.mjs` moves the secrets to `gm-secrets.local.json`, which git ignores.
