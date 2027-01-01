/** Small, consistent building blocks for every screen. */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
  type ViewInstance,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useI18n } from '@/i18n';

import { Radius, Space, TabBarInset, useColors } from './theme';

/** Lets a piece of a screen scroll itself to the top of the visible area (e.g. a form that just opened). */
const RevealContext = createContext<(node: ViewInstance | null) => void>(() => {});

/**
 * Attach the returned ref to a View: when it mounts, the screen scrolls it to the top, so a search
 * field and its results stay above the keyboard.
 */
export function useRevealOnMount() {
  const reveal = useContext(RevealContext);
  const node = useRef<ViewInstance>(null);
  useEffect(() => {
    // Wait for the keyboard and layout to settle first.
    const timer = setTimeout(() => reveal(node.current), 350);
    return () => clearTimeout(timer);
  }, [reveal]);
  return node;
}

export function Screen({
  children,
  tabs = false,
  title,
  overlay,
  header,
  scrollKey,
}: {
  children: ReactNode;
  tabs?: boolean;
  title?: string;
  /** Rendered above the scrolling content, e.g. a <Toast>. */
  overlay?: ReactNode;
  /** Stays fixed at the top while the content scrolls. */
  header?: ReactNode;
  /** When this changes, the content scrolls back to the top (e.g. a new section). */
  scrollKey?: string;
}) {
  const c = useColors();
  const scroller = useRef<ScrollViewInstance>(null);
  const area = useRef<ViewInstance>(null);
  const offset = useRef(0);
  useEffect(() => {
    scroller.current?.scrollTo({ y: 0, animated: false });
  }, [scrollKey]);
  const reveal = useCallback((node: ViewInstance | null) => {
    if (!node || !area.current) return;
    area.current.measureInWindow((_ax, areaY) => {
      node.measureInWindow((_x, y) => {
        scroller.current?.scrollTo({ y: Math.max(0, offset.current + y - areaY - Space.xl), animated: true });
      });
    });
  }, []);
  return (
    <SafeAreaView edges={tabs ? ['top', 'left', 'right'] : ['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: c.background }}>
      {header ? <View style={[styles.fixedHeader, { backgroundColor: c.background, borderBottomColor: c.border }]}>{header}</View> : null}
      <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={{ flex: 1 }}>
        <View ref={area} collapsable={false} style={{ flex: 1 }}>
          <RevealContext.Provider value={reveal}>
      <ScrollView
        ref={scroller}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        onScroll={(e) => {
          offset.current = e.nativeEvent.contentOffset.y;
        }}
        contentContainerStyle={{ padding: Space.lg, gap: Space.lg, paddingBottom: (tabs ? TabBarInset : 0) + Space.xxl }}>
        {title ? (
          <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
            <Heading>{title}</Heading>
            <LanguageToggle />
          </View>
        ) : null}
        {children}
      </ScrollView>
          </RevealContext.Provider>
        </View>
      </KeyboardAvoidingView>
      {overlay}
    </SafeAreaView>
  );
}

/**
 * A panel that slides up from the bottom over the screen. Tap outside or Close to dismiss.
 * `overlay` (e.g. the screen's <Toast>) is shown on top, since a modal hides the screen's own.
 */
export function Panel({
  visible,
  title,
  onClose,
  children,
  overlay,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  overlay?: ReactNode;
}) {
  const c = useColors();
  const { t } = useI18n();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* A modal does not resize for the keyboard on its own: lift the panel so its fields and buttons stay visible. */}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('layout.close')} onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: '#0008' }]} />
        <SafeAreaView edges={['bottom', 'left', 'right']} style={[styles.panel, { backgroundColor: c.background }]}>
          <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'nowrap', paddingHorizontal: Space.lg, paddingTop: Space.md }]}>
            <Text accessibilityRole="header" style={[styles.big, { color: c.text, flexShrink: 1 }]}>
              {title}
            </Text>
            <Button kind="secondary" label={t('layout.close')} onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: Space.lg, gap: Space.lg }}>
            {children}
          </ScrollView>
        </SafeAreaView>
        {overlay}
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** A full-width row in a menu: label, optional detail, and a chevron. */
export function MenuRow({ label, detail, onPress, selected }: { label: string; detail?: string; onPress: () => void; selected?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, { borderColor: selected ? c.accent : c.border, backgroundColor: pressed ? c.surfaceAlt : c.surface }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.body, { color: selected ? c.accent : c.text, fontWeight: '700' }]}>{label}</Text>
        {detail ? <Text style={[styles.muted, { color: c.muted }]}>{detail}</Text> : null}
      </View>
      <Text style={{ color: c.muted, fontSize: 20 }}>›</Text>
    </Pressable>
  );
}

