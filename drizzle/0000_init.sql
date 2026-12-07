CREATE TABLE "source_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"exam" text NOT NULL,
	"exam_number" integer,
	"bank_number" text NOT NULL,
	"topics" jsonb NOT NULL,
	"text" text NOT NULL,
	"images" jsonb NOT NULL,
	"task_type_id" text,
	"fetched_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "task_types" (
	"id" text PRIMARY KEY NOT NULL,
	"subject_id" text NOT NULL,
	"grade_id" text NOT NULL,
	"category" text NOT NULL,
	"title" jsonb NOT NULL,
	"exam" text,
	"exam_number" integer,
	"position" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"task_type_id" text NOT NULL,
	"origin" text NOT NULL,
	"seed" integer,
	"question" jsonb NOT NULL,
	"problem" jsonb,
	"verified_by" text NOT NULL,
	"verified_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "source_tasks" ADD CONSTRAINT "source_tasks_task_type_id_task_types_id_fk" FOREIGN KEY ("task_type_id") REFERENCES "public"."task_types"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_task_type_id_task_types_id_fk" FOREIGN KEY ("task_type_id") REFERENCES "public"."task_types"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "source_tasks_task_type" ON "source_tasks" USING btree ("task_type_id");--> statement-breakpoint
CREATE INDEX "task_types_grade" ON "task_types" USING btree ("grade_id");--> statement-breakpoint
CREATE INDEX "tasks_task_type" ON "tasks" USING btree ("task_type_id");