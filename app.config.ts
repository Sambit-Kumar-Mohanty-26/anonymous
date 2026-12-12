import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Company Portal',
  slug: 'anonymous',
  owner: 'sambitmohanty26',
  version: '0.1.0',
  orientation: 'default',
  scheme: 'anonymous-staging',
  userInterfaceStyle: 'light',
  android: {
    package: 'com.anonymous.portal.staging',
  },
  ios: {
    bundleIdentifier: 'com.anonymous.portal.staging',
    supportsTablet: true,
  },
  web: {
    bundler: 'metro',
    output: 'single',
  },
  plugins: ['expo-router', 'expo-dev-client', 'expo-secure-store', 'expo-sqlite'],
  extra: {
    eas: {
      projectId: '7c932a08-1f6d-4465-a4a1-7db75c25264d',
    },
  },
};

export default config;
