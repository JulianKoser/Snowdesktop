CREATE TRIGGER IF NOT EXISTS snow_sync_community_friends_insert AFTER INSERT ON "community_friends" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_friends',json_array(NEW."user_low",NEW."user_high"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_low',NEW."user_low",'user_high',NEW."user_high",'requested_by',NEW."requested_by",'state',NEW."state",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='community_friends' AND entity_key=json_array(NEW."user_low",NEW."user_high") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_friends_update AFTER UPDATE ON "community_friends" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_friends',json_array(NEW."user_low",NEW."user_high"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_low',NEW."user_low",'user_high',NEW."user_high",'requested_by',NEW."requested_by",'state',NEW."state",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='community_friends' AND entity_key=json_array(NEW."user_low",NEW."user_high") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_friends_delete AFTER DELETE ON "community_friends" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_friends',json_array(OLD."user_low",OLD."user_high"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='community_friends' AND entity_key=json_array(OLD."user_low",OLD."user_high") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_friends_identity BEFORE UPDATE ON "community_friends" WHEN OLD."user_low" IS NOT NEW."user_low" OR OLD."user_high" IS NOT NEW."user_high" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_memberships_insert AFTER INSERT ON "community_memberships" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_memberships',json_array(NEW."user_id",NEW."group_name"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_id',NEW."user_id",'group_name',NEW."group_name",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='community_memberships' AND entity_key=json_array(NEW."user_id",NEW."group_name") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_memberships_update AFTER UPDATE ON "community_memberships" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_memberships',json_array(NEW."user_id",NEW."group_name"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_id',NEW."user_id",'group_name',NEW."group_name",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='community_memberships' AND entity_key=json_array(NEW."user_id",NEW."group_name") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_memberships_delete AFTER DELETE ON "community_memberships" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_memberships',json_array(OLD."user_id",OLD."group_name"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='community_memberships' AND entity_key=json_array(OLD."user_id",OLD."group_name") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_memberships_identity BEFORE UPDATE ON "community_memberships" WHEN OLD."user_id" IS NOT NEW."user_id" OR OLD."group_name" IS NOT NEW."group_name" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_messages_insert AFTER INSERT ON "community_messages" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_messages',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'sender',NEW."sender",'recipient',NEW."recipient",'body',NEW."body",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='community_messages' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_messages_update AFTER UPDATE ON "community_messages" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_messages',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'sender',NEW."sender",'recipient',NEW."recipient",'body',NEW."body",'created_at',NEW."created_at") FROM snow_sync_entities WHERE table_name='community_messages' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_messages_delete AFTER DELETE ON "community_messages" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_messages',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='community_messages' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_messages_identity BEFORE UPDATE ON "community_messages" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_notifications_insert AFTER INSERT ON "community_notifications" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_notifications',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'user_id',NEW."user_id",'actor',NEW."actor",'kind',NEW."kind",'post_id',NEW."post_id",'created_at',NEW."created_at",'seen',NEW."seen") FROM snow_sync_entities WHERE table_name='community_notifications' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_notifications_update AFTER UPDATE ON "community_notifications" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_notifications',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'user_id',NEW."user_id",'actor',NEW."actor",'kind',NEW."kind",'post_id',NEW."post_id",'created_at',NEW."created_at",'seen',NEW."seen") FROM snow_sync_entities WHERE table_name='community_notifications' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_notifications_delete AFTER DELETE ON "community_notifications" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('community_notifications',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='community_notifications' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_community_notifications_identity BEFORE UPDATE ON "community_notifications" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_snow_credential_labels_insert AFTER INSERT ON "snow_credential_labels" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('snow_credential_labels',json_array(NEW."credential_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('credential_id',NEW."credential_id",'user_id',NEW."user_id",'label',NEW."label") FROM snow_sync_entities WHERE table_name='snow_credential_labels' AND entity_key=json_array(NEW."credential_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_snow_credential_labels_update AFTER UPDATE ON "snow_credential_labels" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('snow_credential_labels',json_array(NEW."credential_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('credential_id',NEW."credential_id",'user_id',NEW."user_id",'label',NEW."label") FROM snow_sync_entities WHERE table_name='snow_credential_labels' AND entity_key=json_array(NEW."credential_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_snow_credential_labels_delete AFTER DELETE ON "snow_credential_labels" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('snow_credential_labels',json_array(OLD."credential_id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='snow_credential_labels' AND entity_key=json_array(OLD."credential_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_snow_credential_labels_identity BEFORE UPDATE ON "snow_credential_labels" WHEN OLD."credential_id" IS NOT NEW."credential_id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_snow_security_read_insert AFTER INSERT ON "snow_security_read" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('snow_security_read',json_array(NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_id',NEW."user_id",'through_id',NEW."through_id") FROM snow_sync_entities WHERE table_name='snow_security_read' AND entity_key=json_array(NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_snow_security_read_update AFTER UPDATE ON "snow_security_read" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('snow_security_read',json_array(NEW."user_id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('user_id',NEW."user_id",'through_id',NEW."through_id") FROM snow_sync_entities WHERE table_name='snow_security_read' AND entity_key=json_array(NEW."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_snow_security_read_delete AFTER DELETE ON "snow_security_read" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('snow_security_read',json_array(OLD."user_id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='snow_security_read' AND entity_key=json_array(OLD."user_id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_snow_security_read_identity BEFORE UPDATE ON "snow_security_read" WHEN OLD."user_id" IS NOT NEW."user_id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_apple_collection_items_insert AFTER INSERT ON "apple_collection_items" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('apple_collection_items',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'user_id',NEW."user_id",'device_family',NEW."device_family",'model',NEW."model",'nickname',NEW."nickname",'purchase_year',NEW."purchase_year",'notes',NEW."notes",'image_url',NEW."image_url",'visibility',NEW."visibility",'created_at',NEW."created_at",'updated_at',NEW."updated_at") FROM snow_sync_entities WHERE table_name='apple_collection_items' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_apple_collection_items_update AFTER UPDATE ON "apple_collection_items" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('apple_collection_items',json_array(NEW."id"),1,0,0) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,json_object('id',NEW."id",'user_id',NEW."user_id",'device_family',NEW."device_family",'model',NEW."model",'nickname',NEW."nickname",'purchase_year',NEW."purchase_year",'notes',NEW."notes",'image_url',NEW."image_url",'visibility',NEW."visibility",'created_at',NEW."created_at",'updated_at',NEW."updated_at") FROM snow_sync_entities WHERE table_name='apple_collection_items' AND entity_key=json_array(NEW."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_apple_collection_items_delete AFTER DELETE ON "apple_collection_items" WHEN (SELECT applying FROM snow_sync_control WHERE id=1)=0 BEGIN
 UPDATE snow_sync_control SET clock=clock+1 WHERE id=1;
 INSERT INTO snow_sync_entities(table_name,entity_key,local_version,peer_version,deleted) VALUES ('apple_collection_items',json_array(OLD."id"),1,0,1) ON CONFLICT(table_name,entity_key) DO UPDATE SET local_version=local_version+1,deleted=excluded.deleted;
 INSERT INTO snow_sync_outbox(table_name,entity_key,seq,local_version,peer_version,deleted,row_json) SELECT table_name,entity_key,(SELECT clock FROM snow_sync_control WHERE id=1),local_version,peer_version,deleted,NULL FROM snow_sync_entities WHERE table_name='apple_collection_items' AND entity_key=json_array(OLD."id") ON CONFLICT(table_name,entity_key) DO UPDATE SET seq=excluded.seq,local_version=excluded.local_version,peer_version=excluded.peer_version,deleted=excluded.deleted,row_json=excluded.row_json;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS snow_sync_apple_collection_items_identity BEFORE UPDATE ON "apple_collection_items" WHEN OLD."id" IS NOT NEW."id" BEGIN SELECT RAISE(ABORT,'Replication identity is immutable'); END;
