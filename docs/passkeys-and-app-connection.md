# Passkeys and native app connection — 2026-11-02

## Scope

Independent first-party WebAuthn accounts run in the existing Worker and D1 database. No external identity service, API key, SMS or email sender is required. Existing ChatGPT login remains available. This does not change OpenAI account security settings and does not make Sites hosting independent of OpenAI.

`/account` supports discoverable resident passkeys, mandatory user verification, registration, login, additional credentials (maximum 10), revocation and session logout. The private key remains in the authenticator. Only public key material is stored on the server. No claim of absolute security is made.

A new unauthenticated account always receives `visitor`. A verified existing owner may create their own independent owner account. Other developer access is granted explicitly by an owner in **Passkeys & Freigaben**. The full account ID must be checked with the intended person: display names are unverified and may be duplicated. No automatic matching to team email addresses or old forum profiles is performed.

Challenges expire in five minutes, are bound to a Secure/HttpOnly/SameSite cookie, and are consumed exactly once. Origin, RP ID, signature, user verification and authenticator counter are verified using SimpleWebAuthn. Login and registration attempts are rate limited. Sessions use random 256-bit tokens stored only as SHA-256 hashes, expire after eight hours, and use host-only Secure/HttpOnly/SameSite=Strict cookies. Access grants, blocking and credential revocation invalidate sessions. Registration and access changes are logged.

## Owner setup and recovery

Sign in with the existing owner ChatGPT account, open `/account`, create the owner passkey, then add a second passkey on a different authenticator. Test an independent login before relying on it. The server cannot recover a private key. A second passkey/password-manager sync or the retained ChatGPT owner login is necessary if an authenticator is lost. No email recovery or emergency universal key exists.

Passkeys are bound to the registration hostname. A different unrelated domain requires new registration and careful identity transfer; the connection setting cannot migrate passkeys, sessions or native API tokens. Keep the old origin reachable until migration is verified, or choose a stable custom domain before broad enrollment.

## Native app connection

**Webseitenadresse & App** saves the canonical HTTPS origin in D1 and generates the native, content, news and discovery URLs. It exports a JSON connection document. Public metadata is available at `/api/app-connection` and `/.well-known/snowdestop.json`; these contain no access tokens.

This setting does not rename the hosted Site, provision a server/domain, move the database, forward requests or alter an installed native app. Existing Xcode clients need the origin entered separately. Automatic discovery requires a corresponding future client implementation and a reachable old or stable discovery origin. Secrets never travel in this public document.

## Backups and verification

Migration `0006_passkeys` is additive and retains existing Site data. The protected full backup includes public passkey account/credential data and connection metadata; sessions, challenges and rate limit keys are excluded. Automatic credential restoration across origins is deliberately not implemented.

`test-passkeys.mjs` uses a generated EC key and WebAuthn CBOR authenticator fixture to exercise real cryptographic registration/login, mandatory user verification, wrong-origin rejection, replay protection, CSRF, visitor defaults, role escalation rejection, immediate revocation and invalid connection URLs. Existing publication, role, native API, forum and backup tests remain enabled. Browser layout/navigation is checked; the user's device must perform and confirm their personal Face ID/Touch ID/PIN ceremony.

## Related-origin rollout and security patch — 2026-11-02

The original RP origin is now pinned in `auth_policy`; migration `0007_auth_hardening` preserves the existing production hostname. Existing credentials are unchanged. Local test fixtures override the policy explicitly; portable deployments must preserve the original RP origin or intentionally enroll new credentials.

Owners can prepare up to four extra origins under **Webseitenadresse & App → Passkey-Domainwechsel vorbereiten**. A ten-minute single-use activation link is opened on the intended target origin and confirmed there. This requires the target to be served by the same application and D1 database; a copied website with another database cannot activate the pending record. The token is sent in a URL fragment, removed from history by the account page, stored only as a hash on the server, never logged in the audit trail, and used solely for this origin enrollment. Revocation removes its trust and sessions.

`/.well-known/webauthn` publishes only verified related origins. New-domain authentication still signs and verifies against the original RP ID, with exact current-origin checking and mandatory user verification. Challenges carry their original origin and RP ID. Cookies and server sessions remain host bound. App connection metadata is separate from this trust registry.

This is conditional reuse, not moving the private key or freeing it from its RP. The original HTTPS RP origin must remain reachable and controlled by the operator, the target must share the backend, and the browser must implement Related Origin Requests. The account page checks browser capabilities when available and links to the original login domain. No arbitrary domain has been activated during deployment. A real second-domain browser ceremony still needs a configured second domain and the user's authenticator.

Additional hardening: atomic registration (no orphan account after duplicate credential failure), atomic last-credential deletion guard, credential cap enforced by SQL, auth-version-based session invalidation and guarded session issuance, origin-bound sessions, twelve-session cap, five-minute recent-authentication requirement for sensitive passkey operations, smaller streamed auth payload limit and strict JSON objects. Existing sessions created before this patch must reauthenticate before sensitive changes.

Performance and robustness: public static resources use build-time ETags and bypass unnecessary database queries; private resources still authorize before conditional responses. Portrait bytes are decoded only once per isolate. Parallel news requests share an in-flight fetch, with a short failure cache. Lazy images below the fold do not keep the tab loading sheet open. Public/account/editor requests have explicit timeouts. Malformed page IDs and fractional forum pagination are handled consistently.

References:
- https://www.w3.org/TR/webauthn-3/#sctn-related-origins
- https://web.dev/articles/webauthn-related-origin-requests
