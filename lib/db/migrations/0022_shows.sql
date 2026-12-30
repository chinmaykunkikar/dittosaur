ALTER TABLE `pictures` ADD `shows` text;--> statement-breakpoint
UPDATE `sources` SET `last_indexed_at` = NULL;
