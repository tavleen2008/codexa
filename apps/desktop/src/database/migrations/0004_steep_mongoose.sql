CREATE TABLE `parser_cache` (
	`hash` text PRIMARY KEY NOT NULL,
	`parser_version` text NOT NULL,
	`parsed_json` text NOT NULL,
	`created_at` integer NOT NULL
);