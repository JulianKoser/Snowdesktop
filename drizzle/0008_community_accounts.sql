ALTER TABLE auth_users ADD COLUMN name_changed_at INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE forum_posts ADD COLUMN locked INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE forum_posts ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE forum_moderators (user_id TEXT PRIMARY KEY, permissions TEXT NOT NULL, updated_at TEXT NOT NULL, updated_by TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE forum_sanctions (user_id TEXT PRIMARY KEY, until_ms INTEGER NOT NULL, reason TEXT NOT NULL, updated_at TEXT NOT NULL, updated_by TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE forum_moderation_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, reason TEXT NOT NULL, created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE account_settings (id INTEGER PRIMARY KEY CHECK(id=1), document TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1);
