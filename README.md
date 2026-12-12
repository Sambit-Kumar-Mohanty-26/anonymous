# Company Portal

I built a cross-platform company portal with Expo, React Native, and TypeScript. Users sign in with Google, and the backend checks whether they can access the dashboard. The default policy admits verified Google emails from `hbplus.fit`.

- [Live web demo](https://anonymousc.netlify.app/)
- [Android APK on Expo](https://expo.dev/accounts/sambitmohanty26/projects/anonymous/builds/8e7688dc-1f03-4c78-b05c-d310df9ea049)
- [iOS Simulator build on Expo](https://expo.dev/accounts/sambitmohanty26/projects/anonymous/builds/2433d2d6-4ce4-46d0-a1fa-436e4d61eb54)
- [Source code](https://github.com/Sambit-Kumar-Mohanty-26/anonymous)

## Try the demo

The demo uses an isolated staging project with one explicitly approved test account. If you’re reviewing the submission and want to try the approved path yourself, send me your Google email so I can approve it in staging. For the denied path, use a second account that can complete the Google consent screen and is outside the staging allowlist.

| Check | What to do | Expected result |
| --- | --- | --- |
| Signed-out access | Open `/dashboard` in a private browser window. | The app sends you to login. |
| Approved sign-in | Select the approved account using **Sign in with Google**. | The dashboard displays your name and email. |
| Session restoration | Refresh the web dashboard or close and reopen the Android app. | The app restores access while the session is valid and the account is eligible. |
| Sign-out | Click **Sign out**, then open `/dashboard` again. | The app sends you back to login. |
| Access denial | Sign in using the second Google account. | The app displays “Access restricted. Please login using your official domain email.” |

### Test on an Android emulator

1. Install Android Studio. In **SDK Manager → SDK Tools**, install **Android Emulator** and **Android SDK Platform-Tools**. Add the SDK's `platform-tools` directory to your terminal's `PATH` so it can run `adb`. [Android emulator setup](https://docs.expo.dev/workflow/android-studio-emulator/)
2. Open **Device Manager → Create Virtual Device**. Choose a **Pixel 7**, select the **Android 14 (API 34) Google Play** system image for your machine, and start the emulator. That is the device and Android version I used.
3. Download the [Android APK](https://expo.dev/accounts/sambitmohanty26/projects/anonymous/builds/8e7688dc-1f03-4c78-b05c-d310df9ea049). After the emulator boots, run `adb devices` and confirm that it shows `device`. Install the APK, replacing the example path with the downloaded file's path.

   ```sh
   adb devices
   adb install -r "path/to/company-portal.apk"
   ```

4. Open **Company Portal** from the emulator's app drawer. Tap **Sign in with Google** and use the approved account. The system browser should return to the native dashboard. Use the table above to check restart, sign-out, and the denied account.

You can also open the same Expo build link directly on an Android phone to download and install the APK.

### Test on an iOS Simulator

The repository includes an `ios-simulator` build profile with a completed [Expo iOS Simulator build](https://expo.dev/accounts/sambitmohanty26/projects/anonymous/builds/2433d2d6-4ce4-46d0-a1fa-436e4d61eb54). On macOS with Xcode, download and extract the `.tar.gz` archive from that build page and drag the `.app` onto a booted iOS Simulator (or run `xcrun simctl install booted path/to/CompanyPortal.app`), or run `npm run ios` after completing the local Supabase setup below. On Windows, a hosted Expo Simulator requires an account with simulator access. After launch, use the same approved-account, restart, logout, and denial checks. [Expo iOS Simulator builds](https://docs.expo.dev/build-reference/simulators/) · [Expo-hosted simulator access](https://docs.expo.dev/eas/simulators/get-started/)

## What I built

- Shared web, Android, and iOS routes with Expo Router. The login screen handles pending sign-in, access errors, retry, and sign-out.
- Google OAuth through Supabase Auth using an authorization code and SHA-256 PKCE. The app validates the callback before exchanging the code.
- A backend access check that reads the session’s verified Google identity and matches the email domain exactly, ignoring case. The database returns dashboard details only if the live session and account status also pass.
- Session restoration using Supabase browser storage on web and encrypted SQLite session data with a SecureStore key on native platforms.
- Operator-controlled offboarding and audit history. Disabling an account blocks its next protected request and attempts to remove its Supabase sessions.
- A Netlify deployment with direct routing, a Content Security Policy, and other browser security headers. GitHub Actions runs lint, TypeScript checks, the web export, and a dependency audit.

## What I verified

| Area | Evidence |
| --- | --- |
| Local web | Completed real Google sign-in with the approved staging account and reached the dashboard. |
| Netlify | Verified the security headers on `/login`, `/auth/callback`, and `/dashboard`. On a mobile-width browser, opening `/dashboard` while signed out redirected to login, and the Google button generated a PKCE sign-in request with the deployed callback. |
| Android | Installed the linked APK on a Pixel 7 emulator running Android 14. Completed Google sign-in in the system browser and returned to the native dashboard. |
| Automated checks | Verified the web and native JavaScript exports. Browser tests with a simulated OAuth backend covered callback handling, session restoration, denial, and sign-out. PostgreSQL fixtures covered domain matching, privileges, disabled accounts, stale sessions, and audit records. |
| iOS | JavaScript export and EAS `ios-simulator` cloud build (`2433d2d6-4ce4-46d0-a1fa-436e4d61eb54`) passed using the Preview Supabase environment. Simulator runtime and live Google sign-in are pending (no macOS/Xcode or Expo-hosted simulator access on Windows). |

## Run the project locally

Use Node.js 22.13 or newer within the Node 22 release line.

```sh
npm ci
npm run web -- --localhost --port 8081
```

Open `http://localhost:8081`. The login screen opens with Google sign-in disabled until you set up Supabase. On Windows PowerShell, use `npm.cmd` if your shell blocks `npm.ps1`.

### Connect Supabase and Google

1. Create a Supabase project with the Data API enabled. Apply the [admission migration](supabase/migrations/20261211000100_portal_access.sql) followed by the [access lifecycle migration](supabase/migrations/20261211000200_portal_access_lifecycle.sql). Use SQL Editor for a fresh project, or `supabase db push` for a linked project with migration history. If you previously applied the SQL manually, verify the schema and repair the migration history before using `db push`.
2. Create a **Web application** OAuth client in Google Auth Platform. In Google, set the authorized JavaScript origin to `http://localhost:8081`. Copy the exact callback from the Supabase Google provider into Google’s **Authorized redirect URIs**. It has the form `https://<project-ref>.supabase.co/auth/v1/callback`.
3. In **Supabase → Authentication → Sign In / Providers**, enable Google and add the Google Client ID and Client Secret. Allow new signups through Google, and leave manual linking and anonymous sign-ins disabled. Keep the Google Client Secret in Supabase.
4. In **Supabase → Authentication → URL Configuration**, set the local Site URL to `http://localhost:8081`. Add `http://localhost:8081/auth/callback` and `anonymous-staging://auth/callback` to **Redirect URLs** for web and native testing.
5. Copy `.env.example` to `.env.local`, fill in the following values, and restart Expo. Use your project’s `sb_publishable_…` key.

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
   ```

If you don’t have an `hbplus.fit` account, run this in your **staging** project’s SQL Editor with the email you want to approve. If your Google OAuth client uses a test-user list, add both testers there so both can complete Google consent.

```sql
update portal_private.admission_policy
set mode = 'staging_email', staging_email = lower('approved@example.com')
where singleton;
```

Use `mode = 'domain'` and `staging_email = null` in the official environment.

### Run or build the native app

- **Android development build** — Start an Android emulator or connect a device, then run `npm run android`.
- **iOS development build** — On macOS with Xcode, start a simulator and run `npm run ios`.
- **Expo cloud builds** — Add the two public Supabase variables to the Expo project’s **Preview** environment. Use the `android-preview` profile for an installable APK or `ios-simulator` for an iOS Simulator build. If you fork the repository and use your own Expo project, update `owner` and `extra.eas.projectId` in `app.config.ts` for that project.

  ```sh
  npx eas-cli@latest build --platform android --profile android-preview
  npx eas-cli@latest build --platform ios --profile ios-simulator
  ```

## Verify the code and access policy

```sh
npm run lint
npm run typecheck
npm audit --audit-level=high
npm run build:web
```

The web export goes to `dist/`. To test the database policy, run the following against a migrated local test database. The SQL script rolls back its fixtures.

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/portal_access.sql
```

To test offboarding, sign into staging with the approved account, then copy its UUID from **Supabase → Authentication → Users**. Run the following as a database operator and refresh the dashboard. Access should be denied. The function returns the number of sessions removed, or `null` if session removal could not be confirmed. To restore the account, pass `true` with a new reason and sign in again.

```sql
select portal_private.set_account_access('USER_UUID', false, 'Staging offboarding test');

select occurred_at, operator_role, user_id, enabled, reason, sessions_revoked
from portal_private.access_audit
order by id desc
limit 20;
```

## Deploy the web app

1. Import the GitHub repository into Netlify and select `main`. [netlify.toml](netlify.toml) uses Node 22, runs `npm run build:web`, publishes `dist/`, and configures routes and headers.
2. Add the two public Supabase variables to the site’s build environment and deploy. If Supabase uses a custom hostname, add its HTTPS origin to the Content Security Policy’s `connect-src` rule.
3. Set the Supabase **Site URL** to the live Netlify origin and add `<netlify-origin>/auth/callback` to **Redirect URLs**. Add the Netlify origin to Google’s **Authorized JavaScript origins**. Keep the Supabase provider callback in Google’s **Authorized redirect URIs**.
4. Repeat the reviewer checks on the deployed site. To roll back the web app, republish the last known good deploy in Netlify. Use a forward database migration for schema fixes so existing access decisions and audit records are preserved.
