CREATE TABLE `evaluations` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`result` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `eval_owner` ON `evaluations` (`owner_id`);--> statement-breakpoint
CREATE TABLE `models` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`label` text NOT NULL,
	`weights` text NOT NULL,
	`examples` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `models_owner` ON `models` (`owner_id`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`baseline_id` text NOT NULL,
	`active_model_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `runs` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`mode` text NOT NULL,
	`name` text NOT NULL,
	`state` text NOT NULL,
	`revision` integer NOT NULL,
	`status` text NOT NULL,
	`model_id` text NOT NULL,
	`pace` integer NOT NULL,
	`horizon` integer NOT NULL,
	`elapsed_ms` integer NOT NULL,
	`reason` text,
	`lease` text,
	`lease_until` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`config_version` integer NOT NULL,
	`last_command` text
);
--> statement-breakpoint
CREATE INDEX `runs_owner` ON `runs` (`owner_id`);--> statement-breakpoint
CREATE TABLE `traces` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`turn` integer NOT NULL,
	`state` text NOT NULL,
	`action` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `trace_run` ON `traces` (`run_id`);