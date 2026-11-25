# Private account controls — 2026-11-08

Existing WebAuthn identity and platform owner access remain in place. Visitors can register without email, phone number or a real name. An omitted nickname produces a random pseudonym; WebAuthn requires user verification and requests no attestation.

Added authenticated account-scoped nickname changes, session inspection and individual revocation, JSON export and transactional visitor-account deletion. Account actions require a passkey verification less than five minutes old. Reauthentication is bound to the current user and rotates the current session. Session lists expose a separate one-way reference, not the stored session hash or bearer secret. Sessions retain their existing eight-hour expiry and twelve-session limit.

Deletion clears credentials, sessions, pending registration challenges, native tokens, community profile, votes, follows and reports. Own post text and images are removed; anonymous hidden placeholders preserve foreign-key relationships to replies authored by other users. Other people's text, quotations and externally held copies are outside this operation. Owner and developer accounts cannot self-delete while privileged. Historical author references are redacted; hosting backups and historical authored source/content documents may retain information until their own retention ends. No account was deleted during deployment; tests use synthetic in-memory data only.

The account page blocks framing, requests no camera/microphone/geolocation permission, uses first-party scripts, and clears rendered account details on logout/navigation. The desktop dock links to the account page.

## Privacy boundaries

HTTPS protects transport, and WebAuthn verifies signed challenges. This change does not introduce end-to-end encryption of account metadata and makes no guarantee of anonymity or invulnerability. Hosting-provider logs and backup retention cannot be controlled by these application changes. Existing rate limits keep time-bucketed IP hashes for ten-minute windows with lazy cleanup, not anonymous identifiers. Existing audit logs retain at most 500 events. The page explains these limitations, including loss of access if all passkeys are unavailable; no email or password-reset backdoor is added.

## Verification

`test-account-privacy.mjs` tests cross-account session rejection, fresh-auth requirements, CSRF, data-export isolation, random-name registration, owner deletion guard, account deletion and preservation of another user's reply. Existing passkey tests verify real WebAuthn cryptographic responses, origin binding, replay prevention, mandatory user verification and role invalidation. Browser checks cover the account page and privacy disclosure. Actual Face ID and cross-device passkey synchronization require the user's device and are not simulated as having been verified.
