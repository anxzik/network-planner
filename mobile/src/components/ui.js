import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MONO, useTheme } from '../theme';

export function Card({ title, right, children }) {
  const t = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
      {(title || right) && (
        <View style={styles.cardHeader}>
          {title ? <Text style={[styles.cardTitle, { color: t.text }]}>{title}</Text> : <View />}
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

export function Field({ label, style, ...inputProps }) {
  const t = useTheme();
  return (
    <View style={[styles.field, style]}>
      {label ? <Text style={[styles.label, { color: t.textMuted }]}>{label}</Text> : null}
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        placeholderTextColor={t.textMuted}
        style={[styles.input, MONO, { color: t.text, backgroundColor: t.surfaceMuted, borderColor: t.border }]}
        {...inputProps}
      />
    </View>
  );
}

/** variant: 'primary' | 'secondary' | 'danger' */
export function Button({ title, onPress, variant = 'primary', disabled, style, accessibilityLabel }) {
  const t = useTheme();
  const palette = {
    primary: { bg: t.primary, fg: t.primaryText, border: t.primary },
    secondary: { bg: 'transparent', fg: t.primary, border: t.border },
    danger: { bg: 'transparent', fg: t.danger, border: t.border },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.bg, borderColor: palette.border, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, { color: palette.fg }]}>{title}</Text>
    </Pressable>
  );
}

/**
 * A label/value pair; tapping it copies the value.
 * `stacked` puts the value on its own line, for long unbreakable strings such
 * as a 35-character dotted binary address.
 */
export function ResultRow({ label, value, onCopy, copied, stacked }) {
  const t = useTheme();
  const isCopied = copied === String(value);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}. Tap to copy.`}
      onPress={() => onCopy(value)}
      style={({ pressed }) => [styles.row, stacked && styles.rowStacked, { borderColor: t.border, opacity: pressed ? 0.6 : 1 }]}
    >
      <Text style={[styles.rowLabel, { color: t.textMuted }]}>{label}</Text>
      <Text
        selectable
        style={[styles.rowValue, MONO, stacked && styles.rowValueStacked, { color: isCopied ? t.success : t.text }]}
      >
        {/* A zero-width space after each dot lets a long dotted value wrap
            between octets. Copying uses `value`, which has none. */}
        {isCopied ? 'Copied ✓' : stacked ? String(value).replace(/\./g, '.\u200B') : String(value)}
      </Text>
    </Pressable>
  );
}

export function ErrorBanner({ message }) {
  const t = useTheme();
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={[styles.error, { backgroundColor: t.dangerSurface }]}>
      <Text style={{ color: t.danger }}>{message}</Text>
    </View>
  );
}

/** Two-or-more option toggle, e.g. CIDR vs mask. */
export function Segmented({ options, value, onChange }) {
  const t = useTheme();
  return (
    <View style={[styles.segmented, { borderColor: t.border, backgroundColor: t.surfaceMuted }]}>
      {options.map(opt => {
        const active = opt.value === value;
        return (
          <Pressable
            key={String(opt.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.value)}
            style={[styles.segment, active && { backgroundColor: t.surface }]}
          >
            <Text style={{ color: active ? t.text : t.textMuted, fontWeight: active ? '600' : '400' }}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Hint({ children }) {
  const t = useTheme();
  return <Text style={[styles.hint, { color: t.textMuted }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, padding: 16, marginBottom: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 17, fontWeight: '600' },
  field: { marginBottom: 12 },
  label: { fontSize: 13, marginBottom: 4 },
  input: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  button: { borderWidth: 1, borderRadius: 8, paddingVertical: 11, paddingHorizontal: 16, alignItems: 'center' },
  buttonText: { fontSize: 15, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  rowLabel: { fontSize: 14, flexShrink: 0 },
  rowValue: { fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  rowStacked: { flexDirection: 'column', alignItems: 'flex-start', gap: 4 },
  rowValueStacked: { fontSize: 13, textAlign: 'left', alignSelf: 'stretch' },
  error: { borderRadius: 8, padding: 12, marginBottom: 12 },
  segmented: { flexDirection: 'row', borderWidth: StyleSheet.hairlineWidth, borderRadius: 8, padding: 2, marginBottom: 12 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 6 },
  hint: { fontSize: 13, marginBottom: 12 },
});
