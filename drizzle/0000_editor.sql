CREATE TABLE `site_versions` (
 `revision` integer PRIMARY KEY NOT NULL,
 `kind` text NOT NULL,
 `document` text NOT NULL,
 `created_at` text NOT NULL,
 `author_id` text NOT NULL
);
