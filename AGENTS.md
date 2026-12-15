# Partlane Seller

One Expo SDK 58 / Expo Router app lives at the repository root. `app/` owns navigation; screens, features, API contracts, and native/web adapters live under `src/`. Use React Native primitives and StyleSheet for UI. Do not add a separate web frontend.

- `src/api/` and `src/auth.ts`: seller-scoped remote transport, DTOs, and auth lifecycle.
- `src/features/development/` and `src/adapters/local/`: explicitly selected fictional development records and migrated prototype rules. Never fall back to these after a remote error.

Use `yarn verify` for strict TypeScript, Jest, and Web export. Use approved test credentials only; never store or commit real tokens, full bank details, or signing secrets.
