ALTER TABLE `problems` ADD COLUMN `last_opened_at` integer;
--> statement-breakpoint
UPDATE `problems` SET `last_opened_at` = `created_at`;
