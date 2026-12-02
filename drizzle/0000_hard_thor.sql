CREATE TABLE "evaluations" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"result" text NOT NULL,
	"created_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "models" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"label" text NOT NULL,
	"weights" text NOT NULL,
	"examples" integer NOT NULL,
	"created_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"baseline_id" text NOT NULL,
	"active_model_id" text NOT NULL,
	"created_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "runs" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"mode" text NOT NULL,
	"name" text NOT NULL,
	"state" text NOT NULL,
	"revision" integer NOT NULL,
	"status" text NOT NULL,
	"model_id" text NOT NULL,
	"pace" integer NOT NULL,
	"horizon" integer NOT NULL,
	"elapsed_ms" bigint NOT NULL,
	"timed_turns" integer DEFAULT 0 NOT NULL,
	"reason" text,
	"lease" text,
	"lease_until" bigint NOT NULL,
	"created_at" bigint NOT NULL,
	"updated_at" bigint NOT NULL,
	"config_version" integer NOT NULL,
	"last_command" text
);
--> statement-breakpoint
CREATE TABLE "traces" (
	"id" text PRIMARY KEY NOT NULL,
	"run_id" text NOT NULL,
	"owner_id" text NOT NULL,
	"turn" integer NOT NULL,
	"state" text NOT NULL,
	"action" integer,
	"created_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE INDEX "eval_owner" ON "evaluations" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "models_owner" ON "models" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "runs_owner" ON "runs" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "trace_run" ON "traces" USING btree ("run_id");