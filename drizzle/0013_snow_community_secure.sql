CREATE TABLE IF NOT EXISTS community_friends (user_low TEXT NOT NULL, user_high TEXT NOT NULL, requested_by TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('pending','accepted')), created_at TEXT NOT NULL, PRIMARY KEY(user_low,user_high));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS community_friends_high ON community_friends(user_high,state);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS community_memberships (user_id TEXT NOT NULL, group_name TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(user_id,group_name));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS community_messages (id TEXT PRIMARY KEY, sender TEXT NOT NULL, recipient TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS community_messages_inbox ON community_messages(recipient,created_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS community_messages_sent ON community_messages(sender,created_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS community_notifications (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, actor TEXT NOT NULL, kind TEXT NOT NULL, post_id TEXT, created_at TEXT NOT NULL, seen INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS community_notifications_inbox ON community_notifications(user_id,created_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS snow_credential_labels (credential_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, label TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS snow_security_read (user_id TEXT PRIMARY KEY, through_id INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS snow_recovery_cards (user_id TEXT NOT NULL, origin TEXT NOT NULL, digest TEXT NOT NULL UNIQUE, issued_at INTEGER NOT NULL, PRIMARY KEY(user_id,origin));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS apple_collection_items (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,device_family TEXT NOT NULL,model TEXT NOT NULL,nickname TEXT NOT NULL DEFAULT '',purchase_year INTEGER,notes TEXT NOT NULL DEFAULT '',image_url TEXT,visibility TEXT NOT NULL DEFAULT 'private',created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS apple_collection_user_date ON apple_collection_items(user_id,created_at);
