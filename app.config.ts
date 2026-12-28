import type { ConfigContext, ExpoConfig } from 'expo/config';

const rawBaseUrl = (process.env.EXPO_PUBLIC_BASE_URL || '').trim();
const normalizedBaseUrl =
  rawBaseUrl && !rawBaseUrl.startsWith('/') ? `/${rawBaseUrl}` : rawBaseUrl;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "BoBo's Puppy Trainer",
  slug: 'bo-puppy-trainer',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'puppytrainer',
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.voeximus.bopuppytrainer',
    infoPlist: {
      UIBackgroundModes: [],
    },
  },
  android: {
    package: 'com.voeximus.bopuppytrainer',
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: '#1D5B43',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: '#F3EFE7',
      },
    ],
    [
      'expo-notifications',
      {
        color: '#1D5B43',
      },
    ],
    'expo-audio',
  ],
  experiments: {
    typedRoutes: true,
    ...(normalizedBaseUrl ? { baseUrl: normalizedBaseUrl } : {}),
  },
});
