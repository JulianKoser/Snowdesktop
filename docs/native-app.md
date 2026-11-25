# Native App API

The SwiftUI app uses the same content, forum and editor APIs and the same D1 database as the website. It does not render the website in WebKit.

## Access

The Sites audience must allow public HTTP access for a browser-free native client. Public readability does not grant editing rights. The Site owner has explicitly authorized public readability for this release.

Only the authenticated owner can issue credentials at `/api/editor/app-access`:

- `POST {action:"create",kind:"beta",label:"Device or tester label",days:7|30|90}` creates a separate app-only community identity.
- `POST {action:"create",kind:"self",label:"Owner device",days:7|30|90}` creates a token bound to the issuing owner's existing website identity and rights.
- The raw `sdapp_…` credential is returned once, stored hashed on the server and stored in the device Keychain by the native client.
- `GET` returns labels and expiry/revocation metadata, never credentials or hashes.
- `POST {action:"revoke",id:"returned id"}` revokes a token.

Do not distribute owner tokens to testers. No credentials are embedded in the app source or beta archive.

## Native requests

Send `Authorization: Bearer <personal app code>` to `/api/native?path=<encoded relative API path>` using GET or POST. Only the normal public, community and protected editor API paths are delegated. Internal import, service-access and MCP paths are excluded. The native dispatcher removes incoming identity headers and derives the identity exclusively from a valid, unexpired, unrevoked token. The existing API performs authorization again.

Public native reading is possible without a code through the normal public endpoints. Posting requires a personal beta/owner code and a community profile. Existing ChatGPT web authentication remains available on the website. Beta app identities are separate from ChatGPT web accounts; an owner's self token deliberately shares the existing owner identity.

## Synchronization

No separate app database is used for server records. The app reloads public content when opened/activated, after edits and during foreground use every 30 seconds. News refreshes every 60 seconds and an open thread refreshes every 20 seconds. Native successful saves are the same server writes as website saves. Content revision checks reject simultaneous conflicting edits with HTTP 409; local drafts can be exported before reloading.

This is foreground API synchronization, not a realtime push/socket channel or a promise of background execution on iOS. A temporary read-only published-content cache does not permit offline writes.

## Tests

`node scripts/build.mjs && node scripts/test-native-access.mjs` verifies anonymous access boundaries, beta/owner scopes, shared forum data, invalid and expired tokens, revocation, and hashed storage against an isolated in-memory database. It does not create production users or credentials.

The Swift sources need Xcode compilation, simulator/device testing, signing and TestFlight upload on a Mac. None of these Apple-platform operations can be executed in this Linux workspace.
