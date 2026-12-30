import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { Platform, useColorScheme } from 'react-native';

import { ContentProvider } from '@/data/content';
import { PrefsProvider } from '@/data/prefs';
import { DATABASE_NAME, migrate } from '@/db/db';
import { I18nProvider } from '@/i18n';
import { LanguageToggle } from '@/ui/kit';
import { ExplainProvider } from '@/ui/Terms';
import { Colors } from '@/ui/theme';
import { installWebHead } from '@/ui/webHead';

if (Platform.OS === 'web') installWebHead();

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const c = Colors[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: c.background, card: c.surface, text: c.text, border: c.border, primary: c.accent },
  };

  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
      <ContentProvider>
      <PrefsProvider>
      <I18nProvider>
        <ThemeProvider value={navTheme}>
        <ExplainProvider>
          <Stack
            screenOptions={{
              headerTintColor: c.accent,
              headerTitleStyle: { color: c.text },
              // The language switch is on every screen (tab screens show it next to their title).
              headerRight: () => <LanguageToggle />,
            }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            {/* Blank until the screen sets the name it loaded, so the route path never flashes. */}
            <Stack.Screen name="character/[id]/index" options={{ title: '' }} />
            <Stack.Screen name="character/[id]/edit" options={{ title: '' }} />
            <Stack.Screen name="character/[id]/print" options={{ title: '' }} />
            <Stack.Screen name="character/[id]/wildshape" options={{ title: '' }} />
            <Stack.Screen name="character/[id]/companions" options={{ title: '' }} />
            <Stack.Screen name="character/[id]/history" options={{ title: '' }} />
            <Stack.Screen name="character/[id]/bastion" options={{ title: '' }} />
            <Stack.Screen name="character/build/[id]" options={{ title: '' }} />
            <Stack.Screen name="campaign/[id]" options={{ title: '' }} />
            <Stack.Screen name="lore/family-tree" options={{ title: '' }} />
            <Stack.Screen name="content/index" options={{ title: '' }} />
            <Stack.Screen name="content/[packId]/index" options={{ title: '' }} />
            <Stack.Screen name="content/[packId]/[kind]/[itemId]" options={{ title: '' }} />
          </Stack>
        </ExplainProvider>
        </ThemeProvider>
      </I18nProvider>
      </PrefsProvider>
      </ContentProvider>
    </SQLiteProvider>
  );
}

export { ErrorBoundary } from '@/ui/ErrorScreen';
