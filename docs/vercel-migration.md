# Vercel migration checkpoint

The live Sites publication remains authoritative. No personal records have been copied to Neon.

- Sites project: appgprj_6ae3661f3340819194c98abf976f58e5
- Vercel project: prj_HGw9Wmvv0yoJySTnUYsDFYZ6eUBf (snowdestop)
- Vercel team: team_g1tFJ71RUEik6z9e11uVvzDr
- Existing Neon resource: store_Vh9npikWslDKWDHt, region sin1 (Singapore), Free plan.
- User explicitly confirmed Singapore. Keep Neon in sin1; the Vercel build now also targets sin1.

Completed: PostgreSQL schema generation, SQL adapter, Neon HTTP transaction driver,
Vercel Node handler, bundled application build, local PostgreSQL tests for passkeys,
community permissions and account deletion. Vercel strips untrusted Sites identity headers.
The runtime fails closed until SNOW_MIGRATION_READY=1 and DATABASE_URL are configured.

Build: node scripts/build-vercel.mjs
Output: dist/vercel (deployment source), dist/portable/postgres-schema.sql.
No public deployment, database import or synchronization has been performed.

Before deployment:
1. Configure the same Neon connection in the Sites secret NEON_DATABASE_URL using protected
   environment settings. Vercel already has its integration-managed DATABASE_URL, whose
   sensitive value is not available through the connected API. Do not create a route that
   exports this value, encrypted or otherwise. An earlier such proposal was rejected.
2. Freeze application writes on the source for the final transfer. Download the owner-only
   export ZIP; backup/data.json now contains one consistent transaction snapshot of all
   durable application tables, including community, history, settings and public passkeys.
   It refuses oversized exports instead of truncating them. The old backup JSON files remain
   for compatibility; backup/data.json is authoritative for migration.
   Run scripts/import-postgres-data.mjs with the extracted data.json path and DATABASE_URL
   supplied only through a protected environment. It imports into an empty target in one
   transaction, resets sequences and refuses an existing application. Verify counts/content.
3. Exclude live session tokens, challenges, rate-limit secrets and native bearer tokens.
4. Preserve the original passkey RP ID. Enroll the new origin using the existing explicit
   related-origin process and verify Safari support; provide old-domain fallback as needed.
5. Verify an owner passkey exists. Platform ChatGPT owner headers cannot authenticate on Vercel.
6. Run hosted tests, verify deployment protection settings and publish only the completed app.
7. Sites runtime now supports direct Neon access when SNOW_SHARED_DATABASE_READY=1 and
   NEON_DATABASE_URL is configured. Leave readiness disabled until migration is verified.
   Then enable both hosts in a coordinated cutover, verify account and community writes on
   both hosts, and remove the write freeze. There is deliberately no stale D1 write fallback.
   UI live refresh and cross-domain passkey flows still need hosted verification.
   A shared database is a shared failure point; two frontends are not an independent backup.

Local transfer verification: scripts/test-data-migration.mjs with PGLITE_MODULE configured.
Checks complete table coverage, secret/session exclusion, transaction rollback, sequence
reset, no overwriting of existing data, and disabled-by-default shared connection selection.
The current live Sites data has NOT been imported to Neon.

## Transitional public Vercel publication
The user reiterated that Vercel must go live now. scripts/build-public-vercel.mjs builds
the current anonymous public website with a fixed-origin, GET-only upstream to Sites.
Only explicitly public routes are exposed. Cookies, authorization and identity headers
are never forwarded. Account/editor navigation redirects to the original Sites origin;
community reading uses its public API, while signing in and writing remain on Sites.
The deployment includes a public display snapshot for network outages, but never archives
community records. Maintenance/error responses from Sites are preserved. This is NOT the
completed Neon migration and NOT independent failover for accounts/community.
The production deployment should use dist/vercel-public, not the gated dist/vercel build.
Both build targets specify sin1. No new paid resources are needed.

PostgreSQL integration tests use an isolated PGlite instance, never the user's Neon database:
PGLITE_MODULE=/path/to/@electric-sql/pglite/dist/index.js node scripts/run-postgres-test.mjs test-passkeys.mjs
Use the same command for test-account-privacy.mjs and test-community-accounts.mjs.
Tests do not establish a 100% security or migration guarantee.

## Independent failover requirement — 2026-11-09
The user explicitly requires Work D1 to remain independently writable during Neon outages.
Do not enable SNOW_SHARED_DATABASE_READY as a substitute: it replaces D1 and would make
Work dependent on Neon. Actual dual-writer replication is NOT implemented or enabled.
It needs transactional outboxes on both stores, idempotent authenticated replication,
conflict handling, deletion tombstones, security revocation rules during partitions,
and tested reconciliation after outages. Vercel remains a public mirror with Work login.

The full export failed in production because a D1 batch exceeded the 50 MB response limit.
portable/stream-backup.js now captures active tables in a bounded transaction and streams
large history rows with keyset pagination into a compressed ZIP. It includes all history
within captured upper bounds and rejects detected concurrent history deletion.
backup/data.json uses snowdestop-data-v2, explicitly an online bounded-history export,
not an atomic full-database migration snapshot. Existing v1 import intentionally rejects it.
Before importing v2, implement validation under a source write freeze; do not simply
rename the format or bypass the existing import guard. No user data was migrated.

## Replication implementation checkpoint
- Added SQLite journal migration 0010: triggers capture every durable table in the same
  transaction as the originating write. Pending changes coalesce by primary key; deletions
  become tombstones. Sessions and domain-verification secrets are excluded.
- Added native PostgreSQL trigger generator, causal version checks, idempotent replay,
  conflict recording and transactional inbound application with optimistic race guards.
- Tested SQLite → PostgreSQL → SQLite using real SQLite and isolated PGlite, including
  network outage, retries, no echo, conflicting edits and deletion resurrection prevention.
- Work deployment records changes only. No live transport, bootstrap copy, automatic drain,
  or production Neon writes have been enabled. Vercel still uses the public mirror.
- The admin Backups page displays this exact incomplete state instead of claiming sync.
- Passkeys currently retain the Work RP ID. Related-origin lookup may depend on the Work
  domain being available. Independent Vercel login requires a separately tested credential
  enrollment/authentication design; never claim independent account failover based only on
  copying credential records or the related-origin allowlist.
- Next: initial data seeding with causal versions and restartable checkpoints; authenticated
  transport with leases, dependency/transaction grouping, conflict handling UI, bounded
  retention and revocation policy; then hosted outage/rejoin and real-device passkey tests.
