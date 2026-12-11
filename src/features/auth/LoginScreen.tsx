import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LoginScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>
          Sign in to Company Portal
        </Text>
        <Text style={styles.description}>
          Google sign-in is unavailable in this preview.
        </Text>
        <Pressable disabled accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonLabel}>Sign in with Google</Text>
        </Pressable>
      </View>
    </SafeAreaView>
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
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: '#142c26',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: '#425a52',
  },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#edf1ef',
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#51645d',
  },
});
