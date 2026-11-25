# SnowDesktop activation checkpoint — 2026-11-13

## Published scope
The iPod tab is a built-in client tab, rendered by `/functions/ipod` with static CSS and JavaScript. It supports angular pointer dragging, mouse wheel, keyboard and direct accessible buttons, three original synthesized melodies, local audio-file playback, track history, volume, shuffle and silver/graphite styling. Audio files are held only in the visitor's browser and are never uploaded. Compact window layouts keep the screen and wheel visible together.

## Independent hosting status
Work keeps D1; SNOW_SHARED_DATABASE_READY remains 0. Work SNOW_REPLICATION_MODE remains outbound. The full Vercel handler already includes the same protected developer tool and local passkey support, but it is not the active public mirror. Do not claim independent production login or full duplex synchronization is active.

Automatic approval review rejected the bearer-authenticated bootstrap request because it requires explicit approval for the private record payload and destination. No workaround or alternate transfer was attempted. The pending approval needs to identify account/profile data, public passkey credential records (not private keys), permission/moderation settings, community content and site content/version history being synchronized with the existing Neon Singapore database used by the user's Vercel project snowdestop. Live sessions, challenges and native bearer tokens are excluded by the replication manifest. Refresh the actual replica state after approval; no verified bootstrap result was received this turn.

The replication service token was rotated in Work through protected environment settings. Its value was retained only in ephemeral session memory; it must be securely set on Vercel when the approved deployment is activated. If that memory is gone, rotate the token in both runtimes together. Never recover it by adding an export endpoint.

## Verification
- Grouped SQLite/PostgreSQL replication: atomic dependent rows, both directions, offline retry, rollback, audit ID allocation, passkey counters and conflict preservation passed locally with isolated PGlite.
- Independent local passkey registration/login and reciprocal enrollment, origin and challenge binding passed.
- Existing cryptographic passkey and community/account permission suites passed.
- Built Worker validated as ESM with default.fetch.
- Browser: desktop tab, center selection, mouse drag selecting the third song, and playback UI verified; 390px nested mobile viewport visually checked. Actual iPhone touch and Face ID remain device-side checks.

## Next activation steps after explicit data-transfer approval
Resume the protected checkpointed bootstrap and verify all table counts and account records. Ensure grouped replication schema exists on both replicas. Set the Vercel production PUBLIC_ORIGIN, replication token and SNOW_MIGRATION_READY only after verification; deploy the full `scripts/build-vercel.mjs` output. Activate Work bidirectional mode while preserving independent D1. Verify actual traffic in both directions and local Vercel login/developer authorization. Preserve Singapore and the existing public audience.
