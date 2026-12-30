/** The character's picture: shown round in the sheet header and the character list, chosen in Background. */
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';

import { isPortrait, PORTRAIT_SIDE, portraitFromBase64, portraitProblem, type Character } from '@/rules';
import { confirmThen } from '@/ui/alert';
import { Button, Card, Row, T } from '@/ui/kit';
import { Space, useColors } from '@/ui/theme';

import type { SheetContext } from './context';

/** A round picture, or the name's first letter when there is none. */
export function PortraitBadge({ ch, size = 44 }: { ch: Pick<Character, 'name' | 'profile'>; size?: number }) {
  const c = useColors();
  const uri = ch.profile?.portrait;
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (isPortrait(uri)) return <Image source={{ uri }} style={[round, { backgroundColor: c.surfaceAlt }]} accessibilityIgnoresInvertColors />;
  return (
    <View style={[round, { backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: c.muted, fontWeight: '800', fontSize: size * 0.45 }}>{(ch.name.trim()[0] ?? '?').toLocaleUpperCase()}</Text>
    </View>
  );
}

/** On the web a photo can be shrunk before it is kept: a centred square of PORTRAIT_SIDE pixels. */
async function shrinkOnWeb(uri: string): Promise<string> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return uri;
  const img = new (globalThis as unknown as { Image: new () => HTMLImageElement }).Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('image'));
    img.src = uri;
  });
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  if (!side) return uri;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.min(PORTRAIT_SIDE, side);
  const g = canvas.getContext('2d');
  if (!g) return uri;
  g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

/** On the web the picker may give a blob address instead of base64: read it as a data URI. */
async function readAsDataUri(uri: string): Promise<string> {
  const blob = await (await fetch(uri)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('read'));
    reader.readAsDataURL(blob);
  });
}

/** Background tab: the picture, with Choose / Remove. */
export function PortraitCard({ ctx }: { ctx: SheetContext }) {
  const { ch, t, save } = ctx;
  const [problem, setProblem] = useState<string>();
  const has = isPortrait(ch.profile.portrait);

  const choose = async () => {
    setProblem(undefined);
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', allowsEditing: true, aspect: [1, 1], quality: 0.35, base64: true });
      if (r.canceled || !r.assets?.length) return;
      const a = r.assets[0];
      let uri = a.base64 ? portraitFromBase64(a.base64, a.mimeType) : a.uri.startsWith('data:') ? a.uri : await readAsDataUri(a.uri);
      uri = await shrinkOnWeb(uri);
      const why = portraitProblem(uri);
      if (why) return setProblem(t(`portrait.${why}`));
      save({ ...ch, profile: { ...ch.profile, portrait: uri } });
    } catch {
      setProblem(t('portrait.failed'));
    }
  };

  return (
    <Card title={t('portrait.title')}>
      <Row style={{ flexWrap: 'nowrap', gap: Space.md, alignItems: 'center' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('portrait.choose')} onPress={() => void choose()}>
          <PortraitBadge ch={ch} size={96} />
        </Pressable>
        <View style={{ flex: 1, gap: Space.xs }}>
          <Button kind="secondary" label={t(has ? 'portrait.change' : 'portrait.choose')} onPress={() => void choose()} />
          {has ? (
            <Button
              kind="secondary"
              label={t('portrait.remove')}
              onPress={() => confirmThen(t('portrait.remove'), t('portrait.removeAsk'), t('common.delete'), t('common.cancel'), () => save({ ...ch, profile: { ...ch.profile, portrait: undefined } }))}
            />
          ) : null}
        </View>
      </Row>
      <T kind="muted">{t('portrait.hint')}</T>
      {problem ? <T>{problem}</T> : null}
    </Card>
  );
}
