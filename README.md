# anonymous

Company Portal is a React Native app for web, Android, and iOS. The current preview includes the shared login screen and callback route. Google sign-in is pending.

## Run locally

Use Node.js 22.13 or newer within the Node 22 release line.

```sh
npm ci
npm run web
```

For Android, set up Android Studio, start an emulator, and run `npm run android`. For iOS on macOS, install Xcode and run `npm run ios`. After linking the project to Expo, the `ios-simulator` EAS build profile can produce a simulator build from Windows.

## Verify the build

```sh
npm run lint
npm run typecheck
npm run build:web
```

The web export is written to `dist/`. Netlify uses that directory and serves the app shell for direct route navigation.
