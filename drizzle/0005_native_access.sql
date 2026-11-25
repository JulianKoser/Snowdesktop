CREATE TABLE native_app_tokens (id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, label TEXT NOT NULL, user_id TEXT NOT NULL, email TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('self','beta')), created_at TEXT NOT NULL, expires_at TEXT NOT NULL, revoked_at TEXT);
--> statement-breakpoint
CREATE INDEX native_app_expiry ON native_app_tokens(expires_at,revoked_at);
