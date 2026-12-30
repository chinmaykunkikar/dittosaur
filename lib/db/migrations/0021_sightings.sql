CREATE TABLE `sightings` (
	`source_id` integer NOT NULL,
	`path` text NOT NULL,
	`hash` text NOT NULL,
	`seen_at` integer NOT NULL,
	PRIMARY KEY(`source_id`, `path`),
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
INSERT OR IGNORE INTO `sightings` (`source_id`, `path`, `hash`, `seen_at`) SELECT `source_id`, `rel_path`, `content_hash`, 0 FROM `assets`;
