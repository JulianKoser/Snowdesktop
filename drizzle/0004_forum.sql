CREATE TABLE forum_profiles (user_id TEXT PRIMARY KEY, handle TEXT NOT NULL UNIQUE COLLATE NOCASE, created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE forum_posts (id TEXT PRIMARY KEY, parent_id TEXT REFERENCES forum_posts(id), user_id TEXT NOT NULL REFERENCES forum_profiles(user_id), title TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, category TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '', image TEXT NOT NULL DEFAULT '', accepted_id TEXT, hidden INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX forum_posts_parent ON forum_posts(parent_id,hidden,created_at);
--> statement-breakpoint
CREATE INDEX forum_posts_user ON forum_posts(user_id,created_at);
--> statement-breakpoint
CREATE TABLE forum_votes (post_id TEXT NOT NULL REFERENCES forum_posts(id), user_id TEXT NOT NULL, PRIMARY KEY(post_id,user_id));
--> statement-breakpoint
CREATE TABLE forum_follows (post_id TEXT NOT NULL REFERENCES forum_posts(id), user_id TEXT NOT NULL, PRIMARY KEY(post_id,user_id));
--> statement-breakpoint
CREATE TABLE forum_reports (post_id TEXT NOT NULL REFERENCES forum_posts(id), user_id TEXT NOT NULL, reason TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(post_id,user_id));