/** Messages that float at the bottom of the screen and disappear after a few seconds. */
export function Toast({
  messages,
  onHide,
  durationMs,
  action,
}: {
  messages: string[];
  onHide: () => void;
  durationMs?: number;
  /** A button under the messages, e.g. "Reroll". */
  action?: { label: string; onPress: () => void };
}) {
  const c = useColors();
  // Longer messages (a roll with its dice and reminders) stay up longer: 5 s, plus 1.5 s a line after the second, at most 12 s.
  const shownMs = durationMs ?? Math.min(12000, 5000 + Math.max(0, messages.length - 2) * 1500);
  useEffect(() => {
    if (messages.length === 0) return;
    const timer = setTimeout(onHide, shownMs);
    return () => clearTimeout(timer);
  }, [messages, onHide, shownMs]);
  if (messages.length === 0) return null;
  return (
    <Pressable
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      onPress={onHide}
      style={[styles.toast, { backgroundColor: c.text }]}>
      {messages.map((m, i) => (
        // The first of several lines is the result (a roll's total): larger and bold.
        <Text key={i} style={[styles.body, { color: c.background }, i === 0 && messages.length > 1 ? { fontSize: 20, fontWeight: '700' } : null]}>
          {m}
        </Text>
      ))}
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
          <Text style={[styles.body, { color: c.background, fontWeight: '700', textDecorationLine: 'underline' }]}>{action.label}</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

export type TextKind = 'body' | 'muted' | 'label' | 'big';

export function T({ children, kind = 'body', style, numberOfLines }: { children: ReactNode; kind?: TextKind; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const c = useColors();
  const { language } = useI18n();
  const color = kind === 'muted' || kind === 'label' ? c.muted : c.text;
  // Uppercase labels in JS with the app language: CSS-style textTransform ignores Turkish (i → İ).
  const content = kind === 'label' && typeof children === 'string' ? children.toLocaleUpperCase(language) : children;
  return (
    <Text numberOfLines={numberOfLines} style={[styles[kind], { color }, style]}>
      {content}
    </Text>
  );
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
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** For buttons whose label is a symbol (⋯, ☰, −). */
  accessibilityLabel?: string;
}) {
  const c = useColors();
  const bg = kind === 'primary' ? c.accent : kind === 'danger' ? c.danger : c.surfaceAlt;
  const fg = kind === 'primary' ? c.onAccent : kind === 'danger' ? c.onDanger : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, style]}>
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected = false, onPress, disabled }: { label: string; selected?: boolean; onPress: () => void; disabled?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, { borderColor: selected ? c.accent : c.border, backgroundColor: selected ? c.accent : 'transparent', opacity: disabled ? 0.45 : 1 }]}>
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

/**
 * A small box to type a die result you rolled yourself (real dice at the table).
 * Saves when typing ends, and only a whole number from `min` to `max`; anything else snaps back.
 */
export function RollInput({ value, onChange, min, max, label }: { value: number | undefined; onChange: (v: number) => void; min: number; max: number; label: string }) {
  const c = useColors();
  const [nonce, setNonce] = useState(0);
  const text = useRef<string | undefined>(undefined);
  const commit = () => {
    const raw = text.current;
    text.current = undefined;
    if (raw === undefined) return;
    const n = Number(raw.replace(/[^0-9]/g, ''));
    if (raw.trim() !== '' && Number.isInteger(n) && n >= min && n <= max) {
      if (n !== value) onChange(n);
    } else setNonce((x) => x + 1);
  };
  return (
    <TextInput
      key={`${value ?? ''}-${nonce}`}
      accessibilityLabel={label}
      keyboardType="number-pad"
      maxLength={2}
      defaultValue={value === undefined ? '' : String(value)}
      placeholder={`${min}–${max}`}
      placeholderTextColor={c.muted}
      selectTextOnFocus
      onChangeText={(t) => {
        text.current = t;
      }}
      onBlur={commit}
      onSubmitEditing={commit}
      style={[styles.input, styles.rollInput, { color: c.text, borderColor: c.border, backgroundColor: c.surfaceAlt }]}
    />
  );
}

