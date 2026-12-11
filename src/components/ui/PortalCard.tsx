import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function PortalCard({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
        {children}
      </View>
    </SafeAreaView>
  );
}

export function PortalMessage({ children, error = false }: PropsWithChildren<{ error?: boolean }>) {
  return (
    <Text accessibilityRole={error ? 'alert' : undefined} style={[styles.message, error && styles.error]}>
      {children}
    </Text>
  );
}

export function PortalButton({ label, disabled = false, onPress }: {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Text style={[styles.buttonLabel, disabled && styles.disabledLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: '#eff4f3',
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
  disabled: { backgroundColor: '#edf1ef' },
  buttonLabel: { fontSize: 16, fontWeight: '600', color: '#ffffff' },
  disabledLabel: { color: '#51645d' },
});
