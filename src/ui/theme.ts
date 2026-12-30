import { Platform, useColorScheme } from 'react-native';

/** "Abyss" palette: deep-ocean surfaces with a sea-teal accent. Text pairs meet WCAG AA. */
export const Colors = {
  light: {
    background: '#F4F7F9',
    surface: '#FFFFFF',
    surfaceAlt: '#E8EEF2',
    border: '#CBD6DF',
    text: '#0E1B26',
    muted: '#536676',
    accent: '#127C76',
    onAccent: '#FFFFFF',
    danger: '#C62828',
    onDanger: '#FFFFFF',
    gold: '#8A5E12',
    success: '#2E7D4F',
    // Rules text colour coding, after the table's Google Docs (All Spells, class docs).
    hlRoll: '#C62F2F',
    hlAction: '#14797E',
    hlCondition: '#2266BB',
    hlDamage: '#B95F08',
    hlConcentration: '#8645BD',
    hlHealing: '#25803F',
    hlSpell: '#8A6508',
  },
  dark: {
    background: '#0B1620',
    surface: '#13222F',
    surfaceAlt: '#1B2E3E',
    border: '#27405A',
    text: '#E8EEF3',
    muted: '#93A7B8',
    accent: '#3FB8AF',
    onAccent: '#04201E',
    danger: '#F0625A',
    onDanger: '#2A0705',
    gold: '#E3B04B',
    success: '#5CC48A',
    hlRoll: '#F07070',
    hlAction: '#3CC4CA',
    hlCondition: '#6AA8F0',
    hlDamage: '#F0973A',
    hlConcentration: '#C08CF0',
    hlHealing: '#5CC48A',
    hlSpell: '#E0B341',
  },
} as const;

export type Palette = { [K in keyof typeof Colors.light]: string };

export function useColors(): Palette {
  return Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
}

export const Space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const Radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Room for the bottom tab bar, which floats over content (on web it is moved to the bottom by webHead.ts). */
export const TabBarInset = Platform.select({ ios: 50, android: 80, web: 64 }) ?? 0;
