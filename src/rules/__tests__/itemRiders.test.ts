/**
 * Weapons whose text says every hit deals extra dice must carry the note the attack row reads
 * ("Extra 2d6 Fire on a hit"), so the dice reach the sheet, the dice roller and the print.
 */
import { expect, it } from 'vitest';

import { BUILT_IN_PACKS } from '../../content';
import { buildLibrary } from '../builder';
import { weaponExtras } from '../items';

const lib = buildLibrary(BUILT_IN_PACKS);

/** Extra dice that are not on every hit: a charge, a switch, a once-a-day use, a kind of target or wielder. */
const CONDITIONAL: Record<string, string> = {
  'dwarven-thrower': 'ranged hits only',
  'flame-tongue': 'switched on with a Bonus Action',
  'flame-tongue-2014': 'switched on with a Bonus Action',
  shadowfang: 'switched on',
  oathbow: 'sworn enemy only',
  'staff-of-thunder-and-lightning': 'once per dawn',
  'staff-of-thunder-and-lightning-2014': 'once per dawn',
  'staff-of-withering': 'spends a charge',
  'staff-of-withering-2014': 'spends a charge',
  'staff-of-power-2014': 'spends a charge',
  'eldritch-staff': 'spends charges',
  'executioners-axe': 'Humanoids only',
  dragonlance: 'Dragons only',
  'woodcutters-axe': 'plants and wood only',
  azuredge: 'Fiends and Undead only',
  'flayer-slayer': 'Aberrations only',
  'mind-blade': 'only for its mind flayer or thrall',
  'mind-lash': 'only for a mind flayer',
  'starshot-crossbow': 'after invoking Flames',
};

it('every weapon with extra damage dice on each hit has them on its attack row', () => {
  const missing: string[] = [];
  for (const def of Object.values(lib.items)) {
    const weapon = def.weapon || def.baseItem?.kind === 'weapon' || def.category === 'weapon';
    if (!weapon || CONDITIONAL[def.id]) continue;
    // "Hits deal an extra 1d8 radiant damage", "an extra 2d6 Fire damage on a hit".
    const m = /(?:hits?|hit,)[^.]{0,40}?\bextra (\d+d\d+) ([a-z]+) damage|\bextra (\d+d\d+) ([a-z]+) damage on (?:a|each) hit/i.exec(def.text);
    if (!m) continue;
    const dice = m[1] ?? m[3];
    // Riders only against some foes or after a choice are not every hit.
    if (/\b(against|to) (undead|fiends?|dragons?|giants?|celestials?|constructs?|aberrations?|elementals?|plants?|beasts?)\b[^.]*$/i.test(def.text.slice(0, def.text.indexOf(m[0]) + m[0].length + 30).split('.').slice(-2).join('.'))) continue;
    if (!weaponExtras(def.effects?.notes).some((x) => x.dice === dice)) missing.push(`${def.id}: "${m[0]}"`);
  }
  expect(missing).toEqual([]);
});
