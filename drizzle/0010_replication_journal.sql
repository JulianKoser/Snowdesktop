CREATE TABLE IF NOT EXISTS snow_sync_guard (id TEXT PRIMARY KEY, valid INTEGER NOT NULL CHECK(valid=1));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS snow_sync_control (id INTEGER PRIMARY KEY CHECK(id=1), origin TEXT NOT NULL CHECK(origin IN ('work','neon')), clock INTEGER NOT NULL DEFAULT 0, applying INTEGER NOT NULL DEFAULT 0 CHECK(applying IN (0,1)));
--> statement-breakpoint
INSERT OR IGNORE INTO snow_sync_control(id,origin) VALUES (1,'work');
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS snow_sync_entities (table_name TEXT NOT NULL, entity_key TEXT NOT NULL, local_version INTEGER NOT NULL DEFAULT 0, peer_version INTEGER NOT NULL DEFAULT 0, deleted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(table_name,entity_key));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS snow_sync_outbox (table_name TEXT NOT NULL, entity_key TEXT NOT NULL, seq INTEGER NOT NULL UNIQUE, local_version INTEGER NOT NULL, peer_version INTEGER NOT NULL, deleted INTEGER NOT NULL CHECK(deleted IN (0,1)), row_json TEXT, PRIMARY KEY(table_name,entity_key));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS snow_sync_outbox_seq ON snow_sync_outbox(seq);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS snow_sync_conflicts (table_name TEXT NOT NULL, entity_key TEXT NOT NULL, incoming_json TEXT NOT NULL, detected_at TEXT NOT NULL, PRIMARY KEY(table_name,entity_key));
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_versions_insert AFTER INSERT ON "site_versions" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_versions',json_array(NEW."revision"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('revision',NEW."revision",'kind',NEW."kind",'document',NEW."document",'created_at',NEW."created_at",'author_id',NEW."author_id") FROM snow_sync_entities WHERE table_name='site_versions' AND entity_key=json_array(NEW."revision") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_versions_update AFTER UPDATE ON "site_versions" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_versions',json_array(NEW."revision"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('revision',NEW."revision",'kind',NEW."kind",'document',NEW."document",'created_at',NEW."created_at",'author_id',NEW."author_id") FROM snow_sync_entities WHERE table_name='site_versions' AND entity_key=json_array(NEW."revision") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_versions_delete AFTER DELETE ON "site_versions" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_versions',json_array(OLD."revision"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='site_versions' AND entity_key=json_array(OLD."revision") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_versions_identity BEFORE UPDATE ON "site_versions" WHEN OLD."revision" IS NOT NEW."revision" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_team_insert AFTER INSERT ON "site_team" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_team',json_array(NEW."email"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('email',NEW."email",'user_id',NEW."user_id",'role',NEW."role",'active',NEW."active",'created_at',NEW."created_at",'updated_at',NEW."updated_at",'changed_by',NEW."changed_by") FROM snow_sync_entities WHERE table_name='site_team' AND entity_key=json_array(NEW."email") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_team_update AFTER UPDATE ON "site_team" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_team',json_array(NEW."email"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('email',NEW."email",'user_id',NEW."user_id",'role',NEW."role",'active',NEW."active",'created_at',NEW."created_at",'updated_at',NEW."updated_at",'changed_by',NEW."changed_by") FROM snow_sync_entities WHERE table_name='site_team' AND entity_key=json_array(NEW."email") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_team_delete AFTER DELETE ON "site_team" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_team',json_array(OLD."email"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='site_team' AND entity_key=json_array(OLD."email") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_team_identity BEFORE UPDATE ON "site_team" WHEN OLD."email" IS NOT NEW."email" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_owner_identity_insert AFTER INSERT ON "site_owner_identity" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_owner_identity',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'user_id',NEW."user_id") FROM snow_sync_entities WHERE table_name='site_owner_identity' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_owner_identity_update AFTER UPDATE ON "site_owner_identity" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_owner_identity',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'user_id',NEW."user_id") FROM snow_sync_entities WHERE table_name='site_owner_identity' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_owner_identity_delete AFTER DELETE ON "site_owner_identity" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_owner_identity',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='site_owner_identity' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_owner_identity_identity BEFORE UPDATE ON "site_owner_identity" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_operations_insert AFTER INSERT ON "site_operations" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_operations',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'document',NEW."document",'revision',NEW."revision") FROM snow_sync_entities WHERE table_name='site_operations' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_operations_update AFTER UPDATE ON "site_operations" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_operations',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'document',NEW."document",'revision',NEW."revision") FROM snow_sync_entities WHERE table_name='site_operations' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_operations_delete AFTER DELETE ON "site_operations" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_operations',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='site_operations' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_operations_identity BEFORE UPDATE ON "site_operations" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_audit_insert AFTER INSERT ON "site_audit" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_audit',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'created_at',NEW."created_at",'actor',NEW."actor",'action',NEW."action",'detail',NEW."detail") FROM snow_sync_entities WHERE table_name='site_audit' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_audit_update AFTER UPDATE ON "site_audit" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_audit',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'created_at',NEW."created_at",'actor',NEW."actor",'action',NEW."action",'detail',NEW."detail") FROM snow_sync_entities WHERE table_name='site_audit' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_audit_delete AFTER DELETE ON "site_audit" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_audit',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='site_audit' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_audit_identity BEFORE UPDATE ON "site_audit" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_backups_insert AFTER INSERT ON "site_backups" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_backups',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'created_at',NEW."created_at",'revision',NEW."revision",'reason',NEW."reason",'document',NEW."document") FROM snow_sync_entities WHERE table_name='site_backups' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_backups_update AFTER UPDATE ON "site_backups" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_backups',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'created_at',NEW."created_at",'revision',NEW."revision",'reason',NEW."reason",'document',NEW."document") FROM snow_sync_entities WHERE table_name='site_backups' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_backups_delete AFTER DELETE ON "site_backups" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_backups',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='site_backups' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_backups_identity BEFORE UPDATE ON "site_backups" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_source_versions_insert AFTER INSERT ON "site_source_versions" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_source_versions',json_array(NEW."revision"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('revision',NEW."revision",'document',NEW."document",'created_at',NEW."created_at",'author_id',NEW."author_id") FROM snow_sync_entities WHERE table_name='site_source_versions' AND entity_key=json_array(NEW."revision") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_source_versions_update AFTER UPDATE ON "site_source_versions" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_source_versions',json_array(NEW."revision"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('revision',NEW."revision",'document',NEW."document",'created_at',NEW."created_at",'author_id',NEW."author_id") FROM snow_sync_entities WHERE table_name='site_source_versions' AND entity_key=json_array(NEW."revision") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_source_versions_delete AFTER DELETE ON "site_source_versions" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('site_source_versions',json_array(OLD."revision"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='site_source_versions' AND entity_key=json_array(OLD."revision") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_site_source_versions_identity BEFORE UPDATE ON "site_source_versions" WHEN OLD."revision" IS NOT NEW."revision" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_users_insert AFTER INSERT ON "auth_users" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_users',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'name',NEW."name",'role',NEW."role",'active',NEW."active",'created_at',NEW."created_at",'approved_by',NEW."approved_by",'updated_at',NEW."updated_at",'auth_version',NEW."auth_version",'name_changed_at',NEW."name_changed_at") FROM snow_sync_entities WHERE table_name='auth_users' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_users_update AFTER UPDATE ON "auth_users" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_users',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'name',NEW."name",'role',NEW."role",'active',NEW."active",'created_at',NEW."created_at",'approved_by',NEW."approved_by",'updated_at',NEW."updated_at",'auth_version',NEW."auth_version",'name_changed_at',NEW."name_changed_at") FROM snow_sync_entities WHERE table_name='auth_users' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_users_delete AFTER DELETE ON "auth_users" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_users',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='auth_users' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_users_identity BEFORE UPDATE ON "auth_users" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_credentials_insert AFTER INSERT ON "auth_credentials" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_credentials',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'user_id',NEW."user_id",'public_key',NEW."public_key",'counter',NEW."counter",'transports',NEW."transports",'created_at',NEW."created_at",'last_used_at',NEW."last_used_at") FROM snow_sync_entities WHERE table_name='auth_credentials' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_credentials_update AFTER UPDATE ON "auth_credentials" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_credentials',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'user_id',NEW."user_id",'public_key',NEW."public_key",'counter',NEW."counter",'transports',NEW."transports",'created_at',NEW."created_at",'last_used_at',NEW."last_used_at") FROM snow_sync_entities WHERE table_name='auth_credentials' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_credentials_delete AFTER DELETE ON "auth_credentials" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_credentials',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='auth_credentials' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_credentials_identity BEFORE UPDATE ON "auth_credentials" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_policy_insert AFTER INSERT ON "auth_policy" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_policy',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'primary_origin',NEW."primary_origin") FROM snow_sync_entities WHERE table_name='auth_policy' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_policy_update AFTER UPDATE ON "auth_policy" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_policy',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'primary_origin',NEW."primary_origin") FROM snow_sync_entities WHERE table_name='auth_policy' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_policy_delete AFTER DELETE ON "auth_policy" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_policy',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='auth_policy' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_policy_identity BEFORE UPDATE ON "auth_policy" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_domains_insert AFTER INSERT ON "auth_domains" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_domains',json_array(NEW."origin"),1,0,CASE WHEN NEW.verified_at IS NULL THEN 1 ELSE 0 END) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,CASE WHEN NEW.verified_at IS NULL THEN NULL ELSE json_object('origin',NEW."origin",'verified_at',NEW."verified_at",'created_by',NEW."created_by") END FROM snow_sync_entities WHERE table_name='auth_domains' AND entity_key=json_array(NEW."origin") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_domains_update AFTER UPDATE ON "auth_domains" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_domains',json_array(NEW."origin"),1,0,CASE WHEN NEW.verified_at IS NULL THEN 1 ELSE 0 END) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,CASE WHEN NEW.verified_at IS NULL THEN NULL ELSE json_object('origin',NEW."origin",'verified_at',NEW."verified_at",'created_by',NEW."created_by") END FROM snow_sync_entities WHERE table_name='auth_domains' AND entity_key=json_array(NEW."origin") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_domains_delete AFTER DELETE ON "auth_domains" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_domains',json_array(OLD."origin"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='auth_domains' AND entity_key=json_array(OLD."origin") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_domains_identity BEFORE UPDATE ON "auth_domains" WHEN OLD."origin" IS NOT NEW."origin" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_app_connection_insert AFTER INSERT ON "app_connection" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('app_connection',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'origin',NEW."origin",'updated_at',NEW."updated_at",'updated_by',NEW."updated_by") FROM snow_sync_entities WHERE table_name='app_connection' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_app_connection_update AFTER UPDATE ON "app_connection" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('app_connection',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'origin',NEW."origin",'updated_at',NEW."updated_at",'updated_by',NEW."updated_by") FROM snow_sync_entities WHERE table_name='app_connection' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_app_connection_delete AFTER DELETE ON "app_connection" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('app_connection',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='app_connection' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_app_connection_identity BEFORE UPDATE ON "app_connection" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_account_settings_insert AFTER INSERT ON "account_settings" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('account_settings',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'document',NEW."document",'revision',NEW."revision") FROM snow_sync_entities WHERE table_name='account_settings' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_account_settings_update AFTER UPDATE ON "account_settings" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('account_settings',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'document',NEW."document",'revision',NEW."revision") FROM snow_sync_entities WHERE table_name='account_settings' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_account_settings_delete AFTER DELETE ON "account_settings" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('account_settings',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='account_settings' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_account_settings_identity BEFORE UPDATE ON "account_settings" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_profiles_insert AFTER INSERT ON "forum_profiles" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_profiles',json_array(NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_id',NEW."user_id",'handle',NEW."handle",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='forum_profiles' AND entity_key=json_array(NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_profiles_update AFTER UPDATE ON "forum_profiles" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_profiles',json_array(NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_id',NEW."user_id",'handle',NEW."handle",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='forum_profiles' AND entity_key=json_array(NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_profiles_delete AFTER DELETE ON "forum_profiles" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_profiles',json_array(OLD."user_id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='forum_profiles' AND entity_key=json_array(OLD."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_profiles_identity BEFORE UPDATE ON "forum_profiles" WHEN OLD."user_id" IS NOT NEW."user_id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_posts_insert AFTER INSERT ON "forum_posts" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_posts',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'parent_id',NEW."parent_id",'user_id',NEW."user_id",'title',NEW."title",'body',NEW."body",'category',NEW."category",'tags',NEW."tags",'image',NEW."image",'accepted_id',NEW."accepted_id",'hidden',NEW."hidden",'created_at',NEW."created_at",'updated_at',NEW."updated_at",'locked',NEW."locked",'pinned',NEW."pinned") FROM snow_sync_entities WHERE table_name='forum_posts' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_posts_update AFTER UPDATE ON "forum_posts" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_posts',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'parent_id',NEW."parent_id",'user_id',NEW."user_id",'title',NEW."title",'body',NEW."body",'category',NEW."category",'tags',NEW."tags",'image',NEW."image",'accepted_id',NEW."accepted_id",'hidden',NEW."hidden",'created_at',NEW."created_at",'updated_at',NEW."updated_at",'locked',NEW."locked",'pinned',NEW."pinned") FROM snow_sync_entities WHERE table_name='forum_posts' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_posts_delete AFTER DELETE ON "forum_posts" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_posts',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='forum_posts' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_posts_identity BEFORE UPDATE ON "forum_posts" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_votes_insert AFTER INSERT ON "forum_votes" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_votes',json_array(NEW."post_id",NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('post_id',NEW."post_id",'user_id',NEW."user_id") FROM snow_sync_entities WHERE table_name='forum_votes' AND entity_key=json_array(NEW."post_id",NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_votes_update AFTER UPDATE ON "forum_votes" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_votes',json_array(NEW."post_id",NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('post_id',NEW."post_id",'user_id',NEW."user_id") FROM snow_sync_entities WHERE table_name='forum_votes' AND entity_key=json_array(NEW."post_id",NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_votes_delete AFTER DELETE ON "forum_votes" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_votes',json_array(OLD."post_id",OLD."user_id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='forum_votes' AND entity_key=json_array(OLD."post_id",OLD."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_votes_identity BEFORE UPDATE ON "forum_votes" WHEN OLD."post_id" IS NOT NEW."post_id" OR OLD."user_id" IS NOT NEW."user_id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_follows_insert AFTER INSERT ON "forum_follows" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_follows',json_array(NEW."post_id",NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('post_id',NEW."post_id",'user_id',NEW."user_id") FROM snow_sync_entities WHERE table_name='forum_follows' AND entity_key=json_array(NEW."post_id",NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_follows_update AFTER UPDATE ON "forum_follows" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_follows',json_array(NEW."post_id",NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('post_id',NEW."post_id",'user_id',NEW."user_id") FROM snow_sync_entities WHERE table_name='forum_follows' AND entity_key=json_array(NEW."post_id",NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_follows_delete AFTER DELETE ON "forum_follows" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_follows',json_array(OLD."post_id",OLD."user_id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='forum_follows' AND entity_key=json_array(OLD."post_id",OLD."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_follows_identity BEFORE UPDATE ON "forum_follows" WHEN OLD."post_id" IS NOT NEW."post_id" OR OLD."user_id" IS NOT NEW."user_id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_reports_insert AFTER INSERT ON "forum_reports" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_reports',json_array(NEW."post_id",NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('post_id',NEW."post_id",'user_id',NEW."user_id",'reason',NEW."reason",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='forum_reports' AND entity_key=json_array(NEW."post_id",NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_reports_update AFTER UPDATE ON "forum_reports" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_reports',json_array(NEW."post_id",NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('post_id',NEW."post_id",'user_id',NEW."user_id",'reason',NEW."reason",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='forum_reports' AND entity_key=json_array(NEW."post_id",NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_reports_delete AFTER DELETE ON "forum_reports" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_reports',json_array(OLD."post_id",OLD."user_id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='forum_reports' AND entity_key=json_array(OLD."post_id",OLD."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_reports_identity BEFORE UPDATE ON "forum_reports" WHEN OLD."post_id" IS NOT NEW."post_id" OR OLD."user_id" IS NOT NEW."user_id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_moderators_insert AFTER INSERT ON "forum_moderators" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_moderators',json_array(NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_id',NEW."user_id",'permissions',NEW."permissions",'updated_at',NEW."updated_at",'updated_by',NEW."updated_by") FROM snow_sync_entities WHERE table_name='forum_moderators' AND entity_key=json_array(NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_moderators_update AFTER UPDATE ON "forum_moderators" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_moderators',json_array(NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_id',NEW."user_id",'permissions',NEW."permissions",'updated_at',NEW."updated_at",'updated_by',NEW."updated_by") FROM snow_sync_entities WHERE table_name='forum_moderators' AND entity_key=json_array(NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_moderators_delete AFTER DELETE ON "forum_moderators" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_moderators',json_array(OLD."user_id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='forum_moderators' AND entity_key=json_array(OLD."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_moderators_identity BEFORE UPDATE ON "forum_moderators" WHEN OLD."user_id" IS NOT NEW."user_id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_sanctions_insert AFTER INSERT ON "forum_sanctions" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_sanctions',json_array(NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_id',NEW."user_id",'until_ms',NEW."until_ms",'reason',NEW."reason",'updated_at',NEW."updated_at",'updated_by',NEW."updated_by") FROM snow_sync_entities WHERE table_name='forum_sanctions' AND entity_key=json_array(NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_sanctions_update AFTER UPDATE ON "forum_sanctions" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_sanctions',json_array(NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_id',NEW."user_id",'until_ms',NEW."until_ms",'reason',NEW."reason",'updated_at',NEW."updated_at",'updated_by',NEW."updated_by") FROM snow_sync_entities WHERE table_name='forum_sanctions' AND entity_key=json_array(NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_sanctions_delete AFTER DELETE ON "forum_sanctions" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_sanctions',json_array(OLD."user_id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='forum_sanctions' AND entity_key=json_array(OLD."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_sanctions_identity BEFORE UPDATE ON "forum_sanctions" WHEN OLD."user_id" IS NOT NEW."user_id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_moderation_log_insert AFTER INSERT ON "forum_moderation_log" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_moderation_log',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'actor',NEW."actor",'action',NEW."action",'target',NEW."target",'reason',NEW."reason",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='forum_moderation_log' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_moderation_log_update AFTER UPDATE ON "forum_moderation_log" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_moderation_log',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'actor',NEW."actor",'action',NEW."action",'target',NEW."target",'reason',NEW."reason",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='forum_moderation_log' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_moderation_log_delete AFTER DELETE ON "forum_moderation_log" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('forum_moderation_log',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='forum_moderation_log' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_forum_moderation_log_identity BEFORE UPDATE ON "forum_moderation_log" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_security_events_insert AFTER INSERT ON "auth_security_events" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_security_events',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'user_id',NEW."user_id",'action',NEW."action",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='auth_security_events' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_security_events_update AFTER UPDATE ON "auth_security_events" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_security_events',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'user_id',NEW."user_id",'action',NEW."action",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='auth_security_events' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_security_events_delete AFTER DELETE ON "auth_security_events" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('auth_security_events',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='auth_security_events' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_auth_security_events_identity BEFORE UPDATE ON "auth_security_events" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
