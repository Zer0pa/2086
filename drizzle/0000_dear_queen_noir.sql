CREATE TABLE `rl_journal` (
	`seq` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`code` text NOT NULL,
	`round` integer NOT NULL,
	`seat` integer NOT NULL,
	`nonce` text NOT NULL,
	`tick` integer NOT NULL,
	`orders` text NOT NULL,
	FOREIGN KEY (`code`) REFERENCES `rl_rooms`(`code`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rl_once` ON `rl_journal` (`code`,`round`,`seat`,`nonce`);--> statement-breakpoint
CREATE INDEX `rl_tail` ON `rl_journal` (`code`,`round`,`seq`);--> statement-breakpoint
CREATE TABLE `rl_rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`rev` integer NOT NULL,
	`round` integer NOT NULL,
	`started` integer NOT NULL,
	`updated` integer NOT NULL,
	`until` integer NOT NULL,
	`lobby` text NOT NULL,
	`auth` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rl_expiry` ON `rl_rooms` (`updated`);