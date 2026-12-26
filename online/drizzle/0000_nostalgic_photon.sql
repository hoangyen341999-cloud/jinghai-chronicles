CREATE TABLE `atlas` (
	`id` text PRIMARY KEY NOT NULL,
	`rev` integer NOT NULL,
	`data` text NOT NULL,
	`stamp` integer NOT NULL,
	`token` text,
	CONSTRAINT "generation" CHECK("atlas"."rev" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `atlas_token_unique` ON `atlas` (`token`);--> statement-breakpoint
CREATE INDEX `stale_rooms` ON `atlas` (`stamp`);