ALTER TABLE snow_sync_control ADD COLUMN group_id TEXT;
--> statement-breakpoint
CREATE TABLE snow_sync_journal (seq INTEGER PRIMARY KEY,group_id TEXT NOT NULL,table_name TEXT NOT NULL,entity_key TEXT NOT NULL,local_version INTEGER NOT NULL,peer_version INTEGER NOT NULL,deleted INTEGER NOT NULL,row_json TEXT);
--> statement-breakpoint
CREATE INDEX snow_sync_journal_group ON snow_sync_journal(group_id,seq);
--> statement-breakpoint
CREATE TRIGGER snow_sync_group_insert AFTER INSERT ON snow_sync_outbox BEGIN INSERT INTO snow_sync_journal SELECT NEW.seq,COALESCE((SELECT group_id FROM snow_sync_control WHERE id=1),'single:'||NEW.seq),NEW.table_name,NEW.entity_key,NEW.local_version,NEW.peer_version,NEW.deleted,NEW.row_json; END;
--> statement-breakpoint
CREATE TRIGGER snow_sync_group_update AFTER UPDATE ON snow_sync_outbox BEGIN INSERT INTO snow_sync_journal SELECT NEW.seq,COALESCE((SELECT group_id FROM snow_sync_control WHERE id=1),'single:'||NEW.seq),NEW.table_name,NEW.entity_key,NEW.local_version,NEW.peer_version,NEW.deleted,NEW.row_json; END;
