# anonymous

Company Portal is a React Native app for web, Android, and iOS. It uses Google sign-in and a server-side policy to restrict access to an official email domain.

## Run locally

Use Node.js 22.13 or newer within the Node 22 release line.

```sh
npm ci
npm run web
```

Open the local URL Expo prints. The login preview opens without backend configuration. To enable Google sign-in, complete the setup below and restart Expo.

For Android, set up Android Studio, start an emulator, and run `npm run android`. For iOS on macOS, install Xcode and run `npm run ios`. After linking the project to Expo, the `ios-simulator` EAS build profile can produce a simulator build from Windows.

## Configure Google sign-in

1. Use a Supabase project for this app and apply the files in `supabase/migrations/` in order. For a linked project, use `supabase db push`.
2. Enable Google in Supabase Auth using a Google OAuth web application client. Register the Supabase callback shown in the Google provider settings as an authorized redirect URI in Google. Keep the Google OAuth secret in Supabase. Enable Google as the only sign-in provider and keep anonymous sign-in and manual identity linking disabled.
3. Add the exact app return URLs in Supabase Authentication URL Configuration. For local web use `http://localhost:8081/auth/callback`. For a native staging build use `anonymous-staging://auth/callback`. Add the deployed website's HTTPS `/auth/callback` when deploying.
4. Copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from your Supabase project. For Netlify set the same two values in the site's build environment. Rebuild the native apps after adding the auth dependencies.

### Authentication and domain access

The app starts Google OAuth through Supabase using an authorization-code flow with SHA-256 PKCE. The callback exchanges the code, then the app asks the database for access. The backend reads the signed-in user's Google identity and grants access only to a verified email whose domain exactly matches the configured domain, case-insensitively. The default is `hbplus.fit`. The database returns the account details only when the policy grants access. Browser sessions persist in browser storage. Native session data is encrypted, with the key held in SecureStore.

To test without an official account, use an isolated staging project. In that project's SQL Editor, set one exact, verified Google email as the staging account. Replace the example address before running this statement.

```sql
update portal_private.admission_policy
set mode = 'staging_email', staging_email = 'approved@example.com'
where singleton;
```

Use a second Google account to verify that the backend denies access and shows the domain restriction message. If Google requires test users for the consent screen, add both accounts so both reach the backend. Keep the official project in `domain` mode with `staging_email` set to `null`.

## Verify the build

```sh
npm run lint
npm run typecheck
npm run build:web
```

The web export is written to `dist/`. Netlify uses that directory and serves the app shell for direct route navigation.

Run `supabase/tests/portal_access.sql` with `psql -v ON_ERROR_STOP=1 -f supabase/tests/portal_access.sql` against a migrated local test database. The script rolls back its test fixtures.
