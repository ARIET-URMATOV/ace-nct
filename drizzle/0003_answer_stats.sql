CREATE TABLE "answer_stats" (
	"task_type_id" text PRIMARY KEY NOT NULL,
	"attempts" integer NOT NULL,
	"correct" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
