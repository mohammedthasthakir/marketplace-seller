# Partlane Seller

The repository root contains one Expo Router application for Android, iOS and web. It supports the Partlane backend; remote errors never fall back to local records.

## Run

From the repository root, using Node 22.13+ and Yarn:

```sh
yarn install --frozen-lockfile
yarn start
yarn web
yarn build:web
yarn verify
```

Run platform targets separately. For the first native development build, set the approved identifiers from `.env.example`, then run `yarn expo run:android` (JDK, SDK, device/emulator) or `yarn expo run:ios` (macOS, Xcode, simulator/device). Once the development client is installed, `yarn android` and `yarn ios` start Metro and open that client.

Host `dist` with a rewrite to `index.html` for deep links.

## Backend configuration

The default API base URL is `https://partlane-uat-api.onrender.com/api/v1`. For local web development, create `.env.local` with:

```sh
EXPO_PUBLIC_DATA_MODE=REMOTE
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api/v1
```

Start the backend on port 3000, then run `yarn dev --clear` and open `http://localhost:8081`. The backend must allow that exact origin in `CORS_ORIGINS`; changing `PORT` or using a different hostname requires a matching backend CORS origin and backend restart. Local HTTP is allowed only for loopback hosts in development. A phone or Android emulator cannot use the computer's `localhost`; use an approved HTTPS backend accessible to that device instead.

For UAT or release builds, remove the local override or set `EXPO_PUBLIC_API_BASE_URL` to an approved HTTPS URL including `/api/v1`. HTTP is rejected in exported or production builds. Set `EXPO_PUBLIC_DATA_MODE=MOCK` to explicitly use fictional local data. Restart Metro with `yarn start --clear` after changing environment variables; rebuild web and native apps to embed the new values. See `.env.example`. Expo public variables are bundled into the app and must not contain credentials or secrets.

The app requests public effective configuration from `/configuration/v2/effective` using its runtime platform, `EXPO_PUBLIC_APP_CHANNEL` (`DEVELOPMENT`, `STAGING`, or `PRODUCTION`; defaults to `PRODUCTION`), locale `en-IN`, and optional `EXPO_PUBLIC_APP_ENVIRONMENT` (maximum 50 characters). Configuration is memory-only and may be reused stale for non-security-sensitive catalogue search if refresh fails; failure remains visible and does not block seller workflows. The app does not send seller/user identity to public configuration or use it for authorization. Search page size and minimum query length are bounded by the app's supported API input. The manual search screen does not use the remote debounce value.

After seller sign-in, `/seller/configuration/effective` supplies trusted-session features and permission-filtered global limits. Missing limits mean unavailable to this account, not unlimited; displayed limits and flags never authorize operations. The backend remains authoritative, including owner-only restrictions. Memory-only private responses are isolated by session, seller, branch and query context, cleared on session changes, and hidden on refresh errors. The inventory branch selector requests branch-specific configuration; limits remain global.

Conditional refresh uses `ETag`/`If-None-Match` when the response header is available, on foreground and controlled polling. The inspected backend source exposes `ETag` through CORS; deployed revisions and allowed origins must be verified. Without exposure, web refresh still works without conditional requests. No realtime invalidation contract is assumed. The client ignores server-driven UI, campaigns and experiments; it cannot install native capabilities through configuration.

The remote app-settings screen can manually check `/app-versions/check` and show the backend's required/recommended status, notes, and minimum version. It records `PROMPTED` through `/app-versions/events` when an update is presented, but does not claim an external update completed. It sends the installed version, platform, channel, and an available platform build number; there is no fabricated stable installation ID. Update URLs must use HTTPS and cannot contain credentials or point to local/IP destinations. Required updates are displayed, not enforced as a global application block.

Use approved UAT test accounts and data only. Seller and staff sign in with their Indian mobile number and an SMS OTP. The backend directs approved sellers to their dashboard, applicants to onboarding, or users with multiple seller accounts to select one. After application approval, sign in again to access the dashboard. Native tokens use secure storage, while web tokens are held in memory and cleared on reload. Configure the backend's allowed web origins for the deployed web address.

Remote seller activation and password-reset routes are retired; those paths direct remote users back to SMS OTP sign-in. Their fictional local simulations are available only in explicit mock mode.

Onboarding loads its steps before an application exists and refreshes them after changes. Business, owner, primary shop, documents, agreement, and submission availability come from the backend. The verified owner phone is read-only; rejected documents can be corrected when the backend permits it. Optional authenticated Google location search uses autocomplete, details and reverse geocoding; results are transient, attributed to Google Maps, and must be reviewed and entered into the address form. A Google selection sends the place ID, never Google coordinates. Provider failures are shown and manual entry remains available; Google-based delivery may require separate backend approval.

Seller operations use the existing API-backed screens. Shipments are available within each order rather than as a standalone remote list. Some mock-only deep links redirect to the relevant live screen. Actual availability depends on UAT deployment, permissions, and backend configuration; test end-to-end with approved accounts before release.

## Local mock workspace

Set `EXPO_PUBLIC_DATA_MODE=MOCK`, restart Metro, and use **Open demo workspace** on the welcome screen. No login credentials are required or stored for quick demo access. Do not enter real personal or financial data.

Product drafts, support drafts, stock movements, order practice, inbox actions, seller display name, and the branch selector use deterministic local adapters. Mock data and preferences persist through AsyncStorage. Recovery codes remain transient in memory.

EAS has internal development-client and production profiles. Set `PARTLANE_ANDROID_PACKAGE` and `PARTLANE_IOS_BUNDLE_IDENTIFIER` to the approved identifiers in the development and build environments before prebuild or device installation. Link the correct EAS project, configure credentials with the owners, and enable platform link associations with approved domains. Do not accept generated identifiers as production defaults.

```sh
# Generate native projects locally if needed (run iOS on macOS).
yarn expo prebuild --platform android
yarn expo prebuild --platform ios

# Build signed releases with the approved EAS project and production variables.
npx eas-cli build --platform android --profile production
npx eas-cli build --platform ios --profile production
```

For EAS-managed generation, submit the source without generated native folders. Do not commit signing credentials. For config validation without the native compilers, run `yarn expo config --type introspect`.

## Release status

The application still requires UAT end-to-end testing with approved accounts. Production native release also requires approved application identifiers, signing credentials, EAS project ownership, store metadata, and successful Android/iOS builds and device testing.

| Phase | Implemented | Still needed |
| --- | --- | --- |
| App and navigation | Expo Router workspace and selected-record routes, with desktop sidebar/mobile tabs. | Signed-device navigation and accessibility review. |
| Authentication and onboarding | API-backed OTP authentication and application flows; password/MFA simulations only in mock mode. | UAT account flows and physical-device keyboard, autofill, and screen-reader testing. |
| Seller operations | API-backed catalogue, offers, branches, inventory, team, orders, shipments, returns, support, notifications, reviews, and profile screens. | UAT permissions and signed-device workflow regression. |
| Finance | API-backed earnings, settlements, holds, payout profiles, and tax registrations; platform-specific CSV download/sharing. | Validate UAT contracts and native share sheets on Android and iOS devices. |
| Persistence | Native remote tokens use secure storage; web sessions are in memory. Mock records persist locally. | Validate device behavior and upgrade/migration policy. |
| Release | Strict TypeScript, Jest, Expo Web export, Expo Doctor, and Expo dependency validation are the local checks. | Native signing, Android/iOS device builds, store submission checks, and physical-device accessibility testing. |

No signed Android or iOS build or physical-device run is implied by passing local checks.
