CREATE TABLE IF NOT EXISTS auth_users (id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'visitor' CHECK(role IN ('visitor','editor','publisher','owner')), active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, approved_by TEXT, updated_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_credentials (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users(id), public_key TEXT NOT NULL, counter INTEGER NOT NULL DEFAULT 0, transports TEXT NOT NULL, created_at TEXT NOT NULL, last_used_at TEXT);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_challenges (id TEXT PRIMARY KEY, challenge TEXT NOT NULL, kind TEXT NOT NULL, document TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users(id), expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS app_connection (id INTEGER PRIMARY KEY CHECK(id=1), origin TEXT NOT NULL, updated_at TEXT NOT NULL, updated_by TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS auth_credentials_user ON auth_credentials(user_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS auth_sessions_user ON auth_sessions(user_id);
