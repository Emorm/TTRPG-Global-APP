/** Small, consistent building blocks for every screen. */
import { useEffect, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useI18n } from '@/i18n';

import { Radius, Space, TabBarInset, useColors } from './theme';

export function Screen({
  children,
  tabs = false,
  title,
  overlay,
}: {
  children: ReactNode;
  tabs?: boolean;
  title?: string;
  /** Rendered above the scrolling content, e.g. a <Toast>. */
  overlay?: ReactNode;
}) {
  const c = useColors();
  return (
    <SafeAreaView edges={tabs ? ['top', 'left', 'right'] : ['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: Space.lg, gap: Space.lg, paddingBottom: (tabs ? TabBarInset : 0) + Space.xxl }}>
        {title ? <Heading>{title}</Heading> : null}
        {children}
      </ScrollView>
      {overlay}
    </SafeAreaView>
  );
}

/** Messages that float at the bottom of the screen and disappear after a few seconds. */
export function Toast({ messages, onHide, durationMs = 5000 }: { messages: string[]; onHide: () => void; durationMs?: number }) {
  const c = useColors();
  useEffect(() => {
    if (messages.length === 0) return;
    const timer = setTimeout(onHide, durationMs);
    return () => clearTimeout(timer);
  }, [messages, onHide, durationMs]);
  if (messages.length === 0) return null;
  return (
    <Pressable
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      onPress={onHide}
      style={[styles.toast, { backgroundColor: c.text }]}>
      {messages.map((m, i) => (
        <Text key={i} style={[styles.body, { color: c.background }]}>
          {m}
        </Text>
      ))}
    </Pressable>
  );
}

type TextKind = 'body' | 'muted' | 'label' | 'big';

export function T({ children, kind = 'body', style }: { children: ReactNode; kind?: TextKind; style?: StyleProp<TextStyle> }) {
  const c = useColors();
  const { language } = useI18n();
  const color = kind === 'muted' || kind === 'label' ? c.muted : c.text;
  // Uppercase labels in JS with the app language: CSS-style textTransform ignores Turkish (i → İ).
  const content = kind === 'label' && typeof children === 'string' ? children.toLocaleUpperCase(language) : children;
  return <Text style={[styles[kind], { color }, style]}>{content}</Text>;
}

export function Heading({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <Text accessibilityRole="header" style={[styles.heading, { color: c.text }]}>
      {children}
    </Text>
  );
}

export function Card({ children, title, style }: { children: ReactNode; title?: string; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }, style]}>
      {title ? <T kind="label">{title}</T> : null}
      {children}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

type ButtonKind = 'primary' | 'secondary' | 'danger';

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const bg = kind === 'primary' ? c.accent : kind === 'danger' ? c.danger : c.surfaceAlt;
  const fg = kind === 'primary' ? c.onAccent : kind === 'danger' ? c.onDanger : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, style]}>
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, { borderColor: selected ? c.accent : c.border, backgroundColor: selected ? c.accent : 'transparent' }]}>
      <Text style={{ color: selected ? c.onAccent : c.text, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const c = useColors();
  return (
    <View style={{ gap: Space.xs }}>
      <T kind="label">{label}</T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.muted}
        {...props}
        style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.surfaceAlt }, props.style]}
      />
    </View>
  );
}

/** A value with − / + buttons, e.g. Supplies. */
export function Stepper({ value, onChange, min = 0, max, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <T>{label}</T>
      <Row>
        <Button kind="secondary" label="−" onPress={() => onChange(value - 1)} disabled={value <= min} style={styles.stepBtn} />
        <T kind="big" style={{ minWidth: 40, textAlign: 'center' }}>
          {value}
        </T>
        <Button kind="secondary" label="+" onPress={() => onChange(value + 1)} disabled={max !== undefined && value >= max} style={styles.stepBtn} />
      </Row>
    </Row>
  );
}

/** Filled / empty segments, used for Exhaustion and doom clocks. */
export function Pips({ filled, total, color }: { filled: number; total: number; color?: string }) {
  const c = useColors();
  return (
    <Row style={{ gap: Space.xs }}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[styles.pip, { borderColor: color ?? c.accent, backgroundColor: i < filled ? (color ?? c.accent) : 'transparent' }]}
        />
      ))}
    </Row>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 30, fontWeight: '700', lineHeight: 36 },
  body: { fontSize: 16, lineHeight: 22 },
  muted: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: '700', letterSpacing: 0.6 },
  big: { fontSize: 24, fontWeight: '700', fontVariant: ['tabular-nums'] },
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: Radius.lg, padding: Space.lg, gap: Space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, flexWrap: 'wrap' },
  button: { minHeight: 44, paddingHorizontal: Space.lg, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700' },
  chip: { minHeight: 36, paddingHorizontal: Space.md, borderRadius: Radius.pill, borderWidth: 1.5, justifyContent: 'center' },
  input: { minHeight: 44, borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Space.md, fontSize: 16 },
  stepBtn: { minWidth: 44, paddingHorizontal: 0 },
  pip: { width: 22, height: 22, borderRadius: 11, borderWidth: 2 },
  toast: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: Space.xl,
    borderRadius: Radius.md,
    padding: Space.lg,
    gap: Space.xs,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
});