/** A value with − / + buttons, e.g. Supplies. */
export function Stepper({ value, onChange, min = 0, max, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <T>{label}</T>
      <Row>
        <Button kind="secondary" label="−" accessibilityLabel={`${label}: −1`} onPress={() => onChange(value - 1)} disabled={value <= min} style={styles.stepBtn} />
        <T kind="big" style={{ minWidth: 40, textAlign: 'center' }}>
          {value}
        </T>
        <Button kind="secondary" label="+" accessibilityLabel={`${label}: +1`} onPress={() => onChange(value + 1)} disabled={max !== undefined && value >= max} style={styles.stepBtn} />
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
  rollInput: { width: 64, paddingHorizontal: Space.xs, textAlign: 'center' },
  fixedHeader: { paddingHorizontal: Space.lg, paddingTop: Space.sm, gap: Space.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  panel: { maxHeight: '88%', borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, minHeight: 52, paddingHorizontal: Space.lg, paddingVertical: Space.sm, borderRadius: Radius.md, borderWidth: StyleSheet.hairlineWidth },
  pip: { width: 22, height: 22, borderRadius: 11, borderWidth: 2 },
  pipButton: { width: 28, height: 28, borderRadius: 14, borderWidth: 2 },
  langToggle: { flexDirection: 'row', borderWidth: 1.5, borderRadius: Radius.pill, overflow: 'hidden' },
  langOption: { minWidth: 40, minHeight: 32, paddingHorizontal: Space.sm, alignItems: 'center', justifyContent: 'center' },
  statTile: { flexGrow: 1, flexBasis: 70, minHeight: 72, borderWidth: StyleSheet.hairlineWidth, borderRadius: Radius.md, padding: Space.sm, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tileLabel: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  segment: { minHeight: 44, paddingHorizontal: Space.md, justifyContent: 'center', borderBottomWidth: 3 },
  switchRow: { justifyContent: 'space-between', flexWrap: 'nowrap', minHeight: 44 },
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

/** EN | TR switch shown on every screen. Tapping either half selects that language. */
export function LanguageToggle() {
  const c = useColors();
  const { language, setLanguage, t } = useI18n();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('language.label')} style={[styles.langToggle, { borderColor: c.accent }]}>
      {(['en', 'tr'] as const).map((lang) => {
        const selected = language === lang;
        return (
          <Pressable
            key={lang}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={lang === 'en' ? 'English' : 'Türkçe'}
            hitSlop={6}
            onPress={() => setLanguage(lang)}
            style={[styles.langOption, { backgroundColor: selected ? c.accent : 'transparent' }]}>
            <Text style={{ color: selected ? c.onAccent : c.accent, fontWeight: '800', fontSize: 13 }}>{lang.toUpperCase()}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A labelled number in a box: AC, Initiative, Speed… Pressable when `onPress` is given. */
export function StatTile({ label, value, onPress, accessibilityHint }: { label: string; value: string; onPress?: () => void; accessibilityHint?: string }) {
  const c = useColors();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${label} ${value}`}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [styles.statTile, { borderColor: c.border, backgroundColor: pressed ? c.surfaceAlt : c.surface }]}>
      <Text style={[styles.big, { color: c.text }]}>{value}</Text>
      <Text numberOfLines={2} style={[styles.tileLabel, { color: c.muted }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Tappable pips for limited resources (spell slots, feature uses). Filled = available.
 * Tapping a filled pip spends one; tapping an empty pip restores one.
 */
export function PipButtons({
  total,
  available,
  onChange,
  label,
  color,
}: {
  total: number;
  available: number;
  onChange: (available: number) => void;
  label: string;
  color?: string;
}) {
  const c = useColors();
  const tint = color ?? c.accent;
  return (
    <View style={[styles.row, { gap: Space.xs }]} accessibilityLabel={`${label}: ${available} / ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const filled = i < available;
        return (
          <Pressable
            key={i}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${i + 1}`}
            accessibilityState={{ checked: filled }}
            onPress={() => onChange(filled ? available - 1 : available + 1)}
            style={[styles.pipButton, { borderColor: tint, backgroundColor: filled ? tint : 'transparent' }]}
          />
        );
      })}
    </View>
  );
}

/** Horizontal tab strip for sections inside a screen. */
export function SegmentedTabs<K extends string>({ tabs, value, onChange }: { tabs: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const c = useColors();
  // Keep the selected tab in view, also when it was chosen from somewhere else (e.g. a menu).
  const strip = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Partial<Record<string, number>>>({});
  useEffect(() => {
    const x = offsets.current[value];
    if (x !== undefined) strip.current?.scrollTo({ x: Math.max(0, x - Space.xl), animated: true });
  }, [value]);
  return (
    <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Space.xs }}>
      {tabs.map((tab) => {
        const selected = tab.key === value;
        return (
          <Pressable
            key={tab.key}
            onLayout={(e) => {
              offsets.current[tab.key] = e.nativeEvent.layout.x;
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(tab.key)}
            style={[styles.segment, { borderBottomColor: selected ? c.accent : 'transparent' }]}>
            <Text style={{ color: selected ? c.accent : c.muted, fontWeight: '800', fontSize: 15 }}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** A label with a switch, for yes/no settings. */
export function SwitchRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={[styles.row, styles.switchRow]}>
      <Text style={[styles.body, { color: c.text, flex: 1 }]}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.accent, false: c.border }} thumbColor={c.surface} />
    </Pressable>
  );
}

/** Numeric text field that reports a number (empty = undefined). */
export function NumberField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  placeholder?: string;
}) {
  return (
    <Field
      label={label}
      keyboardType="number-pad"
      value={value === undefined ? '' : String(value)}
      placeholder={placeholder}
      onChangeText={(text) => {
        const digits = text.replace(/[^0-9]/g, '');
        onChange(digits === '' ? undefined : Number(digits));
      }}
    />
  );
}

/** "12,5" or "12.5" → 12.5; empty or not a number → undefined. */
export function parseDecimal(text: string): number | undefined {
  const clean = text.replace(',', '.').replace(/[^0-9.]/g, '');
  if (!clean || clean === '.') return undefined;
  const n = Number.parseFloat(clean);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * A number field that accepts decimals ("12.5" GP of diamond dust). It keeps what is typed ("12.")
 * while editing and reports the number; a new value from outside replaces the text.
 */
export function DecimalField({ label, value, onChange, placeholder }: { label: string; value: number | undefined; onChange: (v: number | undefined) => void; placeholder?: string }) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    // The value changed from outside (set, split, reset): show it, unless it is what the text already says.
    setShown(value);
    if (parseDecimal(text) !== value) setText(value === undefined ? '' : String(value));
  }
  return (
    <Field
      label={label}
      keyboardType="decimal-pad"
      value={text}
      placeholder={placeholder}
      onChangeText={(next) => {
        const clean = next.replace(/[^0-9.,]/g, '');
        setText(clean);
        onChange(parseDecimal(clean));
      }}
    />
  );
}

/**
 * A whole-number field that saves when editing ends, for numbers on the live sheet (an item's counter):
 * typing "12" saves once, not 1 and then 12, and the box can be cleared to type a new number.
 */
export function CommitNumberField({ label, value, onCommit, placeholder }: { label: string; value: number | undefined; onCommit: (v: number) => void; placeholder?: string }) {
  const [text, setText] = useState<string | undefined>(undefined);
  // What is being typed, read once when editing ends (end editing and blur can both fire).
  const pending = useRef<string | undefined>(undefined);
  const commit = () => {
    const typed = pending.current;
    pending.current = undefined;
    setText(undefined);
    if (typed === undefined) return;
    const digits = typed.replace(/[^0-9]/g, '');
    if (digits !== '' && Number(digits) !== value) onCommit(Number(digits));
  };
  return (
    <Field
      label={label}
      keyboardType="number-pad"
      value={text ?? (value === undefined ? '' : String(value))}
      placeholder={placeholder}
      onChangeText={(next) => {
        pending.current = next;
        setText(next);
      }}
      onEndEditing={commit}
      onBlur={commit}
    />
  );
}

/**
 * A text field that saves when editing ends (not on every keystroke), for fields edited on the live sheet.
 * Unsaved text is also saved if the field disappears while focused (e.g. switching tabs).
 */
export function CommitField({ label, value, onCommit, multiline, placeholder }: { label: string; value: string | undefined; onCommit: (text: string) => void; multiline?: boolean; placeholder?: string }) {
  const pending = useRef<string | undefined>(undefined);
  const latest = useRef({ value, onCommit });
  useEffect(() => {
    latest.current = { value, onCommit };
  });
  const flush = () => {
    if (pending.current === undefined) return;
    const text = pending.current.trim();
    pending.current = undefined;
    if (text !== (latest.current.value ?? '')) latest.current.onCommit(text);
  };
  // Save on unmount if still editing.
  useEffect(() => flush, []);

  return (
    <Field
      label={label}
      defaultValue={value ?? ''}
      placeholder={placeholder}
      multiline={multiline}
      onChangeText={(text) => {
        pending.current = text;
      }}
      onEndEditing={flush}
      onBlur={flush}
      style={multiline ? { minHeight: 88, textAlignVertical: 'top', paddingTop: Space.sm } : undefined}
    />
  );
}
