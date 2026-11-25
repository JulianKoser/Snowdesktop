CREATE TABLE snow_sync_bootstrap (id INTEGER PRIMARY KEY CHECK(id=1), table_index INTEGER NOT NULL DEFAULT 0, after_rowid INTEGER NOT NULL DEFAULT 0, copied INTEGER NOT NULL DEFAULT 0, phase TEXT NOT NULL DEFAULT 'copying');
--> statement-breakpoint
INSERT INTO snow_sync_bootstrap(id) VALUES (1);
