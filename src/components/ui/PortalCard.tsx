import { type PropsWithChildren, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function PortalCard({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View accessibilityRole={Platform.OS === 'web' ? 'main' : undefined} style={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function PortalMessage({ children, error = false }: PropsWithChildren<{ error?: boolean }>) {
  return (
    <Text accessibilityRole={error ? 'alert' : undefined} accessibilityLiveRegion={error ? 'assertive' : 'polite'} style={[styles.message, error && styles.error]}>
      {children}
    </Text>
  );
}

export function PortalButton({ label, disabled = false, onPress }: {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.button, pressed && styles.pressed, disabled && styles.disabled,
        Platform.OS === 'web' && focused && !disabled && styles.focused,
      ]}
    >
      <Text style={[styles.buttonLabel, disabled && styles.disabledLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#eff4f3',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    padding: 24,
    gap: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#d8e3df',
    backgroundColor: '#ffffff',
  },
  heading: { fontSize: 28, fontWeight: '700', color: '#142c26' },
  message: { fontSize: 16, lineHeight: 24, color: '#425a52' },
  error: { color: '#9b2c2c' },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#1a5042',
  },
  pressed: { backgroundColor: '#143e33' },
  focused: { outlineColor: '#142c26', outlineStyle: 'solid', outlineWidth: 3, outlineOffset: 3 },
  disabled: { backgroundColor: '#edf1ef' },
  buttonLabel: { fontSize: 16, fontWeight: '600', color: '#ffffff' },
  disabledLabel: { color: '#51645d' },
});
