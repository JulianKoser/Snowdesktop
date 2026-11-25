CREATE TABLE IF NOT EXISTS auth_session_activity (hash TEXT PRIMARY KEY REFERENCES auth_sessions(hash) ON DELETE CASCADE, last_seen INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_rate_secrets (bucket INTEGER PRIMARY KEY, secret TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_security_events (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE, action TEXT NOT NULL, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS auth_security_events_user ON auth_security_events(user_id,created_at);
