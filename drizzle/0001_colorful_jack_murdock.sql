CREATE TABLE "world_ai_events" (
	"id" text PRIMARY KEY NOT NULL,
	"run_id" text NOT NULL,
	"owner_id" text NOT NULL,
	"turn" integer NOT NULL,
	"config_version" integer NOT NULL,
	"revision" integer NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"status" text NOT NULL,
	"request" text NOT NULL,
	"proposal" text,
	"explanation" text,
	"metrics" text,
	"created_at" bigint NOT NULL,
	"completed_at" bigint
);
--> statement-breakpoint
CREATE INDEX "world_ai_run" ON "world_ai_events" USING btree ("run_id");