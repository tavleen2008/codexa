
CREATE TABLE `new_notes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`problem_id` integer NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`content` text DEFAULT '' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`problem_id`) REFERENCES `problems`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `new_notes` (`id`, `problem_id`, `title`, `content`, `updated_at`)
SELECT n.`id`, s.`problem_id`, '', n.`content`, cast(strftime('%s', 'now') as integer) * 1000
FROM `notes` n
JOIN `sessions` s ON n.`session_id` = s.`id`;
--> statement-breakpoint
DROP TABLE `notes`;
--> statement-breakpoint
ALTER TABLE `new_notes` RENAME TO `notes`;
