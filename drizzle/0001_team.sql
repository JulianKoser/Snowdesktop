CREATE TABLE `site_team` (
 `email` text PRIMARY KEY NOT NULL,
 `user_id` text UNIQUE,
 `role` text NOT NULL CHECK (`role` IN ('editor','publisher')),
 `active` integer NOT NULL DEFAULT 1,
 `created_at` text NOT NULL,
 `updated_at` text NOT NULL,
 `changed_by` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `site_owner_identity` (
 `id` integer PRIMARY KEY NOT NULL CHECK (`id` = 1),
 `user_id` text NOT NULL
);
