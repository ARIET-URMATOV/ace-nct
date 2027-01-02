CREATE TABLE "duel_players" (
	"duel_id" text NOT NULL,
	"slot" integer NOT NULL,
	"name" text NOT NULL,
	"token_hash" text NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"answers" jsonb,
	"correct" integer,
	"ms" integer,
	CONSTRAINT "duel_players_duel_id_slot_pk" PRIMARY KEY("duel_id","slot")
);
--> statement-breakpoint
CREATE TABLE "duels" (
	"id" text PRIMARY KEY NOT NULL,
	"format" text NOT NULL,
	"seed" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "duel_players" ADD CONSTRAINT "duel_players_duel_id_duels_id_fk" FOREIGN KEY ("duel_id") REFERENCES "public"."duels"("id") ON DELETE cascade ON UPDATE no action;