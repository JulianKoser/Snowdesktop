ALTER TABLE auth_users ADD COLUMN auth_version INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_session_meta (hash TEXT PRIMARY KEY REFERENCES auth_sessions(hash) ON DELETE CASCADE, auth_version INTEGER NOT NULL, authenticated_at INTEGER NOT NULL, origin TEXT NOT NULL);
--> statement-breakpoint
INSERT OR IGNORE INTO auth_session_meta (hash,auth_version,authenticated_at,origin) SELECT hash,0,0,'https://snowdestop-aqua.julian-koeser.chatgpt.site' FROM auth_sessions;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_policy (id INTEGER PRIMARY KEY CHECK(id=1), primary_origin TEXT NOT NULL);
--> statement-breakpoint
INSERT OR IGNORE INTO auth_policy (id,primary_origin) VALUES (1,'https://snowdestop-aqua.julian-koeser.chatgpt.site');
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_domains (origin TEXT PRIMARY KEY, token_hash TEXT, expires INTEGER, verified_at TEXT, created_by TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions(expires);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS auth_challenges_expiry ON auth_challenges(expires);
