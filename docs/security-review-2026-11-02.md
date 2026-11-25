# SnowDesktop security, reliability and performance review — 2026-11-02

This review covers the current application source and tests. It is not a claim that every possible vulnerability is excluded. No redesign, content changes, database replacement, account grants or new external services are involved.

## Confirmed findings and fixes

| Finding | Result |
|---|---|
| Simultaneous credential deletions could both pass the last-key count check | A single conditional SQL deletion always retains one credential |
| A failed duplicate-key registration could leave an account row behind | Account and credential writes run as one D1 transaction |
| Credential cap was checked before insertion only | Insertion also checks the cap and current account authorization version |
| Session issuance could race with account/credential revocation | Current authorization version, active state and credential presence are checked at issuance |
| Sensitive changes could use an old session without fresh passkey proof | Passkey sessions must be reconfirmed within five minutes |
| Sessions and challenges lacked explicit server-side origin binding | Both are bound to the origin; challenge RP ID is pinned |
| JSON null/arrays/primitives could reach object handlers and cause server errors | Shared JSON reader rejects non-objects with 400; auth payloads are streamed with a lower cap |
| Invalid encoded page IDs and nonintegral forum pages could cause avoidable errors | Invalid IDs are rejected and page values normalized |
| Static files and portrait were repeatedly processed and sent in full | Build-time ETags, conditional 304/HEAD handling, early public asset routing and portrait-byte reuse |
| Favicon had an incorrect content type | Explicit image/svg+xml |
| Simultaneous newsroom/banner calls could fetch the same source repeatedly | In-flight coalescing and bounded result/failure caching |
| Lazy images below the viewport could hold the tab loader open | Only eager pending images participate in the blocking load indicator |
| Some fetches could leave controls waiting indefinitely | Account, editor and public boot requests have bounded timeouts |
| Denied editor text still assumed ChatGPT-only accounts | Updated to explain passkey/account approval |

## Domain continuity

Added explicit related-origin enrollment using a one-time, origin-bound confirmation on the same backend. The original RP domain remains fixed. App URL edits alone never broaden authentication trust. No second domain is provisioned or activated automatically. Domain ownership, hosting attachment, shared database and continued availability of the original RP remain deployment requirements.

## Verification

- Existing owner/team ACL, CSRF, drafts, version conflicts, publication, rollback, source editing, localization and backup tests.
- Native API scope and revoked/expired-token tests.
- Cryptographically signed WebAuthn registration/authentication fixtures, user verification, origin/RP binding and replay rejection.
- Related-origin confirmation, target binding, token single use, same-key authentication on the verified origin and cross-origin cookie/session rejection.
- Concurrent credential deletion, failed-registration transaction rollback, recent-auth requirement and denied owner escalation.
- Malformed/oversized JSON, invalid paths, ETag/HEAD behavior, static requests without database access, private conditional-request protection, origin validation and news fetch coalescing/failure caching.
- Dependency audit; no known advisories reported at review time.

A user's real Face ID/Touch ID/security-key ceremony and a real second-domain DNS/TLS setup cannot be replaced by fixture tests. There are no private keys in this repository. Existing source/content versions remain available; the schema migration is additive. Auth backup metadata includes the RP policy and verified domains, but no sessions, challenges or pending enrollment tokens.
